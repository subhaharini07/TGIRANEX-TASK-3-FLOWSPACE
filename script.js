document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "flowspace-tasks";
    const REMINDER_KEY = "flowspace-reminders";

    const taskForm = document.getElementById("taskForm");
    const taskInput = document.getElementById("taskInput");
    const taskPriority = document.getElementById("taskPriority");
    const taskDate = document.getElementById("taskDate");
    const submitBtn = document.getElementById("submitBtn");

    const taskList = document.getElementById("taskList");
    const searchInput = document.getElementById("searchInput");
    const filterButtons = document.querySelectorAll(".filter-btn");

    const totalTasks = document.getElementById("totalTasks");
    const activeTasks = document.getElementById("activeTasks");
    const completedTasks = document.getElementById("completedTasks");
    const taskCount = document.getElementById("taskCount");

    const progressPercent = document.getElementById("progressPercent");
    const progressFill = document.getElementById("progressFill");
    const progressText = document.getElementById("progressText");

    const currentDate = document.getElementById("currentDate");
    const toastContainer = document.getElementById("toastContainer");

    let tasks = [];
    let currentFilter = "all";
    let searchTerm = "";
    let editingId = null;

    // LOAD TASKS

    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        tasks = Array.isArray(saved) ? saved.filter(task =>
            task &&
            typeof task.id === "string" &&
            typeof task.title === "string" &&
            typeof task.completed === "boolean"
        ) : [];
    } catch (error) {
        tasks = [];
        console.error("Task loading error:", error);
    }

    // DATE HELPERS

    function getLocalDate() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function displayDate() {
        currentDate.textContent = new Date().toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function formatDate(value) {
        if (!value) return "No deadline";

        const date = new Date(value + "T00:00:00");

        return date.toLocaleDateString("en-US", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function getDueStatus(date) {
        if (!date) return null;

        const today = getLocalDate();

        const tomorrowDate = new Date();
        tomorrowDate.setDate(tomorrowDate.getDate() + 1);

        const tomorrow = [
            tomorrowDate.getFullYear(),
            String(tomorrowDate.getMonth() + 1).padStart(2, "0"),
            String(tomorrowDate.getDate()).padStart(2, "0")
        ].join("-");

        if (date < today) return "overdue";
        if (date === today) return "today";
        if (date === tomorrow) return "tomorrow";

        return null;
    }

    // SAVE

    function saveTasks() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        } catch (error) {
            alert("Unable to save tasks in this browser.");
            console.error(error);
        }
    }

    function generateId() {
        return window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : Date.now().toString() + Math.random().toString(16).slice(2);
    }

    // TOAST MESSAGE

    function showToast(title, message) {
        const toast = document.createElement("div");
        toast.className = "toast";

        const heading = document.createElement("strong");
        heading.textContent = title;

        const text = document.createElement("span");
        text.textContent = message;

        toast.append(heading, text);
        toastContainer.appendChild(toast);

        setTimeout(() => toast.remove(), 6000);
    }

    // NAVIGATION

    const navLinks = document.querySelectorAll(".nav-link");

    function showPage(pageId) {
        document.querySelectorAll(".page-section").forEach(section => {
            section.classList.remove("active-page");
        });

        const selectedPage = document.getElementById(pageId);

        if (selectedPage) {
            selectedPage.classList.add("active-page");
        }

        navLinks.forEach(link => {
            link.classList.toggle(
                "active",
                link.dataset.page === pageId
            );
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    navLinks.forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            showPage(link.dataset.page);
        });
    });

    document.getElementById("goToTasks").addEventListener("click", () => {
        showPage("myTasks");
    });

    // DASHBOARD

    function updateDashboard() {
        const total = tasks.length;
        const completed = tasks.filter(task => task.completed).length;
        const active = total - completed;

        const percentage = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        totalTasks.textContent = total;
        activeTasks.textContent = active;
        completedTasks.textContent = completed;

        taskCount.textContent =
            `${total} ${total === 1 ? "task" : "tasks"}`;

        progressPercent.textContent = `${percentage}%`;
        progressFill.style.width = `${percentage}%`;

        progressText.textContent = total === 0
            ? "Start adding tasks to track your progress."
            : `${completed} out of ${total} tasks completed. Keep going!`;
    }

    // EMPTY STATE

    function showEmptyState(title, message) {
        const empty = document.createElement("div");
        empty.className = "empty-state";

        const icon = document.createElement("div");
        icon.className = "empty-icon";
        icon.textContent = "✦";

        const heading = document.createElement("h3");
        heading.textContent = title;

        const paragraph = document.createElement("p");
        paragraph.textContent = message;

        empty.append(icon, heading, paragraph);
        taskList.appendChild(empty);
    }

    // CREATE TASK CARD

    function createTaskElement(task) {
        const article = document.createElement("article");
        article.className = "task-item";

        if (task.completed) {
            article.classList.add("completed");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-checkbox";
        checkbox.checked = task.completed;
        checkbox.dataset.action = "toggle";
        checkbox.dataset.id = task.id;
        checkbox.setAttribute(
            "aria-label",
            task.completed ? "Mark task active" : "Mark task completed"
        );

        const details = document.createElement("div");
        details.className = "task-details";

        const title = document.createElement("p");
        title.className = "task-title";
        title.textContent = task.title;

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const priority = document.createElement("span");
        priority.className = `priority ${task.priority}`;
        priority.textContent = `${task.priority} priority`;

        const deadline = document.createElement("span");
        deadline.textContent = `Due: ${formatDate(task.date)}`;

        meta.append(priority, deadline);

        const status = getDueStatus(task.date);

        if (status && !task.completed) {
            const statusLabel = document.createElement("span");
            statusLabel.className = `due-status ${status}`;

            const messages = {
                today: "Due today",
                tomorrow: "Due tomorrow",
                overdue: "Overdue"
            };

            statusLabel.textContent = messages[status];
            meta.appendChild(statusLabel);
        }

        details.append(title, meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "action-btn";
        edit.textContent = "✎";
        edit.dataset.action = "edit";
        edit.dataset.id = task.id;
        edit.title = "Edit task";
        edit.setAttribute("aria-label", `Edit ${task.title}`);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "action-btn delete";
        remove.textContent = "×";
        remove.dataset.action = "delete";
        remove.dataset.id = task.id;
        remove.title = "Delete task";
        remove.setAttribute("aria-label", `Delete ${task.title}`);

        actions.append(edit, remove);
        article.append(checkbox, details, actions);

        return article;
    }

    // RENDER TASKS

    function renderTasks() {
        taskList.replaceChildren();

        const filtered = tasks.filter(task => {
            const matchesSearch = task.title
                .toLowerCase()
                .includes(searchTerm.toLowerCase());

            const matchesFilter =
                currentFilter === "all" ||
                (currentFilter === "active" && !task.completed) ||
                (currentFilter === "completed" && task.completed);

            return matchesSearch && matchesFilter;
        });

        if (filtered.length === 0) {
            showEmptyState(
                tasks.length === 0 ? "Your space is ready" : "No tasks found",
                tasks.length === 0
                    ? "Add your first task and start building momentum."
                    : "Try another filter or search term."
            );

            return;
        }

        filtered.forEach(task => {
            taskList.appendChild(createTaskElement(task));
        });
    }

    function refreshApp() {
        saveTasks();
        updateDashboard();
        renderTasks();
    }

    // ADD AND EDIT TASKS

    taskForm.addEventListener("submit", event => {
        event.preventDefault();

        const title = taskInput.value.trim();
        const priority = taskPriority.value;
        const date = taskDate.value;

        if (!title) {
            alert("Please enter a task name.");
            taskInput.focus();
            return;
        }

        if (editingId) {
            const task = tasks.find(item => item.id === editingId);

            if (task) {
                task.title = title;
                task.priority = priority;
                task.date = date;
            }

            editingId = null;
            submitBtn.textContent = "+ Add Task";

        } else {
            tasks.unshift({
                id: generateId(),
                title,
                priority,
                date,
                completed: false,
                createdAt: new Date().toISOString()
            });
        }

        taskForm.reset();
        taskPriority.value = "medium";

        refreshApp();
        taskInput.focus();
    });

    // EDIT AND DELETE

    taskList.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const task = tasks.find(item => item.id === button.dataset.id);

        if (!task) return;

        if (button.dataset.action === "edit") {
            editingId = task.id;

            taskInput.value = task.title;
            taskPriority.value = task.priority;
            taskDate.value = task.date || "";

            submitBtn.textContent = "Save Changes";
            taskInput.focus();

            taskForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (button.dataset.action === "delete") {
            if (!confirm(`Delete "${task.title}"?`)) return;

            tasks = tasks.filter(item => item.id !== task.id);

            if (editingId === task.id) {
                editingId = null;
                taskForm.reset();
                submitBtn.textContent = "+ Add Task";
            }

            refreshApp();
        }
    });

    // CHECKBOX WITH CONFIRMATION

    taskList.addEventListener("change", event => {
        const checkbox = event.target;

        if (!checkbox.matches('input[data-action="toggle"]')) {
            return;
        }

        const task = tasks.find(item => item.id === checkbox.dataset.id);

        if (!task) return;

        if (checkbox.checked && !task.completed) {
            const confirmed = confirm(
                `Are you sure you want to mark "${task.title}" as completed?`
            );

            if (!confirmed) {
                checkbox.checked = false;
                return;
            }

            task.completed = true;
        } else if (!checkbox.checked && task.completed) {
            const confirmed = confirm(
                `Do you want to move "${task.title}" back to active tasks?`
            );

            if (!confirmed) {
                checkbox.checked = true;
                return;
            }

            task.completed = false;
        }

        refreshApp();
    });

    // FILTER

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            currentFilter = button.dataset.filter;

            filterButtons.forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");
            renderTasks();
        });
    });

    // SEARCH

    searchInput.addEventListener("input", event => {
        searchTerm = event.target.value.trim();
        renderTasks();
    });

    // NOTIFICATION REMINDERS

    function getReminderHistory() {
        try {
            return JSON.parse(localStorage.getItem(REMINDER_KEY) || "{}");
        } catch {
            return {};
        }
    }

    function sendReminder(task, status) {
        const today = getLocalDate();
        const history = getReminderHistory();

        const reminderId = `${task.id}-${status}-${today}`;

        if (history[reminderId]) return;

        const messages = {
            tomorrow: "Reminder: Your task is due tomorrow.",
            today: "Your task is due today! Complete it soon.",
            overdue: "This task is overdue. Please complete it."
        };

        const title = {
            tomorrow: "Upcoming Task",
            today: "Task Due Today",
            overdue: "Overdue Task"
        };

        if ("Notification" in window &&
            Notification.permission === "granted") {

            try {
                new Notification(title[status], {
                    body: `${task.title} — ${messages[status]}`
                });
            } catch (error) {
                showToast(title[status], `${task.title}: ${messages[status]}`);
            }

        } else {
            showToast(title[status], `${task.title}: ${messages[status]}`);
        }

        history[reminderId] = true;
        localStorage.setItem(REMINDER_KEY, JSON.stringify(history));
    }

    function checkDueDates() {
        tasks.forEach(task => {
            if (task.completed || !task.date) return;

            const status = getDueStatus(task.date);

            if (status) {
                sendReminder(task, status);
            }
        });
    }

    const enableNotifications = document.getElementById("enableNotifications");

    enableNotifications.addEventListener("click", async () => {
        if (!("Notification" in window)) {
            showToast(
                "Notifications unavailable",
                "This browser does not support desktop notifications."
            );
            return;
        }

        if (Notification.permission === "granted") {
            showToast("Reminders enabled", "You will receive task reminders.");
            checkDueDates();
            return;
        }

        if (Notification.permission === "denied") {
            showToast(
                "Notifications blocked",
                "Allow notifications in your browser settings to enable reminders."
            );
            return;
        }

        try {
            const permission = await Notification.requestPermission();

            if (permission === "granted") {
                showToast("Reminders enabled", "Your task reminders are ready.");
                checkDueDates();
            } else {
                showToast("Permission not granted", "In-app reminders will still appear while the page is open.");
            }
        } catch (error) {
            showToast("Notification unavailable", "In-app reminders will still work.");
        }
    });

    // INITIALIZE

    displayDate();
    refreshApp();
    checkDueDates();

    // Check reminders periodically while the page is open.
    setInterval(checkDueDates, 60 * 1000);

    console.log("FlowSpace initialized successfully!");

});