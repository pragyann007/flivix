from ai.graphs.state import EbookGraphState
from apps.ebooks.models import Ebook,EbookChapter,ChapterBlock,EbookThemeModel
from apps.knowledge.models import DigitalPersona,KnowledgeChunk,KnowledgeSource
from pgvector.django import CosineDistance
from apps.knowledge.service import embed_query
from ai.ai_models import outline_generate_model,chapter_generate_model,theme_generate_model,prompt_judge,chunk_judge
from langchain_core.prompts import ChatPromptTemplate
from langgraph.types import interrupt
from typing import Literal
from django.db import close_old_connections
from django.db.models import Prefetch
from ai.prompts.ebook_generate import CREATE_OUTLINE_PROMPT,CHAPTER_DRAFT_PROMPT,THEME_GENERATE_PROMPT
from apps.ebooks.sockets.emitter import worker_sio
from ai.guardrails.chapter_output import filter_retrieved_chunks,check_user_prompt
def context_node(state: EbookGraphState):
    

    close_old_connections()
    user_id = state["user_id"]
    user_prompt = state["user_prompt"]
    user_persona = DigitalPersona.objects.filter(user__id=user_id).first()

    # 1. Prompt guard
    prompt_check = check_user_prompt(user_prompt, judge_model=prompt_judge)
    if prompt_check.blocked:
        return {
            "stage": "blocked",
            "last_error": f"Prompt rejected ({prompt_check.category}).",
        }

    # 2. Vector retrieval (skip quarantined chunks)
    query = embed_query(user_prompt)
    top_chunks = list(
        KnowledgeChunk.objects.select_related("source")
        .filter(source__user__id=user_id, is_quarantined=False)
        .annotate(distance=CosineDistance("embedding", query))
        .order_by("distance")[:5]
    )

    # 3. Context guard + quarantine in PG (no hard delete)
    def _quarantine(chunk_ids: list[str], reasons: dict[str, str]) -> None:
        for cid in chunk_ids:
            KnowledgeChunk.objects.filter(pk=cid).update(
                is_quarantined=True,
                quarantine_reason=reasons.get(cid, "indirect_injection"),
            )

    safe_chunks, _chunk_metrics = filter_retrieved_chunks(
        top_chunks,
        judge_model=chunk_judge,
        quarantine_fn=_quarantine,
    )

    formatted_chunks = [
        f"Source: {c.source.title}\nContent: {c.content.strip()}"
        for c in safe_chunks
    ]
    context = (
        "Context for this generation is:\n\n" + "\n\n---\n\n".join(formatted_chunks)
        if formatted_chunks
        else ""
    )

    persona_summary = user_persona.current_persona if user_persona else ""
    return {
        "persona_summary": persona_summary,
        "retreived_context_summary": context,
        "stage": "context_ready",
    }
# model for generations
    
import json


def outline_node(state: EbookGraphState):
    """Generates a structured book outline, saves metadata to Ebook, and creates pending EbookChapter rows."""
    from apps.ebooks.models import Ebook, EbookChapter

    close_old_connections()

    target_pages = state.get("target_pages") or 10
    revision_count = state.get("total_outline_revision_count", 0)
    feedback = (state.get("feedback") or "").strip()

    if feedback and revision_count >= 2:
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
        "feedback": "",
        "human_stage": "",
    }

def human_feedback_node(state: EbookGraphState):
    close_old_connections()
    ebook = Ebook.objects.only("title", "short_description", "outline").get(pk=state["ebook_id"])
    print("HUMAN FEEDBACK")
    feedback = interrupt({
        "stage": "outline_approval",
        "ebook_id": state["ebook_id"],
        "title": ebook.title,
        "short_description": ebook.short_description,
        "generated_outline": ebook.outline,
    })

    if not isinstance(feedback, dict):
        raise ValueError(f"Invalid human_feedback payload: {feedback}")

    decision = feedback.get("decision") or feedback.get("decison")

    if decision in ("approve", "approved"):
        return {
            "human_stage": "outline_approved",
            "feedback": "",
        }
    elif decision == "revise":
        return {
            "human_stage": "outline_revise",
            "feedback": (feedback.get("revised_prompt") or "").strip(),
        }
    else:
        raise ValueError(f"Invalid human_feedback payload: {feedback}")
    

