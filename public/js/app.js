import { db } from './db.js';

let observer;
let revealFallbackTimeout;
let pendingRevealTargets = new Set();
let countObserver;
let processObserver;
let processTimeline;
let pageParallaxTargets = [];
let scrollMotionScheduled = false;
let motionInteractionsBound = false;
let toastTimeout;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!reducedMotion.matches) document.documentElement.classList.add('motion-ready');

const faqData = [
    { q: "What are Nepal's individual income tax slabs for FY 2083/84?", a: "The unified schedule is: first NPR 1,000,000 at 1% Social Security Tax; next NPR 500,000 at 10%; next NPR 1,000,000 at 20%; next NPR 1,500,000 at 27%; and taxable income above NPR 4,000,000 at 29%. The 1% levy is waived for eligible SSF contributors, sole proprietors, and pensioners. Verify eligibility and rates with IRD before filing." },
    { q: "Does FY 2083/84 still have separate single and married income-tax slabs?", a: "The FY 2083/84 schedule is unified. The FY 2082/83 comparison retains its prior marital-status bands, including different lower thresholds; use the unified schedule for FY 2083/84." },
    { q: "What deductions and rebates are available for FY 2083/84?", a: "Subject to statutory conditions: eligible retirement-fund contributions up to the lowest of actual contributions, NPR 500,000, or one-third of assessable income; education fees equal to 25% of annual tuition up to NPR 25,000; life insurance up to NPR 40,000; health insurance up to NPR 20,000; private house insurance up to NPR 10,000; prescribed remote-area allowance; and a 10% rebate for a qualifying resident woman whose sole income is employment." },
    { q: "What are the corporate tax rates in Nepal for FY 2083/84?", a: "The standard corporate rate is 25%. The supplied FY 2083/84 reference lists 30% for banks, financial institutions, insurance, and telecom businesses, and 20% for qualifying special industries. Rates, conditions, and concessions depend on the activity; verify the enacted schedule and eligibility with IRD." },
    { q: "Can a startup in Nepal get an income-tax exemption?", a: "A startup prescribed by IRD, based on innovative knowledge, skills, technology, or methods and with annual turnover up to NPR 100 million, may qualify for a 100% income-tax exemption for the first five years from commencement of transactions. Annual filing and other conditions still apply." },
    { q: "When must monthly salary TDS be deposited?", a: "For FY 2083/84, monthly salary TDS is due to IRD within 25 days after the end of the Nepali month. Confirm the current filing and payment procedure with IRD." },
    { q: "What is the female tax credit in Nepal?", a: "A 10% rebate on computed income tax is available to a resident woman whose sole income source is employment, subject to statutory conditions." },
    { q: "What is the VAT rate and registration threshold in Nepal?", a: "The standard VAT rate is 13%. Registration thresholds and exemptions depend on the goods/services category and taxpayer activity; check the current IRD threshold and exceptions before registering or filing." },
    { q: "When is the VAT return filing deadline in Nepal?", a: "VAT filing frequency and due dates depend on the taxpayer's assigned period and current IRD procedure. Check the latest portal notice and retain submission and payment confirmation." },
    { q: "What are the income tax filing deadlines in Nepal?", a: "Return deadlines and late-filing consequences depend on taxpayer category and current IRD rules. Check the latest official IRD notices or consult a tax professional." },
    { q: "What is the TDS rate on dividends in Nepal?", a: "Dividend withholding depends on the payee's residence, payment facts, and current law. Verify the applicable rate and reporting procedure with IRD before making the payment." },
    { q: "What is the TDS rate on contracts in Nepal?", a: "Contract-payment withholding depends on the service, payee status, VAT documentation, and current schedule. Confirm the applicable rate with IRD rather than relying on a generic percentage." },
    { q: "How is presumptive tax calculated for small businesses in Nepal?", a: "Eligibility, turnover categories, location bands, and payable amounts are set by current law and can change. Check the current IRD schedule for the taxpayer's category before using a presumptive method." },
    { q: "What tax concessions may apply to IT businesses in Nepal?", a: "Certain qualifying foreign-currency income from business-process outsourcing, software programming, and cloud-computing services may receive a 50% exemption on the applicable rate through FY 2084/85. This is not a blanket IT-company exemption; verify activity and eligibility with IRD." },
    { q: "What is the excise duty on alcohol and liquor in Nepal?", a: "Excise rates depend on the product classification and current excise schedule. Verify the applicable rate with IRD before pricing or filing." },
    { q: "Are electric vehicles (EVs) exempt from excise duty in Nepal?", a: "EV excise and customs treatment varies by vehicle classification and current Finance Act schedules. Check the current IRD or Customs guidance rather than assuming a blanket exemption." },
    { q: "How do I file my income tax return online in Nepal?", a: "Use the IRD taxpayer portal and the return form for your taxpayer category. Confirm the current FY 2083/84 deadline, required schedules, PAN details, and supporting documents before submitting." },
    { q: "What is PAN and who needs one in Nepal?", a: "A PAN identifies taxpayers for tax and business transactions. Registration obligations depend on the person, entity, and transaction; check the current IRD rules for the specific situation." },
    { q: "What is the tax treatment of service exports from Nepal?", a: "Tax treatment depends on the type of service, source of income, foreign-currency receipts, and eligibility for statutory concessions. Confirm the applicable rule with IRD before applying a reduced rate." },
    { q: "What penalties apply for late tax filing in Nepal?", a: "Late-filing penalties and interest depend on the applicable law and taxpayer circumstances. Verify the current amount and process with IRD." },
    { q: "What is the VAT registration threshold in Nepal?", a: "General references are NPR 5,000,000 for goods and NPR 2,000,000 for services over the preceding 12 months. Mixed supplies, prescribed businesses, and exceptions can differ; verify the current FY 2083/84 category with IRD." },
    { q: "What taxes apply to banks and financial institutions in Nepal?", a: "The supplied FY 2083/84 reference lists a 30% corporate rate for banks and financial institutions. Confirm the entity's statutory classification and current rate with IRD." },
    { q: "What is the TDS on rent and royalties in Nepal?", a: "Withholding on rent and royalties varies by payment classification, payee status, and current tax rules. Check the applicable IRD schedule before withholding or filing." },
    { q: "Can a resident woman claim the 10% tax rebate?", a: "The rebate is subject to the condition that employment is the resident woman's sole income source, and to all applicable statutory requirements." },
    { q: "What documents are required for tax filing in Nepal?", a: "Requirements depend on taxpayer category and return type. Common records include PAN and registration details, income and expense support, bank records, TDS evidence, and financial statements where required; confirm the current IRD checklist." },
    { q: "What is the dividend tax for resident shareholders in Nepal?", a: "Dividend withholding depends on payee status, payment facts, and current law. Verify the applicable rate and reporting procedure with IRD before making the payment." },
    { q: "Where can I find the latest official tax rules and circulars in Nepal?", a: "All official tax rules and circulars are published on the Inland Revenue Department's official website: ird.gov.np." }
];

const serviceFaqs = [
    { q: "What does corporate tax advisory in Nepal cover?", a: "Ugratara helps businesses review tax positions, records, eligible deductions, filing requirements, and current IRD guidance. The appropriate scope depends on the entity, activity, and documents available." },
    { q: "When is monthly salary TDS due in Nepal?", a: "For FY 2083/84, monthly salary TDS is due to IRD within 25 days after the end of the Nepali month. Confirm the current filing procedure with IRD." },
    { q: "What are the corporate income-tax rates for FY 2083/84?", a: "The supplied FY 2083/84 reference lists 25% as the standard rate, 30% for banks, financial institutions, insurance, and telecom businesses, and 20% for qualifying special industries. Confirm statutory classification and eligibility with IRD." },
    { q: "Can Ugratara help with company audit and OCR compliance?", a: "Ugratara provides audit and corporate-compliance advisory. Required filings and timelines depend on the entity and current OCR rules; confirm the applicable checklist for your company." },
    { q: "Does Ugratara support digital accounting and reporting?", a: "Yes. The firm's advisory services include accounting workflows and financial reporting support, with recommendations tailored to the client's systems and compliance needs." },
    { q: "How do I request a consultation?", a: "Use the Contact page to describe your entity, service need, and preferred contact details. Ugratara can then review the request and advise on next steps." }
];

