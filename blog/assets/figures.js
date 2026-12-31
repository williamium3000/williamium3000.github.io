// Interactive figures: "::: widget name" and "::: chart line" blocks. Loaded only by posts that have one.
// Each function fills its box and returns a function that redraws it after a change of size, theme or language.
(() => {
  const { $$, B, css, isZh, redraw } = window.blog;
  const widgets = {
    // Any CSV in a "::: chart line" block. First column is x, the rest are lines.
    line(el, fig) {
      const pick = s => {
          const [en, zh] = s.split('||').map(v => v.trim());
          return isZh(el) && zh ? zh : en;
        },
        { x: xl, y: yl, rows } = JSON.parse(fig.querySelector('script').textContent),
        names = rows[0].slice(1),
        data = rows.slice(1),
        all = data.flatMap(r => r.slice(1).map(Number)),
        lo0 = Math.min(...all),
        hi0 = Math.max(...all),
        raw = (hi0 - (lo0 / hi0 < 0.3 ? 0 : lo0)) / 4,
        mag = 10 ** Math.floor(Math.log10(raw)),
        step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw),
        lo = lo0 / hi0 < 0.3 ? 0 : Math.floor(lo0 / step) * step,
        nt = Math.ceil((hi0 - lo) / step - 1e-9),
        hi = lo + nt * step;
      el.innerHTML = `<div class="bl-top-row"><div class="bl-legend"></div><button type="button" aria-pressed="false">${B('Table', '表格')}</button></div><div class="plot"><div class="bl-axis"></div><svg role="img" aria-label="${(fig.querySelector('.bl-ft .lang') || fig.querySelector('.bl-ft'))?.textContent.replace(/["&<]/g, '') || 'Chart'}"></svg><div class="bl-hover" hidden></div></div><div class="bl-table" hidden><table></table></div>`;
      const svg = el.querySelector('svg'),
        hov = el.querySelector('.bl-hover'),
        leg = el.querySelector('.bl-legend'),
        tb = el.querySelector('table'),
        btn = el.querySelector('button');
      const cell = (t, v) => {
        const c = document.createElement(t);
        c.textContent = v;
        return c;
      };
      rows.forEach((r, i) => {
        const tr = document.createElement('tr');
        r.forEach(v => tr.append(cell(i ? 'td' : 'th', v)));
        tb.append(tr);
      });
      names.forEach((n, i) => {
        const s = cell('span', n);
        s.className = 'k' + i;
        leg.append(s);
      });
      const styles = () => [
        [css('--pv-soft'), ''],
        [css('--pv-ink'), '5 4'],
        [css('--pv-accent'), ''],
      ];
      let at = -1,
        W = 600;
      const H = 280,
        l = 58,
        r = 14,
        tp = 12,
        bt = 50,
        X = i => l + ((W - l - r) * i) / (data.length - 1),
        Y = v => tp + (H - tp - bt) * (1 - (v - lo) / (hi - lo));
      const draw = () => {
        const w = svg.parentElement.clientWidth;
        if (!w) return;
        W = w;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const st = styles(),
          rule = css('--pv-rule'),
          dp = (String(+step.toPrecision(2)).split('.')[1] || '').length,
          every = Math.ceil((data.length * 56) / (W - l - r));
        svg.innerHTML =
          Array.from({ length: nt + 1 }, (_, k) => {
            const v = lo + k * step;
            return `<path d="M${l} ${Y(v)}H${W - r}" stroke="${rule}"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(dp)}</text>`;
          }).join('') +
          data
            .map((d, i) => (i % every ? '' : `<text x="${X(i)}" y="${H - 28}" text-anchor="middle"></text>`))
            .join('') +
          `<text class="xl" x="${(l + W) / 2}" y="${H - 6}" text-anchor="middle"></text>` +
          (at >= 0
            ? `<path d="M${X(at)} ${tp}V${H - bt}" stroke="${st[1][0]}" stroke-dasharray="2 3"/>`
            : '') +
          names
            .map(
              (_, j) =>
                `<path d="${data.map((d, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(+d[j + 1]).toFixed(1)}`).join('')}" fill="none" stroke="${st[j % 3][0]}" stroke-width="2.2" stroke-dasharray="${st[j % 3][1]}"/>` +
                data
                  .map(
                    (d, i) =>
                      `<circle cx="${X(i)}" cy="${Y(+d[j + 1])}" r="${i === at ? 5 : 2.6}" fill="${st[j % 3][0]}"/>`,
                  )
                  .join(''),
            )
            .join('');
        const ts = $$('text[y="' + (H - 28) + '"]', svg);
        data
          .filter((_, i) => !(i % every))
          .forEach((d, i) => {
            ts[i].textContent = d[0];
          });
        svg.querySelector('.xl').textContent = pick(xl);
        el.querySelector('.bl-axis').textContent = pick(yl);
        $$('span', leg).forEach((s, i) => {
          s.textContent = pick(names[i]);
        });
        $$('th', tb).forEach((c, i) => {
          c.textContent = pick(rows[0][i]);
        });
      };
      const move = e => {
        const b = svg.getBoundingClientRect();
        at = Math.max(
          0,
          Math.min(data.length - 1, Math.round(((e.clientX - b.left - l) / (W - l - r)) * (data.length - 1))),
        );
        draw();
        hov.hidden = false;
        hov.replaceChildren(
          cell('b', data[at][0]),
          ...names.map((n, j) => cell('div', `${pick(n)}: ${data[at][j + 1]}`)),
        );
        hov.style.left = Math.max(0, Math.min(W - 140, X(at) > W / 2 ? X(at) - 150 : X(at) + 12)) + 'px';
      };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerdown', move);
      const clear = () => {
        if (at < 0) return;
        at = -1;
        hov.hidden = true;
        draw();
      };
      // A finger leaves the chart as soon as it lifts, so a tapped value stays until the next tap elsewhere.
      svg.addEventListener('pointerleave', e => {
        if (e.pointerType !== 'touch') clear();
      });
      addEventListener('pointerdown', e => {
        if (!svg.contains(e.target)) clear();
      });
      btn.onclick = () => {
        const t = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', t);
        btn.innerHTML = t ? B('Chart', '图表') : B('Table', '表格');
        el.querySelector('.plot').hidden = t;
        el.querySelector('.bl-table').hidden = !t;
        if (!t) draw();
      };
      return draw;
    },
  };
  $$('[data-widget]').forEach(f => {
    const w = widgets[f.dataset.widget];
    if (!w) {
      console.error('No figure named', f.dataset.widget);
      return;
    }
    const d = w(f.querySelector('.bl-stage'), f);
    redraw.push(d);
    new ResizeObserver(d).observe(f);
    d();
  });
})();