def conditional_router_after_context(state: EbookGraphState) -> Literal["outline", "end"]:
    if state.get("stage") == "blocked":
        return "end"
    return "outline"


def conditional_router_after_outline(state:EbookGraphState)->Literal["approve","revise"]:  
    
    if state["human_stage"] == "outline_approved":
        return "approve"
    
    elif state["human_stage"] == "outline_revise":
        return "revise"

    raise ValueError(f"Unexpected human_stage: {state.get('human_stage')}")


def conditional_router_after_chapter(state: EbookGraphState) -> Literal["next_chapter", "end"]:
    if state.get("stage") == "completed":
        return "end"
    if state.get("stage") == "failed" and (state.get("retry_count") or 0) >= 3:
        return "end"
    return "next_chapter"
    

def theme_generate_node(state: EbookGraphState):
    ebook = Ebook.objects.get(pk=state["ebook_id"])

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", THEME_GENERATE_PROMPT),
            ("user", "Generate theme as ordered"),
        ]
    )

    chain = prompt | theme_generate_model

    outlines = ebook.outline or []
    outline = "\n".join(
        f"{getattr(item, 'title', '').strip()}: {getattr(item, 'description', '').strip()}"
        for item in outlines
        if item
    )

    response = chain.invoke(
        {
            "user_persona": state.get("persona_summary") or "",
            "domain_expertise": state.get("domain_expertise") or "",
            "preferred_theme": state.get("prefered_theme") or state.get("preferred_theme") or "none",
            "ebook_context": state.get("retreived_context_summary") or "",
            "outline_summary": outline,
        }
    )

    themes = list(response.themes or [])
    if themes:
        prior_idx = next((i for i, t in enumerate(themes) if t.is_prior), 0)
        for i, t in enumerate(themes):
            t.is_prior = i == prior_idx

    user_id = state["user_id"]
    theme_objs = [
        EbookThemeModel(
            template_key=theme.template_key,
            ebook=ebook,
            created_by_id=user_id,
            slug=theme.slug,
            name=theme.name,
            rationale=theme.rationale,
            is_ai_suggested=bool(theme.is_ai_suggested),
            is_prior=bool(theme.is_prior),
            tokens=theme.tokens.model_dump() if hasattr(theme.tokens, "model_dump") else theme.tokens,
        )
        for theme in themes
    ]

    with transaction.atomic():
        EbookThemeModel.objects.filter(ebook=ebook, is_prior=True).update(is_prior=False)
        created_themes = EbookThemeModel.objects.bulk_create(
            theme_objs,
            ignore_conflicts=True,
        )

    prior_theme = next((t for t in created_themes if t.is_prior), None) or (
        created_themes[0] if created_themes else None
    )

    return {
        "theme_ids": [t.id for t in created_themes],
        "selected_theme_id": prior_theme.id if prior_theme else None,
        "stage": "theme_generated",
    }
    
    
    
    
    
    
from django.db import transaction


def _block_metadata(block) -> dict:
    """The model returns pydantic objects here. A JSONField needs plain dicts."""
    meta = getattr(block, "metadata", None)
    if hasattr(meta, "model_dump"):
        return meta.model_dump(mode="json")
    return meta or {}


