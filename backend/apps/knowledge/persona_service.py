from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
from .models import DigitalPersona
from ai.prompts.persona import PERSONA_COMPARE_SINGLE_PERSONA,PERSONA_SUMMARISE_NEW_DOC
from .schemas import PersonaSummariseDoc,PersonaReconcile

llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite")


def summarise_new_doc(text: str) -> PersonaSummariseDoc:
    llm_with_structured_output = llm.with_structured_output(PersonaSummariseDoc)
    prompt = ChatPromptTemplate.from_template(PERSONA_SUMMARISE_NEW_DOC)
    chain = prompt | llm_with_structured_output

    return chain.invoke({"users_text": text})




def sync_digital_persona(text: str, user_id: int) -> PersonaReconcile | None:
    new_summary = summarise_new_doc(text=text)
    print("New Summary:", new_summary)
    if not new_summary.is_relevant:
        return None
    # 1. Fetch or safely exit if the user has no DigitalPersona record
    persona,_ = DigitalPersona.objects.get_or_create(user_id=user_id,defaults={"current_persona": ""})
      




    reconcile_llm = llm.with_structured_output(PersonaReconcile)
    prompt = ChatPromptTemplate.from_template(PERSONA_COMPARE_SINGLE_PERSONA)
    chain = prompt | reconcile_llm

    res: PersonaReconcile = chain.invoke({
        "current_persona": persona.current_persona or "No existing persona yet.",
        "new_persona_summary": new_summary.summary,
    })

    # 4. Update only the changed column for safer concurrent writes
    persona.current_persona = res.final_persona
    persona.save(update_fields=["current_persona"])

    return res

    






    