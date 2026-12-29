from typing import Literal, TypedDict

GraphStage = Literal[
    "init",
    "context_ready",
    "outline_ready",
    "theme_ready",
    "drafting_chapters",
    "completed",
    "paused",
    "failed",
]


class EbookGraphState(TypedDict, total=False):
    ebook_id: int
    user_id: int
    thread_id: str

    user_prompt: str
    source: str

    stage: GraphStage
    human_stage: str
    feedback: str
    current_chapter_order: int
    total_chapters: int
    target_pages: int
    actual_pages: int

    total_outline_revision_count: int

    persona_summary: str
    domain_expertise: str
    preferred_theme: str
    retreived_context_summary: str

    theme_ids: list[int]
    selected_theme_id: int | None

    last_error: str
    retry_count: int