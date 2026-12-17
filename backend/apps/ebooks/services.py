from ai.graphs.ebook_generation_builder import graph
from ai.graphs.state import EbookGraphState
def generate_ebook(ebook_data,user_id):
    
    initial_state = EbookGraphState(
        ebook_id=ebook_data.id,
        user_id=user_id,
        user_prompt=ebook_data.prompt,
        source=ebook_data.source_context,
        target_pages=ebook_data.desired_pages,
        stage="init"
        
    )
    res = graph.invoke(initial_state)
    
    print("OUTPUT IS",res)
    