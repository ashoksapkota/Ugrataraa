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

const pageSEO = {
    home: ['Ugratara Advisors | Tax, Audit & Financial Advisory in Nepal', 'Tax, audit, accounting, company compliance, and financial advisory services for businesses in Nepal.'],
    about: ['About Ugratara Advisors | Nepal Advisory Firm', 'Meet Ugratara Advisors, a Nepal-based firm supporting businesses with tax, audit, accounting, and corporate compliance.'],
    'hari-sapkota': ['Hari Sapkota | Ugratara Advisors', 'Hari Sapkota, Principal Investigator at Ugratara Advisors, supports financial systems, tax technology, data security, and SME digital transformation.'],
    services: ['Tax, Audit & Advisory Services in Nepal | Ugratara', 'Explore Ugratara Advisors services for Nepal businesses, including tax advisory, audit, accounting, registration, and financial planning.'],
    methodology: ['Our Advisory Methodology | Ugratara Advisors', 'Learn how Ugratara Advisors assesses risk, plans tax and compliance work, executes engagements, and supports Nepal businesses.'],
    taxation: ['Nepal Tax Rules FY 2083/84 | Ugratara Advisors', 'FY 2083/84 Nepal income-tax slabs, corporate rates, deductions, tax estimates, VAT, and TDS guidance. Verify eligibility and rules with IRD.'],
    faq: ['Nepal Tax & Compliance FAQs | Ugratara Advisors', 'Answers to common questions about Nepal tax, VAT, TDS, company compliance, and Ugratara advisory services.'],
    contact: ['Contact Ugratara Advisors | Nepal', 'Contact Ugratara Advisors in Nepal for tax, audit, accounting, and corporate compliance enquiries.'],
    intelligence: ['Nepal Tax & Business Guides | Ugratara Advisors', 'Browse practical Nepal guides on tax, VAT, compliance, accounting, and business operations.'],
    'ai-assistant': ['Nepal Compliance Assistant | Ugratara Advisors', 'Ask the Ugratara informational assistant about Nepal tax and compliance. Verify guidance with IRD or a qualified adviser.'],
    'privacy-terms': ['Privacy Policy & Terms | Ugratara Advisors', 'Read Ugratara Advisors website privacy practices and terms of use.'],
    'service-detail': ['Advisory Service | Ugratara Advisors', 'Details about a Ugratara Advisors tax, audit, accounting, or business advisory service.'],
    'article-detail': ['Nepal Tax & Compliance Guide | Ugratara Advisors', 'Practical information about Nepal tax, filings, and compliance. Confirm current requirements with IRD before acting.']
};

const serviceFAQs = [
    ['What does corporate tax advisory in Nepal cover?', 'Ugratara helps businesses review tax positions, records, eligible deductions, filing requirements, and current IRD guidance. The appropriate scope depends on the entity, activity, and documents available.'],
    ['When is monthly salary TDS due in Nepal?', 'For FY 2083/84, monthly salary TDS is due to IRD within 25 days after the end of the Nepali month. Confirm the current filing procedure with IRD.'],
    ['What are the corporate income-tax rates for FY 2083/84?', 'The supplied FY 2083/84 reference lists 25% as the standard rate, 30% for banks, financial institutions, insurance, and telecom businesses, and 20% for qualifying special industries. Confirm statutory classification and eligibility with IRD.'],
    ['Can Ugratara help with company audit and OCR compliance?', 'Ugratara provides audit and corporate-compliance advisory. Required filings and timelines depend on the entity and current OCR rules; confirm the applicable checklist for your company.'],
    ['Does Ugratara support digital accounting and reporting?', "Yes. The firm's advisory services include accounting workflows and financial reporting support, with recommendations tailored to the client's systems and compliance needs."],
    ['How do I request a consultation?', 'Use the Contact page to describe your entity, service need, and preferred contact details. Ugratara can then review the request and advise on next steps.']
];

