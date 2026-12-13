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
const imageFor = (value) =>
    value && value.startsWith("data:") ? value : value ||
        "https://images.unsplash.com/photo-1544042591-a6c92af2b7d0?auto=format&fit=crop&w=900&q=80";
const esc = (text) =>
    String(text || "").replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]),
    );
function card(project) {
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
    } saves</div></div></article>`;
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
        grid.innerHTML = allProjects.map(card).join("");
        if (reset) {
            featured.innerHTML = allProjects.slice(0, 3).map(card).join("") ||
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
const initialQuery = new URLSearchParams(location.search).get("q");
if (initialQuery) filters.q.value = initialQuery;
load();
