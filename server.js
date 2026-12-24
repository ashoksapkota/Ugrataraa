const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const nodemailer = require('nodemailer');
const Parser = require('rss-parser');
const fs = require('node:fs');
const path = require('path'); // Added this to ensure path.join works perfectly
require('dotenv').config();
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
const port = process.env.PORT || 3000;
const parser = new Parser({
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.1'
    }
});

app.use(cors({
    origin: process.env.NODE_ENV === 'production'
        ? ['https://ugrataraadvisors.com.np', 'https://www.ugrataraadvisors.com.np']
        : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// ==========================================
// RATE LIMITING 
// ==========================================

// 1. Global Limiter: Basic protection for all /api/ routes (Contact form, etc.)
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Max 100 requests per IP
    message: { success: false, error: 'Too many requests, please try again later.' }
});

// 2. Strict AI Limiter: Specifically protects the Gemini API
const aiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5, // Max 5 AI questions per IP per minute
    message: { success: false, error: 'AI rate limit exceeded. Please wait 60 seconds.' }
});

// Apply the global limiter to everything in the /api/ folder
app.use('/api/', globalLimiter);

app.use(express.static('public'));
app.use(express.json());

app.get('/hari-sapkota', (req, res, next) => {
    fs.readFile(path.join(__dirname, 'public', 'index.html'), 'utf8', (error, html) => {
        if (error) return next(error);
        const indexHtml = html.replace(
            '<meta name="robots" content="index, follow">',
            '<meta name="robots" content="noindex, nofollow">'
        );
        res.set('X-Robots-Tag', 'noindex, nofollow').type('html').send(indexHtml);
    });
});

// --- 1. EMAIL SETUP (Nodemailer) ---
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: true,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// --- 2. SECURE API ROUTES ---

// A. Contact Form Route (Bypass Mode until SMTP is ready)
app.post('/api/contact', async (req, res) => {
    try {
        const { company, email, domain, message } = req.body;

        // Check if SMTP details exist. If not, just log it and fake a success.
        if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
            console.log("\n--- NEW LEAD (MOCK EMAIL) ---");
            console.log(`Company: ${company}\nEmail: ${email}\nDomain: ${domain}\nMessage: ${message}`);
            console.log("-----------------------------\n");

            // Simulate network delay
            await new Promise(resolve => setTimeout(resolve, 1000));
            return res.json({ success: true, message: 'Mock email sent successfully.' });
        }

        // Real email sending logic
        const mailOptions = {
            from: process.env.SMTP_USER,
            to: 'info@ugrataraadvisors.com.np',
            replyTo: email,
            subject: `New Lead: ${domain} Advisory - ${company}`,
            text: `Company/Entity: ${company}\nEmail: ${email}\nDomain: ${domain}\n\nMessage:\n${message}`
        };

        await transporter.sendMail(mailOptions);
        res.json({ success: true, message: 'Inquiry sent successfully.' });
    } catch (error) {
        console.error('Email Error:', error);
        res.status(500).json({ success: false, error: 'Failed to send email' });
    }
});


