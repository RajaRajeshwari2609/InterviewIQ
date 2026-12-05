import io
from unittest.mock import AsyncMock, patch

from docx import Document
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app
from app.schemas.schemas import (
    AnswerEvaluationAI,
    FollowUpDecisionAI,
    GeneratedQuestionAI,
    InterviewSummaryAI,
    ResumeExtractionAI,
    ResumeImprovementAI,
    RoadmapGenerationAI,
    RoadmapItemAI,
    RubricDimensions,
)

TEST_DB_URL = "sqlite:///./test_interviewiq.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def _make_docx_bytes(text: str) -> bytes:
    doc = Document()
    doc.add_paragraph(text)
    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf.read()


def _register_and_login(name: str, email: str, password: str = "Password123!") -> str:
    res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert res.status_code == 201
    return res.json()["access_token"]


def test_health_and_auth_flow():
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    token = _register_and_login("Aarav", "aarav@example.com")
    dup = client.post(
        "/api/auth/register",
        json={"name": "Aarav", "email": "aarav@example.com", "password": "Password123!"},
    )
    assert dup.status_code == 409

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "aarav@example.com"

    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401

    # Forgot + reset password flow
    forgot = client.post("/api/auth/forgot-password", json={"email": "aarav@example.com"})
    assert forgot.status_code == 200
    reset_token = forgot.json()["reset_token"]
    reset = client.post(
        "/api/auth/reset-password",
        json={"token": reset_token, "new_password": "NewPassword123!"},
    )
    assert reset.status_code == 200

    login_new = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "NewPassword123!"},
    )
    assert login_new.status_code == 200


