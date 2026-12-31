// Behaviour for blog pages: theme, language, contents, tags, references and videos. Figures are in figures.js.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)],
    body = document.body;
  const store = (k, v) => {
    try {
      return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v);
    } catch {
      return null;
    }
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    redraw = [];
  const light = () => body.classList.contains('light-mode');
  const css = n => getComputedStyle(document.querySelector('.plain-view')).getPropertyValue(n).trim();
  const isZh = el => body.classList.contains('zh') && !!el.closest('.bi'),
    B = (en, zh) => `<span class="lang" lang="en">${en}</span><span class="lang" lang="zh">${zh}</span>`;
  const repaint = () => redraw.forEach(f => f());

  // Videos: one file per theme. They pause off screen; those in post cards wait for a click.
  const setVideo = v => {
    const f = v.dataset.base + (light() ? '-light' : '-dark'),
      t = v.currentTime,
      was = !v.paused;
    v.poster = f + '.jpg';
    v.src = f + '.mp4';
    if (t) v.currentTime = t;
    if (was) v.play().catch(() => {});
  };
  $$('video[data-base]').forEach(setVideo);
  $$('video').forEach(v =>
    new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) v.pause();
        else if (!calm && !v.closest('.bl-x')) v.play().catch(() => {});
      },
      { threshold: 0.4 },
    ).observe(v),
  );

  const themeBtn = document.getElementById('bl-theme'),
    label = () => {
      themeBtn.textContent = light() ? 'Dark' : 'Light';
    };
  label();
  themeBtn.onclick = () => {
    body.classList.toggle('light-mode');
    store('preferredTheme', light() ? 'light' : 'dark');
    label();
    $$('video[data-base]').forEach(setVideo);
    repaint();
  };

  const setLang = l => {
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
    body.classList.toggle('zh', l === 'zh');
    $$('.bl-lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
  };
  if ($$('.bl-lang').length) setLang(store('blogLang') === 'zh' ? 'zh' : 'en');
  $$('.bl-lang button').forEach(
    b =>
      (b.onclick = () => {
        store('blogLang', b.dataset.lang);
        setLang(b.dataset.lang);
        repaint();
        mark();
      }),
  );

  // Contents and post cards: open at the side on wide screens, folded in a bar on narrow ones, one open at a time.
  const wide = matchMedia('(min-width:820px)'),
    fold = () =>
      $$('.bl-side details').forEach(d => {
        d.open = wide.matches;
      });
  wide.addEventListener('change', () => {
    fold();
    mark();
  });
  fold();
  // A link to a heading in the other language switches to that language first.
  const target = () => {
    let id;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      return null;
    }
    const el = id ? document.getElementById(id) : null,
      l = el?.closest('.bi .lang')?.getAttribute('lang');
    if (l && (l === 'zh') !== body.classList.contains('zh')) {
      setLang(l);
      repaint();
    }
    return el;
  };
  // The preview puts every post on one page and shows one at a time.
  const views = $$('.bl-view');
  if (views.length) {
    const go = () => {
      const el = target(),
        v = el?.closest('.bl-view') || views[0];
      views.forEach(x => (x.hidden = x !== v));
      if (el && el !== v) el.scrollIntoView();
      else scrollTo(0, 0);
      repaint();
      dispatchEvent(new Event('scroll'));
    };
    addEventListener('hashchange', go);
    go();
  } else {
    const go = () => target()?.scrollIntoView();
    addEventListener('hashchange', go);
    if (location.hash) go();
  }

  // Tags: "#tag=agents,iclr27". Within a row any chosen tag will do; topic and venue must both match.
  const rows = $$('.bl-filter > div').map(r => $$('a', r)),
    none = document.querySelector('.bl-none');
  const filter = () => {
    const picked = (location.hash.match(/^#tag=(.*)/)?.[1] ?? '').split(',');
    const chosen = rows
        .flat()
        .map(c => c.dataset.tag)
        .filter(t => picked.includes(encodeURIComponent(t))),
      posts = $$('.bl-list .pv-post');
    posts.forEach(p => {
      const has = p.dataset.tags.split(' ');
      p.hidden = rows.some(r => {
        const on = r.map(c => c.dataset.tag).filter(t => chosen.includes(t));
        return on.length && !on.some(t => has.includes(t));
      });
    });
    none.hidden = posts.some(p => !p.hidden);
    // Each chip links to the choice with itself added or taken away.
    rows.flat().forEach(c => {
      const t = c.dataset.tag,
        on = chosen.includes(t);
      c.ariaCurrent = on || null;
      c.hash = 'tag=' + (on ? chosen.filter(x => x !== t) : [...chosen, t]).map(encodeURIComponent);
    });
  };
  if (rows.length) {
    addEventListener('hashchange', filter);
    filter();
  }

  const mark = () => {
    const hs = $$('.bl-post h2, .bl-post h3').filter(h => h.offsetParent);
    const end = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4,
      line = hs[0] ? parseFloat(getComputedStyle(hs[0]).scrollMarginTop) + 12 : 0,
      cur = end ? hs[hs.length - 1] : hs.filter(h => h.getBoundingClientRect().top < line).pop() || hs[0];
    $$('.bl-toc a').forEach(a =>
      a.classList.toggle('on', !!cur && decodeURIComponent(a.hash.slice(1)) === cur.id),
    );
  };
  addEventListener('scroll', mark, { passive: true });
  mark();

  const shut = keep => {
    if (!wide.matches) $$('.bl-side details[open]').forEach(d => (d.open = d === keep));
  };
  $$('.bl-side details').forEach(d => d.addEventListener('toggle', () => d.open && shut(d)));
  addEventListener('click', e => {
    if (!e.target.closest('.bl-side') || e.target.closest('.bl-toc a')) shut();
  });
  addEventListener('keydown', e => e.key === 'Escape' && shut());

  // Keep a reference's pop-up inside the post.
  const place = e => {
    const c = e.target.closest?.('.bl-cite');
    if (!c) return;
    const t = c.querySelector('.bl-tip'),
      p = c.closest('.bl-post').getBoundingClientRect();
    t.style.marginLeft = '';
    const r = t.getBoundingClientRect();
    if (r.width) t.style.marginLeft = Math.max(0, p.left - r.left) + Math.min(0, p.right - r.right) + 'px';
  };
  addEventListener('mouseover', place);
  addEventListener('focusin', place);
  $$('.bl-copy').forEach(
    b =>
      (b.onclick = async () => {
        try {
          await navigator.clipboard.writeText(b.nextElementSibling.innerText);
          b.innerHTML = B('Copied', '已复制');
        } catch {
          const r = document.createRange();
          r.selectNodeContents(b.nextElementSibling);
          getSelection().removeAllRanges();
          getSelection().addRange(r);
          b.innerHTML = B('Selected', '已选中');
        }
        setTimeout(() => {
          b.innerHTML = B('Copy', '复制');
        }, 1500);
      }),
  );
  $$('.bl-top').forEach(
    a =>
      (a.onclick = e => {
        e.preventDefault();
        scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      }),
  );
  $$('.bl-refs').forEach(s => {
    const n = $$('li', s).length;
    if (n < 3) return;
    s.classList.add('short');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bl-more';
    b.innerHTML = B(`Show all ${n} references`, `显示全部 ${n} 条文献`);
    b.onclick = () => {
      s.classList.remove('short');
      b.remove();
    };
    s.append(b);
  });
  // References: with a mouse the number links to the list. On a touch screen a tap opens the pop-up instead.
  const touch = matchMedia('(hover: none)');
  addEventListener(
    'click',
    e => {
      const a = e.target.closest('.bl-cite > a'),
        c = a?.parentElement,
        was = c?.classList.contains('open');
      if (!e.target.closest('.bl-tip')) $$('.bl-cite.open').forEach(x => x.classList.remove('open'));
      if (!a) return;
      if (touch.matches) {
        e.preventDefault();
        c.classList.toggle('open', !was);
        place({ target: c });
        return;
      }
      const s = document.getElementById(a.hash.slice(1))?.closest('.bl-refs');
      s?.classList.remove('short');
      s?.querySelector('.bl-more')?.remove();
    },
    true,
  );

  window.blog = { $$, B, calm, css, isZh, redraw };
})();
