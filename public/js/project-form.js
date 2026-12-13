const categories = [
    "Crochet",
    "Knitting",
    "Sewing",
    "Jewelry making",
    "Painting",
    "Drawing",
    "Pottery",
    "Basket weaving",
    "Embroidery",
    "Woodworking",
    "Other crafts",
];
const form = document.querySelector("#project-form"),
    $ = (s) => document.querySelector(s),
    materials = document.querySelector("#materials-list"),
    steps = document.querySelector("#steps-list");
let cover = "",
    gallery = [],
    editId = new URLSearchParams(location.search).get("id"),
    previewFresh = false;
async function api(url, options = {}) {
    const r = await fetch(url, { credentials: "same-origin", ...options });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || "Could not save this project.");
    return d;
}
async function compress(file) {
    if (!file.type.startsWith("image/")) throw Error("Choose an image file.");
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1050 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", .75);
}
function markStale() {
    previewFresh = false;
    $("#publish-project").disabled = true;
    $("#project-preview").hidden = true;
}
function addMaterial(value = {}) {
    const row = document.createElement("div");
    row.className = "material-editor";
    row.innerHTML = `<input class="material-name" placeholder="Material name" value="${
        esc(value.name || "")
    }" aria-label="Material name"><input class="material-quantity" placeholder="Quantity" value="${
        esc(value.quantity || "")
    }" aria-label="Quantity"><input class="material-spec" placeholder="Specifications (optional)" value="${
        esc(value.specification || "")
    }" aria-label="Specifications"><button type="button" class="material-remove">Remove</button>`;
    row.querySelector("button").onclick = () => {
        row.remove();
        markStale();
    };
    row.querySelectorAll("input").forEach((el) => el.addEventListener("input", markStale));
    materials.append(row);
}
function addStep(value = {}) {
    const row = document.createElement("div");
    row.className = "step-editor";
    row.dataset.image = value.image || "";
    row.innerHTML =
        `<div class="step-editor-main"><input class="step-title" maxlength="80" placeholder="Step title (optional)" value="${
            esc(value.title || "")
        }" aria-label="Step title"><textarea class="step-text" rows="3" maxlength="1200" placeholder="Explain what to do in this step" aria-label="Step instructions">${
            esc(value.text || "")
        }</textarea><label class="project-field">Step photo (optional)<input type="file" class="step-image" accept="image/*"><small class="step-image-status">${
            value.image ? "Photo added" : ""
        }</small></label>${
            value.image
                ? `<div class="image-preview" style="background-image:url('${value.image}')"></div>`
                : ""
        }</div><div class="step-editor-tools"><button type="button" class="step-up" aria-label="Move step up">↑</button><button type="button" class="step-down" aria-label="Move step down">↓</button><button type="button" class="step-remove">Remove</button></div>`;
    row.querySelectorAll("input,textarea").forEach((el) => el.addEventListener("input", markStale));
    row.querySelector(".step-image").addEventListener("change", async (e) => {
        try {
            row.dataset.image = await compress(e.target.files[0]);
            row.querySelector(".step-image-status").textContent = "Photo ready";
            let img = row.querySelector(".image-preview");
            if (!img) {
                img = document.createElement("div");
                img.className = "image-preview";
                row.querySelector(".step-editor-main").append(img);
            }
            img.style.backgroundImage = `url('${row.dataset.image}')`;
            markStale();
        } catch (error) {
            row.querySelector(".step-image-status").textContent = error.message;
        }
    });
    row.querySelector(".step-remove").onclick = () => {
        row.remove();
        relabelSteps();
        markStale();
    };
    row.querySelector(".step-up").onclick = () => {
        const prev = row.previousElementSibling;
        if (prev) steps.insertBefore(row, prev);
        relabelSteps();
        markStale();
    };
    row.querySelector(".step-down").onclick = () => {
        const next = row.nextElementSibling;
        if (next) steps.insertBefore(next, row);
        relabelSteps();
        markStale();
    };
    steps.append(row);
    relabelSteps();
}
function relabelSteps() {
    [...steps.children].forEach((x, i) => {
        x.querySelector(".step-title").placeholder = `Step ${i + 1} title (optional)`;
    });
}
function readProject() {
    return {
        title: form.elements.title.value.trim(),
        description: form.elements.description.value.trim(),
        category: form.elements.category.value,
        difficulty: form.elements.difficulty.value,
        minutes: Number(form.elements.minutes.value),
        coverImage: cover,
        gallery,
        materials: [...materials.children].map((row) => ({
            name: row.querySelector(".material-name").value.trim(),
            quantity: row.querySelector(".material-quantity").value.trim(),
            specification: row.querySelector(".material-spec").value.trim(),
        })).filter((x) => x.name),
        tools: form.elements.tools.value.split("\n").map((x) => x.trim()).filter(Boolean),
        substitutions: form.elements.substitutions.value.split("\n").map((x) => x.trim()).filter(
            Boolean,
        ),
        steps: [...steps.children].map((row) => ({
            title: row.querySelector(".step-title").value.trim(),
            text: row.querySelector(".step-text").value.trim(),
            image: row.dataset.image || "",
        })).filter((x) => x.text),
    };
}
function esc(v = "") {
    return String(v).replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]),
    );
}
function validate(p) {
    let errors = [];
    if (!p.title) errors.push("Add a project name.");
    if (!p.description) errors.push("Write a short description.");
    if (!p.category) errors.push("Choose a craft category.");
    if (!p.difficulty) errors.push("Choose a difficulty level.");
    if (!Number.isInteger(p.minutes) || p.minutes < 1) {
        errors.push("Enter an estimated time in minutes.");
    }
    if (!p.coverImage) errors.push("Add a cover photo.");
    if (!p.materials.length) errors.push("Add at least one material.");
    if (p.steps.length < 3) errors.push("Add at least three complete steps.");
    if ([p.coverImage, ...p.gallery, ...p.steps.map((x) => x.image)].filter(Boolean).length > 9) {
        errors.push("Use up to 9 project photos in total, including step photos.");
    }
    return errors;
}
function showPreview(p) {
    const box = $("#project-preview");
    box.innerHTML =
        `<div class="preview-cover" style="background-image:url('${p.coverImage}')"></div><p class="project-card-meta">${
            esc(p.category)
        } · ${esc(p.difficulty)} · ${p.minutes} minutes</p><h2>${esc(p.title)}</h2><p>${
            esc(p.description)
        }</p><h3>Materials</h3><ul>${
            p.materials.map((m) =>
                `<li>${esc(m.name)}${m.quantity ? " · " + esc(m.quantity) : ""}</li>`
            ).join("")
        }</ul><h3>Instructions</h3><ol class="preview-steps">${
            p.steps.map((x) => `<li>${esc(x.title ? x.title + ": " : "")}${esc(x.text)}</li>`).join(
                "",
            )
        }</ol>`;
    box.hidden = false;
    previewFresh = true;
    $("#publish-project").disabled = false;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
}
form.elements.category.add(new Option("Choose a craft", ""));
categories.forEach((x) => form.elements.category.add(new Option(x, x)));
addMaterial();
addStep();
addStep();
addStep();
$("#cover-file").addEventListener("change", async (e) => {
    try {
        cover = await compress(e.target.files[0]);
        $("#cover-preview").innerHTML =
            `<div class="cover-preview" style="background-image:url('${cover}')"></div>`;
        $("#cover-note").textContent = "Cover photo ready";
        markStale();
    } catch (error) {
        $("#cover-note").textContent = error.message;
    }
});
$("#gallery-files").addEventListener("change", async (e) => {
    const files = [...e.target.files];
    if (gallery.length + files.length > 5) {
        $("#gallery-note").textContent = "Choose up to 5 extra images.";
        e.target.value = "";
        return;
    }
    try {
        for (const file of files) gallery.push(await compress(file));
        renderGallery();
        markStale();
    } catch (error) {
        $("#gallery-note").textContent = error.message;
    }
    e.target.value = "";
});
function renderGallery() {
    $("#gallery-preview").innerHTML = gallery.map((image, i) =>
        `<div class="image-preview" style="background-image:url('${image}')"><button type="button" data-remove="${i}" aria-label="Remove additional image ${
            i + 1
        }">×</button></div>`
    ).join("");
    $("#gallery-preview").querySelectorAll("[data-remove]").forEach((b) =>
        b.onclick = () => {
            gallery.splice(Number(b.dataset.remove), 1);
            renderGallery();
            markStale();
        }
    );
}
$("#add-material").onclick = () => {
    addMaterial();
    markStale();
};
$("#add-step").onclick = () => {
    addStep();
    markStale();
};
form.addEventListener("input", (e) => {
    if (e.target.type !== "file") markStale();
});
form.addEventListener("change", markStale);
$("#preview-project").onclick = () => {
    const p = readProject(), errors = validate(p);
    $("#form-error").textContent = errors.join(" ");
    if (!errors.length) showPreview(p);
};
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = readProject(), errors = validate(p);
    if (errors.length) {
        $("#form-error").textContent = errors.join(" ");
        return;
    }
    if (!previewFresh) {
        $("#form-error").textContent = "Preview your project before publishing.";
        return;
    }
    const button = $("#publish-project");
    button.disabled = true;
    button.textContent = "Publishing…";
    try {
        const result = await api(editId ? `/api/projects/${editId}` : "/api/projects", {
            method: editId ? "PATCH" : "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(p),
        });
        location.href = `project.html?id=${result.project.id}`;
    } catch (error) {
        $("#form-error").textContent = error.message;
        button.disabled = false;
        button.textContent = "Publish project";
    }
});
async function loadEdit() {
    if (!editId) return;
    try {
        const { project } = await api(`/api/projects/${editId}`);
        if (Number(project.creator_id) !== Number(userInfo.id)) {
            throw Error("You can only edit your own projects.");
        }
        form.elements.title.value = project.title;
        form.elements.description.value = project.description;
        form.elements.category.value = project.category;
        form.elements.difficulty.value = project.difficulty;
        form.elements.minutes.value = project.minutes;
        form.elements.tools.value = project.tools.join("\n");
        form.elements.substitutions.value = project.substitutions.join("\n");
        cover = project.cover_image;
        $("#cover-preview").innerHTML =
            `<div class="cover-preview" style="background-image:url('${cover}')"></div>`;
        gallery = project.gallery;
        renderGallery();
        materials.replaceChildren();
        project.materials.forEach(addMaterial);
        steps.replaceChildren();
        project.steps.forEach(addStep);
        document.title = "Edit project — Craft Commons";
        $(".project-form-intro h1").innerHTML = "Edit your <em>project.</em>";
        markStale();
    } catch (error) {
        $("#form-error").textContent = error.message;
    }
}
let userInfo = null;
(async () => {
    try {
        const d = await api("/api/me");
        if (!d.user) {
            location.replace(
                "signin.html?next=" +
                    encodeURIComponent(location.pathname.slice(1) + location.search),
            );
            return;
        }
        userInfo = d.user;
        await loadEdit();
    } catch (error) {
        $("#form-error").textContent = "Start the Craft Commons server to share a project.";
    }
})();
