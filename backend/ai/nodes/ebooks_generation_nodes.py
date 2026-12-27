from ai.graphs.state import EbookGraphState
from apps.ebooks.models import Ebook
from apps.knowledge.models import DigitalPersona,KnowledgeChunk,KnowledgeSource
from pgvector.django import CosineDistance
from apps.knowledge.service import embed_query
from ai.ai_models import outline_generate_model
from langchain_core.prompts import ChatPromptTemplate
from langgraph.types import interrupt
from typing import Literal
from ai.prompts.ebook_generate import CREATE_OUTLINE_PROMPT

def context_node(state:EbookGraphState):
    
    """Prepeares and updates the state with the latest user query based data with all tyhe ocntext and sources.
    It is like a retrival phase in rag system

    """
    from apps.ebooks.models import Ebook,EbookChapter,ChapterBlock
    ebook_id = state["ebook_id"]
    user_id = state["user_id"]    

    user_persona = DigitalPersona.objects.filter(user__id = user_id).first()
    
    # ebook = Ebook.objects.get(pk=ebook_id)

    # user_prompt = ebook.prompt
    user_prompt = state["user_prompt"]
    
    query = embed_query(user_prompt)
    
    # from the users input prompt now query the vector db find top k elements and prepeare the retrrived context summmary 
    
    top_chunks = (
            KnowledgeChunk.objects.select_related("source")
            .filter(source__user__id=user_id)
            .annotate(distance=CosineDistance("embedding", query))
            .order_by("distance")[:5]
        )
   
    formated_chunks = [f" Source : {chunk.source.title} \n Content: {chunk.content.strip()} " for chunk in top_chunks]
    
    context = "Context for this generation is:\n\n" + "\n\n---\n\n".join(formated_chunks) if formated_chunks else ""

    
    persona_summary = user_persona.current_persona if user_persona else ""
    
    print("CONTEXT NODE :::: ",persona_summary)

    return {"persona_summary":persona_summary,"retreived_context_summary":context,"stage":"context_ready"}





# model for generations
    
import json


def outline_node(state: EbookGraphState):
    """Generates a structured book outline, saves metadata to Ebook, and creates pending EbookChapter rows."""
    from apps.ebooks.models import Ebook, EbookChapter

    target_pages = state.get("target_pages") or 10
    revision_count = state.get("total_outline_revision_count", 0)
    feedback = (state.get("feedback") or "").strip()

    if revision_count > 2:
        raise ValueError("Outline revision count cannot exceed 2.")

    ebook = Ebook.objects.get(pk=state["ebook_id"])

    previous_outline_str = "None (initial draft)"
    if feedback and ebook.outline:
        previous_outline_str = json.dumps(ebook.outline, indent=2)

    chain = (
        ChatPromptTemplate.from_messages([
            ("system", CREATE_OUTLINE_PROMPT),
            ("user", "Please create an outline for the ebook."),
        ])
        | outline_generate_model
    )

    response = chain.invoke({
        "target_pages": target_pages,
        "users_ask": state["user_prompt"],
        "users_view": state.get("retreived_context_summary", ""),
        "source": state.get("source", ""),
        "users_persona": state.get("persona_summary", ""),
        "user_outline_change": feedback or "None",
        "previous_outline": previous_outline_str,
    })

    ebook.title = response.book_title
    ebook.short_description = response.short_description
    ebook.actual_pages = response.actual_pages
    ebook.outline = [item.model_dump() for item in response.outline]
    ebook.save()

    # Avoid duplicate chapters if this node ever replays for the same ebook
    ebook.chapters.all().delete()
    EbookChapter.objects.bulk_create([
        EbookChapter(
            ebook=ebook,
            name=res.title,
            order=res.order,
            status=EbookChapter.Status.PENDING,
        )
        for res in response.outline
    ])

    return {
        "stage": "outline_ready",
        "actual_pages": response.actual_pages,
        "total_chapters": response.total_chapters,
        "current_chapter_order": 1,
        "total_outline_revision_count": revision_count + 1 if feedback else revision_count,
    }

def human_feedback_node(state: EbookGraphState):
    ebook = Ebook.objects.only("title", "short_description", "outline").get(pk=state["ebook_id"])
    print("HUMAN FEEDBACK")
    feedback = interrupt({
        "stage": "outline_approval",
        "ebook_id": state["ebook_id"],
        "title": ebook.title,
        "short_description": ebook.short_description,
        "generated_outline": ebook.outline,
    })
    
   

    if feedback.get("decison") == "approved":
        return {
            "human_stage": "outline_approved",
            "feedback": feedback.get("revised_prompt",""),
        }
    elif feedback.get("decison")=="revise":
        return {
            "human_stage": "outline_revise",
            "feedback": feedback.get("revised_prompt",""),
        }
    else:
        raise ValueError(f"Invalid human_feedback payload: {feedback}")
    

def conditional_router_after_outline(state:EbookGraphState)->Literal["approve","revise"]:  
    
    if state["human_stage"] == "outline_approved":
        return "approve"
    
    elif state["human_stage"] == "outline_revise":
        return "revise"
    

def chapter_node(state:EbookGraphState):
    pass
    
