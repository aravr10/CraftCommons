const forms = {
    signin: document.querySelector('#signin'),
    signup: document.querySelector('#signup'),
    recovery: document.querySelector('#recovery')
};

async function api(url, data) {
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'content-type': 'application/json'
        },
        credentials: 'same-origin',
        body: JSON.stringify(data)
    });

    const result = await res.json();

    if (!res.ok) {
        throw Error(result.error || 'Something went wrong.');
    }

    return result;
}

document.querySelectorAll('.tab').forEach(button =>
    button.addEventListener('click', () => {
        forms.recovery.hidden = true;

        document.querySelectorAll('.tab').forEach(x =>
            x.classList.toggle('active', x === button)
        );

        forms.signin.hidden = button.dataset.tab !== 'signin';
        forms.signup.hidden = button.dataset.tab !== 'signup';
    })
);

document.querySelector('#show-recovery').addEventListener('click', () => {
    forms.signin.hidden = true;
    forms.signup.hidden = true;
    forms.recovery.hidden = false;

    document.querySelectorAll('.tab').forEach(x =>
        x.classList.remove('active')
    );
});

for (const [kind, form] of Object.entries(forms)) {
    form.addEventListener('submit', async event => {
        event.preventDefault();

        const message = form.querySelector('.form-message');

        message.textContent = '';

        const data = Object.fromEntries(new FormData(form));

        try {
            if (kind === 'recovery') {
                const result = await api('/api/recovery', data);

                message.style.color = 'var(--green)';
                message.textContent = result.message;

                return;
            }

            const result = await api(
                kind === 'signin' ? '/api/signin' : '/api/signup',
                data
            );

            sessionStorage.setItem(
                'cc-user',
                JSON.stringify(result.user)
            );

            location.href =
                new URLSearchParams(location.search).get('next') || 'explore.html';

        } catch (error) {
            message.style.color = '';
            message.textContent = error.message;
        }
    });
}

fetch('/api/me', {
    credentials: 'same-origin'
})
    .then(r => r.json())
    .then(x => {
        if (x.user) {
            document.querySelector('.account-intro').textContent =
                `You’re signed in as ${x.user.displayName}.`;
        }
    })
    .catch(() => {});