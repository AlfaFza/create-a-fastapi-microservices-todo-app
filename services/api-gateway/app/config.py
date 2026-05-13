from functools import lru_cache
from pydantic import BaseModel
import os


class Settings(BaseModel):
    todo_service_url: str = "http://localhost:8001"
    user_service_url: str = "http://localhost:8002"


@lru_cache
def get_settings() -> Settings:
    return Settings(
        todo_service_url=os.getenv("TODO_SERVICE_URL", "http://localhost:8001"),
        user_service_url=os.getenv("USER_SERVICE_URL", "http://localhost:8002"),
    )

