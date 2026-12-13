const supplyTab = document.querySelector("#supply-tab");
const wantedTab = document.querySelector("#wanted-tab");
const supplyPanel = document.querySelector("#supply-panel");
const wantedPanel = document.querySelector("#wanted-panel");
const supplyState = { items: [], offset: 0, hasMore: true, loaded: false, loading: false, error: "" };
const wantedState = { items: [], offset: 0, hasMore: true, loaded: false, loading: false, error: "" };
const pageSize = 60;

function esc(value = "") {
    return String(value).replace(
        /[&<>"']/g,
        (character) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        })[character],
    );
}

async function api(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = Error(data.error || "The request could not be completed.");
        error.status = response.status;
        throw error;
    }
    return data;
}

function showAuthError(error) {
    if (error.status === 401) {
        location.replace(`signin.html?next=${encodeURIComponent("my-listings.html")}`);
        return true;
    }
    return false;
}

function displayDate(value) {
    if (!value) return "";
    const date = new Date(`${value.replace(" ", "T")}Z`);
    return Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function updateTabLabels() {
    const supplyCount = supplyState.loaded
        ? ` (${supplyState.items.length}${supplyState.hasMore ? "+" : ""})`
        : "";
    const wantedCount = wantedState.loaded
        ? ` (${wantedState.items.length}${wantedState.hasMore ? "+" : ""})`
        : "";
    supplyTab.textContent = `Supplies you shared${supplyCount}`;
    wantedTab.textContent = `Materials you need${wantedCount}`;
}

function renderSupplies() {
    const list = document.querySelector("#supply-list");
    const empty = document.querySelector("#supply-empty");
    const status = document.querySelector("#supply-status");
    const more = document.querySelector("#supply-more");

    list.innerHTML = supplyState.items.map((listing) => {
        const method = {
            donation: "Donation",
            free: "Donation",
            exchange: "Exchange",
            sale: "Sale",
        }[listing.mode] || "Supply";
        const statusName = String(listing.availability || "available");
        const displayStatus = statusName.charAt(0).toUpperCase() +
            statusName.slice(1).toLowerCase();
        const price = listing.mode === "sale"
            ? `$${Number(listing.price || 0).toFixed(2)} CAD`
            : method;
        const meta = [
            listing.quantity,
            listing.condition,
            listing.location,
            price,
            displayDate(listing.created),
        ].filter(Boolean);

        return `<article class="my-listing-card">
            <div class="my-listing-copy">
                <p class="my-listing-kind">${esc(listing.category)} · ${esc(listing.material)}</p>
                <h2>${esc(listing.title)}</h2>
                <p class="my-listing-description">${esc(listing.description)}</p>
                <div class="my-listing-meta">${meta.map((value) => `<span>${esc(value)}</span>`).join("")}</div>
            </div>
            <div class="my-listing-actions">
                <span class="my-listing-status" data-status="${esc(displayStatus)}">${esc(displayStatus)}</span>
                <button type="button" data-delete-supply="${Number(listing.id)}"
                    aria-label="Delete supply listing: ${esc(listing.title)}">Delete</button>
            </div>
        </article>`;
    }).join("");

    empty.hidden = supplyState.items.length > 0 || Boolean(supplyState.error) ||
        supplyState.loading;
    more.hidden = !supplyState.hasMore && !supplyState.error;
    more.disabled = supplyState.loading;
    more.textContent = supplyState.loading
        ? "Loading supplies…"
        : supplyState.error
        ? "Try again"
        : "Load more supplies";
    status.textContent = supplyState.error ||
        (supplyState.loading ? "Loading your supply listings…" : "");
    updateTabLabels();

    list.querySelectorAll("[data-delete-supply]").forEach((button) => {
        button.addEventListener("click", () => deleteSupply(button));
    });
}

function renderWanted() {
    const list = document.querySelector("#wanted-list");
    const empty = document.querySelector("#wanted-empty");
    const status = document.querySelector("#wanted-status");
    const more = document.querySelector("#wanted-more");
    const methodNames = { donation: "Donation", exchange: "Exchange", sale: "Purchase" };

    list.innerHTML = wantedState.items.map((request) => {
        const methods = (request.methods || []).map((method) =>
            methodNames[method] || method
        ).join(", ");
        const meta = [
            request.quantity,
            request.location,
            methods,
            request.budget == null ? "" : `Budget up to $${Number(request.budget).toFixed(2)}`,
            `${Number(request.offer_count) || 0} offers`,
            `${Number(request.comment_count) || 0} comments`,
            displayDate(request.created),
        ].filter(Boolean);

        return `<article class="my-listing-card">
            <div class="my-listing-copy">
                <p class="my-listing-kind">${esc(request.category)} · ${esc(request.material)}</p>
                <h2>${esc(request.title)}</h2>
                <p class="my-listing-description">${esc(request.description)}</p>
                <div class="my-listing-meta">${meta.map((value) => `<span>${esc(value)}</span>`).join("")}</div>
            </div>
            <div class="my-listing-actions">
                <span class="my-listing-status" data-status="${esc(request.status)}">${esc(request.status)}</span>
                <a href="wanted.html?request=${Number(request.id)}">View</a>
                <button type="button" data-delete-wanted="${Number(request.id)}"
                    aria-label="Delete wanted request: ${esc(request.title)}">Delete</button>
            </div>
        </article>`;
    }).join("");

    empty.hidden = wantedState.items.length > 0 || Boolean(wantedState.error) ||
        wantedState.loading;
    more.hidden = !wantedState.hasMore && !wantedState.error;
    more.disabled = wantedState.loading;
    more.textContent = wantedState.loading
        ? "Loading requests…"
        : wantedState.error
        ? "Try again"
        : "Load more requests";
    status.textContent = wantedState.error ||
        (wantedState.loading ? "Loading your wanted requests…" : "");
    updateTabLabels();

    list.querySelectorAll("[data-delete-wanted]").forEach((button) => {
        button.addEventListener("click", () => deleteWanted(button));
    });
}

async function loadSupplies(reset = false) {
    if (supplyState.loading || (!reset && !supplyState.hasMore)) return;
    if (reset) {
        supplyState.items = [];
        supplyState.offset = 0;
        supplyState.hasMore = true;
    }
    supplyState.error = "";
    supplyState.loading = true;
    renderSupplies();

    try {
        const query = new URLSearchParams({
            mine: "1",
            limit: String(pageSize),
            offset: String(supplyState.offset),
        });
        const data = await api(`/api/listings?${query}`);
        supplyState.items.push(...data.listings);
        supplyState.offset += data.listings.length;
        supplyState.hasMore = Boolean(data.hasMore);
        supplyState.loaded = true;
    } catch (error) {
        if (showAuthError(error)) return;
        supplyState.error = error.message;
    } finally {
        supplyState.loading = false;
        renderSupplies();
    }
}

async function loadWanted(reset = false) {
    if (wantedState.loading || (!reset && !wantedState.hasMore)) return;
    if (reset) {
        wantedState.items = [];
        wantedState.offset = 0;
        wantedState.hasMore = true;
    }
    wantedState.error = "";
    wantedState.loading = true;
    renderWanted();

    try {
        const query = new URLSearchParams({
            view: "mine",
            status: "all",
            limit: String(pageSize),
            offset: String(wantedState.offset),
        });
        const data = await api(`/api/wanted?${query}`);
        wantedState.items.push(...data.requests);
        wantedState.offset += data.requests.length;
        wantedState.hasMore = Boolean(data.hasMore);
        wantedState.loaded = true;
    } catch (error) {
        if (showAuthError(error)) return;
        wantedState.error = error.message;
    } finally {
        wantedState.loading = false;
        renderWanted();
    }
}

async function deleteSupply(button) {
    const listingId = Number(button.dataset.deleteSupply);
    const listing = supplyState.items.find((item) => Number(item.id) === listingId);
    if (!listing || !confirm(
        `Delete "${listing.title}"? Any requests for this supply will also be deleted.`,
    )) {
        return;
    }

    button.disabled = true;
    document.querySelector("#supply-status").textContent = "Deleting supply listing…";
    try {
        await api(`/api/listings/${listingId}`, { method: "DELETE" });
        await loadSupplies(true);
    } catch (error) {
        if (showAuthError(error)) return;
        document.querySelector("#supply-status").textContent = error.message;
        button.disabled = false;
    }
}

async function deleteWanted(button) {
    const requestId = Number(button.dataset.deleteWanted);
    const request = wantedState.items.find((item) => Number(item.id) === requestId);
    if (!request || !confirm(
        `Delete "${request.title}"? Its comments and offers will also be deleted.`,
    )) {
        return;
    }

    button.disabled = true;
    document.querySelector("#wanted-status").textContent = "Deleting wanted request…";
    try {
        await api(`/api/wanted/${requestId}`, { method: "DELETE" });
        await loadWanted(true);
    } catch (error) {
        if (showAuthError(error)) return;
        document.querySelector("#wanted-status").textContent = error.message;
        button.disabled = false;
    }
}

function selectTab(tab) {
    const showSupplies = tab === "supplies";
    supplyTab.classList.toggle("active", showSupplies);
    supplyTab.setAttribute("aria-selected", String(showSupplies));
    wantedTab.classList.toggle("active", !showSupplies);
    wantedTab.setAttribute("aria-selected", String(!showSupplies));
    supplyPanel.hidden = !showSupplies;
    wantedPanel.hidden = showSupplies;
    if (showSupplies && !supplyState.loaded) loadSupplies();
    if (!showSupplies && !wantedState.loaded) loadWanted();
}

supplyTab.addEventListener("click", () => selectTab("supplies"));
wantedTab.addEventListener("click", () => selectTab("wanted"));
document.querySelector("#supply-more").addEventListener("click", () => loadSupplies());
document.querySelector("#wanted-more").addEventListener("click", () => loadWanted());

for (const tab of [supplyTab, wantedTab]) {
    tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const nextTab = tab === supplyTab ? wantedTab : supplyTab;
        selectTab(nextTab === supplyTab ? "supplies" : "wanted");
        nextTab.focus();
    });
}

loadSupplies();
