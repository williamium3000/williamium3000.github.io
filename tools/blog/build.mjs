// posts/*.md -> blog/<slug>/index.html and blog/index.html.
//   node build.mjs             published posts only
//   node build.mjs --drafts    also posts marked "draft: true"
//   node build.mjs --preview D one self-contained page with every post, in folder D
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import km from '@vscode/markdown-it-katex';
const here = path.dirname(fileURLToPath(import.meta.url)),
  root = path.resolve(here, '../..');
const args = process.argv.slice(2),
  pi = args.indexOf('--preview'),
  preview = pi >= 0 ? path.resolve(args[pi + 1]) : null;
const drafts = preview || args.includes('--drafts');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const esc = s =>
  String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slugify = s =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
const pair = s => {
  const [a, b] = s.split('|').map(x => x.trim());
  return { label: a, url: b };
};
const image = (base, f) => `${base}${base ? '../images' : 'assets'}/${esc(f)}`;
// A picture in blog/assets. An SVG goes into the page itself, so it can follow the theme.
const picture = (f, base) =>
  f.endsWith('.svg') ? read(`blog/assets/${f}`) : `<img src="${base}assets/${esc(f)}" alt="">`;
const katex = b => `<link rel="stylesheet" href="${b}assets/katex/katex.min.css">`;

