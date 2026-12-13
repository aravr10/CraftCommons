const craftCategories = [
    "Yarn & textiles",
    "Sewing & quilting",
    "Jewelry making",
    "Pottery & ceramics",
    "Painting & drawing",
    "Basket weaving",
    "Woodworking",
    "Other crafts",
];

const supplies = [
    {
        id: "demo-1",
        title: "A basket of merino wool",
        category: "Yarn & textiles",
        material: "Merino wool",
        description:
            "Soft, springy skeins in moss, cream and rust. Left over from a blanket project.",
        quantity: "6 skeins · approx. 300 g",
        condition: "Like new",
        price: 0,
        exchange: false,
        location: "Leslieville",
        owner: "Maya R.",
        date: 9,
        image: "photo-1610701596007-11502861dcfa",
    },
    {
        id: "demo-2",
        title: "Quilting cotton offcuts",
        category: "Sewing & quilting",
        material: "Cotton fabric",
        description:
            "A cheerful mix of florals and solids, all large enough for patchwork or small projects.",
        quantity: "About 1.5 m total",
        condition: "Good",
        price: 8,
        exchange: true,
        location: "Parkdale",
        owner: "Jo W.",
        date: 8,
        image: "photo-1776969824708-9d72e5b0e063",
    },
    {
        id: "demo-3",
        title: "Pottery tools & stoneware clay",
        category: "Pottery & ceramics",
        material: "Stoneware clay",
        description:
            "A few beginner-friendly tools and a sealed block of reclaimable clay from my studio shelf.",
        quantity: "5 tools · 2 kg clay",
        condition: "Good",
        price: 0,
        exchange: true,
        location: "Riverside",
        owner: "Sam K.",
        date: 7,
        image: "photo-1565193566173-7a0ee3dbe261",
    },
    {
        id: "demo-4",
        title: "Beads for a bright afternoon",
        category: "Jewelry making",
        material: "Glass beads",
        description:
            "Mixed glass beads, findings and a couple of clasps. Plenty for gifts or a first project.",
        quantity: "1 small organizer box",
        condition: "Good",
        price: 5,
        exchange: false,
        location: "The Annex",
        owner: "Nico P.",
        date: 6,
        image: "photo-1535632066927-ab7c9ab60908",
    },
    {
        id: "demo-5",
        title: "Watercolour pans & brushes",
        category: "Painting & drawing",
        material: "Watercolour paint",
        description:
            "A travel palette with lots of colour left and three brushes looking for another sketchbook.",
        quantity: "12 half-pans · 3 brushes",
        condition: "Well-loved",
        price: 0,
        exchange: false,
        location: "East York",
        owner: "Ari L.",
        date: 5,
        image: "photo-1513364776144-60967b0f800f",
    },
    {
        id: "demo-6",
        title: "Natural reed for basketry",
        category: "Basket weaving",
        material: "Natural reed",
        description:
            "Soaked once, stored dry. A good bundle for small baskets and practice weaving.",
        quantity: "Approx. 500 g bundle",
        condition: "Good",
        price: 12,
        exchange: true,
        location: "Danforth",
        owner: "Tess M.",
        date: 4,
        image: "photo-1578749556568-bc2c40e68b61",
    },
    {
        id: "demo-7",
        title: "Carving wood offcuts",
        category: "Woodworking",
        material: "Basswood",
        description:
            "Easy-to-carve pieces from a weekend project. Different shapes, all clean and dry.",
        quantity: "8 pieces · assorted sizes",
        condition: "Good",
        price: 6,
        exchange: false,
        location: "Junction",
        owner: "Lee D.",
        date: 3,
        image: "photo-1530124566582-a618bc2615dc",
    },
    {
        id: "demo-8",
        title: "Linen remnants for little makes",
        category: "Sewing & quilting",
        material: "Linen",
        description:
            "Washed natural linen scraps from garment sewing. Lovely for mending and small bags.",
        quantity: "4 pieces · 30–50 cm",
        condition: "Like new",
        price: 0,
        exchange: false,
        location: "Cabbagetown",
        owner: "Ren F.",
        date: 2,
        image: "photo-1452860606245-08befc0ff44b",
    },
    {
        id: "demo-9",
        title: "Acrylic yarn, assorted",
        category: "Yarn & textiles",
        material: "Acrylic yarn",
        description:
            "A mixed bag of practical yarn in bright colours. Great for learning or community projects.",
        quantity: "10 partial skeins",
        condition: "Well-loved",
        price: 4,
        exchange: true,
        location: "High Park",
        owner: "Bea C.",
        date: 1,
        image: "photo-1544042591-a6c92af2b7d0",
    },
    {
        id: "demo-10",
        title: "Hand-dyed wool in ocean tones",
        category: "Yarn & textiles",
        material: "Wool yarn",
        description: "Three soft skeins in deep blue and sea green, left from a shawl project.",
        quantity: "3 skeins · approx. 240 g",
        condition: "New",
        price: 0,
        exchange: false,
        location: "Riverdale",
        owner: "Morgan T.",
        date: 15,
        image: "photo-1724382057918-425415c6ee0f",
        demo: true,
    },
    {
        id: "demo-11",
        title: "Bright cotton patchwork bundle",
        category: "Sewing & quilting",
        material: "Cotton fabric",
        description:
            "Pre-washed cotton pieces in red, cream and purple prints, ready for patchwork.",
        quantity: "About 2 m total",
        condition: "Leftover materials",
        price: 6,
        exchange: true,
        location: "Bloordale",
        owner: "Alex P.",
        date: 14,
        image: "photo-1776969824708-9d72e5b0e063",
        demo: true,
    },
    {
        id: "demo-12",
        title: "Embroidery floss colour collection",
        category: "Yarn & textiles",
        material: "Cotton embroidery floss",
        description:
            "A tidy mix of bright thread colours for mending, embroidery or friendship bracelets.",
        quantity: "18 skeins",
        condition: "Opened but unused",
        price: 3,
        exchange: false,
        location: "Davisville",
        owner: "Riley S.",
        date: 13,
        image: "photo-1544042591-a6c92af2b7d0",
        demo: true,
    },
    {
        id: "demo-13",
        title: "Assorted glass beads and findings",
        category: "Jewelry making",
        material: "Glass and metal",
        description: "Small beads in warm colours, with a few jump rings and clasps in the box.",
        quantity: "1 compartment box",
        condition: "Gently used",
        price: 0,
        exchange: true,
        location: "Little Italy",
        owner: "Jamie L.",
        date: 12,
        image: "photo-1535632066927-ab7c9ab60908",
        demo: true,
    },
    {
        id: "demo-14",
        title: "Acrylic paint starter set",
        category: "Painting & drawing",
        material: "Acrylic paint",
        description:
            "A set of basic colours with plenty left in each tube, plus a couple of useful brushes.",
        quantity: "8 tubes · 2 brushes",
        condition: "Gently used",
        price: 9,
        exchange: false,
        location: "The Beaches",
        owner: "Casey N.",
        date: 11,
        image: "photo-1513364776144-60967b0f800f",
        demo: true,
    },
    {
        id: "demo-15",
        title: "Basswood carving blanks",
        category: "Woodworking",
        material: "Basswood",
        description:
            "Smooth, easy-to-carve blocks from a beginner carving kit. A few different sizes.",
        quantity: "6 blocks",
        condition: "New",
        price: 5,
        exchange: false,
        location: "West End",
        owner: "Taylor D.",
        date: 10,
        image: "photo-1530124566582-a618bc2615dc",
        demo: true,
    },
];

