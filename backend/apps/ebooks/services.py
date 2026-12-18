from ai.graphs.ebook_generation_builder import graph
from ai.graphs.state import EbookGraphState
from sockets.emitter import woker_sio
def generate_ebook(ebook_data,user_id,room_id):
    
    initial_state = EbookGraphState(
        ebook_id=ebook_data.id,
        user_id=user_id,
        user_prompt=ebook_data.prompt,
        source=ebook_data.source_context,
        target_pages=ebook_data.desired_pages,
        stage="init"
        
    )
    
    # idhar humolog graph.astream_event karenge aur idher see worker+sio se emit karenge evbnts koo uss room k andar brodcast karemge
    # takii agaar kisi user naii 100 tab bhi khol reakhi hai aur bas ek book generate ho raha hai to 100 tabs mein same hi update aayega
    res = graph.invoke(initial_state)
    
    
    
    print("OUTPUT IS",res)
    