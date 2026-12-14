from graphs.state import EbookGraphState
from apps.ebooks.models import Ebook
from apps.knowledge.models import DigitalPersona,KnowledgeChunk,KnowledgeSource
from pgvector.django import CosineDistance
from apps.knowledge.service import embed_query

def context_node(state:EbookGraphState):
    """Prepeares and updates the state with the latest user query based data with all tyhe ocntext and sources.
    It is like a retrival phase in rag system

    """
    ebook_id = state["ebook_id"]
    user_id = state["user_id"]    

    user_persona = DigitalPersona.objects.filter(user__id = user_id).first()
    
    ebook = Ebook.objects.get(pk=ebook_id)

    user_prompt = ebook.prompt
    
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

    
    return {"persona_summary":user_persona.current_persona,"retreived_context_summary":context,"stage":"context_ready"}



    
    
    
    