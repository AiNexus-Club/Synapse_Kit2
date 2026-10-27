const storageKey = "helpdesk-desk-v1";


function validMessage(entry) {
    return entry && typeof entry.id === "string" && typeof entry.sender === "string" &&
        typeof entry.role === "string" && typeof entry.text === "string" &&
        typeof entry.receivedAt === "string" && !Number.isNaN(Date.parse(entry.receivedAt));
}

function validTask(entry) {
    return entry && typeof entry.id === "string" && typeof entry.messageId === "string" &&
        typeof entry.createdAt === "string" && !Number.isNaN(Date.parse(entry.createdAt));
}

function readSaved() {
    try {
        const data = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
        return {
            messages: Array.isArray(data.messages) ? data.messages.filter(validMessage) : [],
            tasks: Array.isArray(data.tasks) ? data.tasks.filter(validTask) : [],
            warning: "",
        };
    } catch {
        return { messages: [], tasks: [], warning: "Saved desk data could not be read." };
    }
}

export async function readSeed() {
    const response = await fetch("./data/messages.json");
    if (!response.ok) throw new Error(`Message file returned HTTP ${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.some(entry => !validMessage(entry))) {
        throw new Error("The message file should contain a list of complete messages.");
    }
    return rows;
}

function localId(prefix) {
    if (globalThis.crypto?.randomUUID) return prefix + crypto.randomUUID();
    return prefix + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}

export function openDesk() {
    const saved = readSaved();

    function save() {
        try {
            localStorage.setItem(storageKey, JSON.stringify({
                messages: saved.messages,
                tasks: saved.tasks,
            }));
            return "";
        } catch {
            return "The change is visible now but could not be saved in this browser.";
        }
    }

    return {
        warning: saved.warning,
        messages: saved.messages,
        tasks: saved.tasks,
        addMessage(fields) {
            const message = {
                id: localId("D-"),
                receivedAt: new Date().toISOString(),
                ...fields,
            };
            saved.messages.unshift(message);
            return { message, warning: save() };
        },
        makeTask(message) {
            const task = {
                id: localId("T-"),
                messageId: message.id,
                createdAt: new Date().toISOString(),
            };
            saved.tasks.unshift(task);
            return { task, warning: save() };
        },
    };
}
