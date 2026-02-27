from flask import Flask, request, jsonify
from openai import OpenAI
from flask_cors import CORS
import os, time, random, json
from PyPDF2 import PdfReader
from dotenv import load_dotenv

load_dotenv()

from components.loadBasePrompt import load_base_prompt
from components.baseSystemPrompt import build_system_prompt
from docx import Document
import tempfile
from file_reader import read_file_content
from analysis import analysis_bp
from diseases.recommendations import recommendations_bp
from diseases.disease_analysis import disease_analysis_bp
from get_summary import summary_bp

app = Flask(__name__)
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
# CORS(app, resources={r"/chat": {"origins": "http://localhost:5173"}})  for websites
CORS(app)  #for mobile

os.makedirs("./uploads", exist_ok=True)

client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1"
)



def read_uploaded_file():
    # Ensure a file was uploaded
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files['file']

    # Save file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1]) as temp_file:
        file.save(temp_file.name)
        temp_path = temp_file.name  # path to the saved temp file

    # Read content using your utility function
    content = read_file_content(temp_path)

    # Clean up (optional)
    try:
        os.remove(temp_path)
    except Exception:
        pass  # ignore errors during cleanup

    return jsonify({"text": content})


@app.route("/chat", methods=["POST"])
def chat():
    user_message = request.form.get("message")
    uploaded_file = request.files.get("file")


    if not user_message and not uploaded_file:
        data = request.get_json(silent=True)
        if data:
            user_message = data.get("message") if data else None

    full_message = (user_message or "").strip()

    if uploaded_file:
        filename = uploaded_file.filename
        file_path = os.path.join("./uploads", filename)
        uploaded_file.save(file_path)

        # Read contents using your file_reader utility
        file_text = read_file_content(file_path)

        if file_text:
            full_message += f"\n\n📎 File: {filename}\n\n{file_text[:5000]}"  # limit to 5000 chars
        else:
            full_message += f"\n\n📎 File '{filename}' uploaded but couldn't be read."

    if not full_message:
        return jsonify({"reply": "Please provide a message or file."}), 400
        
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
            + "1. You can analyze, summarize, and understand uploaded documents.\n"
            + "2. Always reply in **clean and neat raw Markdown**. When giving lists of items, use proper Markdown lists ONLY. For ordered lists, use numbers followed by a dot and a space (e.g., `1. Item`). For unordered lists, use `-`, `*`, or `+` followed by a space (e.g., `- Item`). Do NOT output plain text lists or just numbers without Markdown formatting.\n"
            + "3. Always format content clearly with sections, lists, bold, italics, and line breaks where appropriate."
        ),
    }
]


    messages.append({"role": "user", "content": full_message})

    chat_response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=messages,
        temperature=0,
        top_p=1
    )

    reply = chat_response.choices[0].message.content
    
    messages.append({"role": "assistant", "content": reply})

    return jsonify({"reply": reply})


if __name__ == "__main__":
    app.run(host="0.0.0.0",port=5001,debug=True)
