from django.contrib.auth.models import User
from django.db import models
from django.utils.translation import gettext_lazy as _


class Ebook(models.Model):
    class Status(models.TextChoices):
        QUEUED = "queued", _("Queued")
        DRAFTING = "drafting", _("Drafting")
        PAUSED = "paused", _("Paused")
        COMPLETED = "completed", _("Completed")
        FAILED = "failed", _("Failed")

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="ebooks")
    title = models.CharField(max_length=255, blank=True)
    short_description = models.TextField(blank=True)
    prompt = models.TextField()
    source_context = models.TextField(blank=True)
    desired_pages = models.PositiveIntegerField(default=10)
    actual_pages = models.PositiveIntegerField(null=True, blank=True)
    last_completed_chapter = models.PositiveIntegerField(default=0)
    outline = models.JSONField(default=dict, blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.QUEUED,
        db_index=True,
    )
    metadata = models.JSONField(default=dict, blank=True)
    file_path = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title or f"Ebook #{self.pk}"


class EbookChapter(models.Model):
    class Status(models.TextChoices):
        QUEUED = "queued", _("Queued")
        PENDING = "pending", _("Pending")
        GENERATING = "generating", _("Generating")
        COMPLETED = "completed", _("Completed")
        FAILED = "failed", _("Failed")

    ebook = models.ForeignKey(Ebook, on_delete=models.CASCADE, related_name="chapters")
    name = models.CharField(max_length=255)
    order = models.PositiveIntegerField()
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    attempt_count = models.PositiveIntegerField(default=0)
    failed_count = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order"]
        constraints = [
            models.UniqueConstraint(
                fields=["ebook", "order"],
                name="unique_chapter_order_per_ebook",
            )
        ]

    def __str__(self):
        return f"{self.ebook_id} - Ch.{self.order}: {self.name}"


class ChapterBlock(models.Model):
    class BlockType(models.TextChoices):
        PROSE = "prose", _("Prose")
        MIND_MAP = "mind_map", _("Mind Map")
        CHART = "chart", _("Chart")
        DIAGRAM = "diagram", _("Diagram")
        CALLOUT = "callout", _("Callout")
        CODE = "code", _("Code")
        ICON = "icon", _("Icon")
        IMAGE = "image", _("Image")

    chapter = models.ForeignKey(
        EbookChapter, on_delete=models.CASCADE, related_name="chapter_blocks"
    )
    order = models.PositiveIntegerField()
    block_type = models.CharField(
        max_length=20,
        choices=BlockType.choices,
        default=BlockType.PROSE,
        db_index=True,
    )
    content = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order"]
        constraints = [
            models.UniqueConstraint(
                fields=["chapter", "order"],
                name="unique_block_order_per_chapter",
            )
        ]

    def __str__(self):
        return f"Ch.{self.chapter_id} [{self.block_type}] #{self.order}"