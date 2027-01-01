// The web view, and the switch between it and the terminal view (tty.js)
// Author: Abe Hou (template) — adapted for William Yijiang Li

// Content Data Structure (loaded from JSON)
let content = {};

// View State
let currentView = 'plain'; // 'terminal' or 'plain'
let currentTheme = 'light'; // 'dark' or 'light'

// Initialize view based on device and localStorage
function initializeView() {
    // Load preferences from localStorage
    const savedView = localStorage.getItem('preferredView');
    const savedTheme = localStorage.getItem('preferredTheme');
    
    // Set theme - default is light
    if (savedTheme) {
        currentTheme = savedTheme;
    }
    document.body.classList.toggle('light-mode', currentTheme === 'light');
    updateThemeLabels();
    
    // Set view - default to plain (web) view unless user has saved preference for terminal
    if (savedView) {
        currentView = savedView;
    }
    
    // Apply view
    if (currentView === 'plain') {
        switchToPlainView();
    } else {
        switchToTerminalView();
    }
}

// Toggle theme
function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('light-mode');
    
    updateThemeLabels();
    
    localStorage.setItem('preferredTheme', currentTheme);
}

// Both theme buttons name the theme that a click switches to.
function updateThemeLabels() {
    const dark = currentTheme === 'dark';
    const button = document.getElementById('theme-toggle');
    button.querySelector('.icon').textContent = dark ? '☀️' : '🌙';
    button.querySelector('.label').textContent = dark ? 'Light' : 'Dark';
    document.getElementById('theme-toggle-terminal').textContent = dark ? 'light' : 'dark';
}

// Toggle view
function toggleView() {
    currentView = currentView === 'terminal' ? 'plain' : 'terminal';
    
    if (currentView === 'plain') {
        switchToPlainView();
    } else {
        switchToTerminalView();
    }
    
    localStorage.setItem('preferredView', currentView);
}

function switchToPlainView() {
    document.body.classList.add('pv-active');
    renderPlainView();
}

function switchToTerminalView() {
    document.body.classList.remove('pv-active');
    tty.focus();
}

// Load JSON data
async function loadData() {
    try {
        const dataFiles = ['me', 'publications', 'experiences', 'news', 'life', 'blog'];
        const promises = dataFiles.map(file => 
            fetch(`data/${file}.json`, { cache: 'no-cache' })
                .then(response => response.json())
                .then(data => ({ name: file, data }))
        );
        
        const results = await Promise.all(promises);
        results.forEach(({ name, data }) => {
            content[name] = data;
        });
        
        return true;
    } catch (error) {
        console.error('Error loading data:', error);
        return false;
    }
}

// --- Plain View Renderer ---