def chapter_node(state: EbookGraphState):
    close_old_connections()
    ebook_id = state["ebook_id"]
    target_order = state.get("current_chapter_order") or 1

    chapter = (
        EbookChapter.objects.select_related("ebook")
        .filter(
            ebook_id=ebook_id,
            order=target_order,
            status__in=[
                EbookChapter.Status.PENDING,
                EbookChapter.Status.QUEUED,
                EbookChapter.Status.FAILED,
            ],
        )
        .order_by("order")
        .first()
    )

    if chapter is None:
        chapter = (
            EbookChapter.objects.select_related("ebook")
            .filter(ebook_id=ebook_id)
            .exclude(status=EbookChapter.Status.COMPLETED)
            .order_by("order")
            .first()
        )

    if chapter is None:
        return {"stage": "completed"}

    past_chapter = (
        EbookChapter.objects.filter(
            ebook_id=ebook_id,
            order=chapter.order - 1,
            status=EbookChapter.Status.COMPLETED,
        )
        .order_by("order")
        .first()
    )

    chapter.status = EbookChapter.Status.GENERATING
    chapter.attempt_count = (chapter.attempt_count or 0) + 1
    chapter.save(update_fields=["status", "attempt_count", "updated_at"])
    worker_sio.emit(
        "chapter_status",
        {"ebook_id": ebook_id, "order": chapter.order, "name": chapter.name, "status": chapter.status},
        room=f"room_{ebook_id}",
    )

    raw_outline = chapter.ebook.outline
    outline_items = raw_outline if isinstance(raw_outline, list) else []
    current_outline = next(
        (
            item
            for item in outline_items
            if isinstance(item, dict) and item.get("order") == chapter.order
        ),
        {},
    )

    chain = (
        ChatPromptTemplate.from_messages([
            ("system", CHAPTER_DRAFT_PROMPT),
            ("user", "Do as instructed"),
        ])
        | chapter_generate_model
    )

    try:
        result = chain.invoke({
            "book_title": chapter.ebook.title,
            "short_description": chapter.ebook.short_description,
            "user_prompt": chapter.ebook.prompt,
            "persona_summary": state.get("persona_summary", ""),
            "retrieved_context": state.get("retreived_context_summary", "") or "None",
            "outline_order": chapter.order,
            "outline_title": chapter.name,
            "outline_description": current_outline.get("description", ""),
            "outline_estimated_pages": current_outline.get("estimated_pages", 2),
            "past_chapter_summary": getattr(past_chapter, "summary", "") or "None",
        })

        with transaction.atomic():
            ChapterBlock.objects.filter(chapter=chapter).delete()
            ChapterBlock.objects.bulk_create([
                ChapterBlock(
                    chapter=chapter,
                    order=block.order,
                    block_type=block.block_type,
                    content=block.content,
                    metadata=_block_metadata(block),
                )
                for block in result.blocks
            ])

            chapter.summary = result.summary
            chapter.status = EbookChapter.Status.COMPLETED
            chapter.last_error = ""
            chapter.save(update_fields=["summary", "status", "last_error", "updated_at"])

            Ebook.objects.filter(pk=ebook_id).update(
                last_completed_chapter=chapter.order,
                status=Ebook.Status.DRAFTING,
            )

        worker_sio.emit(
            "chapter_status",
            {"ebook_id": ebook_id, "order": chapter.order, "name": chapter.name, "status": EbookChapter.Status.COMPLETED},
            room=f"room_{ebook_id}",
        )

        return {
            "stage": "drafting_chapters",
            "current_chapter_order": chapter.order + 1,
            "last_error": "",
        }

    except Exception as exc:
        chapter.status = EbookChapter.Status.FAILED
        chapter.failed_count = (chapter.failed_count or 0) + 1
        chapter.last_error = str(exc)
        chapter.save(update_fields=["status", "failed_count", "last_error", "updated_at"])
        worker_sio.emit(
            "chapter_status",
            {"ebook_id": ebook_id, "order": chapter.order, "name": chapter.name, "status": chapter.status, "error": str(exc)},
            room=f"room_{ebook_id}",
        )

        return {
            "stage": "failed",
            "current_chapter_order": chapter.order,
            "last_error": str(exc),
            "retry_count": (state.get("retry_count") or 0) + 1,
        }

    
    
    
    
    
    

    
