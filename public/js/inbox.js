const incomingPanel = document.querySelector("#incoming-panel");
const outgoingPanel = document.querySelector("#outgoing-panel");
const status = document.querySelector("#inbox-status");
let currentUser = null;
const tabs = {
    incoming: document.querySelector("#incoming-tab"),
    outgoing: document.querySelector("#outgoing-tab"),
};
async function api(url, options = {}) {
    const response = await fetch(url, { credentials: "same-origin", ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Error(data.error || "Could not load your inbox.");
    return data;
}
function escapeHtml(value = "") {
    return String(value).replace(
        /[&<>"']/g,
        (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]),
    );
}
function empty(text, link, label) {
    return `<div class="inbox-empty"><h2>${text}</h2><p>${
        link ? `<a href="${link}">${label}</a>` : "New requests and updates will show here."
    }</p></div>`;
}
function actionButton(label, action, id, primary = false) {
    return `<button type="button" class="${
        primary ? "primary" : ""
    }" data-action="${action}" data-id="${id}">${label}</button>`;
}
function renderCard(request, mode) {
    const incoming = mode === "incoming";
    const actions = [];
    if (incoming && request.status === "Pending") {
        actions.push(
            actionButton("Accept", "accept", request.id, true),
            actionButton("Decline", "decline", request.id),
        );
    }
    if (incoming && request.status === "Accepted") {
        actions.push(actionButton("Mark completed", "complete", request.id, true));
    }
    if (!incoming && request.status === "Pending") {
        actions.push(actionButton("Cancel request", "cancel", request.id));
    }
    const person = incoming ? request.requester : request.owner;
    const date = request.created
        ? new Date(request.created + "Z").toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
        })
        : "";
    return `<article class="request-card"><div class="request-card-head"><div><p class="request-kind">${
        incoming ? "A maker is interested" : "You asked about"
    }</p><h2>${escapeHtml(request.title)}</h2></div><span class="request-state" data-status="${
        escapeHtml(request.status)
    }">${escapeHtml(request.status)}</span></div><p class="request-copy">${
        request.message ? escapeHtml(request.message) : "No message was added."
    }</p><p class="request-meta">${incoming ? "From" : "Shared by"} ${
        escapeHtml(person || "Community member")
    } · ${escapeHtml(request.location || "Pickup area shared privately")} ${
        date ? `· ${date}` : ""
    }</p>${
        actions.length ? `<div class="request-actions">${actions.join("")}</div>` : ""
    }</article>`;
}
function switchTab(which) {
    const showIncoming = which === "incoming";
    incomingPanel.hidden = !showIncoming;
    outgoingPanel.hidden = showIncoming;
    tabs.incoming.classList.toggle("active", showIncoming);
    tabs.incoming.setAttribute("aria-selected", String(showIncoming));
    tabs.outgoing.classList.toggle("active", !showIncoming);
    tabs.outgoing.setAttribute("aria-selected", String(!showIncoming));
}
tabs.incoming.addEventListener("click", () => switchTab("incoming"));
tabs.outgoing.addEventListener("click", () => switchTab("outgoing"));
document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    button.disabled = true;
    status.textContent = "Updating request…";
    try {
        await api(`/api/requests/${button.dataset.id}/${button.dataset.action}`, {
            method: "POST",
        });
        await loadInbox();
    } catch (error) {
        status.textContent = error.message;
        button.disabled = false;
    }
});
async function loadInbox() {
    status.textContent = "Loading your requests…";
    try {
        const data = await api("/api/requests");
        const incoming = data.requests.filter((item) =>
            Number(item.owner_id) === Number(currentUser.id)
        );
        const outgoing = data.requests.filter((item) =>
            Number(item.requester_id) === Number(currentUser.id)
        );
        incomingPanel.innerHTML = incoming.length
            ? incoming.map((item) => renderCard(item, "incoming")).join("")
            : empty("Nothing in your offers yet.", "listing.html", "Share a supply");
        outgoingPanel.innerHTML = outgoing.length
            ? outgoing.map((item) => renderCard(item, "outgoing")).join("")
            : empty("No requests sent yet.", "explore.html", "Explore supplies");
        status.textContent = "";
    } catch (error) {
        status.textContent = error.message;
    }
}
(async () => {
    try {
        const data = await api("/api/me");
        if (!data.user) {
            location.replace("signin.html?next=inbox.html");
            return;
        }
        currentUser = data.user;
        await loadInbox();
    } catch (error) {
        status.textContent = error.message === "Failed to fetch"
            ? "Start the Craft Commons server to open your inbox."
            : error.message;
    }
})();