const taxFAQs = [
    ["What are Nepal's individual income tax slabs for FY 2083/84?", 'The unified schedule is: first NPR 1,000,000 at 1% Social Security Tax; next NPR 500,000 at 10%; next NPR 1,000,000 at 20%; next NPR 1,500,000 at 27%; and taxable income above NPR 4,000,000 at 29%. The 1% levy is waived for eligible SSF contributors, sole proprietors, and pensioners. Verify eligibility and rates with IRD before filing.'],
    ['What deductions and rebates are available for FY 2083/84?', 'Subject to statutory conditions: eligible retirement-fund contributions up to the lowest of actual contributions, NPR 500,000, or one-third of assessable income; education fees equal to 25% of annual tuition up to NPR 25,000; life insurance up to NPR 40,000; health insurance up to NPR 20,000; private house insurance up to NPR 10,000; prescribed remote-area allowance; and a 10% rebate for a qualifying resident woman whose sole income is employment.'],
    ['What education-fee deduction can apply in FY 2083/84?', 'The supplied FY 2083/84 reference lists a deduction equal to 25% of annual tuition fees, capped at NPR 25,000, subject to statutory eligibility and supporting records.'],
    ['What are the corporate tax rates in Nepal for FY 2083/84?', 'The supplied FY 2083/84 reference lists 25% as the standard rate, 30% for banks, financial institutions, insurance, and telecom businesses, and 20% for qualifying special industries. Confirm statutory classification and eligibility with IRD.'],
    ['Can a startup in Nepal get an income-tax exemption?', 'A startup prescribed by IRD, based on innovative knowledge, skills, technology, or methods and with annual turnover up to NPR 100 million, may qualify for a 100% income-tax exemption for the first five years from commencement of transactions. Annual filing and other conditions still apply.'],
    ['When must monthly salary TDS be deposited?', 'For FY 2083/84, monthly salary TDS is due to IRD within 25 days after the end of the Nepali month. Confirm the current filing and payment procedure with IRD.'],
    ['What is the female tax credit in Nepal?', 'A 10% rebate on computed income tax is available to a resident woman whose sole income source is employment, subject to statutory conditions.'],
    ['What is the VAT rate and registration threshold in Nepal?', 'The standard VAT rate is 13%. Registration thresholds and exemptions depend on the goods/services category and taxpayer activity; check the current IRD threshold and exceptions before registering or filing.'],
];

function routeStructuredData(route, baseRoute, title, description, canonicalUrl) {
    if (baseRoute === 'about') {
        return {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'Person',
                    '@id': 'https://www.ugrataraadvisors.com.np/about#rojina',
                    name: 'CA Rojina Dongol',
                    jobTitle: 'Chartered Accountant',
                    image: 'https://www.ugrataraadvisors.com.np/assets/rojina%20copy.png',
                    url: 'https://www.ugrataraadvisors.com.np/about#leadership',
                    worksFor: { '@id': 'https://www.ugrataraadvisors.com.np/#organization' }
                },
                {
                    '@type': 'Person',
                    '@id': 'https://www.ugrataraadvisors.com.np/about#kritika',
                    name: 'CA Kritika Paneru',
                    jobTitle: 'Chartered Accountant',
                    image: 'https://www.ugrataraadvisors.com.np/assets/kritika.png',
                    url: 'https://www.ugrataraadvisors.com.np/about#leadership',
                    worksFor: { '@id': 'https://www.ugrataraadvisors.com.np/#organization' }
                }
            ]
        };
    }

    if (baseRoute === 'services' || baseRoute === 'taxation') {
        const items = baseRoute === 'services' ? serviceFAQs : taxFAQs;
        return {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: items.map(([question, answer]) => ({
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer }
            }))
        };
    }

    if (baseRoute === 'article-detail') {
        return {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: title,
            description,
            dateModified: '2026-12-25',
            mainEntityOfPage: canonicalUrl,
            author: {
                '@type': 'Organization',
                name: 'Ugratara Advisors Pvt. Ltd.',
                url: 'https://www.ugrataraadvisors.com.np/'
            },
            publisher: { '@id': 'https://www.ugrataraadvisors.com.np/#organization' }
        };
    }

    return null;
}