// These starter cards are examples, not live listings with an owner account.
supplies.forEach((item) => {
    item.id = `demo-${item.id}`;
    item.demo = true;
});

const imageUrl = (s) => {
    const image = typeof s.image === "string" && s.image
        ? s.image
        : "photo-1452860606245-08befc0ff44b";
    return image.startsWith("data:")
        ? image
        : `https://images.unsplash.com/${image}?auto=format&fit=crop&w=900&q=80`;
};

const $ = (id) => document.getElementById(id),
    category = $("category"),
    material = $("material"),
    form = $("filters"),
    dialog = $("listing-detail"),
    myListings = $("my-listings"),
    myListingsHelp = $("my-listings-help"),
    savedOnly = $("saved-only");

let currentUser = null;

function readSavedSupplies() {
    try {
        const stored = JSON.parse(localStorage.getItem("craftCommons.savedSupplies") || "[]");
        if (!Array.isArray(stored)) throw new Error("Saved supplies must be a list.");
        return new Set(stored.map(String));
    } catch (error) {
        console.error("Could not read saved supplies.", error);
        return new Set();
    }
}

const savedSupplies = readSavedSupplies();

craftCategories.forEach((x) => category.add(new Option(x, x)));

[...new Set(supplies.map((x) => x.material))]
    .sort()
    .forEach((x) => material.add(new Option(x, x)));

