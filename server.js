const http = require("node:http"),
    fs = require("node:fs"),
    path = require("node:path"),
    crypto = require("node:crypto");

const { DatabaseSync } = require("node:sqlite");

const db = new DatabaseSync(
    path.join(__dirname, "craft-commons.sqlite"),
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

    CREATE TABLE IF NOT EXISTS recovery (
        email TEXT PRIMARY KEY,
        token TEXT,
        expires INTEGER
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
        image TEXT NOT NULL DEFAULT '',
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

    CREATE TABLE IF NOT EXISTS wanted_requests (
        id INTEGER PRIMARY KEY,
        requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        material TEXT NOT NULL,
        description TEXT NOT NULL,
        quantity TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        methods TEXT NOT NULL,
        budget REAL,
        status TEXT NOT NULL DEFAULT 'Open'
            CHECK(status IN ('Open', 'Fulfilled', 'Closed')),
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS wanted_offers (
        id INTEGER PRIMARY KEY,
        request_id INTEGER NOT NULL REFERENCES wanted_requests(id) ON DELETE CASCADE,
        giver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        method TEXT NOT NULL CHECK(method IN ('donation', 'exchange', 'sale')),
        amount REAL,
        exchange_for TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Pending'
            CHECK(status IN ('Pending', 'Accepted', 'Declined', 'Withdrawn')),
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(request_id, giver_id)
    );

    CREATE TABLE IF NOT EXISTS wanted_comments (
        id INTEGER PRIMARY KEY,
        request_id INTEGER NOT NULL REFERENCES wanted_requests(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS wanted_messages (
        id INTEGER PRIMARY KEY,
        offer_id INTEGER NOT NULL REFERENCES wanted_offers(id) ON DELETE CASCADE,
        sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY,
        creator_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        creator_name TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        minutes INTEGER NOT NULL,
        cover_image TEXT NOT NULL,
        gallery TEXT NOT NULL DEFAULT '[]',
        materials TEXT NOT NULL DEFAULT '[]',
        tools TEXT NOT NULL DEFAULT '[]',
        substitutions TEXT NOT NULL DEFAULT '[]',
        steps TEXT NOT NULL DEFAULT '[]',
        demo INTEGER NOT NULL DEFAULT 0,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS project_likes (
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY(project_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS project_saves (
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY(project_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS project_comments (
        id INTEGER PRIMARY KEY,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS project_reports (
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        reason TEXT NOT NULL,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY(project_id, user_id)
    );
`);

const listingColumns = db.prepare("PRAGMA table_info(listings)").all();
if (!listingColumns.some((column) => column.name === "image")) {
    db.exec("ALTER TABLE listings ADD COLUMN image TEXT NOT NULL DEFAULT ''");
}

const demos = [
    {
        title: "A little basket from leftover yarn",
        description:
            "Turn a few spare skeins into a soft catch-all basket for your desk or bedside.",
        category: "Crochet",
        difficulty: "Beginner",
        minutes: 90,
        cover: "photo-1578749556568-bc2c40e68b61",
        materials: [{ name: "Cotton yarn", quantity: "2 medium skeins" }],
        tools: ["5 mm crochet hook"],
        steps: [
            "Make a small magic ring and work six single crochets into it.",
            "Increase evenly until the base is the size you like.",
            "Work one stitch into each stitch to build the sides.",
            "Fasten off and weave in the ends.",
        ],
    },
    {
        title: "Patchwork pocket pouch",
        description: "Give small fabric scraps a second life in a useful lined pouch.",
        category: "Sewing",
        difficulty: "Beginner",
        minutes: 75,
        cover: "photo-1776969824708-9d72e5b0e063",
        materials: [{ name: "Cotton fabric", quantity: "Two pieces, 25 × 18 cm" }, {
            name: "Thread",
            quantity: "About 1 m",
        }],
        tools: ["Sewing machine or needle", "Scissors", "Iron"],
        steps: [
            "Cut two outer and two lining pieces to the same size.",
            "Place one outer and one lining piece right sides together and sew the top edge.",
            "Repeat for the other side, then join the pieces around the sides and bottom.",
            "Turn the pouch right side out, press the top edge, and stitch it closed.",
        ],
    },
    {
        title: "Painted garden pebble markers",
        description:
            "Use leftover paint to make bright markers for pots, seedlings, or a windowsill garden.",
        category: "Painting",
        difficulty: "Beginner",
        minutes: 40,
        cover: "photo-1513364776144-60967b0f800f",
        materials: [{ name: "Smooth pebbles", quantity: "3–5 clean stones" }, {
            name: "Acrylic paint",
            quantity: "A few colours",
        }],
        tools: ["Small paintbrushes", "Water cup"],
        steps: [
            "Wash the stones and let them dry completely.",
            "Paint a base colour on each stone and let it dry.",
            "Add simple plant names, patterns, or little illustrations.",
            "Let the paint dry before placing the markers in pots.",
        ],
    },
    {
        title: "Embroidered botanical bookmark",
        description:
            "Stitch a small leafy motif onto a fabric bookmark using thread and scraps you may already have.",
        category: "Embroidery",
        difficulty: "Beginner",
        minutes: 60,
        cover: "photo-1452860606245-08befc0ff44b",
        materials: [{ name: "Cotton fabric", quantity: "Two pieces, about 6 × 18 cm" }, {
            name: "Embroidery floss",
            quantity: "A few colours",
        }],
        tools: ["Embroidery needle", "Scissors", "Iron"],
        steps: [
            "Cut two matching fabric strips and press the edges inward.",
            "Sketch a simple stem and leaf pattern lightly on the front.",
            "Use a backstitch for the stem and detached chain stitches for leaves.",
            "Place the backing piece behind the front and stitch around the edge.",
            "Trim loose threads and press the bookmark flat.",
        ],
    },
    {
        title: "Beaded keepsake key ring",
        description:
            "Turn a handful of leftover beads into a colourful everyday key ring or bag charm.",
        category: "Jewelry making",
        difficulty: "Beginner",
        minutes: 30,
        cover: "photo-1535632066927-ab7c9ab60908",
        materials: [{ name: "Assorted beads", quantity: "About 20–30 beads" }, {
            name: "Cord or beading wire",
            quantity: "25 cm",
        }],
        tools: ["Key ring finding", "Small scissors", "Flat-nose pliers"],
        steps: [
            "Choose a colour order and lay the beads out before stringing.",
            "Fold the cord in half and thread both ends through the key ring.",
            "Add beads to both strands, checking that the pattern stays balanced.",
            "Tie a secure double knot and trim the ends, leaving a short tail.",
            "If using wire, crimp the end securely with pliers instead of tying a knot.",
        ],
    },
    {
        title: "Coiled scrap-fabric trivet",
        description:
            "Wrap and stitch narrow fabric strips into a useful, colourful trivet for warm dishes.",
        category: "Sewing",
        difficulty: "Intermediate",
        minutes: 120,
        cover: "photo-1452860606245-08befc0ff44b",
        materials: [
            { name: "Cotton fabric scraps", quantity: "Several long strips, 2–3 cm wide" },
            { name: "Cotton thread", quantity: "As needed" },
        ],
        tools: ["Sewing machine with zigzag stitch", "Clothespins", "Scissors"],
        steps: [
            "Join fabric strips end to end and press them into a long band.",
            "Fold the band lengthwise with the right side showing and stitch the raw edges together.",
            "Coil the covered strip tightly into a small centre circle and secure it with a few stitches.",
            "Continue wrapping the strip around the coil, keeping the edges aligned.",
            "Zigzag stitch between each coil until the trivet reaches the size you want.",
            "Tuck the final end under the coil and stitch it securely in place.",
        ],
    },
];
const insertDemo = db.prepare(
    `INSERT INTO projects(creator_name,title,description,category,difficulty,minutes,cover_image,materials,tools,steps,demo) VALUES(?,?,?,?,?,?,?,?,?,?,1)`,
);
const hasDemo = db.prepare("SELECT 1 FROM projects WHERE demo=1 AND title=?");
const updateDemoCover = db.prepare("UPDATE projects SET cover_image=? WHERE demo=1 AND title=?");
for (const p of demos) {
    const cover = `https://images.unsplash.com/${p.cover}?auto=format&fit=crop&w=1200&q=85`;
    if (hasDemo.get(p.title)) {
        updateDemoCover.run(cover, p.title);
        continue;
    }
    insertDemo.run(
        "Craft Commons · sample",
        p.title,
        p.description,
        p.category,
        p.difficulty,
        p.minutes,
        cover,
        JSON.stringify(p.materials),
        JSON.stringify(p.tools),
        JSON.stringify(p.steps.map((text) => ({ text, image: "" }))),
    );
}

const hash = (x) => crypto.createHash("sha256").update(x).digest("hex");

const send = (res, status, data, headers = {}) => {
    res.writeHead(status, {
        "content-type": "application/json",
        "cache-control": "no-store",
        ...headers,
    });

    res.end(JSON.stringify(data));
};

const cookie = (token, max) =>
    `cc_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${max}${
        process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`;

async function body(req) {
    let s = "";

    for await (const c of req) {
        s += c;
    }

    if (s.length > 12e6) {
        throw Error("Request too large");
    }

    return JSON.parse(s || "{}");
}

function user(req) {
    const token = (req.headers.cookie || "")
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
        const url = new URL(req.url, "http://localhost");

        // Get current user

        if (req.method === "GET" && url.pathname === "/api/me") {
            const u = user(req);

            return send(res, 200, {
                user: u
                    ? {
                        id: u.id,
                        email: u.email,
                        displayName: u.name,
                        bio: u.bio,
                        location: u.location,
                        profileImage: u.photo,
                    }
                    : null,
            });
        }

        // Sign up

        if (req.method === "POST" && url.pathname === "/api/signup") {
            const b = await body(req),
                email = String(b.email || "").trim().toLowerCase(),
                name = String(b.displayName || "").trim(),
                password = String(b.password || "");

            if (
                !/^\S+@\S+\.\S+$/.test(email) ||
                name.length < 2 ||
                password.length < 10
            ) {
                return send(res, 400, {
                    error:
                        "Enter a valid email, display name, and password of at least 10 characters.",
                });
            }

            const salt = crypto.randomBytes(16).toString("hex"),
                pass = salt + ":" + crypto.scryptSync(password, salt, 64).toString("hex");

            let id;

            try {
                id = db.prepare(
                    "INSERT INTO users(email,pass,name) VALUES(?,?,?)",
                ).run(email, pass, name).lastInsertRowid;
            } catch {
                return send(res, 409, {
                    error: "An account with this email already exists.",
                });
            }

            const t = crypto.randomBytes(32).toString("hex");

            db.prepare("INSERT INTO sessions VALUES(?,?,?)")
                .run(hash(t), id, Date.now() + 604800000);

            return send(res, 201, {
                user: {
                    id,
                    email,
                    displayName: name,
                },
            }, {
                "set-cookie": cookie(t, 604800),
            });
        }

        // Sign in

        if (req.method === "POST" && url.pathname === "/api/signin") {
            const b = await body(req),
                u = db.prepare(
                    "SELECT * FROM users WHERE email=?",
                ).get(String(b.email || "").trim().toLowerCase());

            if (!u) {
                return send(res, 401, {
                    error: "Email or password is incorrect.",
                });
            }

            const [salt, digest] = u.pass.split(":"),
                attempt = crypto.scryptSync(
                    String(b.password || ""),
                    salt,
                    64,
                );

            if (!crypto.timingSafeEqual(attempt, Buffer.from(digest, "hex"))) {
                return send(res, 401, {
                    error: "Email or password is incorrect.",
                });
            }

            const t = crypto.randomBytes(32).toString("hex");

            db.prepare("INSERT INTO sessions VALUES(?,?,?)")
                .run(hash(t), u.id, Date.now() + 604800000);

            return send(res, 200, {
                user: {
                    id: u.id,
                    email: u.email,
                    displayName: u.name,
                },
            }, {
                "set-cookie": cookie(t, 604800),
            });
        }

        // Sign out

        if (req.method === "POST" && ["/api/signout", "/api/logout"].includes(url.pathname)) {
            const u = user(req),
                token = (req.headers.cookie || "")
                    .match(/(?:^|; )cc_session=([^;]+)/)?.[1];

            if (token) {
                db.prepare("DELETE FROM sessions WHERE token=?")
                    .run(hash(token));
            }

            return send(res, 200, {
                ok: true,
            }, {
                "set-cookie": cookie("", 0),
            });
        }

        // Update profile

        if (req.method === "PATCH" && url.pathname === "/api/profile") {
            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: "Sign in to update your profile.",
                });
            }

            const b = await body(req);

            db.prepare(`
                UPDATE users
                SET name=?, bio=?, location=?, photo=?
                WHERE id=?
            `).run(
                String(b.displayName || u.name).slice(0, 60),
                String(b.bio || "").slice(0, 300),
                String(b.location || "").slice(0, 100),
                String(b.profileImage || "").slice(0, 500),
                u.id,
            );

            return send(res, 200, {
                ok: true,
            });
        }

        // Create a listing

        if (req.method === "POST" && url.pathname === "/api/listings") {
            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: "Sign in to share supplies.",
                });
            }

            const b = await body(req);
            const image = String(b.image || "");
            const inlineImage = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(
                image,
            );
            const imageReference = /^photo-[A-Za-z0-9-]+$/.test(image);

            if (image && ((!inlineImage && !imageReference) || image.length > 2_000_000)) {
                return send(res, 400, {
                    error: "Choose an image under 1.5 MB or remove it and use the default photo.",
                });
            }

            if (
                !b.title ||
                !b.description ||
                !b.category ||
                !b.material ||
                !b.location
            ) {
                return send(res, 400, {
                    error: "Complete the required listing details.",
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
                    location,
                    image
                )
                VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
            `).run(
                u.id,
                b.title,
                b.description,
                b.category,
                b.material,
                b.quantity || "",
                b.condition || "",
                Number(b.price) || 0,
                "available",
                b.availability || "donation",
                b.exchangeFor || "",
                b.location,
                image,
            );

            return send(res, 201, {
                id: result.lastInsertRowid,
            });
        }

        // Get all listings

        if (req.method === "GET" && url.pathname === "/api/listings") {
            const limit = Math.min(60, Math.max(1, Number(url.searchParams.get("limit")) || 60));
            const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
            const mine = url.searchParams.get("mine") === "1";
            const currentUser = mine ? user(req) : null;

            if (mine && !currentUser) {
                return send(res, 401, {
                    error: "Sign in to view your listings.",
                });
            }

            const rows = db.prepare(`
                SELECT l.*, u.name owner
                FROM listings l
                JOIN users u ON u.id = l.owner_id
                WHERE ${mine ? "l.owner_id = ?" : "l.availability != 'Claimed'"}
                ORDER BY l.created DESC
                LIMIT ? OFFSET ?
            `).all(
                ...(mine ? [currentUser.id, limit + 1, offset] : [limit + 1, offset]),
            );
            const hasMore = rows.length > limit;
            if (hasMore) rows.pop();
            return send(res, 200, { listings: rows, hasMore });
        }

        const listingPath = url.pathname.match(/^\/api\/listings\/(\d+)$/);
        if (listingPath && req.method === "DELETE") {
            const currentUser = user(req);
            if (!currentUser) {
                return send(res, 401, { error: "Sign in to delete your listing." });
            }
            const listingId = Number(listingPath[1]);
            const listing = db.prepare(
                "SELECT owner_id FROM listings WHERE id=?",
            ).get(listingId);
            if (!listing) return send(res, 404, { error: "Listing not found." });
            if (Number(listing.owner_id) !== Number(currentUser.id)) {
                return send(res, 403, { error: "Only the listing owner can delete it." });
            }

            db.exec("BEGIN IMMEDIATE");
            try {
                db.prepare("DELETE FROM requests WHERE listing_id=?").run(listingId);
                db.prepare("DELETE FROM listings WHERE id=? AND owner_id=?").run(
                    listingId,
                    currentUser.id,
                );
                db.exec("COMMIT");
            } catch (error) {
                db.exec("ROLLBACK");
                throw error;
            }
            return send(res, 200, { ok: true });
        }

        const wantedPath = url.pathname.match(
            /^\/api\/wanted(?:\/(\d+))?(?:\/(comments|offers|status))?$/,
        );

        if (wantedPath) {
            const [, requestId, action] = wantedPath;
            const currentUser = user(req);

            if (req.method === "GET" && !requestId) {
                const search = String(url.searchParams.get("q") || "").trim().slice(0, 100);
                const category = String(url.searchParams.get("category") || "");
                const method = String(url.searchParams.get("method") || "");
                const status = String(url.searchParams.get("status") || "Open");
                const view = String(url.searchParams.get("view") || "board");
                const limit = Math.min(
                    60,
                    Math.max(1, Number(url.searchParams.get("limit")) || 30),
                );
                const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
                const methods = ["donation", "exchange", "sale"];

                if (method && !methods.includes(method)) {
                    return send(res, 400, { error: "Choose a valid offer method." });
                }
                if (!["Open", "Fulfilled", "Closed", "all"].includes(status)) {
                    return send(res, 400, { error: "Choose a valid request status." });
                }
                if (!["board", "mine", "offers"].includes(view)) {
                    return send(res, 400, { error: "Choose a valid board view." });
                }
                if (["mine", "offers"].includes(view) && !currentUser) {
                    return send(res, 401, { error: "Sign in to view your requests." });
                }

                const clauses = ["1=1"];
                const params = [currentUser?.id || 0];
                if (search) {
                    clauses.push(
                        "(w.title LIKE ? OR w.material LIKE ? OR w.description LIKE ? OR w.location LIKE ?)",
                    );
                    const term = `%${search}%`;
                    params.push(term, term, term, term);
                }
                if (category) {
                    clauses.push("w.category = ?");
                    params.push(category);
                }
                if (method) {
                    clauses.push("instr(w.methods, ?) > 0");
                    params.push(`"${method}"`);
                }
                if (status !== "all") {
                    clauses.push("w.status = ?");
                    params.push(status);
                }
                if (view === "mine") {
                    clauses.push("w.requester_id = ?");
                    params.push(currentUser.id);
                } else if (view === "offers") {
                    clauses.push(
                        "EXISTS (SELECT 1 FROM wanted_offers wo WHERE wo.request_id=w.id AND wo.giver_id=?)",
                    );
                    params.push(currentUser.id);
                }

                const rows = db.prepare(`
                    SELECT w.*, u.name requester,
                        (SELECT COUNT(*) FROM wanted_comments c WHERE c.request_id=w.id) comment_count,
                        (SELECT COUNT(*) FROM wanted_offers o WHERE o.request_id=w.id) offer_count,
                        EXISTS (SELECT 1 FROM wanted_offers o WHERE o.request_id=w.id AND o.giver_id=?) has_my_offer
                    FROM wanted_requests w
                    JOIN users u ON u.id=w.requester_id
                    WHERE ${clauses.join(" AND ")}
                    ORDER BY CASE w.status WHEN 'Open' THEN 0 WHEN 'Fulfilled' THEN 1 ELSE 2 END,
                        w.updated DESC, w.created DESC
                    LIMIT ? OFFSET ?
                `).all(...params, limit + 1, offset);
                const hasMore = rows.length > limit;
                if (hasMore) rows.pop();
                return send(res, 200, {
                    requests: rows.map((row) => ({
                        ...row,
                        methods: JSON.parse(row.methods),
                        has_my_offer: Boolean(row.has_my_offer),
                    })),
                    hasMore,
                });
            }

            if (requestId && req.method === "GET" && !action) {
                const request = db.prepare(`
                    SELECT w.*, u.name requester,
                        (SELECT COUNT(*) FROM wanted_comments c WHERE c.request_id=w.id) comment_count,
                        (SELECT COUNT(*) FROM wanted_offers o WHERE o.request_id=w.id) offer_count
                    FROM wanted_requests w
                    JOIN users u ON u.id=w.requester_id
                    WHERE w.id=?
                `).get(Number(requestId));
                if (!request) return send(res, 404, { error: "Request not found." });

                const comments = db.prepare(`
                    SELECT c.id, c.user_id, c.message, c.created, u.name author
                    FROM wanted_comments c JOIN users u ON u.id=c.user_id
                    WHERE c.request_id=? ORDER BY c.created, c.id
                `).all(Number(requestId));
                let offers = [];
                if (currentUser && Number(currentUser.id) === Number(request.requester_id)) {
                    offers = db.prepare(`
                        SELECT o.*, u.name giver FROM wanted_offers o
                        JOIN users u ON u.id=o.giver_id
                        WHERE o.request_id=? ORDER BY o.created DESC, o.id DESC
                    `).all(Number(requestId));
                } else if (currentUser) {
                    offers = db.prepare(`
                        SELECT o.*, u.name giver FROM wanted_offers o
                        JOIN users u ON u.id=o.giver_id
                        WHERE o.request_id=? AND o.giver_id=?
                    `).all(Number(requestId), currentUser.id);
                }

                offers = offers.map((offer) => ({
                    ...offer,
                    messages: db.prepare(`
                        SELECT m.id, m.sender_id, m.message, m.created, u.name sender
                        FROM wanted_messages m JOIN users u ON u.id=m.sender_id
                        WHERE m.offer_id=? ORDER BY m.created, m.id
                    `).all(offer.id),
                }));

                return send(res, 200, {
                    request: { ...request, methods: JSON.parse(request.methods) },
                    comments,
                    offers,
                    isOwner: Boolean(
                        currentUser &&
                            Number(currentUser.id) === Number(request.requester_id),
                    ),
                    myOffer: Boolean(
                        currentUser && offers.some((offer) =>
                            Number(offer.giver_id) === Number(currentUser.id)
                        ),
                    ),
                });
            }

            if (req.method === "POST" && !requestId && !action) {
                if (!currentUser) {
                    return send(res, 401, { error: "Sign in to post a request." });
                }
                const b = await body(req);
                const title = String(b.title || "").trim();
                const category = String(b.category || "").trim();
                const material = String(b.material || "").trim();
                const description = String(b.description || "").trim();
                const quantity = String(b.quantity || "").trim();
                const location = String(b.location || "").trim();
                const acceptedMethods = [...new Set(
                    (Array.isArray(b.methods) ? b.methods : [])
                        .filter((method) =>
                            ["donation", "exchange", "sale"].includes(method)
                        ),
                )];
                const budget = b.budget === "" || b.budget == null
                    ? null
                    : Number(b.budget);

                if (
                    title.length < 3 || title.length > 100 ||
                    !category || category.length > 60 ||
                    !material || material.length > 100 ||
                    description.length < 10 || description.length > 1200 ||
                    quantity.length > 120 || location.length > 100 ||
                    !acceptedMethods.length ||
                    (budget !== null &&
                        (!Number.isFinite(budget) || budget < 0 || budget > 100000))
                ) {
                    return send(res, 400, {
                        error: "Check the title, material, description, offer methods, and budget.",
                    });
                }
                if (budget !== null && !acceptedMethods.includes("sale")) {
                    return send(res, 400, {
                        error: "A budget only applies when you accept a sale offer.",
                    });
                }

                const result = db.prepare(`
                    INSERT INTO wanted_requests(
                        requester_id,title,category,material,description,quantity,location,methods,budget
                    ) VALUES(?,?,?,?,?,?,?,?,?)
                `).run(
                    currentUser.id,
                    title,
                    category,
                    material,
                    description,
                    quantity,
                    location,
                    JSON.stringify(acceptedMethods),
                    budget,
                );
                return send(res, 201, { id: result.lastInsertRowid });
            }

            if (requestId && action === "comments" && req.method === "POST") {
                if (!currentUser) {
                    return send(res, 401, { error: "Sign in to join the discussion." });
                }
                const request = db.prepare(
                    "SELECT status FROM wanted_requests WHERE id=?",
                ).get(Number(requestId));
                if (!request) return send(res, 404, { error: "Request not found." });
                if (request.status === "Closed") {
                    return send(res, 409, { error: "This discussion is closed." });
                }
                const message = String((await body(req)).message || "").trim();
                if (!message || message.length > 1000) {
                    return send(res, 400, { error: "Comments must be 1–1,000 characters." });
                }
                const result = db.prepare(`
                    INSERT INTO wanted_comments(request_id,user_id,message) VALUES(?,?,?)
                `).run(Number(requestId), currentUser.id, message);
                db.prepare(
                    "UPDATE wanted_requests SET updated=CURRENT_TIMESTAMP WHERE id=?",
                ).run(Number(requestId));
                return send(res, 201, { id: result.lastInsertRowid });
            }

            if (requestId && action === "offers" && req.method === "POST") {
                if (!currentUser) {
                    return send(res, 401, { error: "Sign in to make an offer." });
                }
                const request = db.prepare(
                    "SELECT * FROM wanted_requests WHERE id=?",
                ).get(Number(requestId));
                if (!request) return send(res, 404, { error: "Request not found." });
                if (Number(request.requester_id) === Number(currentUser.id)) {
                    return send(res, 403, { error: "You cannot make an offer on your own request." });
                }
                if (request.status !== "Open") {
                    return send(res, 409, { error: "This request is no longer open." });
                }

                const b = await body(req);
                const method = String(b.method || "");
                const message = String(b.message || "").trim();
                const exchangeFor = String(b.exchangeFor || "").trim();
                const amount = b.amount === "" || b.amount == null
                    ? null
                    : Number(b.amount);
                const acceptedMethods = JSON.parse(request.methods);
                if (!acceptedMethods.includes(method)) {
                    return send(res, 400, { error: "The requester is not accepting that offer type." });
                }
                if (!message || message.length > 1000) {
                    return send(res, 400, { error: "Add a message of up to 1,000 characters." });
                }
                if (
                    (method === "sale" &&
                        (!Number.isFinite(amount) || amount <= 0 ||
                            (request.budget !== null && amount > request.budget))) ||
                    (method === "exchange" && (!exchangeFor || exchangeFor.length > 200))
                ) {
                    return send(res, 400, {
                        error: method === "sale"
                            ? "Enter a positive price within the requester’s budget."
                            : "Describe what you would like in exchange.",
                    });
                }

                let offerId;
                db.exec("BEGIN IMMEDIATE");
                try {
                    const existingOffer = db.prepare(
                        "SELECT id,status FROM wanted_offers WHERE request_id=? AND giver_id=?",
                    ).get(Number(requestId), currentUser.id);
                    if (existingOffer && existingOffer.status !== "Withdrawn") {
                        db.exec("ROLLBACK");
                        return send(res, 409, {
                            error: "You already offered on this request. Continue in your conversation.",
                        });
                    }
                    if (existingOffer) {
                        offerId = existingOffer.id;
                        db.prepare(`
                            UPDATE wanted_offers SET method=?,amount=?,exchange_for=?,
                                status='Pending',updated=CURRENT_TIMESTAMP WHERE id=?
                        `).run(
                            method,
                            method === "sale" ? amount : null,
                            method === "exchange" ? exchangeFor : "",
                            offerId,
                        );
                    } else {
                        const result = db.prepare(`
                            INSERT INTO wanted_offers(request_id,giver_id,method,amount,exchange_for)
                            VALUES(?,?,?,?,?)
                        `).run(
                            Number(requestId),
                            currentUser.id,
                            method,
                            method === "sale" ? amount : null,
                            method === "exchange" ? exchangeFor : "",
                        );
                        offerId = result.lastInsertRowid;
                    }
                    db.prepare(`
                        INSERT INTO wanted_messages(offer_id,sender_id,message) VALUES(?,?,?)
                    `).run(offerId, currentUser.id, message);
                    db.exec("COMMIT");
                } catch (error) {
                    db.exec("ROLLBACK");
                    throw error;
                }
                return send(res, 201, { offerId });
            }

            if (requestId && action === "status" && req.method === "POST") {
                if (!currentUser) {
                    return send(res, 401, { error: "Sign in to manage your request." });
                }
                const request = db.prepare(
                    "SELECT * FROM wanted_requests WHERE id=?",
                ).get(Number(requestId));
                if (!request) return send(res, 404, { error: "Request not found." });
                if (Number(request.requester_id) !== Number(currentUser.id)) {
                    return send(res, 403, { error: "Only the requester can change its status." });
                }
                const nextStatus = String((await body(req)).status || "");
                if (
                    !["Open", "Fulfilled", "Closed"].includes(nextStatus) ||
                    nextStatus === request.status ||
                    (nextStatus === "Open" && request.status !== "Closed") ||
                    (nextStatus !== "Open" && request.status !== "Open")
                ) {
                    return send(res, 409, { error: "That status change is not available." });
                }
                db.prepare(`
                    UPDATE wanted_requests SET status=?, updated=CURRENT_TIMESTAMP WHERE id=?
                `).run(nextStatus, Number(requestId));
                if (nextStatus !== "Open") {
                    db.prepare(`
                        UPDATE wanted_offers SET status='Declined', updated=CURRENT_TIMESTAMP
                        WHERE request_id=? AND status='Pending'
                    `).run(Number(requestId));
                }
                return send(res, 200, { status: nextStatus });
            }

            if (requestId && req.method === "PATCH" && !action) {
                if (!currentUser) {
                    return send(res, 401, { error: "Sign in to edit your request." });
                }
                const request = db.prepare(
                    "SELECT * FROM wanted_requests WHERE id=?",
                ).get(Number(requestId));
                if (!request) return send(res, 404, { error: "Request not found." });
                if (Number(request.requester_id) !== Number(currentUser.id)) {
                    return send(res, 403, { error: "Only the requester can edit this post." });
                }
                if (request.status !== "Open") {
                    return send(res, 409, { error: "Only open requests can be edited." });
                }
                const b = await body(req);
                const title = String(b.title || "").trim();
                const category = String(b.category || "").trim();
                const material = String(b.material || "").trim();
                const description = String(b.description || "").trim();
                const quantity = String(b.quantity || "").trim();
                const location = String(b.location || "").trim();
                const acceptedMethods = [...new Set(
                    (Array.isArray(b.methods) ? b.methods : [])
                        .filter((method) =>
                            ["donation", "exchange", "sale"].includes(method)
                        ),
                )];
                const budget = b.budget === "" || b.budget == null
                    ? null
                    : Number(b.budget);
                if (
                    title.length < 3 || title.length > 100 ||
                    !category || category.length > 60 ||
                    !material || material.length > 100 ||
                    description.length < 10 || description.length > 1200 ||
                    quantity.length > 120 || location.length > 100 ||
                    !acceptedMethods.length ||
                    (budget !== null &&
                        (!Number.isFinite(budget) || budget < 0 || budget > 100000)) ||
                    (budget !== null && !acceptedMethods.includes("sale"))
                ) {
                    return send(res, 400, { error: "Check the request details and accepted offer methods." });
                }
                db.exec("BEGIN IMMEDIATE");
                try {
                    db.prepare(`
                        UPDATE wanted_requests SET title=?,category=?,material=?,description=?,quantity=?,
                            location=?,methods=?,budget=?,updated=CURRENT_TIMESTAMP
                        WHERE id=?
                    `).run(
                        title,
                        category,
                        material,
                        description,
                        quantity,
                        location,
                        JSON.stringify(acceptedMethods),
                        budget,
                        Number(requestId),
                    );
                    db.prepare(`
                        UPDATE wanted_offers SET status='Declined',updated=CURRENT_TIMESTAMP
                        WHERE request_id=? AND status='Pending'
                            AND (
                                instr(?, '"' || method || '"')=0
                                OR (method='sale' AND ? IS NOT NULL AND amount>?)
                            )
                    `).run(
                        Number(requestId),
                        JSON.stringify(acceptedMethods),
                        budget,
                        budget,
                    );
                    db.exec("COMMIT");
                } catch (error) {
                    db.exec("ROLLBACK");
                    throw error;
                }
                return send(res, 200, { ok: true });
            }

            if (requestId && req.method === "DELETE" && !action) {
                if (!currentUser) {
                    return send(res, 401, { error: "Sign in to delete your request." });
                }
                const request = db.prepare(
                    "SELECT requester_id FROM wanted_requests WHERE id=?",
                ).get(Number(requestId));
                if (!request) return send(res, 404, { error: "Request not found." });
                if (Number(request.requester_id) !== Number(currentUser.id)) {
                    return send(res, 403, { error: "Only the requester can delete this post." });
                }
                db.prepare("DELETE FROM wanted_requests WHERE id=?").run(Number(requestId));
                return send(res, 200, { ok: true });
            }

            return send(res, 405, { error: "Unsupported wanted-board action." });
        }

        const offerPath = url.pathname.match(
            /^\/api\/wanted\/offers\/(\d+)(?:\/(messages|accept|decline|withdraw))?$/,
        );
        if (offerPath) {
            const [, offerId, action] = offerPath;
            const currentUser = user(req);
            if (!currentUser) {
                return send(res, 401, { error: "Sign in to continue this conversation." });
            }
            const offer = db.prepare(`
                SELECT o.*, w.requester_id, w.status request_status
                FROM wanted_offers o JOIN wanted_requests w ON w.id=o.request_id
                WHERE o.id=?
            `).get(Number(offerId));
            if (!offer) return send(res, 404, { error: "Offer not found." });
            const isRequester = Number(offer.requester_id) === Number(currentUser.id);
            const isGiver = Number(offer.giver_id) === Number(currentUser.id);
            if (!isRequester && !isGiver) {
                return send(res, 403, { error: "This conversation is private to its participants." });
            }

            if (action === "messages" && req.method === "POST") {
                if (
                    !["Pending", "Accepted"].includes(offer.status) ||
                    offer.request_status === "Closed"
                ) {
                    return send(res, 409, { error: "This conversation is closed." });
                }
                const message = String((await body(req)).message || "").trim();
                if (!message || message.length > 1000) {
                    return send(res, 400, { error: "Messages must be 1–1,000 characters." });
                }
                const result = db.prepare(`
                    INSERT INTO wanted_messages(offer_id,sender_id,message) VALUES(?,?,?)
                `).run(Number(offerId), currentUser.id, message);
                return send(res, 201, { id: result.lastInsertRowid });
            }

            if (
                action &&
                ["accept", "decline", "withdraw"].includes(action) &&
                req.method === "POST"
            ) {
                if (
                    (["accept", "decline"].includes(action) && !isRequester) ||
                    (action === "withdraw" && !isGiver)
                ) {
                    return send(res, 403, {
                        error: "Only the requester can accept or decline; only the giver can withdraw.",
                    });
                }
                if (offer.status !== "Pending" || offer.request_status !== "Open") {
                    return send(res, 409, { error: "This offer is no longer pending." });
                }

                const nextStatus = {
                    accept: "Accepted",
                    decline: "Declined",
                    withdraw: "Withdrawn",
                }[action];
                if (action === "accept") {
                    db.exec("BEGIN IMMEDIATE");
                    try {
                        db.prepare(`
                            UPDATE wanted_offers SET status='Accepted', updated=CURRENT_TIMESTAMP
                            WHERE id=? AND status='Pending'
                        `).run(Number(offerId));
                        db.prepare(`
                            UPDATE wanted_offers SET status='Declined', updated=CURRENT_TIMESTAMP
                            WHERE request_id=? AND id!=? AND status='Pending'
                        `).run(offer.request_id, Number(offerId));
                        db.prepare(`
                            UPDATE wanted_requests SET status='Fulfilled', updated=CURRENT_TIMESTAMP
                            WHERE id=? AND status='Open'
                        `).run(offer.request_id);
                        db.exec("COMMIT");
                    } catch (error) {
                        db.exec("ROLLBACK");
                        throw error;
                    }
                } else {
                    db.prepare(`
                        UPDATE wanted_offers SET status=?, updated=CURRENT_TIMESTAMP
                        WHERE id=? AND status='Pending'
                    `).run(nextStatus, Number(offerId));
                }
                return send(res, 200, { status: nextStatus });
            }
            return send(res, 405, { error: "Unsupported offer action." });
        }

        // Request a supply

        if (req.method === "POST" && url.pathname === "/api/requests") {
            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: "Sign in to request supplies.",
                });
            }

            const b = await body(req),
                listing = db.prepare(
                    "SELECT * FROM listings WHERE id=?",
                ).get(Number(b.listingId));

            if (!listing) {
                return send(res, 404, {
                    error: "This listing is no longer available.",
                });
            }

            if (listing.owner_id === u.id) {
                return send(res, 400, {
                    error: "You cannot request your own listing.",
                });
            }

            if (listing.availability !== "available") {
                return send(res, 409, {
                    error: "This supply is no longer available.",
                });
            }

            try {
                const result = db.prepare(`
                    INSERT INTO requests(listing_id,requester_id,message)
                    VALUES(?,?,?)
                `).run(
                    listing.id,
                    u.id,
                    String(b.message || "").slice(0, 500),
                );

                return send(res, 201, {
                    id: result.lastInsertRowid,
                    status: "Pending",
                });
            } catch {
                return send(res, 409, {
                    error: "You already requested this supply.",
                });
            }
        }

        // Manage supply requests

        if (url.pathname.startsWith("/api/requests")) {
            const u = user(req);

            if (!u) {
                return send(res, 401, {
                    error: "Sign in to view requests.",
                });
            }

            const m = url.pathname.match(
                /^\/api\/requests\/(\d+)\/(accept|decline|cancel|complete)$/,
            );

            // Get requests

            if (req.method === "GET") {
                const rows = db.prepare(`
                    SELECT
                        r.*,
                        l.title,
                        l.owner_id,
                        l.availability,
                        requester_user.name requester,
                        owner_user.name owner,
                        l.location
                    FROM requests r
                    JOIN listings l ON l.id = r.listing_id
                    JOIN users requester_user ON requester_user.id = r.requester_id
                    JOIN users owner_user ON owner_user.id = l.owner_id
                    WHERE l.owner_id = ? OR r.requester_id = ?
                    ORDER BY r.created DESC
                `).all(u.id, u.id);

                return send(res, 200, {
                    requests: rows,
                });
            }

            // Handle request actions

            if (m && req.method === "POST") {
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
                        error: "Request not found.",
                    });
                }

                const action = m[2];

                if (
                    (action === "cancel" && r.requester_id !== u.id) ||
                    (
                        ["accept", "decline", "complete"].includes(action) &&
                        r.owner_id !== u.id
                    )
                ) {
                    return send(res, 403, {
                        error: "Only the relevant requester or listing owner can do that.",
                    });
                }

                const states = {
                    accept: ["Pending", "Accepted"],
                    decline: ["Pending", "Declined"],
                    cancel: ["Pending", "Cancelled"],
                    complete: ["Accepted", "Completed"],
                };

                const [from, to] = states[action];

                if (r.status !== from) {
                    return send(res, 409, {
                        error: "This request can no longer be changed.",
                    });
                }

                db.prepare("UPDATE requests SET status=? WHERE id=?")
                    .run(to, r.id);

                if (action === "accept") {
                    db.prepare(`
                        UPDATE listings
                        SET availability='Reserved'
                        WHERE id=?
                    `).run(r.listing_id);
                }

                if (
                    action === "decline" ||
                    action === "cancel" ||
                    action === "complete"
                ) {
                    db.prepare(`
                        UPDATE listings
                        SET availability='Available'
                        WHERE id=? AND availability='Reserved'
                    `).run(r.listing_id);
                }

                if (action === "complete") {
                    db.prepare(`
                        UPDATE listings
                        SET availability='Claimed'
                        WHERE id=?
                    `).run(r.listing_id);
                }

                return send(res, 200, {
                    status: to,
                });
            }
        }

        // Password recovery

        if (req.method === "POST" && url.pathname === "/api/recovery") {
            const b = await body(req),
                email = String(b.email || "").trim().toLowerCase(),
                u = db.prepare(
                    "SELECT id FROM users WHERE email=?",
                ).get(email);

            if (u) {
                const token = crypto.randomBytes(24).toString("hex");

                db.prepare("INSERT OR REPLACE INTO recovery VALUES(?,?,?)")
                    .run(
                        email,
                        hash(token),
                        Date.now() + 900000,
                    );

                console.log(
                    `Password recovery token for ${email}: ${token} (15 minutes)`,
                );
            }

            return send(res, 200, {
                message: "If that email belongs to an account, recovery instructions will be sent.",
            });
        }

        // Reset password

        if (req.method === "POST" && url.pathname === "/api/recovery/reset") {
            const b = await body(req),
                email = String(b.email || "").trim().toLowerCase(),
                row = db.prepare(
                    "SELECT * FROM recovery WHERE email=? AND expires>?",
                ).get(email, Date.now());

            if (
                !row ||
                hash(String(b.token || "")) !== row.token ||
                String(b.password || "").length < 10
            ) {
                return send(res, 400, {
                    error:
                        "The recovery link is invalid or expired, or the new password is too short.",
                });
            }

            const salt = crypto.randomBytes(16).toString("hex");

            db.prepare("UPDATE users SET pass=? WHERE email=?")
                .run(
                    salt + ":" + crypto.scryptSync(b.password, salt, 64).toString("hex"),
                    email,
                );

            db.prepare("DELETE FROM recovery WHERE email=?")
                .run(email);

            db.prepare(`
                DELETE FROM sessions
                WHERE user_id=(
                    SELECT id FROM users WHERE email=?
                )
            `).run(email);

            return send(res, 200, {
                ok: true,
            });
        }

        // Projects discovery, details, and community actions
        const projectPath = url.pathname.replace(/\/+$/, "").match(
            /^\/api\/projects(?:\/(\d+))?(?:\/(like|save|comments|report))?$/,
        );
        if (projectPath) {
            const [, projectId, action] = projectPath;
            const currentUser = user(req);
            const validProjectImage = (value) =>
                /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(
                    String(value || ""),
                );
            const projectCategories = [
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
            const serializeProject = (row) =>
                row && ({
                    ...row,
                    gallery: JSON.parse(row.gallery || "[]"),
                    materials: JSON.parse(row.materials || "[]"),
                    tools: JSON.parse(row.tools || "[]"),
                    substitutions: JSON.parse(row.substitutions || "[]"),
                    steps: JSON.parse(row.steps || "[]"),
                    isLiked: currentUser
                        ? Boolean(
                            db.prepare(
                                "SELECT 1 FROM project_likes WHERE project_id=? AND user_id=?",
                            ).get(row.id, currentUser.id),
                        )
                        : false,
                    isSaved: currentUser
                        ? Boolean(
                            db.prepare(
                                "SELECT 1 FROM project_saves WHERE project_id=? AND user_id=?",
                            ).get(row.id, currentUser.id),
                        )
                        : false,
                });
            const projectById = (id) =>
                db.prepare(`
                SELECT p.*, (SELECT COUNT(*) FROM project_likes WHERE project_id=p.id) likes,
                       (SELECT COUNT(*) FROM project_saves WHERE project_id=p.id) saves,
                       (SELECT COUNT(*) FROM project_comments WHERE project_id=p.id) comments
                FROM projects p WHERE p.id=?
            `).get(Number(id));
            const requiredUser = () => {
                if (currentUser) return false;
                send(res, 401, { error: "Sign in to continue." });
                return true;
            };

            if (req.method === "GET" && !projectId) {
                const limit = Math.min(
                    60,
                    Math.max(1, Number(url.searchParams.get("limit")) || 36),
                );
                const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
                const search = `%${String(url.searchParams.get("q") || "").trim().slice(0, 100)}%`;
                const material = `%${
                    String(url.searchParams.get("material") || "").trim().slice(0, 80)
                }%`;
                const category = url.searchParams.get("category") || "";
                const difficulty = url.searchParams.get("difficulty") || "";
                const minMinutes = Number(url.searchParams.get("minMinutes")) || 0;
                const maxMinutes = Number(url.searchParams.get("maxMinutes")) || 0;
                const sort = url.searchParams.get("sort") || "recent";
                const order = sort === "popular"
                    ? "likes DESC, p.created DESC"
                    : sort === "easy"
                    ? "CASE p.difficulty WHEN 'Beginner' THEN 0 WHEN 'Intermediate' THEN 1 ELSE 2 END, p.created DESC"
                    : "p.created DESC";
                const rows = db.prepare(
                    `SELECT p.id,p.creator_id,p.creator_name,p.title,p.description,p.category,p.difficulty,p.minutes,p.cover_image,p.materials,p.demo,p.created,p.updated,(SELECT COUNT(*) FROM project_likes WHERE project_id=p.id) likes,(SELECT COUNT(*) FROM project_saves WHERE project_id=p.id) saves,(SELECT COUNT(*) FROM project_comments WHERE project_id=p.id) comments FROM projects p WHERE (p.title LIKE ? OR p.description LIKE ? OR p.category LIKE ? OR p.materials LIKE ?) AND (?='' OR p.category=?) AND (?='' OR p.difficulty=?) AND (?=0 OR p.minutes>=?) AND (?=0 OR p.minutes<=?) AND (?='%%' OR p.materials LIKE ?) ORDER BY ${order} LIMIT ? OFFSET ?`,
                ).all(
                    search,
                    search,
                    search,
                    search,
                    category,
                    category,
                    difficulty,
                    difficulty,
                    minMinutes,
                    minMinutes,
                    maxMinutes,
                    maxMinutes,
                    material,
                    material,
                    limit + 1,
                    offset,
                );
                const hasMore = rows.length > limit;
                if (hasMore) rows.pop();
                return send(res, 200, { projects: rows.map(serializeProject), hasMore });
            }

            if (req.method === "POST" && !projectId) {
                if (requiredUser()) return;
                const b = await body(req);
                const validSteps = Array.isArray(b.steps)
                    ? b.steps.filter((x) => x && String(x.text || "").trim()).slice(0, 40)
                    : [];
                const materials = Array.isArray(b.materials)
                    ? b.materials.filter((x) => x && String(x.name || "").trim()).slice(0, 30)
                    : [];
                if (
                    !String(b.title || "").trim() || !String(b.description || "").trim() ||
                    !projectCategories.includes(b.category) ||
                    !["Beginner", "Intermediate", "Advanced"].includes(b.difficulty) ||
                    !Number.isInteger(Number(b.minutes)) || Number(b.minutes) < 1 ||
                    !validProjectImage(b.coverImage) || !materials.length || validSteps.length < 3
                ) {
                    return send(res, 400, {
                        error:
                            "Add a title, description, craft, difficulty, time, cover photo, materials, and at least three complete steps.",
                    });
                }
                const images = [
                    b.coverImage,
                    ...(Array.isArray(b.gallery) ? b.gallery : []),
                    ...validSteps.map((x) => x.image || ""),
                ].filter(Boolean);
                if (
                    images.some((x) => !validProjectImage(x) || String(x).length > 1800000) ||
                    images.length > 9
                ) {
                    return send(res, 400, {
                        error:
                            "Project photos must be images under about 1.3 MB each, with no more than 9 photos total.",
                    });
                }
                const result = db.prepare(
                    "INSERT INTO projects(creator_id,creator_name,title,description,category,difficulty,minutes,cover_image,gallery,materials,tools,substitutions,steps) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
                ).run(
                    currentUser.id,
                    currentUser.name,
                    String(b.title).trim().slice(0, 100),
                    String(b.description).trim().slice(0, 1500),
                    String(b.category).slice(0, 50),
                    b.difficulty,
                    Number(b.minutes),
                    b.coverImage,
                    JSON.stringify((Array.isArray(b.gallery) ? b.gallery : []).slice(0, 5)),
                    JSON.stringify(materials),
                    JSON.stringify(
                        (Array.isArray(b.tools) ? b.tools : []).filter((x) => String(x).trim())
                            .slice(0, 20),
                    ),
                    JSON.stringify(
                        (Array.isArray(b.substitutions) ? b.substitutions : []).filter((x) =>
                            String(x).trim()
                        ).slice(0, 20),
                    ),
                    JSON.stringify(validSteps),
                );
                return send(res, 201, {
                    project: serializeProject(projectById(result.lastInsertRowid)),
                });
            }

            if (projectId && req.method === "GET" && !action) {
                const row = projectById(projectId);
                return row
                    ? send(res, 200, { project: serializeProject(row) })
                    : send(res, 404, { error: "Project not found." });
            }
            if (projectId && action === "comments" && req.method === "GET") {
                if (!projectById(projectId)) return send(res, 404, { error: "Project not found." });
                const comments = db.prepare(
                    "SELECT c.id,c.message,c.created,u.name creator FROM project_comments c JOIN users u ON u.id=c.user_id WHERE c.project_id=? ORDER BY c.created DESC LIMIT 100",
                ).all(Number(projectId));
                return send(res, 200, { comments });
            }
            if (projectId && action === "comments" && req.method === "POST") {
                if (requiredUser()) return;
                const b = await body(req), message = String(b.message || "").trim();
                if (!message || message.length > 1000) {
                    return send(res, 400, { error: "Write a comment under 1,000 characters." });
                }
                if (!projectById(projectId)) return send(res, 404, { error: "Project not found." });
                db.prepare("INSERT INTO project_comments(project_id,user_id,message) VALUES(?,?,?)")
                    .run(Number(projectId), currentUser.id, message);
                return send(res, 201, { ok: true });
            }
            if (projectId && ["like", "save"].includes(action) && req.method === "POST") {
                if (requiredUser()) return;
                const row = projectById(projectId);
                if (!row) return send(res, 404, { error: "Project not found." });
                const table = action === "like" ? "project_likes" : "project_saves";
                const found = db.prepare(`SELECT 1 FROM ${table} WHERE project_id=? AND user_id=?`)
                    .get(Number(projectId), currentUser.id);
                if (found) {
                    db.prepare(`DELETE FROM ${table} WHERE project_id=? AND user_id=?`).run(
                        Number(projectId),
                        currentUser.id,
                    );
                } else {db.prepare(`INSERT INTO ${table}(project_id,user_id) VALUES(?,?)`).run(
                        Number(projectId),
                        currentUser.id,
                    );}
                return send(res, 200, { active: !found });
            }
            if (projectId && action === "report" && req.method === "POST") {
                if (requiredUser()) return;
                const b = await body(req), reason = String(b.reason || "").trim();
                if (!reason) return send(res, 400, { error: "Choose a reason for the report." });
                if (!projectById(projectId)) return send(res, 404, { error: "Project not found." });
                db.prepare(
                    "INSERT OR REPLACE INTO project_reports(project_id,user_id,reason) VALUES(?,?,?)",
                ).run(Number(projectId), currentUser.id, reason.slice(0, 500));
                return send(res, 201, { ok: true });
            }
            if (projectId && req.method === "PATCH" && !action) {
                if (requiredUser()) return;
                const row = projectById(projectId);
                if (!row) return send(res, 404, { error: "Project not found." });
                if (row.creator_id !== currentUser.id) {
                    return send(res, 403, {
                        error: "Only the project creator can edit this project.",
                    });
                }
                const b = await body(req);
                const validSteps = Array.isArray(b.steps)
                    ? b.steps.filter((x) => x && String(x.text || "").trim()).slice(0, 40)
                    : [];
                const materials = Array.isArray(b.materials)
                    ? b.materials.filter((x) => x && String(x.name || "").trim()).slice(0, 30)
                    : [];
                if (
                    !String(b.title || "").trim() || !String(b.description || "").trim() ||
                    !projectCategories.includes(b.category) ||
                    !["Beginner", "Intermediate", "Advanced"].includes(b.difficulty) ||
                    !Number.isInteger(Number(b.minutes)) || Number(b.minutes) < 1 ||
                    !validProjectImage(b.coverImage) || !materials.length || validSteps.length < 3
                ) {
                    return send(res, 400, {
                        error:
                            "Complete the title, description, craft, difficulty, time, cover photo, materials, and at least three steps.",
                    });
                }
                const images = [
                    b.coverImage,
                    ...(Array.isArray(b.gallery) ? b.gallery : []),
                    ...validSteps.map((x) => x.image || ""),
                ].filter(Boolean);
                if (
                    images.some((x) => !validProjectImage(x) || String(x).length > 1800000) ||
                    images.length > 9
                ) {
                    return send(res, 400, {
                        error:
                            "Project photos must be images under about 1.3 MB each, with no more than 9 photos total.",
                    });
                }
                db.prepare(
                    "UPDATE projects SET title=?,description=?,category=?,difficulty=?,minutes=?,cover_image=?,gallery=?,materials=?,tools=?,substitutions=?,steps=?,updated=CURRENT_TIMESTAMP WHERE id=?",
                ).run(
                    String(b.title).trim().slice(0, 100),
                    String(b.description).trim().slice(0, 1500),
                    String(b.category).slice(0, 50),
                    b.difficulty,
                    Number(b.minutes),
                    b.coverImage,
                    JSON.stringify((Array.isArray(b.gallery) ? b.gallery : []).slice(0, 5)),
                    JSON.stringify(materials),
                    JSON.stringify(
                        (Array.isArray(b.tools) ? b.tools : []).filter((x) => String(x).trim())
                            .slice(0, 20),
                    ),
                    JSON.stringify(
                        (Array.isArray(b.substitutions) ? b.substitutions : []).filter((x) =>
                            String(x).trim()
                        ).slice(0, 20),
                    ),
                    JSON.stringify(validSteps),
                    Number(projectId),
                );
                return send(res, 200, { project: serializeProject(projectById(projectId)) });
            }
            if (projectId && req.method === "DELETE" && !action) {
                if (requiredUser()) return;
                const row = projectById(projectId);
                if (!row) return send(res, 404, { error: "Project not found." });
                if (row.creator_id !== currentUser.id) {
                    return send(res, 403, {
                        error: "Only the project creator can delete this project.",
                    });
                }
                db.prepare("DELETE FROM projects WHERE id=?").run(Number(projectId));
                return send(res, 200, { ok: true });
            }
            return send(res, 405, { error: "Unsupported project action." });
        }

        if (req.method === "GET" && url.pathname === "/api/my-projects") {
            const currentUser = user(req);
            if (!currentUser) return send(res, 401, { error: "Sign in to view your projects." });
            const rows = db.prepare(
                "SELECT p.id,p.creator_id,p.creator_name,p.title,p.description,p.category,p.difficulty,p.minutes,p.cover_image,p.demo,p.created,p.updated,(SELECT COUNT(*) FROM project_likes WHERE project_id=p.id) likes,(SELECT COUNT(*) FROM project_saves WHERE project_id=p.id) saves,(SELECT COUNT(*) FROM project_comments WHERE project_id=p.id) comments FROM projects p WHERE p.creator_id=? ORDER BY p.updated DESC",
            ).all(currentUser.id);
            return send(res, 200, { projects: rows });
        }

        // Handle unknown API endpoints

        if (url.pathname.startsWith("/api/")) {
            return send(res, 404, {
                error: "Unknown endpoint.",
            });
        }

        // Protect listing creation at the server as well as in the page.
        const protectedPages = [
            "/listing.html",
            "/inbox.html",
            "/my-listings.html",
            "/project-form.html",
            "/my-projects.html",
        ];
        if (req.method === "GET" && protectedPages.includes(url.pathname) && !user(req)) {
            const next = `${path.basename(url.pathname)}${url.search}`;
            res.writeHead(302, {
                location: `/signin.html?next=${encodeURIComponent(next)}`,
                "cache-control": "no-store",
            });
            return res.end();
        }

        // Serve website files

        const publicRoot = path.join(__dirname, "public");
        const requestedPath = url.pathname === "/"
            ? "index.html"
            : decodeURIComponent(url.pathname.slice(1));
        const file = path.resolve(publicRoot, requestedPath);

        if (
            file !== publicRoot &&
            !file.startsWith(publicRoot + path.sep)
        ) {
            return send(res, 403, {
                error: "Forbidden",
            });
        }

        fs.readFile(file, (e, data) => {
            if (e) {
                return send(res, 404, {
                    error: "Not found",
                });
            }

            const type = {
                ".html": "text/html; charset=utf-8",
                ".css": "text/css; charset=utf-8",
                ".js": "text/javascript; charset=utf-8",
                ".svg": "image/svg+xml",
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".webp": "image/webp",
            }[path.extname(file)] || "application/octet-stream";

            res.writeHead(200, {
                "content-type": type,
            });

            res.end(data);
        });
    } catch (e) {
        send(res, 500, {
            error: "The request could not be completed.",
        });

        console.error(e);
    }
});

server.listen(
    process.env.PORT || 4173,
    () =>
        console.log(
            `Craft Commons running at http://localhost:${process.env.PORT || 4173}`,
        ),
);
