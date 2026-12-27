from rest_framework.views import APIView
from django.http import JsonResponse
from rest_framework.response import Response
from rest_framework import status
import os
from rest_framework.parsers import FormParser,JSONParser,MultiPartParser
from knowledge.service import process_file,extract_text_from_file
from django.db import transaction
from .models import Ebook
from .tasks import generate_ebook_task,resume_generation
from core.sockets import sio
from asgiref.sync import async_to_sync

class EbookView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    def get(self, request):
        return Response({"message": "Hello, this is the Ebook API!"})

    def post(self,request):

        prompt = request.data.get("prompt")

        if not prompt :
            return Response({"message":"Prompt must be given to generate ebooks"},status=status.HTTP_400_BAD_REQUEST)

        socket_id = request.data.get("socket_id")


        resources_files = request.FILES.getlist("files")

        context_resources = []
        
    
        for file in resources_files:
            file_path=process_file(uploaded_file=file)

            try:
                docs = extract_text_from_file(file_path=file_path)

                file_text = "\n".join([doc.page_content for doc in docs])

                context_resources.append(f"---Source:{file.name} ---\n {file_text}")

            finally:
                if file_path and os.path.exists(file_path):
                    os.remove(file_path)

        context_resources_text = "\n\n".join(context_resources) 
        
        with transaction.atomic():
            
        
            ebook = Ebook.objects.create(
                user_id = 1 ,
                title = request.data.get("title",""),
                short_description = request.data.get("short_description",""),
                prompt = prompt,
                source_context = context_resources_text,
                desired_pages = request.data.get("desired_pages",10),
                status = Ebook.Status.QUEUED,
            )
            
            room_id = f"room_{ebook.id}"
            
            if socket_id:

                async_to_sync(sio.enter_room)(sid=socket_id, room=room_id)
                


            
            
            transaction.on_commit(lambda:generate_ebook_task.delay(ebook.id,3)) 
            
       

        
        return Response({"message":"Ebook generation started","ebook_id":ebook.id,"thread_id":f"ebook_{ebook.id}"},status=status.HTTP_202_ACCEPTED)
        


class EbookOutlineApprovalView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, ebookId):
        ebook = get_object_or_404(Ebook, id=ebookId)

        decision = request.data.get("decision")
        if decision not in ("approve", "revise"):
            return Response(
                {"error": "decision must be 'approve' or 'revise'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        revised_prompt = request.data.get("revised_prompt") if decision == "revise" else None
        if decision == "revise" and not revised_prompt:
            return Response(
                {"error": "revised_prompt is required when decision is 'revise'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payload = {
            "decision": decision,
            "revised_prompt": revised_prompt,
        }

        try:
            resume_generation.delay(ebook.id, payload)
        except Exception as e:
            return Response(
                {"error": "Failed to queue generation task.", "details": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {"message": "Approval received and agent started."},
            status=status.HTTP_202_ACCEPTED,
        )
        
        

        


    

            
                


                