const taxPageFaqs = [
    faqData[0],
    faqData[2],
    { q: "What education-fee deduction can apply in FY 2083/84?", a: "The supplied FY 2083/84 reference lists a deduction equal to 25% of annual tuition fees, capped at NPR 25,000, subject to statutory eligibility and supporting records." },
    serviceFaqs[2],
    faqData[4],
    faqData[5],
    faqData[6],
    faqData[7]
];

const taxGuideMetadata = {
    'income-tax-guide': {
        title: 'Income Tax Guide for Nepal (FY 2083/84)',
        brief: 'A practical FY 2083/84 guide to individual tax slabs, corporate rates, deductions, and filing considerations.',
        summary: 'FY 2083/84 personal income tax is progressive: 1% on the first NPR 10,00,000 (waived for eligible contributors), then 10%, 20%, 27%, and 29%. Eligible deductions include retirement contributions, education, and insurance; business rates differ by sector. Confirm eligibility and enacted provisions with IRD before filing.',
        rows: [
            ['First NPR 10,00,000', '1% Social Security Tax; eligible waiver may apply'],
            ['Next NPR 5,00,000', '10%'],
            ['Next NPR 10,00,000', '20%'],
            ['Next NPR 15,00,000', '27%'],
            ['Above NPR 40,00,000', '29%']
        ],
        content: `<h2>Unified individual income-tax schedule</h2><p>FY 2083/84 uses a unified progressive schedule. The first NPR 10,00,000 is subject to 1% Social Security Tax; an eligible SSF contributor may qualify for the waiver. The next bands are taxed at 10%, 20%, and 27%, with a 29% marginal rate above NPR 40,00,000.</p><h2>Corporate rates</h2><p>The standard corporate rate is 25%. The supplied FY 2083/84 reference lists 30% for banks, financial institutions, insurance, and telecom businesses, and 20% for qualifying special industries. Other categories may have different treatment; confirm the correct classification with IRD.</p><h2>Selected deductions and rebate</h2><ul><li>Approved retirement funds (SSF, EPF, CIT): lower of actual eligible contributions, NPR 5,00,000, or one-third of assessable income.</li><li>Children's education fee: 25% of annual tuition, capped at NPR 25,000.</li><li>Life insurance: up to NPR 40,000; health insurance: NPR 20,000; private house insurance: NPR 10,000 per year.</li><li>Prescribed remote-area allowance ranges from NPR 10,000 to NPR 50,000 by category.</li><li>A qualifying resident woman whose sole income is employment may claim a 10% rebate on computed tax.</li></ul><h2>Salary TDS and startup relief</h2><p>Monthly salary TDS is due within 25 days after Nepali month-end. An eligible startup with turnover up to NPR 10 crore may qualify for a five-year 100% income-tax exemption; annual filing and other statutory conditions continue to apply.</p><p><em>General information only. The cited tax rates rely on a secondary professional reference; verify enacted provisions and eligibility with IRD before filing.</em></p>`
    },
    'vat-reg-process': {
        title: 'VAT Registration Process in Nepal (FY 2083/84)',
        brief: 'A current-year overview of Nepal VAT registration, invoicing, and return readiness; confirm thresholds with IRD.',
        summary: 'Nepal VAT is generally charged at 13%, while registration thresholds depend on taxable turnover, business category, and activity. Confirm the current threshold and assigned filing period with IRD before trading. Maintain valid invoices, reconcile input credits, submit returns on time, and retain payment and filing confirmations for the relevant fiscal year.',
        rows: [
            ['Standard VAT rate', '13%'],
            ['Goods threshold', 'NPR 50,00,000 over the preceding 12 months; verify category'],
            ['Services threshold', 'NPR 20,00,000 over the preceding 12 months; verify category'],
            ['Mixed supplies', 'Confirm the applicable threshold and exceptions with IRD'],
            ['Return deadline', 'Use the filing period assigned by IRD; monthly TDS is a separate obligation']
        ],
        content: `<h2>VAT framework</h2><p>The standard VAT rate is 13%. Registration requirements depend on the nature of supplies, taxable turnover, and any prescribed exception. The thresholds below are general references from the existing guide; verify the current FY 2083/84 category and threshold with IRD before relying on them.</p><h2>Registration threshold references</h2><ul><li>Goods: NPR 50,00,000 over the preceding 12 months.</li><li>Services: NPR 20,00,000 over the preceding 12 months.</li><li>Mixed supplies and prescribed business categories may follow different tests or exceptions.</li></ul><h2>Registration and ongoing records</h2><p>Use the IRD portal and follow the current document checklist for the taxpayer and business category. After registration, issue compliant VAT invoices, preserve purchase and sales records, reconcile input tax credits, and file returns on the period assigned by IRD, including nil returns where required.</p><p><em>Registration thresholds, document requirements, filing periods, and exceptions can change. Confirm the current procedure with IRD before acting.</em></p>`
    },
    'annual-tax-returns': {
        title: 'How to File Annual Tax Returns in Nepal (FY 2083/84)',
        brief: 'Prepare a FY 2083/84 return using the form, deadline, and records required for your taxpayer category.',
        summary: 'An annual Nepal income-tax return must use the form and deadline applicable to the taxpayer category for FY 2083/84. Reconcile income, deductions, tax credits, and TDS; prepare financial statements where required; then submit through the IRD portal and retain proof. Confirm current deadlines and filing obligations directly with IRD.',
        rows: [
            ['Tax year', 'FY 2083/84 (2026/27)'],
            ['Return form', 'Use the current form for the taxpayer category'],
            ['Supporting records', 'Income, expenses, TDS, deductions, and statements where required'],
            ['Submission', 'IRD taxpayer portal; confirm the applicable due date'],
            ['After filing', 'Pay any balance and retain submission/payment confirmation']
        ],
        content: `<h2>Confirm the right return and deadline</h2><p>For FY 2083/84, return forms, turnover criteria, filing deadlines, and supporting-document requirements vary by taxpayer type. Check the latest IRD portal instructions rather than relying on an old threshold or generic deadline.</p><h2>Prepare your records</h2><ul><li>Keep PAN and registration information current.</li><li>Reconcile income, allowable expenses, advance tax, and TDS credits.</li><li>Prepare financial statements and audit documents where required for your entity.</li><li>Retain invoices, bank records, payroll declarations, and deduction evidence.</li></ul><h2>Submit and retain proof</h2><p>Use the IRD taxpayer portal and the return form applicable to your category. Review entries, submit by the applicable deadline, pay any balance due, and retain the submission and payment confirmations.</p><p><em>Confirm current FY 2083/84 requirements with IRD or a qualified tax professional before filing.</em></p>`
    },
    'tds-nepal': {
        title: 'Salary TDS and Monthly Compliance in Nepal (FY 2083/84)',
        brief: 'Calculate salary withholding against the unified FY 2083/84 schedule and observe monthly deposit requirements.',
        summary: 'For FY 2083/84, salary withholding should reflect projected annual taxable income, eligible deductions, and applicable credits. Deposit monthly salary TDS with IRD within 25 days after Nepali month-end. Reconcile payroll declarations, withholding, deposits, and returns, and verify other payment-specific TDS rates before applying them.',
        rows: [
            ['Salary TDS deposit', 'Within 25 days after the end of the Nepali month'],
            ['Payroll basis', 'Projected annual taxable income and eligible deductions/credits'],
            ['Reconciliation', 'Match payroll, deposits, certificates, and electronic filings'],
            ['Other payment TDS', 'Verify the rate by payment type and payee status with IRD']
        ],
        content: `<h2>Salary withholding</h2><p>Salary TDS should reflect an employee's projected annual taxable income, eligible deductions, and applicable credits. For FY 2083/84, the unified individual schedule has a 1% Social Security Tax on the first NPR 10,00,000, followed by 10%, 20%, 27%, and 29% marginal bands. Eligible taxpayers may qualify for the 1% levy waiver.</p><h2>Deposit deadline</h2><p>Monthly salary TDS must be deposited with IRD within 25 days after the end of the Nepali month. Reconcile payroll records, deposits, and required electronic TDS filings, and check current IRD instructions for submission procedures.</p><h2>Other withholding</h2><p>Rates for rent, contracts, dividends, royalties, and other payments depend on payment type, payee status, and applicable law. Confirm each rate with current IRD guidance rather than applying a single rate across payment categories.</p><p><em>General information only; confirm filing obligations and eligibility with IRD before submission.</em></p>`
    },
    'tax-penalties': {
        title: 'Tax Filing and Penalty Readiness in Nepal (FY 2083/84)',
        brief: 'Keep FY 2083/84 filings on schedule using the applicable IRD calendar, reconciled records, and retained proof.',
        summary: 'Tax deadlines and penalties in Nepal vary by tax type, taxpayer category, and current law. For FY 2083/84, deposit monthly salary TDS within 25 days after Nepali month-end, and verify other return and payment dates with IRD. Keep a compliance calendar, reconcile records, and retain filing and payment evidence.',
        rows: [
            ['Monthly salary TDS', 'Deposit within 25 days after Nepali month-end'],
            ['Other returns/payments', 'Follow the current IRD calendar for the tax and taxpayer type'],
            ['Penalty exposure', 'Depends on the applicable law and circumstances; verify with IRD'],
            ['Evidence', 'Retain returns, payment receipts, reconciliations, and notices']
        ],
        content: `<h2>Keep a current compliance calendar</h2><p>Deadlines and penalties differ by tax type, taxpayer category, and applicable Finance Act. Use the current IRD calendar for VAT, TDS, advance tax, and annual returns instead of relying on an old generic penalty figure.</p><h2>Reduce avoidable filing risk</h2><ul><li>Reconcile accounting records, invoices, payroll, and tax credits regularly.</li><li>Track statutory due dates and retain payment and submission confirmations.</li><li>Review eligibility and supporting records before claiming deductions or concessions.</li><li>Correct errors promptly through the procedure prescribed by IRD.</li></ul><p>For FY 2083/84, monthly salary TDS is due within 25 days after the end of the Nepali month. Verify all other due dates and consequences with IRD or a qualified adviser.</p>`
    },
    'sme-tax-planning': {
        title: 'Tax Planning Strategies for SMEs in Nepal (FY 2083/84)',
        brief: 'Plan for FY 2083/84 using current sector rates, documented deductions, and verified concession eligibility.',
        summary: 'SME tax planning for FY 2083/84 starts with verified income, activity, records, and eligibility for deductions or concessions. The standard corporate reference rate is 25%; specified sectors and special industries may differ. Project salary TDS, document claims, and confirm any startup or sector benefit with IRD before relying on it.',
        rows: [
            ['Standard corporate rate', '25%'],
            ['Specified sectors', '30% for banks/FIs, insurance, and telecom in the supplied reference'],
            ['Qualifying special industries', '20% in the supplied reference; verify statutory qualification'],
            ['Startup relief', 'Eligible startups may qualify for five years; conditions and filing still apply'],
            ['Salary TDS', 'Within 25 days after Nepali month-end']
        ],
        content: `<h2>Plan from verified facts</h2><p>Tax planning should begin with the entity's actual activities, records, taxable income, and eligibility under the Income Tax Act and Finance Act 2083. The supplied FY 2083/84 reference lists a 25% standard corporate rate, 30% for specified financial, insurance, and telecom sectors, and 20% for qualifying special industries.</p><h2>Review available provisions</h2><ul><li>Reconcile legitimate business expenses and depreciation with supporting records.</li><li>Evaluate eligible employee retirement contributions and applicable tax treatment.</li><li>Check whether a prescribed startup or sector concession applies and retain evidence of every condition.</li><li>Project monthly salary TDS and deposit it within 25 days after the Nepali month ends.</li></ul><p>Do not assume a concession or deduction applies based only on turnover or industry label. Confirm current IRD rules before filing.</p>`
    },
    'tax-law-changes': {
        title: 'Nepal Tax Changes for FY 2083/84',
        brief: 'A FY 2083/84 summary of individual slabs, deductions, corporate rates, startup relief, and salary TDS.',
        summary: 'The supplied FY 2083/84 summary uses unified personal slabs, revised deduction limits, and sector-specific corporate rates. It also notes a possible five-year startup exemption for qualifying businesses and a 25-day monthly salary-TDS deadline. These provisions have conditions; verify the enacted Finance Act and eligibility with IRD before filing.',
        rows: [
            ['Personal tax', '1%, 10%, 20%, 27%, and 29% progressive bands'],
            ['Standard corporate rate', '25%'],
            ['Specified sectors / special industries', '30% / 20%, subject to category and eligibility'],
            ['Selected deductions', 'Retirement, tuition, life/health/house insurance limits apply'],
            ['Monthly salary TDS', 'Within 25 days after Nepali month-end']
        ],
        content: `<h2>Personal income tax</h2><p>The cited FY 2083/84 schedule unifies individual slabs: first NPR 10,00,000 at 1% Social Security Tax, then 10%, 20%, 27%, and 29% marginal bands. Eligible taxpayers may qualify for the 1% levy waiver.</p><h2>Deductions and rebate</h2><p>Reported limits include eligible retirement-fund contributions up to the lower of actual contributions, NPR 5,00,000, or one-third of assessable income; education fees at 25% of annual tuition up to NPR 25,000; life insurance up to NPR 40,000; health insurance up to NPR 20,000; house insurance up to NPR 10,000; and prescribed remote-area allowances. A qualifying resident woman may claim a 10% rebate on computed tax.</p><h2>Business provisions</h2><p>The supplied reference lists 25% standard corporate tax, 30% for banks/FIs, insurance, and telecom businesses, and 20% for qualifying special industries. An eligible startup with turnover up to NPR 10 crore may qualify for a five-year 100% income-tax exemption. Monthly salary TDS is due within 25 days after Nepali month-end; annual filing obligations continue.</p><p><em>Tax summary based on the supplied PKF T.R. Upadhya &amp; Co. FY 2026/27 secondary publication. Verify enacted provisions and eligibility with IRD before filing.</em></p>`
    }
};

