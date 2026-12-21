from celery import shared_task
import time
from .models import Ebook
from .services import generate_ebook
from ai.checkpointer.checkpointer import get_checkpointer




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