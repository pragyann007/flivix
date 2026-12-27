from celery import shared_task
import time
from .models import Ebook
from .services import generate_ebook,resume_ebook
from ai.checkpointer.checkpointer import get_checkpointer
from celery import Task
from apps.ebooks.sockets.emitter import worker_sio
class EbookTask(Task):
    def on_failure(self, exc, task_id, args, kwargs, einfo):
        ebook_id = kwargs.get("ebook_id") or (args[0] if args else None)
        if ebook_id:
            Ebook.objects.filter(id=ebook_id).update(status=Ebook.Status.FAILED)
            worker_sio.emit(
                "ebook_failed",
                {"ebook_id": ebook_id, "error": "Generation failed after retries."},
                room=f"room_{ebook_id}",
            )



@shared_task(
    bind=True,
    autoretry_for=(Exception,),    
    retry_backoff=True,              
    max_retries=3,
)
def generate_ebook_task(self,ebook_id,user_id):
   room_id = f"room_{ebook_id}"

  


   ebook = Ebook.objects.get(id=ebook_id)
   
   ebook.status = Ebook.Status.DRAFTING
   ebook.save()
   
   
   generate_ebook(ebook_data=ebook,user_id=user_id,room_id=room_id)
   
@shared_task(
    bind=True,
    autoretry_for=(Exception,),    
    retry_backoff=True,              
    max_retries=3,
)

def resume_generation(self,ebook_id,in_payload):
    
    room_id = f"room_{ebook_id}"

    resume_ebook(ebook_id=ebook_id,room_id=room_id,in_payload=in_payload)
