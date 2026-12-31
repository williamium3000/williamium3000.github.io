// Behaviour for blog pages: theme, language, contents, videos and figures.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], body = document.body;
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, redraw = [];
  const light = () => body.classList.contains('light-mode');
  const css = n => getComputedStyle(document.querySelector('.plain-view')).getPropertyValue(n).trim();
  const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  // Videos: one file per theme, played only while on screen.
  const setVideo = v => { const f = v.dataset.base + (light() ? '-light' : '-dark'), t = v.currentTime, was = !v.paused; v.poster = f + '.jpg'; v.src = f + '.mp4'; if (t) v.currentTime = t; if (was) v.play().catch(() => {}); };
  $$('.bl-video').forEach(v => { setVideo(v); if (!calm) new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause(), { threshold: .4 }).observe(v); });

  const themeBtn = document.getElementById('bl-theme'), label = () => { themeBtn.textContent = light() ? 'Dark' : 'Light'; };
  label(); themeBtn.onclick = () => { body.classList.toggle('light-mode'); store('preferredTheme', light() ? 'light' : 'dark'); label(); $$('.bl-video').forEach(setVideo); redraw.forEach(f => f()); };

  const setLang = l => { body.classList.toggle('zh', l === 'zh'); $$('.bl-lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l)); };
  setLang(store('blogLang') === 'zh' ? 'zh' : 'en');
  $$('.bl-lang button').forEach(b => b.onclick = () => { store('blogLang', b.dataset.lang); setLang(b.dataset.lang); });

  // The preview puts every post on one page and shows one at a time.
  const views = $$('.bl-view');
  if (views.length) { const go = () => { const id = decodeURIComponent(location.hash.slice(1)), el = id ? document.getElementById(id) : null, v = el?.closest('.bl-view') || views[0]; views.forEach(x => x.hidden = x !== v); if (el && el !== v) el.scrollIntoView(); else scrollTo(0, 0); redraw.forEach(f => f()); }; addEventListener('hashchange', go); go(); }

  const mark = () => { const hs = $$('.bl-post h2').filter(h => h.offsetParent); const cur = hs.filter(h => h.getBoundingClientRect().top < 140).pop() || hs[0]; $$('.bl-toc a').forEach(a => a.classList.toggle('on', !!cur && decodeURIComponent(a.hash.slice(1)) === cur.id)); };
  addEventListener('scroll', mark, { passive: true }); mark();

  const si = n => n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : Math.round(n / 1e6) + 'M';
  const widgets = {
    'scaling-law'(el) {
      const a = .35, A = 60, B = A * 50 ** a, E = .06, loss = (N, C) => E + A / N ** a * .1 + B / (C / 6 / N) ** a * .1;
      el.innerHTML = `<svg viewBox="0 0 640 300" role="img" aria-label="Loss against model size"></svg><div class="bl-row"><label for="bl-c">Compute</label><input id="bl-c" type="range" min="18" max="21" step=".01" value="19.5"></div><div class="bl-nums"></div>`;
      const svg = el.querySelector('svg'), inp = el.querySelector('input'), nums = el.querySelector('.bl-nums');
      const X = N => 50 + (Math.log10(N) - 7) / 3 * 570, best = C => Math.sqrt(C / 300);
      const lo = E, hi = loss(best(1e18), 1e18) * 1.35, Y = l => 255 - (l - lo) / (hi - lo) * 235;
      const path = C => { let d = '', on = false; for (let e = 7; e <= 10.001; e += .03) { const y = Y(loss(10 ** e, C)); if (y < 10) { on = false; continue; } d += `${on ? 'L' : 'M'}${X(10 ** e).toFixed(1)} ${y.toFixed(1)}`; on = true; } return d; };
      const draw = () => { const C = 10 ** +inp.value, N = best(C), D = C / 6 / N, x = X(N), y = Y(loss(N, C)), ink = css('--pv-ink'), acc = css('--pv-accent'), rule = css('--pv-rule');
        svg.innerHTML = [18, 18.75, 19.5, 20.25, 21].map(c => `<path d="${path(10 ** c)}" fill="none" stroke="${rule}" stroke-width="1.5"/>`).join('') + `<path d="M50 10V255H620" fill="none" stroke="${ink}"/><path d="${path(C)}" fill="none" stroke="${acc}" stroke-width="2.5"/><path d="M${x} ${y}V255" stroke="${acc}" stroke-dasharray="3 4"/><circle cx="${x}" cy="${y}" r="5.5" fill="${acc}"/>` + [['10M', 1e7], ['100M', 1e8], ['1B', 1e9], ['10B', 1e10]].map(([t, n]) => `<text x="${X(n)}" y="274" text-anchor="${n === 1e10 ? 'end' : 'middle'}">${t}</text>`).join('') + `<text x="335" y="294" text-anchor="middle">parameters</text><text x="60" y="20">loss</text>`;
        const e = Math.floor(+inp.value); nums.innerHTML = [[`${(C / 10 ** e).toFixed(1)}×10<sup>${e}</sup>`, 'FLOPs'], [si(N), 'best size'], [si(D), 'tokens'], [Math.round(D / N), 'tokens per parameter']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join(''); };
      inp.oninput = draw; return draw;
    },
    upsampling(el) {
      const reach = [100, 100, 2.3, .3], names = ['Search', 'List', 'Product', 'Option'], p = .0091, cells = 216;
      el.innerHTML = `<div class="bl-two"><div><p>Runs that reach it</p><div class="bl-bars">${reach.map((r, i) => `<div class="${i > 1 ? 'late' : ''}"><small>${r}%</small><i style="height:${Math.max(1.5, r)}px"></i><small>${names[i]}</small></div>`).join('')}</div></div><div><p>Sampling rate</p><div class="bl-bars rate">${names.map((n, i) => `<div class="${i > 1 ? 'late' : ''}"><small></small><i></i><small>${n}</small></div>`).join('')}</div></div></div><div class="bl-grid">${'<i></i>'.repeat(cells)}</div><div class="bl-row"><label for="bl-w">1×</label><input id="bl-w" type="range" min="1" max="8" step=".5" value="1" aria-label="Sampling rate of late steps"><span>8×</span></div><p class="bl-say" aria-live="polite" style="margin:10px 0 0"></p>`;
      const inp = el.querySelector('input'), rate = $$('.rate div', el), sq = $$('.bl-grid i', el), order = sq.map((_, i) => i * 89 % cells);
      const draw = () => { const w = +inp.value, share = p * w / (p * w + 1 - p); rate.forEach((d, i) => { const r = i > 1 ? w : 1; d.children[0].textContent = r + '×'; d.children[1].style.height = r * 13 + 'px'; }); const n = Math.round(share * cells); sq.forEach((s, i) => s.classList.toggle('on', order[i] < n)); el.querySelector('.bl-say').textContent = `At ${w}×, ${(share * 100).toFixed(1)}% of training goes to the late steps.`; };
      inp.oninput = draw; return draw;
    },
    film(el) {
      const ch = ['Runs', 'Bottleneck', 'Resample', 'Same budget'], L = 4, T = ch.length * L;
      el.innerHTML = `<canvas role="img" aria-label="Dots move through four stages; few pass the second. Dots beyond it are then copied."></canvas><div class="bl-row"><button type="button" class="pp">Pause</button><input type="range" min="0" max="${T}" step=".01" value="0" aria-label="Position"></div><div class="bl-chapters">${ch.map(c => `<button type="button">${c}</button>`).join('')}</div>`;
      const cv = el.querySelector('canvas'), g = cv.getContext('2d'), inp = el.querySelector('input'), pp = el.querySelector('.pp'), cb = $$('.bl-chapters button', el);
      const text = ['Every run starts at the first stage.', 'Few get past the second. That is the bottleneck.', 'Copy the steps after it, several times over.', 'Trim the rest, so the total stays the same.'];
      const N = 60, rnd = i => { const s = Math.sin(i * 91.7) * 9999; return s - Math.floor(s); };
      const stages = i => i < 2 ? 3 : i < 5 ? 2 : i % 3 ? 1 : 0, early = [], late0 = [];
      for (let i = 0; i < N; i++) for (let s = 0; s <= stages(i); s++) (s > 1 ? late0 : early).push(i * 9 + s);
      const cutSet = new Set(early.sort((a, b) => rnd(a) - rnd(b)).slice(0, late0.length * 4)); // as many removed as copied
      let t = 0, last = 0, playing = !calm, seen = false;
      const draw = () => { const W = cv.clientWidth; if (!W) return; const H = Math.max(230, W * .46), dpr = devicePixelRatio || 1; if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const c = Math.min(3, Math.floor(t / L)), ink = css('--pv-ink'), mut = css('--pv-soft'), acc = css('--pv-accent'), rule = css('--pv-rule');
        const col = W / 4, top = 58, h = H - top - 26, b = ease((t - L) / 1.2), r3 = ease((t - 2 * L) / 1.6), r4 = ease((t - 3 * L) / 1.6), R = Math.max(2.6, W / 190);
        g.fillStyle = ink; g.font = `600 ${W < 480 ? 15 : 19}px ${css('--pv-serif')}`; g.globalAlpha = ease((t % L) / .5); g.fillText(text[c], 2, 22); g.globalAlpha = 1;
        g.font = `12.5px ${css('--pv-mono')}`; for (let i = 0; i < 4; i++) { if (i) { g.strokeStyle = i === 2 && b ? acc : rule; g.lineWidth = i === 2 ? 1 + 1.5 * b : 1; g.beginPath(); g.moveTo(i * col, top); g.lineTo(i * col, top + h); g.stroke(); } g.fillStyle = i > 1 && b > .5 ? acc : mut; g.textAlign = 'center'; g.fillText('stage ' + (i + 1), (i + .5) * col, H - 6); } g.textAlign = 'left';
        const dot = (x, y, f, al) => { g.globalAlpha = al; g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
        for (let i = 0; i < N; i++) { const end = stages(i), y = top + 10 + (h - 20) * ((i * 37 % N) + .5) / N;
          for (let s = 0; s <= end; s++) { const p = ease((t - rnd(i) * .8 - s * .65) / .6); if (!p) continue; const x = (s + .14 + .72 * rnd(i + s * 71)) * col, x0 = x - col * .5; const late = s > 1, cut = cutSet.has(i * 9 + s);
            dot(x0 + (x - x0) * p, y, late && b > .5 ? acc : mut, p * (cut ? 1 - r4 : 1));
            if (late) for (let k = 1; k < 5; k++) { const yy = top + 10 + (h - 20) * rnd(i * 13 + k * 7 + s), xx = (s + .14 + .72 * rnd(i * 5 + k * 31 + s)) * col; dot(x + (xx - x) * r3, y + (yy - y) * r3, acc, r3 ? .85 : 0); } } }
        g.globalAlpha = 1; inp.value = t; cb.forEach((x, i) => x.setAttribute('aria-pressed', i === c)); };
      const tick = n => { if (playing && seen) { t = (t + Math.min(.1, (n - last) / 1000)) % T; draw(); } last = n; requestAnimationFrame(tick); };
      const play = p => { playing = p; pp.textContent = p ? 'Pause' : 'Play'; }; play(playing); if (calm) t = T - .01;
      pp.onclick = () => play(!playing); inp.oninput = () => { play(false); t = Math.min(+inp.value, T - .01); draw(); }; cb.forEach((x, i) => x.onclick = () => { t = i * L; play(!calm); if (calm) t += L - .1; draw(); });
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv); requestAnimationFrame(tick); return draw;
    }
  };
  $$('[data-widget]').forEach(f => { const w = widgets[f.dataset.widget]; if (!w) { console.error('No figure named', f.dataset.widget); return; } const d = w(f.querySelector('.bl-stage')); redraw.push(d); new ResizeObserver(d).observe(f); d(); });
})();
