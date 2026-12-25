const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('existing SPA routes still have page fragments', () => {
    const routes = [
        'home',
        'about',
        'hari-sapkota',
        'services',
        'methodology',
        'taxation',
        'faq',
        'contact',
        'intelligence',
        'ai-assistant',
        'privacy-terms',
        'service-detail',
        'article-detail'
    ];

    routes.forEach(route => {
        assert.ok(fs.existsSync(path.join(root, 'public/pages', `${route}.html`)), `Missing route fragment: ${route}`);
    });
});

test('Hari profile details, portrait fallback, and contact actions are present', () => {
    const profile = read('public/pages/hari-sapkota.html');
    const imagePath = '/assets/team/hari-sapkota.webp';

    assert.match(profile, /Hari Sapkota/);
    assert.match(profile, /Principal Investigator/);
    assert.match(profile, /hari\.sapkota@ugrataraadvisors\.com\.np/);
    assert.match(profile, /mailto:hari\.sapkota@ugrataraadvisors\.com\.np/);
    assert.match(profile, /data-copy-email="hari\.sapkota@ugrataraadvisors\.com\.np"/);
    assert.match(profile, new RegExp(imagePath.replaceAll('/', '\\/')));
    assert.match(profile, /onerror="this\.hidden = true"/);
    assert.match(profile, /Back to Home/);
});

test('homepage keeps a generic team teaser while the historical CA profiles live on About', () => {
    const home = read('public/pages/home.html');
    const about = read('public/pages/about.html');

    for (const name of ['CA Rojina Dongol', 'CA Kritika Paneru']) {
        assert.ok(about.includes(name), `About page missing ${name}`);
        assert.ok(!home.includes(name), `Homepage must not disclose ${name}`);
    }
    assert.doesNotMatch(home, /\/assets\/(?:rojina|kritika)(?:%20copy)?\.png/i);
    assert.match(home, /Meet Our Experts/);
    assert.match(home, /href="\/about"/);
    assert.ok(about.includes('/assets/rojina%20copy.png'));
    assert.ok(about.includes('/assets/kritika.png'));
    assert.match(about, /mailto:info@ugrataraadvisors\.com\.np/);
    assert.doesNotMatch(home, /CA Rojina|CA Kritika|Hari Sapkota|hari-sapkota/);
    assert.doesNotMatch(about, /Hari Sapkota|hari-sapkota/);
    assert.match(about, /id="leadership"/);
});