const fields = [
    "search",
    "category",
    "material",
    "condition",
    "price",
    "free",
    "exchange",
    "my-listings",
    "location",
    "sort",
];

let currentPage = 1;
const pageSize = 9;
let filterUrlEntryOpen = false;
let filterUrlTimeout;

function applyUrlFilters() {
    const params = new URLSearchParams(location.search);
    const filterValues = {
        search: params.get("q"),
        category: params.get("category"),
        material: params.get("material"),
        condition: params.get("condition"),
        price: params.get("price"),
        location: params.get("location"),
        sort: params.get("sort"),
    };

    Object.entries(filterValues).forEach(([id, value]) => {
        const input = $(id);
        if (value !== null && [...input.options].some((option) => option.value === value)) {
            input.value = value;
        }
    });

    $("free").checked = params.get("free") === "1";
    $("exchange").checked = params.get("exchange") === "1";
}

function syncUrlFilters() {
    const params = new URLSearchParams();
    const values = {
        q: $("search").value.trim(),
        category: category.value,
        material: material.value,
        condition: $("condition").value,
        price: $("price").value,
        location: $("location").value.trim(),
        sort: $("sort").value === "recent" ? "" : $("sort").value,
    };

    Object.entries(values).forEach(([key, value]) => {
        if (value) params.set(key, value);
    });
    if ($("free").checked) params.set("free", "1");
    if ($("exchange").checked) params.set("exchange", "1");

    const query = params.toString();
    const nextUrl = `${location.pathname}${query ? `?${query}` : ""}${location.hash}`;
    const currentUrl = `${location.pathname}${location.search}${location.hash}`;
    if (nextUrl === currentUrl) return;

    if (filterUrlEntryOpen) history.replaceState(null, "", nextUrl);
    else {
        history.pushState(null, "", nextUrl);
        filterUrlEntryOpen = true;
    }

    clearTimeout(filterUrlTimeout);
    filterUrlTimeout = setTimeout(() => {
        filterUrlEntryOpen = false;
    }, 700);
}