for (const article of db.articles) {
    const guide = taxGuideMetadata[article.id];
    if (!guide) continue;
    article.title = guide.title || article.title;
    article.brief = guide.brief || article.brief;
    article.content = guide.content || article.content;
}

const siteUrl = 'https://www.ugrataraadvisors.com.np';
const routeSEO = {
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

function updateRouteMetadata(route, baseRoute, paramId) {
    const article = baseRoute === 'article-detail' ? db.articles.find(item => item.id === paramId) : null;
    const service = baseRoute === 'service-detail' ? db.services.find(item => item.id === paramId) : null;
    const [defaultTitle, defaultDescription] = routeSEO[baseRoute] || routeSEO.home;
    const title = article
        ? `${article.title} | Ugratara Advisors`
        : service
            ? `${service.title} | Ugratara Advisors`
            : defaultTitle;
    const description = article?.brief || service?.brief || defaultDescription;
    const canonicalUrl = new URL(route === 'home' ? '/' : `/${route}`, siteUrl).href;
    const robots = route === 'hari-sapkota' ? 'noindex, nofollow' : 'index, follow';
    const setMeta = (selector, attribute, value, name, content) => {
        let element = document.head.querySelector(selector);
        if (!element) {
            element = document.createElement('meta');
            element.setAttribute(name, content);
            document.head.append(element);
        }
        element.setAttribute(attribute, value);
    };

    document.title = title;
    setMeta('meta[name="description"]', 'content', description, 'name', 'description');
    setMeta('meta[name="robots"]', 'content', robots, 'name', 'robots');
    setMeta('meta[property="og:title"]', 'content', title, 'property', 'og:title');
    setMeta('meta[property="og:description"]', 'content', description, 'property', 'og:description');
    setMeta('meta[property="og:type"]', 'content', article ? 'article' : 'website', 'property', 'og:type');
    setMeta('meta[property="og:url"]', 'content', canonicalUrl, 'property', 'og:url');
    setMeta('meta[name="twitter:title"]', 'content', title, 'name', 'twitter:title');
    setMeta('meta[name="twitter:description"]', 'content', description, 'name', 'twitter:description');
    setMeta('meta[name="twitter:url"]', 'content', canonicalUrl, 'name', 'twitter:url');

    const canonical = document.head.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = canonicalUrl;
}

// ==========================================
// 1. SMART NAVIGATION ROUTER
// ==========================================
window.navigateTo = async function (route, pushState = true) {
    try {
        // --- FIX: Auto-close mobile menu on navigation ---
        const mobileMenu = document.getElementById('mobile-menu');
        if (mobileMenu && mobileMenu.classList.contains('open')) {
            toggleMobileMenu(); // Calls your existing function to cleanly close UI
        }
        
        // Smart routing to handle specific detail pages (e.g. service-detail-audit)
        let baseRoute = route;
        let paramId = null;

        if (route.startsWith('service-detail-')) {
            baseRoute = 'service-detail';
            paramId = route.replace('service-detail-', '');
        } else if (route.startsWith('article-detail-')) {
            baseRoute = 'article-detail';
            paramId = route.replace('article-detail-', '');
        }

        const response = await fetch(`/pages/${baseRoute}.html`);
        if (!response.ok) throw new Error('Page not found');
        const html = await response.text();

        // Auto-Inject Back Button for Sub-Pages
        let finalHtml = html;
        if (baseRoute !== 'home') {
            finalHtml = `
            <div class="max-w-7xl mx-auto px-6 lg:px-12 pt-8 -mb-10 relative z-10">
                <button onclick="window.history.back()" class="flex items-center text-themeMuted hover:text-gold transition-colors text-xs font-semibold tracking-widest uppercase interactable group">
                    <i data-lucide="arrow-left" class="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform"></i> Back
                </button>
            </div>` + html;
        }

        const appRoot = document.getElementById('app-root');
        appRoot.innerHTML = finalHtml;
        if (!reducedMotion.matches && typeof appRoot.animate === 'function') {
            appRoot.animate(
                [{ opacity: 0, transform: 'translate3d(0, 8px, 0)' }, { opacity: 1, transform: 'translate3d(0, 0, 0)' }],
                { duration: 280, easing: 'ease-out' }
            );
        }
        window.scrollTo(0, 0);

        // Update Browser History
        if (pushState) {
            const urlPath = route === 'home' ? '/' : `/${route}`;
            window.history.pushState({ route: route }, '', urlPath);
        }

        updateRouteMetadata(route, baseRoute, paramId);

        // --- AUTOMATICALLY TRIGGER RENDERS BASED ON THE PAGE YOU LOADED ---
        if (baseRoute === 'home') {
            renderHomeGrids();
        }

        if (baseRoute === 'ai-assistant') {
            const { setupAIFeatures } = await import('./ai.js');
            setupAIFeatures(appRoot, { copyTextToClipboard, showSiteToast });
        }
        if (baseRoute === 'services') renderFullServices();
        if (baseRoute === 'intelligence') renderFullArticles();
        if (baseRoute === 'faq') initFAQ();
        const taxCalculator = baseRoute === 'taxation' ? await import('./tax-calculator.mjs') : null;
        if (taxCalculator) initTaxCalculator(appRoot, taxCalculator);
        if (baseRoute === 'service-detail' && paramId) loadServiceDetail(paramId);
        if (baseRoute === 'article-detail' && paramId) loadArticleDetail(paramId);

        if (baseRoute === 'contact') bindContactForm(appRoot);
        if (baseRoute === 'services') renderPageFAQs(appRoot, 'services-faq', serviceFaqs);
        if (baseRoute === 'taxation') {
            renderPageFAQs(appRoot, 'tax-faq', taxPageFaqs);
            initFY2083Calculator(appRoot, taxCalculator);
        }
        installRouteStructuredData(route, baseRoute, paramId, appRoot);

        preparePageMotion(appRoot);
        initCountUps(appRoot);
        initProcessSteps(appRoot);
        lucide.createIcons();
        initReveals();
        bindCustomCursor();

    } catch (error) {
        console.error('Navigation Error:', error);
        if (route !== 'home') navigateTo('home', false);
    }
};

function renderPageFAQs(root, targetId, items) {
    const container = root.querySelector(`#${targetId}`);
    if (!container) return;

    const list = document.createElement('div');
    list.className = 'space-y-3';
    for (const item of items) {
        const detail = document.createElement('details');
        detail.className = 'schema-faq-item border border-themeBorder bg-themeSurface rounded-lg p-5';
        detail.dataset.schemaFaq = '';

        const question = document.createElement('summary');
        question.className = 'cursor-pointer font-semibold text-themeText';
        question.textContent = item.q;

        const answer = document.createElement('p');
        answer.className = 'faq-answer text-themeMuted leading-relaxed mt-4 mb-0';
        answer.textContent = item.a;

        detail.append(question, answer);
        list.append(detail);
    }
    container.replaceChildren(list);
}

function installRouteStructuredData(route, baseRoute, paramId, root) {
    document.getElementById('route-structured-data')?.remove();
    const canonicalUrl = new URL(route === 'home' ? '/' : `/${route}`, siteUrl).href;
    const webpage = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        name: document.title,
        description: document.querySelector('meta[name="description"]')?.content || '',
        url: canonicalUrl,
        isPartOf: { '@id': `${siteUrl}/#website` },
        inLanguage: 'en'
    };
    let webpageSchema = document.getElementById('route-webpage-schema');
    if (!webpageSchema) {
        webpageSchema = document.createElement('script');
        webpageSchema.id = 'route-webpage-schema';
        webpageSchema.type = 'application/ld+json';
        document.head.append(webpageSchema);
    }
    webpageSchema.textContent = JSON.stringify(webpage);

    let structuredData;

    if (baseRoute === 'about') {
        structuredData = {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'Person',
                    '@id': `${siteUrl}/about#rojina`,
                    name: 'CA Rojina Dongol',
                    jobTitle: 'Chartered Accountant',
                    image: `${siteUrl}/assets/rojina%20copy.png`,
                    url: `${siteUrl}/about#leadership`,
                    worksFor: { '@id': `${siteUrl}/#organization` }
                },
                {
                    '@type': 'Person',
                    '@id': `${siteUrl}/about#kritika`,
                    name: 'CA Kritika Paneru',
                    jobTitle: 'Chartered Accountant',
                    image: `${siteUrl}/assets/kritika.png`,
                    url: `${siteUrl}/about#leadership`,
                    worksFor: { '@id': `${siteUrl}/#organization` }
                }
            ]
        };
    } else if (baseRoute === 'services' || baseRoute === 'taxation') {
        const faqs = [...root.querySelectorAll('[data-schema-faq]')].map(entry => ({
            '@type': 'Question',
            name: entry.querySelector('summary')?.textContent.trim() || '',
            acceptedAnswer: {
                '@type': 'Answer',
                text: entry.querySelector('.faq-answer')?.textContent.trim() || ''
            }
        })).filter(item => item.name && item.acceptedAnswer.text);

        if (faqs.length) {
            structuredData = {
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: faqs
            };
        }
    } else if (baseRoute === 'article-detail' && paramId) {
        const article = db.articles.find(item => item.id === paramId);
        if (article) {
            structuredData = {
                '@context': 'https://schema.org',
                '@type': 'Article',
                headline: article.title,
                description: article.brief,
                dateModified: '2026-12-25',
                mainEntityOfPage: `${siteUrl}/${route}`,
                author: {
                    '@type': 'Organization',
                    name: 'Ugratara Advisors Pvt. Ltd.',
                    url: `${siteUrl}/`
                },
                publisher: { '@id': `${siteUrl}/#organization` }
            };
        }
    }

    if (!structuredData) return;
    const schema = document.createElement('script');
    schema.id = 'route-structured-data';
    schema.type = 'application/ld+json';
    schema.textContent = JSON.stringify(structuredData);
    document.head.append(schema);
}