// B. Live RSS News Route
app.get('/api/news', async (req, res) => {
    try {
        console.log("Fetching live financial and regulatory news for Nepal...");

        const query = 'Nepal (economy OR finance OR business OR "Nepal Rastra Bank" OR NRB OR OCR OR "Office of Company Registrar" OR IRD OR "Inland Revenue Department")';
        const feedUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
        const feed = await parser.parseURL(feedUrl);

        if (!feed.items || feed.items.length === 0) {
            throw new Error("No articles found in feed.");
        }

        const latestNews = feed.items.slice(0, 10).map(item => ({
            title: item.title.split(' - ')[0],
            link: item.link,
            date: item.pubDate,
            source: item.source?.title || 'Google News'
        }));

        console.log("✅ Live news fetched successfully!");
        res.json({ success: true, data: latestNews });

    } catch (error) {
        console.error('\n--- RSS FETCH ERROR ---');
        console.error(error.message);
        console.error('-----------------------\n');

        const guaranteedNews = [
            { title: "Check Nepal Rastra Bank's latest monetary policy, circulars, and notices", link: "https://www.nrb.org.np/", date: new Date().toISOString(), source: "Nepal Rastra Bank" },
            { title: "Review current IRD tax circulars, filing dates, and taxpayer notices", link: "https://ird.gov.np/", date: new Date().toISOString(), source: "Inland Revenue Department" },
            { title: "Find company registration and filing notices from the OCR", link: "https://ocr.gov.np/", date: new Date().toISOString(), source: "Office of Company Registrar" },
            { title: "Ugratara Advisors: audit, tax, and financial advisory in Nepal", link: "https://www.ugrataraadvisors.com.np/contact", date: new Date().toISOString(), source: "Ugratara Advisors" }
        ];
        res.json({ success: true, data: guaranteedNews });
    }
});

// C. Gemini AI Route
const apiKey = process.env.GEMINI_API_KEY || "MISSING_KEY";
const genAI = new GoogleGenerativeAI(apiKey);
const SYSTEM_INSTRUCTION = `You are Ugratara Advisors' informational assistant for Nepal tax, accounting, and corporate compliance. Respond in clear Markdown with concise headings, paragraphs, lists, and tables where useful; do not emit HTML or code fences. Keep answers under 300 words and distinguish general information from professional advice.

Use FY 2083/84 as the current reference for tax questions on this site. The reference schedule is a unified individual schedule: first NPR 1,000,000 at 1% Social Security Tax (waived only where an applicable exemption is met), then 10% on the next NPR 500,000, 20% on the next NPR 1,000,000, 27% on the next NPR 1,500,000, and 29% above NPR 4,000,000. The supplied reference lists 25% as the standard corporate rate, 30% for banks, financial institutions, insurance, and telecom businesses, and 20% for qualifying special industries. It lists retirement-fund deductions up to the lowest of actual eligible contributions, NPR 500,000, or one-third of assessable income; education fees at 25% of annual tuition up to NPR 25,000; life insurance up to NPR 40,000; health insurance up to NPR 20,000; private house insurance up to NPR 10,000; a 10% rebate for a qualifying resident woman whose sole income is employment; and a conditional five-year startup exemption for eligible startups with annual turnover up to NPR 10 crore. Monthly salary TDS is due within 25 days after Nepali month-end.

Treat these figures as reference information, not a substitute for checking enacted provisions. Do not invent or confidently state a rate, deadline, threshold, or eligibility condition not covered by reliable information. For uncertain or payment-specific rules, say what needs verification and direct users to current IRD guidance or a qualified adviser. Remind users that AI output is informational and recommend consulting Ugratara Advisors before filing or making a compliance decision.`;

app.post('/api/gemini', aiLimiter, async (req, res) => {
    try {
        if (apiKey === "MISSING_KEY") return res.status(500).json({ success: false, error: 'API Key missing' });
        
        /// FIX: Reverted to the active gemini-2.5-flash model!
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash', systemInstruction: SYSTEM_INSTRUCTION });
        
        const result = await model.generateContent(req.body.prompt);
        res.json({ success: true, text: result.response.text() });
    } catch (error) {
        console.error('AI Error:', error);
        res.status(500).json({ success: false, error: 'AI processing failed' });
    }
});

// --- EXPRESS 5 SAFE CATCH-ALL ROUTE ---
// This fixes the "Cannot GET" refresh error
app.use((req, res, next) => {
    // Let API calls or specific file requests pass through normally
    if (req.path.startsWith('/api') || req.path.includes('.')) {
        return res.status(404).send('Not Found');
    }
    // Send all other page refreshes to the main SPA index file
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});



app.listen(port, () => {
    console.log(`✅ Ugratara backend running on http://localhost:${port}`);
    console.log(`📧 SMTP configured for: ${process.env.SMTP_USER || 'Not Set'}`);
});