function draw() {
    window.supplyImageObserver?.disconnect();
    const q = $("search").value.trim().toLowerCase();

    let rows = supplies.filter((x) =>
        (!q ||
            [
                x.title,
                x.material,
                x.category,
                x.description,
                x.quantity,
                x.location,
                x.owner,
            ].some((v) => String(v || "").toLowerCase().includes(q))) &&
        (!$("category").value || x.category === $("category").value) &&
        (!$("material").value || x.material === $("material").value) &&
        (!$("condition").value || x.condition === $("condition").value) &&
        (!$("price").value || x.price <= Number($("price").value)) &&
        (!$("free").checked || x.price === 0) &&
        (!$("exchange").checked || x.exchange) &&
        (!savedOnly.checked || savedSupplies.has(String(x.id))) &&
        (!myListings.checked || (!x.demo && String(x.owner_id) === String(currentUser?.id))) &&
        (!$("location").value ||
            String(x.location || "").toLowerCase().includes(
                $("location").value.trim().toLowerCase(),
            ))
    );

    const sort = $("sort").value;

    if (sort === "price") {
        rows.sort((a, b) => a.price - b.price || b.date - a.date);
    }

    if (sort === "free") {
        rows.sort((a, b) => (a.price !== 0) - (b.price !== 0) || b.date - a.date);
    }

    if (sort === "recent") {
        rows.sort((a, b) => b.date - a.date);
    }

    if (sort === "nearby") {
        rows.sort((a, b) => a.location.localeCompare(b.location));
    }

    $("result-count").innerHTML = `
        <strong>${rows.length} ${rows.length === 1 ? "supply" : "supplies"}</strong> to explore
    `;

    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    const firstIndex = (currentPage - 1) * pageSize;
    const visibleRows = rows.slice(firstIndex, firstIndex + pageSize);
    const pagination = $("pagination");
    pagination.hidden = rows.length <= pageSize && !serverHasMore;
    $("page-status").textContent = rows.length ? `Page ${currentPage} of ${pageCount}` : "";
    $("previous-page").disabled = currentPage <= 1;
    $("next-page").disabled = currentPage >= pageCount && !serverHasMore;

    const grid = $("listing-grid");
    grid.innerHTML = "";

    visibleRows.forEach((x) => {
        const card = document.createElement("article");

        card.className = "supply-card";
        const isSaved = savedSupplies.has(String(x.id));
        card.innerHTML = `
            <button class="supply-card-open" type="button"
                aria-label="View ${x.title}, ${x.price === 0 ? "free" : "$" + x.price}">
            <div class="supply-photo" data-image="${imageUrl(x)}">
                <span class="supply-badge ${x.exchange ? "exchange" : ""}">
                    ${
            x.price === 0 ? "Free donation" : x.exchange ? "Exchange welcome" : "Affordable"
        }
                </span>
            </div>

            <div class="supply-body">

                <p class="supply-category">${x.category}</p>

                <h2 class="supply-title">${x.title}</h2>

                <p class="supply-description">${x.description}</p>

                <p class="supply-specs">
                    ${x.material} · ${x.quantity}<br>
                    ${x.condition}
                </p>

                <div class="supply-bottom">

                    <span class="supply-price">
                        ${x.price === 0 ? "Free" : `$${x.price}${x.exchange ? " · exchange" : ""}`}
                    </span>

                    <span class="supply-location">${x.location}</span>

                </div>

                <p class="supply-owner">Shared by ${x.owner}</p>

            </div>
            </button>
            <button class="supply-save" type="button" aria-pressed="${isSaved}"
                title="${isSaved ? "Remove from" : "Save to"} saved supplies"
                aria-label="${isSaved ? "Remove" : "Save"} ${x.title} ${isSaved ? "from" : "to"} saved supplies">
                ${isSaved ? "★" : "☆"}
            </button>
        `;

        card.querySelector(".supply-card-open").addEventListener("click", () => openDetail(x));
        card.querySelector(".supply-save").addEventListener("click", (event) => {
            const button = event.currentTarget;
            const id = String(x.id);
            const wasSaved = savedSupplies.has(id);
            if (wasSaved) savedSupplies.delete(id);
            else savedSupplies.add(id);

            try {
                localStorage.setItem(
                    "craftCommons.savedSupplies",
                    JSON.stringify([...savedSupplies]),
                );
                const nowSaved = savedSupplies.has(id);
                button.setAttribute("aria-pressed", String(nowSaved));
                button.setAttribute(
                    "aria-label",
                    `${nowSaved ? "Remove" : "Save"} ${x.title} ${nowSaved ? "from" : "to"} saved supplies`,
                );
                button.title = `${nowSaved ? "Remove from" : "Save to"} saved supplies`;
                button.textContent = nowSaved ? "★" : "☆";
                if (savedOnly.checked) draw();
            } catch (error) {
                console.error("Could not save this supply.", error);
                if (wasSaved) savedSupplies.add(id);
                else savedSupplies.delete(id);
                savedOnly.checked = false;
                draw();
                $("result-count").textContent = "Could not save supplies in this browser.";
            }
        });

        grid.appendChild(card);
        if (window.supplyImageObserver) window.supplyImageObserver.observe(card);
        else card.querySelector(".supply-photo").style.backgroundImage = `url("${imageUrl(x)}")`;
    });

    $("empty-state").hidden = rows.length > 0;
    grid.hidden = rows.length === 0;
    if (rows.length === 0 && savedOnly.checked) {
        $("empty-state").querySelector("h2").textContent = "No saved supplies yet.";
        $("empty-state").querySelector("p").textContent =
            "Save a supply with the star on its card, and it will be waiting here.";
    } else {
        $("empty-state").querySelector("h2").textContent = "Nothing on this shelf just yet.";
        $("empty-state").querySelector("p").textContent =
            "Try a broader search or clear a filter to see more community supplies.";
    }
    syncUrlFilters();
}

