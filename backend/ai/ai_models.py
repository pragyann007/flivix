from langchain_google_genai import ChatGoogleGenerativeAI
from ai.schemas.output_schemas import OutlineSchema,ChapterDraftSchema,ThemeGenerationOutput
from langchain_groq import ChatGroq
from ai.guardrails.chapter_output import PromptGuardVerdict,ChunkAuditVerdict


llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite")
base_fast_model = ChatGroq(model="openai/gpt-oss-20b", temperature=0.0) # verify ID on Groq console

outline_generate_model = llm.with_structured_output(OutlineSchema)
chapter_generate_model = llm.with_structured_output(ChapterDraftSchema)
theme_generate_model = llm.with_structured_output(ThemeGenerationOutput)

prompt_judge = base_fast_model.with_structured_output(PromptGuardVerdict)
chunk_judge = base_fast_model.with_structured_output(ChunkAuditVerdict)