test('Hari profile remains direct-only, returns home, and is excluded from discovery', () => {
    const profile = read('public/pages/hari-sapkota.html');
    const home = read('public/pages/home.html');
    const about = read('public/pages/about.html');
    const nav = read('public/components/nav.html');
    const footer = read('public/components/footer.html');
    const sitemap = read('public/sitemap.xml');
    const app = read('public/js/app.js');
    const robots = read('public/robots.txt');
    const server = read('server.js');

    assert.match(profile, /Back to Home/);
    assert.match(profile, /navigateTo\('home'\)/);
    assert.doesNotMatch([home, about, nav, footer, sitemap].join('\n'), /Hari Sapkota|hari-sapkota/);
    assert.match(app, /route === 'hari-sapkota' \? 'noindex, nofollow'/);
    assert.match(robots, /Disallow: \/hari-sapkota/);
    assert.match(server, /app\.get\('\/hari-sapkota'/);
    assert.match(server, /X-Robots-Tag', 'noindex, nofollow'/);
});

test('site-wide motion has a reduced-motion path and preserved SPA routing', () => {
    const app = read('public/js/app.js');
    const css = read('public/css/style.css');
    const index = read('public/index.html');
    const methodology = read('public/pages/methodology.html');
    const home = read('public/pages/home.html');

    assert.match(app, /fetch\(`\/pages\/\$\{baseRoute\}\.html`\)/);
    assert.match(app, /function updateScrollMotion/);
    assert.match(app, /function initProcessSteps/);
    assert.match(app, /function revealVisibleContent/);
    assert.match(app, /pendingRevealTargets/);
    assert.match(app, /function updateProcessTimelineGeometry/);
    assert.match(app, /function updateProcessTimelineProgress/);
    assert.match(app, /function updatePageParallax/);
    assert.match(app, /updatePageParallax\(\);/);
    assert.match(css, /\.timeline-line::after[\s\S]*scaleY\(var\(--process-progress, 0\)\)/);
    assert.match(css, /top: var\(--process-line-top, 28px\)/);
    assert.match(css, /\.page-parallax-layer[\s\S]*translate3d\(/);
    assert.match(home, /class="home-hero-visual hidden md:grid"/);
    assert.match(home, /Corporate Structuring\./);
    assert.match(methodology, /class="process-nav[\s\S]*?<\/div>\s*<div class="process-steps relative">\s*<div class="timeline-line/);
    assert.equal((methodology.match(/class="process-step-marker/g) || []).length, 6);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(index, /id="scroll-progress"/);
});

test('mobile navigation exposes and updates its expanded state', () => {
    const nav = read('public/components/nav.html');
    const app = read('public/js/app.js');

    assert.match(nav, /aria-controls="mobile-menu" aria-expanded="false"/);
    assert.match(nav, /aria-hidden="true" inert/);
    assert.match(app, /mobileMenu\.setAttribute\('aria-hidden', 'false'\)/);
    assert.match(app, /mobileMenu\.inert = false/);
});

test('contact form is bound by SPA navigation and has no inert inline script', () => {
    const page = read('public/pages/contact.html');
    const app = read('public/js/app.js');

    assert.match(page, /id="contact-form"/);
    assert.doesNotMatch(page, /<script\b/i);
    assert.match(app, /if \(baseRoute === 'contact'\) bindContactForm\(appRoot\)/);
    assert.match(app, /function bindContactForm\(root\)/);
    assert.match(app, /fetch\('\/api\/contact'/);
});

test('FY 2083/84 tax calculations apply progressive brackets, deductions, and credits', async () => {
    const { calculateAllowableDeductions, calculateIncomeTax } = await import(pathToFileURL(path.join(root, 'public/js/tax-calculator.mjs')));

    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 1_200_000 }).tax, 30_000);
    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 1_200_000, socialSecurityExempt: true }).tax, 20_000);
    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 1_200_000, femaleTaxCredit: true }).tax, 27_000);
    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 4_500_000 }).tax, 810_000);
    assert.equal(calculateIncomeTax({ year: '2082/83', taxableIncome: 1_200_000, maritalStatus: 'single' }).tax, 145_000);
    assert.equal(calculateIncomeTax({ year: '2082/83', taxableIncome: 1_200_000, maritalStatus: 'married' }).tax, 116_000);
    assert.throws(() => calculateIncomeTax({ year: '2083/84', taxableIncome: -1 }), RangeError);

    const deductions = calculateAllowableDeductions({
        assessableIncome: 1_200_000,
        retirementContribution: 500_000,
        annualTuition: 200_000,
        lifeInsurancePremium: 50_000,
        healthInsurancePremium: 25_000,
        houseInsurancePremium: 15_000,
        remoteAreaCategory: 'E'
    });
    assert.equal(deductions.retirementFund, 400_000);
    assert.equal(deductions.educationFee, 25_000);
    assert.equal(deductions.lifeInsurance, 40_000);
    assert.equal(deductions.healthInsurance, 20_000);
    assert.equal(deductions.houseInsurance, 10_000);
    assert.equal(deductions.remoteAreaAllowance, 10_000);
    assert.equal(deductions.taxableIncome, 695_000);
    assert.throws(() => calculateAllowableDeductions({ assessableIncome: 100, remoteAreaCategory: 'Z' }), RangeError);
});

