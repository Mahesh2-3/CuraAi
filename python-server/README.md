# Cura Web - AI Server (pythonServer)

This is the Python microservice dedicated to handling heavy language model interactions, file processing, and specialized AI endpoints for the Cura ecosystem.

## Tech Stack

- **Framework:** Flask + Flask-CORS
- **AI Processing:** OpenAI SDK (using Groq API `llama-3.3-70b-versatile` under the hood).
- **File Parsing:** PyPDF2 (for PDFs), python-docx (for word documents).

## Core Responsibilities

- **Intelligent Chat (`/chat`):** Takes user context (basic info, ai behavior) alongside prompts and uploaded files, and responds via the LLaMA3 model.
- **File Handling:** Supports temporary upload and parsing of documents (.txt, .pdf, .docx) contextually, feeding the extracted text directly into the AI prompt.
- **Analysis Blueprints:** Handles complex extraction logic via Flask Blueprints:
  - `/analysis`: General document and user analysis.
  - `/get-summary`: Summarizes long contexts or documents.
  - `/disease/recommendations`: Provides specialized health/habit recommendations.
  - `/disease/disease_analysis`: Deep clinical analysis of inputs.

## How to Run Locally

1. Ensure Python 3.8+ is installed.
2. Run `pip install -r requirements.txt` (or install Flask, OpenAI, PyPDF2, python-docx, flask-cors manually).
3. Ensure API keys are properly set in the code or environment (e.g. Groq API key).
4. Run `python app.py` to start the Flask development server on port `5001`.
