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

test('historical CA Rojina and CA Kritika cards are restored without listing Hari', () => {
    const home = read('public/pages/home.html');
    const about = read('public/pages/about.html');

    for (const name of ['CA Rojina Dongol', 'CA Kritika Paneru']) {
        assert.ok(home.includes(name), `Homepage missing ${name}`);
        assert.ok(about.includes(name), `About page missing ${name}`);
    }
    assert.ok(home.includes('/assets/rojina.png'));
    assert.ok(home.includes('/assets/kritika.png'));
    assert.ok(about.includes('/assets/rojina%20copy.png'));
    assert.ok(about.includes('/assets/kritika.png'));
    assert.match(home, /navigateToLeadership\(\)/);
    assert.match(about, /mailto:info@ugrataraadvisors\.com\.np/);
    assert.doesNotMatch(home, /Hari Sapkota|hari-sapkota/);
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

    assert.match(profile, /Back to Home/);
    assert.match(profile, /navigateTo\('home'\)/);
    assert.doesNotMatch([home, about, nav, footer, sitemap].join('\n'), /Hari Sapkota|hari-sapkota/);
    assert.match(app, /route === 'hari-sapkota' \? 'noindex, nofollow'/);
});

test('site-wide motion has a reduced-motion path and preserved SPA routing', () => {
    const app = read('public/js/app.js');
    const css = read('public/css/style.css');
    const index = read('public/index.html');

    assert.match(app, /fetch\(`\/pages\/\$\{baseRoute\}\.html`\)/);
    assert.match(app, /function updateScrollMotion/);
    assert.match(app, /function initProcessSteps/);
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

test('FY 2083/84 tax comparison applies progressive brackets and eligible toggles', async () => {
    const { calculateIncomeTax } = await import(pathToFileURL(path.join(root, 'public/js/tax-calculator.mjs')));

    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 1_200_000 }).tax, 30_000);
    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 1_200_000, socialSecurityExempt: true }).tax, 20_000);
    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 1_200_000, femaleTaxCredit: true }).tax, 27_000);
    assert.equal(calculateIncomeTax({ year: '2083/84', taxableIncome: 4_500_000 }).tax, 810_000);
    assert.equal(calculateIncomeTax({ year: '2082/83', taxableIncome: 1_200_000, maritalStatus: 'single' }).tax, 145_000);
    assert.equal(calculateIncomeTax({ year: '2082/83', taxableIncome: 1_200_000, maritalStatus: 'married' }).tax, 116_000);
    assert.throws(() => calculateIncomeTax({ year: '2083/84', taxableIncome: -1 }), RangeError);
});

test('tax page presents the current schedule, deductions, disclaimer, TDS deadline, and calculator', () => {
    const page = read('public/pages/taxation.html');
    const app = read('public/js/app.js');

    assert.match(page, /Updated for FY 2083\/84 \(2026\/27\)/);
    assert.match(page, /Based on Finance Act 2083 \(FY 2083\/84\)/);
    assert.match(page, /NPR 10,00,000/);
    assert.match(page, /NPR 5,00,000/);
    assert.match(page, /within 25 days after the end of the Nepali month/);
    assert.match(page, /id="tax-comparison-form"/);
    assert.match(app, /initTaxCalculator\(appRoot\)/);
});

test('shared tax-alert ticker is visible on every route and respects reduced motion', () => {
    const index = read('public/index.html');
    const home = read('public/pages/home.html');
    const css = read('public/css/style.css');
    const app = read('public/js/app.js');

    assert.ok(index.indexOf('id="news-ticker-wrap"') < index.indexOf('id="app-root"'));
    assert.match(index, /1% Social Security Tax on the first NPR 10 lakh/);
    assert.match(index, /29% above NPR 40 lakh/);
    assert.match(index, /within 25 days after Nepali month-end/);
    assert.match(index, /100% income-tax exemption for five years/);
    assert.match(index, /class="ticker-spacer"/);
    assert.doesNotMatch(home, /news-ticker-wrap/);
    assert.match(css, /animation: ticker-scroll 58s linear infinite/);
    assert.match(css, /\.ticker-wrap\s*\{[^}]*position: fixed;/s);
    assert.match(css, /\.ticker-wrap:hover \.ticker/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
    assert.doesNotMatch(app, /loadNewsTicker/);
});
