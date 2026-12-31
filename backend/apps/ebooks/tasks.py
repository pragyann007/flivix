from celery import shared_task
from django.db import close_old_connections
from .models import Ebook
from .services import generate_ebook,resume_ebook,retry_ebook
from celery import Task
from apps.ebooks.sockets.emitter import worker_sio
class EbookTask(Task):
    def on_failure(self, exc, task_id, args, kwargs, einfo):
        ebook_id = kwargs.get("ebook_id") or (args[0] if args else None)
        close_old_connections()
        if ebook_id:
            try:
                Ebook.objects.filter(id=ebook_id).update(status=Ebook.Status.FAILED)
                worker_sio.emit(
                    "ebook_failed",
                    {"ebook_id": ebook_id, "error": str(exc) or "Generation failed after retries."},
                    room=f"room_{ebook_id}",
                )
            except Exception:
                pass
            finally:
                close_old_connections()


@shared_task(
    bind=True,
    base=EbookTask,
    autoretry_for=(Exception,),
    retry_backoff=True,
    max_retries=3,
)
def generate_ebook_task(self, ebook_id, user_id):
    room_id = f"room_{ebook_id}"
    close_old_connections()

    try:
        ebook = Ebook.objects.get(id=ebook_id)
        ebook.status = Ebook.Status.DRAFTING
        ebook.save(update_fields=["status", "updated_at"])
    finally:
        close_old_connections()

    generate_ebook(ebook_data=ebook, user_id=user_id, room_id=room_id)


@shared_task(
    bind=True,
    base=EbookTask,
    autoretry_for=(Exception,),
    retry_backoff=True,
    max_retries=3,
)
def resume_generation(self, ebook_id, in_payload):
    room_id = f"room_{ebook_id}"
    close_old_connections()

    try:
        Ebook.objects.filter(id=ebook_id).update(status=Ebook.Status.DRAFTING)
    finally:
        close_old_connections()

    resume_ebook(ebook_id=ebook_id, room_id=room_id, in_payload=in_payload)


@shared_task(
    bind=True,
    base=EbookTask,
    autoretry_for=(Exception,),
    retry_backoff=True,
    max_retries=3,
)
def retry_generation(self, ebook_id):
    room_id = f"room_{ebook_id}"
    close_old_connections()

    try:
        Ebook.objects.filter(id=ebook_id).update(status=Ebook.Status.DRAFTING)
    finally:
        close_old_connections()

    retry_ebook(ebook_id=ebook_id, room_id=room_id)
