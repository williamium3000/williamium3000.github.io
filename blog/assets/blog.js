// Behaviour for blog pages: theme, language, contents, videos and figures.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], body = document.body;
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, redraw = [];
  const light = () => body.classList.contains('light-mode');
  const css = n => getComputedStyle(document.querySelector('.plain-view')).getPropertyValue(n).trim();
  const isZh = el => body.classList.contains('zh') && !!el.closest('.bi'), B = (en, zh) => `<span class="lang" lang="en">${en}</span><span class="lang" lang="zh">${zh}</span>`;
  const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  // Videos: one file per theme, played only while on screen.
  const setVideo = v => { const f = v.dataset.base + (light() ? '-light' : '-dark'), t = v.currentTime, was = !v.paused; v.poster = f + '.jpg'; v.src = f + '.mp4'; if (t) v.currentTime = t; if (was) v.play().catch(() => {}); };
  $$('.bl-video').forEach(v => { setVideo(v); if (!calm && !v.classList.contains('still')) new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause(), { threshold: .4 }).observe(v); });

  const themeBtn = document.getElementById('bl-theme'), label = () => { themeBtn.textContent = light() ? 'Dark' : 'Light'; };
  label(); themeBtn.onclick = () => { body.classList.toggle('light-mode'); store('preferredTheme', light() ? 'light' : 'dark'); label(); $$('.bl-video').forEach(setVideo); redraw.forEach(f => f()); };

  const setLang = l => { document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'; body.classList.toggle('zh', l === 'zh'); $$('.bl-lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l)); };
  setLang(store('blogLang') === 'zh' ? 'zh' : 'en');
  $$('.bl-lang button').forEach(b => b.onclick = () => { store('blogLang', b.dataset.lang); setLang(b.dataset.lang); redraw.forEach(f => f()); mark(); });

  // Contents and post cards: open at the side on wide screens, folded in a bar on narrow ones, one open at a time.
  const wide = matchMedia('(min-width:820px)'), fold = () => $$('.bl-side details').forEach(d => { d.open = wide.matches; }); wide.addEventListener('change', () => { fold(); mark(); }); fold();
  // A link to a heading in the other language switches to that language first.
  const target = () => { let id; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return null; } const el = id ? document.getElementById(id) : null, l = el?.closest('.bi .lang')?.getAttribute('lang'); if (l && (l === 'zh') !== body.classList.contains('zh')) { setLang(l); redraw.forEach(f => f()); } return el; };
  // The preview puts every post on one page and shows one at a time.
  const views = $$('.bl-view');
  if (views.length) { const go = () => { const el = target(), v = el?.closest('.bl-view') || views[0]; views.forEach(x => x.hidden = x !== v); if (el && el !== v) el.scrollIntoView(); else scrollTo(0, 0); redraw.forEach(f => f()); dispatchEvent(new Event('scroll')); }; addEventListener('hashchange', go); go(); }
  else { const go = () => target()?.scrollIntoView(); addEventListener('hashchange', go); if (location.hash) go(); }

  // Tags: "#tag=agents" shows only the posts with that tag. An unknown or empty tag shows them all.
  const chips = $$('.bl-filter a'), filter = () => { let want = ''; try { want = decodeURIComponent(location.hash.match(/^#tag=(.*)/)?.[1] || ''); } catch { /* a broken link shows every post */ } const all = $$('.bl-list .pv-post'), has = p => p.dataset.tags.split(' ').includes(want); if (!all.some(has)) want = ''; all.forEach(p => { p.hidden = !!want && !has(p); }); chips.forEach(c => { if (decodeURIComponent(c.hash.slice(5)) === want) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); }); };
  if (chips.length) { addEventListener('hashchange', filter); filter(); }

  const mark = () => { const hs = $$('.bl-post h2, .bl-post h3').filter(h => h.offsetParent); const end = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4, line = hs[0] ? parseFloat(getComputedStyle(hs[0]).scrollMarginTop) + 12 : 0, cur = end ? hs[hs.length - 1] : hs.filter(h => h.getBoundingClientRect().top < line).pop() || hs[0]; $$('.bl-toc a').forEach(a => a.classList.toggle('on', !!cur && decodeURIComponent(a.hash.slice(1)) === cur.id)); let top; $$('.bl-toc li').filter(l => l.offsetParent || l.classList.contains('sub')).forEach(l => { if (!l.classList.contains('sub')) { top = l; l.classList.remove('open'); } else if (top?.lang === l.lang) l.top = top; }); $$('.bl-toc li').forEach(l => { const on = l.querySelector('.on'); if (on) { const t = l.top || l; t.classList.add('open'); } }); $$('.bl-toc li.sub').forEach(l => l.classList.toggle('show', !wide.matches || !!l.top?.classList.contains('open'))); };
  addEventListener('scroll', mark, { passive: true }); mark();

  $$('.bl-side details').forEach(d => d.addEventListener('toggle', () => { if (d.open && !wide.matches) $$('details', d.parentElement).forEach(o => { if (o !== d) o.open = false; }); }));
  addEventListener('click', e => { if (!wide.matches && !e.target.closest('.bl-side')) $$('.bl-side details[open]').forEach(d => { d.open = false; }); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !wide.matches) $$('.bl-side details[open]').forEach(d => { d.open = false; }); });
  // Keep a reference's pop-up inside the post.
  const place = e => { const c = e.target.closest?.('.bl-cite'); if (!c) return; const t = c.querySelector('.bl-tip'), p = c.closest('.bl-post').getBoundingClientRect(); t.style.marginLeft = ''; const r = t.getBoundingClientRect(); if (r.width) t.style.marginLeft = Math.max(0, p.left - r.left) + Math.min(0, p.right - r.right) + 'px'; }; addEventListener('mouseover', place); addEventListener('focusin', place);
  // Post cards: one at a time. Drag with a mouse, swipe on a touch screen, or use the arrows and dots.
  $$('.bl-deck').forEach(deck => {
    const track = deck.querySelector('.bl-track'), cards = $$('.bl-x', track), turn = deck.querySelector('.bl-turn'); if (!turn) return;
    const [prev, next] = [turn.firstElementChild, turn.lastElementChild], dots = $$('span button', turn); let from = null, moved = false, timer;
    const step = () => cards[1].offsetLeft - cards[0].offsetLeft, at = () => Math.max(0, Math.min(cards.length - 1, Math.round(track.scrollLeft / (step() || 1))));
    const show = () => { if (!track.clientWidth) return; const i = at(); track.style.height = cards[i].offsetHeight + 'px'; dots.forEach((d, k) => d.setAttribute('aria-current', k === i)); prev.disabled = i === 0; next.disabled = i === cards.length - 1; cards.forEach((c, k) => { c.inert = k !== i; if (k !== i) c.querySelector('video')?.pause(); }); };
    const to = i => { track.classList.add('free'); track.scrollTo({ left: Math.max(0, Math.min(cards.length - 1, i)) * step(), behavior: calm ? 'auto' : 'smooth' }); clearTimeout(timer); timer = setTimeout(() => { track.classList.remove('free'); show(); }, 500); };
    prev.onclick = () => to(at() - 1); next.onclick = () => to(at() + 1); dots.forEach((d, i) => { d.onclick = () => to(i); });
    track.addEventListener('scroll', () => { if (!from) show(); }, { passive: true }); new ResizeObserver(show).observe(track); cards.forEach(c => new ResizeObserver(show).observe(c)); show();
    track.addEventListener('dragstart', e => e.preventDefault());
    track.addEventListener('pointerdown', e => { moved = false; if (e.pointerType !== 'mouse' || e.button || e.target.closest('video')) return; from = { x: e.clientX, left: track.scrollLeft, i: at() }; });
    addEventListener('pointermove', e => { if (!from) return; const d = e.clientX - from.x; if (!moved && Math.abs(d) < 6) return; moved = true; clearTimeout(timer); track.classList.add('free', 'drag'); track.scrollLeft = from.left - d; });
    const drop = e => { if (!from) return; const f = from, d = e.clientX - f.x; from = null; track.classList.remove('drag'); if (moved) to(Math.abs(d) > 40 ? f.i - Math.sign(d) : f.i); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true); // a drag is not a click on the card
  });
  $$('.bl-toc a').forEach(a => a.addEventListener('click', () => { if (!wide.matches) a.closest('details').open = false; }));
  $$('.bl-copy').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.nextElementSibling.innerText); b.innerHTML = B('Copied', '已复制'); } catch { const r = document.createRange(); r.selectNodeContents(b.nextElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); b.innerHTML = B('Selected', '已选中'); } setTimeout(() => { b.innerHTML = B('Copy', '复制'); }, 1500); });
  $$('.bl-top').forEach(a => a.onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
  $$('.bl-refs').forEach(s => { const n = $$('li', s).length; if (n < 3) return; s.classList.add('short'); const b = document.createElement('button'); b.type = 'button'; b.className = 'bl-more'; b.innerHTML = B(`Show all ${n} references`, `显示全部 ${n} 条文献`); b.onclick = () => { s.classList.remove('short'); b.remove(); }; s.append(b); });
  // References: with a mouse the number links to the list. On a touch screen a tap opens the pop-up instead.
  const touch = matchMedia('(hover: none)');
  addEventListener('click', e => { const a = e.target.closest('.bl-cite > a'), c = a?.parentElement, was = c?.classList.contains('open'); if (!e.target.closest('.bl-tip')) $$('.bl-cite.open').forEach(x => x.classList.remove('open')); if (!a) return; if (touch.matches) { e.preventDefault(); c.classList.toggle('open', !was); place({ target: c }); return; } const s = document.getElementById(a.hash.slice(1))?.closest('.bl-refs'); s?.classList.remove('short'); s?.querySelector('.bl-more')?.remove(); }, true);

  const si = n => n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : Math.round(n / 1e6) + 'M';
  const widgets = {
    'scaling-law'(el) {
      const a = .35, A = 60, Bk = A * 50 ** a, E = .06, loss = (N, C) => E + A / N ** a * .1 + Bk / (C / 6 / N) ** a * .1;
      el.innerHTML = `<svg role="img" aria-label="Loss against model size"></svg><div class="bl-row"><label for="bl-c">${B('Compute', '算力')}</label><input id="bl-c" type="range" min="18" max="21" step=".01" value="19.5"></div><div class="bl-nums"></div>`;
      const svg = el.querySelector('svg'), inp = el.querySelector('input'), nums = el.querySelector('.bl-nums');
      let W = 640; const X = N => 50 + (Math.log10(N) - 7) / 3 * (W - 70), best = C => Math.sqrt(C / 300);
      const lo = E, hi = loss(best(1e18), 1e18) * 1.35, Y = l => 255 - (l - lo) / (hi - lo) * 235;
      const path = C => { let d = '', on = false; for (let e = 7; e <= 10.001; e += .03) { const y = Y(loss(10 ** e, C)); if (y < 10) { on = false; continue; } d += `${on ? 'L' : 'M'}${X(10 ** e).toFixed(1)} ${y.toFixed(1)}`; on = true; } return d; };
      const draw = () => { const w = el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) * 2; if (w < 50) return; W = w; svg.setAttribute('viewBox', `0 0 ${W} 300`); const C = 10 ** +inp.value, N = best(C), D = C / 6 / N, x = X(N), y = Y(loss(N, C)), ink = css('--pv-ink'), acc = css('--pv-accent'), rule = css('--pv-rule');
        svg.innerHTML = [18, 18.75, 19.5, 20.25, 21].map(c => `<path d="${path(10 ** c)}" fill="none" stroke="${rule}" stroke-width="1.5"/>`).join('') + `<path d="M50 10V255H${W - 20}" fill="none" stroke="${ink}"/><path d="${path(C)}" fill="none" stroke="${acc}" stroke-width="2.5"/><path d="M${x} ${y}V255" stroke="${acc}" stroke-dasharray="3 4"/><circle cx="${x}" cy="${y}" r="5.5" fill="${acc}"/>` + [['10M', 1e7], ['100M', 1e8], ['1B', 1e9], ['10B', 1e10]].map(([t, n]) => `<text x="${X(n)}" y="274" text-anchor="${n === 1e10 ? 'end' : 'middle'}">${t}</text>`).join('') + `<text x="${W / 2 + 15}" y="294" text-anchor="middle">${isZh(el) ? '参数量' : 'parameters'}</text><text x="60" y="20">${isZh(el) ? '损失' : 'loss'}</text>`;
        const e = Math.floor(+inp.value); nums.innerHTML = [[`${(C / 10 ** e).toFixed(1)}×10<sup>${e}</sup>`, 'FLOPs'], [si(N), B('best size', '最佳参数量')], [si(D), B('tokens', 'token 数')], [Math.round(D / N), B('tokens per parameter', '每个参数的 token 数')]].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join(''); };
      inp.oninput = draw; return draw;
    },
    upsampling(el) {
      const reach = [100, 100, 2.3, .3], names = [B('Search', '搜索'), B('List', '列表'), B('Product', '商品'), B('Option', '选项')], p = .0091, cells = 216;
      el.innerHTML = `<div class="bl-two"><div><p>${B('Runs that reach it', '到达这一步的比例')}</p><div class="bl-bars">${reach.map((r, i) => `<div class="${i > 1 ? 'late' : ''}"><small>${r}%</small><i style="height:${Math.max(1.5, r)}px"></i><small>${names[i]}</small></div>`).join('')}</div></div><div><p>${B('Sampling rate', '采样倍数')}</p><div class="bl-bars rate">${names.map((n, i) => `<div class="${i > 1 ? 'late' : ''}"><small></small><i></i><small>${n}</small></div>`).join('')}</div></div></div><div class="bl-grid">${'<i></i>'.repeat(cells)}</div><div class="bl-row"><label for="bl-w">1×</label><input id="bl-w" type="range" min="1" max="8" step=".5" value="1" aria-label="Sampling rate of late steps"><span>8×</span></div><p class="bl-say" aria-live="polite" style="margin:10px 0 0"></p>`;
      const inp = el.querySelector('input'), rate = $$('.rate div', el), sq = $$('.bl-grid i', el), order = sq.map((_, i) => i * 89 % cells);
      const draw = () => { const w = +inp.value, share = p * w / (p * w + 1 - p); rate.forEach((d, i) => { const r = i > 1 ? w : 1; d.children[0].textContent = r + '×'; d.children[1].style.height = r * 13 + 'px'; }); const n = Math.round(share * cells); sq.forEach((s, i) => s.classList.toggle('on', order[i] < n)); el.querySelector('.bl-say').textContent = isZh(el) ? `${w}× 时，${(share * 100).toFixed(1)}% 的训练用在后面的步骤上。` : `At ${w}×, ${(share * 100).toFixed(1)}% of training goes to the late steps.`; };
      inp.oninput = draw; return draw;
    },
    // Any CSV in a "::: chart line" block. First column is x, the rest are lines.
    line(el, fig) {
      const pick = s => { const [en, zh] = s.split('||').map(v => v.trim()); return isZh(el) && zh ? zh : en; }, { x: xl, y: yl, rows } = JSON.parse(fig.querySelector('script').textContent), names = rows[0].slice(1), data = rows.slice(1), all = data.flatMap(r => r.slice(1).map(Number)), lo0 = Math.min(...all), hi0 = Math.max(...all), raw = (hi0 - (lo0 / hi0 < .3 ? 0 : lo0)) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw), lo = lo0 / hi0 < .3 ? 0 : Math.floor(lo0 / step) * step, nt = Math.ceil((hi0 - lo) / step - 1e-9), hi = lo + nt * step;
      el.innerHTML = `<div class="bl-top-row"><div class="bl-legend"></div><button type="button" aria-pressed="false">${B('Table', '表格')}</button></div><div class="plot"><div class="bl-axis"></div><svg role="img" aria-label="${(fig.querySelector('.bl-ft .lang') || fig.querySelector('.bl-ft'))?.textContent.replace(/["&<]/g, '') || 'Chart'}"></svg><div class="bl-hover" hidden></div></div><div class="bl-table" hidden><table></table></div>`;
      const svg = el.querySelector('svg'), hov = el.querySelector('.bl-hover'), leg = el.querySelector('.bl-legend'), tb = el.querySelector('table'), btn = el.querySelector('button');
      const cell = (t, v) => { const c = document.createElement(t); c.textContent = v; return c; }; rows.forEach((r, i) => { const tr = document.createElement('tr'); r.forEach(v => tr.append(cell(i ? 'td' : 'th', v))); tb.append(tr); });
      names.forEach((n, i) => { const s = cell('span', n); s.className = 'k' + i; leg.append(s); });
      const styles = () => [[css('--pv-soft'), ''], [css('--pv-ink'), '5 4'], [css('--pv-accent'), '']];
      let at = -1, W = 600; const H = 280, l = 58, r = 14, tp = 12, bt = 50, X = i => l + (W - l - r) * i / (data.length - 1), Y = v => tp + (H - tp - bt) * (1 - (v - lo) / (hi - lo));
      const draw = () => { const w = svg.parentElement.clientWidth; if (!w) return; W = w; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); const st = styles(), rule = css('--pv-rule'), dp = (String(+step.toPrecision(2)).split('.')[1] || '').length, every = Math.ceil(data.length * 56 / (W - l - r));
        svg.innerHTML = Array.from({ length: nt + 1 }, (_, k) => { const v = lo + k * step; return `<path d="M${l} ${Y(v)}H${W - r}" stroke="${rule}"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(dp)}</text>`; }).join('') + data.map((d, i) => i % every ? '' : `<text x="${X(i)}" y="${H - 28}" text-anchor="middle"></text>`).join('') + `<text class="xl" x="${(l + W) / 2}" y="${H - 6}" text-anchor="middle"></text>` + (at >= 0 ? `<path d="M${X(at)} ${tp}V${H - bt}" stroke="${st[1][0]}" stroke-dasharray="2 3"/>` : '') + names.map((_, j) => `<path d="${data.map((d, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(+d[j + 1]).toFixed(1)}`).join('')}" fill="none" stroke="${st[j % 3][0]}" stroke-width="2.2" stroke-dasharray="${st[j % 3][1]}"/>` + data.map((d, i) => `<circle cx="${X(i)}" cy="${Y(+d[j + 1])}" r="${i === at ? 5 : 2.6}" fill="${st[j % 3][0]}"/>`).join('')).join('');
        const ts = $$('text[y="' + (H - 28) + '"]', svg); data.filter((_, i) => !(i % every)).forEach((d, i) => { ts[i].textContent = d[0]; }); svg.querySelector('.xl').textContent = pick(xl); el.querySelector('.bl-axis').textContent = pick(yl); $$('span', leg).forEach((s, i) => { s.textContent = pick(names[i]); }); $$('th', tb).forEach((c, i) => { c.textContent = pick(rows[0][i]); }); };
      const move = e => { const b = svg.getBoundingClientRect(); at = Math.max(0, Math.min(data.length - 1, Math.round((e.clientX - b.left - l) / (W - l - r) * (data.length - 1)))); draw(); hov.hidden = false; hov.replaceChildren(cell('b', data[at][0]), ...names.map((n, j) => cell('div', `${pick(n)}: ${data[at][j + 1]}`))); hov.style.left = Math.max(0, Math.min(W - 140, X(at) > W / 2 ? X(at) - 150 : X(at) + 12)) + 'px'; };
      svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); const clear = () => { if (at < 0) return; at = -1; hov.hidden = true; draw(); };
      // A finger leaves the chart as soon as it lifts, so a tapped value stays until the next tap elsewhere.
      svg.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') clear(); }); addEventListener('pointerdown', e => { if (!svg.contains(e.target)) clear(); });
      btn.onclick = () => { const t = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', t); btn.innerHTML = t ? B('Chart', '图表') : B('Table', '表格'); el.querySelector('.plot').hidden = t; el.querySelector('.bl-table').hidden = !t; if (!t) draw(); };
      return draw;
    },
    judge(el) {
      const checks = [B('A door', '有门'), B('Two windows', '两扇窗'), B('A chimney', '有烟囱'), B('Sun in the sky', '天上有太阳')], n = 24, r = (i, k) => { const s = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return s - Math.floor(s); }, pass = i => checks.map((_, k) => r(i + 1, k) < [.85, .7, .62, .75][k]), on = [true, true, false, false]; let sel = 1;
      const house = p => `<svg viewBox="0 0 60 46" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${p[3] ? '<circle cx="51" cy="8" r="4.5" fill="var(--pv-accent)" stroke="none"/>' : ''}${p[2] ? '<path d="M37 16V6h6v14"/>' : ''}<path d="M12 23L30 8l18 15M15 21v21h30V21"/>${p[0] ? '<path d="M26 42V30h8v12"/>' : ''}<path d="M19 25h6v6h-6z"/>${p[1] ? '<path d="M35 25h6v6h-6z"/>' : ''}</svg>`;
      el.innerHTML = `<div class="bl-checks">${checks.map(c => `<button type="button">${c} <small></small></button>`).join('')}</div><p class="bl-say" aria-live="polite"></p><div class="bl-judge"><div class="bl-houses">${Array.from({ length: n }, (_, i) => `<button type="button" aria-label="Drawing ${i + 1}">${house(pass(i))}</button>`).join('')}</div><div class="bl-verdict"></div></div>`;
      const cb = $$('.bl-checks button', el), hs = $$('.bl-houses button', el), v = el.querySelector('.bl-verdict');
      const draw = () => { const ok = i => pass(i).every((p, k) => p || !on[k]), kept = hs.filter((_, i) => ok(i)).length; cb.forEach((b, k) => { b.setAttribute('aria-pressed', on[k]); b.querySelector('small').textContent = hs.filter((_, i) => pass(i)[k]).length; }); hs.forEach((h, i) => { h.classList.toggle('kept', ok(i)); h.setAttribute('aria-pressed', i === sel); }); el.querySelector('.bl-say').textContent = isZh(el) ? `${n} 张里保留 ${kept} 张。` + (kept ? `想要 100 张合格的，大约要生成 ${Math.round(100 * n / kept)} 张。` : '') : `${kept} of ${n} kept.` + (kept ? ` For 100 good drawings you would need about ${Math.round(100 * n / kept)}.` : ''); const p = pass(sel); v.innerHTML = house(p) + `<b>${B(`Drawing ${sel + 1}: ${ok(sel) ? 'kept' : 'rejected'}`, `第 ${sel + 1} 张：${ok(sel) ? '保留' : '淘汰'}`)}</b><ul>${checks.map((c, k) => `<li class="${p[k] ? '' : 'no'}${on[k] ? '' : ' off'}">${p[k] ? '✓' : '✕'} ${c}</li>`).join('')}</ul>`; };
      cb.forEach((b, k) => b.onclick = () => { on[k] = !on[k]; draw(); }); hs.forEach((h, i) => h.onclick = () => { sel = i; draw(); }); return draw;
    },
    film(el) {
      const ch = [B('Runs', '历史记录'), B('Bottleneck', '瓶颈'), B('Resample', '重采样'), B('Same budget', '总量不变')], L = 4, T = ch.length * L, more = [B('Past runs, laid out by stage.', '按阶段排开过去的记录。'), B('The first stage few runs reach.', '第一个很少有运行到达的阶段。'), B('Late steps are drawn more often.', '更常抽到后面的步骤。'), B('Early steps make room for them.', '前面的步骤让出位置。')];
      el.innerHTML = `<canvas role="img" aria-label="Dots move through four stages; few pass the second. Dots beyond it are then copied."></canvas><div class="bl-row"><button type="button" class="pp">${B('Pause', '暂停')}</button><input type="range" min="0" max="${T}" step=".01" value="0" aria-label="Position"></div><div class="bl-chapters">${ch.map((c, i) => `<button type="button"><small>${i + 1}</small><b>${c}</b><span>${more[i]}</span><i></i></button>`).join('')}</div>`;
      const cv = el.querySelector('canvas'), g = cv.getContext('2d'), inp = el.querySelector('input'), pp = el.querySelector('.pp'), cb = $$('.bl-chapters button', el);
      const text = ['Every run starts at the first stage.', 'Few get past the second. That is the bottleneck.', 'Copy the steps after it, several times over.', 'Trim the rest, so the total stays the same.'];
      const textZh = ['每次运行都从第一阶段开始。', '很少有运行能过第二阶段，这就是瓶颈。', '把瓶颈之后的步骤多抽几遍。', '减少其余步骤，训练总量不变。'];
      const N = 60, rnd = i => { const s = Math.sin(i * 91.7) * 9999; return s - Math.floor(s); };
      const stages = i => i < 2 ? 3 : i < 5 ? 2 : i % 3 ? 1 : 0, early = [], late0 = [];
      for (let i = 0; i < N; i++) for (let s = 0; s <= stages(i); s++) (s > 1 ? late0 : early).push(i * 9 + s);
      const cutSet = new Set(early.sort((a, b) => rnd(a) - rnd(b)).slice(0, late0.length * 4)); // as many removed as copied
      let t = 0, last = 0, playing = !calm, seen = false;
      const draw = () => { const W = cv.clientWidth; if (!W) return; const H = Math.max(230, W * .46), dpr = devicePixelRatio || 1; if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const c = Math.min(3, Math.floor(t / L)), ink = css('--pv-ink'), mut = css('--pv-soft'), acc = css('--pv-accent'), rule = css('--pv-rule');
        const col = W / 4, top = 58, h = H - top - 26, b = ease((t - L) / 1.2), r3 = ease((t - 2 * L) / 1.6), r4 = ease((t - 3 * L) / 1.6), R = Math.max(2.6, W / 190);
        g.fillStyle = ink; g.font = `600 ${W < 480 ? 15 : 19}px ${css('--pv-serif')}`; g.globalAlpha = ease((t % L) / .5); g.fillText((isZh(el) ? textZh : text)[c], 2, 22, W - 4); g.globalAlpha = 1;
        g.font = `12.5px ${css('--pv-mono')}`; for (let i = 0; i < 4; i++) { if (i) { g.strokeStyle = i === 2 && b ? acc : rule; g.lineWidth = i === 2 ? 1 + 1.5 * b : 1; g.beginPath(); g.moveTo(i * col, top); g.lineTo(i * col, top + h); g.stroke(); } g.fillStyle = i > 1 && b > .5 ? acc : mut; g.textAlign = 'center'; g.fillText((isZh(el) ? '阶段 ' : 'stage ') + (i + 1), (i + .5) * col, H - 6); } g.textAlign = 'left';
        const dot = (x, y, f, al) => { g.globalAlpha = al; g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
        for (let i = 0; i < N; i++) { const end = stages(i), y = top + 10 + (h - 20) * ((i * 37 % N) + .5) / N;
          for (let s = 0; s <= end; s++) { const p = ease((t - rnd(i) * .8 - s * .65) / .6); if (!p) continue; const x = (s + .14 + .72 * rnd(i + s * 71)) * col, x0 = x - col * .5; const late = s > 1, cut = cutSet.has(i * 9 + s);
            dot(x0 + (x - x0) * p, y, late && b > .5 ? acc : mut, p * (cut ? 1 - r4 : 1));
            if (late) for (let k = 1; k < 5; k++) { const yy = top + 10 + (h - 20) * rnd(i * 13 + k * 7 + s), xx = (s + .14 + .72 * rnd(i * 5 + k * 31 + s)) * col; dot(x + (xx - x) * r3, y + (yy - y) * r3, acc, r3 ? .85 : 0); } } }
        g.globalAlpha = 1; inp.value = t; cb.forEach((x, i) => { x.setAttribute('aria-pressed', i === c); x.lastChild.style.width = (i === c ? (t % L) / L : 0) * 100 + '%'; }); };
      const tick = n => { if (playing && seen) { t = (t + Math.min(.1, (n - last) / 1000)) % T; draw(); } last = n; requestAnimationFrame(tick); };
      const play = p => { playing = p; pp.innerHTML = p ? B('Pause', '暂停') : B('Play', '播放'); }; play(playing); if (calm) t = T - .01;
      pp.onclick = () => play(!playing); inp.oninput = () => { play(false); t = Math.min(+inp.value, T - .01); draw(); }; cb.forEach((x, i) => x.onclick = () => { t = i * L; play(!calm); if (calm) t += L - .1; draw(); });
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv); requestAnimationFrame(tick); return draw;
    }
  };
  $$('[data-widget]').forEach(f => { const w = widgets[f.dataset.widget]; if (!w) { console.error('No figure named', f.dataset.widget); return; } const d = w(f.querySelector('.bl-stage'), f); redraw.push(d); new ResizeObserver(d).observe(f); d(); });
})();
