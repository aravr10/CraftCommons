const $ = (id) => document.getElementById(id);
const wantedForm = $("wanted-form");
const wantedFilters = {
    search: $("wanted-search"),
    category: $("wanted-category"),
    method: $("wanted-method"),
    view: $("wanted-view"),
    status: $("wanted-status-filter"),
};
const wantedDialog = $("wanted-detail");
const methods = {
    donation: "Donation",
    exchange: "Exchange",
    sale: "Purchase",
};
let currentUser = null;
let editingRequestId = null;
let boardOffset = 0;
let boardHasMore = false;
let boardRequestNumber = 0;
let activeRequestId = null;
let updatingRequest = false;
const pageSize = 30;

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

function methodNames(values = []) {
    return values.map((value) => methods[value] || value);
}

function displayDate(value) {
    if (!value) return "";
    const date = new Date(`${value.replace(" ", "T")}Z`);
    return Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function requestCard(request) {
    const budget = request.budget == null ? "" : ` · Up to $${Number(request.budget).toFixed(2)}`;
    const meta = [
        request.quantity,
        request.location || "Flexible pickup area",
        `Asked by ${request.requester}`,
        `${request.offer_count} ${Number(request.offer_count) === 1 ? "offer" : "offers"}`,
        displayDate(request.created),
    ].filter(Boolean);

    return `<article class="wanted-card">
        <button class="wanted-card-open" type="button" data-open-request="${request.id}"
            aria-label="View request: ${esc(request.title)}">
            <div class="wanted-card-top">
                <div><p class="wanted-card-category">${esc(request.category)}</p>
                    <h3>${esc(request.title)}</h3></div>
                <span class="wanted-state" data-status="${esc(request.status)}">${esc(request.status)}</span>
            </div>
            <p class="wanted-card-material">${esc(request.material)}${budget}</p>
            <p class="wanted-card-description">${esc(request.description)}</p>
            <div class="wanted-card-foot">
                <span class="wanted-card-meta">${meta.map(esc).join(" · ")}</span>
                <span class="wanted-card-methods">${
                    methodNames(request.methods).map((name) =>
                        `<span class="wanted-method-chip">${esc(name)}</span>`
                    ).join("")
                }</span>
                ${
        request.has_my_offer
            ? '<span class="wanted-my-offer">You’ve made an offer</span>'
            : ""
    }
            </div>
        </button>
    </article>`;
}

function showSignInHint() {
    $("wanted-auth-note").hidden = false;
}

async function loadBoard(reset = true) {
    const requestNumber = ++boardRequestNumber;
    if (reset) {
        boardOffset = 0;
        $("wanted-grid").innerHTML = "";
    }

    const query = new URLSearchParams({
        limit: String(pageSize),
        offset: String(reset ? 0 : boardOffset),
        q: wantedFilters.search.value.trim(),
        category: wantedFilters.category.value,
        method: wantedFilters.method.value,
        view: wantedFilters.view.value,
        status: wantedFilters.status.value,
    });
    const moreButton = $("wanted-more");
    moreButton.disabled = true;
    $("wanted-board-status").textContent = "Loading requests…";

    try {
        const data = await api(`/api/wanted?${query}`);
        if (requestNumber !== boardRequestNumber) return;
        const requests = data.requests || [];
        $("wanted-grid").insertAdjacentHTML(
            reset ? "afterbegin" : "beforeend",
            requests.map(requestCard).join(""),
        );
        boardOffset = Number(query.get("offset")) + requests.length;
        boardHasMore = Boolean(data.hasMore);
        moreButton.hidden = !boardHasMore;
        $("wanted-empty").hidden = boardOffset > 0;
        $("wanted-count").textContent = `${boardOffset}${boardHasMore ? "+" : ""} ${
            boardOffset === 1 ? "request" : "requests"
        }`;
        $("wanted-board-status").textContent = "";
    } catch (error) {
        if (requestNumber !== boardRequestNumber) return;
        $("wanted-board-status").textContent = error.message;
        if (error.status === 401) showSignInHint();
    } finally {
        if (requestNumber === boardRequestNumber) {
            moreButton.disabled = false;
        }
    }
}

function loginPrompt(text) {
    return `<p class="wanted-login-prompt">${esc(text)} <a href="signin.html?next=${
        encodeURIComponent(`wanted.html?request=${activeRequestId}`)
    }">Sign in</a> to continue.</p>`;
}

function offerForm(request) {
    const choices = request.methods.map((method) =>
        `<option value="${esc(method)}">${esc(methods[method] || method)}</option>`
    ).join("");
    return `<form id="wanted-offer-form" class="wanted-offer-form">
        <label>How can you help?
            <select name="method" required>${choices}</select>
        </label>
        <label class="offer-amount-field" hidden>Price
            <input name="amount" type="number" min="0.01" step="0.01"
                ${request.budget == null ? "" : `max="${Number(request.budget)}"`}
                placeholder="${request.budget == null ? "Your asking price" : `Up to $${Number(request.budget).toFixed(2)}`}">
        </label>
        <label class="offer-exchange-field" hidden>What would you like in exchange?
            <input name="exchangeFor" maxlength="200" placeholder="e.g. Cotton thread or a small tool">
        </label>
        <label>Message to the requester
            <textarea name="message" rows="3" maxlength="1000" required
                placeholder="Share what you can offer and arrange the next step."></textarea>
        </label>
        <p class="wanted-status" role="status" aria-live="polite"></p>
        <button type="submit">Send offer</button>
    </form>`;
}

function offerThread(offer, isOwner, requestStatus) {
    const canMessage = ["Pending", "Accepted"].includes(offer.status) &&
        requestStatus !== "Closed";
    const actions = isOwner && offer.status === "Pending"
        ? `<div class="wanted-offer-actions">
            <button type="button" class="primary" data-offer-action="accept" data-offer="${offer.id}">Accept offer</button>
            <button type="button" data-offer-action="decline" data-offer="${offer.id}">Decline</button>
        </div>`
        : !isOwner && offer.status === "Pending"
        ? `<div class="wanted-offer-actions">
            <button type="button" data-offer-action="withdraw" data-offer="${offer.id}">Withdraw offer</button>
        </div>`
        : "";
    const messages = (offer.messages || []).map((message) =>
        `<div class="wanted-message ${
            Number(message.sender_id) === Number(currentUser?.id) ? "mine" : ""
        }"><strong>${esc(message.sender)} · ${esc(displayDate(message.created))}</strong>${
            esc(message.message)
        }</div>`
    ).join("");
    const details = offer.method === "sale"
        ? `$${Number(offer.amount).toFixed(2)}`
        : offer.method === "exchange"
        ? `Looking to exchange for ${esc(offer.exchange_for)}`
        : "Offered as a donation";

    return `<article class="wanted-offer">
        <div class="wanted-offer-head"><strong>${esc(offer.giver)}</strong>
            <span class="wanted-state" data-status="${esc(offer.status)}">${esc(offer.status)}</span></div>
        <p class="wanted-offer-summary">${esc(methods[offer.method] || offer.method)} · ${details}</p>
        <div class="wanted-thread">${messages || '<p class="wanted-login-prompt">No messages yet.</p>'}</div>
        ${actions}
        ${
        canMessage
            ? `<form class="wanted-message-form" data-message-offer="${offer.id}">
                <label>Private conversation
                    <textarea name="message" rows="2" maxlength="1000" required
                        placeholder="Discuss condition, pickup, or other details"></textarea>
                </label>
                <p class="wanted-status" role="status" aria-live="polite"></p>
                <button type="submit">Send message</button>
            </form>`
            : ""
    }
    </article>`;
}

function renderRequest(data) {
    const request = data.request;
    const isOwner = data.isOwner;
    const isOpen = request.status === "Open";
    const methodsMarkup = methodNames(request.methods).map((name) =>
        `<span class="wanted-method-chip">${esc(name)}</span>`
    ).join("");
    const details = [
        request.quantity && `Amount: ${request.quantity}`,
        request.location && `Pickup area: ${request.location}`,
        request.budget != null && `Budget: up to $${Number(request.budget).toFixed(2)}`,
        `Posted by ${request.requester}`,
    ].filter(Boolean);
    const ownerActions = isOwner
        ? `<div class="wanted-detail-actions">
            ${
            isOpen
                ? `<button type="button" data-request-action="edit">Edit request</button>
                    <button type="button" class="primary" data-request-action="fulfilled">Mark found</button>
                    <button type="button" data-request-action="close">Close request</button>`
                : request.status === "Closed"
                ? `<button type="button" data-request-action="reopen">Reopen request</button>`
                : ""
        }
            <button type="button" data-request-action="delete">Delete</button>
        </div>`
        : "";
    const comments = data.comments.length
        ? data.comments.map((comment) =>
            `<article class="wanted-comment">
                <div class="wanted-comment-head"><strong>${esc(comment.author)}</strong>
                    <time>${esc(displayDate(comment.created))}</time></div>
                <p>${esc(comment.message)}</p>
            </article>`
        ).join("")
        : '<p class="wanted-login-prompt">No comments yet. Start the conversation.</p>';
    const offerSection = data.offers.length
        ? data.offers.map((offer) => offerThread(offer, isOwner, request.status)).join("")
        : isOwner
        ? '<p class="wanted-login-prompt">Offers from makers will appear here. Your public post can also receive comments.</p>'
        : "";
    const canOffer = currentUser && !isOwner && isOpen &&
        (!data.myOffer || data.offers.some((offer) => offer.status === "Withdrawn"));

    $("wanted-detail-content").innerHTML = `<div class="wanted-detail-content">
        <header class="wanted-detail-header">
            <p class="wanted-card-category">${esc(request.category)} · ${esc(request.material)}</p>
            <h2>${esc(request.title)}</h2>
            <p>${esc(request.description)}</p>
            <div class="wanted-card-methods">${methodsMarkup}</div>
            <p class="wanted-card-meta">${details.map(esc).join(" · ")}</p>
            <span class="wanted-state" data-status="${esc(request.status)}">${esc(request.status)}</span>
            ${ownerActions}
        </header>
        ${
        canOffer
            ? `<section class="wanted-detail-section"><h3>Offer to help</h3>${offerForm(request)}</section>`
            : !currentUser && isOpen
            ? `<section class="wanted-detail-section">${loginPrompt("Have this material?")}</section>`
            : ""
    }
        ${
        !isOwner && data.myOffer
            ? '<section class="wanted-detail-section"><h3>Your conversation</h3></section>'
            : ""
    }
        ${
        isOwner || data.myOffer
            ? `<section class="wanted-detail-section"><h3>${
                isOwner ? "Offers and conversations" : "Your offer"
            }</h3><div class="wanted-offers">${offerSection}</div></section>`
            : ""
    }
        <section class="wanted-detail-section">
            <h3>Community discussion (${request.comment_count})</h3>
            <div class="wanted-comments">${comments}</div>
            ${
        request.status !== "Closed"
            ? currentUser
                ? `<form id="wanted-comment-form" class="wanted-comment-form">
                    <label>Add a comment
                        <textarea name="message" rows="2" maxlength="1000" required
                            placeholder="Ask a question or share a useful lead"></textarea>
                    </label>
                    <p class="wanted-status" role="status" aria-live="polite"></p>
                    <button type="submit">Post comment</button>
                </form>`
                : loginPrompt("Want to join the discussion?")
            : '<p class="wanted-login-prompt">This discussion is closed.</p>'
    }
        </section>
    </div>`;
    bindRequestDetails(request);
}

async function openRequest(id, updateUrl = true) {
    activeRequestId = Number(id);
    $("wanted-detail-content").innerHTML =
        '<p class="wanted-status">Opening request…</p>';
    if (!wantedDialog.open) wantedDialog.showModal();
    if (updateUrl) {
        const url = new URL(location.href);
        url.searchParams.set("request", String(id));
        history.pushState({ wantedRequest: id }, "", url);
    }

    try {
        const data = await api(`/api/wanted/${encodeURIComponent(id)}`);
        if (Number(activeRequestId) !== Number(id)) return;
        renderRequest(data);
    } catch (error) {
        $("wanted-detail-content").innerHTML =
            `<div class="wanted-detail-content"><h2>Request unavailable</h2><p>${
                esc(error.message)
            }</p></div>`;
    }
}

function closeRequest() {
    if (wantedDialog.open) wantedDialog.close();
}

function bindRequestDetails(request) {
    const offerFormElement = $("wanted-offer-form");
    if (offerFormElement) {
        const methodSelect = offerFormElement.elements.method;
        const updateOfferFields = () => {
            const method = methodSelect.value;
            const amount = offerFormElement.querySelector(".offer-amount-field");
            const exchangeFor = offerFormElement.querySelector(".offer-exchange-field");
            amount.hidden = method !== "sale";
            exchangeFor.hidden = method !== "exchange";
            amount.querySelector("input").required = method === "sale";
            exchangeFor.querySelector("input").required = method === "exchange";
        };
        methodSelect.addEventListener("change", updateOfferFields);
        updateOfferFields();
        offerFormElement.addEventListener("submit", async (event) => {
            event.preventDefault();
            const formData = new FormData(offerFormElement);
            const status = offerFormElement.querySelector(".wanted-status");
            const button = offerFormElement.querySelector('button[type="submit"]');
            button.disabled = true;
            status.textContent = "Sending your offer…";
            try {
                await api(`/api/wanted/${request.id}/offers`, {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify(Object.fromEntries(formData)),
                });
                await Promise.all([openRequest(request.id, false), loadBoard()]);
            } catch (error) {
                status.textContent = error.message;
                button.disabled = false;
                if (error.status === 401) showSignInHint();
            }
        });
    }

    const commentForm = $("wanted-comment-form");
    commentForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(commentForm);
        const status = commentForm.querySelector(".wanted-status");
        const button = commentForm.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            await api(`/api/wanted/${request.id}/comments`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ message: formData.get("message") }),
            });
            await Promise.all([openRequest(request.id, false), loadBoard()]);
        } catch (error) {
            status.textContent = error.message;
            button.disabled = false;
        }
    });

    document.querySelectorAll("[data-message-offer]").forEach((form) => {
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const offerId = form.dataset.messageOffer;
            const formData = new FormData(form);
            const status = form.querySelector(".wanted-status");
            const button = form.querySelector('button[type="submit"]');
            button.disabled = true;
            try {
                await api(`/api/wanted/offers/${offerId}/messages`, {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ message: formData.get("message") }),
                });
                await openRequest(request.id, false);
            } catch (error) {
                status.textContent = error.message;
                button.disabled = false;
            }
        });
    });

    document.querySelectorAll("[data-offer-action]").forEach((button) => {
        button.addEventListener("click", async () => {
            button.disabled = true;
            try {
                await api(
                    `/api/wanted/offers/${button.dataset.offer}/${button.dataset.offerAction}`,
                    { method: "POST" },
                );
                await Promise.all([openRequest(request.id, false), loadBoard()]);
            } catch (error) {
                button.disabled = false;
                $("wanted-board-status").textContent = error.message;
            }
        });
    });

    document.querySelectorAll("[data-request-action]").forEach((button) => {
        button.addEventListener("click", async () => {
            const action = button.dataset.requestAction;
            if (action === "edit") {
                beginEdit(request);
                closeRequest();
                return;
            }
            if (
                action === "delete" &&
                !confirm("Delete this request and its comments and offers? This cannot be undone.")
            ) {
                return;
            }
            const body = action === "fulfilled"
                ? { status: "Fulfilled" }
                : action === "close"
                ? { status: "Closed" }
                : action === "reopen"
                ? { status: "Open" }
                : null;
            button.disabled = true;
            try {
                if (action === "delete") {
                    await api(`/api/wanted/${request.id}`, { method: "DELETE" });
                    closeRequest();
                } else {
                    await api(`/api/wanted/${request.id}/status`, {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify(body),
                    });
                    await openRequest(request.id, false);
                }
                await loadBoard();
            } catch (error) {
                button.disabled = false;
                $("wanted-board-status").textContent = error.message;
            }
        });
    });
}

