const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
require("dotenv").config();

const db = require("./db");

// Nodemailer transporter configured via environment variables:
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

transporter.verify()
    .then(() => console.log("✅ SMTP ready"))
    .catch(err => console.log("⚠️ SMTP verify failed:", err && err.message));

const path = require('path');
const app = express();

app.use(cors());
app.use(express.json());

/* ---------------- REGISTER ---------------- */
app.post("/register", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).send("Missing fields");
    }

    const hash = await bcrypt.hash(password, 10);

    db.query(
        "INSERT INTO users (email, password) VALUES (?, ?)",
        [email, hash],
        (err) => {
            if (err) return res.status(500).send("User already exists");
            res.send("User registered");
        }
    );
});

/* ---------------- LOGIN ---------------- */
app.post("/login", (req, res) => {
    const { email, password } = req.body;

    db.query("SELECT * FROM users WHERE email=?", [email], async (err, result) => {
        if (err) return res.status(500).send("Server error");

        if (result.length === 0) return res.status(404).send("User not found");

        const user = result[0];

        const match = await bcrypt.compare(password, user.password);

        if (!match) return res.status(401).send("Wrong password");

        res.send("Login successful");
    });
});

/* ---------------- MENU (DYNAMIC) ---------------- */
app.get("/menu", (req, res) => {
    db.query("SELECT * FROM menu_items", (err, result) => {
        if (err) return res.status(500).send("Error fetching menu");
        res.json(result);
    });
});

/* ---------------- ORDER ---------------- */
app.post("/order", (req, res) => {
    const { email, items } = req.body;

    if (!email || !items || items.length === 0) {
        return res.status(400).send("Invalid order");
    }

    db.query(
        "INSERT INTO orders (email, items, status) VALUES (?, ?, ?)",
        [email, JSON.stringify(items), "preparing"],
        (err, result) => {
                    if (err) {
                        console.error("DB insert error:", err && err.message ? err.message : err);
                        return res.status(500).send("Order failed");
                    }

                    const orderId = result && result.insertId ? result.insertId : null;

            // Build a professional HTML receipt
            const html = `
                <div style="font-family: Arial, sans-serif; color:#333;">
                    <h2 style="color:#d0b200;">FoodMunch - Order Confirmation</h2>
                    <p>Hi there 👋,</p>
                    <p>Thanks for your order. Your order <strong>#${orderId || 'N/A'}</strong> is confirmed and is being prepared.</p>
                    <h3>Order details</h3>
                    <ul>
                        ${items.map(i => `<li>${i.name} — ₹${i.price}</li>`).join('')}
                    </ul>
                    <p><strong>Estimated delivery:</strong> 30-40 minutes</p>
                    <p style="margin-top:18px;"><img src="https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=60" alt="delivery" style="width:100%;max-width:600px;border-radius:8px;"/></p>
                    <p style="color:#888;margin-top:12px;">If you have questions, reply to this email or contact our support.</p>
                    <p style="color:#999;font-size:12px;">FoodMunch — Delivering tasty food</p>
                </div>
            `;

            const mailOptions = {
                from: process.env.FROM_EMAIL || 'no-reply@foodmunch.com',
                to: email,
                subject: `Your FoodMunch order #${orderId || ''} is confirmed`,
                html
            };

            transporter.sendMail(mailOptions, (mailErr, info) => {
                if (mailErr) {
                    console.error("Email send error:", mailErr && mailErr.message);
                    // still return success for order creation but report email issue
                    return res.json({ message: "Order placed successfully 🚀 (email failed to send)", orderId });
                }

                return res.json({ message: "Order placed successfully 🚀 (confirmation emailed)", orderId });
            });
        }
    );
});

// Spoonacular proxy endpoint
const https = require('https');

app.get('/api/spoonacular/recipes', (req, res) => {
    const apiKey = process.env.SPOONACULAR_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'SPOONACULAR_API_KEY not set' });

    const q = encodeURIComponent(req.query.q || 'popular');
    const number = req.query.number || 8;
    const path = `/recipes/complexSearch?query=${q}&number=${number}&addRecipeInformation=true&apiKey=${apiKey}`;

    const options = {
        hostname: 'api.spoonacular.com',
        path,
        method: 'GET'
    };

    const r = https.request(options, (resp) => {
        let data = '';
        resp.on('data', chunk => data += chunk);
        resp.on('end', () => {
            try {
                const json = JSON.parse(data);
                res.json(json);
            } catch (e) {
                console.error('Invalid JSON from spoonacular', e);
                res.status(502).json({ error: 'Invalid response from Spoonacular' });
            }
        });
    });

    r.on('error', (e) => {
        console.error('Spoonacular request error', e);
        res.status(502).json({ error: 'Spoonacular request failed' });
    });

    r.end();
});

/* ---------------- SERVER ---------------- */
const port = process.env.PORT || 5000;
app.listen(port, () => {
    const frontendFile = path.resolve(__dirname, '..', 'frontend', 'menu.html');
    console.log(`🚀 Server running: http://localhost:${port}`);
    console.log(`📡 API root: http://localhost:${port}/`);
    console.log(`🖥️ Open frontend (file): file://${frontendFile}`);
});