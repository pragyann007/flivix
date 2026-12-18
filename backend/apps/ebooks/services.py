from ai.graphs.ebook_generation_builder import graph
from ai.graphs.state import EbookGraphState
from ai.graphs.state import EbookGraphState
from asgiref.sync import sync_to_async
from sockets.emitter import woker_sio
from .models import Ebook
import asyncio


async def _stream_ebook_graph(initial_state,config,room_id,ebook_id):
    
    async for event in graph.astream_events(initial_state,config=config,version="v2"):
        kind = event["event"]

        if kind == "on_chain_start":
            node_name = event.get("name")

            if node_name in ():
                woker_sio.emit("ebook_step",{"ebook_id":ebook_id,"node":node_name,"status":"running"},room = room_id)
        
    state_snapshot = await graph.aget_state(config=config)

    if state_snapshot.next :
        await sync_to_async(Ebook.objects.filter(id=ebook_id).update)(
        status=Ebook.Status.WAITING_APPROVAL
    )
        
        interrupt_payload = (
            state_snapshot.tasks[0].interrupts[0].value if state_snapshot.tasks and state_snapshot.tasks[0].interrupts else {}
        )
        
        woker_sio.emit("hitl_required",{"ebook_id":ebook_id,"payload":interrupt_payload},room=room_id)

    else:
        await sync_to_async(Ebook.objects.filter(id=ebook_id).update)(
        status=Ebook.Status.COMPLETED
    )
        woker_sio.emit(
            "ebook_completed",
            {"ebook_id": ebook_id, "status": "COMPLETED"},
            room=room_id,
        )


def generate_ebook(ebook_data,user_id,room_id):
    thread_id =  f"ebook_{ebook_data.id}"
    config = {"configurable": {"thread_id": thread_id}}
    
    initial_state = EbookGraphState(
        ebook_id=ebook_data.id,
        user_id=user_id,
        thread_id=thread_id,
        user_prompt=ebook_data.prompt,
        source=ebook_data.source_context,
        target_pages=ebook_data.desired_pages,
        stage="init"
        
    )
    asyncio.run(
      _stream_ebook_graph(initial_state, config, room_id, ebook_data.id)
  )
 