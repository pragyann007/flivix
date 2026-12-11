from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework import status
from rest_framework.response import Response
from rest_framework.parsers import FormParser,JSONParser,MultiPartParser
from .models import KnowledgeSource,KnowledgeChunk
from .service import process_file,extract_text_from_file,split_into_chunks,embed_chunks
from langchain_core.documents import Document
from .persona_service import sync_digital_persona
import logging

logger = logging.getLogger(__name__)
DEFAULT_USER_ID = 2
# Create your views here.

def chunk_text(text,chunk_size=1000):
    pass

class KnowledgeSourceListAPIView(APIView):
    parser_classes=[MultiPartParser,FormParser,JSONParser]

    def get(self,request):
        sources = KnowledgeSource.objects.all()

        data = [{
            "id":s.id,
            "source_type":s.source_type,
            "title":s.title,
            "status":s.status,
            "chunk_count":s.chunk_count,
            "created_at":s.created_at

        } for s in sources ]

        return Response({"results":data},status=status.HTTP_200_OK)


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
                    logger.exception("Failed syncing digital persona for source %s", source.pk)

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

            except Exception as exc:
                source.status = KnowledgeSource.Status.FAILED
                source.error_message = str(exc)

            source.save(update_fields=["chunk_count", "status", "error_message"])
            created_sources.append(source)

        # Unindented outside the `for uploaded_file in files:` loop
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

        created_sources = []

        raw_text = (request.data.get("raw_text") or "").strip()
        custom_title = (request.data.get("title") or "").strip()


        if raw_text:
            source = KnowledgeSource.objects.create(
                source_type = KnowledgeSource.SourceType.TEXT,
                title = custom_title or raw_text[:50],
                raw_text=raw_text,
                status=KnowledgeSource.Status.PROCESSING
            )

            doc = Document(
                page_content=raw_text,
                metadata={"source": source.title or "Unknown"}
            )

            chunks = split_into_chunks([doc])

            KnowledgeChunk.objects.bulk_create(
                [
                    KnowledgeChunk(source=source,chunk_index=i,content=text_piece.page_content) for i,text_piece in enumerate(chunks)

                ]
            )

            source.chunk_count  = len(chunks)
            source.status =- KnowledgeSource.Status.READY
            source.save(update_fields=["chunk_count","status"])
            created_sources.append(source)

        files = request.FILES.getlist("files")

        for uploaded_file in files:
            source = KnowledgeSource.objects.create(
                source_type=KnowledgeSource.SourceType.FILE,
                title = custom_title or uploaded_file.name,
                file=uploaded_file,
                status=KnowledgeSource.Status.PROCESSING
            )
            new_path = process_file(uploaded_file=uploaded_file)

            try:
                extracted = extract_text_from_file(new_path)
                chunks = split_into_chunks(extracted)

                KnowledgeChunk.objects.bulk_create(
                    [
                        KnowledgeChunk(source=source,chunk_index = i , content = text_piece.page_content) for i,text_piece in enumerate(chunks)
                    ]
                )
                source.chunk_count  = len(chunks)
                source.status =KnowledgeSource.Status.READY
               
                source.error_message=""

            except Exception as exc:
                source.status =KnowledgeSource.Status.FAILED
                source.error_message=str(exc)

            source.save(update_fields=["chunk_count","status"])
            created_sources.append(source)

            if not created_sources:
                return Response(
                    {"error":"Provide raw_text or at lekast one raw file"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            payload = [
                {
                    "id":s.id,
                    "source_type":s.source_type,
                    "title":s.title,
                    "status":s.status,
                    "chunk_count":s.chunk_count,
                    "error_message":s.error_message
                }
                for s in created_sources
            ]

        return Response({"created":payload},status=status.HTTP_201_CREATED)