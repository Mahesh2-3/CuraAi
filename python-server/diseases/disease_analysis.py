"""
disease_analysis.py

Disease symptoms LLM interpreter.
- Configures Google Generative AI (Gemini) settings.
- Forms diagnostic prompts mapping user medical reports to threat indicators.
"""

from flask import Blueprint, request, jsonify
from openai import OpenAI
from components.debug_logger import create_logged_httpx_client
import json
from datetime import datetime

disease_analysis_bp = Blueprint("disease_analysis", __name__)

import os
client = OpenAI(
     api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
    http_client=create_logged_httpx_client()  # TEMPORARY: Remove when done debugging
)

@disease_analysis_bp.route("/", methods=["POST"], strict_slashes=False)
def disease_analysis():
    data = request.get_json()

    # 🔍 LOG INPUT (VERY IMPORTANT)

    if (
        not data
        or "disease" not in data
        or "conversation" not in data
    ):
        return jsonify({"error": "Invalid payload"}), 400

    disease = data["disease"]
    conversation = data["conversation"]

    disease_name = disease.get("diseaseName", "")
    history = disease.get("history", [])
    prev_analysis = disease.get("analysis", [])

    messages = [
        {
            "role": "system",
            "content": (
                "You are a medical AI assistant.\n\n"
                "IMPORTANT RULES:\n"
                "- You MUST return ONLY valid JSON.\n"
                "- Markdown IS ALLOWED but ONLY inside JSON string values.\n"
                "- ALL newlines inside strings MUST be escaped as \\n\n"
                "- ALL double quotes inside strings MUST be escaped as \\\"\n"
                "- Do NOT use triple backticks.\n"
                "- Do NOT add any text outside JSON.\n\n"
                "JSON FORMAT (STRICT):\n"
                "{\n"
                '  "reply": "markdown text here",\n'
                '  "analysis": ["point1", "point2"],\n'
                '  "threatUpdate": { "percentage": 70 } | null\n'
                "}"
)

        },
        {
            "role": "user",
            "content": f"""
Disease: {disease_name}
Previous Analysis: {prev_analysis}
History: {history}

Conversation:
{conversation}
"""
        }
    ]

    response = client.chat.completions.create(
        model=os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b"),
        messages=messages,
        temperature=0.3
    )

    ai_text = response.choices[0].message.content.strip()
    if ai_text.startswith("```"):
        lines = ai_text.splitlines()
        if len(lines) >= 2 and lines[-1].strip() == "```":
            ai_text = "\n".join(lines[1:-1]).strip()

    parsed = json.loads(ai_text)
    if isinstance(parsed.get("reply"), str) and "\\n" in parsed["reply"]:
        parsed["reply"] = (
            parsed["reply"]
            .replace("\\r\\n", "\n")
            .replace("\\n", "\n")
            .replace("\\t", "\t")
        )

    return jsonify(parsed)
