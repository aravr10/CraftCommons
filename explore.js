const craftCategories = [
    'Yarn & textiles',
    'Sewing & quilting',
    'Jewelry making',
    'Pottery & ceramics',
    'Painting & drawing',
    'Basket weaving',
    'Woodworking',
    'Other crafts'
];

const supplies = [
    {
        id: 1,
        title: 'A basket of merino wool',
        category: 'Yarn & textiles',
        material: 'Merino wool',
        description: 'Soft, springy skeins in moss, cream and rust. Left over from a blanket project.',
        quantity: '6 skeins · approx. 300 g',
        condition: 'Like new',
        price: 0,
        exchange: false,
        location: 'Leslieville',
        owner: 'Maya R.',
        date: 9,
        image: 'photo-1610701596007-11502861dcfa'
    },
    {
        id: 2,
        title: 'Quilting cotton offcuts',
        category: 'Sewing & quilting',
        material: 'Cotton fabric',
        description: 'A cheerful mix of florals and solids, all large enough for patchwork or small projects.',
        quantity: 'About 1.5 m total',
        condition: 'Good',
        price: 8,
        exchange: true,
        location: 'Parkdale',
        owner: 'Jo W.',
        date: 8,
        image: 'photo-1590736969955-71cc94901144'
    },
    {
        id: 3,
        title: 'Pottery tools & stoneware clay',
        category: 'Pottery & ceramics',
        material: 'Stoneware clay',
        description: 'A few beginner-friendly tools and a sealed block of reclaimable clay from my studio shelf.',
        quantity: '5 tools · 2 kg clay',
        condition: 'Good',
        price: 0,
        exchange: true,
        location: 'Riverside',
        owner: 'Sam K.',
        date: 7,
        image: 'photo-1565193566173-7a0ee3dbe261'
    },
    {
        id: 4,
        title: 'Beads for a bright afternoon',
        category: 'Jewelry making',
        material: 'Glass beads',
        description: 'Mixed glass beads, findings and a couple of clasps. Plenty for gifts or a first project.',
        quantity: '1 small organizer box',
        condition: 'Good',
        price: 5,
        exchange: false,
        location: 'The Annex',
        owner: 'Nico P.',
        date: 6,
        image: 'photo-1535632066927-ab7c9ab60908'
    },
    {
        id: 5,
        title: 'Watercolour pans & brushes',
        category: 'Painting & drawing',
        material: 'Watercolour paint',
        description: 'A travel palette with lots of colour left and three brushes looking for another sketchbook.',
        quantity: '12 half-pans · 3 brushes',
        condition: 'Well-loved',
        price: 0,
        exchange: false,
        location: 'East York',
        owner: 'Ari L.',
        date: 5,
        image: 'photo-1513364776144-60967b0f800f'
    },
    {
        id: 6,
        title: 'Natural reed for basketry',
        category: 'Basket weaving',
        material: 'Natural reed',
        description: 'Soaked once, stored dry. A good bundle for small baskets and practice weaving.',
        quantity: 'Approx. 500 g bundle',
        condition: 'Good',
        price: 12,
        exchange: true,
        location: 'Danforth',
        owner: 'Tess M.',
        date: 4,
        image: 'photo-1578749556568-bc2c40e68b61'
    },
    {
        id: 7,
        title: 'Carving wood offcuts',
        category: 'Woodworking',
        material: 'Basswood',
        description: 'Easy-to-carve pieces from a weekend project. Different shapes, all clean and dry.',
        quantity: '8 pieces · assorted sizes',
        condition: 'Good',
        price: 6,
        exchange: false,
        location: 'Junction',
        owner: 'Lee D.',
        date: 3,
        image: 'photo-1530124566582-a618bc2615dc'
    },
    {
        id: 8,
        title: 'Linen remnants for little makes',
        category: 'Sewing & quilting',
        material: 'Linen',
        description: 'Washed natural linen scraps from garment sewing. Lovely for mending and small bags.',
        quantity: '4 pieces · 30–50 cm',
        condition: 'Like new',
        price: 0,
        exchange: false,
        location: 'Cabbagetown',
        owner: 'Ren F.',
        date: 2,
        image: 'photo-1452860606245-08befc0ff44b'
    },
    {
        id: 9,
        title: 'Acrylic yarn, assorted',
        category: 'Yarn & textiles',
        material: 'Acrylic yarn',
        description: 'A mixed bag of practical yarn in bright colours. Great for learning or community projects.',
        quantity: '10 partial skeins',
        condition: 'Well-loved',
        price: 4,
        exchange: true,
        location: 'High Park',
        owner: 'Bea C.',
        date: 1,
        image: 'photo-1612181818120-8fdca8728e90'
    }
];

const imageUrl = s =>
    s.image.startsWith('data:')
        ? s.image
        : `https://images.unsplash.com/${s.image}?auto=format&fit=crop&w=900&q=80`;

try {
    supplies.unshift(
        ...JSON.parse(localStorage.getItem('craftCommonsListings') || '[]')
    );
} catch {
    /* Ignore unavailable demo storage. */
}

