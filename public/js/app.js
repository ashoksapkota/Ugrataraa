import { db } from './db.js';
import { calculateIncomeTax } from './tax-calculator.mjs';

let observer;
let countObserver;
let processObserver;
let scrollMotionScheduled = false;
let motionInteractionsBound = false;
let toastTimeout;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!reducedMotion.matches) document.documentElement.classList.add('motion-ready');

const faqData = [
    { q: "What are Nepal's individual income tax slabs for FY 2083/84?", a: "The unified schedule is: first NPR 1,000,000 at 1% Social Security Tax; next NPR 500,000 at 10%; next NPR 1,000,000 at 20%; next NPR 1,500,000 at 27%; and taxable income above NPR 4,000,000 at 29%. The 1% levy is waived for eligible SSF contributors, sole proprietors, and pensioners. Verify eligibility and rates with IRD before filing." },
    { q: "Does FY 2083/84 still have separate single and married income-tax slabs?", a: "The FY 2083/84 schedule is unified. The FY 2082/83 comparison retains its prior marital-status bands, including different lower thresholds; use the unified schedule for FY 2083/84." },
    { q: "What deductions and rebates are available for FY 2083/84?", a: "Subject to statutory conditions: eligible retirement-fund contributions up to the lower of actual contribution, NPR 500,000, or one-third of assessable income; life insurance up to NPR 40,000; health insurance up to NPR 20,000; private house insurance up to NPR 10,000; prescribed remote-area allowance; and a 10% tax rebate for a resident woman whose sole income is employment." },
    { q: "What is the standard corporate income tax rate in Nepal for FY 2083/84?", a: "The standard business rate is 25%. Certain sectors, including banks and financial institutions, insurance, telecom/internet, specified financial transactions, tobacco, and alcohol businesses, may be taxed at 30%; qualifying concessions can also apply." },
    { q: "Can a startup in Nepal get an income-tax exemption?", a: "A startup prescribed by IRD, based on innovative knowledge, skills, technology, or methods and with annual turnover up to NPR 100 million, may qualify for a 100% income-tax exemption for the first five years from commencement of transactions. Annual filing and other conditions still apply." },
    { q: "When must monthly salary TDS be deposited?", a: "For FY 2083/84, monthly salary TDS is due to IRD within 25 days after the end of the Nepali month. Confirm the current filing and payment procedure with IRD." },
    { q: "What is the female tax credit in Nepal?", a: "A 10% rebate on computed income tax is available to a resident woman whose sole income source is employment, subject to statutory conditions." },
    { q: "What is the VAT rate in Nepal?", a: "The standard VAT rate is 13%. Essential goods and services (e.g., basic food, healthcare, education) are exempt. The registration threshold is NPR 5 million annual turnover." },
    { q: "When is the VAT return filing deadline in Nepal?", a: "VAT returns are due monthly (by 25th of the following month) for most businesses, or quarterly for businesses meeting certain criteria." },
    { q: "What are the income tax filing deadlines in Nepal?", a: "Return deadlines and late-filing consequences depend on taxpayer category and current IRD rules. Check the latest official IRD notices or consult a tax professional." },
    { q: "What is the TDS rate on dividends in Nepal?", a: "TDS on dividends is 5% for residents. For non-resident dividends, higher rates apply as specified by the Income Tax Act." },
    { q: "What is the TDS rate on contracts in Nepal?", a: "TDS on contract payments is 1.5% for resident contractors issuing VAT invoices." },
    { q: "What is presumptive tax for small businesses in Nepal?", a: "Small businesses with annual turnover below NPR 3 million may pay a flat presumptive tax ranging from NPR 2,500 to NPR 7,500 depending on location." },
    { q: "What tax concessions may apply to IT businesses in Nepal?", a: "Certain qualifying foreign-currency income from business-process outsourcing, software programming, and cloud-computing services may receive a 50% exemption on the applicable rate through FY 2084/85. This is not a blanket IT-company exemption; verify activity and eligibility with IRD." },
    { q: "What is the excise duty on alcohol and liquor in Nepal?", a: "Excise rates depend on the product classification and current excise schedule. Verify the applicable rate with IRD before pricing or filing." },
    { q: "Are electric vehicles (EVs) exempt from excise duty in Nepal?", a: "EV excise and customs treatment varies by vehicle classification and current Finance Act schedules. Check the current IRD or Customs guidance rather than assuming a blanket exemption." },
    { q: "How do I file my income tax return online in Nepal?", a: "File through the IRD's e-filing portal at ird.gov.np. You need to register, obtain your PAN, and upload your financial details." },
    { q: "What is PAN and is it mandatory in Nepal?", a: "PAN (Permanent Account Number) is mandatory for all individuals and businesses with taxable income." },
    { q: "What is the tax treatment of service exports from Nepal?", a: "Tax treatment depends on the type of service, source of income, foreign-currency receipts, and eligibility for statutory concessions. Confirm the applicable rule with IRD before applying a reduced rate." },
    { q: "What penalties apply for late tax filing in Nepal?", a: "Late-filing penalties and interest depend on the applicable law and taxpayer circumstances. Verify the current amount and process with IRD." },
    { q: "What is the VAT registration threshold in Nepal?", a: "Businesses whose transactions in the preceding 12 months exceed NPR 5,000,000 for goods or NPR 2,000,000 for services may need to register; confirm the applicable category and exceptions with IRD." },
    { q: "What taxes apply to banks and financial institutions in Nepal?", a: "Banks and financial institutions pay a higher corporate tax rate of 30%." },
    { q: "What is the TDS on rent and royalties in Nepal?", a: "TDS on commercial rent is 10% for resident landlords. Royalties paid to residents attract 15% TDS." },
    { q: "Can a resident woman claim the 10% tax rebate?", a: "The rebate is subject to the condition that employment is the resident woman's sole income source, and to all applicable statutory requirements." },
    { q: "What documents are required for tax filing in Nepal?", a: "Typically required: PAN card, audited financial statements, bank statements, TDS certificates, and VAT returns." },
    { q: "What is the dividend tax for resident shareholders in Nepal?", a: "Dividends paid to resident shareholders are subject to a final withholding tax of 5%." },
    { q: "Where can I find the latest official tax rules and circulars in Nepal?", a: "All official tax rules and circulars are published on the Inland Revenue Department's official website: ird.gov.np." }
];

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

        // Update SEO Titles
        const titles = {
            'home': 'Ugratara Advisors',
            'about': 'About Us | Ugratara',
            'hari-sapkota': 'Hari Sapkota | Ugratara',
            'services': 'Services | Ugratara',
            'methodology': 'Our Methodology | Ugratara',
            'taxation': 'Tax Rules | Ugratara',
            'faq': 'Knowledge Base | Ugratara',
            'contact': 'Contact | Ugratara',
            'intelligence': 'Financial Insights | Ugratara',
            'ai-assistant': 'AI Tax Assistant | Ugratara',
            'privacy-terms': 'Privacy & Terms | Ugratara',
            'service-detail': 'Service Details | Ugratara',
            'article-detail': 'Financial Insights | Ugratara'
        };
        document.title = titles[baseRoute] || 'Ugratara Advisors';
        const robotsMeta = document.querySelector('meta[name="robots"]');
        if (robotsMeta) robotsMeta.content = route === 'hari-sapkota' ? 'noindex, nofollow' : 'index, follow';

        // --- AUTOMATICALLY TRIGGER RENDERS BASED ON THE PAGE YOU LOADED ---
        if (baseRoute === 'home') {
            renderHomeGrids();
        }

        if (baseRoute === 'ai-assistant') initAIAssistant();
        if (baseRoute === 'services') renderFullServices();
        if (baseRoute === 'intelligence') renderFullArticles();
        if (baseRoute === 'faq') initFAQ();
        if (baseRoute === 'taxation') initTaxCalculator(appRoot);
        if (baseRoute === 'service-detail' && paramId) loadServiceDetail(paramId);
        if (baseRoute === 'article-detail' && paramId) loadArticleDetail(paramId);

        if (baseRoute === 'contact') bindContactForm(appRoot);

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

