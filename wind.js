// Interactive wind tool of the home page. Same formulas as the app:
// headwind = V cos(a), crosswind = V sin(a), a = wind direction - runway heading.
(() => {
  const RWY = 320;
  const $ = (id) => document.getElementById(id);
  const dir = $('dir'), spd = $('spd'), rose = $('rose');
  const t = document.querySelector('.tool').dataset;
  const rad = (d) => (d * Math.PI) / 180;
  const unit = (d) => [Math.sin(rad(d)), -Math.cos(rad(d))];
  // Wind speed colour scale of the app (kt, rgb).
  const stops = [[0, 47, 107, 255], [8, 31, 209, 193], [15, 140, 240, 59],
    [22, 255, 210, 59], [30, 255, 122, 47], [40, 255, 47, 109]];
  const colour = (v) => {
    let i = 1;
    while (i < stops.length - 1 && v > stops[i][0]) i++;
    const a = stops[i - 1], b = stops[i];
    const k = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])));
    return `rgb(${[1, 2, 3].map((n) => Math.round(a[n] + (b[n] - a[n]) * k))})`;
  };
  const arrow = (el, x1, y1, d, len) => {
    const [ux, uy] = unit(d);
    el.style.display = len < 3 ? 'none' : '';
    el.setAttribute('d', `M${x1} ${y1}L${x1 + ux * len} ${y1 + uy * len}`);
  };

  function draw() {
    const d = +dir.value, v = +spd.value, a = rad(d - RWY);
    const head = v * Math.cos(a), cross = v * Math.sin(a);
    const h = Math.round(Math.abs(head)), x = Math.round(Math.abs(cross));
    $('dirOut').textContent = String(d || 360).padStart(3, '0') + '°';
    $('spdOut').textContent = v + ' kt';
    $('windOut').textContent = `${String(d || 360).padStart(3, '0')}°/${v}`;
    $('headOut').textContent = h;
    $('headName').textContent = head < 0 && h ? t.tail : t.head;
    $('crossOut').textContent = x;
    $('crossName').textContent = !x ? t.cross : cross > 0 ? t.right : t.left;
    document.documentElement.style.setProperty('--wind', colour(v));

    const [wx, wy] = unit(d);
    arrow($('aWind'), wx * 158, wy * 158, d + 180, v ? 92 : 0);
    // Along the runway, drawn beside it.
    const [rx, ry] = unit(RWY), [sx, sy] = unit(RWY + (cross > 0 ? -90 : 90));
    const hl = Math.abs(head) * 4.4, s = head < 0 ? -1 : 1;
    arrow($('aHead'), sx * 42 + rx * s * hl / 2, sy * 42 + ry * s * hl / 2,
      head < 0 ? RWY : RWY + 180, hl);
    // Across the runway, ending at its edge near the threshold.
    const xl = Math.abs(cross) * 2.8, from = RWY + (cross > 0 ? 90 : -90);
    const [cx, cy] = unit(from);
    arrow($('aCross'), cx * (24 + xl) - rx * 62, cy * (24 + xl) - ry * 62, from + 180, xl);
    $('aHead').style.stroke = head < 0 ? '#ffd23b' : '#8cf03b';
    $('aHead').setAttribute('marker-end', head < 0 ? 'url(#mT)' : 'url(#mH)');
    if (still) paint(0);
  }

  // Drag on the rose: the wind comes from where you point.
  let drag = false;
  const point = (e) => {
    const r = rose.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    dir.value = (Math.round((Math.atan2(x, -y) * 18) / Math.PI) * 10 + 360) % 360;
    draw();
  };
  rose.addEventListener('pointerdown', (e) => { drag = true; rose.setPointerCapture(e.pointerId); point(e); });
  rose.addEventListener('pointermove', (e) => drag && point(e));
  for (const n of ['pointerup', 'pointercancel']) rose.addEventListener(n, () => { drag = false; });
  dir.addEventListener('input', draw);
  spd.addEventListener('input', draw);

  // Wind streaks behind the hero.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.querySelector('.hero canvas'), g = cv.getContext('2d');
  let W = 0, H = 0, seen = true, last = 0;
  const bits = Array.from({ length: 70 }, () => [Math.random(), Math.random(), 0.4 + Math.random() * 0.6]);
  const size = () => {
    const k = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
    if (still) paint(0);
  };
  function paint(dt) {
    const v = +spd.value, [ux, uy] = unit(+dir.value + 180);
    g.clearRect(0, 0, W, H);
    if (!v) return;
    g.lineWidth = 1.5; g.lineCap = 'round';
    for (const b of bits) {
      const p = v * 11 * b[2], len = 10 + v * 1.5 * b[2];
      b[0] = (b[0] + (ux * p * dt) / W + 1) % 1;
      b[1] = (b[1] + (uy * p * dt) / H + 1) % 1;
      g.strokeStyle = `rgba(255,255,255,${0.24 * b[2]})`;
      g.beginPath(); g.moveTo(b[0] * W, b[1] * H);
      g.lineTo(b[0] * W - ux * len, b[1] * H - uy * len); g.stroke();
    }
  }
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (seen) paint(dt);
    requestAnimationFrame(loop);
  };
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv);
  size(); draw();
  if (!still) requestAnimationFrame(loop);
})();
