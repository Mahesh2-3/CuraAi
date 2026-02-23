import os
import pandas as pd
from docx import Document
import pdfplumber
from pdf2image import convert_from_path
import pytesseract

def ocr_pdf(filepath):
    """Convert PDF pages to images and perform OCR using pytesseract."""
    text = ""
    try:
        images = convert_from_path(filepath, dpi=300)
        for img in images:
            text += pytesseract.image_to_string(img) + "\n"
        return text.strip()
    except Exception as e:
        return f"OCR error: {e}"


def read_file_content(filepath):
    """
    Reads and returns the text content of a file.
    Supports: .txt, .pdf, .docx, .csv, .xlsx
    Unknown extensions are treated as plain text.
    Automatically uses OCR for image-based PDFs.
    """
    if not os.path.exists(filepath):
        return f"Error: File '{filepath}' not found."

    ext = os.path.splitext(filepath)[1].lower()
    try:
        # --- Text files ---
        if ext == ".txt":
            try:
                with open(filepath, "r", encoding="utf-8") as f:
                    return f.read()
            except UnicodeDecodeError:
                with open(filepath, "r", encoding="latin-1", errors="ignore") as f:
                    return f.read()

        # --- PDF files ---
        elif ext == ".pdf":
            text = ""
            with pdfplumber.open(filepath) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"

            if not text.strip():
                text = ocr_pdf(filepath)

            return text.strip() if text else "No readable text found in PDF."

        # --- Word documents ---
        elif ext == ".docx":
            doc = Document(filepath)
            return "\n".join(p.text for p in doc.paragraphs if p.text.strip())

        # --- CSV or Excel ---
        elif ext == ".csv":
            df = pd.read_csv(filepath, dtype=str, encoding_errors="ignore")
            return df.to_string(index=False)

        elif ext == ".xlsx":
            df = pd.read_excel(filepath, dtype=str)
            return df.to_string(index=False)

        # --- Unknown extensions --- treat as text
        else:
            try:
                with open(filepath, "r", encoding="utf-8") as f:
                    return f.read()
            except UnicodeDecodeError:
                with open(filepath, "r", encoding="latin-1", errors="ignore") as f:
                    return f.read()

    except Exception as e:
        return f"Error reading file '{filepath}': {e}"