window.addEventListener('popstate', (event) => {
    const route = event.state && event.state.route ? event.state.route : 'home';
    navigateTo(route, false);
});

window.navigateToLeadership = async function () {
    await window.navigateTo('about');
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
    document.getElementById('dynamic-service-content').innerHTML = `
        <div class="flex items-center gap-4 mb-6"><i data-lucide="${s.icon}" class="w-8 h-8 text-gold"></i><span class="text-gold uppercase tracking-[0.2em] text-xs font-semibold">Service Architecture</span></div>
        <h1 class="font-serif text-4xl md:text-5xl font-semibold mb-8 text-themeText">${s.title}</h1>
        <div class="prose max-w-none"><h3>Executive Overview</h3><p>${s.overview}</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-10 mt-10"><div><h3>Scope of Work</h3><ul>${s.scope.map(x => `<li>${x}</li>`).join('')}</ul></div><div><h3>Key Deliverables</h3><ul>${s.deliverables.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
        <h3>Implementation Methodology</h3><div class="space-y-4 mt-4 border-l border-gold pl-6">${s.steps.map((x, i) => `<div class="relative"><span class="absolute -left-9 w-6 h-6 bg-navy border border-gold rounded-full flex items-center justify-center text-[10px] text-gold">${i + 1}</span><p class="m-0 text-themeText font-medium">${x}</p></div>`).join('')}</div>
        <div class="bg-themeBg border border-themeBorder p-6 rounded mt-12"><h4 class="text-gold font-serif text-xl mb-2">Why Ugratara?</h4><p class="text-sm m-0">${s.why}</p></div></div>`;
}

