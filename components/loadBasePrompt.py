from pathlib import Path

PROMPT_PATH = Path(__file__).resolve().parent.parent / "prompts" / "prompt.txt"

def load_base_prompt() -> str:
    return PROMPT_PATH.read_text(encoding="utf-8")

