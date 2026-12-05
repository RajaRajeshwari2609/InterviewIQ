from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.ai.provider import AIServiceError
from app.api import analytics, auth, improvement, interviews, resumes, users
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title="InterviewIQ API",
    description="AI-Powered Personalized Interview Preparation Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AIServiceError)
async def ai_service_error_handler(_request: Request, exc: AIServiceError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message, "code": exc.code},
    )


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "ai_configured": bool(settings.AI_API_KEY.strip()),
        "ai_provider": settings.AI_PROVIDER,
    }


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(resumes.router)
app.include_router(interviews.router)
app.include_router(analytics.router)
app.include_router(improvement.router)
