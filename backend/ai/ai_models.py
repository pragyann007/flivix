from langchain_google_genai import ChatGoogleGenerativeAI
from schemas.output_schemas import OutlineSchema

llm = ChatGoogleGenerativeAI()

outline_generate_model = llm.with_structured_output(OutlineSchema)