function pvEscape(s) {
    if (s == null) return '';
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function pvEscapeAttr(s) {
    return pvEscape(s).replace(/"/g, '&quot;');
}

function pvParseLinks(linksStr) {
    if (!linksStr) return '';
    return linksStr
        .split('|')
        .map(link => {
            const m = link.trim().match(/\[(.*?)\]\s*(.*)/);
            if (!m) return '';
            const [, label, url] = m;
            const trimmed = url.trim();
            if (!trimmed || trimmed === '#') return '';
            return `<a href="${pvEscapeAttr(trimmed)}" target="_blank">${pvEscape(label.toLowerCase())}</a>`;
        })
        .filter(Boolean)
        .join('');
}

function pvRenderInlineMarkdown(s) {
    return pvEscape(s)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

function pvExtractIntroParagraphs(raw) {
    if (!raw) return [];
    const beforeContact = raw.split('CONTACT & SOCIAL')[0] || raw;
    return beforeContact
        .split(/\n\s*\n/)
        .map(paragraph => paragraph.trim())
        .filter(paragraph => paragraph)
        .filter(paragraph => !/[═─]/.test(paragraph));
}

function pvRenderAboutBlock(block) {
    const lines = block
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean);
    const firstListIndex = lines.findIndex(line => /^\d+\.\s+/.test(line));

    if (firstListIndex === -1) {
        const paragraph = lines.join(' ');
        const className = paragraph.includes('**') ? ' class="pv-lede"' : '';
        return `<p${className}>${pvRenderInlineMarkdown(paragraph)}</p>`;
    }

    const beforeList = lines.slice(0, firstListIndex).join(' ');
    const items = lines
        .slice(firstListIndex)
        .map(line => line.match(/^\d+\.\s+(.+)$/))
        .filter(Boolean)
        .map(([, item]) => `<li>${pvRenderInlineMarkdown(item)}</li>`)
        .join('');

    const intro = beforeList
        ? `<p class="pv-lede">${pvRenderInlineMarkdown(beforeList)}</p>`
        : '';
    return `${intro}<ol class="pv-about-list">${items}</ol>`;
}

function renderPlainView() {
    renderPlainAbout();
    renderPlainNews();
    renderPlainPubs();
    renderPlainCV();
    renderPlainLife();
}

// A photo wall; clicking a photo opens it full size.
function renderPlainLife() {
    const host = document.getElementById('pv-life-body');
    const items = content.life && content.life.files;
    if (!host || !items) return;

    const photos = Object.values(items).flatMap(item => (item.images || []).map((src, i) =>
        ({ src, caption: (item.captions || [])[i] || item.title })));

    host.innerHTML = `<div class="pv-life-full" id="pv-life-full" hidden>`
        + photos.map(p => `<button type="button" class="pv-photo-tile">`
            + `<img src="${pvEscapeAttr(p.src)}" alt="" loading="lazy">`
            + `<span>${pvEscape(p.caption)}</span></button>`).join('')
        + `</div>`
        + `<dialog class="pv-lightbox" aria-label="Photo viewer"><img alt=""><p aria-live="polite"></p>`
        + `<button type="button" data-step="-1" aria-label="Previous photo">←</button>`
        + `<button type="button" data-step="1" aria-label="Next photo">→</button>`
        + `<button type="button" aria-label="Close">×</button></dialog>`;

    const box = host.querySelector('.pv-lightbox');
    let current = 0;
    const show = i => {
        current = (i + photos.length) % photos.length;
        const { src, caption } = photos[current];
        box.querySelector('img').src = src;
        box.querySelector('img').alt = caption;
        box.querySelector('p').textContent = caption;
    };

    host.querySelectorAll('.pv-photo-tile').forEach((tile, i) =>
        tile.addEventListener('click', () => { show(i); box.showModal(); }));
    // The arrows step through the photos; a click anywhere but the photo closes.
    box.addEventListener('click', e => {
        if (e.target.dataset.step) show(current + Number(e.target.dataset.step));
        else if (e.target.tagName !== 'IMG') box.close();
    });
    box.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') show(current - 1);
        if (e.key === 'ArrowRight') show(current + 1);
    });
}

// Show or hide the Beyond research photos. Returns the resulting state.
function togglePlainLife(force) {
    const btn = document.getElementById('pv-life-toggle');
    const full = document.getElementById('pv-life-full');
    if (!btn || !full) return false;

    const expanded = btn.getAttribute('aria-expanded') === 'true';
    const next = typeof force === 'boolean' ? force : !expanded;
    btn.setAttribute('aria-expanded', String(next));
    const caret = btn.querySelector('.pv-caret');
    if (caret) caret.textContent = next ? '↑' : '↓';
    full.hidden = !next;
    return next;
}

const PV_NEWS_VISIBLE = 6;

