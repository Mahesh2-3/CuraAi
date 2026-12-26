"""
get_summary.py

Flask medical report summary router wrapper.
- Forwards document contents to summarization algorithms.
"""

from flask import Blueprint, request, jsonify
from datetime import datetime
from openai import OpenAI
from components.debug_logger import create_logged_httpx_client

summary_bp = Blueprint("get-summary", __name__)

import os
client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
    http_client=create_logged_httpx_client()  # TEMPORARY: Remove when done debugging
)

# =========================
# HELPERS
# =========================

def format_date(ts):
    if not ts:
        return "Unknown date"

    try:
        if isinstance(ts, dict) and "_seconds" in ts:
            return datetime.fromtimestamp(ts["_seconds"]).strftime("%d %b %Y")
        return str(ts)
    except Exception:
        return "Unknown date"

# =========================
# ROUTE
# =========================

@summary_bp.route("/get-summary", methods=["POST"])
def get_summary():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "No data received"}), 400

    range_param = data.get("range", "overall")
    basic_info = data.get("basicInfo", {})
    ai_behavior = data.get("aiBehavior", {})
    reports = data.get("reports") or []
    diseases = data.get("diseases") or []

    report_text = "\n".join([
        f"- ({format_date(r.get('createdAt'))}) {r.get('report')}"
        for r in reports
        if r and r.get("report")
    ]) or "No reports available."

    disease_text = "\n".join([
        f"- ({format_date(d.get('createdAt'))}) {d.get('diseaseName', 'Unknown disease')}"
        for d in diseases
    ]) or "No disease data available."

    messages = [
        {
            "role": "system",
            "content": (
                "You are a friendly, personalized, helpful medical AI assistant 🤖. That can response dynamically based on the users data"
                "Must give response based on the aiBehavior which the user wants"
                "RULES:\n"
                "- Output RAW MARKDOWN ONLY\n"
                "- Be friendly, concise, and reassuring\n"
                "- Use proper headings and bullet points\n"
                "- Mention dates naturally\n"
                "- End with 2–4 actionable suggestions\n"
                "- Do NOT add disclaimers unless symptoms are severe\n"
            )
        },
        {
            "role": "user",
            "content": f"""
### User Basic Info
- Name: {basic_info.get('name')}
- Gender: {basic_info.get('gender')}
- DOB: {basic_info.get('dob')}
- Blood Group: {basic_info.get('bloodGroup')}
- Allergies: {', '.join(basic_info.get('allergies', []))}

### Time Range
{range_param}

### Conversation Reports
{report_text}

### Disease Records
{disease_text}

AI Behavior Preferences:
{ai_behavior}

Create a clear health summary.
"""
        }
    ]

    try:
        response = client.chat.completions.create(
            model=os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b"),
            messages=messages,
            temperature=0.2,
        )

        markdown_summary = response.choices[0].message.content
        return markdown_summary

    except Exception as e:
        return "❌ **Failed to generate summary**", 500
