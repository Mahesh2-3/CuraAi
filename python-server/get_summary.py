"""
get_summary.py

Flask medical report summary router wrapper.
- Forwards document contents to summarization algorithms.
"""

from flask import Blueprint, request, jsonify
from datetime import datetime, date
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

def parse_date(ts):
    if not ts:
        return None

    try:
        if isinstance(ts, dict):
            seconds = ts.get("_seconds") if "_seconds" in ts else ts.get("seconds")
            if seconds is not None:
                return datetime.fromtimestamp(seconds).date()
        if isinstance(ts, datetime):
            return ts.date()
        if isinstance(ts, date):
            return ts
        if isinstance(ts, str):
            text = ts.strip()
            if text.endswith("Z"):
                text = text[:-1] + "+00:00"
            return datetime.fromisoformat(text).date()
    except Exception:
        return None
    return None


def format_date(ts):
    parsed = parse_date(ts)
    if not parsed:
        return "Unknown date"
    return parsed.strftime("%d %b %Y")


def calculate_age(dob_value, today=None):
    dob_date = parse_date(dob_value)
    if not dob_date:
        return None
    ref = today or date.today()
    if dob_date > ref:
        return None
    age = ref.year - dob_date.year
    if (ref.month, ref.day) < (dob_date.month, dob_date.day):
        age -= 1
    return age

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

    today = date.today()
    today_str = today.strftime("%d %b %Y")
    dob_raw = basic_info.get("dob")
    dob_str = format_date(dob_raw)
    age = calculate_age(dob_raw, today)
    age_str = f"{age} years old" if age is not None else "Unknown"

    allergies = basic_info.get("allergies") or []
    allergies_str = ", ".join(allergies) if allergies else "None"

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
                "- Always use the exact Current Date, Date of Birth, and Age provided in the user message. Do NOT recalculate or guess dates or age.\n"
                "- Mention dates naturally\n"
                "- End with 2–4 actionable suggestions\n"
                "- Do NOT add disclaimers unless symptoms are severe\n"
            )
        },
        {
            "role": "user",
            "content": f"""
### Current Date
{today_str}

### User Basic Info
- Name: {basic_info.get('name')}
- Gender: {basic_info.get('gender')}
- Date of Birth: {dob_str}
- Age: {age_str}
- Blood Group: {basic_info.get('bloodGroup')}
- Allergies: {allergies_str}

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