function parse(file) {
  const m = fs
    .readFileSync(file, 'utf8')
    .replace(/\r\n/g, '\n')
    .match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no front matter`);
  const meta = Object.fromEntries(
    m[1]
      .split('\n')
      .filter(Boolean)
      .map(l => {
        const i = l.indexOf(':');
        return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      }),
  );
  for (const k of ['title', 'date', 'summary']) if (!meta[k]) throw new Error(`${file}: missing ${k}`);
  if (!/^\d{4}-\d\d-\d\d$/.test(meta.date)) throw new Error(`${file}: write the date as 2027-01-31`);
  // Text inside <!-- --> is left out, so unused blocks can wait there. Code fences keep theirs.
  const body = m[2].replace(/(^```[\s\S]*?^```)|<!--[\s\S]*?-->/gm, (_, fence) => fence || '');
  return { slug: path.basename(file, '.md'), body, ...meta };
}
const SITE = 'https://williamium3000.github.io',
  AUTHOR = 'William Yijiang Li';
// "English || 中文" gives both languages wherever text is shown. The spaces matter: ||x|| in a formula is left alone.
const both = (s, f = esc) => {
  const [en, zh] = String(s)
    .split(/\s\|\|\s/)
    .map(x => f(x.trim()));
  return zh ? `<span class="lang" lang="en">${en}</span><span class="lang" lang="zh">${zh}</span>` : en;
};
const KEYS = 'site|name|handle|video|image|likes|title|sub|source|x|y|url|kicker|goal|date';
function fields(body) {
  const o = {},
    rest = [];
  for (const l of body.split('\n')) {
    const m = l.match(new RegExp(`^(${KEYS}): (.*)$`));
    m && !rest.join('').trim() ? (o[m[1]] = m[2]) : rest.push(l);
  }
  o.text = rest.join('\n').trim();
  return o;
}

// Where a post card comes from. "site:" picks one of these; without it the link decides. Any other site shows its own name.
const SITES = {
  x: {
    host: /(^|\.)(x|twitter)\.com$/,
    name: 'X',
    home: 'https://x.com/Williamiumli',
    mark: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M18.9 1.2h3.7l-8 9.2 9.4 12.4h-7.4l-5.8-7.6-6.6 7.6H.5l8.6-9.8L.1 1.2h7.6l5.2 6.9zm-1.3 19.4h2L6.5 3.2H4.3z"/></svg>',
    handle: '@Williamiumli',
  },
  xhs: {
    host: /(^|\.)(xiaohongshu\.com|xhslink\.com)$/,
    name: 'xhs || 小红书',
    home: 'https://www.xiaohongshu.com/',
    mark: '小红书',
  },
  zhihu: { host: /(^|\.)zhihu\.com$/, name: 'Zhihu || 知乎', home: 'https://www.zhihu.com/', mark: '知乎' },
};
function card(o, post, base, inl) {
  if (!o.url && post.draft !== 'true') throw new Error(`${post.slug}: a post card needs "url:"`);
  const host = o.url ? new URL(o.url).hostname.replace(/^www\./, '') : '';
  const key = o.site || Object.keys(SITES).find(k => SITES[k].host.test(host)) || host;
  const site = SITES[key] || { name: key, mark: esc(key) },
    [en, zh = en] = site.name.split(' || ');
  const file = f => `${base}assets/${esc(f)}`;
  const about = [o.handle || site.handle, o.date]
    .filter(Boolean)
    .map((x, i) => `<span>${i ? '· ' : ''}${esc(x)}</span>`)
    .join(' ');
  const text = both(o.text, x =>
    x
      .split(/\n\s*\n/)
      .map(q => `<span class="para">${inl(q).replace(/\n/g, '<br>')}</span>`)
      .join(''),
  );
  // "video: name.mp4" is one file, with "image:" as its first frame. "video: name" has a light and a dark version.
  const video = !o.video
    ? ''
    : `<video controls muted playsinline preload="metadata" ${o.video.endsWith('.mp4') ? `src="${file(o.video)}"${o.image ? ` poster="${file(o.image)}"` : ''}` : `class="bl-video" data-base="${file(o.video)}"`}></video>`;
  const media = video || (o.image ? picture(o.image, base) : '');
  // The link at the bottom right is stretched over the card in CSS, so a click anywhere opens the post.
  return `<div class="bl-x"><div class="who"><img src="${image(base, 'profile.png')}" alt="" width="40" height="40"><div><b>${esc(o.name || AUTHOR)}</b>${about ? `<small>${about}</small>` : ''}</div><span class="mark ${SITES[key] ? key : ''}" aria-hidden="true">${site.mark}</span></div>
${o.title ? `<b class="pt">${both(o.title)}</b>` : ''}<p>${text}</p>${media ? `<div class="pic">${media}</div>` : ''}
<div class="foot"><span class="like">${o.likes ? `♥ ${esc(o.likes)}` : o.url ? '' : both('Sample || 示例')}</span><a href="${esc(o.url || site.home || '#')}" target="_blank" rel="noopener">${both(`View on ${en} || ${/^[A-Za-z]/.test(zh) ? `在 ${zh} ` : `在${zh}`}查看`)} ↗</a></div></div>`;
}

function render(post, base) {
  const toc = [],
    md = new MarkdownIt({ html: true, linkify: true, typographer: true }).use(km.default || km);
  let lang = '',
    fig = 0;
  const count = {},
    refs = {},
    order = [];
  md.core.ruler.push('ids', st =>
    st.tokens.forEach((t, i) => {
      if (t.type !== 'heading_open' || !/h[23]/.test(t.tag)) return;
      const c = (count[lang] ||= [0, 0]);
      t.tag === 'h2' ? (c[0]++, (c[1] = 0)) : c[1]++;
      const text = st.tokens[i + 1].content,
        k = t.tag === 'h2' ? `${c[0]}` : c.join('.'),
        id =
          [post.slug, lang, slugify(text)].filter(Boolean).join('-') +
          (toc.some(x => x.text === text && x.lang === lang) ? '-' + k.replace('.', '-') : '');
      t.attrSet('id', id);
      t.attrSet('data-k', k);
      toc.push({ id, text, lang, k, sub: t.tag === 'h3' && c[0] > 0 });
    }),
  );
  md.renderer.rules.fence = (ts, i) =>
    `<div class="bl-code"><button type="button" class="bl-copy">${both('Copy || 复制')}</button><pre><code>${esc(ts[i].content)}</code></pre></div>`;
  md.renderer.rules.table_open = () => '<div class="bl-table"><table>';
  md.renderer.rules.table_close = () => '</table></div>';
  const blocks = post.body.split(/^::: *(\w+)(?: +([\w-]+))? *\n([\s\S]*?)^:::[ ]*$/m);
  for (let i = 1; i < blocks.length; i += 4)
    if (blocks[i] === 'refs')
      for (const l of blocks[i + 2].trim().split('\n')) {
        const j = l.indexOf(':');
        refs[l.slice(0, j).trim()] = md.renderInline(l.slice(j + 1).trim());
        order.push(l.slice(0, j).trim());
      }
  const cite = h =>
    h.replace(/\[@([\w-]+)\]/g, (m, k) => {
      const n = order.indexOf(k) + 1;
      if (!n) throw new Error(`${post.slug}: no reference "${k}"`);
      return `<span class="bl-cite"><a href="#${post.slug}-ref-${n}">[${n}]</a><span class="bl-tip" role="note">${refs[k]}</span></span>`;
    });
  const inl = s => both(s, x => cite(md.renderInline(x)));
  const frame = (o, inner, attr) =>
    `<figure ${attr}>${o.title ? `<div class="bl-ft">${both(o.title)}</div>` : ''}${o.sub ? `<div class="bl-fs">${both(o.sub)}</div>` : ''}${inner}${o.source ? `<div class="bl-src">${both('Source: || 来源：')} ${inl(o.source)}</div>` : ''}<figcaption><b>${both(`Figure ${++fig}. || 图 ${fig}。`)}</b> ${inl(o.text)}</figcaption></figure>`;
  let html = '',
    side = [],
    tail = '',
    langs = false;
  for (let i = 0; i < blocks.length; i += 4) {
    lang = '';
    html += cite(md.render(blocks[i]));
    const [kind, name, body] = blocks.slice(i + 1, i + 4);
    if (!kind) continue;
    const o = fields(body);
    if (kind === 'en' || kind === 'zh') {
      lang = kind;
      langs = true;
      html += `<div class="lang" lang="${kind}">${cite(md.render(body))}</div>`;
    } else if (kind === 'video')
      html += frame(
        o,
        `<video class="bl-video" muted loop playsinline controls preload="metadata" data-base="${base}assets/${name}" aria-label="${esc(o.text.split(' || ')[0].trim())}"></video>`,
        '',
      );
    else if (kind === 'image') html += frame(o, `<div class="bl-img">${picture(o.image, base)}</div>`, '');
    else if (kind === 'widget')
      html += frame(o, '<div class="bl-stage"></div>', `class="bl-widget" data-widget="${name}"`);
    else if (kind === 'chart') {
      const [head, csv] = body.split(/^---$/m),
        f = fields(head);
      html += frame(
        f,
        `<div class="bl-stage"></div><script type="application/json">${JSON.stringify({
          x: f.x,
          y: f.y,
          rows: csv
            .trim()
            .split('\n')
            .map(r => r.split(',')),
        }).replace(/</g, '\\u003c')}</script>`,
        `class="bl-widget" data-widget="${name}"`,
      );
    } else if (kind === 'trace')
      html += `<div class="bl-trace">${o.title ? `<div class="bl-ft">${both(o.title)}</div>` : ''}${o.sub ? `<div class="bl-fs">${both(o.sub)}</div>` : ''}<div class="bl-tr">${o.goal ? `<p class="goal">${both(o.goal)}</p>` : ''}${o.text
        .split('\n')
        .map(l =>
          l[0] === '>'
            ? `<p class="call">${both(l.slice(1).trim())}</p>`
            : l[0] === '!'
              ? `<p class="fail">${both(l.slice(1).trim())}</p>`
              : `<p class="out">${both(l)}</p>`,
        )
        .join('')}</div></div>`;
    else if (kind === 'card')
      html += `<a class="bl-card" href="${esc(o.url)}"><small>${both(o.kicker || '')}</small><b>${both(o.title)}</b><span>${both(o.text)}</span></a>`;
    else if (kind === 'post') side.push(card(o, post, base, inl));
    else if (kind === 'refs')
      tail = `<section class="bl-refs"><h2 id="${post.slug}-references" class="plain">${langs ? both('References || 参考文献') : 'References'}</h2><ol>${order.map((k, n) => `<li id="${post.slug}-ref-${n + 1}">${refs[k]}</li>`).join('')}</ol></section>`;
    else throw new Error(`${post.slug}: unknown block "${kind}"`);
  }
  if (tail)
    toc.push({
      id: post.slug + '-references',
      text: langs ? 'References || 参考文献' : 'References',
      lang: '',
      k: '',
    });
  toc.push({ id: post.slug + '-citation', text: langs ? 'Citation || 引用' : 'Citation', lang: '', k: '' });
  const words = post.body
    .replace(/^---[\s\S]*?^:::/gm, '')
    .replace(/[\u4e00-\u9fff]/g, '')
    .split(/\s+/).length;
  return { html, side, tail, toc, langs, minutes: Math.max(1, Math.round(words / 220)) };
}
const li = (t, inner = '') =>
  `<li${t.lang ? ` class="lang" lang="${t.lang}"` : ''}><a href="#${t.id}"><span>${t.k}</span><em>${both(t.text)}</em></a>${inner && `<ol>${inner}</ol>`}</li>`;
// Each h3 goes in a list inside its h2, which CSS opens while the reader is there.
const contents = toc => {
  const top = [];
  for (const t of toc) t.sub ? top.at(-1).inner.push(li(t)) : top.push({ t, inner: [] });
  return top.map(x => li(x.t, x.inner.join(''))).join('');
};
const day = d =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
const dates = d => both(`${day(d)} || ${d.slice(0, 4)} 年 ${+d.slice(5, 7)} 月 ${+d.slice(8)} 日`);
const dual = k => p => both(p[k] + (p[k + '_zh'] ? ' || ' + p[k + '_zh'] : '')),
  title = dual('title'),
  summary = dual('summary');
const LABEL = {
  Original: 'Original || 原文',
  Code: 'Code || 代码',
  Paper: 'Paper || 论文',
  Data: 'Data || 数据',
  Models: 'Models || 模型',
};
const SWITCH =
  '<span class="bl-lang" role="group" aria-label="Language"><button type="button" data-lang="en">EN</button><button type="button" data-lang="zh">中文</button></span>';
const split = v =>
  (v || '')
    .toLowerCase()
    .split(',')
    .map(t => t.trim())
    .filter(Boolean);
// Tags sort the posts: "venue:" says where the work was accepted, "tags:" lists topics. Each links to the filtered list.
const tag = (t, kind, list, count) =>
  `<a class="bl-tag ${kind}" data-tag="${slugify(t)}" href="${list}#tag=${encodeURIComponent(slugify(t))}">${esc(t)}${count ? `<small>${count}</small>` : ''}</a>`;
const tags = (p, list) =>
  split(p.venue)
    .map(t => tag(t, 'venue', list))
    .join('') +
  split(p.tags)
    .map(t => tag(t, 'topic', list))
    .join('');
const slugs = p => [...split(p.venue), ...split(p.tags)].map(slugify).join(' ');
const PEOPLE = `${AUTHOR} | ${SITE}/`,
  PLACES = 'University of California San Diego | ucsd_seal.png';
const semi = v =>
  v
    .split(';')
    .filter(x => x.trim())
    .map(pair);
const people = p =>
  semi(p.authors || PEOPLE)
    .map(a => (a.url ? `<a href="${esc(a.url)}">${esc(a.label)}</a>` : `<span>${esc(a.label)}</span>`))
    .join(', ');
const places = (p, base) =>
  semi(p.affiliations || PLACES)
    .map(
      a =>
        `<span>${a.url ? `<img src="${image(base, a.url)}" alt="" width="24" height="24">` : ''}${esc(a.label)}</span>`,
    )
    .join('');
const line = d =>
    `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`,
  solid = d =>
    `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  Paper: line(
    'M9.5 1.75H4.25a1 1 0 0 0-1 1v10.5a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V5zM9.5 1.75V5h3.25M5.75 8.25h4.5M5.75 11h3',
  ),
  Code: solid(
    'M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z',
  ),
  Models: line('M8 1.75 13.75 5v6L8 14.25 2.25 11V5zM2.25 5 8 8.25 13.75 5M8 8.25v6'),
  Data: line(
    'M2.75 4c0-1.25 2.35-2.25 5.25-2.25S13.25 2.75 13.25 4 10.9 6.25 8 6.25 2.75 5.25 2.75 4zM2.75 4v8c0 1.25 2.35 2.25 5.25 2.25s5.25-1 5.25-2.25V4M2.75 8c0 1.25 2.35 2.25 5.25 2.25S13.25 9.25 13.25 8',
  ),
  BibTeX: solid(
    'M2 3.5h4.75v4.6c0 2.5-1.3 4-3.6 4.5l-.5-1.35c1.2-.4 1.8-1.1 1.85-2.25H2zm7.25 0H14v4.6c0 2.5-1.3 4-3.6 4.5l-.5-1.35c1.2-.4 1.8-1.1 1.85-2.25h-2.5z',
  ),
  Original: line(
    'M9.25 2.75h4v4M13.25 2.75 7.5 8.5M6.5 3.75H3.75a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V9.5',
  ),
};
const button = (l, u) => `<a href="${esc(u)}">${ICON[l] || ICON.Original}${both(LABEL[l] || l)}</a>`;
const links = p => semi(p.links || '');
const thumb = p => (p.thumb ? read(`blog/assets/thumb-${p.thumb}.svg`) : '');
function article(p, r, base, href, back, all) {
  const src = p.source && pair(p.source),
    url = `${SITE}/blog/${p.slug}/`,
    i = all.indexOf(p),
    newer = all[i - 1],
    older = all[i + 1];
  const names = semi(p.authors || PEOPLE).map(a => a.label),
    bib = `@misc{${slugify(names[0].split(' ').pop())}${p.date.slice(0, 4)}${
      slugify(p.title)
        .split('-')
        .filter(w => w.length > 3)[0] || 'post'
    },\n  title  = {${p.title}},\n  author = {${names.join(' and ')}},\n  year   = {${p.date.slice(0, 4)}},\n  url    = {${url}}\n}`;
  const share = `https://x.com/intent/post?text=${encodeURIComponent(p.title)}&url=${encodeURIComponent(url)}`;
  return `<div class="bl-page${r.langs ? ' bi' : ''}"><aside class="bl-side"><details class="bl-toc" open><summary>${both('Contents || 目录')}</summary><ol>${contents(r.toc)}</ol></details>${r.side.length ? `<details class="bl-xs" open><summary>${both('Posts || 帖子')}${r.side.length > 1 ? ` ${r.side.length}` : ''}</summary><div class="bl-stack">${r.side.join('')}</div></details>` : ''}</aside>
<article class="bl-post"><header>${r.langs ? SWITCH : ''}<div class="bl-tags">${tags(p, back === '#blog' ? '' : back)}</div>
<h1>${title(p)}</h1><p class="bl-dek">${summary(p)}</p>
<div class="bl-authors">${people(p)}</div><div class="bl-places">${places(p, base)}</div>
<p class="bl-meta"><time>${dates(p.date)}</time>${p.updated ? ` · ${both('updated || 更新于')} ${dates(p.updated)}` : ''} · ${both(`${r.minutes} min read || 约 ${r.minutes} 分钟`)}</p>
<div class="bl-btns">${links(p)
    .map(l => button(l.label, l.url))
    .join('')}${button('BibTeX', `#${p.slug}-citation`)}</div>
${src ? `<p class="bl-source">${both('Demo post. Components follow || 演示文章，组件参考了')} <a href="${esc(src.url)}">${esc(src.label)}</a>${both('; the text, drawings and code here are new. || 。文字、图和代码都是重新做的。')}</p>` : ''}</header>
${r.html}${r.tail}<section><h2 id="${p.slug}-citation" class="plain">${r.langs ? both('Citation || 引用') : 'Citation'}</h2><p>${r.langs ? both('Please cite this post as: || 引用本文请使用：') : 'Please cite this post as:'}</p><div class="bl-code"><button type="button" class="bl-copy">${both('Copy || 复制')}</button><pre><code>${esc(bib)}</code></pre></div></section>
<div class="bl-btns"><a href="${esc(share)}">${both('Share on X || 分享到 X')}</a><a href="${back}">${both('More posts || 更多文章')}</a><a href="#${p.slug}" class="bl-top">${both('Back to top || 回到顶部')}</a></div>
<nav class="bl-next" aria-label="Other posts">${newer ? `<a href="${href(newer)}"><small>${both('Newer || 下一篇')}</small>${title(newer)}</a>` : '<span></span>'}${older ? `<a href="${href(older)}"><small>${both('Older || 上一篇')}</small>${title(older)}</a>` : ''}</nav></article></div>`;
}
const filters = posts => {
  const row = (name, kind, key) => {
    const n = {};
    posts.forEach(p =>
      split(p[key]).forEach(t => {
        n[t] = (n[t] || 0) + 1;
      }),
    );
    const ts = Object.keys(n).sort((a, b) =>
      key === 'venue'
        ? b.slice(-2).localeCompare(a.slice(-2)) || a.localeCompare(b)
        : n[b] - n[a] || a.localeCompare(b),
    );
    return ts.length
      ? `<div><span>${both(name)}</span><div>${ts.map(t => tag(t, kind, '', n[t])).join('')}</div></div>`
      : '';
  };
  return `<nav class="bl-filter" aria-label="Filter posts by tag"><b>${both('Tags || 标签')}</b>${row('topic || 主题', 'topic', 'tags')}${row('venue || 会议', 'venue', 'venue')}</nav><p class="bl-none" hidden>${both('No post matches these tags. || 没有符合这些标签的文章。')}</p>`;
};
const TAGLINE = 'Things I made, learned and wondered about. || 做过的，学到的，还在琢磨的。';
const list = (posts, href) =>
  `<div class="bi"><header class="bl-head">${SWITCH}<h1>${both('Blog || 博客')}</h1><p>${both(TAGLINE)}</p></header>${filters(posts)}<div class="bl-list">${posts
    .map(
      p =>
        `<div class="pv-post" data-tags="${slugs(p)}"><div><div class="pv-post-date">${dates(p.date)}</div><div class="pv-post-title"><a href="${href(p)}">${title(p)}</a></div><div class="pv-post-body">${summary(p)}</div><div class="bl-links"><a href="${href(p)}">${both('Read || 阅读')}</a>${links(
          p,
        )
          .map(l => `<a href="${esc(l.url)}">${both(LABEL[l.label] || l.label)}</a>`)
          .join(
            '',
          )}</div><div class="bl-tags">${tags(p, '')}</div></div>${p.thumb ? `<a class="bl-thumb" href="${href(p)}" aria-hidden="true" tabindex="-1">${thumb(p)}</a>` : ''}</div>`,
    )
    .join('')}</div></div>`;
const footer = `<footer class="pv-footer"><div>© ${new Date().getFullYear()} William Yijiang Li</div><div><a href="mailto:yijiangli@ucsd.edu">email</a><a href="https://x.com/Williamiumli">twitter</a><a href="https://github.com/williamium3000">github</a></div></footer>`;
const shell =
  o => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}">${o.head}</head>
<body class="pv-active light-mode"><script>try{if(localStorage.getItem('preferredTheme')==='dark')document.body.classList.remove('light-mode')}catch(e){}</script>
<div class="plain-view active"><aside class="pv-aside"><div class="pv-sigil">william<span class="pv-host">ucsd</span></div>
<div class="pv-block"><div class="pv-block-label">sections</div>${['about', 'news', 'publications', 'cv', 'life', 'chat'].map(s => `<a href="${o.home}#pv-${s}">${s}</a>`).join('')}<a class="current" href="${o.blog}">blog</a></div>
<div class="pv-block"><div class="pv-block-label">view</div><button id="bl-theme" type="button" class="control-btn pv-ctl">Dark</button></div></aside>
<main class="pv-main">${o.main}${footer}</main></div>${o.foot}</body></html>\n`;

const posts = fs
  .readdirSync(path.join(root, 'posts'))
  .filter(f => f.endsWith('.md') && f[0] !== '_')
  .map(f => parse(path.join(root, 'posts', f)))
  .filter(p => drafts || p.draft !== 'true')
  .sort((a, b) => b.date.localeCompare(a.date));
if (preview) {
  fs.mkdirSync(path.join(preview, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(path.join(root, 'blog/assets')))
    if (/\.(mp4|jpe?g|png|webp|gif)$/.test(f))
      fs.copyFileSync(path.join(root, 'blog/assets', f), path.join(preview, 'assets', f));
  fs.cpSync(path.join(root, 'blog/assets/katex'), path.join(preview, 'assets/katex'), { recursive: true });
  for (const f of new Set([
    'profile.png',
    ...posts.flatMap(p =>
      semi(p.affiliations || PLACES)
        .map(a => a.url)
        .filter(Boolean),
    ),
  ]))
    fs.copyFileSync(path.join(root, 'images', f), path.join(preview, 'assets', f));
  const main =
    `<div class="bl-view" id="blog">${list(posts, p => '#' + p.slug)}</div>` +
    posts
      .map(
        p =>
          `<div class="bl-view" id="${p.slug}">${article(p, render(p, ''), '', x => '#' + x.slug, '#blog', posts).replace(/href="\.\.\/([\w-]+)\/"/g, 'href="#$1"')}</div>`,
      )
      .join('');
  fs.writeFileSync(
    path.join(preview, 'index.html'),
    shell({
      title: 'Blog preview',
      desc: 'Preview',
      home: SITE + '/',
      blog: '#blog',
      main,
      head: `<meta name="claude:search" content="Preview of a blog with a post list and two demo posts. They show an opening video, a language switch, formulas, charts with a table view, an animated explainer, slider and filter figures, citations, code blocks and a side contents list. Serif text, monospace sidebar, dark red accent.">${katex('')}<style>${read('terminal.css')}\n${read('blog/assets/blog.css')}</style>`,
      foot: `<script>${read('blog/assets/blog.js')}</script><script>${read('blog/assets/figures.js')}</script>`,
    }),
  );
} else {
  const head = b =>
      `${katex(b)}<link rel="stylesheet" href="${b}../terminal.css"><link rel="stylesheet" href="${b}assets/blog.css">`,
    script = (b, f) => `<script src="${b}assets/${f}.js"></script>`;
  for (const p of posts) {
    const d = path.join(root, 'blog', p.slug),
      main = article(p, render(p, '../'), '../', x => `../${x.slug}/`, '../', posts);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(
      path.join(d, 'index.html'),
      shell({
        title: `${p.title} · William Yijiang Li`,
        desc: p.summary,
        home: '/',
        blog: '../',
        main,
        head: head('../'),
        foot: script('../', 'blog') + (main.includes('data-widget') ? script('../', 'figures') : ''),
      }),
    );
  }
  fs.writeFileSync(
    path.join(root, 'blog/index.html'),
    shell({
      title: 'Blog · William Yijiang Li',
      desc: TAGLINE.split(' || ')[0],
      home: '/',
      blog: './',
      main: list(posts, p => p.slug + '/'),
      head: head(''),
      foot: script('', 'blog'),
    }),
  );
}
console.log(posts.map(p => p.slug).join('\n'));
