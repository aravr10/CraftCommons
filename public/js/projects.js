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
const $ = (id) => document.getElementById(id);
const materialMatcherMarkup = `
    <section class="material-matcher" aria-labelledby="material-matcher-title">
        <div class="material-matcher-inner">
            <div class="material-matcher-copy">
                <p class="eyebrow">Make from your stash</p>
                <h2 id="material-matcher-title">Start with what you already have.</h2>
                <p>List spare materials from your shelf. We’ll find projects that can use them and show what else you might need.</p>
            </div>
            <form id="material-match-form" class="material-match-form">
                <label for="materials-on-hand">What materials do you have?</label>
                <textarea id="materials-on-hand" rows="3" maxlength="500"
                    placeholder="Cotton yarn, glass beads, fabric scraps"></textarea>
                <p class="material-match-hint">Separate materials with commas or new lines.</p>
                <div class="material-match-actions">
                    <button class="button" type="submit">Find project ideas</button>
                    <button class="text-link" id="clear-material-match" type="button">Clear</button>
                </div>
                <p id="material-match-status" class="material-match-status" role="status" aria-live="polite"></p>
            </form>
        </div>
    </section>
    <section id="material-match-results" class="material-match-results" aria-labelledby="material-match-heading" hidden>
        <div class="project-section-heading">
            <div><p class="eyebrow">Projects for your materials</p><h2 id="material-match-heading">A good place to begin</h2></div>
        </div>
        <div id="material-match-grid" class="projects-grid"></div>
    </section>
`;
document.querySelector(".projects-hero").insertAdjacentHTML("afterend", materialMatcherMarkup);
const filters = {
    q: $("project-search"),
    category: $("project-category"),
    difficulty: $("project-difficulty"),
    time: $("project-time"),
    material: $("project-material"),
    sort: $("project-sort"),
};
categories.forEach((value) => filters.category.add(new Option(value, value)));
let allProjects = [], offset = 0, hasMore = false, loading = false;
const limit = 36;
let materialCatalogPromise;
const imageFor = (value) =>
    value && value.startsWith("data:") ? value : value ||
        "https://images.unsplash.com/photo-1544042591-a6c92af2b7d0?auto=format&fit=crop&w=900&q=80";
const esc = (text) =>
    String(text || "").replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]),
    );