function pvLinkifyBare(s) {
    // turn bare URLs in plain text into links
    return pvEscape(s).replace(/(https?:\/\/[^\s)]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
}

function renderPlainNews() {
    const host = document.getElementById('pv-news-body');
    if (!host) return;
    const items = content.news && content.news.files;
    if (!items) return;

    const entries = Object.values(items);
    const row = (n, hidden) =>
        `<div class="pv-news-row"${hidden ? ' hidden data-extra' : ''}>`
        + `<div class="pv-when">${pvEscape(n.date)}</div>`
        + `<div class="pv-what">${pvRenderInlineMarkdown(n.title)}</div>`
        + `</div>`;

    let html = entries.map((n, i) => row(n, i >= PV_NEWS_VISIBLE)).join('');
    if (entries.length > PV_NEWS_VISIBLE) {
        html += `<button class="pv-cv-toggle" id="pv-news-toggle" aria-expanded="false">all news ↓</button>`;
    }
    host.innerHTML = html;

    const btn = document.getElementById('pv-news-toggle');
    if (btn) {
        btn.addEventListener('click', () => {
            const expanded = btn.getAttribute('aria-expanded') === 'true';
            btn.setAttribute('aria-expanded', String(!expanded));
            btn.textContent = expanded ? 'all news ↓' : 'fewer ↑';
            host.querySelectorAll('[data-extra]').forEach(el => { el.hidden = expanded; });
        });
    }
}

// The about text is split at these paragraph openings. Research interest and the
// extended bio are both collapsed by default.
const PV_RESEARCH_SPLIT = 'My research focuses on';
const PV_BIO_SPLIT = 'I earned my M.S.E.';

function pvAboutFold(id, label, blocks) {
    if (!blocks.length) return '';
    return `<div><button class="pv-cv-toggle" id="pv-${id}-toggle" data-label="${label}" aria-expanded="false" aria-controls="pv-${id}-full">${label} ↓</button></div>`
        + `<div class="pv-bio-full" id="pv-${id}-full" hidden>${blocks.map(pvRenderAboutBlock).join('')}</div>`;
}

function renderPlainAbout() {
    const host = document.getElementById('pv-about-body');
    if (!host || !content.me || !content.me.content) return;

    const paragraphs = pvExtractIntroParagraphs(content.me.content);
    const indexOf = (opening, fallback) => {
        const i = paragraphs.findIndex(p => p.trim().startsWith(opening));
        return i === -1 ? fallback : i;
    };
    const bioAt = indexOf(PV_BIO_SPLIT, paragraphs.length);
    const researchAt = Math.min(indexOf(PV_RESEARCH_SPLIT, bioAt), bioAt);

    host.innerHTML = paragraphs.slice(0, researchAt).map(pvRenderAboutBlock).join('')
        + pvAboutFold('research', 'research interest', paragraphs.slice(researchAt, bioAt))
        + pvAboutFold('bio', 'bio', paragraphs.slice(bioAt));

    ['research', 'bio'].forEach(id => {
        const btn = document.getElementById(`pv-${id}-toggle`);
        if (btn) btn.addEventListener('click', () => togglePlainFold(id));
    });
}

// Show or hide a collapsed part of the about text. Returns the resulting state.
function togglePlainFold(id, force) {
    const btn = document.getElementById(`pv-${id}-toggle`);
    const full = document.getElementById(`pv-${id}-full`);
    if (!btn || !full) return false;

    const expanded = btn.getAttribute('aria-expanded') === 'true';
    const next = typeof force === 'boolean' ? force : !expanded;
    btn.setAttribute('aria-expanded', String(next));
    btn.textContent = `${btn.dataset.label} ${next ? '↑' : '↓'}`;
    full.hidden = !next;

    const link = document.getElementById(`pv-${id}-link`);
    if (link) link.classList.toggle('open', next);
    return next;
}

// Highlight the sidebar nav entry whose section is currently in view.
function initScrollSpy() {
    const sections = Array.from(document.querySelectorAll('.pv-main section[id]'));
    if (sections.length === 0) return;

    const navById = {};
    document.querySelectorAll('.pv-nav').forEach(link => {
        const id = link.getAttribute('href') || '';
        if (id.startsWith('#')) navById[id.slice(1)] = link;
    });

    const setCurrent = id => {
        Object.entries(navById).forEach(([navId, link]) => {
            link.classList.toggle('current', navId === id);
        });
    };

    const visible = new Map();
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                visible.set(entry.target.id, entry.intersectionRatio);
            } else {
                visible.delete(entry.target.id);
            }
        });
        if (visible.size === 0) return;
        let bestId = null;
        let bestRatio = -1;
        visible.forEach((ratio, id) => {
            if (ratio > bestRatio) { bestRatio = ratio; bestId = id; }
        });
        if (bestId) setCurrent(bestId);
    }, {
        root: null,
        rootMargin: '-30% 0px -55% 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1]
    });

    sections.forEach(s => observer.observe(s));
}

