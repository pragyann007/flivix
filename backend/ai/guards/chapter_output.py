import time
from guardrails import Guard, OnFailAction
from ai.schemas.output_schemas import ChapterDraftSchema

chapter_guard = Guard.for_pydantic(
    output_class=ChapterDraftSchema,
    num_reasks=2,
)


def validate_chapter_guardrails(raw_json: str) -> dict:
    start = time.perf_counter()
    try:
        outcome = chapter_guard.parse(
            llm_output=raw_json,
            on_fail=OnFailAction.EXCEPTION,
        )
        return {
            "passed": bool(outcome.validation_passed),
            "data": outcome.validated_output,
            "latency_ms": round((time.perf_counter() - start) * 1000, 2),
            "error": None,
        }
    except Exception as e:
        return {
            "passed": False,
            "data": None,
            "latency_ms": round((time.perf_counter() - start) * 1000, 2),
            "error": str(e),
        }
        