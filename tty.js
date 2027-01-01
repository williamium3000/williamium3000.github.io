// The terminal view: a small shell over a read-only file system made from data/*.json.
// terminal.js loads the data, switches views and themes, and lends its text helpers.
const tty = (() => {
const $ = id => document.getElementById(id);
const screen_ = $('tty-screen'), out = $('tty-out'), input = $('tty-input'), ghost = $('tty-ghost');
const touch = matchMedia('(pointer: coarse)');
let root, cwd, past = [], at = 0;

/* --- text --- */
const esc = pvEscapeAttr, md = pvRenderInlineMarkdown;
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
const plain = s => String(s ?? '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
const tap = (cmd, html) => `<button type="button" data-run="${esc(cmd)}">${html}</button>`;

/* --- the file system: the web view's sections, in the same order --- */
const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 6).join('-').replace(/(-(in|of|to|and|the|any|via))+$/, '');
const dir = (name, about, kids) => ({ name, about, kids });

function build() {
    const contact = content.me.content.split('CONTACT & SOCIAL')[1];
    const url = Object.fromEntries([...contact.matchAll(/^([A-Z][\w ]+): (https?:\S+)/gm)].map(([, k, v]) => [k, v]));
    const paras = pvExtractIntroParagraphs(content.me.content);
    const research = paras.findIndex(p => p.startsWith(PV_RESEARCH_SPLIT)), more = paras.findIndex(p => p.startsWith(PV_BIO_SPLIT));
    const prose = (name, text) => ({ name, lines: text.map(plain), show: () => `<div class="tty-prose">${text.map(p => `<p>${md(p)}</p>`).join('')}</div>` });
    const about = (name, from, to) => prose(name, paras.slice(from, to).join('\n').split('\n'));
    const files = (section, name, keep = '') => Object.entries(content[section].files).filter(([k]) => k.startsWith(keep)).map(([k, f]) => item(name(f, k), k, f));
    const place = f => slug(f.organization), course = f => slug(f.department?.match(/\((.+)\)$|^[A-Z]+ \w+/)?.slice().reverse().find(Boolean) || f.organization);

    root = dir('~', '', [
        dir('about', 'who I am', [about('intro', 0, research), { ...about('research', research, more), more: true }, { ...about('bio', more), more: true }]),
        dir('news', 'papers, talks and travel', files('news', (f, k) => k.replace(/\.\w+$/, ''))),
        dir('publications', 'selected publications', files('publications', f => {
            const short = f.title.split(':')[0];
            return slug(short.split(' ').length < 5 ? short : f.title);
        })),
        dir('cv', 'education, experience, teaching, service', [
            dir('education', '', files('experiences', place, 'education')),
            dir('experience', '', files('experiences', place, 'position')),
            dir('teaching', '', files('experiences', course, 'teaching')),
            dir('service', '', files('experiences', f => slug(`${f.title} ${f.duration}`), 'service')),
            dir('community', '', files('experiences', course, 'activity')),
            { name: 'resume.pdf', url: url.CV, lines: [], show: () => link(url.CV, url.CV) }
        ]),
        dir('life', 'beyond research', Object.values(content.life.files).flatMap(f => f.images.map((src, i) => ({
            name: src.split('/').pop(), url: src, lines: [f.captions[i]],
            show: () => `<figure><img src="${esc(src)}" alt=""><figcaption>${esc(f.captions[i])}</figcaption></figure>`
        })))),
        { ...dir('chat', 'book a time with me', [prose('book', [`I am happy to discuss collaborations and chat about research. [Book a time](${url.Chat}) on Google Calendar, or just email me: yijiangli [at] ucsd [dot] edu.`])]), url: url.Chat },
        dir('blog', 'things I made, learned and wondered about', files('blog', (f, k) => k)),
        dir('elsewhere', 'scholar, github, twitter, linkedin', [['scholar', 'Google Scholar'], ['github', 'GitHub'], ['twitter', 'Twitter'], ['linkedin', 'LinkedIn']]
            .map(([name, k]) => ({ name, url: url[k], lines: [url[k]], show: () => `<div>${link(url[k], url[k])}</div>` })))
    ]);
    (function adopt(node) {
        const seen = {};
        for (const kid of node.kids) {
            kid.parent = node;
            // Two jobs at one place: the second file gets a number.
            const n = seen[kid.name] = (seen[kid.name] || 0) + 1;
            if (n > 1) kid.name = kid.name.replace(/(\.\w+)?$/, `-${n}$1`);
            if (kid.kids) adopt(kid);
        }
    })(root);
    cwd = root;
}

// One entry of a JSON file as a file. Alone it prints in full, in a list it prints without the abstract.
function item(name, key, f) {
    const tag = f.venue ? key.match(/^\((.*?)[,)]/)[1] : (f.duration || f.date || '');
    const award = /Highlight|Oral|Spotlight|Best/.test(f.venue), body = f.abstract || f.description || '';
    const links = [...(f.links || '').matchAll(/\[(.*?)\]\s*([^\s|]+)/g)].filter(([, , url]) => url !== '#').map(([, label, url]) => [label.toLowerCase(), url]);
    const line = (html, cls = '') => html ? `<div class="${cls}">${html}</div>` : '';
    return {
        name, tag, tone: award ? 'gold' : /^\(Preprint/.test(key) ? 'dim' : '',
        url: (links.find(([label]) => label === 'paper') || links[0])?.[1] || f.department_link || f.link,
        lines: [f.title, f.authors, f.venue, f.department, f.organization, f.location, f.note, body].filter(Boolean).map(plain),
        show(alone) {
            const full = alone || key in content.blog.files;
            return `<div class="tty-entry${f.duration ? ' wide' : ''}"><span class="tty-tag ${this.tone}">${esc(tag)}</span><div>`
                + line(full || !body ? md(f.title) : tap(`cat ${pathOf(this)}`, esc(plain(f.title))), f.authors || f.organization || body ? 'tty-title' : '')
                + line(esc(f.authors).replaceAll(PV_SELF, `<b>${PV_SELF}</b>`), 'tty-dim')
                + line(award && esc(f.venue), 'tty-gold')
                + line(esc([f.department, f.organization, f.location].filter(Boolean).join(', ')), 'tty-dim')
                + line(f.note && md(f.note), 'tty-dim')
                + line(full && md(body))
                + line(links.map(([label, url]) => link(url, label)).join(''), 'tty-links') + '</div></div>';
        }
    };
}

/* --- paths --- */
const pathOf = node => node === root ? '~' : `${pathOf(node.parent)}/${node.name}`;
const from = node => { const p = pathOf(node), here = pathOf(cwd) + '/'; return p.startsWith(here) ? p.slice(here.length) : p; };
const shown = node => node.name + (node.kids ? '/' : '');
const leaves = node => node.kids ? node.kids.flatMap(leaves) : [node];

// Every node a path names. "*" works, and an extension may be left out.
function find(path) {
    let nodes = [/^[~/]/.test(path) ? root : cwd];
    for (const part of path.replace(/^~/, '').split('/').filter(p => p && p !== '.')) {
        const match = new RegExp(`^${part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}(\\.\\w+)?$`, 'i');
        nodes = part === '..' ? nodes.map(n => n.parent || root) : nodes.flatMap(n => (n.kids || []).filter(k => match.test(k.name)));
    }
    return nodes;
}

/* --- commands --- */
const print = (html, cls = '') => out.insertAdjacentHTML('beforeend', `<div class="tty-block ${cls}">${html}</div>`);
const fail = text => { print(esc(text), 'tty-error'); return false; };
const missing = (cmd, path) => fail(`${cmd}: ${path}: No such file or directory`);
const table = rows => `<div class="tty-table">${rows.map(([a, b]) => `${a}<span>${b}</span>`).join('')}</div>`;
const name = node => tap(node.kids ? `cd ${pathOf(node)} && ls` : `cat ${pathOf(node)}`, node.kids ? `<b>${esc(node.name)}</b>/` : esc(node.name));
const splitFlags = args => [args.filter(a => /^-./.test(a)), args.filter(a => !/^-./.test(a))];

const HELP = [
    ['ls', '[path]', 'show what is here, ls -l lists only the names'], ['cd', '<dir>', 'change directory, cd .. goes back'], ['cat', '<path>', 'print one item in full'],
    ['head', '[-n] <path>', 'print only the first few'], ['grep', '<word> [path]', 'search'], ['open', '<path>', 'open its link in a new tab'],
    ['tree', '', 'show all directories'], ['clear', '', 'clear the screen'], ['theme', '', 'switch light and dark'], ['exit', '', 'go to the web view']
];

function slice(cmd, args, cut) {
    const [flags, [path = '.']] = splitFlags(args.join(' ').replace(/-n (\d+)/, '-$1').split(' ').filter(Boolean)), nodes = find(path);
    if (!nodes.length) return missing(cmd, path);
    print(cut(nodes.flatMap(leaves), Number(flags[0]?.slice(1)) || 10).map(f => f.show()).join(''), 'tty-cat');
}

const commands = {
    help: () => print(`<h3>commands</h3>${table(HELP.map(([c, args, what]) => [`<span><b>${c}</b> <i>${esc(args)}</i></span>`, what]))}`
        + `<h3>files</h3>${table(root.kids.map(n => [name(n), n.about]))}`
        + `<h3>try</h3>${table([['cd ~/publications && ls', 'go to a section and look'], ['ls -l ~/publications', 'only the names'], ['cat ~/publications/egoprivacy', 'one paper with its abstract'], ['head -5 ~/news', 'the latest news'], ['grep 3D ~', 'search everything']].map(([c, what]) => [tap(c, c), what]))}`
        + `<p class="tty-dim">Tab completes a path, ↑ repeats a command.</p>`, 'tty-help'),
    // A place that holds other places lists their names. Any other place shows its content,
    // with the names of the files marked "more" below it.
    ls(args) {
        const [flags, [path = '.']] = splitFlags(args), nodes = find(path);
        if (!nodes.length) return missing('ls', path);
        const kids = nodes.length === 1 && nodes[0].kids || nodes;
        if (/l/.test(flags.join(''))) return print(`<div class="tty-long">${kids.map(n =>
            `<span class="tty-dim">${n.kids ? 'drwxr-xr-x' : '-rw-r--r--'} william</span><span class="tty-tag ${n.tone || ''}">${n.kids ? `${leaves(n).length} item${leaves(n).length > 1 ? 's' : ''}` : esc(n.tag)}</span>${name(n)}`).join('')}</div>`);
        const open = kids.some(n => n.kids) ? [] : kids.filter(n => !n.more), names = kids.filter(n => !open.includes(n));
        if (open.length) print(open.map(f => f.show(open.length === 1)).join(''), 'tty-cat');
        if (names.length) print(`<div class="tty-names" style="--w:${Math.max(...names.map(n => shown(n).length)) + 2}ch">${names.map(name).join('')}</div>`);
    },
    cd([path = '~']) {
        const [node] = find(path);
        if (!node) return missing('cd', path);
        if (!node.kids) return fail(`cd: ${path}: Not a directory`);
        cwd = node;
    },
    cat(args) {
        if (!args.length) return fail('usage: cat <path>');
        for (const path of args) {
            const nodes = find(path);
            if (!nodes.length) { missing('cat', path); continue; }
            const list = nodes.flatMap(n => n.kids || n), dirs = list.filter(n => n.kids);
            const files = list.filter(n => !n.kids);
            for (const d of dirs) print(`<h3>==> ${esc(from(d))} <==</h3>${leaves(d).map(f => f.show()).join('')}`, 'tty-cat');
            if (files.length) print(files.map(f => f.show(files.length === 1)).join(''), 'tty-cat');
        }
    },
    head: args => slice('head', args, (files, n) => files.slice(0, n)),
    tail: args => slice('tail', args, (files, n) => files.slice(-n)),
    grep(args) {
        const [, [word, path = '.']] = splitFlags(args);
        if (!word) return fail('usage: grep <word> [path]');
        const nodes = find(path), w = word.toLowerCase();
        if (!nodes.length) return missing('grep', path);
        const hits = nodes.flatMap(leaves).flatMap(f => f.lines.filter(l => l.toLowerCase().includes(w)).map(l => {
            const i = l.toLowerCase().indexOf(w), a = Math.max(0, i - 60), b = i + w.length + 60;
            return tap(`cat ${pathOf(f)}`, `<span class="tty-path">${esc(from(f))}</span>:${a ? '…' : ''}${esc(l.slice(a, i))}<mark>${esc(l.slice(i, i + w.length))}</mark>${esc(l.slice(i + w.length, b))}${b < l.length ? '…' : ''}`);
        }));
        if (hits.length) print(hits.join(''), 'tty-hits');
    },
    open([path]) {
        if (!path) return fail('usage: open <path>');
        const [node] = find(path);
        if (!node) return missing('open', path);
        if (!node.url) return fail(`open: ${path}: has no link`);
        print(link(node.url, node.url));
        out.lastElementChild.firstChild.click();
    },
    tree() {
        const rows = (node, pad) => node.kids.filter(n => n.kids || node === root).map((n, i, all) => {
            const end = i === all.length - 1;
            return `<div>${pad}${end ? '└── ' : '├── '}${name(n)}${n.kids ? ` <i>${leaves(n).length}</i>` : ''}</div>` + (n.kids ? rows(n, pad + (end ? '    ' : '│   ')) : '');
        }).join('');
        print(`<b>${pathOf(cwd)}</b>${rows(cwd, '')}`, 'tty-tree');
    },
    pwd: () => print(pathOf(cwd).replace('~', '/home/william')),
    whoami: () => print('william'),
    date: () => print(esc(new Date())),
    echo: args => print(esc(args.join(' '))),
    history: () => print(past.map((l, i) => `<div>${String(i + 1).padStart(4)}  ${esc(l)}</div>`).join(''), 'tty-tree'),
    clear: () => { out.innerHTML = ''; },
    neofetch: () => welcome(),
    theme: () => toggleTheme(),
    exit: () => toggleView(),
    sudo: () => print('visitor is not in the sudoers file. This incident will be reported to my advisor.')
};
const ALIAS = { ll: 'ls -l', view: 'cat', less: 'cat', more: 'cat', man: 'help' };

/* --- the prompt --- */
const ps1 = () => `<span class="tty-host">william@ucsd</span>:<span class="tty-path">${esc(pathOf(cwd))}</span>$`;

// Run one command. Returns false when there is no such command, which stops a "&&" chain.
function exec(line) {
    // "cat x | grep y" is "grep y x".
    const flat = line.trim().replace(/^(?:cat|ls)(?:\s+([^|]+?))?\s*\|\s*(grep|head|tail)\b([^|]*)$/, '$2$3 $1').replace(/^\S+/, w => Object.hasOwn(ALIAS, w) ? ALIAS[w] : w);
    const [word, ...args] = (flat.match(/"[^"]*"|'[^']*'|\S+/g) || ['']).map(t => t.replace(/^(["'])(.*)\1$/, '$2'));
    if (Object.hasOwn(commands, word)) return commands[word](args) !== false;
    fail(`${word}: command not found`);
    const [node] = word ? find(word) : [];
    if (node) print(`${esc(shown(node))} is a ${node.kids ? 'directory' : 'file'}. Try ${tap(node.kids ? `cd ${from(node)}` : `cat ${from(node)}`, `<b>${node.kids ? 'cd' : 'cat'} ${esc(from(node))}</b>`)}`, 'tty-dim');
    return false;
}

function run(line) {
    print(`${ps1()} ${esc(line)}`, 'tty-echo');
    const echo = out.lastElementChild;
    if (line.trim()) {
        past.push(line); at = past.length;
        line.split('&&').every(exec);
    }
    $('tty-prompt').innerHTML = ps1();
    // Long output starts at its own command, short output sits above the prompt.
    screen_.scrollTop = screen_.scrollHeight;
    if (echo.isConnected && echo.offsetTop < screen_.scrollTop) screen_.scrollTop = echo.offsetTop - 12;
}

function welcome() {
    const edu = content.experiences.files['education1.txt'];
    // The web view's own sentence, without the citations in parentheses.
    const research = pvExtractIntroParagraphs(content.me.content).find(p => p.startsWith(PV_RESEARCH_SPLIT))
        .replace(/ \((?:[^()]|\([^()]*\))*\)/g, '').match(/^.*?\.(?= |$)/m)[0];
    const facts = [
        ['affiliation', `${esc(edu.title)}<br>${esc(edu.organization)}`],
        ['research', md(research)],
        ['find me', `<span class="tty-links">${[...find('~/elsewhere/*'), ...find('~/cv/resume.pdf')].map(n => link(n.url, n.name)).join('')}</span>`]
    ];
    print(`<div class="tty-hero"><div class="geisel" role="img" aria-label="A rotating ASCII model of Geisel Library at UC San Diego" title="Geisel Library. Drag to turn."></div>`
        + `<div><h1>William Yijiang Li</h1><div class="tty-dim">------------------</div><dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div></div>`
        + `<p class="tty-dim">Type ${tap('help', '<b>help</b>')} to see the commands, or ${tap('ls', '<b>ls</b>')} to look around.</p>`);
    mountGeisel(out.lastElementChild.querySelector('.geisel'));
}

// What the last word could become: a command, or a path.
function complete(line) {
    const word = line.match(/\S*$/)[0], head = line.slice(0, line.length - word.length);
    if (!head.trim()) return Object.keys(commands).filter(c => c.startsWith(word)).map(c => [c + ' ', c]);
    const slash = word.lastIndexOf('/') + 1, start = word.slice(slash).toLowerCase();
    const [node] = find(word.slice(0, slash) || '.');
    return (node?.kids || []).filter(k => k.name.toLowerCase().startsWith(start)).map(k => [head + word.slice(0, slash) + k.name + (k.kids ? '/' : ''), shown(k)]);
}
function suggest() {
    const v = input.value;
    if (!v.trim()) return '';
    return past.findLast(l => l.length > v.length && l.startsWith(v)) || complete(v).map(([line]) => line).find(l => l.trim().length > v.length && l.startsWith(v)) || '';
}
function tab() {
    const all = complete(input.value);
    if (!all.length) return;
    let same = all[0][0];
    for (const [line] of all) while (!line.startsWith(same)) same = same.slice(0, -1);
    if (all.length === 1 || same.length > input.value.length) input.value = same;
    else {
        print(`${ps1()} ${esc(input.value)}`, 'tty-echo');
        print(`<div class="tty-names" style="--w:${Math.max(...all.map(([, n]) => n.length)) + 2}ch">${all.map(([, n]) => `<span>${esc(n)}</span>`).join('')}</div>`);
        screen_.scrollTop = screen_.scrollHeight;
    }
}

// The layer under the input draws the block cursor and the suggestion.
function paint() {
    const v = input.value, i = input.selectionStart, hide = t => `<span class="tty-hide">${esc(t)}</span>`, word = v.trim().split(/\s+/)[0];
    input.classList.toggle('ok', Object.hasOwn(commands, word) || Object.hasOwn(ALIAS, word));
    ghost.innerHTML = `${hide(v.slice(0, i))}<u></u>${hide(v.slice(i))}${esc(suggest().slice(v.length))}`;
    ghost.style.transform = `translateX(${-input.scrollLeft}px)`;
}

input.addEventListener('input', paint);
document.addEventListener('selectionchange', () => { if (document.activeElement === input) paint(); });
input.addEventListener('keydown', e => {
    const end = input.selectionStart === input.value.length;
    if (e.key === 'Enter') { const v = input.value; input.value = ''; run(v); }
    else if (e.key === 'Tab' && input.value && !e.shiftKey) tab();
    else if (e.key === 'ArrowRight' && end && suggest()) input.value = suggest();
    else if (e.key === 'ArrowUp') { if (at > 0) input.value = past[--at]; }
    else if (e.key === 'ArrowDown') { at = Math.min(at + 1, past.length); input.value = past[at] ?? ''; }
    else if (e.key === 'l' && e.ctrlKey) commands.clear();
    else if (e.key === 'c' && e.ctrlKey && input.selectionStart === input.selectionEnd) { print(`${ps1()} ${esc(input.value)}^C`, 'tty-echo'); input.value = ''; }
    else return;
    e.preventDefault(); e.stopPropagation();
    paint();
});

// A name in the output can be clicked: its command is typed, with the path as seen from here, then run.
let typing = 0;
$('terminal-view').addEventListener('click', e => {
    const cmd = e.target.closest('[data-run]')?.dataset.run.replace(/~\/\S+/, p => find(p)[0] ? from(find(p)[0]) : p);
    if (cmd) {
        clearInterval(typing);
        let n = 0;
        typing = setInterval(() => {
            input.value = cmd.slice(0, ++n); paint();
            if (n >= cmd.length) { clearInterval(typing); input.value = ''; run(cmd); paint(); }
        }, 14);
    }
    if (!String(getSelection()) && !e.target.closest('a')) focus();
});

/* --- start --- */
const focus = () => { if (!touch.matches) input.focus(); };
function start() {
    build();
    $('tty-prompt').innerHTML = ps1();
    welcome();
    paint();
}
return { start, focus, fail };
})();