// Underline my own name wherever it appears in an author list.
const PV_SELF = 'Yijiang Li';

// Bold an award note appended to a venue, e.g. "CVPR 2023, Highlight (top 2.5%)".
function pvHighlightAward(venue) {
    return pvEscape(venue).replace(
        /(Highlight|Oral|Spotlight|Best Paper[^,]*)([^,]*)$/,
        '<span class="pv-award">$1$2</span>'
    );
}

function pvHighlightSelf(authors) {
    return pvEscape(authors).split(PV_SELF).join(`<span class="pv-self">${PV_SELF}</span>`);
}

// Publications beyond this count sit behind a "more" toggle.
const PV_PUBS_VISIBLE = 5;

function renderPlainPubs() {
    const host = document.getElementById('pv-pubs-body');
    if (!host) return;
    const pubs = content.publications && content.publications.files;
    if (!pubs) return;

    const render = pub => {
        const links = pvParseLinks(pub.links);
        return `<div class="pv-pub">`
            + `<span class="pv-pub-title">${pvEscape(pub.title)}${/[?!.]$/.test(pub.title) ? "" : "."}</span> `
            + `<span class="pv-pub-authors">${pvHighlightSelf(pub.authors)}.</span> `
            + `<span class="pv-pub-venue">${pvHighlightAward(pub.venue)}.</span> `
            + `<span class="pv-pub-links">${links}</span>`
            + `</div>`;
    };

    const entries = Object.values(pubs);
    const head = entries.slice(0, PV_PUBS_VISIBLE);
    const rest = entries.slice(PV_PUBS_VISIBLE);

    let html = head.map(render).join('');
    if (rest.length) {
        html += `<div class="pv-pubs-rest" id="pv-pubs-rest" hidden>${rest.map(render).join('')}</div>`;
        html += `<button class="pv-cv-toggle" id="pv-pubs-toggle" aria-expanded="false" aria-controls="pv-pubs-rest">more ↓</button>`;
    }
    host.innerHTML = html;

    const btn = document.getElementById('pv-pubs-toggle');
    if (btn) {
        btn.addEventListener('click', () => {
            const full = document.getElementById('pv-pubs-rest');
            const expanded = btn.getAttribute('aria-expanded') === 'true';
            btn.setAttribute('aria-expanded', String(!expanded));
            btn.textContent = expanded ? 'more ↓' : 'fewer ↑';
            full.hidden = expanded;
        });
    }
}

function renderPlainCV() {
    const host = document.getElementById('pv-cv-body');
    if (!host) return;
    const exps = content.experiences && content.experiences.files;
    if (!exps) return;

    const entries = Object.entries(exps);
    const byPrefix = prefix => entries.filter(([key]) => key.startsWith(prefix));
    const education = byPrefix('education');

    const renderRow = ([, exp]) => {
        return `<div class="pv-exp-row">`
            + `<div class="pv-when">${pvEscape(exp.duration)}</div>`
            + `<div class="pv-what">`
            +   `<span class="pv-role">${pvEscape(exp.title)}</span><br>`
            +   (exp.department
                    ? (exp.department_link
                        ? `<a class="pv-role" href="${pvEscapeAttr(exp.department_link)}" target="_blank" rel="noopener">${pvEscape(exp.department)}</a><br>`
                        : `<span class="pv-role">${pvEscape(exp.department)}</span><br>`)
                    : '')
            +   (exp.link
                    ? `<a class="pv-org" href="${pvEscapeAttr(exp.link)}" target="_blank" rel="noopener">${pvEscape(exp.organization)}</a>`
                    : `<span class="pv-org">${pvEscape(exp.organization)}</span>`)
            +   (exp.location ? `<span class="pv-where"> · ${pvEscape(exp.location)}</span>` : '')
            +   (exp.note ? `<br><span class="pv-note">${pvRenderInlineMarkdown(exp.note)}</span>` : '')
            + `</div>`
            + `</div>`;
    };

    const group = (label, rows) => rows.length
        ? `<div class="pv-cv-group-label">${label}</div>` + rows.map(renderRow).join('')
        : '';

    let html = group('education', education);
    html += `<button class="pv-cv-toggle" id="pv-cv-toggle" aria-expanded="false">full ↓</button>`;
    html += `<div class="pv-cv-full" id="pv-cv-full" hidden>`
        + group('experience', byPrefix('position'))
        + group('teaching', byPrefix('teaching'))
        + group('service', byPrefix('service'))
        + group('community', byPrefix('activity'))
        + `</div>`;

    host.innerHTML = html;

    document.getElementById('pv-cv-toggle').addEventListener('click', () => {
        const btn = document.getElementById('pv-cv-toggle');
        const full = document.getElementById('pv-cv-full');
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        btn.textContent = expanded ? 'full ↓' : 'hide ↑';
        full.hidden = expanded;
    });
}

