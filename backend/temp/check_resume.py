import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
import django

django.setup()

from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from langgraph.types import Command, interrupt
from typing import TypedDict

from apps.ebooks.services import get_django_pg_uri


class S(TypedDict, total=False):
    stage: str
    human_stage: str


def a(state):
    return {"stage": "outline_ready"}


def human(state):
    fb = interrupt({"stage": "outline_approval"})
    if fb.get("decision") == "approve":
        return {"human_stage": "outline_approved"}
    return {"human_stage": "outline_revise"}


def b(state):
    print("CHAPTER NODE RAN, human_stage =", state.get("human_stage"))
    return {"stage": "completed"}


builder = StateGraph(S)
builder.add_node("a", a)
builder.add_node("human", human)
builder.add_node("b", b)
builder.add_edge(START, "a")
builder.add_edge("a", "human")
builder.add_conditional_edges(
    "human",
    lambda s: s["human_stage"],
    {"outline_approved": "b", "outline_revise": "a"},
)
builder.add_edge("b", END)


async def main():
    async with AsyncPostgresSaver.from_conn_string(get_django_pg_uri()) as cp:
        await cp.setup()
        g = builder.compile(checkpointer=cp)
        cfg = {"configurable": {"thread_id": "scratch_resume_test_1"}}

        async for ev in g.astream_events({"stage": "init"}, config=cfg, version="v2"):
            pass
        s = await g.aget_state(cfg)
        print("after first run: next =", s.next)
        print("interrupt value =", s.tasks[0].interrupts[0].value if s.tasks else None)

        async for ev in g.astream_events(
            Command(resume={"decision": "approve", "revised_prompt": None}),
            config=cfg,
            version="v2",
        ):
            print("event:", ev["event"], ev.get("name"))

        s = await g.aget_state(cfg)
        print("after resume: next =", s.next, "values =", s.values)


if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
asyncio.run(main())
