import { categoryFor, priorityFor } from "./rules.js";

const teamForCategory = {
    network: "network",
    residence: "facilities",
    accounts: "accounts",
    student: "student",
    lab: "labs",
    exams: "exams",
};

// First pass for the desk. Return a draft for the reviewer.
export async function suggestTriage({ subject, text }) {
    const category = categoryFor(text);
    const priority = priorityFor(text);
    return {
        category,
        priority,
        team: teamForCategory[category] ?? "",
        handoff: subject,
        reason: priority === "high" ? "The report contains the word urgent." : "Checked for common desk keywords.",
    };
}
