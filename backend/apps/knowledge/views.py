import logging
import os

from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from langchain_core.documents import Document
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import DigitalPersona, KnowledgeChunk, KnowledgeSource
from .persona_service import sync_digital_persona
from .service import (
    embed_chunks,
    extract_text_from_file,
    process_file,
    split_into_chunks,
)

logger = logging.getLogger(__name__)
DEFAULT_USER_ID = 3


@method_decorator(csrf_exempt, name="dispatch")
class KnowledgeSourceListAPIView(APIView):
    authentication_classes = []
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        sources = KnowledgeSource.objects.all()

        data = [
            {
                "id": s.id,
                "source_type": s.source_type,
                "title": s.title,
                "status": s.status,
                "chunk_count": s.chunk_count,
                "created_at": s.created_at,
            }
            for s in sources
        ]

        return Response({"results": data}, status=status.HTTP_200_OK)

    def post(self, request):
        created_sources = []

        raw_text = (request.data.get("raw_text") or "").strip()
        custom_title = (request.data.get("title") or "").strip()

        if raw_text:
            source = KnowledgeSource.objects.create(
                source_type=KnowledgeSource.SourceType.TEXT,
                title=custom_title or raw_text[:50],
                raw_text=raw_text,
                status=KnowledgeSource.Status.PROCESSING,
            )
            try:
                doc = Document(
                    page_content=raw_text,
                    metadata={"source": source.title or "Unknown"},
                )
                chunks = split_into_chunks([doc])
                embeddings = embed_chunks(chunks=chunks)

                if len(chunks) != len(embeddings):
                    raise ValueError("Chunk count and embedding count mismatch.")

                KnowledgeChunk.objects.bulk_create(
                    [
                        KnowledgeChunk(
                            source=source,
                            chunk_index=i,
                            content=chunk.page_content,
                            embedding=vector,
                        )
                        for i, (chunk, vector) in enumerate(zip(chunks, embeddings))
                    ]
                )

                source.chunk_count = len(chunks)
                source.status = KnowledgeSource.Status.READY
                source.error_message = ""
                source.save(update_fields=["chunk_count", "status", "error_message"])

                try:
                    sync_digital_persona(raw_text, user_id=DEFAULT_USER_ID)
                except Exception:
                    logger.exception(
                        "Failed syncing digital persona for text source %s", source.pk
                    )

            except Exception as exc:
                source.status = KnowledgeSource.Status.FAILED
                source.error_message = str(exc)
                source.save(update_fields=["status", "error_message"])

            created_sources.append(source)

        files = request.FILES.getlist("files")

        for uploaded_file in files:
            source = KnowledgeSource.objects.create(
                source_type=KnowledgeSource.SourceType.FILE,
                title=custom_title or uploaded_file.name,
                file=uploaded_file,
                status=KnowledgeSource.Status.PROCESSING,
            )
            new_path = process_file(uploaded_file=uploaded_file)

            try:
                extracted = extract_text_from_file(new_path)
                chunks = split_into_chunks(extracted)
                embeddings = embed_chunks(chunks=chunks)

                if len(chunks) != len(embeddings):
                    raise ValueError("Chunk count and embedding count mismatch.")

                KnowledgeChunk.objects.bulk_create(
                    [
                        KnowledgeChunk(
                            source=source,
                            chunk_index=i,
                            content=text_piece.page_content,
                            embedding=vector,
                        )
                        for i, (text_piece, vector) in enumerate(zip(chunks, embeddings))
                    ]
                )

                source.chunk_count = len(chunks)
                source.status = KnowledgeSource.Status.READY
                source.error_message = ""
                source.save(update_fields=["chunk_count", "status", "error_message"])

                extracted_text = "\n\n".join(
                    doc.page_content for doc in extracted if doc.page_content
                ).strip()
                if extracted_text:
                    try:
                        sync_digital_persona(extracted_text, user_id=DEFAULT_USER_ID)
                    except Exception:
                        logger.exception(
                            "Failed syncing digital persona for file source %s",
                            source.pk,
                        )

            except Exception as exc:
                source.status = KnowledgeSource.Status.FAILED
                source.error_message = str(exc)
                source.save(update_fields=["status", "error_message"])
            finally:
                if new_path and os.path.exists(new_path):
                    os.remove(new_path)

            created_sources.append(source)

        if not created_sources:
            return Response(
                {"error": "Provide raw_text or at least one file."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payload = [
            {
                "id": s.id,
                "source_type": s.source_type,
                "title": s.title,
                "status": s.status,
                "chunk_count": s.chunk_count,
                "error_message": s.error_message,
            }
            for s in created_sources
        ]

        return Response({"created": payload}, status=status.HTTP_201_CREATED)


@method_decorator(csrf_exempt, name="dispatch")
class KnowledgeSourceDetailAPIView(APIView):
    authentication_classes = []
    def delete(self, request, pk):
        knowledge = get_object_or_404(KnowledgeSource, id=pk)
        knowledge.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@method_decorator(csrf_exempt, name="dispatch")
class DigitalPersonaAPIView(APIView):
    def _serialize_persona(self, persona: DigitalPersona) -> dict:
        return {
            "id": persona.id,
            "user_id": persona.user_id,
            "current_persona": persona.current_persona,
        }
    def _resolve_user_id(self, request) -> int:
        raw_id = request.query_params.get("user_id") or request.data.get("user_id")
        if raw_id is not None:
            try:
                return int(raw_id)
            except (TypeError, ValueError):
                pass
        return DEFAULT_USER_ID

    def get(self, request):
        user_id = self._resolve_user_id(request)
        persona = DigitalPersona.objects.filter(user_id=user_id).first()

        if not persona:
            return Response(
                {"error": "Digital persona not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({"data": self._serialize_persona(persona)}, status=status.HTTP_200_OK)

    def put(self, request):
        user_id = request.user.id if request.user.is_authenticated else DEFAULT_USER_ID
        persona, _ = DigitalPersona.objects.get_or_create(user_id=user_id)

        new_persona = (request.data.get("current_persona") or "").strip()
        if not new_persona:
            return Response(
                {"error": "current_persona is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        persona.current_persona = new_persona
        persona.save(update_fields=["current_persona"])

        return Response({"data": self._serialize_persona(persona)}, status=status.HTTP_200_OK)

    def delete(self, request):
        user_id = request.user.id if request.user.is_authenticated else DEFAULT_USER_ID
        persona = DigitalPersona.objects.filter(user_id=user_id).first()

        if not persona:
            return Response(
                {"error": "Digital persona not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        persona.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)