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
from .models import Ebook,EbookChapter,ChapterBlock,EbookThemeModel
from .tasks import generate_ebook_task,resume_generation,retry_generation
from core.sockets import sio
from asgiref.sync import async_to_sync
from django.db.models import Prefetch
from .serializers import EbookSerializer,PlainEbookSerialiser
from django.template.loader import render_to_string
from .nomrlaisers import normalise_db_ebook
import weasyprint


THEME_TEMPLATE_MAP = {
    "minimalist": "ebooks/themes/minimalist_html_theme.html",
    "editorial": "ebooks/themes/editorial_html_theme.html",
    "technical": "ebooks/themes/technical_html_theme.html",
    "atelier": "ebooks/themes/atelier_html_theme.html",
    "noir": "ebooks/themes/noir_html_theme.html",
    "academic": "ebooks/themes/academic_html_theme.html",
    "nordic": "ebooks/themes/nordic_html_theme.html",
}


def _resolve_theme_template(selected_theme, template_key_override=None):
    key = template_key_override or (selected_theme.template_key if selected_theme else "minimalist")
    return THEME_TEMPLATE_MAP.get(key, "ebooks/themes/minimalist_html_theme.html")


class EbookView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    def get(self, request):

    
        ebooks = Ebook.objects.filter(user__id=request.user.id)
        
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
        ebook = get_object_or_404(Ebook, id=ebookId, user__id=request.user.id)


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
    def get(self, request, ebookId):
          blocks_qs = ChapterBlock.objects.order_by("order", "id")

          chapters_qs = (
                EbookChapter.objects.order_by("order", "id")
                .prefetch_related(Prefetch("chapter_blocks", queryset=blocks_qs))
            )

          themes_qs = EbookThemeModel.objects.order_by("-is_prior", "-is_ai_suggested", "-created_at")

          ebooks = (
                Ebook.objects.filter(id=ebookId, user__id=request.user.id)
                .prefetch_related(
                    Prefetch("chapters", queryset=chapters_qs),
                    Prefetch("ebook_themes", queryset=themes_qs),
                )
            )
          serialiser = EbookSerializer(ebooks,many=True)
          
          return Response({"data":serialiser.data},status=status.HTTP_200_OK)


class EbookThemeListView(APIView):
    def get(self, request, ebookId):
        params = request.query_params

        include_cross_book = params.get("include_cross_book", "false").lower() == "true"
        theme_id = params.get("theme_id")
        tags = params.getlist("tag")

        themes_qs = EbookThemeModel.objects.order_by("-is_prior", "-is_ai_suggested", "-created_at")
        themes = (
            themes_qs.filter(created_by__id=request.user.id)
            if include_cross_book
            else themes_qs.filter(ebook__id=ebookId, ebook__user__id=request.user.id)
        )
        if theme_id:
            themes = themes.filter(id=theme_id)

        has_theme_filter = "theme_id" in params

        return Response(
            {
                "ebook_id": ebookId,
                "theme_id": theme_id,
                "include_cross_book": include_cross_book,
                "tags": tags,
                "has_theme_filter": has_theme_filter,
                "themes": list(
                    themes.values(
                        "id",
                        "slug",
                        "name",
                        "rationale",
                        "template_key",
                        "tokens",
                        "is_prior",
                        "is_ai_suggested",
                    )
                ),
            },
            status=status.HTTP_200_OK,
        )


class EbookThemeDetailView(APIView):
    def get(self,request,ebookId,themeId):
        theme = EbookThemeModel.objects.filter(ebook__id=ebookId, ebook__user__id=request.user.id, id=themeId).first()

        if not theme:
            return Response(status=status.HTTP_404_NOT_FOUND)
        
        return Response(
            {
                "theme": {
                    "id": theme.id,
                    "slug": theme.slug,
                    "name": theme.name,
                    "rationale": theme.rationale,
                    "template_key": theme.template_key,
                    "tokens": theme.tokens,
                    "is_prior": theme.is_prior,
                    "is_ai_suggested": theme.is_ai_suggested,
                }
            },
            status=status.HTTP_200_OK,
        )


