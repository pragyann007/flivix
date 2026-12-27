import socketio
from channels.db import database_sync_to_async
from apps.ebooks.models import Ebook
REDIS_URI = "redis://localhost:6379/0"

mgr= socketio.AsyncRedisManager(REDIS_URI)




sio = socketio.AsyncServer(
    async_mode = "asgi",
    cors_allowed_origins = "*",
    client_manager=mgr

)


@sio.event
async def connect(sid,environ):
    print(f"New socket connected {sid}")

    await sio.emit("welcome",{"msg":"Connected to Django Socket!"},to=sid)


@database_sync_to_async
def get_ebook_snapshot(ebook_id):
  try:
    ebook = Ebook.objects.get(id=ebook_id)
    return {
        "ebook_id": ebook.id,
        "status": ebook.status,
        "title": ebook.title,
        "short_description": ebook.short_description,
        "outline": ebook.outline,
    }
  except Ebook.DoesNotExist:
    return None

@sio.on("join_ebook_room")
async def handle_join_ebook_room(sid,data):
    
    ebook_id = data.get("ebook_id")

    if not ebook_id:
        return 

    room_id = f"room_{ebook_id}"
    
    await sio.enter_room(sid=sid,room=room_id)
    
    snapshot = await get_ebook_snapshot(ebook_id=ebook_id)

    if snapshot:
        await sio.emit("room_joined",{
            "ebook_id": snapshot["ebook_id"],
            "status": snapshot["status"],
            "title": snapshot["title"],
        },to=sid)
        if snapshot["status"] == Ebook.Status.PAUSED and snapshot.get("outline"):
            await sio.emit("hitl_required",{
                "ebook_id": snapshot["ebook_id"],
                "payload": {
                    "stage": "outline_approval",
                    "ebook_id": snapshot["ebook_id"],
                    "title": snapshot["title"],
                    "short_description": snapshot["short_description"],
                    "generated_outline": snapshot["outline"],
                },
            },to=sid)
        

    