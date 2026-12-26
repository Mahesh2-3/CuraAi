"""
recommendations.py

Clinical lifestyle recommender engine.
- Generates action plans based on diagnosed condition severity.
"""

from flask import request, Blueprint, jsonify
from openai import OpenAI
from components.debug_logger import create_logged_httpx_client
import json

recommendations_bp = Blueprint("recommendations", __name__)

import os
client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
    http_client=create_logged_httpx_client()  # TEMPORARY: Remove when done debugging
)

@recommendations_bp.route("/", methods=["POST"], strict_slashes=False)
def disease_recommendations():
    data = request.get_json()

    if not data or "diseaseName" not in data or "details" not in data:
        return jsonify({"error": "diseaseName and details are required"}), 400

    disease_name = data["diseaseName"]
    details = data["details"]

    messages = [
        {
            "role": "system",
            "content": (
                "You are a medical AI assistant. "
                "Provide general, safe health recommendations. "
                "Do NOT diagnose or prescribe medicine. "
                "Return ONLY valid JSON in this format:\n"
                "{ \"recommendations\": [\"point 1\", \"point 2\"] }"
            )
        },
        {
            "role": "user",
            "content": f"Disease: {disease_name}\nDetails: {details}"
        }
    ]

    response = client.chat.completions.create(
        model=os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b"),
        messages=messages,
        temperature=0.3
    )

    ai_text = response.choices[0].message.content.strip()
    parsed = json.loads(ai_text)

    return jsonify(parsed)
