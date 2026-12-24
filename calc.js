// Formulas of the interactive help. Ported from the calculation engine of the
// app (packages/flight_engine, docs/FORMULAS.md):
// a change there has to be made here too. No page code here.
(() => {
  const { PI, sin, cos, tan, asin, acos, atan, atan2, sqrt, abs, min, max, pow, log, exp, sign, floor, round } = Math;
  const R = PI / 180, KT = 1852 / 3600, FT = 0.3048;
  const norm = (d) => ((d % 360) + 360) % 360;
  const diff = (a, b) => { const d = norm(a - b); return d > 180 ? d - 360 : d; };

  // ISA troposphere (ICAO Doc 7488).
  const T0 = 288.15, P0 = 1013.25, LR = 0.0065, G = 9.80665, RG = 287.05287, N = G / (LR * RG);
  const isaT = (ft) => 15 - LR * ft * FT;
  const isaP = (ft) => P0 * pow(1 - (LR * ft * FT) / T0, N);
  const RHO0 = (P0 * 100) / (RG * T0);
  const paOf = (elev, qnh) => elev + ((T0 / LR) * (1 - pow(qnh / P0, 1 / N))) / FT;
  const density = (pa, oat) => {
    const rho = (isaP(pa) * 100) / (RG * (oat + 273.15));
    return {
      da: ((T0 / LR) * (1 - pow(rho / RHO0, 1 / (N - 1)))) / FT,
      dev: oat - isaT(pa), ratio: rho / RHO0, rule: pa + 120 * (oat - isaT(pa)),
    };
  };

  const A0 = sqrt(1.4 * RG * T0) / KT;
  const airspeed = (cas, pa, oat) => {
    const p = isaP(pa), qc = P0 * (pow(1 + 0.2 * (cas / A0) ** 2, 3.5) - 1);
    const mach = sqrt(5 * (pow(qc / p + 1, 2 / 7) - 1)), a = sqrt(1.4 * RG * (oat + 273.15)) / KT;
    return { mach, tas: mach * a, eas: A0 * mach * sqrt(p / P0), a, rule: cas * (1 + (0.02 * pa) / 1000) };
  };

  const wind = (rwy, dir, v) => ({ head: v * cos((dir - rwy) * R), cross: v * sin((dir - rwy) * R) });
  // Wind triangle; null when the wind is too strong to hold the course.
  const triangle = (course, tas, dir, v) => {
    const { head, cross } = wind(course, dir, v), s = cross / tas;
    if (abs(s) >= 1) return null;
    const wca = asin(s) / R, gs = tas * cos(wca * R) - head;
    return gs > 0 ? { wca, heading: norm(course + wca), gs, head, cross } : null;
  };

  const turn = (tas, bank) => {
    const rate = (G * tan(bank * R)) / (tas * KT) / R;
    return { rate, radius: tas / (20 * PI * rate), n: 1 / cos(bank * R), rateOne: atan((3 * R * tas * KT) / G) / R };
  };

  const FTNM = 1852 / FT;
  const profile = (from, to, gs, angle, rate) => {
    const grad = angle != null ? tan(angle * R) * FTNM : (rate * 60) / gs;
    const nm = abs(to - from) / grad;
    return { grad, nm, angle: atan(grad / FTNM) / R, fpm: (grad * gs) / 60, min: (nm / gs) * 60 };
  };

  // WGS-84: Vincenty inverse and rhumb line on the ellipsoid. Degrees, NM.
  const a = 6378137, f = 1 / 298.257223563, b = a * (1 - f), e2 = f * (2 - f);
  const wrap = (x) => x - 2 * PI * round(x / (2 * PI));
  const greatCircle = ([la1, lo1], [la2, lo2]) => {
    const l = wrap((lo2 - lo1) * R), u1 = atan((1 - f) * tan(la1 * R)), u2 = atan((1 - f) * tan(la2 * R));
    const s1 = sin(u1), c1 = cos(u1), s2 = sin(u2), c2 = cos(u2);
    let lam = l, sS, cS, sg, cA, cM, sL, cL;
    for (let i = 0; i < 200; i++) {
      sL = sin(lam); cL = cos(lam);
      sS = sqrt((c2 * sL) ** 2 + (c1 * s2 - s1 * c2 * cL) ** 2);
      if (!sS) return { nm: 0, start: 0, end: 0 };
      cS = s1 * s2 + c1 * c2 * cL; sg = atan2(sS, cS);
      const sA = (c1 * c2 * sL) / sS; cA = 1 - sA * sA; cM = cA ? cS - (2 * s1 * s2) / cA : 0;
      const c = (f / 16) * cA * (4 + f * (4 - 3 * cA)), was = lam;
      lam = l + (1 - c) * f * sA * (sg + c * sS * (cM + c * cS * (-1 + 2 * cM * cM)));
      if (abs(lam) > PI) return null;
      if (abs(lam - was) < 1e-12) break;
    }
    const u = (cA * (a * a - b * b)) / (b * b);
    const A = 1 + (u / 16384) * (4096 + u * (-768 + u * (320 - 175 * u)));
    const B = (u / 1024) * (256 + u * (-128 + u * (74 - 47 * u)));
    const d = B * sS * (cM + (B / 4) * (cS * (-1 + 2 * cM * cM) - (B / 6) * cM * (-3 + 4 * sS * sS) * (-3 + 4 * cM * cM)));
    return {
      nm: (b * A * (sg - d)) / 1852,
      start: norm(atan2(c2 * sL, c1 * s2 - s1 * c2 * cL) / R),
      end: norm(atan2(c1 * sL, -s1 * c2 + c1 * s2 * cL) / R),
    };
  };
  const iso = (p) => { const e = sqrt(e2), x = e * sin(p); return log(tan(PI / 4 + p / 2) * pow((1 - x) / (1 + x), e / 2)); };
  const arc = (p) => a * ((1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256) * p - ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * sin(2 * p)
    + ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * sin(4 * p) - ((35 * e2 ** 3) / 3072) * sin(6 * p));
  const rhumb = ([la1, lo1], [la2, lo2]) => {
    const p1 = la1 * R, p2 = la2 * R, dl = wrap((lo2 - lo1) * R), dp = iso(p2) - iso(p1);
    const q = abs(dp) > 1e-12 ? (arc(p2) - arc(p1)) / dp : (a / sqrt(1 - e2 * sin(p1) ** 2)) * cos(p1);
    return { nm: (sqrt(dp * dp + dl * dl) * abs(q)) / 1852, course: norm(atan2(dl, dp) / R) };
  };

  const pnrEtp = (tas, headOut, dist, end) => {
    const out = tas - headOut, home = tas + headOut;
    return { out, home, etp: (dist * home) / (out + home), pnr: (end * out * home) / (out + home) };
  };
  const intercept = (present, desired, inbound) => {
    const d = diff(present, desired), off = abs(d), angle = min(90, max(20, 2 * off));
    const course = norm(desired + (inbound ? 180 : 0)), s = (d >= 0 ? 1 : -1) * (inbound ? 1 : -1);
    return { off, angle, course, heading: norm(course + s * angle), right: s > 0 };
  };

  // Sunrise, sunset and civil twilight (NOAA). Minutes UTC, null if none.
  const solar = (jd) => {
    const t = (jd - 2451545) / 36525, l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
    const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * R, e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    const c = sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin(2 * m) * (0.019993 - 0.000101 * t) + sin(3 * m) * 0.000289;
    const om = (125.04 - 1934.136 * t) * R, app = l0 + c - 0.00569 - 0.00478 * sin(om);
    const eps = (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(om)) * R;
    const y = tan(eps / 2) ** 2, L2 = 2 * l0 * R;
    return {
      dec: asin(sin(eps) * sin(app * R)) / R,
      eq: (4 * (y * sin(L2) - 2 * e * sin(m) + 4 * e * y * sin(m) * cos(L2) - 0.5 * y * y * sin(2 * L2) - 1.25 * e * e * sin(2 * m))) / R,
    };
  };
  const sun = (utcMidnightMs, lat, lon) => {
    const jd = utcMidnightMs / 864e5 + 2440587.5;
    let noon = 720 - 4 * lon;
    for (let i = 0; i < 2; i++) noon = 720 - 4 * lon - solar(jd + noon / 1440).eq;
    const event = (zenith, dir) => {
      let t = noon;
      for (let i = 0; i < 4; i++) {
        const s = solar(jd + t / 1440), ch = (cos(zenith * R) - sin(lat * R) * sin(s.dec * R)) / (cos(lat * R) * cos(s.dec * R));
        if (abs(ch) > 1) return null;
        t = 720 - 4 * lon - s.eq + (dir * 4 * acos(ch)) / R;
      }
      return t;
    };
    return { noon, rise: event(90.833, -1), set: event(90.833, 1), dawn: event(96, -1), dusk: event(96, 1), high: 90 - abs(lat - solar(jd + noon / 1440).dec) };
  };

  // Weight and balance: loads are [weight, arm]; envelope is [arm, weight].
  const balance = (loads) => { const w = loads.reduce((s, l) => s + l[0], 0); return { w, cg: loads.reduce((s, l) => s + l[0] * l[1], 0) / w }; };
  const inside = (poly, x, y) => {
    let r = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[j];
      const cr = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
      if (abs(cr) < 1e-6 && (x - x1) * (x - x2) <= 0 && (y - y1) * (y - y2) <= 0) return true;
      if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) r = !r;
    }
    return r;
  };
  // Linear interpolation in a table of rows (pa) by columns (temperature).
  // Below the first row or column its values are used; beyond the last, null.
  const table = (g, pa, t) => {
    const br = (ax, x) => {
      if (x > ax[ax.length - 1]) return null;
      if (x <= ax[0]) return [0, 0, 0];
      let h = 1; while (ax[h] < x) h++;
      return [h - 1, h, (x - ax[h - 1]) / (ax[h] - ax[h - 1])];
    };
    const i = br(g.pa, pa), j = br(g.t, t);
    if (!i || !j) return null;
    const row = (r) => g.v[r][j[0]] + (g.v[r][j[1]] - g.v[r][j[0]]) * j[2];
    return row(i[0]) + (row(i[1]) - row(i[0])) * i[2];
  };
  const climb = (g, pa, oat, target) => {
    const top = g.pa[g.pa.length - 1], rate = (h) => table(g, h, oat - LR * FT * (h - pa));
    const pts = [[pa, rate(pa)]]; let ceiling = null, time = 0;
    for (let h = pa; h < top && pts[pts.length - 1][1] > 100;) {
      const h2 = min(top, h + 100), r = pts[pts.length - 1][1], r2 = rate(h2);
      pts.push([h2, r2]);
      if (r2 <= 100) ceiling = h + ((h2 - h) * (r - 100)) / (r - r2);
      h = h2;
    }
    for (let h = pa; h < target - 1e-9;) {
      const h2 = min(target, h + 100), r = rate(h), r2 = rate(h2);
      if (r <= 0 || r2 <= 0) { time = null; break; }
      time += ((h2 - h) * (1 / r + 1 / r2)) / 2; h = h2;
    }
    return { rate: pts[0][1], pts, ceiling, time };
  };

  // Flight category, US convention: ceiling in ft (null: none), SM.
  const category = (ceil, sm) => {
    const c = ceil == null ? 1e9 : ceil;
    return c < 500 || sm < 1 ? 'LIFR' : c < 1000 || sm < 3 ? 'IFR' : c <= 3000 || sm <= 5 ? 'MVFR' : 'VFR';
  };

  // Holding pattern: entry and pattern with wind. See the engine's
  // holding.dart for the reasoning. Everything magnetic, NM and minutes.
  const hold = ({ arrival, radial, right, alt = 5000, tas: tasKt, wd = 360, ws = 0 }) => {
    const tas = tasKt / 60, wE = (-ws / 60) * sin(wd * R), wN = (-ws / 60) * cos(wd * R);
    const rate = 60 * min(3, turn(tasKt, 25).rate), radius = tas / (rate * R);
    const side = right ? 1 : -1, inb = norm(radial + 180), outb = norm(radial), arr = norm(arrival + 180);
    const on = (c) => { const w = triangle(norm(c), tasKt, wd, ws); return [w.heading, w.gs / 60]; };
    const [arrH, arrGs] = on(arr), [inH, inGs] = on(inb), legMin = alt <= 14000 ? 1 : 1.5, i = inb * R;

    const at = (s, t) => {
      const h = s.h * R; let e, n, h2;
      if (!s.turn) { h2 = h; e = tas * t * sin(h); n = tas * t * cos(h); } else {
        const q = sign(s.turn) * radius; h2 = h + sign(s.turn) * rate * t * R;
        e = q * (cos(h) - cos(h2)); n = q * (sin(h2) - sin(h));
      }
      return [s.p[0] + e + wE * t, s.p[1] + n + wN * t, norm(h2 / R)];
    };
    const build = (p, h) => {
      const o = { p, h, segs: [], end: null };
      const alongOf = (q) => q[0] * sin(i) + q[1] * cos(i), acrossOf = (q) => side * (q[0] * cos(i) - q[1] * sin(i));
      const add = (phase, deg, min) => { const s = { phase, p: o.p, h: o.h, turn: deg, min }; o.segs.push(s); const e = at(s, min); o.p = [e[0], e[1]]; o.h = norm(o.h + deg); };
      const vel = () => [tas * sin(o.h * R) + wE, tas * cos(o.h * R) + wN];
      o.straight = (ph, m) => { if (m > 1e-9) add(ph, 0, m); if (ph === 'outbound') o.end = o.p; return o; };
      o.turn = (ph, d) => { if (abs(d) > 1e-9) add(ph, d, abs(d) / rate); return o; };
      o.along = () => alongOf(o.p); o.across = () => acrossOf(o.p);
      o.toAbeam = () => { const v = alongOf(vel()); return o.along() > 0 && v < 0 ? o.along() / -v : 0; };
      o.join = (target, dir, cut) => {
        const ph = 'turnInbound', full = norm(dir * (target - o.h)), copy = () => build(o.p, o.h);
        const take = (first, wait, last) => {
          const t = copy().turn(ph, dir * first).straight(ph, wait).turn(ph, dir * last);
          if (t.along() > -0.05 * tas) return false;
          o.segs.push(...t.segs);
          const x = t.along(); o.p = [x * sin(i), x * cos(i)]; o.h = norm(target); return true;
        };
        if (abs(copy().turn(ph, dir * full).across()) < 1e-3) return take(full, 0, 0);
        const angles = [];
        for (let x = cut; x >= 0.5; x -= 0.5) angles.push(x);
        for (let x = cut + 1; x <= 90; x++) angles.push(x);
        for (const x of angles) for (const last of [x, -x]) {
          const first = full - last;
          if (first < 0) continue;
          const c = copy().turn(ph, dir * first), v = acrossOf([tas * sin(c.h * R) + wE, tas * cos(c.h * R) + wN]);
          const before = c.across(), wait = abs(v) < 1e-9 ? -1 : -build(c.p, c.h).turn(ph, dir * last).across() / v;
          if (wait < 0 || before * v > 0) continue;
          if (take(first, wait, last)) return true;
        }
        return false;
      };
      return o;
    };

    const tau = 360 / rate;
    const solve = (m) => {
      const l = inGs * m, ae = l * sin(i) + wE * tau, an = l * cos(i) + wN * tau, aw = ae * wE + an * wN;
      const k = tas * tas - wE * wE - wN * wN, t = (aw + sqrt(aw * aw + k * (ae * ae + an * an))) / k;
      const heading = norm(atan2(-(ae + wE * t), -(an + wN * t)) / R), first = norm(side * (heading - inH));
      const q = build([0, 0], inH).turn('turnOutbound', side * first), ab = q.toAbeam();
      q.straight('outbound', t).turn('turnInbound', side * (360 - first)).straight('inbound', m);
      return { heading, min: t - ab, end: sqrt(q.end[0] ** 2 + q.end[1] ** 2), inMin: m, segs: q.segs };
    };
    let pat;
    for (let m = legMin; ; m += 1 / 60) { pat = solve(m); if (abs(diff(pat.heading, inb + 180)) <= 60 && pat.min >= 0.1) break; }

    const rel = norm(side * (arrH - inb));
    const entry = rel <= 110 || rel >= 290 ? 'direct' : rel <= 180 ? 'teardrop' : 'parallel';
    let alt2 = null;
    for (const [lim, lo, hi] of [[110, 'direct', 'teardrop'], [180, 'teardrop', 'parallel'], [290, 'parallel', 'direct']]) if (!alt2 && abs(rel - lim) <= 5) alt2 = entry === lo ? hi : lo;
    const entryH = entry === 'direct' ? pat.heading : on(entry === 'parallel' ? outb : outb - side * 30)[0];
    const first = entry === 'direct' ? side * norm(side * (entryH - arrH)) : diff(entryH, arrH);
    const far = 1.45 * pat.end, start = [far * sin(arrival * R), far * cos(arrival * R)];
    const toOut = () => { const q = build(start, arrH).straight('toFix', far / arrGs); q.p = [0, 0]; return q.turn('turnOutbound', first); };
    const leg = entry === 'direct' ? toOut().toAbeam() + pat.min : legMin;
    let path;
    for (let m = leg; m < leg + 10; m += 1 / 12) {
      path = toOut().straight('outbound', m);
      if (path.join(inH, entry === 'parallel' ? -side : side, entry === 'parallel' ? 45 : 30)) break;
    }
    path.straight('inbound', -path.along() / inGs);
    const total = (s) => s.reduce((x, y) => x + y.min, 0);
    const pose = (segs, t) => { for (const s of segs) { if (t < s.min) return [...at(s, t), s.phase]; t -= s.min; } const s = segs[segs.length - 1]; return [...at(s, s.min), s.phase]; };
    const line = (segs) => segs.flatMap((s) => { const n = s.turn ? max(3, round(abs(s.turn) / 8)) : 1; return Array.from({ length: n + 1 }, (_, k) => at(s, (s.min * k) / n)); });
    const T1 = total(path.segs), T2 = total(pat.segs);
    return {
      entry, alternative: alt2, inbound: inb, outbound: outb, entryHeading: entryH, firstTurn: first,
      inHeading: inH, outHeading: pat.heading, outMin: pat.min, inMin: pat.inMin, end: pat.end, lapMin: T2, entryMin: T1,
      entryLine: line(path.segs), lapLine: line(pat.segs),
      poseAt: (t) => (t < T1 ? pose(path.segs, t) : pose(pat.segs, (t - T1) % T2)),
    };
  };

  globalThis.WDCalc = { R, norm, diff, isaT, isaP, paOf, density, airspeed, wind, triangle, turn, profile, greatCircle, rhumb, pnrEtp, intercept, sun, balance, inside, table, climb, category, hold };
})();