function openDetail(x) {
    $("detail-content").innerHTML = `
        <div class="detail-layout">

            <div
                class="detail-image"
                role="img"
                aria-label="${x.title}"
                style="background-image:url('${imageUrl(x)}')"
            ></div>

            <div class="detail-copy">

                <p class="supply-category">
                    ${x.category} · ${x.material}
                </p>

                <h2>${x.title}</h2>

                <p>${x.description}</p>

                <p>
                    ${x.description} Reach out to coordinate a convenient handoff in the general pickup area.
                </p>

                <p class="detail-price">
                    ${
        x.price === 0
            ? "Free donation"
            : `$${x.price} · ${x.exchange ? "exchange also welcome" : "affordable price"}`
    }
                </p>

                <div class="detail-facts">

                    <span>
                        Quantity
                        <strong>${x.quantity}</strong>
                    </span>

                    <span>
                        Condition
                        <strong>${x.condition}</strong>
                    </span>

                    <span>
                        Pickup area
                        <strong>${x.location}</strong>
                    </span>

                    <span>
                        Shared by
                        <strong>${x.owner}</strong>
                    </span>

                </div>

                ${
        x.demo
            ? `
                    <p class="demo-request-note">This is a sample listing. Requests are available on community listings.</p>
                `
            : `
                <form class="request-form" data-listing="${x.id}">

                    <label class="field">
                        Add a message (optional)

                        <textarea
                            name="message"
                            rows="2"
                            maxlength="500"
                            placeholder="Say hello and share what you hope to make"
                        ></textarea>
                    </label>

                    <p class="request-message" aria-live="polite"></p>

                    <button class="button" type="submit">
                        Request supply <span>↗</span>
                    </button>

                </form>
                `
    }

            </div>

        </div>
    `;

    dialog.showModal();

    const requestForm = dialog.querySelector(".request-form");

    if (requestForm) {
        requestForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const submitButton = requestForm.querySelector('button[type="submit"]');
            const out = requestForm.querySelector(".request-message");
            submitButton.disabled = true;
            submitButton.textContent = "Sending request…";

            const me = await fetch("/api/me", {
                credentials: "same-origin",
            })
                .then((r) => r.json())
                .catch(() => ({}));

            if (!me.user) {
                location.href = "signin.html?next=" + encodeURIComponent("explore.html");
                return;
            }

            try {
                const response = await fetch("/api/requests", {
                    method: "POST",
                    credentials: "same-origin",

                    headers: {
                        "content-type": "application/json",
                    },

                    body: JSON.stringify({
                        listingId: x.id,
                        message: new FormData(requestForm).get("message"),
                    }),
                });

                const data = await response.json();

                if (!response.ok) {
                    throw Error(data.error);
                }

                out.textContent = "Request sent. The listing owner can now respond.";
                submitButton.textContent = "Request sent";
                requestForm.querySelector("textarea").disabled = true;
            } catch (error) {
                out.textContent = error.message ||
                    "Start the Craft Commons server to request supplies.";
                submitButton.disabled = false;
                submitButton.innerHTML = "Request supply <span>↗</span>";
            }
        });
    }
}

const resetToFirstPage = () => {
    currentPage = 1;
    draw();
};

form.addEventListener("input", resetToFirstPage);
form.addEventListener("change", resetToFirstPage);

form.addEventListener("submit", (e) => {
    e.preventDefault();
    draw();
});