function beginEdit(request) {
    editingRequestId = request.id;
    wantedForm.elements.title.value = request.title;
    wantedForm.elements.category.value = request.category;
    wantedForm.elements.material.value = request.material;
    wantedForm.elements.description.value = request.description;
    wantedForm.elements.quantity.value = request.quantity;
    wantedForm.elements.location.value = request.location;
    wantedForm.elements.budget.value = request.budget ?? "";
    wantedForm.querySelectorAll('input[name="methods"]').forEach((checkbox) => {
        checkbox.checked = request.methods.includes(checkbox.value);
    });
    wantedForm.querySelector('button[type="submit"]').textContent = "Save changes";
    $("cancel-edit").hidden = false;
    wantedForm.scrollIntoView({ behavior: "smooth", block: "start" });
    wantedForm.elements.title.focus({ preventScroll: true });
}

function clearEdit() {
    editingRequestId = null;
    wantedForm.reset();
    wantedForm.querySelector('button[type="submit"]').textContent = "Post request";
    $("cancel-edit").hidden = true;
}

wantedForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(wantedForm);
    const acceptedMethods = formData.getAll("methods");
    const status = $("wanted-form-status");
    const button = wantedForm.querySelector('button[type="submit"]');
    status.textContent = "";

    if (!wantedForm.reportValidity()) return;
    if (!acceptedMethods.length) {
        status.textContent = "Choose at least one offer type.";
        return;
    }
    if (formData.get("budget") && !acceptedMethods.includes("sale")) {
        status.textContent = "Select Purchase if you want to set a maximum price.";
        return;
    }

    const request = Object.fromEntries(formData);
    request.methods = acceptedMethods;
    button.disabled = true;
    status.textContent = editingRequestId ? "Saving changes…" : "Posting your request…";
    try {
        const result = await api(
            editingRequestId ? `/api/wanted/${editingRequestId}` : "/api/wanted",
            {
                method: editingRequestId ? "PATCH" : "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(request),
            },
        );
        const createdId = result.id || editingRequestId;
        clearEdit();
        status.textContent = "Your request is on the board.";
        await loadBoard();
        if (createdId) await openRequest(createdId);
    } catch (error) {
        status.textContent = error.message;
        if (error.status === 401) showSignInHint();
    } finally {
        button.disabled = false;
    }
});

