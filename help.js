// Interactive help: one small demo per tool. The numbers come from calc.js,
// which gives the same results as the app; the drawings are simplified.
(() => {
  const C = WDCalc, es = document.documentElement.lang === 'es';
  const L = (en, sp) => (es ? sp : en);
  const { sin, cos, abs, min, max, round, floor, PI, sqrt, atan2, log10, pow } = Math, R = PI / 180;
  const nf = (v, d = 0) => (abs(v) < 0.5 * pow(10, -d) ? 0 : v).toLocaleString(es ? 'es' : 'en', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
  const deg3 = (v) => String(round(C.norm(v)) % 360 || 360).padStart(3, '0') + '°';
  const hm = (m) => `${floor(round(m) / 60)}:${String(round(m) % 60).padStart(2, '0')}`;
  const ms = (m) => `${floor(round(m * 60) / 60)}:${String(round(m * 60) % 60).padStart(2, '0')}`;
  const signed = (v, d = 0) => (v > 0 ? '+' : '') + nf(v, d);
  const u = (unit, d = 0) => (v) => `${nf(v, d)} ${unit}`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Colour scales of the app.
  const BLUE = [47, 107, 255], TEAL = [31, 209, 193], LIME = [140, 240, 59], YEL = [255, 210, 59], ORA = [255, 122, 47], PINK = [255, 47, 109], VIO = [122, 92, 255];
  const GREEN = [47, 203, 106], RED = [255, 59, 78], MAG = [209, 60, 255];
  const scale = (...st) => (v) => {
    if (v <= st[0][0]) return st[0][1];
    for (let i = 1; i < st.length; i++) if (v <= st[i][0]) { const [a, c] = st[i - 1], [b, d] = st[i], k = (v - a) / (b - a); return c.map((x, n) => round(x + (d[n] - x) * k)); }
    return st[st.length - 1][1];
  };
  const css = (c, a = 1) => `rgba(${c.join()},${a})`;
  const daCol = scale([0, BLUE], [2000, TEAL], [4000, LIME], [6000, YEL], [8000, ORA], [10000, PINK]);
  const windCol = scale([0, BLUE], [8, TEAL], [15, LIME], [22, YEL], [30, ORA], [40, PINK], [55, VIO]);
  const devCol = scale([-30, VIO], [-15, BLUE], [0, TEAL], [10, YEL], [20, ORA], [30, PINK]);
  const catCol = { VFR: GREEN, MVFR: BLUE, IFR: RED, LIFR: MAG };
  const W = '#fff', cW = '#ffd23b', cH = '#4fe3ff', cG = '#8cf03b', cO = '#ff9a3c', cP = '#ff5c8a';

  // SVG helpers.
  const p1 = (v) => round(v * 10) / 10;
  const T = (x, y, s, o = {}) => `<text x="${p1(x)}" y="${p1(y)}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 12}"${o.c ? ` style="fill:${o.c}"` : ''}${o.r ? ` transform="rotate(${o.r} ${p1(x)} ${p1(y)})"` : ''}>${s}</text>`;
  const Ln = (x1, y1, x2, y2, c = W, w = 2, d = '') => `<line x1="${p1(x1)}" y1="${p1(y1)}" x2="${p1(x2)}" y2="${p1(y2)}" stroke="${c}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''} stroke-linecap="round"/>`;
  const Rc = (x, y, w, h, c, r = 0, x2 = '') => `<rect x="${p1(x)}" y="${p1(y)}" width="${p1(max(0, w))}" height="${p1(max(0, h))}" rx="${r}" fill="${c}" ${x2}/>`;
  const Ci = (x, y, r, c = 'none', x2 = '') => `<circle cx="${p1(x)}" cy="${p1(y)}" r="${p1(r)}" fill="${c}" ${x2}/>`;
  const Pl = (pts, c, w = 2, d = '', fill = 'none') => `<polyline points="${pts.map((p) => p1(p[0]) + ',' + p1(p[1])).join(' ')}" fill="${fill}" stroke="${c}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>`;
  const Pg = (pts, fill, c = 'none', w = 1) => `<polygon points="${pts.map((p) => p1(p[0]) + ',' + p1(p[1])).join(' ')}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const Ar = (x1, y1, x2, y2, c = W, w = 4) => {
    const l = Math.hypot(x2 - x1, y2 - y1); if (l < 2) return '';
    const ux = (x2 - x1) / l, uy = (y2 - y1) / l, h = min(l, w * 3), bx = x2 - ux * h, by = y2 - uy * h, k = h * 0.55;
    return (l > h ? Ln(x1, y1, bx, by, c, w) : '') + Pg([[x2, y2], [bx - uy * k, by + ux * k], [bx + uy * k, by - ux * k]], c);
  };
  const Plane = (x, y, h, k = 1, c = W) => `<path transform="translate(${p1(x)} ${p1(y)}) rotate(${p1(h)}) scale(${k})" d="M0 -12Q1.4 -10 1.4 -4.2L12 -.6V1.4L1.4 .3L1.1 7.4L4.8 9.6V11L0 10.2L-4.8 11V9.6L-1.1 7.4L-1.4 .3L-12 1.4V-.6L-1.4 -4.2Q-1.4 -10 0 -12z" fill="${c}"/>`;
  const U = (d) => [sin(d * R), -cos(d * R)];
  const Ticks = (cx, cy, r, step = 30, len = 6) => { let s = ''; for (let a = 0; a < 360; a += step) { const [x, y] = U(a); s += Ln(cx + x * r, cy + y * r, cx + x * (r - len), cy + y * (r - len), '#ffffff99', 1.2); } return s; };
  const Rose = (cx, cy, r) => Ci(cx, cy, r, '#0a102055', 'stroke="#ffffff99"') + Ticks(cx, cy, r) + [['N', 0], ['E', 90], ['S', 180], [L('W', 'O'), 270]].map(([t, a]) => { const [x, y] = U(a); return T(cx + x * (r - 15), cy + y * (r - 15), t, { s: 12 }); }).join('');
  const Tag = (x, y, s, c = '#0b1220cc', f = W, size = 12) => { const w = s.length * size * 0.56 + 14; return Rc(x - w / 2, y - size * 0.85, w, size * 1.7, c, 8) + T(x, y, s, { c: f, s: size }); };
  let gid = 0;
  // Horizontal colour scale with labelled markers [value, name, above?].
  const Bar = (y, lo, hi, col, marks, fmt, ticks) => {
    const X = (v) => 20 + (min(hi, max(lo, v)) - lo) / (hi - lo) * 320, id = 'g' + ++gid;
    let s = `<defs><linearGradient id="${id}">` + Array.from({ length: 11 }, (_, i) => `<stop offset="${i * 10}%" stop-color="${css(col(lo + (hi - lo) * i / 10))}"/>`).join('') + `</linearGradient></defs>` + Rc(20, y, 320, 12, `url(#${id})`, 6);
    s += ticks.map((v) => T(X(v), y + 28, fmt(v), { s: 11 })).join('');
    return s + marks.map(([v, n, up = 1]) => Rc(X(v) - 3, y - 6, 6, 24, W, 3, 'stroke="#0b1220"') + T(min(320, max(40, X(v))), up ? y - 17 : y + 44, n, { s: 13 })).join('');
  };

  // Controls: a slider or a row of options.
  const S = (key, label, lo, hi, step, fmt, when) => ({ key, label, lo, hi, step, fmt, when });
  const O = (key, label, opts, when) => ({ key, label, opts, when });
  const ft = u('ft'), kt = u('kt'), nm = u('NM'), dC = u('°C'), mn = u('min'), lt = u('L'), kg = u('kg'), hpa = (v) => `${v} hPa`;
  const tElev = L('Aerodrome elevation', 'Elevación del aeródromo'), tOat = L('Temperature (OAT)', 'Temperatura (OAT)'), tPa = L('Pressure altitude', 'Altitud de presión');
  const tTas = L('True airspeed (TAS)', 'Velocidad verdadera (TAS)'), tGs = L('Ground speed', 'Velocidad respecto al suelo'), tWd = L('Wind from', 'Viento desde'), tWs = L('Wind speed', 'Velocidad del viento');
  const left = L('left', 'izquierda'), right = L('right', 'derecha');
  const lr = (v) => (v < 0 ? left : right);
  const D = {};

  /* ---------- Home ---------- */
  D.basics = {
    s: { n: 0 },
    v: ({ n }) => {
      const spots = [
        [26, 24, L('Colour', 'El color'), L('The background is part of the answer. Here it goes from blue (easy) to pink (demanding).', 'El fondo es parte del resultado. Aquí va del azul (fácil) al rosa (exigente).')],
        [50, 11.5, L('The result', 'El resultado'), L('The big number. The sentence below says what it means.', 'El número grande. La frase de debajo dice qué significa.')],
        [50, 69, L('Sliders', 'Los deslizadores'), L('Move them and everything changes as you drag. There is no “calculate” button.', 'Muévelos y todo cambia mientras arrastras. No hay botón de calcular.')],
        [82, 63.6, L('The pencil', 'El lápiz'), L('Tap the number to type the exact value. Comma and point both work.', 'Toca el número para escribir el valor exacto. Vale con coma o con punto.')],
        [50, 59.2, L('The handle', 'El asa'), L('Folds the panel away so you see the whole drawing. Tap it again to bring the panel back.', 'Pliega el panel para ver el dibujo entero. Tócala otra vez y vuelve.')],
        [45, 88.8, L('Rule of thumb', 'La regla práctica'), L('The mental calculation pilots use, with its error next to it. It is never mixed with the exact result.', 'El cálculo mental que se usa en vuelo, con su error al lado. Nunca se mezcla con el resultado exacto.')],
        [89, 3.8, L('The Σ button', 'El botón Σ'), L('Opens the formula with your numbers, its source and its limits.', 'Abre la fórmula con tus números, su fuente y sus límites.')],
      ];
      return {
        cap: L('Tap the points', 'Toca los puntos'), big: spots[n][2], word: 1, say: spots[n][3], col: [BLUE, LIME, BLUE, TEAL, VIO, ORA, YEL][n],
        html: `<div class="spots"><img src="${IMG}density-altitude.jpg" width="618" height="1200" alt="">${spots.map((p, i) => `<button type="button" data-act="${i}" aria-pressed="${i === n}" aria-label="${p[2]}" style="left:${p[0]}%;top:${p[1]}%">${i + 1}</button>`).join('')}</div>`,
      };
    },
    act: (s, a) => { s.n = +a; },
  };
  D.home = {
    s: { ceil: 6000, vis: 10, hour: 14 },
    c: [S('ceil', L('Cloud ceiling', 'Techo de nubes'), 200, 6000, 100, (v) => (v >= 6000 ? L('no ceiling', 'sin techo') : ft(v))), S('vis', L('Visibility', 'Visibilidad'), 0.4, 10, 0.2, (v) => (v >= 10 ? L('10 km or more', '10 km o más') : `${nf(v, 1)} km`)), S('hour', L('Time (UTC)', 'Hora (UTC)'), 0, 23.5, 0.5, (v) => hm(v * 60) + 'Z')],
    v: ({ ceil, vis, hour }) => {
      const cl = ceil >= 6000 ? null : ceil, cat = C.category(cl, vis >= 10 ? 7 : vis / 1.609344), rise = 7.6, set = 16.9;
      const y = 175 - min(6000, ceil) / 6000 * 150, haze = 1 - vis / 10, X = (h) => 20 + h / 24 * 320;
      const next = hour < rise ? [L('Sunrise', 'Orto'), rise] : hour < set ? [L('Sunset', 'Ocaso'), set] : [L('Sunrise', 'Orto'), rise + 24];
      let s = '';
      if (cl) for (let i = 0; i < 7; i++) s += `<g transform="translate(${12 + i * 55} ${p1(y)})" fill="#ffffffd9">${Ci(14, 0, 13, 'inherit')}${Ci(32, -6, 17, 'inherit')}${Ci(50, 1, 12, 'inherit')}${Rc(8, 0, 48, 13, 'inherit', 7)}</g>`;
      s += Rc(0, 178, 360, 4, '#ffffff99') + Pg([[120, 178], [128, 150], [136, 150], [144, 178]], '#0b1220aa') + Rc(122, 138, 20, 14, '#0b1220aa', 3) + Plane(230, 172, 90, 0.9);
      s += Rc(0, 0, 360, 182, `rgba(235,240,248,${haze * 0.75})`);
      s += Rc(20, 200, 320, 8, '#0b122099', 4) + Rc(X(rise - 0.5), 200, X(set + 0.5) - X(rise - 0.5), 8, '#ff7a2f', 4) + Rc(X(rise), 200, X(set) - X(rise), 8, '#ffd23b', 4) + Ci(X(hour), 204, 8, W, 'stroke="#0b1220" stroke-width="2"');
      return {
        cap: L('My airfield', 'Mi aeródromo'), big: cat, word: 1, col: catCol[cat], vb: '0 0 360 216', pic: s,
        say: { VFR: L('Good ceiling and visibility.', 'Buen techo y buena visibilidad.'), MVFR: L('Marginal: ceiling from 1,000 to 3,000 ft or visibility from 3 to 5 miles.', 'Marginal: techo de 1.000 a 3.000 ft o visibilidad de 3 a 5 millas.'), IFR: L('Instrument weather: ceiling under 1,000 ft or visibility under 3 miles.', 'Condiciones de instrumentos: techo por debajo de 1.000 ft o visibilidad de menos de 3 millas.'), LIFR: L('Very low: ceiling under 500 ft or visibility under 1 mile.', 'Muy bajo: techo por debajo de 500 ft o visibilidad de menos de 1 milla.') }[cat],
        pills: [[next[0], L('in ', 'en ') + hm((next[1] - hour) * 60)], [L('Phase', 'Fase'), hour >= rise && hour < set ? L('Day', 'Día') : hour >= rise - 0.5 && hour < set + 0.5 ? L('Twilight', 'Crepúsculo') : L('Night', 'Noche')]],
      };
    },
  };
  const QT = [['DA', ORA, PINK], ['PA', TEAL, BLUE], ['XW', LIME, TEAL], ['WCA', [79, 227, 255], VIO], ['HOLD', ORA, VIO], ['WX', GREEN, BLUE], ['W&amp;B', VIO, PINK], ['VOR', TEAL, BLUE], ['SUN', YEL, VIO], ['RDR', [0, 163, 224], ORA]];
  D['quick-tools'] = {
    s: { on: [0, 1, 2] },
    v: ({ on }) => ({
      cap: L('On your home screen', 'En tu inicio'), big: `${on.length}/6`, col: VIO,
      say: on.length >= 6 ? L('Home is full. Tap one above to take it off.', 'El inicio está lleno. Toca una de arriba para quitarla.') : L('Tap a tool below to add it, or one above to remove it.', 'Toca una herramienta de abajo para ponerla, o una de arriba para quitarla.'),
      html: `<div class="qt">${on.map((i) => `<button type="button" data-act="-${i}" style="--a:${css(QT[i][1])};--b:${css(QT[i][2])}">${QT[i][0]}</button>`).join('')}${on.length < 6 ? `<span>+ ${L('Add', 'Añadir')}</span>` : ''}</div><div class="qt low">${QT.map((q, i) => (on.includes(i) ? '' : `<button type="button" data-act="+${i}" ${on.length > 5 ? 'disabled' : ''} style="--a:${css(q[1])};--b:${css(q[2])}">${q[0]}</button>`)).join('')}</div>`,
    }),
    act: (s, a) => { const i = +a.slice(1); s.on = a[0] === '-' ? s.on.filter((x) => x !== i) : s.on.concat(i); },
  };
  D['night-mode'] = {
    s: { on: 0 }, c: [O('on', L('Moon in the top bar', 'Luna de la barra de arriba'), [[0, L('Off', 'Apagada')], [1, L('On', 'Encendida')]])],
    v: ({ on }) => ({
      cap: L('Night mode', 'Modo noche'), big: on ? L('On', 'Activado') : L('Off', 'Apagado'), word: 1, col: GREEN, dim: on,
      say: on ? L('Same colours, turned down. Green is still green.', 'Los mismos colores, más bajos. El verde sigue siendo verde.') : L('Full colour, for daylight.', 'Todo el color, para el día.'),
      html: `<div class="pair"><img src="${IMG}${on ? 'night-mode' : 'home'}.jpg" width="618" height="1200" alt=""></div>`,
    }),
  };

  /* ---------- Calc ---------- */
  const elevC = S('elev', tElev, 0, 8000, 100, ft), qnhC = S('qnh', 'QNH', 970, 1045, 1, hpa), oatC = S('oat', tOat, -20, 45, 1, dC);
  D['pressure-altitude'] = {
    s: { elev: 2000, qnh: 1009 }, c: [elevC, qnhC],
    v: ({ elev, qnh }) => {
      const pa = C.paOf(elev, qnh), d = pa - elev, Y = (v) => 180 - (v + 1500) / 11500 * 165;
      return {
        cap: tPa, big: nf(pa), unit: 'ft', col: scale([970, VIO], [1000, BLUE], [1013, TEAL], [1030, YEL], [1045, ORA])(qnh),
        say: abs(d) < 14 ? L('Standard pressure: it matches the elevation.', 'Presión estándar: coincide con la elevación.') : d > 0 ? L('Low pressure: an altimeter on 1013 reads higher than the field.', 'Presión baja: un altímetro en 1013 marca más que el campo.') : L('High pressure: an altimeter on 1013 reads lower than the field.', 'Presión alta: un altímetro en 1013 marca menos que el campo.'),
        pills: [[L('QNH correction', 'Corrección por QNH'), signed(d) + ' ft'], [L('Rule of thumb', 'Regla práctica'), ft(elev + (29.92 - qnh / 33.8639) * 1000)]],
        vb: '0 0 360 190', pic: Pg([[0, 190], [0, Y(elev) + 14], [60, Y(elev)], [200, Y(elev)], [260, Y(elev) + 26], [360, Y(elev) + 40], [360, 190]], '#0b122066') + Ln(70, Y(elev), 190, Y(elev), W, 4) + T(130, Y(elev) - 12, L('field', 'campo') + ' ' + ft(elev)) + Ln(200, Y(pa), 345, Y(pa), cW, 3, '7 7') + T(275, Y(pa) - 11, '1013 → ' + ft(pa), { c: cW }),
      };
    },
  };
  D['density-altitude'] = {
    s: { elev: 2000, qnh: 1013, oat: 11 }, c: [elevC, qnhC, oatC],
    v: ({ elev, qnh, oat }) => {
      const pa = C.paOf(elev, qnh), d = C.density(pa, oat);
      return {
        cap: L('Density altitude', 'Altitud de densidad'), big: nf(d.da), unit: 'ft', col: daCol(d.da), say: L(`Your aircraft performs as if it were at ${ft(d.da)}.`, `Tu avión rinde como si estuviera a ${ft(d.da)}.`),
        pills: [[tPa, ft(pa)], [L('ISA deviation', 'Desviación ISA'), signed(d.dev, 1) + ' °C'], [L('Air density', 'Densidad del aire'), nf(d.ratio * 100, 1) + ' %'], [L('Rule of thumb', 'Regla práctica'), ft(d.rule)]],
        vb: '0 0 360 95', pic: Bar(38, 0, 10000, daCol, [[elev, L('Field', 'Campo'), 0], [d.da, 'DA']], (v) => (v ? v / 1000 + 'k' : '0'), [0, 2000, 4000, 6000, 8000, 10000]),
      };
    },
  };
  const RoseWind = (cx, cy, r, wd, ws) => { const [x, y] = U(wd); return ws ? Ar(cx + x * (r + 4), cy + y * (r + 4), cx + x * (r - 14 - ws), cy + y * (r - 14 - ws), W, 5) : ''; };
  D['wind-components'] = {
    s: { rwy: 320, wd: 350, ws: 18 }, c: [S('rwy', L('Runway heading', 'Rumbo de pista'), 10, 360, 10, (v) => `RWY ${String(v / 10).padStart(2, '0')}`), S('wd', tWd, 10, 360, 10, deg3), S('ws', tWs, 0, 45, 1, kt)],
    v: ({ rwy, wd, ws }) => {
      const w = C.wind(rwy, wd, ws), x = abs(w.cross), [rx, ry] = U(rwy), [sx, sy] = U(rwy + (w.cross > 0 ? 90 : -90)), n = String(rwy / 10).padStart(2, '0'), o = String((rwy / 10 + 18 - 1) % 36 + 1).padStart(2, '0');
      const cx = 180, cy = 118, h = w.head;
      return {
        cap: L('Crosswind', 'Viento cruzado'), big: nf(x), unit: 'kt', col: windCol(ws),
        say: !ws ? L('Calm.', 'En calma.') : h < -0.5 ? L(`Tailwind on this runway: the other end, ${o}, has it on the nose.`, `Con esta pista tienes viento en cola: por la ${o} lo tendrías de cara.`) : x < 0.5 ? L('Straight down the runway.', 'Justo alineado con la pista.') : L(`From the ${lr(w.cross)}. Compare it with the limit in your POH.`, `Por la ${lr(w.cross)}. Compáralo con el límite de tu POH.`),
        pills: [[h < -0.5 ? L('Tailwind', 'De cola') : L('Headwind', 'De cara'), kt(abs(h))], [L('Angle', 'Ángulo'), nf(abs(C.diff(wd, rwy))) + '°']],
        vb: '0 0 360 236', drag: 'wd', cx, cy,
        pic: Rose(cx, cy, 108) + `<g transform="rotate(${rwy} ${cx} ${cy})">${Rc(cx - 13, cy - 70, 26, 140, '#12171f', 3, 'stroke="#ffffff66"')}${Ln(cx, cy - 52, cx, cy + 52, W, 2, '9 9')}</g>` + T(cx - rx * 82, cy - ry * 82, n) + T(cx + rx * 82, cy + ry * 82, o)
          + (abs(h) > 0.5 ? Ar(cx - sx * 30 + rx * h * 1.5, cy - sy * 30 + ry * h * 1.5, cx - sx * 30 - rx * h * 1.5, cy - sy * 30 - ry * h * 1.5, h < 0 ? cW : cG, 5) : '') + (x > 0.5 ? Ar(cx + sx * (18 + x * 2.2), cy + sy * (18 + x * 2.2), cx + sx * 17, cy + sy * 17, cO, 5) : '') + RoseWind(cx, cy, 104, wd, ws),
      };
    },
  };
  const Triangle = (t, course, tas, wd, ws, cx = 180, cy = 118) => {
    // Air vector, wind and ground vector, centred on the rose.
    const k = 150 / max(tas, t.gs), g = U(course), a = U(t.heading), w = U(wd + 180), ox = cx - g[0] * t.gs * k / 2, oy = cy - g[1] * t.gs * k / 2;
    const ax = ox + a[0] * tas * k, ay = oy + a[1] * tas * k, bx = ax + w[0] * ws * k, by = ay + w[1] * ws * k;
    return Ar(ox, oy, bx, by, cW, 4) + Ar(ox, oy, ax, ay, cH, 4) + (ws ? Ar(ax, ay, bx, by, W, 4) : '') + Plane(ox + (ax - ox) * 0.45, oy + (ay - oy) * 0.45, t.heading, 1);
  };
  const Key = (y, items) => items.map(([c, s], i) => { const x = 60 + i * 120; return Rc(x - 46, y - 2, 14, 4, c, 2) + T(x - 26, y, s, { a: 'start', s: 11 }); }).join('');
  D['wind-triangle'] = {
    s: { course: 45, tas: 110, wd: 300, ws: 20 }, c: [S('course', L('True course', 'Rumbo de la ruta (verdadero)'), 0, 355, 5, deg3), S('tas', tTas, 70, 200, 5, kt), S('wd', tWd, 0, 355, 5, deg3), S('ws', tWs, 0, 45, 1, kt)],
    v: ({ course, tas, wd, ws }) => {
      const t = C.triangle(course, tas, wd, ws);
      return {
        cap: L('Heading to fly', 'Rumbo a volar'), big: deg3(t.heading), col: windCol(ws), say: abs(t.wca) < 0.5 ? L('No correction needed.', 'No hace falta corregir.') : L(`Point the nose ${nf(abs(t.wca))}° ${lr(t.wca)} of the course.`, `Apunta el morro ${nf(abs(t.wca))}° a la ${lr(t.wca)} de la ruta.`),
        pills: [[tGs, kt(t.gs)], [L('Correction', 'Corrección'), nf(abs(t.wca), 1) + '° ' + (abs(t.wca) < 0.05 ? '' : lr(t.wca))], [t.head < 0 ? L('Tailwind', 'De cola') : L('Headwind', 'De cara'), kt(abs(t.head))]],
        vb: '0 0 360 258', drag: 'wd', cx: 180, cy: 118, pic: Rose(180, 118, 108) + Triangle(t, course, tas, wd, ws) + Key(248, [[cH, L('air', 'aire')], [W, L('wind', 'viento')], [cW, L('ground', 'suelo')]]),
      };
    },
  };
  const ew = (v) => (v ? nf(abs(v)) + '° ' + (v > 0 ? 'E' : 'W') : '0°');
  D.heading = {
    s: { tt: 45, tas: 110, wd: 300, ws: 20, vr: -2, dev: 1 }, c: [S('tt', L('Desired true track', 'Derrota verdadera deseada'), 0, 355, 5, deg3), S('wd', tWd, 0, 355, 5, deg3), S('ws', tWs, 0, 45, 1, kt), S('vr', L('Variation (+E / −W)', 'Declinación (+E / −W)'), -20, 20, 1, ew), S('dev', L('Compass deviation', 'Desvío de brújula'), -5, 5, 1, ew)],
    v: ({ tt, tas, wd, ws, vr, dev }) => {
      const t = C.triangle(tt, tas, wd, ws), th = t.heading, mh = C.norm(th - vr), ch = C.norm(mh - dev), cells = [['TT', deg3(tt), cW], ['WCA', signed(t.wca) + '°', W], ['TH', deg3(th), W], ['VAR', ew(vr), cH], ['MH', deg3(mh), cH], ['DEV', ew(dev), cO], ['CH', deg3(ch), cO]];
      return {
        cap: L('Compass heading to fly', 'Rumbo de brújula a volar'), big: deg3(ch), col: VIO, say: L(`Steer ${deg3(ch)} on the compass to make good ${deg3(tt)} true.`, `Pon ${deg3(ch)} en la brújula para seguir ${deg3(tt)} verdaderos.`),
        vb: '0 0 360 270', pic: cells.map(([a, b, c], i) => Rc(4 + i * 51, 0, 46, 38, '#0b122066', 8) + T(27 + i * 51, 11, a, { s: 10 }) + T(27 + i * 51, 27, b, { s: 13, c })).join('') + Rose(180, 158, 100)
          + [[tt, cW, 'TT', 88], [mh, cH, 'MH', 62], [ch, cO, 'CH', 40]].map(([a, c, , l]) => { const [x, y] = U(a); return Ar(180, 158, 180 + x * l, 158 + y * l, c, 4); }).join('') + (() => { const [x, y] = U(vr); return Ln(180, 158, 180 + x * 98, 158 + y * 98, cH, 1.5, '3 5') + T(180 + x * 110, 158 + y * 109, 'NM', { c: cH, s: 11 }); })() + RoseWind(180, 158, 96, wd, min(ws, 20)),
      };
    },
  };
  D.isa = {
    s: { alt: 5000, oat: 15 }, c: [S('alt', tPa, 0, 36000, 500, ft), S('oat', tOat, -60, 45, 1, dC)],
    v: ({ alt, oat }) => {
      const t = C.isaT(alt), dev = oat - t, X = (c) => 60 + (c + 60) / 105 * 280, Y = (h) => 180 - h / 36000 * 165;
      return {
        cap: L('ISA deviation', 'Desviación ISA'), big: signed(dev), unit: '°C', col: devCol(dev), say: abs(dev) < 1 ? L('A standard day at this altitude.', 'Un día estándar a esta altitud.') : dev > 0 ? L('Warmer than standard: thinner air, less performance.', 'Más calor que el estándar: aire menos denso, menos rendimiento.') : L('Colder than standard: denser air, better performance.', 'Más frío que el estándar: aire más denso, mejor rendimiento.'),
        pills: [[L('ISA temperature', 'Temperatura ISA'), nf(t, 1) + ' °C'], [L('Pressure', 'Presión'), nf(C.isaP(alt), 1) + ' hPa'], [L('Air density', 'Densidad'), nf(C.density(alt, oat).ratio * 100, 1) + ' %']],
        vb: '0 0 360 205', pic: [0, 10000, 20000, 30000].map((h) => Ln(60, Y(h), 340, Y(h), '#ffffff33', 1) + T(52, Y(h), h / 1000 + 'k', { a: 'end', s: 11 })).join('') + [-40, -20, 0, 20, 40].map((c) => T(X(c), 196, c + '°', { s: 11 })).join('') + Ln(X(15), Y(0), X(C.isaT(36000)), Y(36000), W, 3) + T(X(C.isaT(30000)) + 22, Y(30000), 'ISA') + Ln(X(t), Y(alt), X(oat), Y(alt), cW, 3, '5 6') + Ci(X(t), Y(alt), 4, W) + Ci(X(oat), Y(alt), 7, cW, 'stroke="#0b1220" stroke-width="2"'),
      };
    },
  };
  D.airspeed = {
    s: { cas: 120, alt: 8000, oat: 0 }, c: [S('cas', L('Calibrated airspeed (CAS)', 'Velocidad calibrada (CAS)'), 60, 300, 5, kt), S('alt', tPa, 0, 30000, 500, ft), S('oat', tOat, -55, 45, 1, dC)],
    v: ({ cas, alt, oat }) => {
      const r = C.airspeed(cas, alt, oat), top = max(r.tas, cas) * 1.05, d = r.tas - cas, row = (y, n, v, c) => T(50, y, n, { a: 'end' }) + Rc(60, y - 7, v / top * 220, 14, c, 7) + T(60 + v / top * 220 + 8, y, kt(v), { a: 'start', s: 13 });
      return {
        cap: L('True airspeed', 'Velocidad verdadera'), big: nf(r.tas), unit: 'kt', col: scale([0, TEAL], [0.25, LIME], [0.5, YEL], [0.8, ORA], [1, PINK])(r.mach), say: abs(d) < 1 ? L('Practically the same as the indicator here.', 'Aquí es casi lo mismo que marca el anemómetro.') : d > 0 ? L(`You fly ${nf(d)} kt faster than the indicator shows.`, `Vuelas ${nf(d)} kt más rápido de lo que marca el anemómetro.`) : L(`You fly ${nf(-d)} kt slower than the indicator shows.`, `Vuelas ${nf(-d)} kt más despacio de lo que marca el anemómetro.`),
        pills: [['Mach', nf(r.mach, 3)], [L('Speed of sound', 'Velocidad del sonido'), kt(r.a)], [L('Rule of thumb', 'Regla práctica'), kt(r.rule)]], vb: '0 0 360 100', pic: row(18, 'CAS', cas, W) + row(50, 'EAS', r.eas, '#ffffff99') + row(82, 'TAS', r.tas, cW),
      };
    },
  };
  const Fuel = (parts, cap, y = 14) => { let x = 20, s = Rc(18, y - 2, 324, 44, '#0b122066', 12, 'stroke="#fff" stroke-width="2"'); for (const [v, c] of parts) { const w = v / cap * 316; if (w > 0.4) { s += Rc(x + 2, y + 2, w - 2, 36, c, 7); x += w; } } return s; };
  const Legend = (y, items) => { const w = 340 / items.length; return items.map(([c, a, b], i) => Rc(14 + i * w, y - 5, 10, 10, c, 3) + T(29 + i * w, y, a, { a: 'start', s: 11 }) + T(29 + i * w, y + 15, b, { a: 'start', s: 12 })).join(''); };
  D['time-fuel'] = {
    s: { d: 120, gs: 100, ff: 30, res: 45, fob: 100 }, c: [S('d', L('Distance', 'Distancia'), 10, 500, 5, nm), S('gs', tGs, 60, 200, 5, kt), S('ff', L('Fuel flow', 'Consumo'), 10, 60, 1, u('L/h')), S('res', L('Reserve', 'Reserva'), 0, 90, 5, mn), S('fob', L('Fuel on board', 'Combustible a bordo'), 20, 200, 5, lt)],
    v: ({ d, gs, ff, res, fob }) => {
      const t = d / gs, trip = ff * t, r = ff * res / 60, sp = fob - trip - r, cap = max(fob, trip + r);
      return {
        cap: L('Time en route', 'Tiempo en ruta'), big: hm(t * 60), unit: 'h', col: sp < 0 ? PINK : sp < r * 0.5 ? YEL : TEAL, say: sp < 0 ? L(`Not enough: ${lt(-sp)} short of trip plus reserve.`, `No llega: faltan ${lt(-sp)} para el viaje y la reserva.`) : L(`${lt(sp)} to spare after the reserve.`, `Sobran ${lt(sp)} después de la reserva.`),
        pills: [[L('Endurance', 'Autonomía'), hm(fob / ff * 60) + ' h'], [L('Range', 'Alcance'), nm(fob / ff * gs)]], vb: '0 0 360 100', pic: Fuel([[trip, cW], [r, '#ff7a2f'], [sp, cG]], cap) + (sp < 0 ? Ln(20 + fob / cap * 316, 6, 20 + fob / cap * 316, 62, W, 3) : '') + Legend(74, [[cW, L('Trip', 'Viaje'), lt(trip)], ['#ff7a2f', L('Reserve', 'Reserva'), lt(r)], sp < 0 ? [cP, L('Short', 'Faltan'), lt(-sp)] : [cG, L('Spare', 'Sobra'), lt(sp)]]),
      };
    },
  };
  D['climb-descent'] = {
    s: { m: 0, hi: 6500, lo: 1500, gs: 120, ang: 3, vs: 700 }, c: [O('m', L('Mode', 'Modo'), [[0, L('Descent', 'Descenso')], [1, L('Climb', 'Ascenso')]]), S('hi', L('High altitude', 'Altitud alta'), 3000, 12000, 500, ft), S('lo', L('Low altitude', 'Altitud baja'), 0, 2500, 100, ft), S('gs', tGs, 60, 200, 5, kt), S('ang', L('Descent angle', 'Ángulo de descenso'), 1, 6, 0.5, (v) => nf(v, 1) + '°', (s) => !s.m), S('vs', L('Rate of climb', 'Régimen de ascenso'), 200, 1500, 50, u('ft/min'), (s) => s.m)],
    v: ({ m, hi, lo, gs, ang, vs }) => {
      const p = m ? C.profile(lo, hi, gs, null, vs) : C.profile(hi, lo, gs, ang), span = max(20, p.nm * 1.35), X = (d) => 340 - d / span * 310, Y = (h) => 165 - h / 12000 * 145, x1 = m ? 30 : X(p.nm), x2 = m ? 30 + p.nm / span * 310 : 340;
      return {
        cap: m ? L('You get there in', 'Llegas en') : L('Start down at', 'Empieza a bajar a'), big: nf(p.nm, 1), unit: 'NM', col: m ? TEAL : BLUE, say: m ? L(`You reach ${ft(hi)} after ${nf(p.nm, 1)} NM and ${nf(p.min)} min.`, `Alcanzas ${ft(hi)} tras ${nf(p.nm, 1)} NM y ${nf(p.min)} min.`) : L(`Start ${nf(p.nm, 1)} NM before the point where you want ${ft(lo)}.`, `Empieza ${nf(p.nm, 1)} NM antes del punto donde quieres estar a ${ft(lo)}.`),
        pills: [[L('Vertical speed', 'Velocidad vertical'), nf(p.fpm) + ' ft/min'], [L('Gradient', 'Gradiente'), nf(p.grad) + ' ft/NM'], m ? [L('Angle', 'Ángulo'), nf(p.angle, 1) + '°'] : [L('3° rule', 'Regla de 3°'), nm((hi - lo) / 1000 * 3)]],
        vb: '0 0 360 180', pic: Rc(0, 170, 360, 10, '#0b122066') + (m ? Ln(x1, Y(lo), x2, Y(hi), cG, 4) + Ln(x2, Y(hi), 345, Y(hi), W, 2, '5 6') + Plane(x1 + (x2 - x1) * 0.5, (Y(lo) + Y(hi)) / 2, 90 - atan2(Y(lo) - Y(hi), x2 - x1) / R, 1.1) : Ln(12, Y(hi), x1, Y(hi), W, 2, '5 6') + Ln(x1, Y(hi), x2, Y(lo), cW, 4) + Ci(x1, Y(hi), 6, W) + T(x1, Y(hi) - 16, 'TOD') + Plane(x1 + (x2 - x1) * 0.5, (Y(lo) + Y(hi)) / 2, 90 + atan2(Y(lo) - Y(hi), x2 - x1) / R, 1.1)) + T(20, Y(hi) + 15, ft(hi), { a: 'start', s: 11 }) + T(m ? 40 : 340, Y(lo) + (Y(lo) > 150 ? -12 : 14), ft(lo), { a: m ? 'start' : 'end', s: 11 }),
      };
    },
  };
  D.turn = {
    s: { tas: 100, bank: 30, a: 0 }, c: [S('tas', tTas, 60, 250, 5, kt), S('bank', L('Bank angle', 'Alabeo'), 5, 60, 1, (v) => v + '°')],
    tick: (s, dt) => { s.a = (s.a + C.turn(s.tas, s.bank).rate * dt * 4) % 360; return true; },
    v: ({ tas, bank, a }) => {
      const t = C.turn(tas, bank), k = min(70, 24 + t.radius * 90), [x, y] = U(a - 90), rf = t.radius * 1852 / 0.3048;
      return {
        cap: L('Rate of turn', 'Régimen de viraje'), big: nf(t.rate, 1), unit: '°/s', col: scale([1, TEAL], [1.2, LIME], [1.5, YEL], [1.8, ORA], [2, PINK])(t.n), say: abs(t.rate - 3) < 0.1 ? L('Rate one: a full circle in 2 minutes.', 'Régimen uno: una vuelta entera en 2 minutos.') : L(`For rate one (3°/s) you need ${nf(t.rateOne)}° of bank at this speed.`, `Para el régimen uno (3°/s) necesitas ${nf(t.rateOne)}° de alabeo a esta velocidad.`),
        pills: [[L('Radius', 'Radio'), ft(rf)], [L('360° in', '360° en'), nf(360 / t.rate) + ' s'], [L('Load factor', 'Factor de carga'), nf(t.n, 2) + ' g']], vb: '0 0 360 180',
        pic: Ci(110, 90, k, 'none', 'stroke="#fff" stroke-width="2" stroke-dasharray="6 6"') + Ln(110, 90, 110 + x * k, 90 + y * k, '#ffffff80', 1.5) + Plane(110 + x * k, 90 + y * k, a, 1.1) + Ci(275, 90, 58, '#0b122055', 'stroke="#ffffff99"') + Ticks(275, 90, 58, 30, 5) + `<g transform="rotate(${bank} 275 90)">${Ln(230, 90, 320, 90, cG, 5)}${Ln(275, 90, 275, 72, cG, 5)}${Ci(275, 90, 7, cG)}</g>` + T(275, 163, bank + '°', { s: 14 }) + T(110, 90, L('radius', 'radio'), { s: 11 }),
      };
    },
  };
  const UN = [[L('Distance', 'Distancia'), 'NM', 'km', 1.852, 300, 100], [L('Speed', 'Velocidad'), 'kt', 'km/h', 1.852, 300, 120], [L('Altitude', 'Altitud'), 'ft', 'm', 0.3048, 12000, 5000], [L('Pressure', 'Presión'), 'hPa', 'inHg', 1 / 33.86389, 1050, 1013], [L('Weight', 'Masa'), 'kg', 'lb', 1 / 0.45359237, 1500, 800], [L('Avgas', 'Avgas'), 'L', 'kg', 0.45359237 * 6 / 3.785411784, 200, 100]];
  D.units = {
    s: { c: 0, v: 100 }, c: [O('c', L('What to convert', 'Qué conviertes'), UN.map((x, i) => [i, x[0]]))],
    pre: (s, k) => { if (k === 'c') s.v = UN[s.c][5]; },
    more: (s) => { const q = UN[s.c]; return [S('v', L('Value', 'Valor'), s.c === 3 ? 950 : 0, q[4], s.c === 2 ? 100 : 1, u(q[1]))]; },
    v: ({ c, v }) => {
      const [, a, b, f, top] = UN[c], lo = c === 3 ? 950 : 0, X = (z) => 25 + (z - lo) / (top - lo) * 310, d = c === 3 ? 2 : 1, nice = (hi) => { const e = pow(10, floor(log10(hi / 5))); return [1, 2, 5, 10].map((n) => n * e).find((n) => hi / n <= 6.5); };
      const row = (l, h, k, y, up) => { let s = ''; const st = nice(h - l); for (let z = Math.ceil(l / st) * st; z <= h + 1e-9; z += st) s += Ln(X(z / k), y, X(z / k), y + (up ? -12 : 12), W, 1.5) + T(X(z / k), y + (up ? -24 : 24), nf(z, st < 1 ? 1 : 0), { s: 11 }); return s; };
      return { cap: `${nf(v)} ${a} =`, big: nf(v * f, d), unit: b, col: [BLUE, TEAL, LIME, VIO, ORA, YEL][c], say: c === 5 ? L('With the standard weight of avgas: 6 lb per US gallon (0.72 kg/L).', 'Con el peso estándar de la avgas: 6 lb por galón (0,72 kg/L).') : L('Both scales measure the same: read one against the other.', 'Las dos escalas miden lo mismo: lee una contra la otra.'), vb: '0 0 360 120', pic: Rc(8, 14, 344, 92, '#0b122066', 14) + Ln(25, 60, 335, 60, '#ffffff99', 1.5) + row(lo, top, 1, 60, 1) + row(lo * f, top * f, f, 60, 0) + T(14, 25, a, { a: 'start', s: 11, c: cW }) + T(14, 96, b, { a: 'start', s: 11, c: cW }) + Ln(X(v), 18, X(v), 102, cW, 3) };
    },
  };

  /* ---------- Nav ---------- */
  const MAD = [40.472, -3.561], PL = [['New York', 'Nueva York', 40.64, -73.779], ['Tokyo', 'Tokio', 35.553, 139.781], ['Buenos Aires', 'Buenos Aires', -34.822, -58.536], ['Tenerife', 'Tenerife', 28.044, -16.572]];
  D['great-circle'] = {
    s: { to: 0 }, c: [O('to', L('From Madrid to', 'De Madrid a'), PL.map((p, i) => [i, es ? p[1] : p[0]]))],
    v: ({ to }) => {
      const B = [PL[to][2], PL[to][3]], g = C.greatCircle(MAD, B), r = C.rhumb(MAD, B);
      const v3 = ([a, o]) => [cos(a * R) * cos(o * R), cos(a * R) * sin(o * R), sin(a * R)], A3 = v3(MAD), B3 = v3(B), om = Math.acos(A3[0] * B3[0] + A3[1] * B3[1] + A3[2] * B3[2]);
      const gc = Array.from({ length: 49 }, (_, i) => { const t = i / 48, a = sin((1 - t) * om) / sin(om), b = sin(t * om) / sin(om), [x, y, z] = [0, 1, 2].map((k) => a * A3[k] + b * B3[k]); return [atan2(z, Math.hypot(x, y)) / R, atan2(y, x) / R]; });
      const iso = (a) => Math.log(Math.tan(PI / 4 + a * R / 2)), dl = ((B[1] - MAD[1] + 540) % 360) - 180, rl = Array.from({ length: 49 }, (_, i) => [(2 * Math.atan(Math.exp(iso(MAD[0]) + (iso(B[0]) - iso(MAD[0])) * i / 48)) - PI / 2) / R, MAD[1] + dl * i / 48]);
      const c0 = [gc[24][0] * 0.8, gc[24][1]], Rr = 105, P = ([a, o]) => { const d = (o - c0[1]) * R, s = sin(c0[0] * R), c = cos(c0[0] * R); return [180 + Rr * cos(a * R) * sin(d), 112 - Rr * (c * sin(a * R) - s * cos(a * R) * cos(d)), s * sin(a * R) + c * cos(a * R) * cos(d)]; };
      const land = WDLand.world.map((q) => { const o = []; let vis = 0; for (let i = 0; i < q.length; i += 2) { const p = P([q[i + 1], q[i]]); if (p[2] >= 0) { vis++; o.push(p); } else { const l = Math.hypot(p[0] - 180, p[1] - 112) || 1; o.push([180 + (p[0] - 180) / l * Rr, 112 + (p[1] - 112) / l * Rr]); } } return vis > 1 ? Pg(o, '#ffffff4d') : ''; }).join('');
      const a = P(MAD), b = P(B), side = (p) => (p[0] > 180 ? ['start', 9] : ['end', -9]);
      return {
        cap: L('Great circle distance', 'Distancia ortodrómica'), big: nf(g.nm), unit: 'NM', col: VIO, say: L(`Leave on ${deg3(g.start)}, arrive on ${deg3(g.end)}. The rhumb line is ${nm(r.nm - g.nm)} longer.`, `Sales a ${deg3(g.start)} y llegas a ${deg3(g.end)}. La loxodrómica son ${nm(r.nm - g.nm)} más.`),
        pills: [[L('Great circle', 'Ortodrómica'), nm(g.nm)], [L('Rhumb line', 'Loxodrómica'), `${deg3(r.course)} · ${nm(r.nm)}`]], vb: '0 0 360 224',
        pic: Ci(180, 112, Rr, '#1b3fa8', 'stroke="#ffffffaa"') + land + Pl(rl.map(P).filter((p) => p[2] > 0), cW, 3, '2 6') + Pl(gc.map(P), W, 3.5) + Ci(a[0], a[1], 5, W) + Ci(b[0], b[1], 5, W) + T(a[0] + side(a)[1], a[1] + 13, 'Madrid', { a: side(a)[0] }) + T(b[0] + side(b)[1], b[1] - 13, es ? PL[to][1] : PL[to][0], { a: side(b)[0] }),
      };
    },
  };
  // Flat chart: 2 units per NM.
  const legs = (pts) => pts.slice(1).map((p, i) => { const [x, y] = pts[i], dx = p[0] - x, dy = y - p[1]; return { nm: Math.hypot(dx, dy) / 2, tc: C.norm(atan2(dx, dy) / R) }; });
  const Chart = (h = 210) => { let s = Rc(0, 0, 360, h, '#0a102055', 14); for (let x = 40; x < 360; x += 40) s += Ln(x, 4, x, h - 4, '#ffffff1f', 1); for (let y = 30; y < h; y += 40) s += Ln(4, y, 356, y, '#ffffff1f', 1); return s + Ar(338, 34, 338, 12, '#ffffffaa', 2) + T(338, 42, 'N', { s: 10 }) + Ln(14, 24, 54, 24, W, 2) + T(34, 14, '20 NM', { s: 10 }); };
  const RouteLine = (pts) => Pl(pts, cW, 3) + pts.map((p, i) => Ci(p[0], p[1], 12, '#0b1220', `stroke="${W}" stroke-width="2" data-pt="${i}" style="cursor:grab"`) + `<g pointer-events="none">${T(p[0], p[1], 'ABCDEFGH'[i])}</g>`).join('');
  const Table = (head, rows) => `<div class="tb"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  D.route = {
    s: { pts: [[60, 150], [170, 60], [290, 120]], gs: 100, vr: -1 }, c: [S('gs', tGs, 60, 200, 5, kt), S('vr', L('Variation (+E / −W)', 'Declinación (+E / −W)'), -15, 15, 1, ew)],
    v: ({ pts, gs, vr }) => {
      const l = legs(pts), d = l.reduce((a, b) => a + b.nm, 0);
      return { cap: L('Route distance', 'Distancia de la ruta'), big: nf(d), unit: 'NM', col: BLUE, say: L(`${l.length} ${l.length > 1 ? 'legs' : 'leg'}, ${hm(d / gs * 60)} h at ${kt(gs)}. Drag the waypoints.`, `${l.length} ${l.length > 1 ? 'tramos' : 'tramo'}, ${hm(d / gs * 60)} h a ${kt(gs)}. Arrastra los puntos.`), vb: '0 0 360 210', pic: Chart() + RouteLine(pts), after: `<div class="row"><button type="button" data-act="add" ${pts.length > 7 ? 'disabled' : ''}>${L('Add waypoint', 'Añadir punto')}</button><button type="button" data-act="del" ${pts.length < 3 ? 'disabled' : ''}>${L('Remove last', 'Quitar el último')}</button></div>` + Table([L('Leg', 'Tramo'), 'TC', 'MC', 'NM', L('Time', 'Tiempo')], l.map((q, i) => ['ABCDEFGH'[i] + '–' + 'ABCDEFGH'[i + 1], deg3(q.tc), deg3(q.tc - vr), nf(q.nm), hm(q.nm / gs * 60)])) };
    },
    act: (s, a) => { if (a === 'add') { const [x, y] = s.pts[s.pts.length - 1]; s.pts = s.pts.concat([[x > 250 ? x - 70 : x + 60, y > 105 ? y - 60 : y + 60]]); } else s.pts = s.pts.slice(0, -1); },
    pt: (s, i, x, y) => { s.pts = s.pts.map((p, n) => (n === i ? [min(345, max(15, x)), min(195, max(15, y))] : p)); },
  };
  D.navlog = {
    s: { tas: 110, wd: 270, ws: 20, ff: 30, fob: 110 }, c: [S('wd', tWd, 0, 350, 10, deg3), S('ws', tWs, 0, 45, 1, kt), S('tas', tTas, 80, 180, 5, kt), S('ff', L('Fuel flow', 'Consumo'), 15, 60, 1, u('L/h')), S('fob', L('Usable fuel at start', 'Combustible utilizable al salir'), 30, 180, 5, lt)],
    v: ({ tas, wd, ws, ff, fob }) => {
      const pts = [[50, 130], [170, 40], [310, 110]], res = ff * 0.75; let fuel = fob, T0 = 0;
      const rows = legs(pts).map((q, i) => { const t = C.triangle(q.tc, tas, wd, ws), m = q.nm / t.gs * 60, b = ff * m / 60; fuel -= b; T0 += m; return ['ABC'[i] + '–' + 'ABC'[i + 1], deg3(t.heading), nf(t.gs), hm(m), nf(b, 1), nf(fuel, 1)]; }), mg = fuel - res;
      return { cap: L('Total time', 'Tiempo total'), big: hm(T0), unit: 'h', col: mg < 0 ? PINK : mg < res * 0.5 ? YEL : LIME, say: mg < 0 ? L(`You would land ${lt(-mg)} into the 45 min reserve.`, `Aterrizarías con ${lt(-mg)} de la reserva de 45 min ya gastados.`) : L(`You land with ${lt(fuel)}, ${lt(mg)} above the 45 min reserve.`, `Aterrizas con ${lt(fuel)}, ${lt(mg)} por encima de la reserva de 45 min.`), vb: '0 0 360 160', pic: Chart(160) + RouteLine(pts) + RoseWind(300, 40, 34, wd, min(12, ws)), after: Table([L('Leg', 'Tramo'), 'TH', 'GS', L('Time', 'Tiempo'), L('Fuel', 'Comb.'), L('Left', 'Queda')], rows) };
    },
  };
  D['pnr-etp'] = {
    s: { tas: 120, w: 20, d: 300, e: 4 }, c: [S('tas', tTas, 80, 200, 5, kt), S('w', L('Headwind out (− tailwind)', 'Viento de cara a la ida (− cola)'), -40, 40, 5, kt), S('d', L('Distance A to B', 'Distancia de A a B'), 100, 800, 10, nm), S('e', L('Usable endurance', 'Autonomía utilizable'), 1, 8, 0.25, (v) => hm(v * 60) + ' h')],
    v: ({ tas, w, d, e }) => {
      const r = C.pnrEtp(tas, w, d, e), X = (q) => 25 + min(d, q) / d * 310, far = r.pnr >= d;
      return { cap: 'ETP', big: nf(r.etp), unit: 'NM', col: ORA, say: far ? L('With this fuel you can go all the way to B and come back.', 'Con este combustible puedes llegar a B y volver.') : L(`Past ${nm(r.pnr)} you no longer have the fuel to return to A.`, `Pasadas ${nm(r.pnr)} ya no tienes combustible para volver a A.`), pills: [[L('Time to ETP', 'Tiempo al ETP'), hm(r.etp / r.out * 60)], [L('PNR distance', 'Distancia al PNR'), nm(r.pnr)], [L('GS out / home', 'GS ida / vuelta'), `${nf(r.out)} / ${nf(r.home)}`]], vb: '0 0 360 120', pic: Ln(25, 62, X(r.etp), 62, cH, 7) + Ln(X(r.etp), 62, 335, 62, cG, 7) + Ci(25, 62, 11, '#0b1220', 'stroke="#fff" stroke-width="2"') + T(25, 62, 'A') + Ci(335, 62, 11, '#0b1220', 'stroke="#fff" stroke-width="2"') + T(335, 62, 'B') + Ln(X(r.etp), 42, X(r.etp), 82, W, 3) + T(X(r.etp), 30, 'ETP') + (far ? '' : Ln(X(r.pnr), 42, X(r.pnr), 82, cW, 3) + T(X(r.pnr), 95, 'PNR', { c: cW })) + T((25 + X(r.etp)) / 2, 112, L('quicker to A', 'antes a A'), { s: 11, c: cH }) + T((335 + X(r.etp)) / 2, 112, L('quicker to B', 'antes a B'), { s: 11, c: cG }) };
    },
  };
  D['off-course'] = {
    s: { m: 0, f: 30, off: 2, go: 40, pr: 250, de: 270, inb: 1 }, c: [O('m', L('Mode', 'Modo'), [[0, L('1 in 60', '1 en 60')], [1, L('Intercept a radial', 'Interceptar un radial')]]), S('f', L('Distance flown', 'Distancia volada'), 5, 100, 1, nm, (s) => !s.m), S('off', L('Distance off track', 'Distancia fuera de ruta'), 0, 10, 0.5, u('NM', 1), (s) => !s.m), S('go', L('Distance to go', 'Distancia que queda'), 5, 100, 1, nm, (s) => !s.m), S('pr', L('Present radial', 'Radial en el que estás'), 0, 355, 5, deg3, (s) => s.m), S('de', L('Desired radial', 'Radial que quieres'), 0, 355, 5, deg3, (s) => s.m), O('inb', L('Direction', 'Sentido'), [[1, L('Inbound', 'Hacia el VOR')], [0, L('Outbound', 'Alejándote')]], (s) => s.m)],
    v: ({ m, f, off, go, pr, de, inb }) => {
      if (m) {
        const p = C.intercept(pr, de, inb), cx = 180, cy = 112, [ax, ay] = U(pr), [dx, dy] = U(de), h = U(p.heading), x = cx + ax * 74, y = cy + ay * 74;
        return { cap: L('Intercept heading', 'Rumbo de interceptación'), big: deg3(p.heading), col: VIO, say: p.off < 0.5 ? L(`You are already on it. Fly ${deg3(p.course)}.`, `Ya estás en él. Vuela a ${deg3(p.course)}.`) : L(`You are ${nf(p.off)}° off. Double it: cut the line at ${nf(p.angle)}°.`, `Estás a ${nf(p.off)}°. El doble: corta la línea con ${nf(p.angle)}°.`), pills: [[L('Angle off', 'Diferencia'), nf(p.off) + '°'], [L('Course to fly after', 'Rumbo después'), deg3(p.course)]], vb: '0 0 360 224', pic: Rose(cx, cy, 104) + Ln(cx, cy, cx + dx * 104, cy + dy * 104, cO, 4) + Ln(cx, cy, cx + ax * 104, cy + ay * 104, '#ffffff80', 2, '4 6') + Ci(cx, cy, 6, '#0b1220', `stroke="${cH}" stroke-width="3"`) + Ar(x, y, x + h[0] * 62, y + h[1] * 62, cH, 3) + Plane(x, y, p.off < 0.5 ? p.course : p.heading, 1.2) };
      }
      const te = Math.atan(off / f) / R, ca = Math.atan(off / go) / R, rule = 60 * off / f + 60 * off / go, X = 25 + f / (f + go) * 310, y = 60 + off * 9;
      return { cap: L('Total correction (1 in 60)', 'Corrección total (1 en 60)'), big: nf(rule, 1), unit: '°', col: BLUE, say: off ? L(`Turn ${nf(rule, 1)}° left to fly straight to B.`, `Vira ${nf(rule, 1)}° a la izquierda para ir directo a B.`) : L('On track.', 'Vas en ruta.'), pills: [[L('Track error', 'Error de derrota'), nf(60 * off / f, 1) + '°'], [L('Closing angle', 'Ángulo de cierre'), nf(60 * off / go, 1) + '°'], [L('Exact', 'Exacto'), nf(te + ca, 1) + '°']], vb: '0 0 360 180', pic: Ln(25, 60, 335, 60, W, 2.5) + Ln(25, 60, X, y, cW, 4) + Ln(X, y, 335, 60, cG, 4, '8 8') + Ln(X, 60, X, y, '#ffffff99', 1.5, '3 5') + Plane(X, y, 90, 1.2) + Ci(25, 60, 11, '#0b1220', 'stroke="#fff" stroke-width="2"') + T(25, 60, 'A') + Ci(335, 60, 11, '#0b1220', 'stroke="#fff" stroke-width="2"') + T(335, 60, 'B') + T((25 + X) / 2, 40, nm(f)) + T((335 + X) / 2, 40, nm(go)) + T(X, min(172, y + 24), L('off ', 'desvío ') + nf(off, 1) + ' NM') };
    },
  };
  const EN = { direct: L('Direct', 'Directa'), teardrop: L('Teardrop', 'Gota'), parallel: L('Parallel', 'Paralela') };
  const EC = { direct: [58, 160, 80], teardrop: [214, 90, 50], parallel: [40, 150, 230] };
  const PH = { toFix: L('To the fix', 'Hacia el fijo'), turnOutbound: L('Turning outbound', 'Virando a alejamiento'), outbound: L('Outbound', 'Alejamiento'), turnInbound: L('Turning inbound', 'Virando a acercamiento'), inbound: L('Inbound', 'Acercamiento') };
  let hk = '', hp = null;
  D.holding = {
    s: { arrival: 245, radial: 90, right: 1, tas: 100, wd: 360, ws: 0, t: 1.2, play: still ? 0 : 1 },
    c: [S('arrival', L('Arriving on radial', 'Llegas por el radial'), 0, 355, 5, deg3), S('radial', L('Holding radial', 'Radial de la espera'), 0, 355, 5, deg3), O('right', L('Turns', 'Virajes'), [[0, L('Left', 'Izquierda')], [1, L('Right', 'Derecha')]]), S('wd', tWd, 0, 355, 5, deg3), S('ws', tWs, 0, 30, 1, kt)],
    pre: (s, k) => { if (['arrival', 'radial', 'right'].includes(k)) s.t = 0; },
    tick: (s, dt) => { if (s.play) s.t += dt / 6; return s.play; },
    act: (s, a) => { if (a === 'play') s.play = s.play ? 0 : 1; else { s.t = 0; s.play = 1; } },
    v: (s) => {
      const k = [s.arrival, s.radial, s.right, s.ws && s.wd, s.ws].join(); if (k !== hk) { hk = k; hp = C.hold(s); }
      const h = hp, cx = 180, cy = 132, sc = 62 / h.end, P = ([e, n]) => [cx + e * sc, cy - n * sc], r = 118, sd = s.right ? 1 : -1;
      const arc = (a, b) => { const o = [[cx, cy]]; for (let i = 0; i <= 24; i++) { const [x, y] = U(a + (b - a) * i / 24); o.push([cx + x * r, cy + y * r]); } return o; };
      // Sectors by radial of arrival: heading relative + 180.
      const sec = [['direct', -70, 110], ['teardrop', 110, 180], ['parallel', 180, 290]].map(([n, a, b]) => { const A = s.radial + sd * a, B = s.radial + sd * b, on = n === h.entry, [x, y] = U((A + B) / 2); return Pg(arc(A, B), css(EC[n], on ? 0.85 : 0.22), '#ffffff88') + T(cx + x * 78, cy + y * 78, EN[n], { s: on ? 14 : 12, c: on ? W : '#ffffffb0' }); }).join('');
      const p = h.poseAt(s.t), [x, y] = P(p), a = U(s.arrival), q = U(s.radial), tn = abs(h.firstTurn) < 1 ? L(`At the fix keep ${deg3(h.entryHeading)}.`, `En el fijo sigue a ${deg3(h.entryHeading)}.`) : L(`At the fix turn ${lr(h.firstTurn)} to ${deg3(h.entryHeading)}.`, `En el fijo vira a la ${lr(h.firstTurn)} a ${deg3(h.entryHeading)}.`);
      return {
        cap: L('Entry', 'Entrada'), big: EN[h.entry], word: 1, col: EC[h.entry], say: tn + (h.alternative ? ' ' + L(`Within 5° of the limit: ${EN[h.alternative].toLowerCase()} is valid too.`, `A menos de 5° del límite: también vale la ${EN[h.alternative].toLowerCase()}.`) : ''),
        pills: [[L('Now', 'Ahora'), PH[p[3]]], [L('Outbound', 'Alejamiento'), `${deg3(h.outHeading)} · ${ms(h.outMin)}`], [L('Inbound', 'Acercamiento'), `${deg3(h.inHeading)} · ${ms(h.inMin)}`]],
        vb: '0 0 360 264', pic: sec + Ticks(cx, cy, r, 30, 6) + Pl(h.lapLine.map(P), cW, 3) + Pl(h.entryLine.map(P), W, 2.5, '0.1 6') + Ci(cx, cy, 5, '#0b1220', 'stroke="#fff" stroke-width="3"') + Plane(x, y, p[2], 1.25) + Tag(cx + a[0] * r, cy + a[1] * r, 'R-' + deg3(s.arrival).slice(0, 3), W, '#0b1220', 11) + Tag(cx + q[0] * r, cy + q[1] * r, 'R-' + deg3(s.radial).slice(0, 3), cW, '#0b1220', 11) + (s.ws ? RoseWind(330, 32, 24, s.wd, 0.1 + min(14, s.ws)) + T(330, 66, kt(s.ws), { s: 11 }) : ''),
        after: `<div class="row"><button type="button" data-act="play">${s.play ? L('Pause', 'Pausa') : L('Fly', 'Volar')}</button><button type="button" data-act="again">${L('From the start', 'Desde el principio')}</button></div>`,
      };
    },
    rose: (s, a, first) => { if (first) s.grab = abs(C.diff(a, s.arrival)) <= abs(C.diff(a, s.radial)) ? 'arrival' : 'radial'; s[s.grab] = round(a / 5) * 5 % 360; s.t = 0; }, cx: 180, cy: 132,
  };
  const day0 = Date.UTC(2027, 0, 1), dayName = (n) => new Date(day0 + (n - 1) * 864e5).toLocaleDateString(es ? 'es' : 'en', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  D.sun = {
    s: { lat: 40, lon: -4, day: 172 }, c: [S('day', L('Date', 'Fecha'), 1, 365, 1, dayName), S('lat', L('Latitude', 'Latitud'), -70, 70, 1, (v) => `${abs(v)}° ${v < 0 ? 'S' : 'N'}`), S('lon', L('Longitude', 'Longitud'), -20, 40, 1, (v) => `${abs(v)}° ${v < 0 ? 'W' : 'E'}`)],
    v: ({ lat, lon, day }) => {
      const q = C.sun(day0 + (day - 1) * 864e5, lat, lon), z = (m) => (m == null ? '—' : hm((m + 1440) % 1440) + 'Z'), X = (m) => 20 + min(1440, max(0, m)) / 1440 * 320, up = q.rise == null && q.high > 0, dn = q.rise == null && !up;
      let bar = Rc(20, 24, 320, 26, up ? '#ffd23b' : '#0b1220', 8);
      if (q.dawn != null) bar += Rc(X(q.dawn), 24, X(q.dusk) - X(q.dawn), 26, '#e0609a', 3); else if (!dn && !up) bar = Rc(20, 24, 320, 26, '#e0609a', 8);
      if (q.rise != null) bar += Rc(X(q.rise), 24, X(q.set) - X(q.rise), 26, '#ffd23b', 3);
      const e = max(0, q.high);
      return { cap: L('Sunset', 'Ocaso'), big: q.set == null ? (up ? L('Midnight sun', 'Sol de medianoche') : L('Polar night', 'Noche polar')) : z(q.set).slice(0, -1), word: q.set == null, unit: q.set == null ? '' : 'Z', col: q.set == null && !up ? VIO : scale([0, VIO], [30, BLUE], [60, ORA], [90, YEL])(e), say: q.dusk == null ? L('No end of civil twilight today.', 'Hoy no acaba el crepúsculo civil.') : L(`Civil twilight ends at ${z(q.dusk)}.`, `El crepúsculo civil acaba a las ${z(q.dusk)}.`), pills: [[L('Civil dawn', 'Alba civil'), z(q.dawn)], [L('Sunrise', 'Orto'), z(q.rise)], [L('Daylight', 'Horas de sol'), q.rise == null ? (up ? '24:00' : '0:00') : hm(q.set - q.rise)], [L('Noon sun', 'Sol a mediodía'), nf(q.high) + '°']], vb: '0 0 360 190', pic: bar + [0, 6, 12, 18, 24].map((h) => T(X(h * 60), 64, h, { s: 11 })).join('') + `<path d="M40 180Q180 ${p1(180 - e * 2.05)} 320 180" fill="none" stroke="#ffd23b" stroke-width="2.5"/>` + Ln(20, 180, 340, 180, W, 2) + Ci(180, 180 - e * 1.025, 12, '#ffd23b') };
    },
  };

  /* ---------- Weather ---------- */
  const MET = [
    ['METAR', L('Routine report', 'Informe rutinario'), L('A SPECI would be a special one, issued because something changed a lot.', 'Si pusiera SPECI sería uno especial, emitido porque algo ha cambiado mucho.')],
    ['LEZL', L('Seville', 'Sevilla'), L('The ICAO code of the aerodrome: four letters.', 'El código OACI del aeródromo: cuatro letras.')],
    ['241200Z', L('Day 24, 12:00 UTC', 'Día 24, 12:00 UTC'), L('Z is UTC. Never local time.', 'La Z es UTC. Nunca es hora local.')],
    ['23015G27KT', L('From 230°, 15 gusting 27 kt', 'De 230°, 15 kt con rachas de 27'), L('Where it blows from, in degrees true, then speed and gusts.', 'De dónde viene, en grados verdaderos; luego velocidad y rachas.')],
    ['4000', L('Visibility 4,000 m', 'Visibilidad 4.000 m'), L('In metres. 9999 would mean 10 km or more.', 'En metros. 9999 significaría 10 km o más.')],
    ['-SHRA', L('Light rain showers', 'Chubascos débiles de lluvia'), L('− is light, + is heavy. SH showers, RA rain.', '− es débil y + es fuerte. SH chubascos, RA lluvia.')],
    ['BR', L('Mist', 'Neblina'), L('With visibility under 1,000 m it would be FG, fog.', 'Con menos de 1.000 m de visibilidad sería FG, niebla.')],
    ['BKN012', L('Broken at 1,200 ft', 'Fragmentado a 1.200 ft'), L('This is the ceiling: the lowest BKN or OVC layer. FEW and SCT do not count.', 'Este es el techo: la capa BKN u OVC más baja. FEW y SCT no cuentan.')],
    ['OVC030', L('Overcast at 3,000 ft', 'Cubierto a 3.000 ft'), L('Heights in hundreds of feet above the aerodrome.', 'Alturas en cientos de pies sobre el aeródromo.')],
    ['14/12', L('14 °C, dew point 12', '14 °C, punto de rocío 12'), L('Only 2° apart: the air is almost saturated.', 'Solo 2° de diferencia: el aire está casi saturado.')],
    ['Q1004', 'QNH 1004 hPa', L('A US report would say A2965, in inches of mercury.', 'Uno de EE. UU. pondría A2965, en pulgadas de mercurio.')],
    ['NOSIG', L('No significant change', 'Sin cambios significativos'), L('For the next two hours.', 'En las próximas dos horas.')],
  ];
  const TAF = [['TAF LEZL 241100Z', -1, 0], ['2412/2512 23015KT 9999 SCT030', 0, 24], ['BECMG 2414/2416 28010KT', 2, 4], ['TEMPO 2418/2422 3000 SHRA BKN010', 6, 10], ['PROB30 2504/2508 0800 FG', 16, 20]];
  D['metar-taf'] = {
    s: { m: 0, g: 3, h: 7 }, c: [O('m', L('Report', 'Informe'), [[0, 'METAR'], [1, 'TAF']]), S('h', L('Forecast for', 'Previsión para'), 0, 23, 1, (h) => L('day ', 'día ') + (h < 12 ? 24 : 25) + ', ' + String((h + 12) % 24).padStart(2, '0') + ':00Z', (s) => s.m)],
    act: (s, a) => { s.g = +a; },
    v: ({ m, g, h }) => {
      const chip = (t, i, on) => `<button type="button" data-act="${i}" aria-pressed="${on}">${t}</button>`;
      if (!m) return { cap: L('Tap each group', 'Toca cada grupo'), big: MET[g][1], word: 1, small: 1, say: MET[g][2], col: RED, pills: [[L('Category', 'Categoría'), 'IFR'], [L('Because of', 'Por'), L('visibility: 2.5 miles', 'visibilidad: 2,5 millas')]], html: `<div class="code">${MET.map((x, i) => chip(x[0], i, i === g)).join('')}</div>` };
      const worst = (x) => (x >= 16 && x < 20 ? 'LIFR' : x >= 6 && x < 10 ? 'IFR' : 'VFR'), w = worst(h), X = (x) => 20 + x / 24 * 320;
      return { cap: L('Worst case this hour', 'Lo peor posible a esa hora'), big: w, word: 1, col: catCol[w], say: w === 'VFR' ? L('Nothing below VFR is forecast.', 'No se prevé nada por debajo de VFR.') : w === 'IFR' ? L('TEMPO: at times, showers with 3,000 m and ceiling at 1,000 ft. The rest of the time it stays VFR.', 'TEMPO: a ratos, chubascos con 3.000 m y techo a 1.000 ft. El resto del tiempo sigue VFR.') : L('PROB30: a 30 % chance of fog with 800 m.', 'PROB30: un 30 % de probabilidad de niebla con 800 m.'), vb: '0 0 360 80', pic: T(20, 8, L('prevailing', 'lo que prevalece'), { a: 'start', s: 11 }) + T(20, 72, L('worst possible', 'lo peor posible'), { a: 'start', s: 11 }) + Array.from({ length: 24 }, (_, i) => Rc(X(i) + 0.5, 18, 12.3, 20, css(catCol.VFR), 2) + Rc(X(i) + 0.5, 41, 12.3, 20, css(catCol[worst(i)]), 2)).join('') + Rc(X(h) - 1, 14, 15.3, 51, 'none', 4, 'stroke="#fff" stroke-width="3"'), after: `<div class="code taf">${TAF.map((t) => `<span class="${t[1] <= h && h < t[2] ? 'on' : ''}">${t[0]}</span>`).join('')}</div>` };
    },
  };
  const radCol = scale([0, [30, 90, 220]], [0.3, [40, 190, 200]], [0.45, [70, 220, 80]], [0.6, YEL], [0.75, ORA], [0.9, PINK], [1, [190, 90, 255]]);
  D.radar = {
    s: { t: -30, play: 0, sig: 0 }, c: [S('t', L('Radar time', 'Hora del radar'), -120, 0, 10, (v) => (v < -4 ? L(`${-round(v / 10) * 10} min ago`, `hace ${-round(v / 10) * 10} min`) : L('latest', 'la última')))],
    pre: (s) => { s.play = 0; },
    tick: (s, dt) => { if (!s.play) return false; s.t += dt * 30; if (s.t > 0) s.t = -120; return true; },
    act: (s, a) => { if (a === 'play') s.play = s.play ? 0 : 1; else s.sig = s.sig ? 0 : 1; },
    v: ({ t, play, sig }) => {
      const T1 = round(t / 10) * 10, P = (lo, la) => [(lo + 13) / 21 * 360, (47 - la) / 12.5 * 270], cells = [];
      for (let y = 0; y < 27; y++) for (let x = 0; x < 36; x++) {
        const mv = (T1 + 120) / 120, q = (cx, cy, r, k) => k * Math.exp(-((x - cx) ** 2 + ((y - cy) * 1.2) ** 2) / (r * r));
        const v = q(9 + mv * 7, 13 - mv * 3, 3.6, 0.95) + q(6 + mv * 7, 17 - mv * 3, 4, 0.75) + q(13 + mv * 6, 8 - mv * 2, 3, 0.55) + 0.16 * sin(x * 1.7 + y * 2.3) * sin(y * 1.1 - x * 0.6);
        if (v > 0.24) cells.push(Rc(x * 10, y * 10, 10, 10, css(radCol(min(1, v)), 0.85)));
      }
      const land = WDLand.iberia.map((q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push(P(q[i], q[i + 1])); return Pg(o, '#26345c', '#8ea0cc', 1); }).join(''), poly = [[-9, 42.6], [-4.6, 43], [-3.6, 40.4], [-8, 39.6]].map(([a, b]) => P(a, b));
      return { cap: L('Invented example', 'Ejemplo inventado'), big: T1 ? L(`${-T1} min ago`, `Hace ${-T1} min`) : L('Latest', 'Última'), word: 1, col: [30, 50, 110], say: sig ? L('SIGMET: embedded thunderstorms, tops FL360, moving east at 20 kt.', 'SIGMET: tormentas embebidas, topes a FL360, se mueven al este a 20 kt.') : L('Play it to see where the rain is moving, then tap the orange area.', 'Dale al play para ver hacia dónde va la lluvia y toca la zona naranja.'), vb: '0 0 360 312', pic: `<clipPath id="rc">${Rc(0, 0, 360, 270, W, 14)}</clipPath><g clip-path="url(#rc)">${Rc(0, 0, 360, 270, '#0c1430')}${land}${cells.join('')}</g>` + `<g data-act="sig" role="button" tabindex="0" aria-label="SIGMET" style="cursor:pointer">${Pg(poly, sig ? '#ff9a3c4d' : '#ff9a3c1f', cO, 3)}${Tag(poly[0][0] + 34, poly[0][1] - 12, 'SIGMET', '#ff9a3c', '#0b1220', 11)}</g>` + Array.from({ length: 40 }, (_, i) => Rc(20 + i * 8, 282, 8.2, 8, css(radCol(i / 39)))).join('') + [L('light', 'débil'), L('moderate', 'moderada'), L('heavy', 'fuerte'), L('extreme', 'extrema')].map((s, i) => T(60 + i * 80, 303, s, { s: 11 })).join(''), after: `<div class="row"><button type="button" data-act="play">${play ? L('Pause', 'Pausa') : L('Play', 'Reproducir')}</button></div>` };
    },
  };

  /* ---------- Perf: invented aircraft ---------- */
  const ENV = [[1900, 600], [2450, 600], [2450, 1100], [2100, 1100], [1900, 900]];
  D['weight-balance'] = {
    s: { f: 150, r: 70, fu: 95, b: 45 }, c: [S('f', L('Front seats', 'Asientos delanteros'), 0, 220, 5, kg), S('r', L('Rear seats', 'Asientos traseros'), 0, 220, 5, kg), S('fu', L('Fuel', 'Combustible'), 0, 110, 5, kg), S('b', L('Fuel burn', 'Consumo del vuelo'), 0, 110, 5, kg)],
    v: ({ f, r, fu, b }) => {
      const at = (x) => C.balance([[700, 2000], [f, 2300], [r, 2900], [x, 2500]]), t = at(fu), l = at(max(0, fu - b)), ok = (q) => q.w <= 1100 && C.inside(ENV, q.cg, q.w), X = (c) => 50 + (c - 1850) / 650 * 290, Y = (w) => 170 - (w - 600) / 600 * 150, good = ok(t) && ok(l);
      return { cap: L('Centre of gravity', 'Centro de gravedad'), big: nf(t.cg), unit: 'mm', col: good ? TEAL : PINK, say: t.w > 1100 ? L(`${kg(t.w - 1100)} over the maximum take-off weight.`, `Te pasas ${kg(t.w - 1100)} del peso máximo al despegue.`) : !ok(t) ? L('Outside the envelope at take-off.', 'Fuera de la envolvente al despegar.') : !ok(l) ? L('You take off fine but land outside the envelope.', 'Despegas bien, pero aterrizas fuera de la envolvente.') : L('Within limits, at take-off and at landing.', 'Dentro de límites, al despegar y al aterrizar.'), pills: [[L('Take-off weight', 'Peso al despegue'), kg(t.w)], [L('Margin to MTOW', 'Margen al MTOW'), kg(1100 - t.w)], [L('Landing CG', 'CG al aterrizar'), nf(l.cg) + ' mm']], vb: '0 0 360 200', pic: [600, 800, 1000, 1200].map((w) => Ln(50, Y(w), 340, Y(w), '#ffffff2e', 1) + T(44, Y(w), nf(w), { a: 'end', s: 11 })).join('') + Pg(ENV.map((e) => [X(e[0]), Y(e[1])]), '#ffffff26', W, 2) + [1900, 2100, 2300, 2500].map((c) => T(X(c), 190, nf(c), { s: 11 })).join('') + Ln(X(t.cg), Y(t.w), X(l.cg), Y(l.w), W, 2, '4 5') + Ci(X(l.cg), Y(l.w), 6, ok(l) ? '#d8ffc0' : cP, 'stroke="#0b1220" stroke-width="2"') + Ci(X(t.cg), Y(t.w), 9, ok(t) ? cG : cP, 'stroke="#fff" stroke-width="2"') };
    },
  };
  const TB = (b) => ({ pa: [0, 4000], t: [0, 40], v: [[b + 90, b + 170], [b + 220, b + 310]] }), ROLL = TB(230), TOT = TB(430);
  D['takeoff-landing'] = {
    s: { pa: 1000, oat: 20, w: 8, g: 0, len: 800 }, c: [S('pa', tPa, 0, 4000, 100, ft), S('oat', tOat, 0, 40, 1, dC), S('w', L('Headwind (− tailwind)', 'Viento de cara (− cola)'), -10, 20, 1, kt), O('g', L('Runway', 'Pista'), [[0, L('Hard', 'Dura')], [1, L('Grass', 'Hierba')]]), S('len', L('Runway available', 'Pista disponible'), 300, 1200, 10, u('m'))],
    v: ({ pa, oat, w, g, len }) => {
      const k = w >= 0 ? 1 - 0.1 * w / 9 : 1 + 0.1 * -w / 2; let r = C.table(ROLL, pa, oat) * k, t = C.table(TOT, pa, oat) * k; if (g) { t += r * 0.15; r *= 1.15; }
      const m = len - t, top = max(len, t) * 1.08, X = (d) => 15 + d / top * 330, c = m < 0 ? PINK : m < t * 0.2 ? YEL : LIME;
      return { cap: L('Take-off distance to 50 ft', 'Distancia de despegue hasta 50 ft'), big: nf(t), unit: 'm', col: c, say: m < 0 ? (r <= len ? L('The wheels leave the ground, but you pass 50 ft beyond the end.', 'Despegas dentro, pero pasas los 50 ft más allá del final.') : L('Not even the ground roll fits.', 'No cabe ni la carrera en tierra.')) : L(`Fits, with ${nf(m)} m to spare.`, `Cabe, y sobran ${nf(m)} m.`), pills: [[L('Ground roll', 'Carrera en tierra'), nf(r) + ' m'], [L('Wind', 'Viento'), signed((k - 1) * 100) + ' %'], [L('Grass', 'Hierba'), g ? '+15 %' : '—']], vb: '0 0 360 140', pic: Rc(15, 100, X(len) - 15, 26, g ? '#3c6b34' : '#12171f', 3, 'stroke="#ffffff66"') + Ln(24, 113, X(len) - 8, 113, '#ffffffaa', 2, '10 9') + Ln(15, 94, X(r), 94, css(c), 6) + `<path d="M${p1(X(r))} 94Q${p1(X(r) + (X(t) - X(r)) * 0.5)} 90 ${p1(X(t))} 42" fill="none" stroke="${css(c)}" stroke-width="4" stroke-dasharray="8 7"/>` + Ln(15, 42, 345, 42, '#ffffff66', 1, '3 5') + T(18, 30, '50 ft', { a: 'start', s: 11 }) + Plane(X(t), 42, 62, 1.3) + T(X(r), 80, nf(r) + ' m', { s: 12 }) + T(min(322, X(t)), 18, nf(t) + ' m', { s: 13 }) };
    },
  };
  D['fuel-plan'] = {
    s: { d: 180, gs: 105, al: 35, re: 45, fob: 120 }, c: [S('d', L('Route distance', 'Distancia de la ruta'), 20, 400, 5, nm), S('gs', tGs, 70, 160, 5, kt), S('al', L('To the alternate', 'Hasta el alternativo'), 0, 100, 5, nm), S('re', L('Final reserve', 'Reserva final'), 0, 90, 5, mn), S('fob', L('Fuel on board', 'Combustible a bordo'), 20, 140, 2, lt)],
    v: ({ d, gs, al, re, fob }) => {
      const cl = 40 * 10 / 60, p = [[L('Taxi', 'Rodaje'), 4, W], [L('Climb', 'Ascenso'), cl, cH], [L('Cruise', 'Crucero'), 30 * (d - 14) / gs, cW], [L('Alternate', 'Alternativo'), 30 * al / gs, '#ff9a3c'], [L('Reserve', 'Reserva'), 30 * re / 60, '#ff5c8a']], q = p.reduce((a, b) => a + b[1], 0), x = fob - q, top = max(140, q), H = (v) => v / top * 190; let y = 202, s = '';
      s += Rc(120, 10, 80, 194, '#0b122066', 14, 'stroke="#fff" stroke-width="2"'); p.forEach(([n, v, c], i) => { const h = H(v); y -= h; s += Rc(123, y, 74, h - 1.5, c, 3); const ty = 188 - i * 26; s += Ln(200, y + h / 2, 222, ty, '#ffffff80', 1) + T(228, ty, `${n} ${nf(v, 1)} L`, { a: 'start', s: 12 }); });
      const Yf = 202 - H(fob);
      return { cap: L('Required fuel', 'Combustible necesario'), big: nf(q, 1), unit: 'L', col: x < 0 ? PINK : x < 12 ? YEL : LIME, say: x < 0 ? L(`Short by ${nf(-x, 1)} L.`, `Faltan ${nf(-x, 1)} L.`) : L(`Enough: ${nf(x, 1)} L extra.`, `Suficiente: sobran ${nf(x, 1)} L.`), pills: [[L('On landing', 'Al aterrizar'), nf(fob - p[0][1] - p[1][1] - p[2][1], 1) + ' L'], [L('Trip fuel', 'Combustible del viaje'), nf(p[1][1] + p[2][1], 1) + ' L']], vb: '0 0 360 214', pic: s + Ln(104, Yf, 200, Yf, W, 3) + T(98, Yf, lt(fob), { a: 'end', s: 13 }) };
    },
  };
  const ROC = { pa: [0, 4000, 8000, 12000], t: [-20, 40], v: [[900, 780], [660, 540], [420, 300], [180, 60]] };
  D.climb = {
    s: { pa: 1000, oat: 20, to: 6500 }, c: [S('pa', tPa, 0, 6000, 100, ft), S('oat', tOat, -15, 40, 1, dC), S('to', L('Climb to', 'Subir hasta'), 6500, 11000, 500, ft)],
    v: ({ pa, oat, to }) => {
      const r = C.climb(ROC, pa, oat, to), X = (v) => 60 + v / 900 * 280, Y = (h) => 178 - h / 12000 * 168;
      return { cap: L('Max rate of climb', 'Régimen máximo de ascenso'), big: nf(r.rate), unit: 'ft/min', col: scale([100, PINK], [300, ORA], [450, YEL], [600, LIME], [800, TEAL])(r.rate), say: r.ceiling ? L(`Service ceiling today: ${ft(r.ceiling)}.`, `Techo de servicio hoy: ${ft(r.ceiling)}.`) : L('The service ceiling is above the top of the table (12,000 ft).', 'El techo de servicio queda por encima de la tabla (12.000 ft).'), pills: [[L('Time to ', 'Tiempo hasta ') + ft(to), r.time == null ? '—' : nf(r.time, 1) + ' min']], vb: '0 0 360 205', pic: [0, 4000, 8000, 12000].map((h) => Ln(60, Y(h), 340, Y(h), '#ffffff2e', 1) + T(54, Y(h), nf(h), { a: 'end', s: 11 })).join('') + Pg([[60, Y(pa)], ...r.pts.map((q) => [X(q[1]), Y(q[0])]), [60, Y(r.pts[r.pts.length - 1][0])]], '#ffffff33') + Pl(r.pts.map((q) => [X(q[1]), Y(q[0])]), W, 3) + Ln(X(100), Y(0), X(100), Y(12000), cP, 2, '5 5') + T(X(100) + 4, 196, '100 ft/min', { s: 11, c: '#ffd3df' }) + T(300, 196, 'ft/min', { s: 11 }) + (r.ceiling ? Ci(X(100), Y(r.ceiling), 7, cP, 'stroke="#fff" stroke-width="2"') : '') + Ci(X(r.rate), Y(pa), 7, cG, 'stroke="#fff" stroke-width="2"') };
    },
  };
  const SH = [['QR', L('Your friend opens Import from a friend and scans it with the camera.', 'Tu amigo abre Import from a friend y lo escanea con la cámara.')], [L('Message', 'Mensaje'), L('WhatsApp, email… Your friend shares it to Wingdial, or copies and pastes it.', 'WhatsApp, correo… Tu amigo lo comparte con Wingdial, o lo copia y lo pega.')], [L('File', 'Archivo'), L('A small file that opens in Wingdial.', 'Un archivo pequeño que se abre con Wingdial.')]];
  D['share-aircraft'] = {
    s: { m: 0, t: 0 }, c: [O('m', L('Send it by', 'Mándalo por'), SH.map((x, i) => [i, x[0]]))], pre: (s) => { s.t = 0; },
    tick: (s, dt) => { s.t = (s.t + dt / 2.6) % 1.4; return true; },
    v: ({ m, t }) => {
      const k = min(1, t), x = 95 + k * 170, phone = (px, b) => Rc(px - 38, 20, 76, 140, '#0b1220', 12, 'stroke="#fff" stroke-width="2"') + b, qr = (px, py, z) => { let s = Rc(px - z * 5.5, py - z * 5.5, z * 11, z * 11, W, 3); for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) if ((a * 7 + b * 5 + a * b * 3) % 4 < 2 || (a < 3 && b < 3) || (a > 5 && b < 3) || (a < 3 && b > 5)) s += Rc(px + (a - 4.5) * z, py + (b - 4.5) * z, z, z, '#0b1220'); return s; };
      const it = m === 0 ? qr(x, 80, 3) : m === 1 ? Rc(x - 20, 66, 40, 28, W, 9) + Pg([[x - 10, 92], [x - 2, 92], [x - 12, 102]], W) + T(x, 80, 'FTA1', { c: '#0b1220', s: 11 }) : Pg([[x - 14, 60], [x + 6, 60], [x + 14, 68], [x + 14, 100], [x - 14, 100]], W) + T(x, 84, 'W&amp;B', { c: '#0b1220', s: 10 });
      return { cap: L('No server in between', 'Sin servidor por medio'), big: SH[m][0], word: 1, col: PINK, say: SH[m][1], vb: '0 0 360 180', pic: phone(70, Plane(70, 45, 0, 1.2) + T(70, 145, L('yours', 'el tuyo'), { s: 11 })) + phone(290, (t > 1 ? Plane(290, 45, 0, 1.2, cG) + T(290, 105, L('check it', 'revísalo'), { s: 12, c: cG }) : '') + T(290, 145, L('theirs', 'el suyo'), { s: 11 })) + (t <= 1 ? it : '') };
    },
  };

  /* ---------- Learn ---------- */
  const ang = (v) => log10(v / 10) * 360, wrapRing = (v) => { while (v >= 100) v /= 10; while (v < 10) v *= 10; return v; };
  const ringTicks = []; for (let v = 10; v < 100; v += v < 20 ? 0.5 : v < 50 ? 1 : 2) ringTicks.push(v);
  const LAB = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90];
  const Ring = (r, out, col) => ringTicks.map((v) => { const [x, y] = U(ang(v)), n = LAB.includes(v) ? 9 : 5; return Ln(x * r, y * r, x * (r + (out ? n : -n)), y * (r + (out ? n : -n)), col, 1); }).join('') + LAB.map((v) => { const [x, y] = U(ang(v)), q = r + (out ? 18 : -18); return T(x * q, y * q, v, { s: out ? 11 : 10, r: ang(v), c: v === 60 && !out ? cO : '' }); }).join('');
  let ringO, ringI;
  D['flight-computer'] = {
    s: { gs: 120, min: 45 }, c: [S('gs', L('Turn the disc: speed over ▲60', 'Gira el disco: velocidad sobre el ▲60'), 60, 250, 5, kt), S('min', L('Move the cursor: minutes', 'Mueve el cursor: minutos'), 5, 100, 1, mn)],
    cx: 180, cy: 150, rose: (s, a, first, r) => { if (first) { s.grab = r > 105 ? 1 : 0; s.a0 = a; s.g0 = s.gs; } if (s.grab) { const m = wrapRing(pow(10, C.norm(a - (ang(wrapRing(s.gs)) - ang(60))) / 360 + 1)); s.min = max(5, round(m)); } else { const g = s.g0 * pow(10, C.diff(a, s.a0) / 360); s.gs = min(250, max(60, round(g))); } },
    v: ({ gs, min: m }) => {
      const d = gs * m / 60, rot = ang(wrapRing(gs)) - ang(60), cu = rot + ang(wrapRing(m)); ringO ||= Ring(118, 1, '#ffffffcc'); ringI ||= Ring(114, 0, '#ffffffcc'); const [x, y] = U(cu), [ix, iy] = U(rot + ang(60));
      return { cap: L('Read on the outer ring', 'Lee en el aro de fuera'), big: nf(wrapRing(d), 1), col: VIO, say: L(`The scale has no zeros: at ${gs} kt for ${m} min that is ${nf(d)} NM.`, `La escala no lleva ceros: a ${gs} kt durante ${m} min son ${nf(d)} NM.`), vb: '30 0 300 300', pic: `<g transform="translate(180 150)">${Ci(0, 0, 147, '#0b1220')}${ringO}${Ci(0, 0, 116, '#1a2338')}<g transform="rotate(${p1(rot)})">${ringI}</g>${Pg([[ix * 113, iy * 113], [ix * 98 + iy * 7, iy * 98 - ix * 7], [ix * 98 - iy * 7, iy * 98 + ix * 7]], cO)}${Ln(x * 34, y * 34, x * 146, y * 146, cH, 2.5)}${Ci(x * 146, y * 146, 6, cH)}${T(0, -10, L('outside NM', 'fuera NM'), { s: 11 })}${T(0, 8, L('inside MIN', 'dentro MIN'), { s: 11, c: cO })}</g>` };
    },
  };
  const Dial = (cx, rot, inner) => Ci(cx, 270, 52, '#0b122099', 'stroke="#ffffff99"') + `<g transform="rotate(${p1(rot)} ${cx} 270)">${Ticks(cx, 270, 50, 10, 4)}${Array.from({ length: 12 }, (_, i) => { const [x, y] = U(i * 30); return T(cx + x * 37, 270 + y * 37, { 0: 'N', 3: 'E', 6: 'S', 9: L('W', 'O') }[i] || i * 3, { s: 9, r: i * 30 }); }).join('')}</g>` + Pg([[cx, 219], [cx - 5, 211], [cx + 5, 211]], cO) + inner;
  D['vor-adf'] = {
    s: { p: [80, 160], obs: 90, hdg: 40, fly: 0 }, c: [S('obs', 'OBS', 0, 355, 5, deg3), S('hdg', L('Aircraft heading', 'Rumbo del avión'), 0, 355, 5, deg3)],
    tick: (s, dt) => { if (!s.fly) return false; const [x, y] = U(s.hdg); s.p = [s.p[0] + x * dt * 22, s.p[1] + y * dt * 22]; if (s.p[0] < 12 || s.p[0] > 348 || s.p[1] < 12 || s.p[1] > 192) { s.p = [min(347, max(13, s.p[0])), min(191, max(13, s.p[1]))]; s.fly = 0; } return true; },
    act: (s) => { s.fly = s.fly ? 0 : 1; }, pt: (s, i, x, y) => { s.p = [min(347, max(13, x)), min(191, max(13, y))]; },
    v: ({ p, obs, hdg, fly }) => {
      const V = [170, 95], Nn = [290, 60], br = (a, b) => C.norm(atan2(b[0] - a[0], a[1] - b[1]) / R), rad = br(V, p), off = C.diff(obs, rad), from = abs(off) < 90, dev = from ? off : C.diff(rad + 180, obs), flag = abs(abs(off) - 90) <= 3 || Math.hypot(p[0] - V[0], p[1] - V[1]) < 5, cen = !flag && abs(dev) <= 2, rb = C.norm(br(p, Nn) - hdg), o = U(obs), dx = max(-5, min(5, dev / 2)) * 5;
      return { cap: L('You are on radial', 'Estás en el radial'), big: deg3(rad).slice(0, 3), col: flag ? PINK : cen ? TEAL : VIO, say: flag ? L('OFF: the radio cannot tell TO from FROM here.', 'OFF: aquí no se distingue entre TO y FROM.') : cen ? L(`Needle centred, ${from ? 'FROM' : 'TO'}: you are on the line you set.`, `Aguja centrada, ${from ? 'FROM' : 'TO'}: estás en la línea que has puesto.`) : L(`The line is to the ${lr(dev)} when you face ${deg3(obs)}.`, `La línea queda a la ${lr(dev)} si miras hacia ${deg3(obs)}.`), pills: [['CDI', flag ? 'OFF' : `${from ? 'FROM' : 'TO'} · ${nf(abs(dev))}°`], [L('Relative bearing to NDB', 'Marcación relativa al NDB'), deg3(rb)]], vb: '0 0 360 326',
        pic: Chart(204) + Ln(V[0] - o[0] * 95, V[1] - o[1] * 95, V[0] + o[0] * 95, V[1] + o[1] * 95, cO, 2.5, '7 7') + Ci(V[0], V[1], 58, 'none', 'stroke="#ffffff55"') + Ticks(V[0], V[1], 58, 30, 5) + Ln(V[0], V[1], p[0], p[1], '#4fe3ff99', 1.5) + Ci(V[0], V[1], 6, '#0b1220', `stroke="${cH}" stroke-width="3"`) + T(V[0], V[1] + 18, 'VOR', { c: cH }) + Ci(Nn[0], Nn[1], 8, 'none', `stroke="${cW}" stroke-width="2.5" stroke-dasharray="2 2.5"`) + T(Nn[0], Nn[1] + 20, 'NDB', { c: cW }) + Ci(p[0], p[1], 20, '#ffffff1a', 'stroke="#ffffff66" data-pt="0" style="cursor:grab"') + `<g pointer-events="none">${Plane(p[0], p[1], hdg, 1.3)}</g>`
          + Dial(100, -obs, Ln(100 + dx, 246, 100 + dx, 294, flag ? '#ffffff66' : cen ? cG : cW, 3.5) + Ci(100, 270, 3, 'none', 'stroke="#fff"') + (flag ? Tag(118, 258, 'OFF', '#ff2f6d', W, 9) : T(119, from ? 283 : 257, from ? 'FROM' : 'TO', { s: 9 }))) + Dial(260, -hdg, `<g transform="rotate(${p1(rb)} 260 270)">${Ar(260, 292, 260, 241, cW, 2.5)}</g>` + Plane(260, 270, 0, 0.7)),
        after: `<div class="row"><button type="button" data-act="fly">${fly ? L('Pause', 'Pausa') : L('Fly', 'Volar')}</button></div>` };
    },
  };
  // Exercises keep their own state, with a text box.
  const pick = (a) => a[floor(Math.random() * a.length)];
  const newEx = () => {
    const g = pick([80, 90, 100, 110, 120, 140, 150]), m = pick([10, 15, 20, 25, 35, 40, 45, 50]), ff = pick([18, 20, 24, 30, 36, 40]), w = pick([10, 15, 20, 25, 30]), a = pick([20, 30, 40, 50, 60]);
    return pick([
      { q: L(`You fly at ${g} kt for ${m} min. How far do you go?`, `Vuelas a ${g} kt durante ${m} min. ¿Qué distancia recorres?`), u: 'NM', r: g * m / 60, tol: 0.02, how: `${g} × ${m} ÷ 60 = ${nf(g * m / 60, 1)} NM` },
      { q: L(`You burn ${ff} L/h. How much in ${m} min?`, `Gastas ${ff} L/h. ¿Cuánto en ${m} min?`), u: 'L', r: ff * m / 60, tol: 0.02, how: `${ff} × ${m} ÷ 60 = ${nf(ff * m / 60, 1)} L` },
      { q: L(`Runway 36, wind ${deg3(a)} at ${w} kt. What is the crosswind?`, `Pista 36, viento de ${deg3(a)} a ${w} kt. ¿Cuánto viento cruzado hay?`), u: 'kt', r: w * sin(a * R), abs: 2, how: `${w} × sin ${a}° = ${nf(w * sin(a * R), 1)} kt` },
    ]);
  };
  D.exercises = {
    s: { e: null, ans: '', st: 0 },
    v: (s) => { s.e ||= newEx(); const { e, ans, st } = s; return { cap: L('Exercise', 'Ejercicio'), big: st === 1 ? L('Correct', 'Correcto') : st === 2 ? L('Not quite', 'Casi') : st === 3 ? L('Solution', 'Solución') : '?', word: st > 0, col: st === 1 ? GREEN : st === 2 ? ORA : VIO, say: e.q, html: `<form class="ask"><label>${L('Your answer', 'Tu respuesta')} (${e.u})<input inputmode="decimal" autocomplete="off" name="a" value="${ans.replace(/[^\d.,-]/g, '')}"></label><button type="submit">${L('Check', 'Comprobar')}</button></form>${st === 1 || st === 3 ? `<p class="how">${e.how}</p>` : ''}<div class="row"><button type="button" data-act="sol">${L('Show solution', 'Ver la solución')}</button><button type="button" data-act="new">${L('New exercise', 'Otro ejercicio')}</button></div>` }; },
    act: (s, a) => { if (a === 'sol') s.st = 3; else { s.e = newEx(); s.ans = ''; s.st = 0; } },
    submit: (s, v) => { const n = parseFloat(v.replace(',', '.')); s.ans = v; if (!Number.isNaN(n)) s.st = abs(n - s.e.r) <= (s.e.abs || s.e.r * s.e.tol + 0.05) ? 1 : 2; },
  };
  const RQ = [
    ['METAR LEMG 120630Z 32008KT 9999 FEW020 BKN045 17/09 Q1018', L('What is the ceiling?', '¿Cuál es el techo?'), ['2,000 ft', '4,500 ft', '450 ft', L('No ceiling', 'No hay techo')], 1, 'BKN045', L('The lowest BKN or OVC layer. FEW020 does not count.', 'La capa BKN u OVC más baja. FEW020 no cuenta.')],
    ['METAR LEBB 121800Z 29018G32KT 6000 RA OVC014 11/10 Q0998', L('What is the wind?', '¿Qué viento hay?'), [L('Towards 290°, 18 kt', 'Hacia 290°, 18 kt'), L('From 290°, 32 kt', 'De 290°, 32 kt'), L('From 290°, 18 kt gusting 32', 'De 290°, 18 kt con rachas de 32'), L('From 029°, 18 kt', 'De 029°, 18 kt')], 2, '29018G32KT', L('Three digits for where it comes from, two for the speed, G for the gusts.', 'Tres cifras de dónde viene, dos de velocidad y la G para las rachas.')],
    ['METAR LEAS 130700Z 00000KT 0400 FG VV001 06/06 Q1027', L('What does FG mean?', '¿Qué significa FG?'), [L('Mist', 'Neblina'), L('Smoke', 'Humo'), L('Hail', 'Granizo'), L('Fog', 'Niebla')], 3, 'FG', L('Fog: visibility under 1,000 m. Mist is BR.', 'Niebla: menos de 1.000 m de visibilidad. La neblina es BR.')],
    ['METAR LEPA 141400Z 08010KT CAVOK 24/M02 Q1022', L('What is the dew point?', '¿Cuál es el punto de rocío?'), ['24 °C', '2 °C', '−2 °C', '−24 °C'], 2, '24/M02', L('Temperature / dew point. M means minus.', 'Temperatura / punto de rocío. La M es menos.')],
  ];
  D['metar-practice'] = {
    s: { i: 0, a: -1, ok: 0, n: 0 }, act: (s, a) => { if (a === 'next') { s.i = (s.i + 1) % RQ.length; s.a = -1; } else if (s.a < 0) { s.a = +a; s.n++; if (s.a === RQ[s.i][3]) s.ok++; } },
    v: ({ i, a, ok, n }) => { const [m, q, op, r, g, why] = RQ[i], fix = (t) => (es ? t.replace(/(\d),(\d{3})/, '$1.$2') : t); return { cap: L('Practice report', 'Informe de práctica'), big: `${ok}/${n}`, col: a < 0 ? BLUE : a === r ? GREEN : ORA, say: a < 0 ? q : why, html: `<div class="code">${m.split(' ').map((w) => `<span class="${a >= 0 && w === g ? 'on' : ''}">${w}</span>`).join('')}</div><div class="opts">${op.map((o, k) => `<button type="button" data-act="${k}" ${a >= 0 ? 'disabled' : ''} class="${a >= 0 && k === r ? 'good' : a === k ? 'bad' : ''}">${fix(o)}</button>`).join('')}</div>${a >= 0 ? `<div class="row"><button type="button" data-act="next">${L('Next question', 'Siguiente pregunta')}</button></div>` : ''}` }; },
  };
  const GL = [
    ['QNH', '', 'Altimeter setting that makes the altimeter read the aerodrome elevation on the ground, and altitude above mean sea level in flight.'], ['ETP', 'Equal time point', 'Point along a route from which it takes the same time to continue to the destination as to return, taking the wind into account.'], ['PNR', 'Point of no return', 'Furthest point along a route from which you can still return to the departure aerodrome with the fuel available (minus reserves).'],
    ['WCA', 'Wind correction angle', 'Angle between course and heading needed to cancel the drift: you turn the nose into the wind so the track stays on the course.'], ['Density altitude', '', 'Altitude in the standard atmosphere that has the same air density as now. High DA (hot, high) means longer take-off runs and poorer climb.'], ['TODA', 'Take-off distance available', 'TORA plus any clearway: the distance available to reach the screen height (AIP declared distance).'],
    ['Radial', '', 'Magnetic bearing from a VOR station. Flying the 090 radial outbound means flying east away from it.'], ['TEMPO', 'Temporary', 'TAF change group: temporary fluctuations, each lasting less than an hour and in total less than half of the period.'], ['SIGMET', 'Significant meteorological information', 'Warning of hazardous weather for all aircraft: severe turbulence or icing, thunderstorms, volcanic ash, and others.'], ['MTOW', 'Maximum take-off weight', 'The highest weight at which the aircraft is allowed to start the take-off.'],
  ];
  D.glossary = {
    s: { q: '' }, input: (s, v) => { s.q = v; },
    v: ({ q }) => { const f = q.trim().toLowerCase(), l = GL.filter((g) => g.join(' ').toLowerCase().includes(f)); return { cap: L('Sample of 10 terms', 'Muestra de 10 términos'), big: String(l.length), col: TEAL, say: l.length ? L('Search by term, by abbreviation or by any word in the definition.', 'Busca por término, por siglas o por cualquier palabra de la definición. En la app las definiciones están en inglés.') : L('Not in this sample. The app has more than 100.', 'No está en esta muestra. En la app hay más de 100.'), top: `<label class="find">${L('Search', 'Buscar')}<input type="search" placeholder="QNH, wind, fuel…"></label>`, html: `<ul class="terms" ${es ? 'lang="en"' : ''}>${l.slice(0, 4).map((g) => `<li><b>${g[0]}</b> <i>${g[1]}</i><p>${g[2]}</p></li>`).join('')}</ul>` }; },
  };
  D.progress = {
    s: { r: [1, 1, 0, 1, 1, 1, 0, 1], run: 1, d: 3 }, act: (s, a) => { if (a === 'day') { s.d++; } else { const ok = a === 'ok' ? 1 : 0; s.r = s.r.concat(ok).slice(-20); s.run = ok ? s.run + 1 : 0; } },
    v: ({ r, run, d }) => { const k = r.filter(Boolean).length / r.length; return { cap: L('Wind triangle', 'Triángulo de viento'), big: nf(k * 100), unit: '%', col: scale([0.3, PINK], [0.6, YEL], [0.85, GREEN])(k), say: L(`Last ${r.length} answers. Current run: ${run}.`, `Últimas ${r.length} respuestas. Racha actual: ${run}.`), pills: [[L('Day streak', 'Días seguidos'), d]], vb: '0 0 360 60', pic: r.map((x, i) => Ci(20 + i * 17, 14, 6, x ? cG : cP)).join('') + Rc(12, 38, 336, 10, '#0b122066', 5) + Rc(12, 38, 336 * k, 10, W, 5), after: `<div class="row"><button type="button" data-act="ok">${L('I got it right', 'Acierto')}</button><button type="button" data-act="no">${L('I got it wrong', 'Fallo')}</button><button type="button" data-act="day">${L('Practise tomorrow too', 'Practicar también mañana')}</button></div>` }; },
  };

  /* ---------- Runtime ---------- */
  const guide = document.querySelector('.guide'), IMG = guide.dataset.img;
  const live = new Map();

  function mount(sec) {
    const id = sec.id, d = D[id], box = sec.querySelector('.demo');
    if (!d || live.has(id)) return live.get(id);
    const s = structuredClone(d.s), q = (c) => box.querySelector(c);
    box.innerHTML = `<div class="stage"><canvas aria-hidden="true"></canvas><p class="cap"></p><p class="big"></p><p class="say" role="status"></p><div class="pills"></div><div class="top-in"></div><div class="pic"></div><div class="after"></div></div><div class="panel"></div>`;
    const stage = q('.stage'), panel = q('.panel'), inst = { s, wind: [90, 10] };
    let shape = null;
    const set = (sel, html) => { const e = q(sel); if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } };
    const controls = () => [...(d.c || []), ...(d.more ? d.more(s) : [])].filter((c) => !c.when || c.when(s));

    function buildPanel() {
      const cs = controls(), key = cs.map((c) => c.key + c.lo + c.hi).join() + (d.more ? s.c : '');
      if (key === shape) return; shape = key;
      panel.hidden = !cs.length;
      panel.innerHTML = cs.map((c) => (c.opts
        ? `<fieldset><legend>${c.label}</legend><div class="seg">${c.opts.map(([v, t]) => `<label><input type="radio" name="${id}-${c.key}" value="${v}" data-k="${c.key}"><span>${t}</span></label>`).join('')}</div></fieldset>`
        : `<label class="sl"><span>${c.label}</span><output></output><input type="range" min="${c.lo}" max="${c.hi}" step="${c.step}" data-k="${c.key}"></label>`)).join('');
    }
    function syncPanel() {
      for (const c of controls()) {
        if (c.opts) panel.querySelectorAll(`[data-k="${c.key}"]`).forEach((r) => { r.checked = +r.value === s[c.key]; });
        else {
          const i = panel.querySelector(`[data-k="${c.key}"]`), v = Math.round(s[c.key] / c.step) * c.step, t = c.fmt(+v.toFixed(3));
          if (+i.value !== s[c.key]) i.value = s[c.key];
          i.style.setProperty('--f', (s[c.key] - c.lo) / (c.hi - c.lo) * 100 + '%');
          i.setAttribute('aria-valuetext', t); i.previousElementSibling.textContent = t;
        }
      }
    }
    const draw = () => {
      gid = 0; const v = d.v(s);
      buildPanel(); syncPanel();
      stage.style.setProperty('--c', css(v.col));
      stage.classList.toggle('dim', !!v.dim);
      set('.cap', v.cap); set('.big', v.big + (v.unit ? ` <small>${v.unit}</small>` : ''));
      q('.big').classList.toggle('word', !!v.word); q('.big').classList.toggle('small', !!v.small);
      set('.say', v.say || ''); set('.pills', (v.pills || []).map(([a, b]) => `<span><i>${a}</i><b>${b}</b></span>`).join(''));
      if (v.top) { if (!q('.top-in').firstChild) q('.top-in').innerHTML = v.top; }
      if (v.vb && !q('.pic svg')) q('.pic').innerHTML = `<svg viewBox="${v.vb}" aria-hidden="true"></svg>`;
      if (v.vb) { const g = q('.pic svg'); g.setAttribute('viewBox', v.vb); g.innerHTML = v.pic; } else if (v.html) { q('.pic').dataset.h === v.html || set('.pic', v.html); } else q('.pic').innerHTML = '';
      if (v.vb) delete q('.pic').dataset.h;
      set('.after', v.after || '');
      q('.pic').classList.toggle('grab', !!(v.drag || d.rose));
      inst.view = v; inst.wind = [s.wd ?? 250, s.ws ?? 10];
    };
    inst.draw = draw;
    inst.tick = (dt) => { if (d.tick && !inst.tween && d.tick(s, dt)) draw(); };

    panel.addEventListener('input', (e) => { const k = e.target.dataset.k; if (!k) return; inst.tween = null; s[k] = +e.target.value; d.pre?.(s, k); say(''); draw(); });
    const act = (e) => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act; d.act(s, a); draw(); box.querySelector(`[data-act="${CSS.escape(a)}"]`)?.focus({ preventScroll: true }); };
    stage.addEventListener('click', act);
    stage.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')) { e.preventDefault(); act(e); } });
    stage.addEventListener('submit', (e) => { e.preventDefault(); d.submit(s, new FormData(e.target).get('a')); draw(); });
    q('.top-in').addEventListener('input', (e) => { d.input(s, e.target.value); draw(); });

    // Drag on the drawing: a waypoint, the wind around the rose or a dial.
    let grab = null;
    const at = (e) => { const g = q('.pic svg'), m = g.getScreenCTM(); return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d]; };
    const move = (e, first) => {
      const [x, y] = at(e), v = inst.view;
      if (grab.pt != null) d.pt(s, grab.pt, x, y);
      else { const cx = d.cx ?? v.cx, cy = d.cy ?? v.cy, a = C.norm(atan2(x - cx, cy - y) / R); if (d.rose) d.rose(s, a, first, Math.hypot(x - cx, y - cy)); else { const c = d.c.find((z) => z.key === v.drag); s[v.drag] = round(a / c.step) * c.step % 360 || c.lo; if (c.lo === 10 && s[v.drag] === 10 && a > 350) s[v.drag] = 360; } }
      say(''); draw();
    };
    q('.pic').addEventListener('pointerdown', (e) => { const p = e.target.closest?.('[data-pt]'), v = inst.view; if (!p && !(v.drag || d.rose)) return; if (!e.target.closest('svg')) return; inst.tween = null; grab = { pt: p ? +p.dataset.pt : null }; q('.pic').setPointerCapture(e.pointerId); if (e.pointerType !== 'mouse') q('.pic').dataset.on = 1; move(e, true); });
    q('.pic').addEventListener('pointermove', (e) => grab && move(e, false));
    for (const n of ['pointerup', 'pointercancel']) q('.pic').addEventListener(n, () => { grab = null; });

    // "Try this": moves the controls to a case and says what to look at.
    const note = sec.querySelector('.note');
    const say = (t, b) => { if (note) note.textContent = t; sec.querySelectorAll('.try button').forEach((x) => x.setAttribute('aria-pressed', x === b)); };
    sec.querySelectorAll('.try button').forEach((b) => b.addEventListener('click', () => {
      // Anything the case does not mention goes back to its starting value.
      const to = { ...Object.fromEntries((d.c || []).map((c) => [c.key, d.s[c.key]])), ...Object.fromEntries(b.dataset.set.split(',').map((x) => { const [k, v] = x.split(':'); return [k, +v]; })) };
      const from = { ...s }, smooth = !still && Object.keys(to).filter((k) => (d.c || []).some((c) => c.key === k && !c.opts));
      for (const k in to) if (!smooth || !smooth.includes(k)) s[k] = to[k];
      if ('t' in s && !('t' in to)) s.t = id === 'radar' ? s.t : 0;
      say(b.dataset.say, b);
      if (smooth && smooth.length) { inst.tween = { t: 0, step: (dt) => { const w = inst.tween; w.t = min(1, w.t + dt / 0.7); const e = 1 - (1 - w.t) ** 3; for (const k of smooth) { const c = d.c.find((z) => z.key === k); s[k] = w.t === 1 ? to[k] : +(round((from[k] + (to[k] - from[k]) * e) / c.step) * c.step).toFixed(3); } if (w.t === 1) inst.tween = null; draw(); } }; } else draw();
      const r = stage.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.6) box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    }));
    live.set(id, inst); draw();
    return inst;
  }

  // Wind streaks of the stage in view, like the backgrounds of the app.
  let cur = null, last = 0;
  const bits = Array.from({ length: 34 }, () => [Math.random(), Math.random(), 0.4 + Math.random() * 0.6]);
  function streaks(sec, inst, dt) {
    const cv = sec.querySelector('canvas'); if (!cv) return;
    const w = cv.clientWidth, h = cv.clientHeight, k = min(2, devicePixelRatio || 1);
    if (cv.width !== round(w * k) || cv.height !== round(h * k)) { cv.width = round(w * k); cv.height = round(h * k); }
    const g = cv.getContext('2d'), [wd, ws] = inst.wind, [x, y] = U(wd + 180); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); if (!ws) return;
    g.lineWidth = 1.4; g.lineCap = 'round';
    for (const b of bits) { const v = (20 + ws * 5) * b[2], l = 10 + ws * b[2]; b[0] = (b[0] + x * v * dt / w + 1) % 1; b[1] = (b[1] + y * v * dt / h + 1) % 1; g.strokeStyle = `rgba(255,255,255,${0.26 * b[2]})`; g.beginPath(); g.moveTo(b[0] * w, b[1] * h); g.lineTo(b[0] * w - x * l, b[1] * h - y * l); g.stroke(); }
  }
  const loop = (now) => {
    const dt = min(0.05, (now - last) / 1000); last = now;
    if (cur) { const i = live.get(cur.id), r = cur.querySelector('.demo').getBoundingClientRect(); if (i && r.bottom > 0 && r.top < innerHeight) { if (i.tween) i.tween.step(dt); else if (!still) i.tick(dt); if (!still) streaks(cur, i, dt); } }
    requestAnimationFrame(loop);
  };

  // One tool at a time. Without scripts the page shows them all.
  const secs = [...guide.querySelectorAll('.tool-help')], links = [...document.querySelectorAll('.index a')];
  const wide = matchMedia('(min-width: 60rem)');
  function show(first) {
    const id = decodeURIComponent(location.hash.slice(1)), sec = secs.find((x) => x.id === id), home = !sec;
    guide.classList.toggle('picking', home);
    const on = sec || secs[0];
    for (const x of secs) x.hidden = x !== on;
    links.forEach((a) => { if (a.hash.slice(1) === on.id && !(home && !wide.matches)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    cur = on; mount(on);
    if (sec) { document.title = sec.querySelector('h2').textContent + ' · Wingdial'; }
    if (!first || sec) { (sec ? guide.querySelector('.view') : guide).scrollIntoView({ block: 'start' }); if (!first && sec) sec.querySelector('h2').focus({ preventScroll: true }); }
    const a = document.querySelector('.index a[aria-current]'), ix = document.querySelector('.index');
    if (a && wide.matches) { const t = a.offsetTop; if (t < ix.scrollTop || t > ix.scrollTop + ix.clientHeight - 60) ix.scrollTop = t - ix.clientHeight / 2; }
  }
  addEventListener('hashchange', () => show(false));
  // Search in the index: name, translation and keywords.
  const find = document.getElementById('find'), none = document.querySelector('.none');
  const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  find.addEventListener('input', () => {
    const f = plain(find.value.trim()); let n = 0;
    for (const a of links) { const ok = plain(a.dataset.find).includes(f); a.parentElement.hidden = !ok; if (ok) n++; }
    document.querySelectorAll('.index section').forEach((x) => { x.hidden = !x.querySelector('li:not([hidden])'); });
    none.hidden = n > 0;
  });
  find.closest('form').addEventListener('submit', (e) => { e.preventDefault(); const a = links.find((x) => !x.parentElement.hidden); if (a) location.hash = a.hash; });
  document.documentElement.classList.add('js');
  show(true);
  requestAnimationFrame(loop);
  globalThis.WDHelp = { D, mount, live };
})();
