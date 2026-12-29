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
    
from typing import Literal
from pydantic import BaseModel, Field, field_validator, model_validator

HEX_PATTERN = r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$"
HexColor = Field(pattern=HEX_PATTERN)


class ThemeTokens(BaseModel):
    paper: str = Field(pattern=HEX_PATTERN, description="Page background")
    paper_elev: str = Field(pattern=HEX_PATTERN, description="Elevated card/surface background")
    ink: str = Field(pattern=HEX_PATTERN, description="Primary body text")
    muted: str = Field(pattern=HEX_PATTERN, description="Secondary/caption text")
    rule: str = Field(pattern=HEX_PATTERN, description="Primary divider/border")
    rule_soft: str = Field(pattern=HEX_PATTERN, description="Subtle divider/border")
    wash: str = Field(pattern=HEX_PATTERN, description="Tinted block background")
    accent: str = Field(pattern=HEX_PATTERN, description="Brand/primary accent")
    accent_soft: str = Field(pattern=HEX_PATTERN, description="Soft accent tint")
    tip: str = Field(pattern=HEX_PATTERN)
    tip_wash: str = Field(pattern=HEX_PATTERN)
    warn: str = Field(pattern=HEX_PATTERN)
    warn_wash: str = Field(pattern=HEX_PATTERN)
    danger: str = Field(pattern=HEX_PATTERN)
    danger_wash: str = Field(pattern=HEX_PATTERN)
    info: str = Field(pattern=HEX_PATTERN)
    info_wash: str = Field(pattern=HEX_PATTERN)
    code_bg: str = Field(pattern=HEX_PATTERN)
    code_bar: str = Field(pattern=HEX_PATTERN)
    code_ink: str = Field(pattern=HEX_PATTERN)


class ThemeOption(BaseModel):
    slug: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=80)
    rationale: str = Field(max_length=240, description="Why this fits persona, domain, and book vibe")
    template_key: Literal[
        "minimalist",
        "editorial",
        "technical",
        "atelier",
        "noir",
        "academic",
        "nordic",
    ] = Field(
        default="minimalist",
        description="Layout template family; expand Literal as new layouts ship",
    )
    is_ai_suggested: bool = Field(
        default=False,
        description="True for recommended options aligned with persona/vibe",
    )
    is_prior: bool = Field(
        default=False,
        description="Default fallback choice; exactly one option per generation must be True",
    )
    tokens: ThemeTokens

    @field_validator("slug")
    @classmethod
    def normalize_slug(cls, v: str) -> str:
        return v.strip().lower().replace(" ", "-")


class ThemeGenerationOutput(BaseModel):
    themes: list[ThemeOption] = Field(min_length=3, max_length=3)

    @model_validator(mode="after")
    def enforce_single_prior(self) -> "ThemeGenerationOutput":
        prior_indices = [i for i, t in enumerate(self.themes) if t.is_prior]
        if len(prior_indices) == 1:
            return self

        # Deterministic repair so a bad LLM output doesn't crash the graph
        chosen = prior_indices[0] if prior_indices else next(
            (i for i, t in enumerate(self.themes) if t.is_ai_suggested), 0
        )
        for i, t in enumerate(self.themes):
            t.is_prior = i == chosen
        return self