function loadArticleDetail(id) {
    const a = db.articles.find(x => x.id === id);
    if (!a) return;
    document.getElementById('dynamic-article-content').innerHTML = `
        <div class="flex justify-between items-center border-b border-themeBorder pb-6 mb-8"><span class="text-gold uppercase tracking-[0.2em] text-xs font-semibold bg-themeBg px-3 py-1 rounded">${a.category}</span><span class="text-themeMuted text-sm font-light">Reading Time: ${a.time}</span></div>
        <h1>${a.title}</h1><p class="text-lg font-medium text-themeText border-l-2 border-gold pl-4 mb-8">${a.brief}</p>${a.content}
        <div class="mt-16 bg-navy p-8 rounded border border-gold text-center"><h4 class="text-white font-serif text-2xl mb-4">Need personalized advice?</h4><button onclick="navigateTo('contact')" class="btn-solid-gold px-8 py-3 rounded text-xs uppercase tracking-widest font-semibold interactable">Consult Ugratara Experts</button></div>`;
}

function initTaxCalculator(root) {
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


// ==========================================
// AI HUB LOGIC (Chat & Checklist Generator)
// ==========================================

function initAIAssistant() {
    const chatBtn = document.getElementById('btn-send-chat');
    const chatInput = document.getElementById('ai-chat-input');
    const genBtn = document.getElementById('btn-generate-checklist');

    if (chatBtn) {
        const newChatBtn = chatBtn.cloneNode(true);
        chatBtn.parentNode.replaceChild(newChatBtn, chatBtn);
        newChatBtn.addEventListener('click', handleAIChat);
    }

    if (chatInput) {
        const newChatInput = chatInput.cloneNode(true);
        chatInput.parentNode.replaceChild(newChatInput, chatInput);
        newChatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault(); 
                handleAIChat();
            }
        });
    }

    if (genBtn) {
        const newGenBtn = genBtn.cloneNode(true);
        genBtn.parentNode.replaceChild(newGenBtn, genBtn);
        newGenBtn.addEventListener('click', handleChecklistGenerate);
    }
}

async function handleAIChat() {
    const inputField = document.getElementById('ai-chat-input');
    const chatBox = document.getElementById('ai-chat-box');

    if (!inputField || !chatBox || inputField.value.trim() === '') return;

    const userText = inputField.value.trim();
    inputField.value = '';

    chatBox.innerHTML += `<div class="chat-msg msg-user">${userText}</div>`;
    chatBox.scrollTop = chatBox.scrollHeight;

    const typingId = 'typing-' + Date.now();
    chatBox.innerHTML += `<div id="${typingId}" class="chat-msg msg-ai animate-pulse"><span class="text-gold">Ugratara AI is researching...</span></div>`;
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const response = await fetch('/api/gemini', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: userText })
        });

        const data = await response.json();
        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.remove();

        if (response.ok && data.success) {
            chatBox.innerHTML += `<div class="chat-msg msg-ai">${data.text}</div>`;
        } else {
            const errorMessage = data.error || 'Server error occurred.';
            chatBox.innerHTML += `<div class="chat-msg msg-ai text-red-400 border border-red-500/30 bg-red-500/10"><strong class="text-red-500">Notice:</strong> ${errorMessage}</div>`;
        }
    } catch (error) {
        const typingEl = document.getElementById(typingId);
        if (typingEl) typingEl.remove();
        chatBox.innerHTML += `<div class="chat-msg msg-ai text-red-400 border border-red-500/30 bg-red-500/10">Connection lost. Please check your internet or contact Ugratara.</div>`;
    }

    chatBox.scrollTop = chatBox.scrollHeight;
}