window.addEventListener('popstate', (event) => {
    const route = event.state && event.state.route ? event.state.route : 'home';
    navigateTo(route, false);
});

window.navigateToLeadership = async function () {
    await window.navigateTo('about');
    window.history.replaceState({ route: 'about' }, '', '/about#leadership');
    const leadership = document.getElementById('leadership');
    if (leadership) leadership.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
};


// ==========================================
// 2. PAGE RENDERING FUNCTIONS
// ==========================================
function renderHomeGrids() {
    const sGrid = document.getElementById('home-services-grid');
    if (sGrid && db.services) {
        sGrid.innerHTML = db.services.slice(0, 4).map(s => `<div class="service-card p-8 rounded cursor-pointer interactable" onclick="navigateTo('service-detail-${s.id}')"><i data-lucide="${s.icon}" class="w-8 h-8 text-gold mb-6"></i><h3 class="font-serif text-xl font-semibold mb-3">${s.title}</h3><p class="text-themeMuted font-light text-sm">${s.brief}</p></div>`).join('');
    }

    const aGrid = document.getElementById('home-articles-grid');
    if (aGrid && db.articles) {
        aGrid.innerHTML = db.articles.slice(0, 3).map(a => `<div class="border border-themeBorder p-8 rounded hover:border-gold transition-colors cursor-pointer interactable group" onclick="navigateTo('article-detail-${a.id}')"><span class="text-themeMuted text-[10px] font-semibold tracking-widest mb-3 block uppercase">${a.category}</span><h3 class="font-serif text-2xl font-semibold mb-3 group-hover:text-gold transition-colors line-clamp-2">${a.title}</h3><p class="text-themeMuted font-light text-sm mb-4 line-clamp-2">${a.brief}</p><span class="text-gold text-xs font-semibold uppercase tracking-widest">Read Article →</span></div>`).join('');
    }
}

