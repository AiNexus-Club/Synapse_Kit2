import { categories, triage } from "./rules.js";
import { openDesk, readSeed } from "./store.js";
import { inboxList, make, openMessage, queueList } from "./view.js";

const desk = openDesk();
const byId = id => document.getElementById(id);

const screen = {
    inbox: byId("inbox"),
    queue: byId("queue"),
    inboxNav: byId("inbox-nav"),
    queueNav: byId("queue-nav"),
    query: byId("query"),
    category: byId("category-filter"),
    priority: byId("priority-filter"),
    inboxCount: byId("inbox-count"),
    taskCount: byId("task-count"),
    badge: byId("queue-count"),
    messages: byId("message-list"),
    reader: byId("reader"),
    tasks: byId("task-list"),
    alert: byId("alert"),
    dialog: byId("paste-dialog"),
    form: byId("paste-form"),
    formError: byId("paste-error"),
    pasteOpen: byId("paste-open"),
    pasteCancel: byId("paste-cancel"),
};

const state = { seed: [], selected: null, loading: true, page: "inbox" };
for (const [key, category] of Object.entries(categories)) {
    const option = make("option", "", category.label);
    option.value = key;
    screen.category.append(option);
}

function announce(message) {
    screen.alert.hidden = !message;
    screen.alert.textContent = message;
}

function filteredRows(messages) {
    const query = screen.query.value.trim().toLowerCase();
    const category = screen.category.value;
    const priority = screen.priority.value;
    return messages.filter(message => {
        const inText = `${message.id} ${message.sender} ${message.text}`.toLowerCase().includes(query);
        const classification = triage(message.text);
        return inText && (!category || category === classification.category) &&
            (!priority || priority === classification.priority);
    });
}

function readAll() {
    return [...desk.messages, ...state.seed];
}

function setPage(page) {
    state.page = page;
    screen.inbox.hidden = page !== "inbox";
    screen.queue.hidden = page !== "queue";
    for (const [name, tab] of [["inbox", screen.inboxNav], ["queue", screen.queueNav]]) {
        if (page === name) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
    }
    render();
}

function openSource(id) {
    screen.query.value = "";
    screen.category.value = "";
    screen.priority.value = "";
    state.selected = id;
    setPage("inbox");
    screen.messages.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus();
}

function selectMessage(id) {
    state.selected = id;
    render();
    screen.messages.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus();
}

function createTask(message) {
    const result = desk.makeTask(message);
    announce(result.warning || "Task added to the queue.");
    updateCount();
}

function updateCount() {
    const existing = new Set(readAll().map(message => message.id));
    const count = desk.tasks.filter(task => existing.has(task.messageId)).length;
    screen.badge.textContent = String(count);
    screen.taskCount.textContent = `${count} ${count === 1 ? "task" : "tasks"}`;
}

function render() {
    const messages = readAll();
    updateCount();

    if (state.page === "queue") {
        const indexed = new Map(messages.map(message => [message.id, message]));
        queueList(screen.tasks, desk.tasks, indexed, openSource);
        return;
    }

    const rows = filteredRows(messages);
    const active = rows.find(message => message.id === state.selected) ?? rows[0];
    state.selected = active?.id ?? null;
    const filtered = Boolean(screen.query.value.trim() || screen.category.value || screen.priority.value);
    screen.inboxCount.textContent = state.loading ? "Loading messages…" :
        (filtered ? `${rows.length} of ${messages.length} messages` :
            `${messages.length} ${messages.length === 1 ? "message" : "messages"}`);
    inboxList(screen.messages, rows, state.selected, selectMessage, filtered);
    openMessage(screen.reader, active, createTask);
}

function openPaste() {
    screen.form.reset();
    screen.formError.hidden = true;
    screen.dialog.showModal();
    screen.form.elements.sender.focus();
}

function submitPaste(event) {
    event.preventDefault();
    const sender = screen.form.elements.sender.value.trim();
    const role = screen.form.elements.role.value;
    const text = screen.form.elements.text.value;
    if (!sender || !text.trim()) {
        screen.formError.textContent = "Add a sender and some message text.";
        screen.formError.hidden = false;
        return;
    }
    const result = desk.addMessage({ sender, role, text });
    screen.dialog.close();
    openSource(result.message.id);
    announce(result.warning || "Message added to the inbox.");
}

screen.inboxNav.addEventListener("click", () => setPage("inbox"));
screen.queueNav.addEventListener("click", () => setPage("queue"));
screen.pasteOpen.addEventListener("click", openPaste);
screen.pasteCancel.addEventListener("click", () => screen.dialog.close());
screen.form.addEventListener("submit", submitPaste);
screen.query.addEventListener("input", render);
for (const select of [screen.category, screen.priority]) select.addEventListener("change", render);

announce(desk.warning);
readSeed()
    .then(rows => { state.seed = rows; })
    .catch(error => announce(`Couldn't load sample messages. ${error.message}`))
    .finally(() => {
        state.loading = false;
        render();
    });
