import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from pathlib import Path
from langgraph.graph import START,END,StateGraph
from langgraph.checkpoint.base import BaseCheckpointSaver
from ai.graphs.state import EbookGraphState
from typing import Annotated


from ai.nodes.ebooks_generation_nodes import (
    context_node,
    outline_node,
    chapter_node,
    human_feedback_node,
    conditional_router_after_context,
    conditional_router_after_outline,
    conditional_router_after_chapter,
    theme_generate_node
)

builder = StateGraph(EbookGraphState)


# Add nodes
builder.add_node("context_generate_node",context_node)
builder.add_node("outline_generate_node",outline_node)
builder.add_node("chapter_node",chapter_node)
builder.add_node("human_feedback_node",human_feedback_node)
builder.add_node("generate_theme",theme_generate_node)

# Add edges
builder.add_edge(START, "context_generate_node")
builder.add_conditional_edges(
    "context_generate_node",
    conditional_router_after_context,
    {
        "outline": "outline_generate_node",
        "end": END,
    },
)
builder.add_edge("outline_generate_node", "human_feedback_node")
builder.add_conditional_edges(
    "human_feedback_node",
    conditional_router_after_outline,
    {
        "revise": "outline_generate_node",
        "approve": "generate_theme",
        # Optional cap/fallback target:
        # "manual_edit": END,
    },
)
builder.add_edge("generate_theme","chapter_node")
builder.add_conditional_edges(
    "chapter_node",
    conditional_router_after_chapter,
    {
        "next_chapter": "chapter_node",
        "end": END,
    },
)


# Build and Compile Graph
graph = builder.compile()

def get_ebook_graph(checkpointer:BaseCheckpointSaver):
    return builder.compile(checkpointer=checkpointer)


if __name__ == "__main__":
    import os
    import django

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
    django.setup()
    from langgraph.checkpoint.memory import InMemorySaver

    # Line 50:
    debug_graph = get_ebook_graph(checkpointer=InMemorySaver())
    # debug_graph = get_ebook_graph()
    debug_graph.get_graph().draw_mermaid_png(output_file_path="debug_ebook_graph.png")
  