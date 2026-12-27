import os
from celery.signals import worker_process_init,worker_process_shutdown
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
from langgraph.checkpoint.postgres import PostgresSaver

_pool:ConnectionPool | None = None
_checkpointer:PostgresSaver | None = None

@worker_process_init.connect
def init_worker_checpointer(**kwargs):
    global _pool,_checkpointer
    db_uri = os.environ.get("DATABASE_URI") or os.environ.get("DATABASE_URL")
    if not db_uri:
        return
    _pool = ConnectionPool(
        conninfo=db_uri,
        min_size=1,
        max_size=5,
        max_idle=300,
        max_lifetime=3600,
        open=True,
        kwargs={
            "autocommit":True,
            "row_factory":dict_row,
            "prepare_threshold":0
        }
    )
    _checkpointer = PostgresSaver(_pool)
    
@worker_process_shutdown.connect
def close_worker_checkpointer(**kwargs):
    global _pool 
    if _pool is not None:
        _pool.close()

def get_checkpointer() -> PostgresSaver:
    if _checkpointer is None:
        raise RuntimeError("Checkpointer not initialized. Are you running inside a Celery worker?")
    return _checkpointer