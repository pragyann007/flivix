import socketio

REDIS_URL = "redis://localhost:6379/0"

# Ek hi write_only instance banao jisko koi bhi service ya task import kar sake
worker_sio = socketio.RedisManager(url=REDIS_URL, write_only=True)
