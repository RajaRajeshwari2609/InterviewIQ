import json
from typing import Any

from app.ai.provider import get_ai_provider
from app.schemas.schemas import FollowUpDecisionAI

SYSTEM_PROMPT = """You are a senior interviewer deciding whether to ask a follow-up question or move to a new topic.
Guidelines:
- Ask a follow-up ONLY when the candidate's last answer mentions an interesting technical choice, has an important gap, or invites deeper reasoning—and when the previous question was NOT already a follow-up.
- Do NOT reveal evaluation scores or judge the candidate harshly in the question text.
- Keep the tone professional and natural.

Return valid JSON matching this exact schema:
{
  "should_follow_up": boolean,
  "reason": string,
  "follow_up_question": {
    "question_text": string,
    "question_type": "follow_up",
    "topic": string,
    "difficulty_level": "easy" | "medium" | "hard"
  } | null
}"""


class FollowUpQuestionService:
    async def decide_follow_up(
        self,
        *,
        job_role: str,
        interview_type: str,
        difficulty: str,
        last_question: str,
        last_topic: str,
        last_answer: str,
        was_already_follow_up: bool,
        history: list[dict[str, Any]],
    ) -> FollowUpDecisionAI:
        if was_already_follow_up:
            return FollowUpDecisionAI(
                should_follow_up=False,
                reason="Previous question was already a follow-up; advancing to next topic.",
                follow_up_question=None,
            )

        provider = get_ai_provider()
        user_prompt = (
            f"Role: {job_role} | Type: {interview_type} | Difficulty: {difficulty}\n"
            f"Last Question ({last_topic}): {last_question}\n"
            f"Candidate's Answer: {last_answer}\n\n"
            f"Conversation History Summary: {json.dumps(history[-4:])}\n\n"
            "Should you probe deeper with one targeted follow-up question, or move on?"
        )
        return await provider.generate_structured(SYSTEM_PROMPT, user_prompt, FollowUpDecisionAI)
