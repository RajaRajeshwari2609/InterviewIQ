import re


def sanitize_untrusted_text(raw_text: str, max_chars: int = 16000) -> str:
    """
    Sanitize untrusted user-uploaded text (resumes, job descriptions) before placing it
    inside an LLM prompt to mitigate prompt injection.
    """
    if not raw_text:
        return ""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", raw_text)
    cleaned = cleaned.replace("<candidate_resume_data>", "[tag]").replace("</candidate_resume_data>", "[/tag]")
    cleaned = cleaned.replace("<job_description_data>", "[tag]").replace("</job_description_data>", "[/tag]")
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    if len(cleaned) > max_chars:
        cleaned = cleaned[:max_chars] + "\n...[truncated]"
    return cleaned
