from pydantic import BaseModel, Field
from typing import Literal

BlockTypeLiteral = Literal[
    # Core Narrative & Emphasis
    "prose",
    "quote",
    "callout",
    # High-Impact Visual Anchors
    "stat_highlight",
    "comparison",
    "timeline",
    "checklist",
    "icon_grid",
    "table",
    # Diagrams, Data & Media
    "diagram",
    "chart",
    "code",
    "image",
]


class ChapterOutlineItem(BaseModel):
    order: int = Field(ge=1, description="Chapter sequence number (1, 2, 3...)")
    title: str = Field(min_length=3, description="Title for this chapter")
    description: str = Field(
        min_length=3,
        description="Detailed instructions for what the next generation node should cover in this chapter"
    )
    estimated_pages: int = Field(ge=1, le=6, description="Estimated pages needed for this chapter")


class OutlineSchema(BaseModel):
    book_title: str = Field(min_length=3, description="Title for this book")
    short_description: str = Field(min_length=3, description="Short description of what this book is about")
    actual_pages: int = Field(ge=1, le=40, description="Total estimated pages for the entire book")
    outline: list[ChapterOutlineItem] = Field(
        min_length=3,
        max_length=15,
        description="Ordered list of chapters (aim for multiple substantive chapters, capped at 15)"
    )

    @property
    def total_chapters(self) -> int:
        return len(self.outline)
    
    
from typing import Annotated, Literal, Union
from pydantic import BaseModel, Field


class ProseMetadata(BaseModel):
    style: Literal["body", "lead"] = "body"
    section: str | None = None


class QuoteMetadata(BaseModel):
    author: str = ""
    context: str = ""


class CalloutMetadata(BaseModel):
    variant: Literal["info", "tip", "warning", "danger"] = "info"
    title: str = ""


class StatHighlightMetadata(BaseModel):
    value: str = Field(description="Short metric/KPI e.g. '504 Timeout' or '0 bytes'")
    label: str = Field(description="Concise label for the metric")
    context: str = ""


class ComparisonRow(BaseModel):
    left: str
    right: str


class ComparisonMetadata(BaseModel):
    left_title: str = "Option A"
    right_title: str = "Option B"
    rows: list[ComparisonRow] = Field(min_length=1)


class ChecklistMetadata(BaseModel):
    items: list[str] = Field(min_length=1)


class CodeMetadata(BaseModel):
    language: str = "text"
    caption: str = ""
    filename: str = ""


class DiagramMetadata(BaseModel):
    engine: Literal["mermaid", "ascii"] = "ascii"
    syntax: str = ""
    caption: str = ""


class BaseBlockSchema(BaseModel):
    order: int = Field(ge=1)
    content: str = Field(min_length=1)


class ProseBlock(BaseBlockSchema):
    block_type: Literal["prose"]
    metadata: ProseMetadata = Field(default_factory=ProseMetadata)


class QuoteBlock(BaseBlockSchema):
    block_type: Literal["quote"]
    metadata: QuoteMetadata = Field(default_factory=QuoteMetadata)


class CalloutBlock(BaseBlockSchema):
    block_type: Literal["callout"]
    metadata: CalloutMetadata = Field(default_factory=CalloutMetadata)


class StatHighlightBlock(BaseBlockSchema):
    block_type: Literal["stat_highlight"]
    metadata: StatHighlightMetadata


class ComparisonBlock(BaseBlockSchema):
    block_type: Literal["comparison"]
    metadata: ComparisonMetadata


class ChecklistBlock(BaseBlockSchema):
    block_type: Literal["checklist"]
    metadata: ChecklistMetadata


class CodeBlock(BaseBlockSchema):
    block_type: Literal["code"]
    metadata: CodeMetadata = Field(default_factory=CodeMetadata)


class DiagramBlock(BaseBlockSchema):
    block_type: Literal["diagram"]
    metadata: DiagramMetadata


ChapterBlockSchema = Annotated[
    Union[
        ProseBlock,
        QuoteBlock,
        CalloutBlock,
        StatHighlightBlock,
        ComparisonBlock,
        ChecklistBlock,
        CodeBlock,
        DiagramBlock,
    ],
    Field(discriminator="block_type"),
]


class ChapterDraftSchema(BaseModel):
    summary: str = Field(min_length=20)
    blocks: list[ChapterBlockSchema]