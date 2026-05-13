from typing import Any

import httpx
from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings


app = FastAPI(
    title="Todo API Gateway",
    description="Public entrypoint for the todo microservices app.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:3000",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def forward_request(
    method: str,
    base_url: str,
    path: str,
    *,
    params: dict[str, Any] | None = None,
    json: dict[str, Any] | None = None,
) -> Response:
    url = f"{base_url.rstrip('/')}{path}"
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            upstream = await client.request(method, url, params=params, json=json)
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Upstream service unavailable: {exc}",
            ) from exc

    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        media_type=upstream.headers.get("content-type"),
    )


@app.get("/health")
async def health() -> dict[str, str]:
    settings = get_settings()
    services = {
        "todo_service": settings.todo_service_url,
        "user_service": settings.user_service_url,
    }
    return {"status": "ok", **services}


@app.api_route("/users", methods=["GET", "POST"])
async def users(request: Request) -> Response:
    settings = get_settings()
    body = await request.json() if request.method == "POST" else None
    return await forward_request(
        request.method,
        settings.user_service_url,
        "/users",
        params=dict(request.query_params),
        json=body,
    )


@app.api_route("/users/{user_id}", methods=["GET"])
async def user_by_id(user_id: int, request: Request) -> Response:
    settings = get_settings()
    return await forward_request(
        request.method,
        settings.user_service_url,
        f"/users/{user_id}",
        params=dict(request.query_params),
    )


@app.api_route("/todos", methods=["GET", "POST"])
async def todos(request: Request) -> Response:
    settings = get_settings()
    body = await request.json() if request.method == "POST" else None
    return await forward_request(
        request.method,
        settings.todo_service_url,
        "/todos",
        params=dict(request.query_params),
        json=body,
    )


@app.api_route("/todos/{todo_id}", methods=["GET", "PATCH", "DELETE"])
async def todo_by_id(todo_id: int, request: Request) -> Response:
    settings = get_settings()
    body = await request.json() if request.method == "PATCH" else None
    return await forward_request(
        request.method,
        settings.todo_service_url,
        f"/todos/{todo_id}",
        params=dict(request.query_params),
        json=body,
    )