$("cancel-edit").addEventListener("click", clearEdit);
$("wanted-more").addEventListener("click", () => loadBoard(false));

let filterDebounce;
Object.values(wantedFilters).forEach((control) => {
    control.addEventListener(control === wantedFilters.search ? "input" : "change", () => {
        clearTimeout(filterDebounce);
        filterDebounce = setTimeout(() => loadBoard(), 180);
    });
});
$("wanted-filters").addEventListener("reset", () => {
    setTimeout(() => loadBoard(), 0);
});

document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-request]");
    if (button) openRequest(button.dataset.openRequest);
});

document.querySelector(".wanted-dialog-close").addEventListener("click", closeRequest);
wantedDialog.addEventListener("click", (event) => {
    if (event.target === wantedDialog) closeRequest();
});
wantedDialog.addEventListener("close", () => {
    activeRequestId = null;
    const url = new URL(location.href);
    if (url.searchParams.has("request")) {
        url.searchParams.delete("request");
        history.replaceState(null, "", url);
    }
});

window.addEventListener("popstate", () => {
    const requestId = new URLSearchParams(location.search).get("request");
    if (requestId) openRequest(requestId, false);
    else closeRequest();
});

(async () => {
    try {
        const data = await api("/api/me");
        currentUser = data.user;
        $("wanted-auth-note").hidden = Boolean(currentUser);
        await loadBoard();
        const requestId = new URLSearchParams(location.search).get("request");
        if (requestId) await openRequest(requestId, false);
    } catch (error) {
        $("wanted-board-status").textContent = error.message;
    }
})();
