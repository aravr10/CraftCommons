const form = document.querySelector('#listing-form');
const category = form.elements.category;
const imageInput = document.querySelector('#images');
const previews = document.querySelector('#preview-grid');

const imageFiles = [];

async function resizeListingImage(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1100 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.76);
}


(async () => {
    try {
        const r = await fetch('/api/me', {
            credentials: 'same-origin'
        });

        const d = await r.json();

        if (!d.user) {
            location.href = 'signin.html?next=' + encodeURIComponent('listing.html');
        }

    } catch {
        document.querySelector('#form-message').textContent =
            'Start the Craft Commons server to sign in and publish.';
    }
})();


const detailDefinitions = {

    'Yarn & textiles': [
        ['Fibre', 'text', 'e.g. Wool, cotton, acrylic'],
        ['Weight', 'text', 'e.g. DK, worsted'],
        ['Colour', 'text', 'Colour or palette'],
        ['Yardage', 'text', 'Approximate yardage'],
        ['Dye lot', 'text', 'If known']
    ],

    'Sewing & quilting': [
        ['Dimensions', 'text', 'e.g. 1 m × 80 cm'],
        ['Fabric', 'text', 'e.g. Linen, cotton'],
        ['Colour', 'text', 'Colour'],
        ['Pattern', 'text', 'e.g. Floral, solid']
    ],

    'Jewelry making': [
        ['Material', 'text', 'e.g. Glass, wood, metal'],
        ['Bead size', 'text', 'e.g. 6 mm'],
        ['Colour', 'text', 'Colour or palette'],
        ['Quantity', 'text', 'Approximate count']
    ],

    'Pottery & ceramics': [
        ['Clay type', 'text', 'e.g. Stoneware, air dry'],
        ['Weight', 'text', 'e.g. 2 kg'],
        ['Firing range', 'text', 'If known']
    ],

    'Painting & drawing': [
        ['Paint type', 'text', 'e.g. Watercolour, acrylic'],
        ['Colour', 'text', 'Colours included'],
        ['Quantity', 'text', 'e.g. 12 half pans']
    ],

    'Basket weaving': [
        ['Material', 'text', 'e.g. Reed, willow'],
        ['Length or weight', 'text', 'Approximate amount'],
        ['Colour', 'text', 'Natural or dyed']
    ],

    'Woodworking': [
        ['Wood type', 'text', 'e.g. Basswood, oak'],
        ['Dimensions', 'text', 'Approximate sizes'],
        ['Finish', 'text', 'Raw, sealed, painted']
    ],

    'Other crafts': [
        ['Useful details', 'text', 'Size, colour, or other specs']
    ]

};


function updateDetails() {
    const box = document.querySelector('#detail-fields');

    box.replaceChildren();

    const fields = detailDefinitions[category.value];

    if (!fields) {
        box.innerHTML = '<p class="detail-prompt">Choose a craft category to see helpful detail fields.</p>';
        return;
    }

    fields.forEach(([label, type, placeholder], index) => {
        const wrapper = document.createElement('label');

        wrapper.className = 'field';

        wrapper.innerHTML = `
            ${label}
            <input
                name="spec${index}"
                type="${type}"
                placeholder="${placeholder}"
                maxlength="100"
            >
        `;

        box.append(wrapper);
    });
}


category.addEventListener('change', updateDetails);


imageInput.addEventListener('change', () => {
    const incoming = [...imageInput.files];

    if (imageFiles.length + incoming.length > 5) {
        document.querySelector('#image-error').textContent =
            'Choose up to 5 images.';

        imageInput.value = '';
        return;
    }

    document.querySelector('#image-error').textContent = '';

    incoming.forEach(file => {
        if (!file.type.startsWith('image/')) return;

        imageFiles.push(file);
    });

    imageInput.value = '';

    renderPreviews();
});


