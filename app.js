// ==== Select Elements ====
const taskForm = document.getElementById("taskForm");
const taskIdInput = document.getElementById("taskId");
const titleInput = document.getElementById("title");
const descInput = document.getElementById("desc");
const dueInput = document.getElementById("due");
const list = document.getElementById("list");
const emptyMsg = document.getElementById("empty");
const countPill = document.getElementById("countPill");

const searchInput = document.getElementById("search");
const filterSelect = document.getElementById("filter");
const sortSelect = document.getElementById("sort");
const leadSelect = document.getElementById("lead");
const notifBtn = document.getElementById("notifBtn");
const remindLeadLabel = document.getElementById("remindLeadLabel");
const toast = document.getElementById("toast");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let remindLead = parseInt(leadSelect.value);

// ==== Save to LocalStorage ====
function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
  renderTasks();
}

// ==== Show Toast ====
function showToast(msg) {
  toast.textContent = msg;
  toast.style.display = "block";
  setTimeout(() => (toast.style.display = "none"), 3000);
}

// ==== Add / Update Task ====
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const id = taskIdInput.value;
  const title = titleInput.value.trim();
  const desc = descInput.value.trim();
  const due = dueInput.value;

  if (!title || !due) return alert("Title and Due date are required!");

  if (id) {
    // Edit existing task
    const t = tasks.find((t) => t.id === id);
    t.title = title;
    t.desc = desc;
    t.due = due;
    showToast("Task updated!");
  } else {
    // Add new task
    tasks.push({
      id: Date.now().toString(),
      title,
      desc,
      due,
      completed: false,
      created: Date.now(),
    });
    showToast("Task added!");
  }

  saveTasks();
  taskForm.reset();
  taskIdInput.value = "";
  document.getElementById("formTitle").textContent = "Create Task";
});

// ==== Render Tasks ====
function renderTasks() {
  let filtered = [...tasks];

  // Search
  const search = searchInput.value.toLowerCase();
  if (search) {
    filtered = filtered.filter(
      (t) =>
        t.title.toLowerCase().includes(search) ||
        t.desc.toLowerCase().includes(search)
    );
  }

  // Filter
  const filter = filterSelect.value;
  const now = Date.now();
  if (filter === "active") filtered = filtered.filter((t) => !t.completed);
  if (filter === "completed") filtered = filtered.filter((t) => t.completed);
  if (filter === "dueSoon")
    filtered = filtered.filter(
      (t) => new Date(t.due).getTime() - now <= remindLead * 60000 && !t.completed
    );
  if (filter === "overdue")
    filtered = filtered.filter((t) => new Date(t.due).getTime() < now && !t.completed);

  // Sort
  if (sortSelect.value === "dueAsc")
    filtered.sort((a, b) => new Date(a.due) - new Date(b.due));
  if (sortSelect.value === "dueDesc")
    filtered.sort((a, b) => new Date(b.due) - new Date(a.due));
  if (sortSelect.value === "createdDesc")
    filtered.sort((a, b) => b.created - a.created);
  if (sortSelect.value === "createdAsc")
    filtered.sort((a, b) => a.created - b.created);

  // Render
  list.innerHTML = "";
  if (filtered.length === 0) {
    emptyMsg.style.display = "block";
  } else {
    emptyMsg.style.display = "none";
    filtered.forEach((t) => {
      const item = document.createElement("div");
      item.className = "task";
      if (t.completed) item.classList.add("completed");

      item.innerHTML = `
        <input type="checkbox" ${t.completed ? "checked" : ""} data-action="toggle" data-id="${t.id}">
        <div class="grow">
          <div class="title">${t.title}</div>
          <div class="desc">${t.desc || ""}</div>
          <div class="meta">Due: ${new Date(t.due).toLocaleString()}</div>
        </div>
        <button class="btn btn-secondary" data-action="edit" data-id="${t.id}">Edit</button>
        <button class="btn btn-danger" data-action="delete" data-id="${t.id}">Delete</button>
      `;
      list.appendChild(item);
    });
  }

  countPill.textContent = `${filtered.length} tasks`;
}
renderTasks();

// ==== Handle Actions (Edit/Delete/Toggle) ====
list.addEventListener("click", (e) => {
  const id = e.target.dataset.id;
  const action = e.target.dataset.action;
  if (!id) return;

  if (action === "delete") {
    tasks = tasks.filter((t) => t.id !== id);
    showToast("Task deleted!");
    saveTasks();
  }

  if (action === "edit") {
    const t = tasks.find((t) => t.id === id);
    taskIdInput.value = t.id;
    titleInput.value = t.title;
    descInput.value = t.desc;
    dueInput.value = t.due;
    document.getElementById("formTitle").textContent = "Edit Task";
  }

  if (action === "toggle") {
    const t = tasks.find((t) => t.id === id);
    t.completed = !t.completed;
    saveTasks();
  }
});

// ==== Clear Completed ====
document.getElementById("clearCompleted").addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.completed);
  saveTasks();
  showToast("Completed tasks cleared!");
});

// ==== Search, Filter, Sort events ====
[searchInput, filterSelect, sortSelect].forEach((el) =>
  el.addEventListener("input", renderTasks)
);

// ==== Reminder Lead Time ====
leadSelect.addEventListener("change", () => {
  remindLead = parseInt(leadSelect.value);
  remindLeadLabel.textContent =
    remindLead >= 60
      ? remindLead % 60 === 0
        ? remindLead / 60 + "h"
        : remindLead / 60 + "h"
      : remindLead + "m";
  renderTasks();
});

// ==== Notifications ====
notifBtn.addEventListener("click", async () => {
  if (Notification.permission === "granted") {
    showToast("Notifications already enabled!");
  } else {
    const permission = await Notification.requestPermission();
    if (permission === "granted") showToast("Notifications enabled!");
  }
});

// ==== Check Reminders ====
setInterval(() => {
  const now = Date.now();
  tasks.forEach((t) => {
    if (t.completed) return;
    const due = new Date(t.due).getTime();
    const diff = due - now;
    if (diff > 0 && diff <= remindLead * 60000 && !t.notified) {
      if (Notification.permission === "granted") {
        new Notification("Task Reminder", {
          body: `${t.title} is due at ${new Date(t.due).toLocaleTimeString()}`,
        });
      }
      t.notified = true;
    }
  });
  saveTasks();
}, 60000);