const $ = id => document.getElementById(id),
    category = $('category'),
    material = $('material'),
    form = $('filters'),
    dialog = $('listing-detail');

craftCategories.forEach(x => category.add(new Option(x, x)));

[...new Set(supplies.map(x => x.material))]
    .sort()
    .forEach(x => material.add(new Option(x, x)));

const fields = [
    'search',
    'category',
    'material',
    'condition',
    'price',
    'free',
    'exchange',
    'location',
    'sort'
];

function draw() {
    const q = $('search').value.trim().toLowerCase();

    let rows = supplies.filter(x =>
        (!q || [x.title, x.material, x.category, x.description].some(v => v.toLowerCase().includes(q))) &&
        (!$('category').value || x.category === $('category').value) &&
        (!$('material').value || x.material === $('material').value) &&
        (!$('condition').value || x.condition === $('condition').value) &&
        (!$('price').value || x.price <= Number($('price').value)) &&
        (!$('free').checked || x.price === 0) &&
        (!$('exchange').checked || x.exchange) &&
        (!$('location').value || x.location.toLowerCase().includes($('location').value.trim().toLowerCase()))
    );

    const sort = $('sort').value;

    if (sort === 'price') {
        rows.sort((a, b) => a.price - b.price || b.date - a.date);
    }

    if (sort === 'free') {
        rows.sort((a, b) => (a.price !== 0) - (b.price !== 0) || b.date - a.date);
    }

    if (sort === 'recent') {
        rows.sort((a, b) => b.date - a.date);
    }

    if (sort === 'nearby') {
        rows.sort((a, b) => a.location.localeCompare(b.location));
    }

    $('result-count').innerHTML = `
        <strong>${rows.length} ${rows.length === 1 ? 'supply' : 'supplies'}</strong> to explore
    `;

    const grid = $('listing-grid');

    grid.innerHTML = '';

    rows.forEach(x => {
        const card = document.createElement('article');

        card.className = 'supply-card';
        card.tabIndex = 0;

        card.setAttribute('role', 'button');

        card.setAttribute(
            'aria-label',
            `View ${x.title}, ${x.price === 0 ? 'free' : '$' + x.price}`
        );

        card.innerHTML = `
            <div class="supply-photo" style="background-image:url('${imageUrl(x)}')">
                <span class="supply-badge ${x.exchange ? 'exchange' : ''}">
                    ${x.price === 0 ? 'Free donation' : x.exchange ? 'Exchange welcome' : 'Affordable'}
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
                        ${x.price === 0 ? 'Free' : `$${x.price}${x.exchange ? ' · exchange' : ''}`}
                    </span>

                    <span class="supply-location">${x.location}</span>

                </div>

                <p class="supply-owner">Shared by ${x.owner}</p>

            </div>
        `;

        card.addEventListener('click', () => openDetail(x));

        card.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openDetail(x);
            }
        });

        grid.appendChild(card);
    });

    $('empty-state').hidden = rows.length > 0;
    grid.hidden = rows.length === 0;
}

function openDetail(x) {
    $('detail-content').innerHTML = `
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
                    ${x.price === 0 ? 'Free donation' : `$${x.price} · ${x.exchange ? 'exchange also welcome' : 'affordable price'}`}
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

            </div>

        </div>
    `;

    dialog.showModal();

    const requestForm = dialog.querySelector('.request-form');

    requestForm.addEventListener('submit', async event => {
        event.preventDefault();

        const me = await fetch('/api/me', {
            credentials: 'same-origin'
        })
            .then(r => r.json())
            .catch(() => ({}));

        if (!me.user) {
            location.href = 'signin.html?next=' + encodeURIComponent('explore.html');
            return;
        }

        const out = requestForm.querySelector('.request-message');

        try {
            const response = await fetch('/api/requests', {
                method: 'POST',
                credentials: 'same-origin',

                headers: {
                    'content-type': 'application/json'
                },

                body: JSON.stringify({
                    listingId: x.id,
                    message: new FormData(requestForm).get('message')
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw Error(data.error);
            }

            out.textContent = 'Request sent. The listing owner can now respond.';

            requestForm.querySelector('button').disabled = true;

        } catch (error) {
            out.textContent = error.message || 'Start the Craft Commons server to request supplies.';
        }
    });
}

form.addEventListener('input', draw);

form.addEventListener('change', draw);

form.addEventListener('submit', e => {
    e.preventDefault();
    draw();
});

form.addEventListener('reset', () => setTimeout(draw));

$('empty-clear').addEventListener('click', () => {
    form.reset();
    $('search').value = '';
    draw();
});

$('.dialog-close').addEventListener('click', () => dialog.close());

dialog.addEventListener('click', e => {
    if (e.target === dialog) {
        dialog.close();
    }
});

fetch('/api/listings', {
    credentials: 'same-origin'
})
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(data => {
        for (const item of data.listings || []) {
            if (!supplies.some(x => String(x.id) === String(item.id))) {
                supplies.unshift({
                    ...item,
                    exchange: item.mode === 'exchange',
                    image: 'photo-1452860606245-08befc0ff44b',
                    date: Date.now()
                });
            }
        }

        draw();
    })
    .catch(() => {});

draw();