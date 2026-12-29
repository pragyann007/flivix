from rest_framework.views import APIView
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework import status
import os
from rest_framework.parsers import FormParser,JSONParser,MultiPartParser
from knowledge.service import process_file,extract_text_from_file
from django.db import transaction
from django.http import HttpResponse
from .models import Ebook,EbookChapter,ChapterBlock
from .tasks import generate_ebook_task,resume_generation
from core.sockets import sio
from asgiref.sync import async_to_sync
from django.db.models import Prefetch
from .serializers import EbookSerializer,PlainEbookSerialiser
from rest_framework.permissions import AllowAny
from django.template.loader import render_to_string
from .nomrlaisers import normalise_db_ebook
import weasyprint
class EbookView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes=[AllowAny]
    def get(self, request):

    
        ebooks = Ebook.objects.all()
        
        if not ebooks:
            return Response(status=status.HTTP_404_NOT_FOUND)
        serialiser = PlainEbookSerialiser(ebooks,many=True)

        return Response({
           "ebooks":serialiser.data
       },status=status.HTTP_200_OK)


    def post(self,request):
        
        user = request.user 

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
                user = user,
                 
                title = request.data.get("title",""),
                short_description = request.data.get("short_description",""),
                prompt = prompt,
                source_context = context_resources_text,
                desired_pages = request.data.get("desired_pages",10),
                status = Ebook.Status.QUEUED,
                
            )
            
            room_id = f"room_{ebook.id}"
            
            if socket_id:
                try:
                    async_to_sync(sio.enter_room)(sid=socket_id, room=room_id)
                except Exception:
                    pass
                


            
            
            transaction.on_commit(lambda:generate_ebook_task.delay(ebook.id,request.user.id)) 
            
       

        
        return Response({"message":"Ebook generation started","ebook_id":ebook.id,"thread_id":f"ebook_{ebook.id}"},status=status.HTTP_202_ACCEPTED)
        


class EbookOutlineApprovalView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, ebookId):
        ebook = get_object_or_404(Ebook, id=ebookId,user=request.user)


        if ebook.status != Ebook.Status.PAUSED:
            return Response(
                {"error": f"Ebook is currently '{ebook.status}', not awaiting outline approval."},
                status=status.HTTP_409_CONFLICT,
            )

        raw_decision = request.data.get("decision")
        decision = "approve" if raw_decision == "approved" else raw_decision
        if decision not in ("approve", "revise"):
            return Response(
                {"error": "decision must be 'approve' or 'revise'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        revised_prompt = (request.data.get("revised_prompt") or "").strip() if decision == "revise" else None
        if decision == "revise" and not revised_prompt:
            return Response(
                {"error": "revised_prompt is required when decision is 'revise'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        socket_id = request.data.get("socket_id")
        if socket_id:
            try:
                async_to_sync(sio.enter_room)(sid=socket_id, room=f"room_{ebook.id}")
            except Exception:
                pass

        payload = {
            "decision": decision,
            "revised_prompt": revised_prompt,
        }

        try:
            with transaction.atomic():
                ebook.status = Ebook.Status.QUEUED
                ebook.save(update_fields=["status", "updated_at"])
                transaction.on_commit(lambda: resume_generation.delay(ebook.id, payload))
        except Exception as e:
            return Response(
                {"error": "Failed to queue generation task.", "details": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "message": "Approval received and agent started.",
                "ebook_id": ebook.id,
                "decision": decision,
            },
            status=status.HTTP_202_ACCEPTED,
        )


class EbookDetailView(APIView):
    permission_classes=[AllowAny]
    def get(self, request, ebookId):
          blocks_qs = ChapterBlock.objects.order_by("order", "id")

          chapters_qs = (
                EbookChapter.objects.order_by("order", "id")
                .prefetch_related(Prefetch("chapter_blocks", queryset=blocks_qs))
            )

          ebooks = (
                # Ebook.objects.filter(id=ebookId,user__id=request.user.id)
                Ebook.objects.filter(id=ebookId
                                     
                                     
                                     )
                .prefetch_related(Prefetch("chapters", queryset=chapters_qs))
            )
          serialiser = EbookSerializer(ebooks,many=True)
          
          return Response({"data":serialiser.data},status=status.HTTP_200_OK)

            
            
class EbookPreviewView(APIView):
    permission_classes=[AllowAny]
    # view the ebook pdf

    def get(self,request,ebookId):
        blocks_qs = ChapterBlock.objects.order_by("order", "id")

        chapters_qs = (
            EbookChapter.objects.order_by("order", "id")
            .prefetch_related(Prefetch("chapter_blocks", queryset=blocks_qs))
        )

        ebook = (
            # Ebook.objects.filter(id=ebookId,user__id=request.user.id)
            Ebook.objects.filter(id=ebookId )
            .prefetch_related(Prefetch("chapters", queryset=chapters_qs)).first()
        )
        # serialiser = EbookSerializer(ebooks,many=True)
        
        normalised = normalise_db_ebook(ebook).model_dump()
        
        html = render_to_string(
            "ebooks/themes/minimalist_html_theme.html",
            {"book":normalised}
        )
        return HttpResponse(html, content_type="text/html; charset=utf-8")
        
        # return Response({
        #     "html":html,
            
            
        # })
    
        
        


    

class EbookDownloadView(APIView):
    permission_classes=[AllowAny]
    # view the ebook pdf

    def get(self,request,ebookId):
        blocks_qs = ChapterBlock.objects.order_by("order", "id")

        chapters_qs = (
            EbookChapter.objects.order_by("order", "id")
            .prefetch_related(Prefetch("chapter_blocks", queryset=blocks_qs))
        )

        ebook = (
            # Ebook.objects.filter(id=ebookId,user__id=request.user.id)
            Ebook.objects.filter(id=ebookId )
            .prefetch_related(Prefetch("chapters", queryset=chapters_qs)).first()
        )
        # serialiser = EbookSerializer(ebooks,many=True)
        
        normalised = normalise_db_ebook(ebook).model_dump()
        
        
        
        html = render_to_string(
        
        
            "ebooks/themes/minimalist_html_theme.html",
            {"book":normalised}
        )
        
        pdf_bytes = weasyprint.HTML(string=html,base_url=request.build_absolute_uri("/")).write_pdf()
        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="ebook_{ebook.id}.pdf"'
        response["X-Content-Type-Options"] = "nosniff"
        return response
            
        # return Response({
        #     "html":html,
            
            
        # })
    
        
                


                