function servePage(req, res, next) {
    const route = req.path.replace(/^\/+|\/+$/g, '') || 'home';
    const isArticle = route.startsWith('article-detail-');
    const isService = route.startsWith('service-detail-');
    const baseRoute = isArticle ? 'article-detail' : isService ? 'service-detail' : route;
    const metadata = pageSEO[baseRoute];
    if (!metadata) return next();

    let [title, description] = metadata;
    if (isArticle || isService) {
        const label = route.replace(/^(article|service)-detail-/, '').replace(/-/g, ' ')
            .replace(/\b\w/g, character => character.toUpperCase());
        title = `${label} | Ugratara Advisors`;
        description = isArticle
            ? `${label} guide for Nepal tax and compliance. Review current requirements with IRD or a qualified adviser before acting.`
            : `${label} support from Ugratara Advisors for Nepal businesses. Scope and obligations are tailored to the entity and current regulator guidance.`;
    }

    const canonicalUrl = `https://www.ugrataraadvisors.com.np${route === 'home' ? '/' : `/${route}`}`;
    const robots = route === 'hari-sapkota' ? 'noindex, nofollow' : 'index, follow';
    const escapeAttribute = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

    fs.readFile(path.join(__dirname, 'public', 'index.html'), 'utf8', (error, html) => {
        if (error) return next(error);
        const replaceMeta = (pattern, replacement) => { html = html.replace(pattern, replacement); };
        replaceMeta(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttribute(title)}</title>`);
        replaceMeta(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeAttribute(description)}">`);
        replaceMeta(/<meta name="robots" content="[^"]*">/, `<meta name="robots" content="${robots}">`);
        replaceMeta(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${canonicalUrl}">`);
        replaceMeta(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapeAttribute(title)}">`);
        replaceMeta(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapeAttribute(description)}">`);
        replaceMeta(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonicalUrl}">`);
        replaceMeta(/<meta property="og:type" content="[^"]*">/, `<meta property="og:type" content="${isArticle ? 'article' : 'website'}">`);
        replaceMeta(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${escapeAttribute(title)}">`);
        replaceMeta(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${escapeAttribute(description)}">`);
        replaceMeta(/<meta name="twitter:url" content="[^"]*">/, `<meta name="twitter:url" content="${canonicalUrl}">`);

        const webpage = {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            '@id': `${canonicalUrl}#webpage`,
            name: title,
            description,
            url: canonicalUrl,
            isPartOf: { '@id': 'https://www.ugrataraadvisors.com.np/#website' },
            inLanguage: 'en'
        };
        const webpageJson = JSON.stringify(webpage).replaceAll('<', '\\u003c');
        const webpageScript = `<script type="application/ld+json" id="route-webpage-schema">${webpageJson}</script>`;
        if (html.includes('id="route-webpage-schema"')) {
            html = html.replace(/<script type="application\/ld\+json" id="route-webpage-schema">[\s\S]*?<\/script>/, webpageScript);
        } else {
            html = html.replace('</head>', `${webpageScript}\n</head>`);
        }

        const structuredData = routeStructuredData(route, baseRoute, title, description, canonicalUrl);
        const existingSchema = /<script type="application\/ld\+json" id="route-structured-data">[\s\S]*?<\/script>/;
        if (structuredData) {
            const structuredScript = `<script type="application/ld+json" id="route-structured-data">${JSON.stringify(structuredData).replaceAll('<', '\\u003c')}</script>`;
            if (existingSchema.test(html)) {
                html = html.replace(existingSchema, structuredScript);
            } else {
                html = html.replace('</head>', `${structuredScript}\n</head>`);
            }
        } else {
            html = html.replace(existingSchema, '');
        }
        if (route === 'hari-sapkota') res.set('X-Robots-Tag', 'noindex, nofollow');
        res.type('html').send(html);
    });
}

app.get('/hari-sapkota', servePage);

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

        const relevantNews = (feed.items || []).filter(item => {
            const title = (item.title || '').split(' - ')[0];
            return /\b(?:tax(?:ation)?|revenue|financ\w*|econom\w*|business|corporat\w*|bank(?:ing)?|NRB|OCR|IRD|monetary|investment|stock|securit\w*|inflation|interest|budget|trade|audit|account\w*|insurance|startup|VAT|compliance|enterprise)\b/i.test(title);
        });
        if (relevantNews.length === 0) {
            throw new Error("No relevant financial or regulatory articles found in feed.");
        }

        const latestNews = relevantNews.slice(0, 10).map(item => ({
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
    // Send recognized page refreshes with route-specific metadata.
    servePage(req, res, () => res.sendFile(path.join(__dirname, 'public', 'index.html')));
});



app.listen(port, () => {
    console.log(`✅ Ugratara backend running on http://localhost:${port}`);
    console.log(`📧 SMTP configured for: ${process.env.SMTP_USER || 'Not Set'}`);
});