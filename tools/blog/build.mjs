// posts/*.md -> blog/<slug>/index.html and blog/index.html.
//   node build.mjs             published posts only
//   node build.mjs --drafts    also posts marked "draft: true"
//   node build.mjs --preview D one self-contained page with every post, in folder D
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it'; import km from '@vscode/markdown-it-katex';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const args = process.argv.slice(2), pi = args.indexOf('--preview'), preview = pi >= 0 ? path.resolve(args[pi + 1]) : null;
const drafts = preview || args.includes('--drafts');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slugify = s => s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const pair = s => { const [a, b] = s.split('|').map(x => x.trim()); return { label: a, url: b }; };
const katex = b => `<link rel="stylesheet" href="${b}assets/katex/katex.min.css">`;

function parse(file) {
  const m = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no front matter`);
  const meta = Object.fromEntries(m[1].split('\n').filter(Boolean).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  for (const k of ['title', 'date', 'summary']) if (!meta[k]) throw new Error(`${file}: missing ${k}`);
  return { slug: path.basename(file, '.md'), body: m[2], ...meta };
}
function render(post, base) {
  const toc = [], md = new MarkdownIt({ html: true, linkify: true, typographer: true }).use(km.default || km);
  let lang = '';
  md.core.ruler.push('ids', st => st.tokens.forEach((t, i) => {
    if (t.type !== 'heading_open' || t.tag !== 'h2') return;
    const text = st.tokens[i + 1].content, id = [post.slug, lang, slugify(text)].filter(Boolean).join('-');
    t.attrSet('id', id); toc.push({ id, text, lang });
  }));
  // "English || 中文" in a caption gives both languages.
  const cap = b => { const [en, zh] = b.trim().split('||').map(x => md.renderInline(x.trim())); return zh ? `<span class="lang" lang="en">${en}</span><span class="lang" lang="zh">${zh}</span>` : en; };
  const parts = post.body.split(/^::: *(\w+)(?: +([\w-]+))? *\n([\s\S]*?)^:::[ ]*$/m);
  let html = '', langs = false;
  for (let i = 0; i < parts.length; i += 4) {
    lang = ''; html += md.render(parts[i]);
    const [kind, name, body] = parts.slice(i + 1, i + 4);
    if (!kind) continue;
    if (kind === 'en' || kind === 'zh') { lang = kind; langs = true; html += `<div class="lang" lang="${kind}">${md.render(body)}</div>`; }
    else if (kind === 'video') { const v = `${base}assets/${name}`; html += `<figure><video class="bl-video" muted loop playsinline controls preload="metadata" data-base="${v}" aria-label="${esc(body.split('||')[0].trim())}"></video><figcaption>${cap(body)}</figcaption></figure>`; }
    else if (kind === 'widget') html += `<figure class="bl-widget" data-widget="${name}"><div class="bl-stage"></div><figcaption>${cap(body)}</figcaption></figure>`;
    else throw new Error(`${post.slug}: unknown block "${kind}"`);
  }
  const words = post.body.replace(/[\u4e00-\u9fff]/g, '').split(/\s+/).length;
  return { html, toc, langs, minutes: Math.max(1, Math.round(words / 220)) };
}
const li = t => `<li${t.lang ? ` class="lang" lang="${t.lang}"` : ''}><a href="#${t.id}">${esc(t.text)}</a></li>`;
function article(p, r, back) {
  const src = p.source && pair(p.source);
  const h1 = p.title_zh ? `<span class="lang" lang="en">${esc(p.title)}</span><span class="lang" lang="zh">${esc(p.title_zh)}</span>` : esc(p.title);
  return `<nav class="bl-toc" aria-label="Contents"><ol>${r.toc.map(li).join('')}</ol></nav>
<article class="bl-post"><header><p class="bl-meta"><a href="${back}">blog</a> · <time>${p.date}</time> · ${r.minutes} min${r.langs ? ' <span class="bl-lang" role="group" aria-label="Language"><button type="button" data-lang="en">EN</button><button type="button" data-lang="zh">中文</button></span>' : ''}</p>
<h1>${h1}</h1>${src ? `<p class="bl-source">Layout and effects modelled on <a href="${src.url}">${esc(src.label)}</a>. The text, drawings and code here are new.</p>` : ''}</header>
${r.html}</article>`;
}
const list = (posts, href) => `<header class="bl-head"><h1>Blog</h1></header><div class="bl-list">${posts.map(p => `<div class="pv-post"><div class="pv-post-date">${p.date}</div><div class="pv-post-title"><a href="${href(p)}">${esc(p.title)}</a></div><div class="pv-post-body">${esc(p.summary)}</div>${p.links ? `<div class="bl-links"><a href="${href(p)}">Read</a>${p.links.split(';').map(pair).map(l => `<a href="${l.url}">${esc(l.label)}</a>`).join('')}</div>` : ''}</div>`).join('')}</div>`;
const shell = (o) => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}">${o.head}</head>
<body class="pv-active light-mode"><script>try{if(localStorage.getItem('preferredTheme')==='dark')document.body.classList.remove('light-mode')}catch(e){}</script>
<div class="plain-view active"><aside class="pv-aside"><div class="pv-sigil">william<span class="pv-host">ucsd</span></div>
<div class="pv-block"><div class="pv-block-label">sections</div>${['about', 'news', 'publications', 'cv', 'life', 'chat'].map(s => `<a href="${o.home}#pv-${s}">${s}</a>`).join('')}<a class="current" href="${o.blog}">blog</a></div>
<div class="pv-block"><div class="pv-block-label">view</div><button id="bl-theme" type="button" class="control-btn pv-ctl">Dark</button></div></aside>
<main class="pv-main">${o.main}</main></div>${o.foot}</body></html>\n`;

const posts = fs.readdirSync(path.join(root, 'posts')).filter(f => f.endsWith('.md')).map(f => parse(path.join(root, 'posts', f)))
  .filter(p => drafts || p.draft !== 'true').sort((a, b) => b.date.localeCompare(a.date));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
if (preview) {
  fs.mkdirSync(path.join(preview, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(path.join(root, 'blog/assets'))) if (/\.(mp4|jpg)$/.test(f)) fs.copyFileSync(path.join(root, 'blog/assets', f), path.join(preview, 'assets', f));
  fs.cpSync(path.join(root, 'blog/assets/katex'), path.join(preview, 'assets/katex'), { recursive: true });
  const main = `<div class="bl-view" id="blog">${list(posts, p => '#' + p.slug)}</div>` + posts.map(p => `<div class="bl-view" id="${p.slug}">${article(p, render(p, ''), '#blog')}</div>`).join('');
  fs.writeFileSync(path.join(preview, 'index.html'), shell({ title: 'Blog preview', desc: 'Preview', home: 'https://williamium3000.github.io/', blog: '#blog', main,
    head: `<meta name="claude:search" content="Preview of a blog with a post list and two demo posts. One has an opening video, a language switch, formulas and a draggable chart; the other has an animated explainer with chapters and a slider figure. Serif text, monospace sidebar, dark red accent.">${katex('')}<style>${read('terminal.css')}\n${read('blog/assets/blog.css')}</style>`,
    foot: `<script>${read('blog/assets/blog.js')}</script>` }));
} else {
  const head = b => `${katex(b)}<link rel="stylesheet" href="${b}../terminal.css"><link rel="stylesheet" href="${b}assets/blog.css">`, foot = b => `<script src="${b}assets/blog.js"></script>`;
  for (const p of posts) { const d = path.join(root, 'blog', p.slug); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'index.html'), shell({ title: `${p.title} · William Yijiang Li`, desc: p.summary, home: '/', blog: '../', main: article(p, render(p, '../'), '../'), head: head('../'), foot: foot('../') })); }
  fs.writeFileSync(path.join(root, 'blog/index.html'), shell({ title: 'Blog · William Yijiang Li', desc: 'Blog', home: '/', blog: './', main: list(posts, p => p.slug + '/'), head: head(''), foot: foot('') }));
}
console.log(posts.map(p => p.slug).join('\n'));
