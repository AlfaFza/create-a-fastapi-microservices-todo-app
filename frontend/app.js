const API_BASE_URL = "http://127.0.0.1:8000";

const state = {
  users: [],
  todos: [],
  filter: "all",
};

const elements = {
  health: document.querySelector("#health"),
  userForm: document.querySelector("#user-form"),
  userName: document.querySelector("#user-name"),
  userEmail: document.querySelector("#user-email"),
  refreshUsers: document.querySelector("#refresh-users"),
  users: document.querySelector("#users"),
  todoForm: document.querySelector("#todo-form"),
  todoTitle: document.querySelector("#todo-title"),
  todoDescription: document.querySelector("#todo-description"),
  todoUser: document.querySelector("#todo-user"),
  todos: document.querySelector("#todos"),
  taskCount: document.querySelector("#task-count"),
  filters: document.querySelectorAll(".filter"),
  toast: document.querySelector("#toast"),
};

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with ${response.status}`;
    try {
      const data = await response.json();
      message = data.detail || message;
    } catch {
      // Keep the generic message when the response is empty.
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2600);
}

function getUserName(userId) {
  if (!userId) {
    return "Unassigned";
  }
  const user = state.users.find((item) => item.id === userId);
  return user ? user.name : `User #${userId}`;
}

function renderUsers() {
  elements.users.innerHTML = "";

  elements.todoUser.innerHTML = '<option value="">Unassigned</option>';
  for (const user of state.users) {
    const option = document.createElement("option");
    option.value = user.id;
    option.textContent = user.name;
    elements.todoUser.append(option);
  }

  if (state.users.length === 0) {
    elements.users.innerHTML = '<div class="empty">No users yet</div>';
    return;
  }

  for (const user of state.users) {
    const card = document.createElement("article");
    card.className = "user-card";
    card.innerHTML = `
      <strong></strong>
      <span></span>
    `;
    card.querySelector("strong").textContent = user.name;
    card.querySelector("span").textContent = user.email;
    elements.users.append(card);
  }
}

function visibleTodos() {
  if (state.filter === "open") {
    return state.todos.filter((todo) => !todo.completed);
  }
  if (state.filter === "done") {
    return state.todos.filter((todo) => todo.completed);
  }
  return state.todos;
}

function renderTodos() {
  const todos = visibleTodos();
  elements.todos.innerHTML = "";

  const total = state.todos.length;
  const open = state.todos.filter((todo) => !todo.completed).length;
  elements.taskCount.textContent =
    total === 0 ? "No todos yet" : `${open} open of ${total} total`;

  if (todos.length === 0) {
    elements.todos.innerHTML = '<div class="empty">Nothing in this view</div>';
    return;
  }

  for (const todo of todos) {
    const card = document.createElement("article");
    card.className = `todo-card${todo.completed ? " done" : ""}`;
    card.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.className = "check";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `Mark ${todo.title} complete`);
    checkbox.addEventListener("change", () => toggleTodo(todo));

    const body = document.createElement("div");
    body.innerHTML = `
      <strong></strong>
      <p></p>
      <div class="meta"></div>
    `;
    body.querySelector("strong").textContent = todo.title;
    body.querySelector("p").textContent = todo.description || "No description";
    body.querySelector(".meta").textContent = getUserName(todo.user_id);

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editTodo(todo));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTodo(todo));

    actions.append(editButton, deleteButton);
    card.append(checkbox, body, actions);
    elements.todos.append(card);
  }
}

async function loadHealth() {
  try {
    const health = await api("/health");
    elements.health.classList.add("ok");
    elements.health.querySelector("span:last-child").textContent = `Gateway online`;
    return health;
  } catch (error) {
    elements.health.classList.remove("ok");
    elements.health.querySelector("span:last-child").textContent = "Gateway offline";
    throw error;
  }
}

async function loadUsers() {
  state.users = await api("/users");
  renderUsers();
}

async function loadTodos() {
  state.todos = await api("/todos");
  renderTodos();
}

async function refreshAll() {
  try {
    await loadHealth();
    await Promise.all([loadUsers(), loadTodos()]);
  } catch (error) {
    showToast(error.message);
  }
}

async function createUser(event) {
  event.preventDefault();
  const payload = {
    name: elements.userName.value.trim(),
    email: elements.userEmail.value.trim(),
  };
  if (!payload.name || !payload.email) {
    return;
  }

  try {
    await api("/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    elements.userForm.reset();
    await loadUsers();
    renderTodos();
    showToast("User created");
  } catch (error) {
    showToast(error.message);
  }
}

async function createTodo(event) {
  event.preventDefault();
  const userId = elements.todoUser.value ? Number(elements.todoUser.value) : null;
  const payload = {
    title: elements.todoTitle.value.trim(),
    description: elements.todoDescription.value.trim() || null,
    user_id: userId,
  };
  if (!payload.title) {
    return;
  }

  try {
    await api("/todos", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    elements.todoForm.reset();
    await loadTodos();
    showToast("Todo added");
  } catch (error) {
    showToast(error.message);
  }
}

async function toggleTodo(todo) {
  try {
    await api(`/todos/${todo.id}`, {
      method: "PATCH",
      body: JSON.stringify({ completed: !todo.completed }),
    });
    await loadTodos();
  } catch (error) {
    showToast(error.message);
  }
}

async function editTodo(todo) {
  const title = window.prompt("Todo title", todo.title);
  if (title === null) {
    return;
  }

  const description = window.prompt("Todo description", todo.description || "");
  if (description === null) {
    return;
  }

  const nextTitle = title.trim();
  if (!nextTitle) {
    showToast("Title is required");
    return;
  }

  try {
    await api(`/todos/${todo.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: nextTitle,
        description: description.trim() || null,
      }),
    });
    await loadTodos();
    showToast("Todo updated");
  } catch (error) {
    showToast(error.message);
  }
}

async function deleteTodo(todo) {
  const confirmed = window.confirm(`Delete "${todo.title}"?`);
  if (!confirmed) {
    return;
  }

  try {
    await api(`/todos/${todo.id}`, { method: "DELETE" });
    await loadTodos();
    showToast("Todo deleted");
  } catch (error) {
    showToast(error.message);
  }
}

elements.userForm.addEventListener("submit", createUser);
elements.todoForm.addEventListener("submit", createTodo);
elements.refreshUsers.addEventListener("click", async () => {
  try {
    await loadUsers();
    renderTodos();
    showToast("Users refreshed");
  } catch (error) {
    showToast(error.message);
  }
});

for (const button of elements.filters) {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    elements.filters.forEach((item) => item.classList.toggle("active", item === button));
    renderTodos();
  });
}

refreshAll();
