const markdownScripts = [
    ['https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js', 'marked'],
    ['https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.min.js', 'DOMPurify']
];

let markdownLibraryPromise;

function loadMarkdownLibraries() {
    if (!markdownLibraryPromise) {
        markdownLibraryPromise = Promise.all(markdownScripts.map(([src, globalName]) => {
            if (window[globalName]) return Promise.resolve();

            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = src;
                script.async = true;
                script.crossOrigin = 'anonymous';
                script.onload = () => window[globalName]
                    ? resolve()
                    : reject(new Error(`${globalName} did not initialize.`));
                script.onerror = () => reject(new Error(`Unable to load ${globalName}.`));
                document.head.append(script);
            });
        })).then(() => true).catch(() => false);
    }
    return markdownLibraryPromise;
}

function scrollToLatest(container) {
    container.scrollTo({
        top: container.scrollHeight,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
}

function createPendingMessage() {
    const pending = document.createElement('div');
    pending.className = 'chat-msg msg-ai ai-pending';
    pending.setAttribute('role', 'status');
    pending.textContent = 'Ugratara AI is reviewing your question…';
    return pending;
}

async function addMarkdownAnswer(container, text, { copyTextToClipboard, showSiteToast }) {
    const article = document.createElement('article');
    article.className = 'chat-msg msg-ai ai-answer';
    article.dataset.aiAnswer = '';

    const content = document.createElement('div');
    content.className = 'ai-markdown-content';
    const markdownAvailable = await loadMarkdownLibraries();
    if (markdownAvailable) {
        const parsed = window.marked.parse(String(text), { gfm: true, breaks: true });
        const safeHtml = window.DOMPurify.sanitize(parsed, {
            FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'img'],
            FORBID_ATTR: ['style']
        });
        content.innerHTML = safeHtml;
        content.querySelectorAll('table').forEach(table => {
            const wrapper = document.createElement('div');
            wrapper.className = 'ai-table-scroll';
            table.classList.add('ai-response-table');
            table.parentNode.insertBefore(wrapper, table);
            wrapper.append(table);
        });
    } else {
        const plainText = document.createElement('pre');
        plainText.className = 'ai-plain-fallback';
        plainText.textContent = String(text);
        content.append(plainText);
        const note = document.createElement('p');
        note.className = 'ai-format-note';
        note.textContent = 'Rich text formatting could not load; this response is shown as plain text.';
        content.append(note);
    }

    const actions = document.createElement('div');
    actions.className = 'ai-answer-actions';
    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'ai-copy-response interactable';
    copyButton.textContent = 'Copy response';
    copyButton.setAttribute('aria-label', 'Copy this AI response');
    actions.append(copyButton);

    article.append(content, actions);
    container.append(article);
    scrollToLatest(container);

    copyButton.addEventListener('click', async () => {
        try {
            await copyTextToClipboard(content.innerText);
            showSiteToast('Response copied.');
        } catch {
            showSiteToast('Could not copy the response. Select and copy the text instead.');
        }
    });
}

async function requestAIResponse(prompt) {
    const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
    });
    const data = await response.json();
    if (!response.ok || !data.success || typeof data.text !== 'string') {
        throw new Error('The assistant could not complete this request.');
    }
    return data.text;
}

function addPlainMessage(container, text, className = 'chat-msg msg-user') {
    const message = document.createElement('div');
    message.className = className;
    message.textContent = text;
    container.append(message);
    scrollToLatest(container);
    return message;
}

export function setupAIFeatures(root, { copyTextToClipboard, showSiteToast }) {
    const chatForm = root.querySelector('#ai-chat-form');
    const chatInput = root.querySelector('#ai-chat-input');
    const chatBox = root.querySelector('#ai-chat-box');
    const chatStatus = root.querySelector('#ai-assistant-status');
    const checklistButton = root.querySelector('#btn-generate-checklist');
    const checklistOutput = root.querySelector('#checklist-output');
    if (!chatForm || !chatInput || !chatBox || !chatStatus || !checklistButton || !checklistOutput) return;

    loadMarkdownLibraries().then(ready => {
        chatStatus.textContent = ready
            ? 'Ready to help with Nepal tax and compliance questions.'
            : 'Rich text tools are unavailable; AI responses will remain readable as plain text.';
    });

    chatInput.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
        event.preventDefault();
        chatForm.requestSubmit();
    });

    chatForm.addEventListener('submit', async event => {
        event.preventDefault();
        const prompt = chatInput.value.trim();
        const submitButton = chatForm.querySelector('button[type="submit"]');
        if (!prompt || !submitButton || submitButton.disabled) return;

        chatInput.value = '';
        chatInput.blur();
        addPlainMessage(chatBox, prompt);
        const pending = createPendingMessage();
        chatBox.append(pending);
        scrollToLatest(chatBox);
        chatBox.setAttribute('aria-busy', 'true');
        chatStatus.textContent = 'Thinking through your question…';
        submitButton.disabled = true;
        submitButton.textContent = 'Thinking…';

        try {
            const answer = await requestAIResponse(prompt);
            pending.remove();
            await addMarkdownAnswer(chatBox, answer, { copyTextToClipboard, showSiteToast });
            chatStatus.textContent = 'Response ready. Verify statutory details with IRD before filing.';
        } catch {
            pending.remove();
            addPlainMessage(chatBox, 'The assistant could not connect right now. Please try again or contact Ugratara Advisors.', 'chat-msg msg-ai ai-error');
            chatStatus.textContent = 'The request could not be completed. Please try again.';
        } finally {
            chatBox.setAttribute('aria-busy', 'false');
            submitButton.disabled = false;
            submitButton.textContent = 'Ask';
        }
    });

    root.querySelectorAll('[data-ai-prompt]').forEach(chip => {
        chip.addEventListener('click', () => {
            chatInput.value = chip.dataset.aiPrompt;
            chatInput.focus();
        });
    });

    checklistButton.addEventListener('click', async () => {
        const industry = root.querySelector('#ai-check-type').value;
        const turnover = root.querySelector('#ai-check-turnover').value;
        const investment = root.querySelector('#ai-check-fdi').value;
        if (!industry || !turnover) {
            checklistOutput.textContent = 'Choose a business industry and expected turnover to generate a checklist.';
            root.querySelector('#ai-check-type').focus();
            return;
        }

        const prompt = `Create a concise, step-by-step Nepal corporate compliance checklist in Markdown for a ${industry} business with expected annual turnover of ${turnover} and ${investment}. Cover registrations, tax/VAT obligations, annual audit, and record keeping. Flag items whose deadlines or eligibility must be verified with IRD or OCR.`;
        checklistButton.disabled = true;
        checklistButton.textContent = 'Generating…';
        checklistOutput.setAttribute('aria-busy', 'true');
        checklistOutput.textContent = 'Compiling a checklist…';
        try {
            const answer = await requestAIResponse(prompt);
            checklistOutput.replaceChildren();
            await addMarkdownAnswer(checklistOutput, answer, { copyTextToClipboard, showSiteToast });
        } catch {
            checklistOutput.textContent = 'The checklist could not be generated right now. Please try again.';
        } finally {
            checklistOutput.setAttribute('aria-busy', 'false');
            checklistButton.disabled = false;
            checklistButton.textContent = 'Generate custom checklist';
        }
    });
}
