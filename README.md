# FastAPI Microservices Todo App

A small todo application built as FastAPI microservices:

- `api-gateway`: public API that routes requests to internal services
- `todo-service`: owns todo CRUD data
- `user-service`: owns user data

Each service has its own FastAPI app and Dockerfile. The services communicate over HTTP inside Docker Compose.

## Project Structure

```text
.
├── docker-compose.yml
├── services
│   ├── api-gateway
│   ├── todo-service
│   └── user-service
└── README.md
```

## Run With Docker Compose

```bash
docker compose up --build
```

Then open:

- Frontend app: http://localhost:3000
- Gateway API docs: http://localhost:8000/docs
- Todo service docs: http://localhost:8001/docs
- User service docs: http://localhost:8002/docs

## Run The Frontend Locally

From the project root:

```bash
python -m http.server 3000 -d frontend
```

The frontend expects the gateway at `http://127.0.0.1:8000`.

## Gateway Routes

The gateway exposes:

- `GET /health`
- `POST /users`
- `GET /users`
- `GET /users/{user_id}`
- `POST /todos`
- `GET /todos`
- `GET /todos/{todo_id}`
- `PATCH /todos/{todo_id}`
- `DELETE /todos/{todo_id}`

## Run A Service Locally

From one service directory:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

Use port `8001` for `todo-service`, `8002` for `user-service`, and `8000` for `api-gateway`.
