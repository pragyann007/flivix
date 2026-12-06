from django.db import models

# Create your models here.
class KnowledgeSoucre(models.Model):
    class SourceType(models.TextChoices):
        TEXT = "text","Text"
        FILE = "file","File"


    class Status(models.TextChoices):
        PENDING = "pending","Pending"
        PROCESSING = "processing","Processing"
        READY = "ready","Ready"
        FAILED = "failed","Failed"

    source_type = models.CharField(max_length=16,default=SourceType.TEXT,choices=SourceType)

    title = models.CharField(max_length=255,blank=True)
    raw_test = models.TextField(blank=True)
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
    soucre = models.ForeignKey(
        KnowledgeSoucre,on_delete=models.CASCADE,related_name="chunks"
    )

    chunk_index = models.PositiveIntegerField()
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["chunk_index"]
        
