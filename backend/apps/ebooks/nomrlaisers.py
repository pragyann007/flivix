import hashlib
import html
import json
import re
from typing import Any, Literal, Union

from pydantic import BaseModel, Field


class TocSchema(BaseModel):
    id: int
    order: int
    anchor: str
    name: str


class ProseRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["prose"] = "prose"
    style: Literal["body", "lead"] = "body"
    section: str = ""
    html: str


class QuoteRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["quote"] = "quote"
    author: str = ""
    context: str = ""
    html: str


class CalloutRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["callout"] = "callout"
    variant: Literal["info", "tip", "warning", "danger"] = "info"
    title: str = ""
    html: str


class StatHighlightRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["stat_highlight"] = "stat_highlight"
    value: str = ""
    label: str = ""
    caption: str = ""
    html: str


class ComparisonRowItem(BaseModel):
    left: str
    right: str


class ComparisonRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["comparison"] = "comparison"
    caption: str = ""
    left_title: str = "Option A"
    right_title: str = "Option B"
    rows: list[ComparisonRowItem] = Field(default_factory=list)


class ChecklistRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["checklist"] = "checklist"
    title: str = ""
    items: list[str] = Field(default_factory=list)


class CodeRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["code"] = "code"
    language: str = "text"
    caption: str = ""
    filename: str = ""
    code_escaped: str


class DiagramRenderBlock(BaseModel):
    id: int
    order: int
    type: Literal["diagram"] = "diagram"
    mode: Literal["mermaid", "ascii"] = "ascii"
    caption: str = ""
    syntax: str = ""
    text_escaped: str
    svg_url: str | None = None


RenderBlockSchema = Union[
    ProseRenderBlock,
    QuoteRenderBlock,
    CalloutRenderBlock,
    StatHighlightRenderBlock,
    ComparisonRenderBlock,
    ChecklistRenderBlock,
    CodeRenderBlock,
    DiagramRenderBlock,
]


class ChaptersSchema(BaseModel):
    id: int
    order: int
    anchor: str
    name: str
    summary: str
    blocks: list[RenderBlockSchema]


class NormalisedDataSchema(BaseModel):
    id: int
    theme: str
    title: str
    subtitle: str
    content_hash: str
    toc: list[TocSchema]
    chapters: list[ChaptersSchema]