function card(project, match = null) {
    const matchSummary = match
        ? `<div class="project-match-summary"><strong>${match.matched.length} of ${
            match.total
        } materials match</strong><p><b>You have:</b> ${
            match.matched.map(esc).join(", ")
        }</p><p><b>Still needed:</b> ${
            match.missing.length ? match.missing.map(esc).join(", ") : "You have everything listed."
        }</p></div>`
        : "";
    return `<article class="project-card" tabindex="0" role="link" data-project="${project.id}"><div class="project-cover" style="background-image:url('${
        imageFor(project.cover_image)
    }')">${
        project.demo ? '<span class="project-demo">Sample project</span>' : ""
    }</div><div class="project-card-body"><div class="project-card-meta"><span>${
        esc(project.category)
    }</span><span>${esc(project.difficulty)}</span><span>${project.minutes} min</span></div><h3>${
        esc(project.title)
    }</h3><p>${esc(project.description)}</p><div class="project-card-by">By ${
        esc(project.creator_name || "Community maker")
    }</div><div class="project-card-social">${project.likes || 0} likes · ${
        project.saves || 0
    } saves</div>${matchSummary}</div></article>`;
}
function bindCards(root) {
    root.querySelectorAll("[data-project]").forEach((card) => {
        const open = () =>
            location.href = `project.html?id=${encodeURIComponent(card.dataset.project)}`;
        card.addEventListener("click", open);
        card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                open();
            }
        });
    });
}
async function load(reset = true) {
    if (loading) return;
    loading = true;
    const grid = $("projects-grid"), featured = $("featured-grid");
    if (reset) {
        offset = 0;
        allProjects = [];
        grid.innerHTML = "";
        featured.innerHTML = '<p class="loading-message">Finding a few good ideas…</p>';
    }
    const [minMinutes, maxMinutes] = filters.time.value
        ? filters.time.value.split(":").map((value) => Number(value) || 0)
        : [0, 0];
    const query = new URLSearchParams({
        limit,
        offset,
        q: filters.q.value.trim(),
        category: filters.category.value,
        difficulty: filters.difficulty.value,
        minMinutes,
        maxMinutes,
        material: filters.material.value.trim(),
        sort: filters.sort.value,
    });
    try {
        const response = await fetch(`/api/projects?${query}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw Error(data.error || "Projects could not be loaded.");
        allProjects.push(...data.projects);
        offset += data.projects.length;
        hasMore = Boolean(data.hasMore);
        $("project-count").textContent = `${allProjects.length}${
            hasMore ? " and more" : ""
        } project${allProjects.length === 1 ? "" : "s"}`;
        grid.innerHTML = allProjects.map((project) => card(project)).join("");
        if (reset) {
            featured.innerHTML = allProjects.slice(0, 3).map((project) => card(project)).join("") ||
                '<p class="loading-message">No featured projects yet.</p>';
            bindCards(featured);
        }
        bindCards(grid);
        $("projects-empty").hidden = allProjects.length > 0;
        $("projects-more").hidden = !hasMore;
    } catch (error) {
        if (reset) {
            featured.innerHTML = `<p class="loading-message">${esc(error.message)}</p>`;
            grid.innerHTML = "";
        }
        $("projects-empty").hidden = false;
        $("projects-empty").querySelector("h2").textContent = "Projects could not load.";
        $("projects-empty").querySelector("p").textContent = error.message;
        $("projects-more").hidden = true;
    } finally {
        loading = false;
    }
}
let debounce;
Object.values(filters).forEach((control) =>
    control.addEventListener(control.type === "search" ? "input" : "change", () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => load(true), 180);
    })
);
$("search-projects").addEventListener("click", () => load(true));
$("projects-more").addEventListener("click", () => load(false));
$("clear-project-filters").addEventListener("click", () => {
    Object.values(filters).forEach((x) => x.value = "");
    load(true);
});

function normalizeMaterial(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function loadMaterialCatalog() {
    const projects = [];
    let offset = 0;
    let hasMore = true;

    while (hasMore) {
        const response = await fetch(`/api/projects?limit=60&offset=${offset}`, {
            cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) throw Error(data.error || "Project materials could not be loaded.");
        projects.push(...data.projects);
        offset += data.projects.length;
        hasMore = Boolean(data.hasMore);
        if (!data.projects.length && hasMore) {
            throw Error("The project list did not advance while loading.");
        }
    }

    if (projects.some((project) => (project.materials || []).length > 0)) {
        return projects;
    }

    const detailedProjects = [];
    for (let start = 0; start < projects.length; start += 12) {
        const batch = await Promise.all(
            projects.slice(start, start + 12).map(async (project) => {
                const response = await fetch(`/api/projects/${project.id}`, {
                    cache: "no-store",
                });
                const data = await response.json();
                if (!response.ok) {
                    throw Error(data.error || "Project materials could not be loaded.");
                }
                return data.project;
            }),
        );
        detailedProjects.push(...batch);
    }

    return detailedProjects;
}

$("material-match-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const terms = [
        ...new Set(
            $("materials-on-hand").value.split(/[,\n;]+/).map(normalizeMaterial).filter(Boolean),
        ),
    ];
    const status = $("material-match-status");
    const results = $("material-match-results");
    const grid = $("material-match-grid");
    const submit = $("material-match-form").querySelector('button[type="submit"]');
    const clear = $("clear-material-match");

    if (!terms.length) {
        status.textContent = "Add at least one material to find project ideas.";
        $("materials-on-hand").focus();
        return;
    }

    status.textContent = "Checking project materials…";
    submit.disabled = true;
    clear.disabled = true;
    results.hidden = false;
    grid.innerHTML = '<p class="loading-message">Finding projects that fit your stash…</p>';

    try {
        materialCatalogPromise ||= loadMaterialCatalog();
        const catalog = await materialCatalogPromise;
        const matches = catalog.map((project) => {
            const materials = (project.materials || []).map((material) =>
                String(material.name || "").trim()
            ).filter(Boolean);
            const matched = materials.filter((material) => {
                const normalizedName = normalizeMaterial(material);
                return terms.some((term) =>
                    normalizedName.includes(term) || term.includes(normalizedName)
                );
            });
            return {
                project,
                matched,
                missing: materials.filter((material) => !matched.includes(material)),
                total: materials.length,
            };
        }).filter((match) => match.matched.length > 0 && match.total > 0);

        matches.sort((a, b) =>
            b.matched.length / b.total - a.matched.length / a.total ||
            b.matched.length - a.matched.length ||
            a.project.title.localeCompare(b.project.title)
        );
        grid.innerHTML = matches.map((match) => card(match.project, match)).join("");
        bindCards(grid);
        status.textContent = matches.length
            ? `${matches.length} project${matches.length === 1 ? "" : "s"} match materials you have.`
            : "No projects match those materials yet. Try a broader material name, like yarn or fabric.";
    } catch (error) {
        materialCatalogPromise = null;
        results.hidden = true;
        grid.innerHTML = "";
        status.textContent = error.message || "Project materials could not be loaded.";
    } finally {
        submit.disabled = false;
        clear.disabled = false;
    }
});

$("clear-material-match").addEventListener("click", () => {
    $("materials-on-hand").value = "";
    $("material-match-status").textContent = "";
    $("material-match-results").hidden = true;
    $("material-match-grid").innerHTML = "";
});

const initialQuery = new URLSearchParams(location.search).get("q");
if (initialQuery) filters.q.value = initialQuery;
load();