form.addEventListener("reset", () => {
    const wasMyListings = myListings.checked;
    setTimeout(() => {
        draw();
        if (wasMyListings !== myListings.checked) refreshServerListings();
    });
});

myListings.addEventListener("change", refreshServerListings);
window.addEventListener("popstate", () => {
    clearTimeout(filterUrlTimeout);
    filterUrlEntryOpen = false;
    form.reset();
    applyUrlFilters();
    currentPage = 1;
    draw();
});

fetch("/api/me", { credentials: "same-origin" })
    .then((response) => {
        if (!response.ok) throw new Error("Could not check the current account.");
        return response.json();
    })
    .then((data) => {
        currentUser = data.user;
        if (currentUser) {
            myListings.disabled = false;
            myListingsHelp.hidden = true;
        }
    })
    .catch(() => {
        myListingsHelp.textContent = "Sign in to view listings from your account.";
    });

$("empty-clear").addEventListener("click", () => {
    form.reset();
    $("search").value = "";
    draw();
});

document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());

dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
        dialog.close();
    }
});

window.supplyImageObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) =>
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const photo = entry.target.querySelector(".supply-photo");
            photo.style.backgroundImage = `url("${photo.dataset.image}")`;
            window.supplyImageObserver.unobserve(entry.target);
        }), { rootMargin: "240px" })
    : null;

let serverOffset = 0;
let serverHasMore = false;
let loadingListings = false;
const loadMoreButton = $("load-more");

function refreshServerListings() {
    for (let i = supplies.length - 1; i >= 0; i--) {
        if (supplies[i].serverListing) supplies.splice(i, 1);
    }

    currentPage = 1;
    serverOffset = 0;
    serverHasMore = false;
    draw();
    loadListings();
}

async function loadListings() {
    if (loadingListings || !serverHasMore && serverOffset > 0) return;
    loadingListings = true;
    const mine = myListings.checked;
    if (loadMoreButton) {
        loadMoreButton.hidden = true;
        loadMoreButton.textContent = "Loading supplies…";
    }
    try {
        const query = new URLSearchParams({
            limit: "60",
            offset: String(serverOffset),
        });
        if (mine) query.set("mine", "1");
        const response = await fetch(`/api/listings?${query}`, { credentials: "same-origin" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load listings.");
        if (mine !== myListings.checked) return;
        for (const item of data.listings || []) {
            if (!supplies.some((x) => String(x.id) === String(item.id))) {
                supplies.push({
                    ...item,
                    serverListing: true,
                    exchange: item.mode === "exchange",
                    image: item.image || "photo-1452860606245-08befc0ff44b",
                    date: Date.parse(item.created) || Date.now(),
                });
            }
        }
        serverOffset += (data.listings || []).length;
        serverHasMore = Boolean(data.hasMore);
        if (mine || currentUser) myListingsHelp.hidden = true;
        draw();
    } catch (error) {
        if (mine) {
            myListingsHelp.textContent = error.message;
            myListingsHelp.hidden = false;
        }
        // Keep sample supplies visible when the server is unavailable.
    } finally {
        loadingListings = false;
        if (mine !== myListings.checked) {
            loadListings();
            return;
        }
        if (loadMoreButton) {
            loadMoreButton.hidden = !serverHasMore;
            loadMoreButton.textContent = "Load more supplies";
        }
    }
}
loadMoreButton?.addEventListener("click", loadListings);

$("previous-page").addEventListener("click", () => {
    if (currentPage <= 1) return;
    currentPage -= 1;
    draw();
    $("listing-grid").scrollIntoView({ behavior: "smooth", block: "start" });
});

$("next-page").addEventListener("click", async () => {
    const pageCount = Math.ceil(supplies.length / pageSize);
    if (currentPage >= pageCount && serverHasMore) await loadListings();
    if (currentPage < Math.ceil(supplies.length / pageSize)) currentPage += 1;
    draw();
    $("listing-grid").scrollIntoView({ behavior: "smooth", block: "start" });
});
applyUrlFilters();
draw();
loadListings();
