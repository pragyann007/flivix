from celery import shared_task
import time
from .models import Ebook
from .services import generate_ebook




@shared_task
def generate_ebook_task(ebook_id,user_id):
   room_id = f"room_{ebook_id}"


   ebook = Ebook.objects.get(id=ebook_id)
   
   ebook.status = Ebook.Status.DRAFTING
   ebook.save()
   
   
   generate_ebook(ebook_data=ebook,user_id=user_id,room_id=room_id)