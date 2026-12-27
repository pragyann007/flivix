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
    
    
class ChapterBlockSchema(BaseModel):
    order:int = Field(description="Order of current block placement")
    block_type:BlockTypeLiteral = Field(description="Block Type")
    content:str = Field(min_length=5,description="Actual content for this block")
    metadata:dict = Field(description="Additional details")

class ChapterDraftSchema(BaseModel):
    summary:str = Field(min_length=20,description="Summary of what this chapter does")
    blocks:list[ChapterBlockSchema]= Field(description="Actual CHapter Block for the chapters ..")