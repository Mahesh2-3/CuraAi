"""
analysis.py

Flask disease analysis router wrapper.
- Formulates input formats.
- Dispatches symptom queries to the underlying disease analyzer models.
"""

from flask import request, Blueprint, jsonify
from openai import OpenAI
import os
from components.loadBasePrompt import load_base_prompt
from components.baseSystemPrompt import build_system_prompt
from components.debug_logger import create_logged_httpx_client

analysis_bp = Blueprint("analysis", __name__)

client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
    http_client=create_logged_httpx_client()  # TEMPORARY: Remove when done debugging
)

@analysis_bp.route("/analysis", methods=["POST"])
def analysis_func():
    data = request.get_json(silent=True)

    if not data or "conversation" not in data:
        return jsonify({"error": "Conversation data is required"}), 400

    conversation = data["conversation"]

    # Convert conversation array into a readable transcript
    conversation_text = "\n".join(conversation)
    basicInfo = data.get("basicInfo")
    aiBehavior = data.get("aiBehavior")
    
    base_prompt = load_base_prompt();
    system_prompt = build_system_prompt(base_prompt,basicInfo,aiBehavior)

    messages = [
        {
            "role": "system",
            "content": (
                system_prompt
                + "\n\n"
                + "You are a medical AI assistant generating a clinical-style summary report. That can response dynamically based on the users data"
                "Based on the given conversation, write a single clear paragraph that summarizes "
                "the context, concerns discussed, possible explanations, and general health advice. detects any diseases that user discussed"
                "this analysis should help to give long term analysis to the user about their health only"
                "Do NOT use bullet points, lists, headings, emojis, or markdown. "
                "Keep the tone neutral, professional, and easy to understand."
            )
        },
        {
            "role": "user",
            "content": conversation_text
        }
    ]

    response = client.chat.completions.create(
        model=os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b"),
        messages=messages,
        temperature=0.3,
        top_p=1
    )

    report = response.choices[0].message.content.strip()

    return jsonify({
        "report": report
    })