def test_resume_upload_validation_ownership_and_unconfigured_ai():
    token_a = _register_and_login("User A", "a@example.com")
    token_b = _register_and_login("User B", "b@example.com")

    # Reject invalid extension
    bad = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token_a}"},
        files={"file": ("resume.txt", b"hello world", "text/plain")},
    )
    assert bad.status_code == 400

    # Valid DOCX upload
    docx_bytes = _make_docx_bytes(
        "Aarav Sharma. Skills: Python, FastAPI, MySQL, React. Project: Distributed Cache."
    )
    up = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token_a}"},
        files={
            "file": (
                "aarav_resume.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        data={"target_role": "Backend Developer"},
    )
    assert up.status_code == 201
    resume_id = up.json()["id"]
    assert "FastAPI" in up.json()["extracted_text"]

    # Ownership check: User B cannot access User A's resume
    forbidden = client.get(
        f"/api/resumes/{resume_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert forbidden.status_code == 404

    # AI analysis returns explicit 503 when AI_API_KEY is unset
    with patch("app.core.config.Settings.AI_API_KEY", "", create=True):
        analyze_unconfigured = client.post(
            f"/api/resumes/{resume_id}/analyze",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"target_role": "Backend Developer"},
        )
        assert analyze_unconfigured.status_code == 503
        assert analyze_unconfigured.json()["code"] == "AI_NOT_CONFIGURED"


def test_full_end_to_end_resume_interview_results_analytics_and_roadmap():
    token = _register_and_login("Priya", "priya@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Upload resume
    docx_bytes = _make_docx_bytes(
        "Priya Nair. Python, SQL, FastAPI, React. Project: URL Shortener with Redis and MySQL."
    )
    up = client.post(
        "/api/resumes/upload",
        headers=headers,
        files={
            "file": (
                "priya.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert up.status_code == 201
    resume_id = up.json()["id"]

    # 2. Analyze resume with mocked AI services
    mock_extraction = ResumeExtractionAI(
        technical_skills=["Python", "SQL", "FastAPI", "React", "Redis"],
        quality_score=82,
        strengths=["Clear backend stack and database project."],
        missing_information=["Quantified latency or throughput metrics."],
        weak_descriptions=["Project description lacks scale details."],
    )
    mock_improvement = ResumeImprovementAI(
        job_specific_skill_gaps=["Docker", "CI/CD"],
        improvement_recommendations=["Add unit testing coverage and containerization details."],
    )

    with (
        patch(
            "app.ai.resume_analysis_service.ResumeAnalysisService.analyze",
            new=AsyncMock(return_value=mock_extraction),
        ),
        patch(
            "app.ai.resume_improvement_service.ResumeImprovementService.generate_improvements",
            new=AsyncMock(return_value=mock_improvement),
        ),
    ):
        analyzed = client.post(
            f"/api/resumes/{resume_id}/analyze",
            headers=headers,
            json={"target_role": "Backend Developer"},
        )
        assert analyzed.status_code == 200
        assert analyzed.json()["quality_score"] == 82
        assert "Docker" in analyzed.json()["analysis_result"]["job_specific_skill_gaps"]

    # 3. Create & run interview
    created = client.post(
        "/api/interviews",
        headers=headers,
        json={
            "resume_id": resume_id,
            "job_role": "Backend Developer",
            "interview_type": "Technical interview",
            "difficulty": "medium",
            "answer_mode": "text",
            "duration_minutes": 10,
            "context_type": "general",
        },
    )
    assert created.status_code == 201
    interview_id = created.json()["id"]

    q1 = GeneratedQuestionAI(
        question_text="Walk me through how your URL Shortener prevents key collisions.",
        question_type="project",
        topic="System Design",
        difficulty_level="medium",
    )
    q2_followup = FollowUpDecisionAI(
        should_follow_up=True,
        reason="Candidate mentioned Base62; probe database indexing.",
        follow_up_question=GeneratedQuestionAI(
            question_text="How did you index the short code column in MySQL?",
            question_type="follow_up",
            topic="SQL Indexing",
            difficulty_level="medium",
        ),
    )

    with patch(
        "app.ai.question_generation_service.QuestionGenerationService.generate_question",
        new=AsyncMock(return_value=q1),
    ):
        started = client.post(f"/api/interviews/{interview_id}/start", headers=headers)
        assert started.status_code == 200
        assert started.json()["question"]["question_order"] == 1

    # Submit answer 1 (must NOT leak evaluation scores during active interview)
    ans1 = client.post(
        f"/api/interviews/{interview_id}/answer",
        headers=headers,
        json={
            "question_id": started.json()["question"]["id"],
            "answer_text": "We generate unique IDs using an auto-increment sequence encoded in Base62.",
            "input_mode": "text",
        },
    )
    assert ans1.status_code == 200
    assert "score" not in ans1.json()

    with patch(
        "app.ai.followup_question_service.FollowUpQuestionService.decide_follow_up",
        new=AsyncMock(return_value=q2_followup),
    ):
        nxt = client.post(f"/api/interviews/{interview_id}/next-question", headers=headers)
        assert nxt.status_code == 200
        assert nxt.json()["question"]["is_follow_up"] is True

    ans2 = client.post(
        f"/api/interviews/{interview_id}/answer",
        headers=headers,
        json={
            "question_id": nxt.json()["question"]["id"],
            "answer_text": "We added a unique B-tree index on short_code for O(log n) lookups.",
            "input_mode": "text",
        },
    )
    assert ans2.status_code == 200

    # Complete interview & generate rubric + roadmap
    mock_eval = AnswerEvaluationAI(
        score=84.0,
        dimensions=RubricDimensions(
            technical_knowledge=85,
            answer_correctness=86,
            conceptual_understanding=84,
            problem_solving_ability=82,
            communication_clarity=85,
            relevance_to_question=88,
            resume_project_knowledge=80,
        ),
        what_done_well=["Identified Base62 encoding and B-tree indexing accurately."],
        what_was_missing=["Mentioning distributed ID generation trade-offs."],
        suggested_improved_answer="Explain Snowflake/counter partitioning alongside B-tree indexing.",
        evaluation_summary="Solid explanation grounded in practical database indexing.",
    )
    mock_summary = InterviewSummaryAI(
        performance_summary="Strong fundamentals in backend storage and indexing.",
        strengths=["Database indexing", "Clear explanations"],
        weaknesses=["Distributed scaling details"],
        recommended_topics=["Distributed ID Generation"],
        personalized_improvement_plan=["Practice partitioning and sharding trade-offs."],
    )
    mock_roadmap = RoadmapGenerationAI(
        items=[
            RoadmapItemAI(
                topic="Distributed ID Generation",
                current_proficiency=62.0,
                priority="high",
                reason="Missed distributed counter trade-offs during follow-up.",
                suggested_activity="Compare UUIDv4, Snowflake IDs, and DB sequences.",
            )
        ]
    )

    with (
        patch(
            "app.ai.answer_evaluation_service.AnswerEvaluationService.evaluate_answer",
            new=AsyncMock(return_value=mock_eval),
        ),
        patch(
            "app.ai.answer_evaluation_service.AnswerEvaluationService.summarize_interview",
            new=AsyncMock(return_value=mock_summary),
        ),
        patch(
            "app.ai.learning_roadmap_service.LearningRoadmapService.generate_roadmap",
            new=AsyncMock(return_value=mock_roadmap),
        ),
    ):
        completed = client.post(f"/api/interviews/{interview_id}/complete", headers=headers)
        assert completed.status_code == 200
        body = completed.json()
        assert body["overall_score"] == 84.0
        assert len(body["question_evaluations"]) == 2

    # 4. Verify analytics & roadmap use real stored records
    overview = client.get("/api/analytics/overview", headers=headers)
    assert overview.status_code == 200
    assert overview.json()["total_interviews_completed"] == 1
    assert overview.json()["average_score"] == 84.0

    perf = client.get("/api/analytics/performance?difficulty=medium", headers=headers)
    assert perf.status_code == 200
    assert len(perf.json()["score_trend"]) == 1

    roadmap = client.get("/api/improvement/roadmap", headers=headers)
    assert roadmap.status_code == 200
    item_id = roadmap.json()[0]["id"]

    toggled = client.patch(
        f"/api/improvement/{item_id}/complete",
        headers=headers,
        json={"completion_status": True},
    )
    assert toggled.status_code == 200
    assert toggled.json()["completion_status"] is True

    # 5. Delete user data
    deleted = client.delete("/api/users/data", headers=headers)
    assert deleted.status_code == 200
