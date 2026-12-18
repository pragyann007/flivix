import socketio

REDIS_URI = "redis://localhost:6379/0"

mgr= socketio.AsyncRedisManager(REDIS_URI)




sio = socketio.AsyncServer(
    async_mode = "asgi",
    cors_allowed_origin = "*",
    client_manager=mgr

)


@sio.event
async def connect(sid,environ):
    print(f"New socket connected {sid}")

    await sio.emit("welcome",{"msg":"Connected to Django Socket!"},to=sid)



@sio.on("join_job")
async def on_join_job(sid,data):
    
    job_id = data["job_id"]

    await sio.enter_room(sid=sid,room=job_id)

    await sio.emit("status",{
        "msg":f"Joined room {job_id}"
    },to=sid
                   
                   
                   )
    
    
    