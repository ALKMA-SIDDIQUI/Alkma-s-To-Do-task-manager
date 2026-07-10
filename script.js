const STORAGE_KEY = "vanillaTodoTasks";

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskList = document.querySelector("#taskList");
const taskCounter = document.querySelector("#taskCounter");
const filterButtons = document.querySelectorAll(".filter-button");
const emptyStateTemplate = document.querySelector("#emptyStateTemplate");
const todayLabel = document.querySelector("#todayLabel");

let tasks = [];
let currentFilter = "all";
let editingTaskId = null;

const iconMarkup = {
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>',
  delete: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>',
  cancel: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"></path><path d="M6 6l12 12"></path></svg>'
};

function createTaskId() {
  const randomPart = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : Math.random().toString(16).slice(2);

  return `${Date.now()}-${randomPart}`;
}

// Keep persistence centralized so every state change can call one save path.
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);

  try {
    tasks = savedTasks ? JSON.parse(savedTasks) : [];
  } catch {
    tasks = [];
  }
}

function filterTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.completed);
  }

  if (currentFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }

  return tasks;
}

function updateTaskCounter() {
  const activeCount = tasks.filter((task) => !task.completed).length;
  const totalCount = tasks.length;
  const taskLabel = totalCount === 1 ? "task" : "tasks";
  const activeLabel = activeCount === 1 ? "active" : "active";

  taskCounter.textContent = `${activeCount} ${activeLabel} / ${totalCount} ${taskLabel}`;
}

function renderTasks() {
  // The DOM is always rebuilt from the current task array and active filter.
  const visibleTasks = filterTasks();
  taskList.innerHTML = "";

  if (visibleTasks.length === 0) {
    taskList.append(emptyStateTemplate.content.cloneNode(true));
    updateTaskCounter();
    return;
  }

  const fragment = document.createDocumentFragment();

  visibleTasks.forEach((task) => {
    const isEditing = task.id === editingTaskId;
    const taskItem = document.createElement("li");
    taskItem.className = `task-item${task.completed ? " completed" : ""}${isEditing ? " editing" : ""}`;
    taskItem.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.disabled = isEditing;
    checkbox.dataset.action = "toggle";
    checkbox.setAttribute("aria-label", `Mark "${task.text}" as ${task.completed ? "active" : "completed"}`);

    const taskContent = isEditing
      ? createEditInput(task)
      : createTaskText(task);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(...createTaskButtons(task, isEditing));
    taskItem.append(checkbox, taskContent, actions);
    fragment.append(taskItem);
  });

  taskList.append(fragment);
  updateTaskCounter();
}

function createTaskText(task) {
  const taskText = document.createElement("span");
  taskText.className = "task-text";
  taskText.textContent = task.text;

  return taskText;
}

function createEditInput(task) {
  const editInput = document.createElement("input");
  editInput.className = "task-edit-input";
  editInput.type = "text";
  editInput.value = task.text;
  editInput.maxLength = 100;
  editInput.dataset.role = "edit-input";
  editInput.setAttribute("aria-label", "Edit task text");

  return editInput;
}

function createIconButton(action, label, iconName) {
  const button = document.createElement("button");
  button.className = `icon-button ${action}`;
  button.type = "button";
  button.dataset.action = action;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.innerHTML = iconMarkup[iconName];

  return button;
}

function createTaskButtons(task, isEditing) {
  if (isEditing) {
    return [
      createIconButton("save", `Save "${task.text}"`, "save"),
      createIconButton("cancel", `Cancel editing "${task.text}"`, "cancel")
    ];
  }

  return [
    createIconButton("edit", `Edit "${task.text}"`, "edit"),
    createIconButton("delete", `Delete "${task.text}"`, "delete")
  ];
}

function addTask(text) {
  const trimmedText = text.trim();

  if (!trimmedText) {
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: createTaskId(),
    text: trimmedText,
    completed: false
  });

  saveTasks();
  renderTasks();
  taskInput.value = "";
  taskInput.focus();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  if (editingTaskId === id) {
    editingTaskId = null;
  }
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map((task) => {
    if (task.id !== id) {
      return task;
    }

    return {
      ...task,
      completed: !task.completed
    };
  });

  saveTasks();
  renderTasks();
}

function editTask(id) {
  editingTaskId = id;
  renderTasks();
  document.querySelector(`[data-id="${id}"] [data-role="edit-input"]`)?.focus();
}

function saveEditedTask(id) {
  const editInput = document.querySelector(`[data-id="${id}"] [data-role="edit-input"]`);
  const trimmedText = editInput?.value.trim();

  if (!trimmedText) {
    editInput?.focus();
    return;
  }

  tasks = tasks.map((task) => task.id === id ? { ...task, text: trimmedText } : task);
  editingTaskId = null;
  saveTasks();
  renderTasks();
}

function cancelEdit() {
  editingTaskId = null;
  renderTasks();
}

function setFilter(filter) {
  currentFilter = filter;
  editingTaskId = null;

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  renderTasks();
}

function handleTaskAction(event) {
  // Event delegation keeps all task button and checkbox actions on one listener.
  const actionElement = event.target.closest("[data-action]");

  if (!actionElement) {
    return;
  }

  const taskItem = actionElement.closest(".task-item");
  const taskId = taskItem?.dataset.id;

  if (!taskId) {
    return;
  }
  
  const action = actionElement.dataset.action;

  if (action === "toggle") {
    toggleTask(taskId);
  }

  if (action === "edit") {
    editTask(taskId);
  }

  if (action === "save") {
    saveEditedTask(taskId);
  }

  if (action === "cancel") {
    cancelEdit();
  }

  if (action === "delete") {
    deleteTask(taskId);
  }
}

function handleEditKeyboard(event) {
  if (!event.target.matches("[data-role='edit-input']")) {
    return;
  }

  const taskId = event.target.closest(".task-item")?.dataset.id;

  if (event.key === "Enter" && taskId) {
    saveEditedTask(taskId);
  }

  if (event.key === "Escape") {
    cancelEdit();
  }
}

function setTodayLabel() {
  todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(new Date());
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(taskInput.value);
});

taskList.addEventListener("click", handleTaskAction);
taskList.addEventListener("keydown", handleEditKeyboard);

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter);
  });
});

loadTasks();
setTodayLabel();
renderTasks();