function renderPreviews() {
    previews.replaceChildren();

    imageFiles.forEach((file, index) => {
        const item = document.createElement('div');

        item.className = 'preview-item';

        item.style.backgroundImage = `url("${URL.createObjectURL(file)}")`;

        const remove = document.createElement('button');

        remove.type = 'button';
        remove.textContent = '×';

        remove.setAttribute(
            'aria-label',
            `Remove image ${index + 1}`
        );

        remove.addEventListener('click', () => {
            URL.revokeObjectURL(
                item.style.backgroundImage.slice(5, -2)
            );

            imageFiles.splice(index, 1);

            renderPreviews();
        });

        item.append(remove);

        previews.append(item);
    });
}


function availabilityChange() {
    const selected = form.elements.availability.value;

    document.querySelector('#exchange-field').hidden =
        selected !== 'exchange';

    document.querySelector('#price-field').hidden =
        selected !== 'sale';
}


form.elements.availability.forEach(input =>
    input.addEventListener('change', availabilityChange)
);


function validate() {
    let valid = true;

    form.querySelectorAll('.field').forEach(field => {
        const input = field.querySelector(
            'input[required],textarea[required],select[required]'
        );

        if (!input) return;

        const error = field.querySelector('.error');

        const missing = !input.value.trim();

        input.classList.toggle('invalid', missing);

        input.setAttribute('aria-invalid', String(missing));

        if (error) {
            error.textContent = missing
                ? 'Please fill in this field.'
                : '';
        }

        if (missing) {
            valid = false;
        }
    });


    const condition = form.elements.condition.value;

    document.querySelector('#condition-error').textContent =
        condition ? '' : 'Choose a condition for your materials.';

    if (!condition) {
        valid = false;
    }


    const availability = form.elements.availability.value;

    document.querySelector('#form-message').textContent =
        availability ? '' : 'Choose how you would like to pass these supplies on.';

    if (!availability) {
        valid = false;
    }


    const price = form.elements.price;

    if (availability === 'sale' && (!price.value || Number(price.value) <= 0)) {
        price.classList.add('invalid');

        document.querySelector('#price-field .error').textContent =
            'Enter a price greater than $0.';

        valid = false;

    } else {
        price.classList.remove('invalid');

        document.querySelector('#price-field .error').textContent = '';
    }


    return valid;
}


form.addEventListener('submit', async event => {
    event.preventDefault();

    document.querySelector('#form-message').textContent = '';

    if (!validate()) {
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }


    const data = new FormData(form);

    let image = 'photo-1452860606245-08befc0ff44b';


    if (imageFiles.length) {
        try {
            image = await resizeListingImage(imageFiles[0]);

        } catch {
            image = 'photo-1452860606245-08befc0ff44b';
        }
    }


    const specs = [
        ...document.querySelectorAll('#detail-fields input')
    ]
        .filter(input => input.value.trim())
        .map(input =>
            `${input.previousSibling.textContent.trim()}: ${input.value.trim()}`
        )
        .join(' · ');


    const availability = data.get('availability');


    const listing = {
        id: Date.now(),

        title: data.get('title').trim(),
        category: data.get('category'),
        material: data.get('material').trim(),

        description: [
            data.get('description').trim(),
            specs
        ].filter(Boolean).join(' '),

        quantity: data.get('quantity').trim() || 'Quantity not specified',

        condition: data.get('condition'),

        price: availability === 'sale'
            ? Number(data.get('price'))
            : 0,

        exchange: availability === 'exchange',

        exchangeFor: data.get('exchangeFor') || '',

        location: data.get('location').trim(),
        owner: data.get('owner').trim(),

        date: Date.now(),

        image,
        availability
    };


    try {
        const response = await fetch('/api/listings', {
            method: 'POST',
            credentials: 'same-origin',

            headers: {
                'content-type': 'application/json'
            },

            body: JSON.stringify(listing)
        });

        const result = await response.json();

        if (!response.ok) {
            throw Error(result.error || 'Could not publish this listing.');
        }

        document.querySelector('#success-dialog').showModal();

    } catch (error) {
        document.querySelector('#form-message').textContent =
            error.message === 'Failed to fetch'
                ? 'Start the Craft Commons server to publish your listing.'
                : error.message;
    }
});


document.querySelector('.dialog-close').addEventListener('click', () =>
    document.querySelector('#success-dialog').close()
);
