import { categories, priorities, triage } from "./rules.js";

const calendar = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
});

export function make(tag, className = "", content = "") {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = content;
    return element;
}

function when(value) {
    const time = make("time", "muted", calendar.format(new Date(value)));
    time.dateTime = value;
    return time;
}

function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();
}

function badges(classification, showCategory = true) {
    const wrap = make("div", "badges");
    if (showCategory) {
        const category = categories[classification.category];
        wrap.append(make("span", "badge badge-category", category.label));
    }
    const priority = priorities[classification.priority];
    wrap.append(make("span", `badge badge-${classification.priority}`, priority));
    return wrap;
}

function empty(message, detail) {
    const element = make("div", "empty");
    element.append(make("p", "empty-title", message), make("p", "muted", detail));
    return element;
}

function preview(message) {
    return message.text.trim().replace(/\s+/g, " ");
}

export function messageButton(message, selected, onSelect) {
    const button = make("button", "message-row");
    button.type = "button";
    button.dataset.id = message.id;
    button.setAttribute("aria-pressed", String(selected));
    const top = make("div", "row-top");
    top.append(make("strong", "", message.sender), when(message.receivedAt));
    button.append(top, make("p", "preview", preview(message)), badges(triage(message.text)));
    button.addEventListener("click", () => onSelect(message.id));
    return button;
}

export function inboxList(target, messages, selected, onSelect, filtered) {
    if (!messages.length) {
        target.replaceChildren(filtered
            ? empty("No matching messages", "Try a shorter search or clear a filter.")
            : empty("The inbox is empty", "Paste a message to start."));
        return;
    }
    const contents = document.createDocumentFragment();
    for (const message of messages) {
        contents.append(messageButton(message, message.id === selected, onSelect));
    }
    target.replaceChildren(contents);
}

export function openMessage(target, message, onTask) {
    if (!message) {
        target.replaceChildren(empty("No message selected", "Choose a message from the inbox."));
        return;
    }
    const head = make("header", "reader-head");
    const identity = make("div", "identity");
    const avatar = make("span", "avatar", initials(message.sender));
    avatar.setAttribute("aria-hidden", "true");
    const name = make("div", "sender");
    name.append(make("h2", "", message.sender), make("p", "muted", message.role));
    identity.append(avatar, name);
    const stamp = make("div", "stamp");
    stamp.append(when(message.receivedAt));
    if (message.id.length <= 8) stamp.append(make("span", "muted", message.id));
    head.append(identity, stamp);

    const footer = make("footer", "reader-actions");
    const task = make("button", "button button-primary", "Make task");
    task.type = "button";
    task.addEventListener("click", () => onTask(message));
    footer.append(task);
    const classification = badges(triage(message.text));
    classification.id = "message-classification";
    target.replaceChildren(head, classification, make("p", "message-body", message.text), footer);
}

function taskCard(task, message, onOpen) {
    const element = make("article", "task-card");
    const head = make("div", "row-top");
    head.append(make("h2", "", message.sender), when(task.createdAt));
    const source = make("button", "source-link", "Open message");
    source.type = "button";
    source.addEventListener("click", () => onOpen(message.id));
    const footer = make("footer", "task-footer");
    footer.append(badges(triage(message.text)), source);
    element.append(head, make("p", "task-text", preview(message)), footer);
    return element;
}

export function queueList(target, tasks, messagesById, onOpen) {
    const contents = document.createDocumentFragment();
    for (const task of tasks) {
        const message = messagesById.get(task.messageId);
        if (message) contents.append(taskCard(task, message, onOpen));
    }
    target.replaceChildren(contents.childElementCount ? contents :
        empty("No tasks yet", "Open an inbox message and choose Make task."));
}
