from langchain_google_genai import ChatGoogleGenerativeAI
from ai.schemas.output_schemas import OutlineSchema,ChapterDraftSchema,ThemeGenerationOutput

llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite")

outline_generate_model = llm.with_structured_output(OutlineSchema)

chapter_generate_model = llm.with_structured_output(ChapterDraftSchema)

theme_generate_model = llm.with_structured_output(ThemeGenerationOutput)