function renderFullServices() {
    const grid = document.getElementById('full-services-grid');
    if (grid && db.services) {
        grid.innerHTML = db.services.map(s => `<div class="service-card p-8 rounded-lg cursor-pointer interactable flex flex-col h-full" onclick="navigateTo('service-detail-${s.id}')"><i data-lucide="${s.icon}" class="w-8 h-8 text-gold mb-6"></i><h3 class="font-serif text-xl font-semibold mb-3">${s.title}</h3><p class="text-themeMuted font-light text-sm flex-grow mb-6">${s.brief}</p><span class="text-gold text-xs font-semibold uppercase tracking-widest border-t border-themeBorder pt-4 inline-block w-full">View Details →</span></div>`).join('');
    }
}

function renderFullArticles() {
    const grid = document.getElementById('full-articles-grid');
    if (grid && db.articles) {
        grid.innerHTML = db.articles.map(a => `<div class="border border-themeBorder bg-themeSurface p-8 rounded hover:border-gold transition-all duration-300 group interactable cursor-pointer flex flex-col h-full" onclick="navigateTo('article-detail-${a.id}')"><div class="flex justify-between items-start mb-4"><span class="text-gold text-[10px] font-semibold tracking-widest uppercase bg-themeBg px-2 py-1 rounded">${a.category}</span><span class="text-themeMuted text-xs">${a.time}</span></div><h3 class="font-serif text-xl font-semibold mb-4 group-hover:text-gold transition-colors">${a.title}</h3><p class="text-themeMuted font-light text-sm mb-6 flex-grow">${a.brief}</p><span class="text-xs font-semibold uppercase tracking-widest flex items-center text-themeText group-hover:text-gold border-t border-themeBorder pt-4 w-full">Read Guide <i data-lucide="arrow-right" class="w-4 h-4 ml-2"></i></span></div>`).join('');
    }
}

function loadServiceDetail(id) {
    const s = db.services.find(x => x.id === id);
    if (!s) return;
    const answerFirst = `Ugratara Advisors provides ${s.title.toLowerCase()} support in Nepal. We review the client's activity, records, current requirements, and eligibility, then agree on scope, deliverables, and timelines. Obligations vary by entity and sector, so relevant IRD, OCR, or regulator guidance is checked before recommendations are finalized.`;
    document.getElementById('dynamic-service-content').innerHTML = `
        <div class="flex items-center gap-4 mb-6"><i data-lucide="${s.icon}" class="w-8 h-8 text-gold"></i><span class="text-gold uppercase tracking-[0.2em] text-xs font-semibold">Service Architecture</span></div>
        <h1 class="font-serif text-4xl md:text-5xl font-semibold mb-8 text-themeText">${s.title}</h1>
        <div class="prose max-w-none"><p class="tax-answer-first">${answerFirst}</p><h3>Executive Overview</h3><p>${s.overview}</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-10 mt-10"><div><h3>Scope of Work</h3><ul>${s.scope.map(x => `<li>${x}</li>`).join('')}</ul></div><div><h3>Key Deliverables</h3><ul>${s.deliverables.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
        <h3>Implementation Methodology</h3><div class="space-y-4 mt-4 border-l border-gold pl-6">${s.steps.map((x, i) => `<div class="relative"><span class="absolute -left-9 w-6 h-6 bg-navy border border-gold rounded-full flex items-center justify-center text-[10px] text-gold">${i + 1}</span><p class="m-0 text-themeText font-medium">${x}</p></div>`).join('')}</div>
        <div class="bg-themeBg border border-themeBorder p-6 rounded mt-12"><h4 class="text-gold font-serif text-xl mb-2">Why Ugratara?</h4><p class="text-sm m-0">${s.why}</p></div></div>`;
}

function loadArticleDetail(id) {
    const a = db.articles.find(x => x.id === id);
    if (!a) return;
    const guide = taxGuideMetadata[id];
    const guideIntro = guide ? `
        <div class="tax-guide-meta">
            <span class="tax-updated-badge">Updated for FY 2083/84 (Dec 2026)</span>
            <p class="tax-answer-first">${guide.summary}</p>
            <div class="ai-table-scroll tax-table-scroll tax-guide-table-wrap" role="region" aria-label="Key FY 2083/84 reference table" tabindex="0">
                <table class="tax-guide-table">
                    <caption>Key FY 2083/84 reference for ${a.title}</caption>
                    <thead><tr><th scope="col">Topic</th><th scope="col">Current reference</th></tr></thead>
                    <tbody>${guide.rows.map(([topic, value]) => `<tr><th scope="row">${topic}</th><td>${value}</td></tr>`).join('')}</tbody>
                </table>
            </div>
            <p class="tax-scroll-hint" aria-hidden="true">Swipe horizontally to view the full table.</p>
        </div>` : `<p class="text-lg font-medium text-themeText border-l-2 border-gold pl-4 mb-8">${a.brief}</p>`;
    document.getElementById('dynamic-article-content').innerHTML = `
        <div class="flex justify-between items-center border-b border-themeBorder pb-6 mb-8"><span class="text-gold uppercase tracking-[0.2em] text-xs font-semibold bg-themeBg px-3 py-1 rounded">${a.category}</span><span class="text-themeMuted text-sm font-light">Reading Time: ${a.time}</span></div>
        <h1>${a.title}</h1>${guideIntro}${a.content}
        <div class="mt-16 bg-navy p-8 rounded border border-gold text-center"><h4 class="text-white font-serif text-2xl mb-4">Need personalized advice?</h4><button onclick="navigateTo('contact')" class="btn-solid-gold px-8 py-3 rounded text-xs uppercase tracking-widest font-semibold interactable">Consult Ugratara Experts</button></div>`;
}