async function handleChecklistGenerate() {
    const type = document.getElementById('ai-check-type').value;
    const turnover = document.getElementById('ai-check-turnover').value;
    const fdi = document.getElementById('ai-check-fdi').value;
    const outputBox = document.getElementById('checklist-output');

    if (!type || !turnover) {
        outputBox.innerHTML = `<p class="text-red-500 text-center font-semibold mt-4">⚠️ Please select a Business Industry and Turnover bracket to generate the checklist.</p>`;
        return;
    }

    const systemPrompt = `Act as a senior Nepalese Corporate Lawyer. Generate a strict, step-by-step corporate, OCR, and tax compliance checklist for a newly registered "${type}" business in Nepal. 
    Expected annual turnover: "${turnover}". 
    FDI Status: "${fdi}". 
    Format the output beautifully in HTML using <h3>, <ul>, <li>, and <strong> tags. Make it look like a highly professional corporate document. Keep it under 350 words. Do not use markdown backticks like \`\`\`html.`;

    outputBox.innerHTML = `
        <div class="flex flex-col items-center justify-center h-full animate-pulse mt-10">
            <div class="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin mb-4"></div>
            <p class="text-center text-gold font-semibold tracking-widest uppercase text-xs">Analyzing Nepalese Law...</p>
        </div>
    `;

    try {
        const response = await fetch('/api/gemini', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: systemPrompt })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            outputBox.innerHTML = `<div class="animate-fadeIn">${data.text}</div>`;
        } else {
            const errorMessage = data.error || 'Failed to generate checklist.';
            outputBox.innerHTML = `<p class="text-red-500 text-center mt-4 p-4 border border-red-500/30 bg-red-500/10 rounded">⚠️ <strong>Notice:</strong> ${errorMessage}</p>`;
        }
    } catch (error) {
        outputBox.innerHTML = `<p class="text-red-500 text-center mt-4">⚠️ Connection lost. Please try again later.</p>`;
    }
}


function preparePageMotion(root) {
    root.querySelectorAll('section').forEach(section => section.classList.add('reveal'));

    const heading = root.querySelector('h1');
    const hero = heading && (heading.closest('section') || heading.parentElement);
    if (hero) hero.classList.add('page-hero', 'reveal');

    root.querySelectorAll('.grid').forEach(grid => {
        Array.from(grid.children).forEach((item, index) => {
            item.classList.add('motion-stagger');
            item.style.setProperty('--stagger-delay', `${Math.min(index, 6) * 70}ms`);
        });
    });

    root.querySelectorAll('.btn-solid-gold, .btn-gold-fill').forEach(button => button.classList.add('magnetic-button'));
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
    if (!steps.length || !controls.length) return;

    const setActiveStep = id => {
        controls.forEach(control => {
            const active = control.dataset.processTarget === id;
            control.classList.toggle('is-active', active);
            control.setAttribute('aria-pressed', String(active));
        });
        steps.forEach(step => step.classList.toggle('is-current', step.id === id));
    };

    controls.forEach(control => {
        control.addEventListener('click', () => {
            const step = document.getElementById(control.dataset.processTarget);
            if (!step) return;
            setActiveStep(step.id);
            step.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
        });
    });

    if (reducedMotion.matches || typeof IntersectionObserver === 'undefined') {
        setActiveStep(steps[0].id);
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

function initReveals() {
    if (observer) observer.disconnect();
    const reveals = document.querySelectorAll('.reveal');
    reveals.forEach(el => el.classList.remove('active'));

    if (reducedMotion.matches || typeof IntersectionObserver === 'undefined') {
        reveals.forEach(el => el.classList.add('active'));
        return;
    }

    observer = new IntersectionObserver((entries, activeObserver) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                activeObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    const activeObserver = observer;
    requestAnimationFrame(() => reveals.forEach(el => activeObserver.observe(el)));
}

function updateScrollMotion() {
    if (scrollMotionScheduled) return;
    scrollMotionScheduled = true;
    requestAnimationFrame(() => {
        const progress = document.getElementById('scroll-progress');
        const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (progress) progress.style.transform = `scaleX(${scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0})`;

        if (!reducedMotion.matches) {
            const hero = document.querySelector('.page-hero');
            if (hero) hero.style.setProperty('--hero-shift', `${Math.min(window.scrollY * 0.12, 56)}px`);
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

        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', toggleMobileMenu);

        window.addEventListener('scroll', () => {
            const navbar = document.getElementById('navbar');
            if (window.scrollY > 20) { navbar.classList.add('nav-scrolled', 'py-2'); navbar.classList.remove('py-4', 'md:py-6', 'border-transparent'); }
            else { navbar.classList.remove('nav-scrolled', 'py-2'); navbar.classList.add('py-4', 'md:py-6', 'border-transparent'); }
        }, { passive: true });

        window.addEventListener('scroll', updateScrollMotion, { passive: true });
        window.addEventListener('resize', updateScrollMotion);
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