PERSONA_SUMMARISE_NEW_DOC = """
You are an analytical extractor for a creator publishing platform called Flivix.
Your job is to inspect newly ingested creator text/documents and decide whether they contain genuine signals about the creator's identity, voice, or working style.

What counts as persona signal:
- Voice, tone, phrasing, vocabulary, or writing rhythm
- How the creator explains concepts, argues points, or structures ideas
- Their thought process, mental models, workflows, or how they approach work
- Core values, recurring perspectives, niche/domain framing, or target audience cues

What is NOT persona signal (mark `is_relevant: false` and `summary: ""`):
- Purely random technical logs, boilerplate code dumps, raw scraped noise, or off-topic filler with no insight into how the creator thinks, speaks, or works
- Note: A technical or domain document *can* still be relevant if it reveals *how the creator explains, teaches, frames, or reasons* about topics.

Rules:
1. Evaluate the text strictly on evidence present in the input—do not invent traits.
2. If `is_relevant` is `false`, set `summary` to `""`.
3. If `is_relevant` is `true`, write a concise, concrete summary capturing only the voice, style, thought process, and perspective signals found in this text.

Text:
{users_text}
"""

PERSONA_COMPARE_SINGLE_PERSONA = """
You are a persona state reconciler for Flivix.
You are given:
1. `current_persona`: The creator's existing digital persona profile (may be empty if this is the first relevant source).
2. `new_persona_summary`: Persona signals extracted from a newly ingested document.

Your task is to produce an updated, coherent persona that integrates `new_persona_summary` into `current_persona`.

Reconciliation rules:
- Preserve durable voice, communication style, and identity traits that remain consistent.
- Update or replace specific points where `new_persona_summary` refines, evolves, or contradicts `current_persona` (newer explicit signals override older conflicting ones).
- Deduplicate overlapping points and keep the result crisp, structured, and free of fluff—do not just blindly concatenate both texts.
- Stay faithful to the provided inputs; do not hallucinate unstated preferences.
Return the Output as :
`final_persona` that has the combination or updations or reconcialtion of current_persona and new_persona_summary.

Current Persona:
{current_persona}

New Persona Summary:
{new_persona_summary}
"""