test('tax page presents the current schedule, deductions, disclaimer, TDS deadline, and calculator', () => {
    const page = read('public/pages/taxation.html');
    const app = read('public/js/app.js');
    const css = read('public/css/style.css');

    assert.match(page, /Updated for FY 2083\/84 \(Dec 2026\)/);
    assert.match(page, /Based on Finance Act 2083 \(FY 2083\/84\)/);
    assert.doesNotMatch(page, /PKF T\.R\. Upadhya/);
    assert.match(page, /NPR 10,00,000/);
    assert.match(page, /NPR 5,00,000/);
    assert.match(page, /25% of annual tuition, up to NPR 25,000/);
    assert.match(page, /Qualifying special industries/);
    assert.match(page, /30%/);
    assert.match(page, /20%, subject to category and conditions/);
    assert.match(page, /within 25 days after the end of the Nepali month/);
    assert.match(page, /id="fy-2083-calculator"/);
    assert.match(page, /id="tax-comparison-form"/);
    assert.match(page, /id="taxable-income"[^>]*class="tax-form-control/);
    assert.match(page, /id="legacy-marital-status"[^>]*class="tax-form-control/);
    assert.match(css, /\.tax-form-control\s*\{[^}]*color-scheme: light;/s);
    assert.match(css, /\.dark \.tax-form-control\s*\{[^}]*color-scheme: dark;/s);
    assert.match(app, /initTaxCalculator\(appRoot, taxCalculator\)/);
    assert.match(app, /initFY2083Calculator\(appRoot, taxCalculator\)/);
    assert.equal((page.match(/class="tax-table-scroll/g) || []).length, 4);
    assert.equal((page.match(/class="tax-scroll-hint"/g) || []).length, 4);
    assert.match(page, /aria-label="FY 2083\/84 individual income tax slabs table" tabindex="0"/);
    assert.match(css, /\.tax-table-scroll\s*\{[^}]*overflow-x: auto/s);
    assert.match(css, /\.tax-page button,[\s\S]*min-height: 2\.75rem/);
    assert.doesNotMatch(page, /text-\[#9CA3AF\]|text-white/);
});

test('shared financial news ticker restores the RSS feed and respects reduced motion', () => {
    const index = read('public/index.html');
    const home = read('public/pages/home.html');
    const css = read('public/css/style.css');
    const app = read('public/js/app.js');
    const server = read('server.js');

    assert.ok(index.indexOf('id="news-ticker-wrap"') < index.indexOf('id="app-root"'));
    assert.doesNotMatch(index, /Market &amp; Regulatory|ticker-label/);
    assert.doesNotMatch(css, /\.ticker-label/);
    assert.match(app, /async function loadNewsTicker\(\)/);
    assert.match(app, /fetch\('\/api\/news'\)/);
    assert.match(app, /noopener noreferrer/);
    assert.match(server, /Inland Revenue Department/);
    assert.match(server, /Office of Company Registrar/);
    assert.match(server, /Nepal Rastra Bank/);
    assert.match(server, /No relevant financial or regulatory articles found in feed/);
    assert.match(server, /const title = \(item\.title \|\| ''\)\.split\(' - '\)\[0\]/);
    assert.match(server, /relevantNews\.slice\(0, 10\)/);
    assert.match(server, /encodeURIComponent\(query\)/);
    assert.match(index, /class="ticker-spacer"/);
    assert.doesNotMatch(home, /news-ticker-wrap/);
    assert.match(css, /animation: ticker-scroll 58s linear infinite/);
    assert.match(css, /\.ticker-wrap\s*\{[^}]*position: fixed;/s);
    assert.match(css, /top: var\(--site-nav-height\)/);
    assert.match(css, /\.ticker-wrap:hover \.ticker/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(app, /loadNewsTicker\(\);/);
});

test('AI assistant provides safe markdown, copy, prompt chips, and responsive scrollable output', () => {
    const page = read('public/pages/ai-assistant.html');
    const ai = read('public/js/ai.js');
    const server = read('server.js');
    const css = read('public/css/style.css');

    assert.match(page, /id="ai-chat-form"/);
    assert.match(page, /data-ai-prompt=/);
    assert.match(page, /aria-busy="false"/);
    assert.match(ai, /marked@15\.0\.12/);
    assert.match(ai, /DOMPurify\.sanitize/);
    assert.match(ai, /Copy response/);
    assert.match(ai, /ai-table-scroll/);
    assert.match(ai, /chatInput\.addEventListener\('keydown'/);
    assert.match(ai, /chatForm\.requestSubmit\(\)/);
    assert.match(server, /Respond in clear Markdown/);
    assert.match(server, /first NPR 1,000,000 at 1% Social Security Tax/);
    assert.match(server, /within 25 days after Nepali month-end/);
    assert.match(css, /\.ai-chat-card[\s\S]*100dvh/);
    assert.match(css, /\.ai-table-scroll[\s\S]*overflow-x: auto/);
    assert.match(css, /overflow-wrap: anywhere/);
});

test('site and route schemas plus llms.txt omit Hari’s unlisted route', () => {
    const index = read('public/index.html');
    const app = read('public/js/app.js');
    const llms = read('public/llms.txt');
    const sitemap = read('public/sitemap.xml');
    const siteSchema = index.match(/<script type="application\/ld\+json" id="site-organization-schema">([\s\S]*?)<\/script>/);

    assert.ok(siteSchema);
    const graph = JSON.parse(siteSchema[1]);
    assert.ok(graph['@graph'].some(item => item['@type'] === 'Organization'));
    assert.ok(graph['@graph'].some(item => item['@type'] === 'AccountingService' && item.areaServed === 'Nepal'));
    assert.ok(graph['@graph'].some(item => item['@type'] === 'WebSite'));
    assert.match(index, /id="route-webpage-schema"/);
    assert.match(app, /function installRouteStructuredData/);
    assert.match(app, /'@type': 'WebPage'/);
    assert.match(app, /'@type': 'Person'/);
    assert.match(app, /'@type': 'FAQPage'/);
    assert.match(app, /'@type': 'Article'/);
    assert.match(app, /dateModified: '2026-12-25'/);
    assert.doesNotMatch(llms, /hari-sapkota|Hari Sapkota/i);
    assert.doesNotMatch(sitemap, /hari-sapkota|Hari Sapkota/i);
});

test('mobile tax tables, theme tokens, route metadata, crawlers, and static caching are covered', () => {
    const app = read('public/js/app.js');
    const css = read('public/css/style.css');
    const index = read('public/index.html');
    const robots = read('public/robots.txt');
    const sitemap = read('public/sitemap.xml');
    const server = read('server.js');
    const cache = read('public/.htaccess');
    const workflow = read('.github/workflows/deploy.yml');
    const services = read('public/pages/services.html');
    const serviceAnswer = services.match(/class="tax-answer-first[^"]*">([^<]+)<\/p>/)?.[1] || '';
    const taxGuides = app.match(/const taxGuideMetadata = \{([\s\S]*?)\n\};/)?.[1] || '';
    const taxGuideSummaries = [...taxGuides.matchAll(/summary: '([^']+)'/g)].map(([, summary]) => summary);

    assert.ok(serviceAnswer.trim().split(/\s+/).length >= 40 && serviceAnswer.trim().split(/\s+/).length <= 60);
    assert.ok(taxGuideSummaries.length > 0);
    assert.ok(taxGuideSummaries.every(summary => summary.trim().split(/\s+/).length >= 40 && summary.trim().split(/\s+/).length <= 60));
    assert.equal((taxGuides.match(/rows: \[/g) || []).length, taxGuideSummaries.length);
    for (const token of ['--navy:', '--royal-blue:', '--gold-current:', '--gold-hover:', '--on-navy:', '--danger:']) {
        assert.ok(css.includes(token), `Missing theme token ${token}`);
    }
    assert.match(css, /\.dark\s*\{[^}]*--surface: #1B263B/s);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(css, /animation: ticker-scroll 58s linear infinite/);
    assert.match(app, /await import\('\.\/ai\.js'\)/);
    assert.match(app, /await import\('\.\/tax-calculator\.mjs'\)/);
    assert.match(app, /function updateRouteMetadata/);
    assert.match(app, /meta\[name="description"\]/);
    assert.match(app, /meta\[property="og:description"\]/);
    assert.match(server, /function servePage/);
    assert.match(server, /function routeStructuredData/);
    assert.match(server, /route-webpage-schema/);
    assert.match(server, /dateModified: '2026-12-25'/);
    assert.match(server, /'@type': 'FAQPage'/);
    assert.match(server, /'@type': 'Person'/);
    assert.match(workflow, /printf '%s\\n' "\$GITHUB_SHA" > tmp\/restart\.txt/);
    const serviceFAQs = server.match(/const serviceFAQs = \[([\s\S]*?)\n\];/)?.[1] || '';
    const taxFAQs = server.match(/const taxFAQs = \[([\s\S]*?)\n\];/)?.[1] || '';
    assert.equal((serviceFAQs.match(/^\s*\[/gm) || []).length, 6);
    assert.equal((taxFAQs.match(/^\s*\[/gm) || []).length, 8);
    assert.match(server, /X-Robots-Tag', 'noindex, nofollow'/);
    assert.match(index, /"telephone": "\+9779801038016"/);

    for (const crawler of ['Googlebot', 'GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended']) {
        assert.match(robots, new RegExp(`User-agent: ${crawler}`));
    }
    assert.match(robots, /Disallow: \/hari-sapkota/);
    for (const route of ['ai-assistant', 'privacy-terms', 'service-detail-tax-advisory', 'service-detail-tax-dispute']) {
        assert.ok(sitemap.includes(`/${route}</loc>`), `Sitemap missing /${route}`);
    }
    assert.match(cache, /max-age=604800, must-revalidate/);
    assert.match(cache, /max-age=300, must-revalidate/);
});
