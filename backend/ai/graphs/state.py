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
    
    user_prompt:str
    source:str
    
    stage:GraphStage
    human_stage:str
    feedback:dict
    current_chapter_order:int
    total_chapters:int
    target_pages:int
    actual_pages:int
    
    
    total_outline_revision_count:int
    
    
    persona_summary:str
    retreived_context_summary:str
    
    last_error:str
    retry_count:int
    