class EbookPreviewView(APIView):
    # view the ebook pdf
    
    def get(self,request,ebookId):
        query = request.query_params
        theme_id = query.get("theme_id")
        template_key_override = query.get("template_key")
        blocks_qs = ChapterBlock.objects.order_by("order", "id")

        chapters_qs = (
            EbookChapter.objects.order_by("order", "id")
            .prefetch_related(Prefetch("chapter_blocks", queryset=blocks_qs))
        )

        themes_qs = EbookThemeModel.objects.order_by("-is_prior", "-is_ai_suggested", "-created_at")

        ebook = (
            Ebook.objects.filter(id=ebookId, user__id=request.user.id)
            .prefetch_related(
                Prefetch("chapters", queryset=chapters_qs),
                Prefetch("ebook_themes", queryset=themes_qs),
            )
            .first()
        )
        if not ebook:
            return Response(status=status.HTTP_404_NOT_FOUND)

        themes = list(ebook.ebook_themes.all())
        selected_theme = None
        if theme_id:
            selected_theme = next((t for t in themes if str(t.id) == str(theme_id)), None)
            if not selected_theme:
                selected_theme = EbookThemeModel.objects.filter(id=theme_id, created_by__id=request.user.id).first()
        if not selected_theme:
            selected_theme = next((t for t in themes if t.is_prior), None) or (themes[0] if themes else None)

        theme_data = selected_theme.tokens if selected_theme else {}
        template_path = _resolve_theme_template(selected_theme, template_key_override)

        normalised = normalise_db_ebook(ebook).model_dump()

        html = render_to_string(
            template_path,
            {"book":normalised,"tokens":theme_data}
        )
        return HttpResponse(html, content_type="text/html; charset=utf-8")


class EbookDownloadView(APIView):
    # view the ebook pdf

    def get(self,request,ebookId):
        query = request.query_params
        theme_id = query.get("theme_id")
        template_key_override = query.get("template_key")
        blocks_qs = ChapterBlock.objects.order_by("order", "id")

        chapters_qs = (
            EbookChapter.objects.order_by("order", "id")
            .prefetch_related(Prefetch("chapter_blocks", queryset=blocks_qs))
        )

        themes_qs = EbookThemeModel.objects.order_by("-is_prior", "-is_ai_suggested", "-created_at")
        ebook = (
            Ebook.objects.filter(id=ebookId, user__id=request.user.id)
            .prefetch_related(
                Prefetch("chapters", queryset=chapters_qs),
                Prefetch("ebook_themes", queryset=themes_qs),
            )
            .first()
        )
        if not ebook:
            return Response(status=status.HTTP_404_NOT_FOUND)

        themes = list(ebook.ebook_themes.all())
        selected_theme = None
        if theme_id:
            selected_theme = next((t for t in themes if str(t.id) == str(theme_id)), None)
            if not selected_theme:
                selected_theme = EbookThemeModel.objects.filter(id=theme_id, created_by__id=request.user.id).first()
        if not selected_theme:
            selected_theme = next((t for t in themes if t.is_prior), None) or (themes[0] if themes else None)

        theme_data = selected_theme.tokens if selected_theme else {}
        template_path = _resolve_theme_template(selected_theme, template_key_override)

        normalised = normalise_db_ebook(ebook).model_dump()

        html = render_to_string(
            template_path,
            {"book":normalised,"tokens":theme_data}
        )

        pdf_bytes = weasyprint.HTML(string=html,base_url=request.build_absolute_uri("/")).write_pdf()
        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="ebook_{ebook.id}.pdf"'
        response["X-Content-Type-Options"] = "nosniff"
        return response


class EbookRetryView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, ebookId):
        ebook = get_object_or_404(Ebook, id=ebookId, user__id=request.user.id)

        if ebook.status != Ebook.Status.FAILED:
            return Response(
                {"error": f"Ebook is currently '{ebook.status}', only failed ebooks can be retried."},
                status=status.HTTP_409_CONFLICT,
            )

        socket_id = request.data.get("socket_id")
        if socket_id:
            try:
                async_to_sync(sio.enter_room)(sid=socket_id, room=f"room_{ebook.id}")
            except Exception:
                pass

        with transaction.atomic():
            ebook.status = Ebook.Status.QUEUED
            ebook.save(update_fields=["status", "updated_at"])
            transaction.on_commit(lambda: retry_generation.delay(ebook.id))

        return Response(
            {
                "message": "Retry queued from last checkpoint.",
                "ebook_id": ebook.id,
            },
            status=status.HTTP_202_ACCEPTED,
        )