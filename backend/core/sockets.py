import socketio

sio = socketio.AsyncServer(
    async_mode = "asgi",
    cors_allowed_origin = "*"

)


@sio.event
async def connect(sid,environ):
    print(f"New socket connected {sid}")

    await sio.emit("welcome",{"msg":"Connected to Django Socket!"},to=sid)

@sio.on("generate")
async def handle_generate(sid,data):
    room_id = "skdkddk"

    await sio.enter_room(sid=sid,room=room_id)

    await sio.emit("status-update",{"info":"PENDING"},room=room_id)
    
@sio.event
async def disconnect(sid):
    print("DISCONNECTED")
    

    
    
    