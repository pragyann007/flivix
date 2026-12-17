import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from pathlib import Path
from langgraph.graph import START,END,StateGraph
from ai.graphs.state import EbookGraphState
from typing import Annotated


from ai.nodes.ebooks_generation_nodes import  context_node,outline_node

builder = StateGraph(EbookGraphState)


# Add nodes
builder.add_node("context_generate_node",context_node)
builder.add_node("outline_generate_node",outline_node)

# Add edges
builder.add_edge(START,"context_generate_node")
builder.add_edge("context_generate_node","outline_generate_node")
builder.add_edge("outline_generate_node",END)



# Build and Compile Graph
graph = builder.compile()




if __name__ == "__main__":
    graph.get_graph().draw_mermaid_png(output_file_path="debug_ebook_graph.png")
    print("Debug graph generated.")