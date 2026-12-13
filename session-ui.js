(async () => {
    const headers = document.querySelectorAll('.site-header');

    if (!headers.length) return;

    try {
        const response = await fetch('/api/me', {
            credentials: 'same-origin'
        });

        if (!response.ok) return;

        const { user } = await response.json();

        if (!user) return;

        for (const header of headers) {

            header.querySelectorAll('.sign-in').forEach(link => link.remove());

            const brand = header.querySelector('.brand');

            if (!brand) continue;

            const avatar = document.createElement('span');

            avatar.className = 'session-avatar';

            avatar.setAttribute(
                'aria-label',
                `${user.displayName}'s profile`
            );

            avatar.title = user.displayName;

            if (user.profileImage) {

                const image = document.createElement('img');

                image.src = user.profileImage;
                image.alt = '';

                avatar.append(image);

            } else {

                avatar.textContent = (user.displayName || 'M')
                    .trim()
                    .split(/\s+/)
                    .map(part => part[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();

            }

            header.insertBefore(avatar, brand);
        }

    } catch {
    }

})();