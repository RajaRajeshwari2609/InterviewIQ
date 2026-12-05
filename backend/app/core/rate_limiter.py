from collections import defaultdict, deque
import threading
import time

from fastapi import HTTPException, status

from app.core.config import get_settings


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding window rate limiter for expensive AI endpoints."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, max_requests: int, window_seconds: int = 60) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many AI requests in a short time. Please wait a moment and try again.",
                )
            bucket.append(now)


ai_rate_limiter = SlidingWindowRateLimiter()


def enforce_ai_rate_limit(user_id: int) -> None:
    settings = get_settings()
    ai_rate_limiter.check(
        key=f"ai_user_{user_id}",
        max_requests=settings.AI_RATE_LIMIT_PER_MINUTE,
        window_seconds=60,
    )
