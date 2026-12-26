"""
main.py

Flask Application Server Setup.
- Configures flask CORS frameworks and defines server endpoints.
- Acts as routing hub for clinical diagnostic requests.
"""

from flask import Flask, request, jsonify
from openai import OpenAI
from flask_cors import CORS
import os, time, random, json
from components.baseSystemPrompt import build_system_prompt
from components.loadBasePrompt import load_base_prompt
from components.debug_logger import install_flask_debug_logger, create_logged_httpx_client

from dotenv import load_dotenv
load_dotenv()

from analysis import analysis_bp
from diseases.recommendations import recommendations_bp
from diseases.disease_analysis import disease_analysis_bp
from get_summary import summary_bp

app = Flask(__name__)
# TEMPORARY: Remove when done debugging
install_flask_debug_logger(app)
app.register_blueprint(analysis_bp)
app.register_blueprint(summary_bp)
app.register_blueprint(
    recommendations_bp,
    url_prefix="/disease/recommendations"
)
app.register_blueprint(
    disease_analysis_bp,
    url_prefix="/disease/disease_analysis"
)
import re

# Helper to get allowed origins from env
def get_allowed_origins():
    origins = [
        re.compile(r"^https?://localhost(:\d+)?$"),
        re.compile(r"^https?://127\.0\.0\.1(:\d+)?$"),
        "capacitor://localhost",
        "ionic://localhost"
    ]
    
    frontend_url = os.environ.get("FRONTEND_URL")
    if frontend_url:
        origins.append(frontend_url)
        
    frontend_url_alt = os.environ.get("FRONTEND_URL_ALT")
    if frontend_url_alt:
        origins.append(frontend_url_alt)
        
    return origins

# Restricting CORS to localhost and the configured frontend URLs
CORS(app, resources={
    r"/*": {
        "origins": get_allowed_origins()
    }
})

os.makedirs("./uploads", exist_ok=True)

client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
    http_client=create_logged_httpx_client()  # TEMPORARY: Remove when done debugging
)



@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True)
    if data:
        user_message = data.get("message")
    else:
        user_message = request.form.get("message")

    full_message = (user_message or "").strip()

    if not full_message:
        return jsonify({"reply": "Please provide a message."}), 400
        
    data = request.get_json(silent=True) or {}
    
    # If the request was multipart/form-data, basicInfo and aiBehavior might be JSON strings in the form
    if not data:
        try:
            basicInfo_str = request.form.get("basicInfo")
            basicInfo = json.loads(basicInfo_str) if basicInfo_str else {}
        except Exception:
            basicInfo = {}
            
        try:
            aiBehavior_str = request.form.get("aiBehavior")
            aiBehavior = json.loads(aiBehavior_str) if aiBehavior_str else {}
        except Exception:
            aiBehavior = {}
    else:
        basicInfo = data.get("basicInfo", {})
        aiBehavior = data.get("aiBehavior", {})
    
    base_prompt = load_base_prompt()
    system_prompt = build_system_prompt(base_prompt, basicInfo, aiBehavior)
    messages = [
    {
        "role": "system",
        "content": (
            system_prompt
            + "\n\n"
            + "ADDITIONAL INSTRUCTIONS:\n"
            + "1. Always reply in **clean and neat raw Markdown**. When giving lists of items, use proper Markdown lists ONLY. For ordered lists, use numbers followed by a dot and a space (e.g., `1. Item`). For unordered lists, use `-`, `*`, or `+` followed by a space (e.g., `- Item`). Do NOT output plain text lists or just numbers without Markdown formatting.\n"
            + "2. Always format content clearly with sections, lists, bold, italics, and line breaks where appropriate."
        ),
    }
]


    messages.append({"role": "user", "content": full_message})

    chat_response = client.chat.completions.create(
        model=os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b"),
        messages=messages,
        temperature=0,
        top_p=1
    )

    reply = chat_response.choices[0].message.content
    
    messages.append({"role": "assistant", "content": reply})

    return jsonify({"reply": reply})

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"}), 200

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=True)
