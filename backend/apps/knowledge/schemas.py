
from pydantic import BaseModel,Field

class PersonaSummariseDoc(BaseModel):
    is_relevant:bool = Field(description="Is relevant is true if the doc is related to persona else false")
    summary:str = Field(description="Summary of newly uploaded users document to define the persona.")

class PersonaReconcile(BaseModel):
    final_persona:str = Field(description="New persona final persona from the llm ")