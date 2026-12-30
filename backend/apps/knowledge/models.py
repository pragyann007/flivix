from django.db import models
from pgvector.django import VectorField,HnswIndex
from django.contrib.auth.models import User
# Create your models here.
class KnowledgeSource(models.Model):
    class SourceType(models.TextChoices):
        TEXT = "text","Text"
        FILE = "file","File"


    class Status(models.TextChoices):
        PENDING = "pending","Pending"
        PROCESSING = "processing","Processing"
        READY = "ready","Ready"
        FAILED = "failed","Failed"

    source_type = models.CharField(max_length=16,default=SourceType.TEXT,choices=SourceType)

    user = models.ForeignKey(User,on_delete=models.CASCADE,related_name="knowledge_source")
    title = models.CharField(max_length=255,blank=True)
    raw_text = models.TextField(blank=True)
    file = models.FileField(upload_to="knowledge_sources/",blank=True,null=True)
    status = models.CharField(max_length=16,choices=Status,default=Status.PENDING)
    error_message = models.TextField(blank=True)
    chunk_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title or f"Source {self.pk}"

class KnowledgeChunk(models.Model):
    source = models.ForeignKey(
        KnowledgeSource, on_delete=models.CASCADE, related_name="chunks"
    )

    chunk_index = models.PositiveIntegerField()
    content = models.TextField()
    embedding = VectorField(dimensions=3072, null=True, blank=True, default=None)

    # Quarantine / guardrail metadata (never hard-delete on LLM judge output alone)
    is_quarantined = models.BooleanField(default=False, db_index=True)
    quarantine_reason = models.CharField(max_length=100, blank=True, default="")
    quarantined_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["chunk_index"]
        indexes = [
            models.Index(fields=["source", "is_quarantined"]),
        ]

class DigitalPersona(models.Model):
    current_persona = models.CharField(blank=True)
    user = models.ForeignKey(User,on_delete=models.CASCADE,related_name="digital_persona")

