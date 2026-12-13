// VOR and ADF flight of the home page. Same geometry as the app (RadioNav in
// flight_engine, docs/FORMULAS.md section 13): flat chart, magnetic north, no
// wind, 120 kt, standard rate turn, CDI of 2 degrees per dot.
(() => {
  const root = document.querySelector('.radio');
  const t = root.dataset, $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg', K = 10; // chart units per NM
  const rad = (d) => (d * Math.PI) / 180;
  const norm = (d) => ((d % 360) + 360) % 360;
  const diff = (a, b) => { const d = norm(a - b); return d > 180 ? d - 360 : d; };
  const bearing = (a, b) => norm((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI);
  const deg = (d) => String(Math.round(d) % 360 || 360).padStart(3, '0');

  const VOR = [0, 0], NDB = [14, 4], COURSE = 90, INTERCEPT = 30;
  const START = [12 * Math.sin(rad(240)), 12 * Math.cos(rad(240))];
  const END = 17, GS = 120 / 3600, RATE = 3, SCALE = 45;
  // Start of the turn: it ends on the line (radius x (1 - cos of the turn)).
  const LEAD = (GS / rad(RATE)) * (1 - Math.cos(rad(COURSE - INTERCEPT)));

  const add = (parent, tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    parent.append(e);
    return e;
  };
  // Compass cards of the instruments and rose of the chart.
  for (const id of ['cdiCard', 'rmiCard']) {
    for (let v = 0; v < 360; v += 5) {
      const len = v % 30 === 0 ? 6 : v % 10 === 0 ? 4 : 2.2;
      add($(id), 'path', { d: `M0 -48.5v${len}`, transform: `rotate(${v})`, 'stroke-width': v % 30 ? 0.6 : 1.2 });
      if (v % 30 === 0) {
        const [x, y] = [37 * Math.sin(rad(v)), -37 * Math.cos(rad(v))];
        const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[v] || v / 10;
        add($(id), 'text', { x, y, transform: `rotate(${v} ${x} ${y})` }, String(name));
      }
    }
  }
  for (let v = 0; v < 360; v += 10) {
    add($('vorRose'), 'path', { d: `M0 -70v${v % 30 ? 4 : 8}`, transform: `rotate(${v})` });
  }

  let pos, hdg, trail, flying = false, done = false, last = 0, said = '';
  const reset = () => { pos = [...START]; hdg = INTERCEPT; trail = [pos]; done = false; };

  function step(dt) {
    const target = -pos[1] <= LEAD ? COURSE : INTERCEPT;
    const turn = diff(target, hdg), max = RATE * dt;
    hdg = Math.abs(turn) <= max ? target : norm(hdg + max * Math.sign(turn));
    pos = [pos[0] + GS * dt * Math.sin(rad(hdg)), pos[1] + GS * dt * Math.cos(rad(hdg))];
    if (pos[0] >= END) { done = true; flying = false; }
  }

  function draw() {
    const radial = bearing(VOR, pos), dist = Math.hypot(...pos);
    const off = diff(COURSE, radial), from = Math.abs(off) < 90;
    const dev = from ? off : diff(radial + 180, COURSE);
    const flag = Math.abs(Math.abs(off) - 90) <= 3 || dist < 0.5;
    const centred = !flag && Math.abs(dev) <= 2;
    const rb = norm(bearing(pos, NDB) - hdg);

    $('plane').setAttribute('transform', `translate(${pos[0] * K} ${-pos[1] * K}) rotate(${hdg})`);
    $('trail').setAttribute('points', trail.concat([pos]).map((p) => `${p[0] * K},${-p[1] * K}`).join(' '));
    const b = $('toNdb');
    b.setAttribute('x1', pos[0] * K); b.setAttribute('y1', -pos[1] * K);

    const n = $('cdiNeedle');
    n.setAttribute('transform', `translate(${Math.max(-5, Math.min(5, dev / 2)) * 5.2})`);
    n.style.stroke = flag ? '#ffffff80' : centred ? '#8cf03b' : '#ffd23b';
    $('to').style.display = !flag && !from ? '' : 'none';
    $('fr').style.display = !flag && from ? '' : 'none';
    $('offFlag').style.display = flag ? '' : 'none';
    $('rmiCard').setAttribute('transform', `rotate(${-hdg})`);
    $('rmiNeedle').setAttribute('transform', `rotate(${rb})`);

    $('rHdg').textContent = deg(hdg) + '°';
    $('rRad').textContent = deg(radial);
    $('rDme').textContent = dist.toLocaleString(document.documentElement.lang,
      { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    root.style.setProperty('--nav', flag ? '#a52a5c' : centred ? '#0b7a73' : Math.abs(dev) < 10 ? '#1f5fd0' : '#5638c9');
    const say = done ? t.end : flag ? t.over : from ? t.out
      : hdg === COURSE ? t.on : hdg !== INTERCEPT ? t.turn
      : Math.abs(dev) < 10 ? t.alive : t.pinned;
    if (say !== said) { said = say; $('say').textContent = say; }
    $('fly').textContent = flying ? t.pause : done ? t.again : t.fly;
    $('fly').dataset.icon = flying ? 'pause' : 'play';
  }

  function loop(now) {
    if (!flying) return;
    let dt = Math.min(0.05, Math.max(0, (now - last) / 1000)) * SCALE;
    last = now;
    for (; dt > 0 && flying; dt -= 0.25) step(Math.min(dt, 0.25));
    const p = trail[trail.length - 1];
    if (Math.hypot(pos[0] - p[0], pos[1] - p[1]) > 0.3) trail.push(pos);
    draw();
    requestAnimationFrame(loop);
  }
  const toggle = () => {
    if (done) reset();
    flying = !flying;
    draw();
    if (flying) { last = performance.now(); requestAnimationFrame(loop); }
  };
  $('fly').addEventListener('click', toggle);
  $('chart').addEventListener('click', toggle);
  reset(); draw();
})();
