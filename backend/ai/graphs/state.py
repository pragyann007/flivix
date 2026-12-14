from langgraph.graph import StateGraph
from typing import TypedDict,Literal


GraphStage = Literal[
    "init",
    "context_ready",
    "outline_ready",
    "drafting_chapters",
    "completed",
    "paused",
    "failed"
]

class EbookGraphState(TypedDict,total=False):
    
    ebook_id:int
    user_id:int
    thread_id:int
    
    # user_prompt:str
    
    stage:GraphStage
    current_chapter_order:int
    total_chapters:int
    
    persona_summary:str
    retreived_context_summary:str
    
    last_error:str
    retry_count:int
    