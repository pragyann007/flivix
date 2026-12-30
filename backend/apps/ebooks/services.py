import asyncio
from urllib.parse import quote_plus
from django.conf import settings
from django.db import close_old_connections
from asgiref.sync import sync_to_async
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver

from ai.graphs.ebook_generation_builder import get_ebook_graph
from ai.graphs.state import EbookGraphState
from apps.ebooks.sockets.emitter import worker_sio
from langgraph.types import Command
from .models import Ebook

import selectors
import sys

TRACKED_NODES = {"context_generate_node", "outline_generate_node", "generate_theme", "chapter_node", "human_feedback_node"}


async def _update_ebook(ebook_id, **fields):
    """Update the ebook from the event loop thread.

    The worker keeps connections open for a long time. A pooler can close an
    idle connection at any time, so we drop unusable connections before and
    after the query. Without this the task fails with
    "the connection is closed" and the generation never starts.
    """

    def _run():
        close_old_connections()
        try:
            Ebook.objects.filter(id=ebook_id).update(**fields)
        finally:
            close_old_connections()

    await sync_to_async(_run, thread_sensitive=True)()

def get_django_pg_uri() -> str:
    db = settings.DATABASES["default"]
    user = quote_plus(str(db.get("USER", "")))
    password = quote_plus(str(db.get("PASSWORD", "")))
    host = db.get("HOST") or "localhost"
    port = db.get("PORT") or "5432"
    name = db["NAME"]
    return f"postgresql://{user}:{password}@{host}:{port}/{name}"

async def _stream_ebook_graph(initial_state, config, room_id, ebook_id,is_hitl:bool,in_payload):
    
    print("STEP1 GR",is_hitl)
    db_uri = get_django_pg_uri()

    # AsyncPostgresSaver is required because we use astream_events & aget_state
    async with AsyncPostgresSaver.from_conn_string(db_uri) as checkpointer:
        print("STEP2 GR",is_hitl)
        graph = get_ebook_graph(checkpointer=checkpointer)

        async for event in graph.astream_events(initial_state, config=config, version="v2") if not is_hitl else graph.astream_events(Command(
            resume=in_payload,
           
            
        ),config=config,version="v2") :
            kind = event["event"]

            if kind == "on_chain_start":
                node_name = event.get("name")
                if node_name in TRACKED_NODES:
                    worker_sio.emit(
                        "ebook_step",
                        {"ebook_id": ebook_id, "node": node_name, "status": "running"},
                        room=room_id,
                    )

        state_snapshot = await graph.aget_state(config=config)

        if is_hitl and not any(task.interrupts for task in state_snapshot.tasks):
            # Nothing is waiting for the human any more. Do not report a
            # paused ebook when the graph has nothing to resume.
            await _update_ebook(ebook_id, status=Ebook.Status.FAILED)
            worker_sio.emit(
                "ebook_failed",
                {
                    "ebook_id": ebook_id,
                    "status": "FAILED",
                    "error": "No pending approval found for this ebook. Start a new generation.",
                },
                room=room_id,
            )
            return
        
        print("FINAL_NEXT:", state_snapshot.next, "STAGE:", (state_snapshot.values or {}).get("stage"))
        print("INTERRUPTS:", [i.value for t in state_snapshot.tasks for i in t.interrupts])

        if state_snapshot.next:
            await _update_ebook(ebook_id, status=Ebook.Status.PAUSED)
            interrupt_payload = (
                state_snapshot.tasks[0].interrupts[0].value
                if state_snapshot.tasks and state_snapshot.tasks[0].interrupts
                else {}
            )
            worker_sio.emit(
                "hitl_required",
                {"ebook_id": ebook_id, "payload": interrupt_payload},
                room=room_id,
            )
        else:
            state_values = state_snapshot.values if isinstance(state_snapshot.values, dict) else {}
            if state_values.get("stage") in ("failed", "blocked"):
                print("STEP3 FAIL",state_values)
                await _update_ebook(ebook_id, status=Ebook.Status.FAILED)
                worker_sio.emit(
                    "ebook_failed",
                    {
                        "ebook_id": ebook_id,
                        "status": "FAILED",
                        "error": state_values.get("last_error") or "Chapter generation failed.",
                    },
                    room=room_id,
                )
            else:
                await _update_ebook(ebook_id, status=Ebook.Status.COMPLETED)
                worker_sio.emit(
                    "ebook_completed",
                    {"ebook_id": ebook_id, "status": "COMPLETED"},
                    room=room_id,
                )

def generate_ebook(ebook_data, user_id, room_id):
    thread_id = f"ebook_{ebook_data.id}"
    config = {"configurable": {"thread_id": thread_id}}

    initial_state = EbookGraphState(
        ebook_id=ebook_data.id,
        user_id=user_id,
        thread_id=thread_id,
        user_prompt=ebook_data.prompt,
        source=ebook_data.source_context,
        target_pages=ebook_data.desired_pages,
        stage="init",
    )
    
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

    asyncio.run(
        # _stream_ebook_graph(initial_state, config, room_id, ebook_data.id)
        _stream_ebook_graph(initial_state=initial_state,config=config,room_id=room_id,ebook_id=ebook_data.id,is_hitl=False,in_payload=None)
    )


def resume_ebook(ebook_id,room_id,in_payload):
    print("RESUMINGGGG")
    
    config = {
        "configurable":{
            "thread_id":f"ebook_{ebook_id}"
        }
    }
    
           
    if sys.platform == "win32":
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        
        
    
    asyncio.run(
        _stream_ebook_graph(initial_state=None,ebook_id=ebook_id,config=config,is_hitl=True,room_id=room_id,in_payload=in_payload)
    )
    
 