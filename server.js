const http = require('node:http'),
    fs = require('node:fs'),
    path = require('node:path'),
    crypto = require('node:crypto');

const { DatabaseSync } = require('node:sqlite');


const db = new DatabaseSync(
    path.join(__dirname, 'craft-commons.sqlite')
);


db.exec(`
    PRAGMA foreign_keys=ON;

    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        pass TEXT NOT NULL,
        name TEXT NOT NULL,
        bio TEXT DEFAULT '',
        location TEXT DEFAULT '',
        photo TEXT DEFAULT '',
        created TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS listings (
        id INTEGER PRIMARY KEY,
        owner_id INTEGER NOT NULL REFERENCES users(id),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        material TEXT NOT NULL,
        quantity TEXT,
        condition TEXT,
        price REAL DEFAULT 0,
        availability TEXT NOT NULL DEFAULT 'available',
        mode TEXT NOT NULL DEFAULT 'donation',
        exchange_for TEXT,
        location TEXT NOT NULL,
        created TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY,
        listing_id INTEGER NOT NULL REFERENCES listings(id),
        requester_id INTEGER NOT NULL REFERENCES users(id),
        message TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Pending',
        created TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(listing_id, requester_id)
    );
`);


const hash = x =>
    crypto.createHash('sha256').update(x).digest('hex');


const send = (res, status, data, headers = {}) => {
    res.writeHead(status, {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        ...headers
    });

    res.end(JSON.stringify(data));
};


