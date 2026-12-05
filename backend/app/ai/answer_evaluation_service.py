import json
from typing import Any

from app.ai.provider import get_ai_provider
from app.ai.sanitizer import sanitize_untrusted_text
from app.schemas.schemas import AnswerEvaluationAI, InterviewSummaryAI

EVAL_SYSTEM_PROMPT = """You are an objective technical and behavioral interview evaluator for InterviewIQ.
Evaluation rules:
- Score strictly on evidence in the candidate's answer across 7 rubric dimensions (0-100 each):
  1. technical_knowledge
  2. answer_correctness
  3. conceptual_understanding
  4. problem_solving_ability
  5. communication_clarity
  6. relevance_to_question
  7. resume_project_knowledge
- NEVER score based on answer length alone. Short, accurate, well-structured answers beat verbose fluff.
- NEVER claim to evaluate facial expressions, body language, tone, or personality traits.
- Provide specific strengths, concrete missing points, and a concise suggested improved answer.

Return valid JSON matching this exact schema:
{
  "score": number (0-100),
  "dimensions": {
    "technical_knowledge": number,
    "answer_correctness": number,
    "conceptual_understanding": number,
    "problem_solving_ability": number,
    "communication_clarity": number,
    "relevance_to_question": number,
    "resume_project_knowledge": number
  },
  "what_done_well": string[],
  "what_was_missing": string[],
  "suggested_improved_answer": string,
  "evaluation_summary": string
}"""

SUMMARY_SYSTEM_PROMPT = """You are summarizing a completed mock interview based strictly on question-level evaluations.
Never fabricate performance details. Provide honest, constructive synthesis.

Return valid JSON matching this exact schema:
{
  "performance_summary": string,
  "strengths": string[],
  "weaknesses": string[],
  "recommended_topics": string[],
  "personalized_improvement_plan": string[]
}"""


class AnswerEvaluationService:
    async def evaluate_answer(
        self,
        *,
        job_role: str,
        interview_type: str,
        difficulty: str,
        question_text: str,
        question_type: str,
        topic: str | None,
        answer_text: str,
        resume_text: str | None,
    ) -> AnswerEvaluationAI:
        provider = get_ai_provider()
        safe_resume = sanitize_untrusted_text(resume_text or "", max_chars=4000)
        user_prompt = (
            f"Role: {job_role} | Type: {interview_type} | Difficulty: {difficulty}\n"
            f"Question Type: {question_type} | Topic: {topic or 'General'}\n"
            f"Question: {question_text}\n\n"
            f"Candidate Answer:\n{answer_text}\n\n"
            + (f"<candidate_resume_data>\n{safe_resume}\n</candidate_resume_data>" if safe_resume else "")
        )
        return await provider.generate_structured(EVAL_SYSTEM_PROMPT, user_prompt, AnswerEvaluationAI)

    async def summarize_interview(
        self,
        *,
        job_role: str,
        interview_type: str,
        difficulty: str,
        overall_score: float,
        qa_evaluations: list[dict[str, Any]],
    ) -> InterviewSummaryAI:
        provider = get_ai_provider()
        user_prompt = (
            f"Role: {job_role} | Type: {interview_type} | Difficulty: {difficulty}\n"
            f"Overall Computed Score: {overall_score:.1f}/100\n\n"
            f"Per-Question Evaluations:\n{json.dumps(qa_evaluations)}"
        )
        return await provider.generate_structured(SUMMARY_SYSTEM_PROMPT, user_prompt, InterviewSummaryAI)
