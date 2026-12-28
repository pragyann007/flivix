from rest_framework import serializers
from .models import ChapterBlock, Ebook, EbookChapter


class ChapterBlockSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChapterBlock
        fields = [
            "id",
            "order",
            "block_type",
            "content",
            "metadata",
            "created_at",
            "updated_at",
        ]


class EbookChapterSerializer(serializers.ModelSerializer):
    chapter_blocks = ChapterBlockSerializer(many=True, read_only=True)

    class Meta:
        model = EbookChapter
        fields = [
            "id",
            "name",
            "order",
            "status",
            "summary",
            "attempt_count",
            "failed_count",
            "last_error",
            "chapter_blocks",
            "created_at",
            "updated_at",
        ]


class EbookSerializer(serializers.ModelSerializer):
    chapters = EbookChapterSerializer(many=True, read_only=True)

    class Meta:
        model = Ebook
        fields = [
            "id",
            "title",
            "short_description",
            "prompt",
            "source_context",
            "desired_pages",
            "actual_pages",
            "last_completed_chapter",
            "outline",
            "status",
            "metadata",
            "file_path",
            "chapters",
            "created_at",
            "updated_at",
        ]
        
class PlainEbookSerialiser(serializers.ModelSerializer):
    
    class Meta:
        model=Ebook
        fields="__all__"