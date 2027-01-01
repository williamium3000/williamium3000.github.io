// Geisel Library as a rotating ASCII model. Every solid is a box, optionally
// sheared so that it can lean, and each character cell casts one ray.
function mountGeisel(host) {
    const COLS = 84, ROWS = 37, RAMP = '.:-=+*#%@';
    const solids = [];
    const box = (x, y0, y1, z, kind, kx = 0, kz = 0) => solids.push({ lo: [x[0], y0, z[0]], hi: [x[1], y1, z[1]], kind, kx, kz });
    const sym = w => [-w, w];
    // A floor is a square with its corners cut out: two crossed boxes.
    const floor = (w, y0, y1, kind) => { box(sym(w), y0, y1, sym(w * .7), kind); box(sym(w * .7), y0, y1, sym(w), kind); };

    box(sym(2.2), 0, .14, sym(2.2), 'ground');
    box(sym(.6), .14, 1.2, sym(.6), 'glass');
    const widths = [1.1, 1.55, 2, 1.8, 1.4, .95];
    widths.forEach((w, i) => {
        const y = 1.15 + i * .42;
        floor(w, y, y + .13, 'stone');
        if (i < widths.length - 1) floor(Math.min(w, widths[i + 1]) - .06, y + .13, y + .42, 'glass');
    });
    // The leaning piers, four to a side.
    const lean = .72;
    for (const side of [-1, 1]) for (const at of [-1.05, -.4, .4, 1.05]) {
        const r = [side * .66 - .09, side * .66 + .09], t = [at - .07, at + .07];
        box(r, .14, 1.95, t, 'stone', side * lean, 0);
        box(t, .14, 1.95, r, 'stone', 0, side * lean);
    }

    const layers = Object.fromEntries(['stone', 'glass', 'lit', 'ground'].map(kind => {
        const pre = document.createElement('pre');
        pre.className = `geisel-${kind}`;
        host.append(pre);
        return [kind, pre];
    }));

    function cast(o, d) {
        let best = Infinity, hit = null;
        for (const s of solids) {
            let near = -Infinity, far = Infinity, axis = 0;
            for (let a = 0; a < 3; a++) {
                const k = a === 0 ? s.kx : a === 2 ? s.kz : 0;
                const oa = o[a] - k * o[1], da = d[a] - k * d[1];
                let t0 = (s.lo[a] - oa) / da, t1 = (s.hi[a] - oa) / da;
                if (t0 > t1) [t0, t1] = [t1, t0];
                if (t0 > near) { near = t0; axis = a; }
                if (t1 < far) far = t1;
            }
            if (near < far && near > 0 && near < best) { best = near; hit = { s, axis }; }
        }
        return hit && { ...hit, p: o.map((v, a) => v + d[a] * best) };
    }

    function draw(yaw, height) {
        const pitch = .2, dist = 9, sin = Math.sin(yaw), cos = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
        const right = [cos, 0, -sin], fwd = [-sin * cp, -sp, -cos * cp], up = [-sin * sp, cp, -cos * sp];
        const eye = fwd.map((f, a) => -f * dist + (a === 1 ? 1.62 : 0));
        const light = [right[0] * -.75 - fwd[0] * .5, .85, right[2] * -.75 - fwd[2] * .5];
        const text = { stone: '', glass: '', lit: '', ground: '' };
        for (let j = 0; j < ROWS; j++) {
            for (let i = 0; i < COLS; i++) {
                const u = ((i + .5) / COLS - .5) * 6.5, v = (.5 - (j + .5) / ROWS) * 4.75;
                const d = fwd.map((f, a) => f * dist + right[a] * u + up[a] * v);
                const hit = cast(eye, d);
                let kind = null, ch = ' ';
                if (hit && hit.p[1] <= height) {
                    const { s, axis, p } = hit;
                    const facing = d[axis] > 0 ? -1 : 1;
                    kind = s.kind;
                    if (kind === 'stone') {
                        const lum = Math.max(0, axis === 1 ? facing * light[1] : facing * light[axis]);
                        ch = RAMP[Math.min(RAMP.length - 1, 2 + Math.floor(lum * 7))];
                    } else if (kind === 'ground') {
                        ch = axis === 1 ? '.' : ':';
                    } else {
                        const along = Math.floor(p[axis === 0 ? 2 : 0] * 4.5), level = Math.floor(p[1] / .42);
                        const n = Math.abs(Math.sin(along * 12.9 + level * 78.2 + axis * 37.7 + facing) * 43758.5) % 1;
                        if (n > .6) kind = 'lit';
                        ch = kind === 'lit' ? '#' : ':';
                    }
                }
                for (const k in text) text[k] += k === kind ? ch : ' ';
            }
            for (const k in text) text[k] += '\n';
        }
        for (const k in text) layers[k].textContent = text[k];
    }

    // It rises once, then turns slowly. Drag to turn it by hand.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let yaw = .5, last = 0, born = 0, grab = null;
    host.onpointerdown = e => { grab = e.clientX; host.setPointerCapture(e.pointerId); };
    host.onpointermove = e => { if (grab !== null) { yaw -= (e.clientX - grab) * .012; grab = e.clientX; if (still) draw(yaw, 9); } };
    host.onpointerup = host.onpointercancel = () => { grab = null; };
    if (still) return draw(yaw, 9);
    let frame = 0;
    function tick(now) {
        frame = requestAnimationFrame(tick);
        if (now - last < 50) return;
        born ||= now;
        if (grab === null) yaw += .014;
        last = now;
        draw(yaw, (now - born) / 260);
    }
    // No drawing while it is scrolled away or the web view is open.
    new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    }).observe(host);
}
