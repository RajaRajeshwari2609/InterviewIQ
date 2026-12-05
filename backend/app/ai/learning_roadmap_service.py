import json
from typing import Any

from app.ai.provider import get_ai_provider
from app.schemas.schemas import RoadmapGenerationAI

SYSTEM_PROMPT = """You are a technical mentor creating a focused, actionable learning roadmap based strictly on
the candidate's actual mock interview gaps and weak topics.
Rules:
- Generate 3 to 5 concrete learning items for topics where the candidate scored lower or missed key concepts.
- Priority must be "high", "medium", or "low".
- Keep suggested activities specific and practical (e.g., "Revise SQL window functions and solve 5 ranking/aggregation queries").

Return valid JSON matching this exact schema:
{
  "items": [
    {
      "topic": string,
      "current_proficiency": number (0-100),
      "priority": "high" | "medium" | "low",
      "reason": string,
      "suggested_activity": string
    }
  ]
}"""


class LearningRoadmapService:
    async def generate_roadmap(
        self,
        *,
        job_role: str,
        weaknesses: list[str],
        recommended_topics: list[str],
        topic_scores: list[dict[str, Any]],
    ) -> RoadmapGenerationAI:
        provider = get_ai_provider()
        user_prompt = (
            f"Target Role: {job_role}\n"
            f"Observed Weaknesses: {json.dumps(weaknesses)}\n"
            f"Recommended Topics: {json.dumps(recommended_topics)}\n"
            f"Topic Scores: {json.dumps(topic_scores)}\n\n"
            "Generate a prioritized learning roadmap."
        )
        return await provider.generate_structured(SYSTEM_PROMPT, user_prompt, RoadmapGenerationAI)
