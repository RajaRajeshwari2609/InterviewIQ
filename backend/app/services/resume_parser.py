import io

import pymupdf
import pdfplumber
from docx import Document


def extract_text_from_pdf(content: bytes) -> str:
    text_parts: list[str] = []
    try:
        with pymupdf.open(stream=content, filetype="pdf") as doc:
            for page in doc:
                page_text = page.get_text("text") or ""
                if page_text.strip():
                    text_parts.append(page_text.strip())
    except Exception:
        text_parts = []

    joined = "\n\n".join(text_parts).strip()
    if len(joined) >= 40:
        return joined

    # Fallback to pdfplumber for complex layouts
    fallback_parts: list[str] = []
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text() or ""
            if page_text.strip():
                fallback_parts.append(page_text.strip())
    return "\n\n".join(fallback_parts).strip()


def extract_text_from_docx(content: bytes) -> str:
    doc = Document(io.BytesIO(content))
    parts: list[str] = []
    for para in doc.paragraphs:
        if para.text and para.text.strip():
            parts.append(para.text.strip())
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))
    return "\n".join(parts).strip()


def extract_resume_text(filename: str, content: bytes) -> tuple[str, str]:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        return "pdf", extract_text_from_pdf(content)
    if lower.endswith(".docx"):
        return "docx", extract_text_from_docx(content)
    raise ValueError("Unsupported file type. Only PDF and DOCX files are allowed.")