const cookie = (token, max) =>
    `cc_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${max}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;


async function body(req) {
    let s = '';

    for await (const c of req) {
        s += c;
    }

    if (s.length > 1e6) {
        throw Error('Request too large');
    }

    return JSON.parse(s || '{}');
}


function user(req) {
    const token = (req.headers.cookie || '')
        .match(/(?:^|; )cc_session=([^;]+)/)?.[1];

    if (!token) {
        return null;
    }

    const row = db.prepare(`
        SELECT users.*
        FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token = ?
        AND sessions.expires > ?
    `).get(hash(token), Date.now());

    return row || null;
}


const server = http.createServer(async (req, res) => {

    try {

        const url = new URL(req.url, 'http://localhost');


        // Get current user

        if (req.method === 'GET' && url.pathname === '/api/me') {

            const u = user(req);

            return send(res, 200, {
                user: u
                    ? {
                        id: u.id,
                        email: u.email,
                        displayName: u.name,
                        bio: u.bio,
                        location: u.location,
                        profileImage: u.photo
                    }
                    : null
            });
        }


        // Sign up

        if (req.method === 'POST' && url.pathname === '/api/signup') {

            const b = await body(req),
                email = String(b.email || '').trim().toLowerCase(),
                name = String(b.displayName || '').trim(),
                password = String(b.password || '');

            if (
                !/^\S+@\S+\.\S+$/.test(email) ||
                name.length < 2 ||
                password.length < 10
            ) {
                return send(res, 400, {
                    error: 'Enter a valid email, display name, and password of at least 10 characters.'
                });
            }

            const salt = crypto.randomBytes(16).toString('hex'),
                pass = salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');

            let id;

            try {
                id = db.prepare(
                    'INSERT INTO users(email,pass,name) VALUES(?,?,?)'
                ).run(email, pass, name).lastInsertRowid;

            } catch {
                return send(res, 409, {
                    error: 'An account with this email already exists.'
                });
            }

            const t = crypto.randomBytes(32).toString('hex');

            db.prepare('INSERT INTO sessions VALUES(?,?,?)')
                .run(hash(t), id, Date.now() + 604800000);

            return send(res, 201, {
                user: {
                    id,
                    email,
                    displayName: name
                }
            }, {
                'set-cookie': cookie(t, 604800)
            });
        }


        // Sign in

        if (req.method === 'POST' && url.pathname === '/api/signin') {

            const b = await body(req),
                u = db.prepare(
                    'SELECT * FROM users WHERE email=?'
                ).get(String(b.email || '').trim().toLowerCase());

            if (!u) {
                return send(res, 401, {
                    error: 'Email or password is incorrect.'
                });
            }

            const [salt, digest] = u.pass.split(':'),
                attempt = crypto.scryptSync(
                    String(b.password || ''),
                    salt,
                    64
                );

            if (!crypto.timingSafeEqual(attempt, Buffer.from(digest, 'hex'))) {
                return send(res, 401, {
                    error: 'Email or password is incorrect.'
                });
            }

            const t = crypto.randomBytes(32).toString('hex');

            db.prepare('INSERT INTO sessions VALUES(?,?,?)')
                .run(hash(t), u.id, Date.now() + 604800000);

            return send(res, 200, {
                user: {
                    id: u.id,
                    email: u.email,
                    displayName: u.name
                }
            }, {
                'set-cookie': cookie(t, 604800)
            });
        }


        // Sign out

        if (req.method === 'POST' && url.pathname === '/api/signout') {

            const u = user(req),
                token = (req.headers.cookie || '')
                    .match(/(?:^|; )cc_session=([^;]+)/)?.[1];

            if (token) {
                db.prepare('DELETE FROM sessions WHERE token=?')
                    .run(hash(token));
            }

            return send(res, 200, {
                ok: true
            }, {
                'set-cookie': cookie('', 0)
            });
        }


        // Update profile

        if (req.method === 'PATCH' && url.pathname === '/api/profile') {

            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: 'Sign in to update your profile.'
                });
            }

            const b = await body(req);

            db.prepare(`
                UPDATE users
                SET name=?, bio=?, location=?, photo=?
                WHERE id=?
            `).run(
                String(b.displayName || u.name).slice(0, 60),
                String(b.bio || '').slice(0, 300),
                String(b.location || '').slice(0, 100),
                String(b.profileImage || '').slice(0, 500),
                u.id
            );

            return send(res, 200, {
                ok: true
            });
        }


        // Create a listing

        if (req.method === 'POST' && url.pathname === '/api/listings') {

            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: 'Sign in to share supplies.'
                });
            }

            const b = await body(req);

            if (
                !b.title ||
                !b.description ||
                !b.category ||
                !b.material ||
                !b.location
            ) {
                return send(res, 400, {
                    error: 'Complete the required listing details.'
                });
            }

            const result = db.prepare(`
                INSERT INTO listings(
                    owner_id,
                    title,
                    description,
                    category,
                    material,
                    quantity,
                    condition,
                    price,
                    availability,
                    mode,
                    exchange_for,
                    location
                )
                VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
            `).run(
                u.id,
                b.title,
                b.description,
                b.category,
                b.material,
                b.quantity || '',
                b.condition || '',
                Number(b.price) || 0,
                'available',
                b.availability || 'donation',
                b.exchangeFor || '',
                b.location
            );

            return send(res, 201, {
                id: result.lastInsertRowid
            });
        }


        // Get all listings

        if (req.method === 'GET' && url.pathname === '/api/listings') {

            const rows = db.prepare(`
                SELECT
                    l.*,
                    u.name owner
                FROM listings l
                JOIN users u ON u.id = l.owner_id
                WHERE l.availability != 'Claimed'
                ORDER BY l.created DESC
            `).all();

            return send(res, 200, {
                listings: rows
            });
        }


        // Request a supply

        if (req.method === 'POST' && url.pathname === '/api/requests') {

            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: 'Sign in to request supplies.'
                });
            }

            const b = await body(req),
                listing = db.prepare(
                    'SELECT * FROM listings WHERE id=?'
                ).get(Number(b.listingId));

            if (!listing) {
                return send(res, 404, {
                    error: 'This listing is no longer available.'
                });
            }

            if (listing.owner_id === u.id) {
                return send(res, 400, {
                    error: 'You cannot request your own listing.'
                });
            }

            if (listing.availability !== 'available') {
                return send(res, 409, {
                    error: 'This supply is no longer available.'
                });
            }

            try {

                const result = db.prepare(`
                    INSERT INTO requests(listing_id,requester_id,message)
                    VALUES(?,?,?)
                `).run(
                    listing.id,
                    u.id,
                    String(b.message || '').slice(0, 500)
                );

                return send(res, 201, {
                    id: result.lastInsertRowid,
                    status: 'Pending'
                });

            } catch {

                return send(res, 409, {
                    error: 'You already requested this supply.'
                });
            }
        }


        // Manage supply requests

        if (url.pathname.startsWith('/api/requests')) {

            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: 'Sign in to view requests.'
                });
            }

            const m = url.pathname.match(
                /^\/api\/requests\/(\d+)\/(accept|decline|cancel|complete)$/
            );


            // Get requests

            if (req.method === 'GET') {

                const rows = db.prepare(`
                    SELECT
                        r.*,
                        l.title,
                        l.owner_id,
                        l.availability,
                        u.name requester
                    FROM requests r
                    JOIN listings l ON l.id = r.listing_id
                    JOIN users u ON u.id = r.requester_id
                    WHERE l.owner_id = ? OR r.requester_id = ?
                    ORDER BY r.created DESC
                `).all(u.id, u.id);

                return send(res, 200, {
                    requests: rows
                });
            }


            // Handle request actions

            if (m && req.method === 'POST') {

                const r = db.prepare(`
                    SELECT
                        r.*,
                        l.owner_id,
                        l.availability
                    FROM requests r
                    JOIN listings l ON l.id = r.listing_id
                    WHERE r.id = ?
                `).get(Number(m[1]));

                if (!r) {
                    return send(res, 404, {
                        error: 'Request not found.'
                    });
                }

                const action = m[2];

                if (
                    (action === 'cancel' && r.requester_id !== u.id) ||
                    (
                        ['accept', 'decline', 'complete'].includes(action) &&
                        r.owner_id !== u.id
                    )
                ) {
                    return send(res, 403, {
                        error: 'Only the relevant requester or listing owner can do that.'
                    });
                }

                const states = {
                    accept: ['Pending', 'Accepted'],
                    decline: ['Pending', 'Declined'],
                    cancel: ['Pending', 'Cancelled'],
                    complete: ['Accepted', 'Completed']
                };

                const [from, to] = states[action];

                if (r.status !== from) {
                    return send(res, 409, {
                        error: 'This request can no longer be changed.'
                    });
                }

                db.prepare('UPDATE requests SET status=? WHERE id=?')
                    .run(to, r.id);


                if (action === 'accept') {

                    db.prepare(`
                        UPDATE listings
                        SET availability='Reserved'
                        WHERE id=?
                    `).run(r.listing_id);
                }


                if (
                    action === 'decline' ||
                    action === 'cancel' ||
                    action === 'complete'
                ) {

                    db.prepare(`
                        UPDATE listings
                        SET availability='Available'
                        WHERE id=? AND availability='Reserved'
                    `).run(r.listing_id);
                }


                if (action === 'complete') {

                    db.prepare(`
                        UPDATE listings
                        SET availability='Claimed'
                        WHERE id=?
                    `).run(r.listing_id);
                }

                return send(res, 200, {
                    status: to
                });
            }
        }


        // Password recovery

        if (req.method === 'POST' && url.pathname === '/api/recovery') {

            const b = await body(req),
                email = String(b.email || '').trim().toLowerCase(),
                u = db.prepare(
                    'SELECT id FROM users WHERE email=?'
                ).get(email);

            if (u) {

                const token = crypto.randomBytes(24).toString('hex');

                db.prepare(`
                    CREATE TABLE IF NOT EXISTS recovery (
                        email TEXT PRIMARY KEY,
                        token TEXT,
                        expires INTEGER
                    )
                `);

                db.prepare('INSERT OR REPLACE INTO recovery VALUES(?,?,?)')
                    .run(
                        email,
                        hash(token),
                        Date.now() + 900000
                    );

                console.log(
                    `Password recovery token for ${email}: ${token} (15 minutes)`
                );
            }

            return send(res, 200, {
                message: 'If that email belongs to an account, recovery instructions will be sent.'
            });
        }


        // Reset password

        if (req.method === 'POST' && url.pathname === '/api/recovery/reset') {

            const b = await body(req),
                email = String(b.email || '').trim().toLowerCase(),
                row = db.prepare(
                    'SELECT * FROM recovery WHERE email=? AND expires>?'
                ).get(email, Date.now());

            if (
                !row ||
                hash(String(b.token || '')) !== row.token ||
                String(b.password || '').length < 10
            ) {
                return send(res, 400, {
                    error: 'The recovery link is invalid or expired, or the new password is too short.'
                });
            }

            const salt = crypto.randomBytes(16).toString('hex');

            db.prepare('UPDATE users SET pass=? WHERE email=?')
                .run(
                    salt + ':' + crypto.scryptSync(b.password, salt, 64).toString('hex'),
                    email
                );

            db.prepare('DELETE FROM recovery WHERE email=?')
                .run(email);

            db.prepare(`
                DELETE FROM sessions
                WHERE user_id=(
                    SELECT id FROM users WHERE email=?
                )
            `).run(email);

            return send(res, 200, {
                ok: true
            });
        }


        // Handle unknown API endpoints

        if (url.pathname.startsWith('/api/')) {
            return send(res, 404, {
                error: 'Unknown endpoint.'
            });
        }


        // Serve website files

        const file = path.join(
            __dirname,
            url.pathname === '/'
                ? 'index.html'
                : decodeURIComponent(url.pathname.slice(1))
        );

        if (!file.startsWith(__dirname)) {
            return send(res, 403, {
                error: 'Forbidden'
            });
        }

        fs.readFile(file, (e, data) => {

            if (e) {
                return send(res, 404, {
                    error: 'Not found'
                });
            }

            const type = {
                '.html': 'text/html; charset=utf-8',
                '.css': 'text/css; charset=utf-8',
                '.js': 'text/javascript; charset=utf-8',
                '.svg': 'image/svg+xml'
            }[path.extname(file)] || 'application/octet-stream';

            res.writeHead(200, {
                'content-type': type
            });

            res.end(data);
        });


    } catch (e) {

        send(res, 500, {
            error: 'The request could not be completed.'
        });

        console.error(e);
    }

});


server.listen(
    process.env.PORT || 4173,
    () => console.log(
        `Craft Commons running at http://localhost:${process.env.PORT || 4173}`
    )
);