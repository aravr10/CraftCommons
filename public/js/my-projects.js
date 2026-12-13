const grid = document.querySelector("#my-projects-grid"),
    empty = document.querySelector("#my-projects-empty"),
    message = document.querySelector("#my-projects-message");
function esc(v = "") {
    return String(v).replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]),
    );
}
async function api(url, options = {}) {
    const r = await fetch(url, { credentials: "same-origin", ...options });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || "Could not load your projects.");
    return d;
}
function render(projects) {
    grid.innerHTML = projects.map((p) =>
        `<article class="project-card"><div class="project-cover" style="background-image:url('${p.cover_image}')"></div><div class="project-card-body"><div class="project-card-meta">${
            esc(p.category)
        } · ${esc(p.difficulty)} · ${p.minutes} min</div><h3>${esc(p.title)}</h3><p>${
            esc(p.description)
        }</p><div class="project-card-social">${p.likes} likes · ${p.saves} saves · ${p.comments} comments</div><div class="my-project-actions"><a href="project.html?id=${p.id}">View</a><a href="project-form.html?id=${p.id}">Edit</a><button type="button" data-delete="${p.id}">Delete</button></div></div></article>`
    ).join("");
    grid.querySelectorAll("[data-delete]").forEach((button) =>
        button.addEventListener("click", async () => {
            if (!confirm("Delete this project? This cannot be undone.")) return;
            button.disabled = true;
            try {
                await api(`/api/projects/${button.dataset.delete}`, { method: "DELETE" });
                await load();
            } catch (e) {
                button.disabled = false;
                message.textContent = e.message;
            }
        })
    );
    empty.hidden = projects.length > 0;
}
async function load() {
    try {
        const d = await api("/api/my-projects");
        render(d.projects);
    } catch (e) {
        if (
            e.message === "Sign in to continue." || e.message === "Sign in to view your projects."
        ) location.replace("signin.html?next=my-projects.html");
        else message.textContent = e.message;
    }
}
load();