async function init() {
    // Load data first
    const loaded = await loadData();
    
    if (!loaded) {
        document.getElementById('pv-load-error').hidden = false;
        tty.fail('The content could not be loaded. Please refresh the page.');
        return;
    }
    
    tty.start();
    
    // Initialize view (must be after data is loaded)
    initializeView();
    document.body.classList.remove('loading');
    // The sections have just been filled in, which moves them, so go to the linked one again.
    if (location.hash.startsWith('#pv-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    
    // Event listeners for toggles (both terminal and plain view buttons)
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    document.getElementById('view-toggle').addEventListener('click', toggleView);
    document.getElementById('theme-toggle-terminal').addEventListener('click', toggleTheme);
    document.getElementById('view-toggle-terminal').addEventListener('click', toggleView);
    document.getElementById('pv-terminal-link').addEventListener('click', event => {
        event.preventDefault();
        toggleView();
    });
    
    // Plain view sidebar nav — update current highlight on click
    // (anchor href handles the actual scroll to section)
    document.querySelectorAll('.pv-nav').forEach(link => {
        link.addEventListener('click', () => {
            document.querySelectorAll('.pv-nav').forEach(l => l.classList.remove('current'));
            link.classList.add('current');
        });
    });

    initScrollSpy();

    // The "Chat?" heading expands and collapses its section.
    const chatToggle = document.getElementById('pv-chat-toggle');
    const chatFull = document.getElementById('pv-chat-full');
    if (chatToggle && chatFull) {
        const setChat = next => {
            chatToggle.setAttribute('aria-expanded', String(next));
            const caret = chatToggle.querySelector('.pv-caret');
            if (caret) caret.textContent = next ? '↑' : '↓';
            chatFull.hidden = !next;
        };
        chatToggle.addEventListener('click', () => {
            setChat(chatToggle.getAttribute('aria-expanded') !== 'true');
        });
        const chatLink = document.querySelector('.pv-nav[href="#pv-chat"]');
        if (chatLink) chatLink.addEventListener('click', () => setChat(true));
    }

    // The "Beyond research" heading itself expands and collapses the section.
    const lifeToggle = document.getElementById('pv-life-toggle');
    if (lifeToggle) lifeToggle.addEventListener('click', () => togglePlainLife());

    // The sidebar "life" entry opens the section on the way there.
    const lifeLink = document.querySelector('.pv-nav[href="#pv-life"]');
    if (lifeLink) lifeLink.addEventListener('click', () => togglePlainLife(true));

    // Sidebar "research" and "bio" entries open and close their text.
    ['research', 'bio'].forEach(id => {
        const link = document.getElementById(`pv-${id}-link`);
        if (!link) return;
        link.addEventListener('click', event => {
            event.preventDefault();
            if (!togglePlainFold(id)) return;
            // Center the text, or start from its toggle when it is taller than the window.
            const full = document.getElementById(`pv-${id}-full`);
            const tall = full.offsetHeight > window.innerHeight;
            const target = tall ? document.getElementById(`pv-${id}-toggle`) : full;
            target.scrollIntoView({ behavior: 'smooth', block: tall ? 'start' : 'center' });
        });
    });
}

document.addEventListener('DOMContentLoaded', init);
