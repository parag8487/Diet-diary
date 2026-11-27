// Guest accounts and admin access.
//
// - Guests: one click creates a private account seeded with a sample week of meals, so visitors
//   (e.g. recruiters) can explore without registering. Guests are removed after GUEST_TTL_HOURS.
// - Admin: the real admin signs in with ADMIN_USERNAME / ADMIN_PASSWORD (environment variables).
//   The "demo admin" can browse the admin dashboard but may only delete guest accounts.
//   Both receive a signed, expiring token that the admin endpoints check on the server.
const crypto = require('crypto');

const GUEST_TTL_HOURS = 24;
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

// Prefer an explicit secret; otherwise derive a stable one from the database credentials, which are
// identical on every serverless instance and never sent to the browser. With neither set (local
// development without a database), fall back to a random per-process secret.
function tokenSecret() {
    if (process.env.ADMIN_TOKEN_SECRET) return process.env.ADMIN_TOKEN_SECRET;
    if (process.env.DB_PASSWORD) {
        return crypto.createHash('sha256').update(`dietdiary-admin:${process.env.DB_PASSWORD}`).digest('hex');
    }
    return crypto.randomBytes(32).toString('hex');
}
const TOKEN_SECRET = tokenSecret();

const sign = (body) => crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url');

function issueAdminToken(role) {
    const body = `${role}.${Date.now() + TOKEN_TTL_MS}`;
    return `${body}.${sign(body)}`;
}

function verifyAdminToken(token) {
    if (typeof token !== 'string') return null;
    const [role, expires, signature] = token.split('.');
    if (!role || !expires || !signature) return null;
    const expected = Buffer.from(sign(`${role}.${expires}`));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
    if (Number(expires) < Date.now()) return null;
    return role === 'admin' || role === 'demo' ? role : null;
}

function requireAdmin(req, res, next) {
    const role = verifyAdminToken(req.get('X-Admin-Token'));
    if (!role) return res.status(401).json({ success: false, message: 'Admin sign-in required.' });
    req.adminRole = role;
    next();
}

function safeEqual(a, b) {
    const x = Buffer.from(String(a));
    const y = Buffer.from(String(b));
    return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// A balanced sample week built from foods in data/foods.json (quantities in grams).
const SAMPLE_WEEK = {
    Monday: ['Vegetable Omelette', 'Grilled Chicken Salad', 'Lentil Soup'],
    Tuesday: ['Yogurt Parfait', 'Quinoa Salad', 'Paneer Butter Masala'],
    Wednesday: ['Avocado Toast', 'Chicken Tikka Masala', 'Vegetable Stir Fry'],
    Thursday: ['Berry Smoothie', 'Veggie Wrap', 'Masala Dosa'],
    Friday: ['Fluffy Pancakes', 'Biryani', 'Lentil Soup'],
    Saturday: ['Breakfast Burrito', 'Sushi Roll', 'Steak and Potatoes'],
    Sunday: ['Chia Pudding', 'Falafel Wrap', 'Grilled Chicken Salad'],
};

function sampleMeals(foods) {
    const byTitle = Object.fromEntries(foods.map((f) => [f.title, f]));
    return Object.entries(SAMPLE_WEEK).map(([day, [breakfast, lunch, dinner]]) => {
        const meals = {
            breakfast: { name: breakfast, quantity: 100 },
            lunch: { name: lunch, quantity: 100 },
            dinner: { name: dinner, quantity: 100 },
        };
        const sum = (key) =>
            Object.values(meals).reduce((t, m) => t + (parseFloat(byTitle[m.name]?.[key]) || 0) * (m.quantity / 100), 0);
        return { day, data: { meals, totalCalories: Math.round(sum('calories')), totalProtein: Math.round(sum('protein')) } };
    });
}

function registerAccessRoutes(app, pool, readFoods) {
    const db = pool.promise();

    app.post('/guest-login', async (req, res) => {
        try {
            // Remove guests whose 24 hours are up, with their meal data.
            const expired = `SELECT username FROM customers WHERE username LIKE 'guest\\_%' AND last_login < NOW() - INTERVAL ${GUEST_TTL_HOURS} HOUR`;
            await db.query(`DELETE FROM meals WHERE username IN (SELECT username FROM (${expired}) AS e)`);
            await db.query(`DELETE FROM customers WHERE username IN (SELECT username FROM (${expired}) AS e)`);

            const username = `guest_${crypto.randomBytes(3).toString('hex')}`;
            // Random password nobody knows: the account is only reachable through this button.
            await db.query('INSERT INTO customers (username, password, last_login) VALUES (?, ?, NOW())', [
                username,
                crypto.randomBytes(24).toString('hex'),
            ]);
            const foods = await readFoods().catch(() => []);
            for (const { day, data } of sampleMeals(foods)) {
                await db.query('INSERT INTO meals (username, day, data) VALUES (?, ?, ?)', [username, day, JSON.stringify(data)]);
            }
            res.json({ success: true, username });
        } catch (err) {
            console.error('Guest login failed:', err);
            res.status(500).json({ success: false, message: 'Guest access is unavailable right now. Please try again.' });
        }
    });

    app.post('/admin-login', (req, res) => {
        const { username, password } = req.body || {};
        if (!process.env.ADMIN_PASSWORD) {
            return res.status(503).json({ success: false, message: 'Admin login is not configured. Use the demo admin instead.' });
        }
        const ok = safeEqual(username, process.env.ADMIN_USERNAME || 'admin') && safeEqual(password, process.env.ADMIN_PASSWORD);
        if (!ok) return res.status(401).json({ success: false, message: 'Invalid admin username or password.' });
        res.json({ success: true, role: 'admin', token: issueAdminToken('admin') });
    });

    app.post('/admin-demo', (req, res) => {
        res.json({ success: true, role: 'demo', token: issueAdminToken('demo') });
    });
}

module.exports = { registerAccessRoutes, requireAdmin };
