const id = new URLSearchParams(location.search).get("id");
const $ = (s) => document.querySelector(s);
let project = null, currentUser = null, currentStep = 0;
function esc(v = "") {
    return String(v).replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]),
    );
}
function pic(v) {
    return v ||
        "https://images.unsplash.com/photo-1544042591-a6c92af2b7d0?auto=format&fit=crop&w=1100&q=80";
}
async function api(url, options = {}) {
    const r = await fetch(url, { credentials: "same-origin", ...options });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || "This action could not be completed.");
    return d;
}
function actionButton(name, active, count) {
    return `<button type="button" id="${name}" class="${active ? "active" : ""}">${
        name === "like" ? (active ? "Liked" : "Like") : (active ? "Saved" : "Save")
    } · ${count || 0}</button>`;
}
function render() {
    const mats = project.materials || [], steps = project.steps || [];
    $("#project-content").innerHTML =
        `<section class="project-hero-detail"><div class="project-detail-cover" role="img" aria-label="${
            esc(project.title)
        } cover image" style="background-image:url('${
            pic(project.cover_image)
        }')"></div><div class="project-detail-title">${
            project.demo ? '<p class="eyebrow">Sample project</p>' : ""
        }<h1>${esc(project.title)}</h1><div class="project-detail-meta"><span>${
            esc(project.category)
        }</span><span>${
            esc(project.difficulty)
        }</span><span>${project.minutes} min</span></div><p>${
            esc(project.description)
        }</p><p class="project-detail-author">Shared by ${
            esc(project.creator_name)
        } · ${project.likes} likes · ${project.saves} saves</p><div class="project-actions">${
            actionButton("like", project.isLiked, project.likes)
        }${
            actionButton("save", project.isSaved, project.saves)
        }<button type="button" id="report-project">Report</button>${
            currentUser && Number(project.creator_id) === Number(currentUser.id)
                ? `<a href="project-form.html?id=${project.id}">Edit project</a><button type="button" id="delete-project">Delete</button>`
                : ""
        }</div></div></section>${
            project.gallery?.length
                ? `<div class="project-gallery">${
                    project.gallery.map((src, i) =>
                        `<img src="${pic(src)}" loading="lazy" alt="Additional view ${i + 1} of ${
                            esc(project.title)
                        }">`
                    ).join("")
                }</div>`
                : ""
        }<p class="project-overview">${
            esc(project.description)
        }</p><div class="project-learning-grid"><aside class="project-side"><h2>What you’ll need</h2><h3>Materials</h3>${
            mats.length
                ? mats.map((m) =>
                    `<div class="material-row"><strong>${esc(m.name)}</strong><span>${
                        esc(m.quantity || "As needed")
                    }${
                        m.specification
                            ? " · " + esc(m.specification)
                            : ""
                    }</span><br><a class="material-link" href="explore.html?q=${
                        encodeURIComponent(m.name)
                    }">Find this on the Commons</a></div>`
                ).join("")
                : "<p>Materials not listed.</p>"
        }<h3>Tools</h3><ul>${
            (project.tools || []).length
                ? project.tools.map((x) => `<li>${esc(x)}</li>`).join("")
                : "<li>No special tools listed.</li>"
        }</ul>${
            project.substitutions?.length
                ? `<h3>Substitutions</h3><ul>${
                    project.substitutions.map((x) => `<li>${esc(x)}</li>`).join("")
                }</ul>`
                : ""
        }<a class="text-link" href="listing.html">Share leftover supplies</a></aside><section class="project-steps"><h2>Make it step by step</h2><div id="step-view"></div><div class="step-navigation"><button id="step-previous" type="button">Previous</button><span id="step-count"></span><button id="step-next" type="button">Next</button></div></section></div><section class="project-comments"><h2>Maker notes</h2><form id="comment-form" class="comment-form"><label class="sr-only" for="comment-input">Add a comment</label><textarea id="comment-input" maxlength="1000" placeholder="Ask a question or share how it went"></textarea><p id="comment-error" aria-live="polite"></p><button class="button" type="submit">Add comment</button></form><div id="comment-list" class="comment-list"></div></section>`;
    renderStep();
    $("#step-previous").addEventListener("click", () => {
        currentStep = Math.max(0, currentStep - 1);
        renderStep();
    });
    $("#step-next").addEventListener("click", () => {
        currentStep = Math.min(steps.length - 1, currentStep + 1);
        renderStep();
    });
    $("#like").addEventListener("click", () => toggle("like"));
    $("#save").addEventListener("click", () => toggle("save"));
    $("#report-project").addEventListener("click", () => $("#report-dialog").showModal());
    $("#send-report").addEventListener("click", report);
    $("#comment-form").addEventListener("submit", comment);
    $("#delete-project")?.addEventListener("click", deleteProject);
    loadComments();
}
function renderStep() {
    const steps = project.steps || [];
    const step = steps[currentStep];
    $("#step-view").innerHTML = step
        ? `<article class="step-view"><span class="step-view-number">STEP ${
            currentStep + 1
        }</span><h3>${esc(step.title || `Step ${currentStep + 1}`)}</h3><p>${esc(step.text)}</p>${
            step.image
                ? `<img src="${pic(step.image)}" alt="Illustration for step ${
                    currentStep + 1
                }" loading="lazy">`
                : ""
        }</article>`
        : "<p>No instructions yet.</p>";
    $("#step-count").textContent = `${currentStep + 1} of ${steps.length} steps`;
    $(`button#step-previous`).disabled = currentStep === 0;
    $("#step-next").disabled = currentStep >= steps.length - 1;
}
async function toggle(action) {
    try {
        await api(`/api/projects/${project.id}/${action}`, { method: "POST" });
        const data = await api(`/api/projects/${project.id}`);
        project = data.project;
        render();
    } catch (e) {
        if (e.message === "Sign in to continue.") {
            location.href = "signin.html?next=" +
                encodeURIComponent(`project.html?id=${project.id}`);
        } else alert(e.message);
    }
}
async function loadComments() {
    try {
        const d = await api(`/api/projects/${project.id}/comments`);
        $("#comment-list").innerHTML = d.comments.length
            ? d.comments.map((c) =>
                `<article class="comment"><strong>${esc(c.creator)}</strong><p>${
                    esc(c.message)
                }</p><time>${new Date(c.created + "Z").toLocaleDateString()}</time></article>`
            ).join("")
            : '<p class="request-meta">No comments yet. Start a helpful conversation.</p>';
    } catch (e) {
        $("#comment-error").textContent = e.message;
    }
}
async function comment(event) {
    event.preventDefault();
    const input = $("#comment-input"), error = $("#comment-error");
    error.textContent = "";
    if (!input.value.trim()) {
        error.textContent = "Write a comment first.";
        return;
    }
    try {
        await api(`/api/projects/${project.id}/comments`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ message: input.value }),
        });
        input.value = "";
        await loadComments();
    } catch (e) {
        if (e.message === "Sign in to continue.") {
            location.href = "signin.html?next=" +
                encodeURIComponent(`project.html?id=${project.id}`);
        } else error.textContent = e.message;
    }
}
async function report() {
    const message = $("#report-message");
    try {
        await api(`/api/projects/${project.id}/report`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ reason: $("#report-reason").value }),
        });
        message.textContent = "Thanks. Your report has been recorded.";
        setTimeout(() => $("#report-dialog").close(), 1000);
    } catch (e) {
        message.textContent = e.message === "Sign in to continue."
            ? "Sign in to report this project."
            : e.message;
    }
}
async function deleteProject() {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    try {
        await api(`/api/projects/${project.id}`, { method: "DELETE" });
        location.href = "my-projects.html";
    } catch (e) {
        alert(e.message);
    }
}
(async () => {
    try {
        const [p, u] = await Promise.all([
            api(`/api/projects/${encodeURIComponent(id)}`),
            api("/api/me"),
        ]);
        project = p.project;
        currentUser = u.user;
        document.title = `${project.title} — Craft Commons`;
        render();
        const related = await api("/api/projects?limit=8&sort=popular");
        $("#related-projects").innerHTML = related.projects.filter((x) => x.id !== project.id)
            .slice(0, 3).map((x) =>
                `<article class="project-card" tabindex="0" data-id="${x.id}"><div class="project-cover" style="background-image:url('${
                    pic(x.cover_image)
                }')"></div><div class="project-card-body"><h3>${
                    esc(x.title)
                }</h3><div class="project-card-meta">${esc(x.category)} · ${
                    esc(x.difficulty)
                }</div></div></article>`
            ).join("");
        $("#related-projects").querySelectorAll("[data-id]").forEach((c) =>
            c.onclick = () => location.href = `project.html?id=${c.dataset.id}`
        );
    } catch (e) {
        $("#project-content").innerHTML =
            `<div class="projects-empty"><h2>This project couldn’t be opened.</h2><p>${
                esc(e.message)
            }</p><a href="projects.html">Browse all projects</a></div>`;
    }
})();