function initTaxCalculator(root, { calculateIncomeTax }) {
    const form = root.querySelector('#tax-comparison-form');
    const incomeInput = form?.querySelector('#taxable-income');
    const results = form?.querySelector('#tax-comparison-results');
    if (!form || !incomeInput || !results) return;

    const maritalStatus = form.querySelector('#legacy-marital-status');
    const socialSecurityExempt = form.querySelector('#social-security-exempt');
    const femaleTaxCredit = form.querySelector('#female-tax-credit');
    const formatNpr = amount => new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(amount);

    const updateComparison = () => {
        const rawIncome = incomeInput.value.trim();
        const taxableIncome = Number(rawIncome);
        if (!rawIncome || !Number.isFinite(taxableIncome) || taxableIncome < 0) {
            results.textContent = 'Enter taxable income to see an indicative comparison.';
            return;
        }

        const options = {
            taxableIncome,
            maritalStatus: maritalStatus.value,
            socialSecurityExempt: socialSecurityExempt.checked,
            femaleTaxCredit: femaleTaxCredit.checked
        };
        const priorYearTax = calculateIncomeTax({ ...options, year: '2082/83' }).tax;
        const currentYearTax = calculateIncomeTax({ ...options, year: '2083/84' }).tax;
        const difference = priorYearTax - currentYearTax;
        const differenceLabel = difference >= 0
            ? `Estimated reduction: NPR ${formatNpr(difference)}`
            : `Estimated increase: NPR ${formatNpr(Math.abs(difference))}`;

        results.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><span class="block text-xs uppercase tracking-wider">FY 2082/83 estimate</span><strong class="block text-themeText text-lg mt-1">NPR ${formatNpr(priorYearTax)}</strong></div>
                <div><span class="block text-xs uppercase tracking-wider">FY 2083/84 estimate</span><strong class="block text-themeText text-lg mt-1">NPR ${formatNpr(currentYearTax)}</strong></div>
                <div><span class="block text-xs uppercase tracking-wider">Difference</span><strong class="block text-gold text-lg mt-1">${differenceLabel}</strong></div>
            </div>`;
    };

    form.addEventListener('input', updateComparison);
    form.addEventListener('change', updateComparison);
}

function initFY2083Calculator(root, { calculateAllowableDeductions, calculateIncomeTax }) {
    const form = root.querySelector('#fy-2083-calculator');
    const incomeInput = form?.querySelector('#assessable-income');
    const results = form?.querySelector('#fy-2083-results');
    if (!form || !incomeInput || !results) return;

    const formatNpr = amount => new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 }).format(amount);
    const updateEstimate = () => {
        const rawIncome = incomeInput.value.trim();
        if (!rawIncome) {
            results.textContent = 'Enter assessable income to estimate eligible deductions and tax.';
            return;
        }

        try {
            const deductions = calculateAllowableDeductions({
                assessableIncome: rawIncome,
                retirementContribution: form.querySelector('#retirement-contribution').value || 0,
                annualTuition: form.querySelector('#annual-tuition').value || 0,
                lifeInsurancePremium: form.querySelector('#life-premium').value || 0,
                healthInsurancePremium: form.querySelector('#health-premium').value || 0,
                houseInsurancePremium: form.querySelector('#house-premium').value || 0,
                remoteAreaCategory: form.querySelector('#remote-area-category').value
            });
            const tax = calculateIncomeTax({
                year: '2083/84',
                taxableIncome: deductions.taxableIncome,
                socialSecurityExempt: form.querySelector('#current-ssf-exempt').checked,
                femaleTaxCredit: form.querySelector('#current-female-credit').checked
            });

            results.innerHTML = `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <p class="m-0">Retirement fund <strong class="text-themeText">NPR ${formatNpr(deductions.retirementFund)}</strong></p>
                    <p class="m-0">Education fee <strong class="text-themeText">NPR ${formatNpr(deductions.educationFee)}</strong></p>
                    <p class="m-0">Life insurance <strong class="text-themeText">NPR ${formatNpr(deductions.lifeInsurance)}</strong></p>
                    <p class="m-0">Health insurance <strong class="text-themeText">NPR ${formatNpr(deductions.healthInsurance)}</strong></p>
                    <p class="m-0">House insurance <strong class="text-themeText">NPR ${formatNpr(deductions.houseInsurance)}</strong></p>
                    <p class="m-0">Remote area allowance <strong class="text-themeText">NPR ${formatNpr(deductions.remoteAreaAllowance)}</strong></p>
                </div>
                <div class="border-t border-themeBorder mt-4 pt-4 space-y-2">
                    <p class="m-0">Estimated deductions and allowance <strong class="text-themeText">NPR ${formatNpr(deductions.total)}</strong></p>
                    <p class="m-0">Estimated taxable income <strong class="text-themeText">NPR ${formatNpr(deductions.taxableIncome)}</strong></p>
                    <p class="m-0">Estimated FY 2083/84 income tax <strong class="text-gold">NPR ${formatNpr(tax.tax)}</strong></p>
                </div>
                <p class="text-xs mt-4 mb-0">Indicative estimate only. Deductions, allowances, and credits depend on statutory eligibility and records.</p>`;
        } catch (error) {
            results.textContent = error.message;
        }
    };

    form.addEventListener('input', updateEstimate);
    form.addEventListener('change', updateEstimate);
}

function bindContactForm(root) {
    const form = root.querySelector('#contact-form');
    const submitButton = form?.querySelector('button[type="submit"]');
    const status = root.querySelector('#form-status');
    if (!form || !submitButton || !status) return;

    form.addEventListener('submit', async event => {
        event.preventDefault();
        submitButton.disabled = true;
        submitButton.textContent = 'Sending securely...';
        status.classList.add('hidden');

        const payload = {
            company: root.querySelector('#contact-company').value.trim(),
            email: root.querySelector('#contact-email').value.trim(),
            domain: root.querySelector('#contact-domain').value,
            message: root.querySelector('#contact-message').value.trim()
        };

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (!response.ok || !data.success) throw new Error('Inquiry request was not accepted.');

            status.classList.remove('hidden', 'text-red-500', 'border-red-500', 'bg-red-500/10');
            status.classList.add('text-gold', 'border-gold', 'bg-gold/10');
            status.textContent = 'Inquiry sent successfully. A partner will review your request.';
            form.reset();
        } catch {
            status.classList.remove('hidden', 'text-gold', 'border-gold', 'bg-gold/10');
            status.classList.add('text-red-500', 'border-red-500', 'bg-red-500/10');
            status.textContent = 'Failed to send. Please try again or email us directly.';
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Submit Inquiry';
        }
    });
}


// ==========================================
// 3. UI COMPONENTS (Theme, FAQ, Ticker, Cursor)
// ==========================================

function initTheme() {
    // --- FIX: Apply instantly on page load ---
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
    } else if (savedTheme === 'light') {
        document.documentElement.classList.remove('dark');
    }

    const themeBtn = document.getElementById('themeToggle');
    const themeBtnMobile = document.getElementById('themeToggleMobile');

    const toggle = () => {
        // Toggles class instantly and saves to localStorage
        const isDark = document.documentElement.classList.toggle('dark');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    };

    // Cleanly bind desktop button
    if (themeBtn) {
        const newBtn = themeBtn.cloneNode(true);
        themeBtn.parentNode.replaceChild(newBtn, themeBtn);
        newBtn.addEventListener('click', toggle);
    }

    // Cleanly bind mobile button
    if (themeBtnMobile) {
        const newBtnMobile = themeBtnMobile.cloneNode(true);
        themeBtnMobile.parentNode.replaceChild(newBtnMobile, themeBtnMobile);
        newBtnMobile.addEventListener('click', toggle);
    }
}

function initFAQ() {
    const container = document.getElementById('faq-container');
    const searchInput = document.getElementById('faq-search');
    if (!container || !searchInput) return;

    const renderFAQs = (data) => {
        container.innerHTML = data.map((item, index) => `
            <div class="faq-item bg-themeSurface border border-themeBorder rounded-lg overflow-hidden transition-all duration-300">
                <button class="faq-btn w-full px-6 py-5 text-left flex justify-between items-center focus:outline-none interactable group" data-index="${index}">
                    <span class="font-serif text-lg font-medium text-themeText group-hover:text-gold transition-colors pr-4">${item.q}</span>
                    <i data-lucide="chevron-down" class="w-5 h-5 text-gold transform transition-transform duration-300 faq-icon"></i>
                </button>
                <div class="faq-content hidden px-6 pb-6 text-themeMuted text-sm leading-relaxed border-t border-themeBorder/50 mt-2 pt-4">
                    ${item.a}
                </div>
            </div>
        `).join('');
        lucide.createIcons();
        bindFAQEvents();
    };

    const bindFAQEvents = () => {
        document.querySelectorAll('.faq-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const content = this.nextElementSibling;
                const icon = this.querySelector('.faq-icon');

                document.querySelectorAll('.faq-content').forEach(el => {
                    if (el !== content) el.classList.add('hidden');
                });
                document.querySelectorAll('.faq-icon').forEach(el => {
                    if (el !== icon) el.classList.remove('rotate-180');
                });

                content.classList.toggle('hidden');
                icon.classList.toggle('rotate-180');
            });
        });
    };

    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = faqData.filter(item => item.q.toLowerCase().includes(term) || item.a.toLowerCase().includes(term));
        renderFAQs(filtered);
    });

    renderFAQs(faqData);
}

const fallbackNewsItems = [
    { title: "Check Nepal Rastra Bank's latest monetary policy, circulars, and notices", link: 'https://www.nrb.org.np/', source: 'Nepal Rastra Bank' },
    { title: 'Review current IRD tax circulars, filing dates, and taxpayer notices', link: 'https://ird.gov.np/', source: 'Inland Revenue Department' },
    { title: 'Find company registration and filing notices from the OCR', link: 'https://ocr.gov.np/', source: 'Office of Company Registrar' },
    { title: 'Ugratara Advisors: audit, tax, and financial advisory in Nepal', link: 'https://www.ugrataraadvisors.com.np/contact', source: 'Ugratara Advisors' }
];

function renderNewsTicker(items) {
    const content = document.getElementById('news-ticker-content');
    if (!content) return;

    const group = document.createElement('div');
    group.className = 'ticker-group';
    for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const headline = document.createElement('span');
        headline.className = 'ticker-item';

        const date = new Date(item.date);
        if (item.date && Number.isFinite(date.getTime())) {
            const time = document.createElement('time');
            time.className = 'ticker-date';
            time.dateTime = date.toISOString();
            time.textContent = `[${date.toLocaleDateString('en-NP', { month: 'short', day: 'numeric' })}] `;
            headline.append(time);
        }

        let safeUrl;
        try {
            if (typeof item.link !== 'string' || !item.link.trim()) throw new Error('Missing news link.');
            const parsedUrl = new URL(item.link, window.location.origin);
            if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') safeUrl = parsedUrl.href;
        } catch {
            safeUrl = null;
        }

        if (safeUrl) {
            const link = document.createElement('a');
            link.href = safeUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.className = 'ticker-link interactable';
            link.textContent = item.title || 'Open news update';
            headline.append(link);
        } else {
            headline.append(document.createTextNode(item.title || 'Financial and regulatory update'));
        }

        if (item.source) {
            const source = document.createElement('span');
            source.className = 'ticker-source';
            source.textContent = ` — ${item.source}`;
            headline.append(source);
        }
        group.append(headline);
    }

    const duplicate = group.cloneNode(true);
    duplicate.setAttribute('aria-hidden', 'true');
    duplicate.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });
    content.replaceChildren(group, duplicate);
}

async function loadNewsTicker() {
    const wrap = document.getElementById('news-ticker-wrap');
    if (!wrap) return;

    renderNewsTicker(fallbackNewsItems);
    wrap.setAttribute('aria-busy', 'true');
    try {
        const response = await fetch('/api/news');
        if (!response.ok) throw new Error('News feed request failed.');
        const result = await response.json();
        if (result.success && Array.isArray(result.data) && result.data.length) {
            renderNewsTicker(result.data);
        }
    } catch {
        renderNewsTicker(fallbackNewsItems);
    } finally {
        wrap.setAttribute('aria-busy', 'false');
        bindCustomCursor();
    }
}


function preparePageMotion(root) {
    root.querySelectorAll('section').forEach(section => section.classList.add('reveal'));

    const heading = root.querySelector('h1');
    const hero = heading && (heading.closest('section') || heading.parentElement);
    if (hero) hero.classList.add('page-hero', 'reveal');

    pageParallaxTargets = [];
    const topLevelSections = Array.from(root.children).filter(child => child.tagName === 'SECTION');
    const parallaxSections = topLevelSections.length ? topLevelSections : (hero ? [hero] : []);
    parallaxSections.forEach((section, index) => {
        section.classList.add('parallax-section');
        let layer = section.querySelector(':scope > .page-parallax-layer');
        if (!layer) {
            layer = document.createElement('span');
            layer.classList.add('page-parallax-layer');
            section.prepend(layer);
        }
        const depth = index % 2 === 0 ? 1 : -1;
        layer.classList.toggle('page-parallax-layer--reverse', depth < 0);
        layer.setAttribute('aria-hidden', 'true');
        pageParallaxTargets.push({ section, layer, depth });
    });

    root.querySelectorAll('.grid').forEach(grid => {
        Array.from(grid.children).forEach((item, index) => {
            item.classList.add('motion-stagger');
            item.style.setProperty('--stagger-delay', `${Math.min(index, 6) * 70}ms`);
        });
    });

    root.querySelectorAll('.btn-solid-gold, .btn-gold-fill').forEach(button => button.classList.add('magnetic-button'));
    updatePageParallax();
}

function updatePageParallax() {
    if (reducedMotion.matches) return;
    const viewportCenter = window.innerHeight / 2;

    pageParallaxTargets.forEach(({ section, layer, depth }) => {
        const bounds = section.getBoundingClientRect();
        if (bounds.bottom < -160 || bounds.top > window.innerHeight + 160) return;

        const sectionCenter = bounds.top + bounds.height / 2;
        const normalizedDistance = Math.max(-1, Math.min(1, (viewportCenter - sectionCenter) / (window.innerHeight * 0.75)));
        layer.style.setProperty('--parallax-x', `${depth * 18}px`);
        layer.style.setProperty('--parallax-y', `${(-normalizedDistance * 28 * depth).toFixed(1)}px`);
        layer.style.setProperty('--parallax-rotate-x', `${(normalizedDistance * 2.2 * depth).toFixed(2)}deg`);
        layer.style.setProperty('--parallax-rotate-y', `${(normalizedDistance * 1.8 * depth).toFixed(2)}deg`);
    });
}

function initCountUps(root) {
    if (countObserver) countObserver.disconnect();
    const counters = root.querySelectorAll('[data-count-up]');
    const renderFinalValue = element => {
        const target = Number(element.dataset.countUp);
        const suffix = element.dataset.countSuffix || '';
        element.textContent = `${target.toLocaleString()}${suffix}`;
    };

    if (reducedMotion.matches || typeof IntersectionObserver === 'undefined') {
        counters.forEach(renderFinalValue);
        return;
    }

    countObserver = new IntersectionObserver((entries, activeObserver) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const element = entry.target;
            const target = Number(element.dataset.countUp);
            const suffix = element.dataset.countSuffix || '';
            const startTime = performance.now();
            activeObserver.unobserve(element);

            const tick = currentTime => {
                if (!element.isConnected) return;
                const progress = Math.min((currentTime - startTime) / 1100, 1);
                element.textContent = `${Math.round(target * progress).toLocaleString()}${suffix}`;
                if (progress < 1) requestAnimationFrame(tick);
            };

            requestAnimationFrame(tick);
        });
    }, { threshold: 0.65 });

    counters.forEach(counter => countObserver.observe(counter));
}

function initProcessSteps(root) {
    if (processObserver) processObserver.disconnect();
    const steps = Array.from(root.querySelectorAll('[data-process-step]'));
    const controls = Array.from(root.querySelectorAll('[data-process-target]'));
    processTimeline = null;
    if (!steps.length || !controls.length) return;

    const timeline = root.querySelector('.timeline-line');
    const markers = steps.map(step => step.querySelector('.process-step-marker'));
    if (timeline && markers.every(Boolean)) {
        processTimeline = { timeline, parent: timeline.parentElement, markers };
        updateProcessTimelineGeometry();
        steps.forEach(step => {
            step.addEventListener('transitionend', event => {
                if (event.propertyName === 'transform') {
                    updateProcessTimelineGeometry();
                    updateProcessTimelineProgress();
                }
            });
        });
    }

    const setActiveStep = id => {
        controls.forEach(control => {
            const active = control.dataset.processTarget === id;
            control.classList.toggle('is-active', active);
            control.setAttribute('aria-pressed', String(active));
        });
        steps.forEach(step => step.classList.toggle('is-current', step.id === id));
        updateProcessTimelineGeometry();
        updateProcessTimelineProgress();
    };

    setActiveStep(steps[0].id);
    controls.forEach(control => {
        control.addEventListener('click', () => {
            const step = document.getElementById(control.dataset.processTarget);
            if (!step) return;
            setActiveStep(step.id);
            step.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
        });
    });

    if (reducedMotion.matches || typeof IntersectionObserver === 'undefined') {
        return;
    }

    processObserver = new IntersectionObserver(entries => {
        const activeEntry = entries
            .filter(entry => entry.isIntersecting)
            .sort((left, right) => left.boundingClientRect.top - right.boundingClientRect.top)[0];
        if (activeEntry) setActiveStep(activeEntry.target.id);
    }, { rootMargin: '-35% 0px -50% 0px', threshold: 0 });

    steps.forEach(step => processObserver.observe(step));
}

function updateProcessTimelineGeometry() {
    if (!processTimeline) return;
    const { timeline, parent, markers } = processTimeline;
    const parentTop = parent.getBoundingClientRect().top;
    const first = markers[0].getBoundingClientRect();
    const last = markers[markers.length - 1].getBoundingClientRect();
    const start = first.top + first.height / 2 - parentTop;
    const end = last.top + last.height / 2 - parentTop;

    timeline.style.setProperty('--process-line-top', `${Math.max(0, start)}px`);
    timeline.style.setProperty('--process-line-height', `${Math.max(1, end - start)}px`);
}

function updateProcessTimelineProgress() {
    if (!processTimeline) return;
    const { timeline, markers } = processTimeline;
    if (!window.matchMedia('(min-width: 768px)').matches) {
        timeline.style.setProperty('--process-progress', '0');
        return;
    }

    const first = markers[0].getBoundingClientRect();
    const last = markers[markers.length - 1].getBoundingClientRect();
    const start = first.top + first.height / 2;
    const end = last.top + last.height / 2;
    const range = end - start;
    const progress = range > 0
        ? (window.innerHeight * 0.45 - start) / range
        : 0;
    timeline.style.setProperty('--process-progress', String(Math.max(0, Math.min(1, progress))));
}

function initReveals() {
    if (observer) observer.disconnect();
    clearTimeout(revealFallbackTimeout);
    const reveals = document.querySelectorAll('.reveal');
    reveals.forEach(el => el.classList.remove('active', 'reveal-pending'));
    pendingRevealTargets = new Set(reveals);

    if (reducedMotion.matches || typeof IntersectionObserver === 'undefined') {
        reveals.forEach(el => el.classList.add('active'));
        pendingRevealTargets.clear();
        return;
    }

    observer = new IntersectionObserver((entries, activeObserver) => {
        if (entries.length) clearTimeout(revealFallbackTimeout);
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                entry.target.classList.remove('reveal-pending');
                pendingRevealTargets.delete(entry.target);
                activeObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    reveals.forEach(element => {
        const bounds = element.getBoundingClientRect();
        if (bounds.top < window.innerHeight && bounds.bottom > 0) {
            element.classList.add('active');
            pendingRevealTargets.delete(element);
        } else {
            element.classList.add('reveal-pending');
            observer.observe(element);
        }
    });
    if (pendingRevealTargets.size) {
        revealFallbackTimeout = setTimeout(() => {
            for (const element of pendingRevealTargets) {
                element.classList.add('active');
                element.classList.remove('reveal-pending');
                observer?.unobserve(element);
            }
            pendingRevealTargets.clear();
        }, 1800);
    }
    revealVisibleContent();
}

function revealVisibleContent() {
    for (const element of pendingRevealTargets) {
        const bounds = element.getBoundingClientRect();
        if (bounds.top < window.innerHeight && bounds.bottom > 0) {
            element.classList.add('active');
            element.classList.remove('reveal-pending');
            observer?.unobserve(element);
            pendingRevealTargets.delete(element);
        }
    }
}

function updateScrollMotion() {
    if (scrollMotionScheduled) return;
    scrollMotionScheduled = true;
    requestAnimationFrame(() => {
        const progress = document.getElementById('scroll-progress');
        const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (progress) progress.style.transform = `scaleX(${scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0})`;

        updateProcessTimelineProgress();
        if (!reducedMotion.matches) {
            revealVisibleContent();
            updatePageParallax();
            const hero = document.querySelector('.page-hero');
            if (hero) {
                const shift = Math.max(-24, Math.min(24, -hero.getBoundingClientRect().top * 0.08));
                hero.style.setProperty('--hero-shift', `${shift.toFixed(1)}px`);
            }
        }

        scrollMotionScheduled = false;
    });
}

function bindMotionInteractions() {
    if (motionInteractionsBound || reducedMotion.matches || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    motionInteractionsBound = true;

    document.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch' || !(event.target instanceof Element)) return;

        const card = event.target.closest('.service-card, .team-card');
        if (card) {
            const bounds = card.getBoundingClientRect();
            const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
            const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
            card.style.setProperty('--tilt-x', `${(-vertical * 4).toFixed(2)}deg`);
            card.style.setProperty('--tilt-y', `${(horizontal * 4).toFixed(2)}deg`);
        }

        const button = event.target.closest('.magnetic-button');
        if (button) {
            const bounds = button.getBoundingClientRect();
            const x = event.clientX - (bounds.left + bounds.width / 2);
            const y = event.clientY - (bounds.top + bounds.height / 2);
            button.style.setProperty('--magnetic-x', `${(x * 0.08).toFixed(2)}px`);
            button.style.setProperty('--magnetic-y', `${(y * 0.08).toFixed(2)}px`);
        }
    }, { passive: true });

    document.addEventListener('pointerout', event => {
        if (!(event.target instanceof Element)) return;
        const relatedTarget = event.relatedTarget;
        const card = event.target.closest('.service-card, .team-card');
        if (card && !(relatedTarget instanceof Node && card.contains(relatedTarget))) {
            card.style.setProperty('--tilt-x', '0deg');
            card.style.setProperty('--tilt-y', '0deg');
        }

        const button = event.target.closest('.magnetic-button');
        if (button && !(relatedTarget instanceof Node && button.contains(relatedTarget))) {
            button.style.setProperty('--magnetic-x', '0px');
            button.style.setProperty('--magnetic-y', '0px');
        }
    });
}

function showSiteToast(message) {
    const toast = document.getElementById('site-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }

    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Clipboard copy was rejected by the browser.');
}

document.addEventListener('click', async event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('[data-copy-email]');
    if (!button) return;

    try {
        await copyTextToClipboard(button.dataset.copyEmail);
        showSiteToast('Email address copied.');
    } catch (error) {
        console.error('Unable to copy email address:', error);
        showSiteToast('Could not copy. Please select the email address instead.');
    }
});

function bindCustomCursor() {
    if (window.innerWidth > 768) {
        document.querySelectorAll('.interactable, a, button, input, textarea, select').forEach(el => {
            if (!el.dataset.cursorBound) {
                el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
                el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
                el.dataset.cursorBound = "true";
            }
        });
    }
}

function toggleMobileMenu() {
    const mobileMenu = document.getElementById('mobile-menu');
    const iconMenu = document.getElementById('mobile-icon-menu');
    const iconClose = document.getElementById('mobile-icon-close');
    const menuButton = document.getElementById('mobile-menu-btn');
    if (mobileMenu.classList.contains('open')) {
        mobileMenu.classList.remove('open'); iconMenu.classList.remove('hidden'); iconClose.classList.add('hidden'); document.body.style.overflowY = 'auto';
        mobileMenu.setAttribute('aria-hidden', 'true');
        mobileMenu.inert = true;
        if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
        if (menuButton && mobileMenu.contains(document.activeElement)) menuButton.focus();
    } else {
        mobileMenu.classList.add('open'); iconMenu.classList.add('hidden'); iconClose.classList.remove('hidden'); document.body.style.overflowY = 'hidden';
        mobileMenu.setAttribute('aria-hidden', 'false');
        mobileMenu.inert = false;
        if (menuButton) menuButton.setAttribute('aria-expanded', 'true');
    }
}

// ==========================================
// 4. BOOTSTRAPPER 
// ==========================================
async function boot() {
    try {
        const navRes = await fetch('/components/nav.html');
        document.getElementById('nav-placeholder').innerHTML = await navRes.text();

        const footerRes = await fetch('/components/footer.html');
        document.getElementById('footer-placeholder').innerHTML = await footerRes.text();

        // Initialize Theme AFTER nav is loaded so buttons exist
        initTheme();
        loadNewsTicker();

        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', toggleMobileMenu);

        window.addEventListener('scroll', () => {
            const navbar = document.getElementById('navbar');
            if (window.scrollY > 20) { navbar.classList.add('nav-scrolled', 'py-2'); navbar.classList.remove('py-4', 'md:py-6', 'border-transparent'); }
            else { navbar.classList.remove('nav-scrolled', 'py-2'); navbar.classList.add('py-4', 'md:py-6', 'border-transparent'); }
        }, { passive: true });

        window.addEventListener('scroll', updateScrollMotion, { passive: true });
        window.addEventListener('resize', () => {
            updateProcessTimelineGeometry();
            updateScrollMotion();
        }, { passive: true });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && document.getElementById('mobile-menu')?.classList.contains('open')) toggleMobileMenu();
        });
        bindMotionInteractions();
        updateScrollMotion();

        if (window.innerWidth > 768) {
            const cursorDot = document.querySelector('.cursor-dot');
            const cursorOutline = document.querySelector('.cursor-outline');
            if (cursorDot && cursorOutline) {
                window.addEventListener('mousemove', (e) => {
                    cursorDot.style.left = `${e.clientX}px`; cursorDot.style.top = `${e.clientY}px`;
                    cursorOutline.animate({ left: `${e.clientX}px`, top: `${e.clientY}px` }, { duration: 500, fill: "forwards", easing: "ease-out" });
                });
            }
        }

        // Read the URL and Navigate to the correct page
        const pathRoute = window.location.pathname.substring(1) || 'home';
        await navigateTo(pathRoute, false);

    } catch (error) {
        console.error("Boot sequence failed:", error);
    }
}

document.addEventListener('DOMContentLoaded', boot);