def _inline_html(text: str) -> str:
    escaped = html.escape(text or "")
    escaped = re.sub(r"`([^`]+)`", r"<code>\1</code>", escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
    return escaped


def _normalize_comparison_rows(meta: dict[str, Any]) -> tuple[str, str, list[dict[str, str]]]:
    left_title = str(meta.get("left_title") or "Option A")
    right_title = str(meta.get("right_title") or "Option B")

    if isinstance(meta.get("rows"), list) and meta["rows"]:
        first = meta["rows"][0]
        if isinstance(first, dict):
            rows = [
                {
                    "left": _inline_html(str(r.get("left", ""))),
                    "right": _inline_html(str(r.get("right", ""))),
                }
                for r in meta["rows"]
                if isinstance(r, dict)
            ]
            return left_title, right_title, rows
        if isinstance(first, list):
            rows = [
                {
                    "left": _inline_html(str(r[0] if len(r) > 0 else "")),
                    "right": _inline_html(str(r[1] if len(r) > 1 else "")),
                }
                for r in meta["rows"]
            ]
            return left_title, right_title, rows
        # Legacy flat rows in vis.json (e.g. 6 items interleaved for 2 columns)[cite: 29]
        headers = meta.get("headers") or []
        if len(headers) >= 2:
            left_title, right_title = str(headers[0]), str(headers[1])
        flat = [str(x) for x in meta["rows"]]
        rows = [
            {
                "left": _inline_html(flat[i]),
                "right": _inline_html(flat[i + 1] if i + 1 < len(flat) else ""),
            }
            for i in range(0, len(flat), 2)
        ]
        return left_title, right_title, rows

    if isinstance(meta.get("points"), list):
        rows = [
            {
                "left": _inline_html(str(p.get("left", ""))),
                "right": _inline_html(str(p.get("right", ""))),
            }
            for p in meta["points"]
            if isinstance(p, dict)
        ]
        return left_title, right_title, rows

    if "left_items" in meta or "right_items" in meta:
        left_items = meta.get("left_items") or []
        right_items = meta.get("right_items") or []
        count = max(len(left_items), len(right_items))
        rows = [
            {
                "left": _inline_html(str(left_items[i] if i < len(left_items) else "")),
                "right": _inline_html(str(right_items[i] if i < len(right_items) else "")),
            }
            for i in range(count)
        ]
        return left_title, right_title, rows

    if "naive" in meta or "production" in meta:
        return (
            "Naive Approach",
            "Production Pattern",
            [
                {
                    "left": _inline_html(str(meta.get("naive", ""))),
                    "right": _inline_html(str(meta.get("production", ""))),
                }
            ],
        )

    return left_title, right_title, []


def _normalize_block(block: Any, order: int) -> RenderBlockSchema:
    btype = block.block_type
    content = block.content or ""
    meta = block.metadata if isinstance(block.metadata, dict) else {}

    if btype == "code":
        return CodeRenderBlock(
            id=block.id,
            order=order,
            language=str(meta.get("language") or "text"),
            caption=str(meta.get("caption") or ""),
            filename=str(meta.get("filename") or ""),
            code_escaped=html.escape(content),
        )

    if btype == "comparison":
        left_title, right_title, rows = _normalize_comparison_rows(meta)
        return ComparisonRenderBlock(
            id=block.id,
            order=order,
            caption=_inline_html(content),
            left_title=left_title,
            right_title=right_title,
            rows=rows,
        )

    if btype == "stat_highlight":
        raw_val = meta.get("value")
        raw_lbl = meta.get("label")
        if raw_val:
            value = str(raw_val)
            label = str(raw_lbl or "")
            html_body = _inline_html(content)
        else:
            value = content if len(content) <= 24 else ""
            label = str(raw_lbl or "")
            html_body = "" if value else _inline_html(content)
        return StatHighlightRenderBlock(
            id=block.id,
            order=order,
            value=value,
            label=label,
            caption=str(meta.get("context") or ""),
            html=html_body,
        )

    if btype == "checklist":
        items = meta.get("items") if isinstance(meta.get("items"), list) else []
        return ChecklistRenderBlock(
            id=block.id,
            order=order,
            title=_inline_html(content),
            items=[_inline_html(str(i)) for i in items],
        )

    if btype == "quote":
        return QuoteRenderBlock(
            id=block.id,
            order=order,
            author=str(meta.get("author") or ""),
            context=str(meta.get("context") or ""),
            html=_inline_html(content),
        )

    if btype == "callout":
        variant = meta.get("variant") or meta.get("type") or "info"
        if variant not in {"info", "tip", "warning", "danger"}:
            variant = "info"
        return CalloutRenderBlock(
            id=block.id,
            order=order,
            variant=variant,
            title=str(meta.get("title") or ""),
            html=_inline_html(content),
        )

    if btype == "diagram":
        engine = meta.get("engine")
        mode = "mermaid" if engine == "mermaid" else "ascii"
        return DiagramRenderBlock(
            id=block.id,
            order=order,
            mode=mode,
            caption=str(meta.get("caption") or ""),
            syntax=str(meta.get("syntax") or ""),
            text_escaped=html.escape(content),
            svg_url=meta.get("svg_url"),
        )

    style = "lead" if meta.get("style") == "lead" else "body"
    return ProseRenderBlock(
        id=block.id,
        order=order,
        style=style,
        section=str(meta.get("section") or ""),
        html=_inline_html(content),
    )


def normalise_db_ebook(data: Any, theme_override: str | None = None) -> NormalisedDataSchema:
    meta = data.metadata if isinstance(data.metadata, dict) else {}
    theme = theme_override or str(meta.get("theme") or "minimalist")

    prefetched_chapters = getattr(data, "_prefetched_objects_cache", {}).get("chapters")
    chapters_iter = prefetched_chapters if prefetched_chapters is not None else data.chapters.all()
    chapters_sorted = sorted(chapters_iter, key=lambda c: (c.order, c.id))

    toc: list[TocSchema] = []
    chapters: list[ChaptersSchema] = []

    for ch_idx, ch in enumerate(chapters_sorted, start=1):
        ch_order = ch.order or ch_idx
        anchor = f"ch-{ch_order}"
        toc.append(TocSchema(id=ch.id, order=ch_order, anchor=anchor, name=ch.name))

        prefetched_blocks = getattr(ch, "_prefetched_objects_cache", {}).get("chapter_blocks")
        blocks_iter = prefetched_blocks if prefetched_blocks is not None else ch.chapter_blocks.all()
        blocks_sorted = sorted(blocks_iter, key=lambda b: (b.order, b.id))

        blocks = [
            _normalize_block(blk, blk_idx)
            for blk_idx, blk in enumerate(blocks_sorted, start=1)
        ]

        chapters.append(
            ChaptersSchema(
                id=ch.id,
                order=ch_order,
                anchor=anchor,
                name=ch.name,
                summary=ch.summary or "",
                blocks=blocks,
            )
        )

    payload_without_hash = {
        "id": data.id,
        "theme": theme,
        "title": data.title or "Untitled Ebook",
        "subtitle": data.short_description or "",
        "toc": [t.model_dump() for t in toc],
        "chapters": [c.model_dump() for c in chapters],
    }
    content_hash = hashlib.sha256(
        json.dumps(payload_without_hash, sort_keys=True).encode("utf-8")
    ).hexdigest()

    return NormalisedDataSchema(
        id=data.id,
        theme=theme,
        title=payload_without_hash["title"],
        subtitle=payload_without_hash["subtitle"],
        content_hash=content_hash,
        toc=toc,
        chapters=chapters,
    )