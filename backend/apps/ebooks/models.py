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
    summary = models.TextField(null=True,blank=True)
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
        # Core Narrative & Emphasis
        PROSE = "prose", _("Prose")
        QUOTE = "quote", _("Pull Quote")
        CALLOUT = "callout", _("Callout Box")

        # High-Impact Visual Anchors (Breaks up walls of text)
        STAT_HIGHLIGHT = "stat_highlight", _("Stat / KPI Highlight")
        COMPARISON = "comparison", _("Comparison Grid (Do vs Don't / Before vs After)")
        TIMELINE = "timeline", _("Step-by-Step Timeline")
        CHECKLIST = "checklist", _("Action Checklist / Protocol")
        ICON_GRID = "icon_grid", _("Feature / Concept Card Grid")
        TABLE = "table", _("Structured Data Table")

        # Diagrams, Data & Media
        DIAGRAM = "diagram", _("Diagram / Mind Map (Mermaid or SVG)")
        CHART = "chart", _("Data Chart")
        CODE = "code", _("Code Snippet")
        IMAGE = "image", _("Editorial Image / Illustration")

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
    

from django.conf import settings
from django.db import models
from django.db.models import Q


class EbookThemeModel(models.Model):
    class TemplateKey(models.TextChoices):
        MINIMALIST = "minimalist", "Minimalist"
        EDITORIAL = "editorial", "Editorial"
        TECHNICAL = "technical", "Technical"
        ATELIER = "atelier", "Atelier"
        NOIR = "noir", "Noir"
        ACADEMIC = "academic", "Academic"
        NORDIC = "nordic", "Nordic"

    ebook = models.ForeignKey(
        Ebook,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ebook_themes",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ebook_themes",
    )

    slug = models.SlugField(max_length=64)
    name = models.CharField(max_length=80)
    rationale = models.CharField(max_length=240, blank=True, default="")
    template_key = models.CharField(
        max_length=32,
        choices=TemplateKey.choices,
        default=TemplateKey.MINIMALIST,
    )

    is_ai_suggested = models.BooleanField(default=False)
    is_prior = models.BooleanField(default=False)

    # Stores the validated ThemeTokens dict directly
    tokens = models.JSONField(default=dict)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ebook_themes"
        ordering = ["-is_prior", "-is_ai_suggested", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["ebook"],
                condition=Q(is_prior=True) & Q(ebook__isnull=False),
                name="unique_prior_theme_per_ebook",
            ),
            models.UniqueConstraint(
                fields=["ebook", "slug"],
                condition=Q(ebook__isnull=False),
                name="unique_theme_slug_per_ebook",
            ),
        ]

    def __str__(self):
        return f"{self.name} ({self.template_key})"
