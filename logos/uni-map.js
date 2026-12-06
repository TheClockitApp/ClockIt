/* Karten-Modul für die Hochschul-Karte (Canvas, ohne externe Bibliothek).
   - Eine Kamera (Mitte lon/lat + Maßstab s in Pixel pro Breitengrad) für alles.
   - Weit herangezoomt: flache Karte. Herausgezoomt: sie rundet sich stufenlos zum Globus (Orthographie).
   - Hochschulen: Punkte, die beim Hineinzoomen zu Logo-Plaketten wachsen (so groß, wie der Platz zum Nachbarn erlaubt);
     Beschriftungen ohne Überlappung, Länder- und Regionsnamen (Bundesländer, Kantone, Provinzen …) ab passendem Zoom.
     Hochschulen am selben Ort werden minimal auseinandergerückt (Sechseck-Raster), damit sich ihre Plaketten nicht verdecken.
   Daten: window.WORLD_MAP (map-data.js, erzeugt von tools/build-map.py), window.GEO (geo-data.js: Hintergrund-Kontinente, Meere, Bundesländer;
          states-data.js: Kantone/Provinzen, erzeugt von tools/build-states.py), window.COUNTRIES (app-data.js).
   Regionen: GEO.states = [{c: Ländercode (Standard 'DE'), n: Name, lab: Beschriftungspunkt, ring}] – jedes Land mit Einträgen bekommt automatisch
          Regionsflächen, -namen, Hover/Klick und Zoom (fitState). Die Schwelle, ab der sie erscheinen, richtet sich nach der Größe des Landes.
   API: UniMap.init(canvas, hooks) / setUnis(list) / setSelection({country,region}) / fitEurope / fitCountry / fitState(name, country) / fitUnis / zoomBy / toGlobe / resize
        / stateAt(country, lon, lat) / hasStates(country)    hooks: onUni(id), onCountry(c), onState(name, country), tip(hit, x, y) */
window.UniMap = (function () {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const COL = { bg: '#0d1420', space: '#05070b', land: '#2b2d36', stroke: '#5b5f6e', on: '#3a5248', hover: '#52786a', sel: '#4b7766',
    st: ['#3a5248', '#40594e', '#355045', '#436053'], stStroke: 'rgba(175,220,200,.6)' };
  const SMAX = 9000;
  let cv, ctx, W = 0, H = 0, dpr = 1, hooks = {}, raf = 0, lastT = 0;
  const cam = { lon: 10, lat: 50, s: 20 };
  let tgt = null, tween = null, fitted = false;
  const pj = { b: 0, R: 1, sl: 0, cl: 1 };
  let px = 0, py = 0;
  let unis = [], clickable = new Set(), sel = { country: '', region: '' };
  let hov = { t: '', k: '', c: '' }, mouse = null, labelsBusy = false, hi = false;
  const rg = sh => (hi && sh.rh) ? sh.rh : sh.ring;   // Umriss in der aktuellen Detailstufe
  const shapes = [], stateInfo = {}, strokes = [], lakes = [], mainShape = {}, shapesBy = {}, stCountries = {}; let hiGeo = null;
  const imgs = {};
  const metric = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const wrapLon = d => ((d + 540) % 360) - 180;
  const ref = () => Math.max(1, Math.min(W, H * 1.15));   // Bezugsgroesse: bei breiten Karten zaehlt die Hoehe
  const sMin = () => 0.3 * ref() / 57.29578;

  // ---------- Daten vorbereiten ----------
  function boxOf(r) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; r.forEach(p => { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; }); return [a, b, c, d]; }
  function ringArea(r) { let a = 0, la = 0; for (let i = 0; i < r.length - 1; i++) { a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; la += r[i][1]; } return Math.abs(a) / 2 * Math.cos(la / Math.max(1, r.length - 1) * D2R); }
  function chaikin(p, n) {   // Ecken abrunden; offene Linien behalten ihre Endpunkte (Knoten bleiben fest), geschlossene Ringe werden zyklisch geglättet
    const closed = p.length > 3 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1];
    for (let it = 0; it < n; it++) {
      const o = [], L = closed ? p.length - 1 : p.length;
      if (closed) {
        for (let i = 0; i < L; i++) { const a = p[i], b = p[(i + 1) % L]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
        o.push([o[0][0], o[0][1]]);
      } else {
        o.push(p[0]);
        for (let i = 0; i < L - 1; i++) {
          const a = p[i], b = p[i + 1];
          if (i > 0) o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
          if (i < L - 2) o.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
        }
        o.push(p[L - 1]);
      }
      p = o;
    }
    return p;
  }
  function pip(ring, x, y) {
    let ins = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }
  function buildLevel(n) {   // Linienstücke laden und glätten: Küsten/Flüsse (c, r) per Chaikin-Verfeinerung, Grenzen (b) bleiben gerade.
    // Beide Nachbarn eines Grenzstücks benutzen dieselben Punkte, deshalb gibt es keine Lücken.
    const wm = window.WORLD_MAP || { arcs: {}, countries: [], lakes: [] }, arcs = {}, st = [], rings = [], lk = [];
    Object.keys(wm.arcs).forEach(id => {
      const k = wm.arcs[id][0], f = wm.arcs[id][1], pts = [];
      for (let i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]]);
      const sm = (k === 'c' || k === 'r') ? chaikin(pts, n) : pts;
      arcs[id] = sm;
      if (k !== 'e') st.push({ k: k === 'c' ? 'c' : 'b', pts: sm, box: boxOf(sm) });
    });
    const ringOf = ids => { let pts = []; ids.forEach((id, n) => { const rev = id.charAt(0) === '~', a = arcs[rev ? id.slice(1) : id], q = rev ? a.slice().reverse() : a; pts = pts.concat(n ? q.slice(1) : q); }); return pts; };
    wm.countries.forEach(ce => ce[1].forEach(ids => rings.push(ringOf(ids))));
    (wm.lakes || []).forEach(f => { const pts = []; for (let i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]]); pts.push(pts[0]); const r = chaikin(pts, n > 2 ? 3 : 1); lk.push({ ring: r, box: boxOf(r) }); });
    return { strokes: st, rings, lakes: lk };
  }
  function ensureHi() {   // feinere Küstenlinien erst beim starken Hineinzoomen berechnen (spart Speicher und Zeit beim Start)
    if (hiGeo) return hiGeo;
    hiGeo = buildLevel(4); shapes.forEach((sh, i) => { sh.rh = hiGeo.rings[i]; });
    return hiGeo;
  }
  function prepare() {
    if (shapes.length) return;
    const wm = window.WORLD_MAP || { arcs: {}, countries: [], labels: {}, names: {}, lakes: [] }, g = window.GEO || { land: [], water: [], states: [] };
    const L = buildLevel(2); L.strokes.forEach(x => strokes.push(x)); L.lakes.forEach(x => lakes.push(x));
    let n = 0;
    wm.countries.forEach(ce => ce[1].forEach(() => {
      const ring = L.rings[n++], sh = { c: ce[0], ring, rh: null, box: boxOf(ring), area: ringArea(ring) };
      shapes.push(sh); (shapesBy[ce[0]] = shapesBy[ce[0]] || []).push(sh);
      if (!mainShape[ce[0]] || sh.area > mainShape[ce[0]].area) mainShape[ce[0]] = sh;
    }));
    // Regionen (Bundesländer, Kantone, Provinzen …) je Land gruppieren; Standard-Land ist DE (alte Einträge ohne c)
    (g.states || []).forEach(s => {
      const c = s.c || 'DE'; if (!shapesBy[c]) return;
      const o = stCountries[c] || (stCountries[c] = { list: [], k: 1, done: false });
      o.list.push({ n: s.n, ring: s.ring, lab: s.lab, box: boxOf(s.ring), c });
    });
    // Größenfaktor: Deutschland (7,6° hoch) = 1; kleinere Länder (Schweiz, Niederlande) blenden ihre Regionen bei entsprechend stärkerem Zoom ein
    Object.keys(stCountries).forEach(c => { const b = mainShape[c].box, cl = Math.cos((b[1] + b[3]) / 2 * D2R); stCountries[c].k = clamp(7.6 / Math.max(b[3] - b[1], (b[2] - b[0]) * cl), 0.5, 8); });
  }
  const stAlpha = c => { const o = stCountries[c]; return o ? smooth((cam.s - 35 * o.k) / (45 * o.k)) : 0; };   // Sichtbarkeit der Regionsflächen
  function inCountry(c, lon, lat) {
    const l = shapesBy[c]; if (!l) return false;
    for (const sh of l) { if (lon < sh.box[0] || lon > sh.box[2] || lat < sh.box[1] || lat > sh.box[3]) continue; if (pip(sh.ring, lon, lat)) return true; }
    return false;
  }
  function stateAtPoint(c, lon, lat) {
    const o = stCountries[c]; if (!o || !inCountry(c, lon, lat)) return null;
    for (let i = o.list.length - 1; i >= 0; i--) { const st = o.list[i]; if (lon < st.box[0] || lon > st.box[2] || lat < st.box[1] || lat > st.box[3]) continue; if (pip(st.ring, lon, lat)) return st; }
    return null;
  }
  // Sichtbare Fläche je Region per Raster (Schnitt aus Regions-Polygon und Landesumriss, spätere Regionen überdecken frühere).
  // Beschriftungspunkt = tiefster Punkt im Inneren (Distanztransformation), nicht der Schwerpunkt:
  // Brandenburg umschließt Berlin, sein Schwerpunkt läge sonst mitten in Berlin. Wird erst bei Bedarf berechnet (je Land einmal).
  function ensureStateInfo(c) {
    const o = stCountries[c]; if (!o || o.done) return; o.done = true;
    const list = o.list, ms = mainShape[c], bx = ms.box;
    const DX = (bx[2] - bx[0]) / 110, DY = (bx[3] - bx[1]) / 150, nx = Math.ceil((bx[2] - bx[0]) / DX) + 1, ny = Math.ceil((bx[3] - bx[1]) / DY) + 1;
    const own = new Int16Array(nx * ny).fill(-1);
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      const lon = bx[0] + ix * DX, lat = bx[1] + iy * DY;
      if (!pip(ms.ring, lon, lat)) continue;
      for (let i = list.length - 1; i >= 0; i--) {
        const st = list[i]; if (lon < st.box[0] || lon > st.box[2] || lat < st.box[1] || lat > st.box[3]) continue;
        if (pip(st.ring, lon, lat)) { own[iy * nx + ix] = i; break; }
      }
    }
    const INF = 1e6, dist = new Float32Array(nx * ny), at = (x, y) => (x < 0 || y < 0 || x >= nx || y >= ny) ? -2 : own[y * nx + x];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const w = own[y * nx + x]; if (w < 0) { dist[y * nx + x] = 0; continue; }
      dist[y * nx + x] = (at(x - 1, y) !== w || at(x + 1, y) !== w || at(x, y - 1) !== w || at(x, y + 1) !== w) ? 1 : INF;
    }
    const relax = (x, y, dx, dy, w) => { const q = own[y * nx + x]; if (q < 0) return; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= nx || Y >= ny || own[Y * nx + X] !== q) return; const v = dist[Y * nx + X] + w; if (v < dist[y * nx + x]) dist[y * nx + x] = v; };
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { relax(x, y, -1, 0, 1); relax(x, y, 0, -1, 1); relax(x, y, -1, -1, 1.41); relax(x, y, 1, -1, 1.41); }
    for (let y = ny - 1; y >= 0; y--) for (let x = nx - 1; x >= 0; x--) { relax(x, y, 1, 0, 1); relax(x, y, 0, 1, 1); relax(x, y, 1, 1, 1.41); relax(x, y, -1, 1, 1.41); }
    const acc = {};
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      const w = own[iy * nx + ix]; if (w < 0) continue;
      const nm = list[w].n, lon = bx[0] + ix * DX, lat = bx[1] + iy * DY, d = dist[iy * nx + ix];
      const a = acc[nm] || (acc[nm] = { b: [1e9, 1e9, -1e9, -1e9], best: -1, c: null });
      a.b[0] = Math.min(a.b[0], lon); a.b[1] = Math.min(a.b[1], lat); a.b[2] = Math.max(a.b[2], lon); a.b[3] = Math.max(a.b[3], lat);
      if (d > a.best) { a.best = d; a.c = [lon, lat]; }
    }
    Object.keys(acc).forEach(nm => { const a = acc[nm]; stateInfo[c + '|' + nm] = { box: [a.b[0] - DX, a.b[1] - DY, a.b[2] + DX, a.b[3] + DY], c: a.c }; });
    list.forEach(st => {   // sehr kleine Regionen ohne Rasterpunkt: Umrandungsrahmen und vorgegebener Punkt
      const k = c + '|' + st.n; if (stateInfo[k]) return;
      stateInfo[k] = { box: st.box, c: st.lab || [(st.box[0] + st.box[2]) / 2, (st.box[1] + st.box[3]) / 2] };
    });
  }

  // ---------- Projektion ----------
  function setProj() {
    const R = cam.s * 57.29578, rr = R / ref();
    const t = clamp((Math.log(2.0) - Math.log(rr)) / (Math.log(2.0) - Math.log(0.8)), 0, 1);
    pj.b = smooth(t); pj.R = R; const c = cam.lat * D2R; pj.sl = Math.sin(c); pj.cl = Math.cos(c);
  }
  function P(lon, lat) {   // setzt px,py (relativ zur Bildmitte), liefert Sichtbarkeit
    const b = pj.b, dl = wrapLon(lon - cam.lon);
    if (b < 1e-3) { px = dl * pj.cl * cam.s; py = -(lat - cam.lat) * cam.s; return true; }
    const lr = dl * D2R, ph = lat * D2R, cph = Math.cos(ph), sph = Math.sin(ph), cd = Math.cos(lr);
    const z = pj.sl * sph + pj.cl * cph * cd;
    const ox = pj.R * cph * Math.sin(lr), oy = -pj.R * (pj.cl * sph - pj.sl * cph * cd);
    if (b > 0.999) { px = ox; py = oy; return z >= 0; }
    if (z < 0) { const n = Math.hypot(ox, oy) || 1; px = ox / n * pj.R * 2.2; py = oy / n * pj.R * 2.2; return b < 0.5; }
    px = dl * pj.cl * cam.s * (1 - b) + ox * b; py = -(lat - cam.lat) * cam.s * (1 - b) + oy * b; return true;
  }
  function inverse(mx, my) {
    const ox = mx - W / 2, oy = my - H / 2;
    if (pj.b < 0.5) return { lon: cam.lon + ox / (cam.s * pj.cl), lat: cam.lat - oy / cam.s };
    const x = ox / pj.R, y = -oy / pj.R, rho = Math.hypot(x, y); if (rho > 1) return null;
    if (rho < 1e-9) return { lon: cam.lon, lat: cam.lat };
    const c = Math.asin(rho), sc = Math.sin(c), cc = Math.cos(c);
    const lat = Math.asin(clamp(cc * pj.sl + y * sc * pj.cl / rho, -1, 1));
    const lon = cam.lon * D2R + Math.atan2(x * sc, rho * pj.cl * cc - y * pj.sl * sc);
    return { lon: wrapLon(lon * R2D), lat: lat * R2D };
  }

  // ---------- Pfade ----------
  function tracePlain(ring) {
    const n = ring.length;
    if (pj.b < 1e-3) {
      let dl = wrapLon(ring[0][0] - cam.lon), prev = ring[0][0];
      for (let i = 0; i < n; i++) {
        if (i) { dl += ((ring[i][0] - prev + 540) % 360) - 180; }
        prev = ring[i][0];
        const x = dl * pj.cl * cam.s, y = -(ring[i][1] - cam.lat) * cam.s;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
    } else {
      for (let i = 0; i < n; i++) { P(ring[i][0], ring[i][1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    }
    ctx.closePath();
  }
  function traceClipped(ring) {   // exakte Kugel-Abschneidung an der Sichtkante
    const n = ring.length, X = new Array(n), Y = new Array(n), Z = new Array(n);
    for (let i = 0; i < n; i++) {
      const lr = wrapLon(ring[i][0] - cam.lon) * D2R, ph = ring[i][1] * D2R, cph = Math.cos(ph), sph = Math.sin(ph), cd = Math.cos(lr);
      X[i] = cph * Math.sin(lr); Y[i] = pj.cl * sph - pj.sl * cph * cd; Z[i] = pj.sl * sph + pj.cl * cph * cd;
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (Z[i] >= 0) out.push([X[i], Y[i]]);
      if ((Z[i] >= 0) !== (Z[j] >= 0)) {
        const t = Z[i] / (Z[i] - Z[j]); let x = X[i] + (X[j] - X[i]) * t, y = Y[i] + (Y[j] - Y[i]) * t; const m = Math.hypot(x, y) || 1;
        out.push([x / m, y / m]);
      }
    }
    if (out.length < 3) return false;
    out.forEach((p, i) => { const x = p[0] * pj.R, y = -p[1] * pj.R; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); return true;
  }
  const trace = ring => pj.b > 0.999 ? traceClipped(ring) : tracePlain(ring);
  function tracePath(pts) {   // offene Linie (ohne Schließen)
    const n = pts.length;
    if (pj.b < 1e-3) {
      let dl = wrapLon(pts[0][0] - cam.lon), prev = pts[0][0];
      for (let i = 0; i < n; i++) {
        if (i) dl += ((pts[i][0] - prev + 540) % 360) - 180;
        prev = pts[i][0];
        const x = dl * pj.cl * cam.s, y = -(pts[i][1] - cam.lat) * cam.s;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
    } else { for (let i = 0; i < n; i++) { P(pts[i][0], pts[i][1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } }
  }
  function boxVis(bx) {   // flache Karte: nur sichtbare Formen zeichnen (Kugelansicht: alles)
    if (pj.b >= 1e-3) return true;
    const hw = W / 2 / (cam.s * Math.max(0.05, pj.cl)) + 0.3, hh = H / 2 / cam.s + 0.3;
    if (Math.abs(wrapLon((bx[0] + bx[2]) / 2 - cam.lon)) - (bx[2] - bx[0]) / 2 > hw) return false;
    return bx[3] >= cam.lat - hh && bx[1] <= cam.lat + hh;
  }

  // ---------- Zeichnen ----------
  function mix(a, b, t) { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = h(a), B = h(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
  function getImg(url) {   // Logos laden (einmal pro Adresse), danach neu zeichnen
    let e = imgs[url];
    if (e) return e.ok ? e.img : null;
    e = imgs[url] = { img: new Image(), ok: false };
    e.img.decoding = 'async'; e.img.onload = () => { e.ok = true; need(); }; e.img.onerror = () => { e.bad = true; };
    e.img.src = url; return null;
  }
  function textW(t, font) { const k = font + t; return metric[k] || (metric[k] = ctx.measureText(t).width); }

  function draw(now) {
    prepare(); setProj();
    const b = pj.b, g = window.GEO || { land: [], water: [] };
    hi = cam.s > 150 && b < 0.05;   // stark hineingezoomt: feinere Küstenlinien (einmalig berechnet)
    const HG = hi ? ensureHi() : null, STK = hi ? HG.strokes : strokes, LKS = hi ? HG.lakes : lakes;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = mix(COL.bg, COL.space, b); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2);
    // Ozean / Globus
    if (b > 0.002) {
      ctx.beginPath(); ctx.arc(0, 0, pj.R, 0, 6.2832); ctx.fillStyle = COL.bg; ctx.fill();
      if (b > 0.3 && pj.R < W * 4) {
        const gr = ctx.createRadialGradient(0, 0, pj.R * 0.94, 0, 0, pj.R * 1.09);
        gr.addColorStop(0, 'rgba(110,160,220,0)'); gr.addColorStop(0.33, 'rgba(110,160,220,' + (0.34 * b) + ')'); gr.addColorStop(1, 'rgba(110,160,220,0)');
        ctx.beginPath(); ctx.arc(0, 0, pj.R * 1.09, 0, 6.2832); ctx.fillStyle = gr; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, pj.R, 0, 6.2832); ctx.strokeStyle = 'rgba(150,190,240,' + (0.35 * b) + ')'; ctx.lineWidth = 1; ctx.stroke();
      }
      if (b > 0.25) {   // Gradnetz
        ctx.strokeStyle = 'rgba(130,170,220,' + (0.11 * b) + ')'; ctx.lineWidth = 1; ctx.beginPath();
        for (let lo = -180; lo < 180; lo += 30) { let on = false; for (let la = -80; la <= 80; la += 4) { const v = P(lo, la); if (v) { on ? ctx.lineTo(px, py) : ctx.moveTo(px, py); on = true; } else on = false; } }
        for (let la = -60; la <= 60; la += 30) { let on = false; for (let lo = -180; lo <= 180; lo += 4) { const v = P(lo, la); if (v) { on ? ctx.lineTo(px, py) : ctx.moveTo(px, py); on = true; } else on = false; } }
        ctx.stroke();
      }
    }
    // Land (Basis: grobe Kontinente) und Meere, die nur aus dem Hintergrund ausgeschnitten werden
    ctx.fillStyle = COL.land; ctx.beginPath(); g.land.forEach(r => trace(r)); ctx.fill();
    ctx.fillStyle = COL.bg; ctx.beginPath(); (g.water || []).forEach(r => trace(r)); ctx.fill();
    // Länder (Detailkarte Europa + Nordamerika)
    const seam = b >= 0.6;
    ctx.lineWidth = 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = COL.land; ctx.beginPath(); shapes.forEach(s => { if (!clickable.has(s.c) && boxVis(s.box)) trace(rg(s)); }); ctx.fill();
    if (seam) { ctx.strokeStyle = COL.land; ctx.stroke(); }   // Globus: haarfeine Nähte zwischen Nachbarländern schließen
    shapes.forEach(s => {
      if (!clickable.has(s.c) || !boxVis(s.box)) return;
      ctx.beginPath(); trace(rg(s));
      ctx.fillStyle = (hov.t === 'country' && hov.k === s.c) ? COL.hover : (sel.country === s.c && !sel.region ? COL.sel : COL.on); ctx.fill();
      if (seam) { ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); }
      if (stCountries[s.c] && b < 0.2 && s === mainShape[s.c]) { const sa = stAlpha(s.c); if (sa > 0.01) drawStates(s.c, sa); }
    });
    // Küsten und Grenzen: jedes Linienstück genau einmal
    const al = 1 - Math.min(1, b * 1.6);
    if (b < 0.6) {
      [['b', 'rgba(150,156,178,' + (0.9 * al) + ')', 1.1], ['c', 'rgba(110,116,138,' + al + ')', 1]].forEach(([k, col, lw]) => {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
        STK.forEach(st => { if (st.k !== k || !boxVis(st.box)) return; tracePath(st.pts); });
        ctx.stroke();
      });
    }
    // Seen / Buchten (über Grenzlinien, damit Grenzen nicht durchs Wasser laufen)
    if (LKS.length) {
      ctx.fillStyle = COL.bg; ctx.beginPath(); LKS.forEach(l => { if (boxVis(l.box)) trace(l.ring); }); ctx.fill();
      if (b < 0.6) { ctx.strokeStyle = 'rgba(110,116,138,' + al + ')'; ctx.lineWidth = 1; ctx.stroke(); }
    }
    ctx.restore();
    drawUnis(now);
  }

  function drawStates(c, sa) {
    const o = stCountries[c];
    ctx.save(); ctx.beginPath(); shapesBy[c].forEach(sh => tracePlain(rg(sh))); ctx.clip();
    ctx.globalAlpha = sa; ctx.lineWidth = 1;
    o.list.forEach((st, i) => {
      ctx.beginPath(); tracePlain(st.ring);
      const isHov = hov.t === 'state' && hov.k === st.n && hov.c === c, isSel = sel.country === c && sel.region === st.n;
      ctx.fillStyle = isHov ? COL.hover : isSel ? COL.sel : COL.st[i % 4]; ctx.fill();
      ctx.strokeStyle = isSel ? 'rgba(220,255,240,.95)' : COL.stStroke; ctx.lineWidth = isSel ? 2 : 1; ctx.stroke();
    });
    ctx.restore();
  }

  const H13 = 14;
  function labelXY(u, lp, w, k) {
    const r = u._r + 3, sl = k * 7;
    if (lp === 0) return [u._x - w / 2, u._y + r - sl];
    if (lp === 1) return [u._x - w / 2, u._y - r - H13 + sl];
    if (lp === 2) return [u._x + r - sl, u._y - H13 / 2];
    return [u._x - r - w + sl, u._y - H13 / 2];
  }
  // Punkte und Beschriftungen
  function drawUnis(now) {
    const FONT = '600 11px system-ui,-apple-system,Segoe UI,sans-serif', SFONT = '600 10px system-ui,-apple-system,Segoe UI,sans-serif';
    ctx.font = FONT; ctx.textBaseline = 'middle';
    const r0 = clamp(2 + 1.4 * Math.log2(cam.s / 6), 2.2, 8);
    const lr = pj.b < 0.3 ? clamp(7 + 9.5 * Math.log2(cam.s / 56), 0, 27) : 0;   // gewünschter Plaketten-Radius: wächst ab ~Landesansicht
    const vis = [];
    unis.forEach(u => {
      const ok = P(u.lon, u.lat); u._x = px + W / 2; u._y = py + H / 2;
      u._v = ok && u._x > -40 && u._x < W + 40 && u._y > -40 && u._y < H + 40;
      u._r = r0 * (u.focus ? 1.35 : u.dim ? 0.75 : 1); u._lg = 0;
      if (u._v) vis.push(u);
    });
    if (lr > 7.2) {   // Logo statt Punkt – so groß, wie der Abstand zum nächsten Nachbarn es erlaubt
      const NB = 70, ng = {};
      vis.forEach(u => { const k = Math.floor(u._x / NB) + '_' + Math.floor(u._y / NB); (ng[k] = ng[k] || []).push(u); });
      vis.forEach(u => {
        if (!u.logo || /default\.svg$/.test(u.logo)) return;
        let nb = 1e9; const gx = Math.floor(u._x / NB), gy = Math.floor(u._y / NB);
        for (let ax = gx - 1; ax <= gx + 1; ax++) for (let ay = gy - 1; ay <= gy + 1; ay++) { const l = ng[ax + '_' + ay]; if (l) for (const o of l) if (o !== u) { const d = Math.hypot(o._x - u._x, o._y - u._y); if (d < nb) nb = d; } }
        let r = Math.min(lr * (u.focus ? 1.25 : u.dim ? 0.8 : 1), u.focus ? 1e9 : nb * 0.47);
        if (r >= 6.5) { u._r = r; u._lg = clamp((r - 6.5) / 3, 0, 1); }
        if (u._lg > 0) getImg(u.logo);
      });
    }
    // Platzierung (Gitter für schnelle Kollisionsprüfung)
    const CELL = 40, grid = {}, put = (rc) => { for (let gx = Math.floor(rc[0] / CELL); gx <= Math.floor((rc[0] + rc[2]) / CELL); gx++) for (let gy = Math.floor(rc[1] / CELL); gy <= Math.floor((rc[1] + rc[3]) / CELL); gy++) (grid[gx + '_' + gy] = grid[gx + '_' + gy] || []).push(rc); };
    const hit = rc => { for (let gx = Math.floor(rc[0] / CELL); gx <= Math.floor((rc[0] + rc[2]) / CELL); gx++) for (let gy = Math.floor(rc[1] / CELL); gy <= Math.floor((rc[1] + rc[3]) / CELL); gy++) { const l = grid[gx + '_' + gy]; if (l) for (const o of l) if (rc[0] < o[0] + o[2] && rc[0] + rc[2] > o[0] && rc[1] < o[1] + o[3] && rc[1] + rc[3] > o[1]) return true; } return false; };
    vis.forEach(u => put([u._x - u._r - 1, u._y - u._r - 1, 2 * u._r + 2, 2 * u._r + 2]));
    const order = vis.slice().sort((a, c) => (c.focus ? 1 : 0) - (a.focus ? 1 : 0) || (a.dim ? 1 : 0) - (c.dim ? 1 : 0) || (a.qs || 9999) - (c.qs || 9999));
    order.forEach(u => {
      u._place = -1;
      if ((u.dim && !u.focus) || cam.s < 14 || pj.b > 0.5) return;
      const w = textW(u.short, FONT) + 2;
      const pref = u._lp >= 0 ? [u._lp].concat([0, 1, 2, 3].filter(i => i !== u._lp)) : [0, 1, 2, 3];
      for (const lp of pref) {
        const c = labelXY(u, lp, w, 0), rc = [c[0] - 2, c[1], w + 4, H13];
        if (rc[0] < 2 || rc[0] + rc[2] > W - 2 || rc[1] < 2 || rc[1] + rc[3] > H - 2) continue;
        if (!hit(rc)) { put(rc); u._place = lp; break; }
      }
    });
    // Landes- und Bundeslandnamen (niedrigere Priorität). Anklickbare Länder zuerst, danach die übrigen große zuerst;
    // andere Länder erscheinen nur, wenn ihr Name in die Fläche passt.
    const soft = [];
    if (pj.b < 0.7) {
      ctx.font = SFONT;
      const cl = window.COUNTRIES || {}, wm = window.WORLD_MAP || { labels: {}, names: {} };
      const cs = Object.keys(mainShape).sort((a, c) => (clickable.has(c) ? 1 : 0) - (clickable.has(a) ? 1 : 0) || mainShape[c].area - mainShape[a].area);
      cs.forEach(c => {
        const sh = mainShape[c], click = clickable.has(c);
        const fade = (1 - (click ? stAlpha(c) : 0)) * (1 - smooth((cam.s - 160 * (stCountries[c] ? stCountries[c].k : 1)) / 120)) * (1 - pj.b * 1.4);
        if (fade <= 0.02 || !boxVis(sh.box)) return;
        const lb = wm.labels[c] || [(sh.box[0] + sh.box[2]) / 2, (sh.box[1] + sh.box[3]) / 2], t = ((cl[c] && cl[c].name) || wm.names[c] || c).toUpperCase();
        if (!click && (textW(t, SFONT) * 1.1 > (sh.box[2] - sh.box[0]) * Math.max(0.2, pj.cl) * cam.s * 0.95 || cam.s < 9)) return;
        soft.push({ t, lon: lb[0], lat: lb[1], a: fade * (click ? 0.8 : 0.42), big: true });
      });
      if (pj.b < 0.2) Object.keys(stCountries).forEach(c => {
        const sa = stAlpha(c); if (sa <= 0.35 || !clickable.has(c) || !boxVis(mainShape[c].box)) return;
        ensureStateInfo(c);
        stCountries[c].list.forEach(st => { if (!st.lab) return; const inf = stateInfo[c + '|' + st.n], ce = inf ? inf.c : st.lab; soft.push({ t: st.n.toUpperCase(), lon: ce[0], lat: ce[1], a: smooth((sa - 0.35) / 0.4) * 0.75, small: true }); });
      });
    }
    ctx.font = SFONT; ctx.textAlign = 'center';
    const shown = [];
    soft.forEach(s => {
      if (!P(s.lon, s.lat)) return;
      const x0 = px + W / 2, y0 = py + H / 2, w = textW(s.t, SFONT) * 1.08 + 6;
      for (const dy of s.small ? [0, -13, 13, -26, 26] : [0, -13, 13]) {   // bei Kollision etwas nach oben/unten ausweichen
        const y = y0 + dy, rc = [x0 - w / 2, y - 6, w, 12];
        if (rc[0] < 2 || rc[0] + rc[2] > W - 2 || rc[1] < 2 || rc[1] + rc[3] > H - 2) continue;
        if (hit(rc)) continue;
        put(rc); shown.push({ s, x: x0, y }); break;
      }
    });
    shown.forEach(({ s, x, y }) => { ctx.globalAlpha = s.a; ctx.fillStyle = '#cfe3d9'; ctx.letterSpacing = '1px'; ctx.fillText(s.t, x, y); ctx.letterSpacing = '0px'; });
    ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.font = FONT;
    // Punkte
    const layer = vis.slice().sort((a, c) => (a.dim ? 0 : 1) - (c.dim ? 0 : 1) || (a.focus ? 1 : 0) - (c.focus ? 1 : 0));
    layer.forEach(u => {
      ctx.globalAlpha = u.dim && !u.focus ? 0.3 : 1;
      if (u.focus) { ctx.beginPath(); ctx.arc(u._x, u._y, u._r + 4, 0, 6.2832); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(u._x, u._y, u._r, 0, 6.2832); ctx.fillStyle = u.color || '#10b981'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = u._r > 4 ? 1.8 : 1; ctx.stroke();
      const im = u._lg > 0 ? getImg(u.logo) : null;
      if (im) {   // Logo-Plakette: weißer Grund, Logo eingepasst, Rand in der Uni-Farbe
        const r = u._r, d = (r - 2) * 2, sc = Math.min(d / (im.naturalWidth || d), d / (im.naturalHeight || d)), w = (im.naturalWidth || d) * sc, h = (im.naturalHeight || d) * sc;
        ctx.globalAlpha = (u.dim && !u.focus ? 0.3 : 1) * u._lg;
        ctx.beginPath(); ctx.arc(u._x, u._y, r, 0, 6.2832); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(u._x, u._y, r - 1.5, 0, 6.2832); ctx.clip();
        ctx.drawImage(im, u._x - w / 2, u._y - h / 2, w, h); ctx.restore();
        ctx.beginPath(); ctx.arc(u._x, u._y, r - 0.6, 0, 6.2832); ctx.strokeStyle = u.color || '#10b981'; ctx.lineWidth = 2.2; ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    // Namen mit Einblend-Animation
    labelsBusy = false;
    const dt = Math.min(0.05, (now - (draw._t || now)) / 1000 || 0.016); draw._t = now;
    unis.forEach(u => {
      const want = u._v && u._place >= 0 ? 1 : 0;
      u.la = u.la || 0;
      if (want) u._lp = u._place; else if (u.la < 0.02) u._lp = -1;
      if (Math.abs(want - u.la) > 0.01) { u.la += (want - u.la) * Math.min(1, dt * 9); labelsBusy = true; } else u.la = want;
      if (u.la < 0.02 || !u._v || u._lp < 0) return;
      const w = textW(u.short, FONT) + 2, pos = labelXY(u, u._lp, w, 1 - u.la), lx = pos[0], ly = pos[1];
      ctx.globalAlpha = u.la * (u.dim ? 0.4 : 1);
      ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,12,20,.9)'; ctx.strokeText(u.short, lx, ly + H13 / 2);
      ctx.fillStyle = u.focus ? '#ffffff' : '#e6e9f0'; ctx.fillText(u.short, lx, ly + H13 / 2);
    });
    ctx.globalAlpha = 1;
  }

  // ---------- Hochschulen am selben Ort minimal auseinanderrücken ----------
  // Nahe beieinander liegende Hochschulen (z. B. alle in derselben Stadt, oft mit identischer Koordinate) werden auf ein Sechseck-Raster mit
  // ~0,006° (≈ 700 m) Abstand gelegt. Die beste Platzierung (QS) kommt in die Mitte; wer schon etwas abseits liegt, bleibt in der Nähe seines Orts.
  // Nur die Darstellung ändert sich (u.lon/u.lat); die echten Koordinaten bleiben in u.lon0/u.lat0.
  const SP = 0.006;
  function hexSlots(n) {
    const out = [[0, 0]]; let k = 1;
    while (out.length < n) {
      let x = -k, y = k; const dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];   // Kubus-/Achsenkoordinaten, Ring k beginnt links oben
      for (let d = 0; d < 6; d++) for (let i = 0; i < k; i++) { out.push([x, y]); x += dirs[d][0]; y += dirs[d][1]; }
      k++;
    }
    return out.map(([q, r]) => [(q + r / 2) * SP, r * SP * 0.8660254]);   // Achsen -> Ebene
  }
  function spreadUnis(list) {
    const n = list.length, par = list.map((_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const T = SP * 0.9, grid = new Map(), X = list.map(u => u.lon0 * Math.cos(u.lat0 * D2R)), Y = list.map(u => u.lat0);
    list.forEach((u, i) => {
      const gx = Math.floor(X[i] / T), gy = Math.floor(Y[i] / T);
      for (let ax = gx - 1; ax <= gx + 1; ax++) for (let ay = gy - 1; ay <= gy + 1; ay++) {
        const l = grid.get(ax + '_' + ay); if (l) for (const j of l) if (Math.hypot(X[i] - X[j], Y[i] - Y[j]) < T) par[find(i)] = find(j);
      }
      const k = gx + '_' + gy; (grid.get(k) || grid.set(k, []).get(k)).push(i);
    });
    const groups = {}; for (let i = 0; i < n; i++) (groups[find(i)] = groups[find(i)] || []).push(i);
    Object.keys(groups).forEach(g => {
      const m = groups[g]; if (m.length < 2) return;
      let cx = 0, cy = 0; m.forEach(i => { cx += X[i]; cy += Y[i]; }); cx /= m.length; cy /= m.length;
      const slots = hexSlots(m.length + 6), used = new Set();
      m.slice().sort((a, b) => (list[a].qs || 99999) - (list[b].qs || 99999) || String(list[a].id).localeCompare(String(list[b].id))).forEach(i => {
        let best = -1, bd = 1e9;
        slots.forEach((sl, k) => { if (used.has(k)) return; const d = Math.hypot(cx + sl[0] - X[i], cy + sl[1] - Y[i]) + k * 1e-6; if (d < bd) { bd = d; best = k; } });
        used.add(best); const u = list[i];
        u.lat = cy + slots[best][1]; u.lon = (cx + slots[best][0]) / Math.cos(u.lat * D2R);
      });
    });
    return list;
  }

  // ---------- Animation / Kamera ----------
  function need() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
    let busy = false;
    if (tween) {
      const p = clamp((now - tween.t0) / tween.ms, 0, 1), e = p * p * p * (p * (6 * p - 15) + 10);
      cam.lon = wrapLon(tween.from.lon + tween.dLon * e); cam.lat = tween.from.lat + (tween.to.lat - tween.from.lat) * e;
      cam.s = Math.exp(Math.log(tween.from.s) + (Math.log(tween.to.s) - Math.log(tween.from.s)) * e - tween.arc * Math.sin(Math.PI * e));
      if (p >= 1) { Object.assign(cam, tween.to); tween = null; } else busy = true;
    } else if (tgt) {
      const k = 1 - Math.exp(-dt * 13);
      cam.s *= Math.pow(tgt.s / cam.s, k); cam.lon = wrapLon(cam.lon + wrapLon(tgt.lon - cam.lon) * k); cam.lat += (tgt.lat - cam.lat) * k;
      if (Math.abs(Math.log(tgt.s / cam.s)) < 0.002 && Math.abs(wrapLon(tgt.lon - cam.lon)) * cam.s < 0.2 && Math.abs(tgt.lat - cam.lat) * cam.s < 0.2) { Object.assign(cam, tgt); tgt = null; } else busy = true;
    }
    if (W > 0) draw(now);
    if (busy || labelsBusy) need();
  }
  function flyTo(to, ms) {
    to = { lon: wrapLon(to.lon), lat: clamp(to.lat, -82, 82), s: clamp(to.s, sMin(), SMAX) };
    const from = { ...cam }, dLon = wrapLon(to.lon - from.lon), ratio = Math.abs(Math.log(to.s / from.s));
    const dist = Math.hypot(dLon * Math.cos((from.lat + to.lat) / 2 * D2R), to.lat - from.lat) * Math.min(from.s, to.s);
    const arc = clamp(dist / Math.max(W, 1) - 0.35, 0, 1.4) * 0.9;
    let dur = ms || Math.min(1900, 650 + 280 * ratio + arc * 380);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) dur = 1;
    tween = { from, to, dLon, t0: performance.now(), ms: dur, arc }; tgt = null; need();
  }
  function setCam(c) { Object.assign(cam, c); tween = null; tgt = null; need(); }
  function fitBox(b, pad, maxS) {
    const lat = (b[1] + b[3]) / 2, lon = (b[0] + b[2]) / 2, cl = Math.cos(lat * D2R);
    const sx = (W - 2 * pad) / Math.max(0.0001, (b[2] - b[0]) * cl), sy = (H - 2 * pad) / Math.max(0.0001, b[3] - b[1]);
    return { lon, lat, s: Math.min(sx, sy, maxS || SMAX) };
  }
  function pointsBox(list) { const lo = list.map(u => u.lon), la = list.map(u => u.lat); return [Math.min(...lo), Math.min(...la), Math.max(...lo), Math.max(...la)]; }
  const EU = [-10, 36, 30, 62];
  const api = {
    init(canvas, h) {
      cv = canvas; ctx = cv.getContext('2d'); hooks = h || {};
      bind();
      if (window.ResizeObserver) new ResizeObserver(() => api.resize()).observe(cv.parentNode || cv);
      api.resize();
    },
    resize() {
      if (!cv) return;
      const r = cv.getBoundingClientRect(); if (r.width < 10) return;
      const oldW = ref(); W = Math.round(r.width); H = Math.round(r.height); dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));   // mindestens doppelte Auflösung (auch auf 1x-Bildschirmen schärfer/glatter)
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (!fitted) { fitted = true; Object.assign(cam, fitBox(EU, 10)); }
      else if (oldW > 1 && Math.abs(oldW - ref()) > 0.5) { const k = ref() / oldW; cam.s *= k; if (tgt) tgt.s *= k; }
      need();
    },
    setUnis(list) {
      const old = {}; unis.forEach(u => { old[u.id] = u; });
      unis = spreadUnis(list.map(u => { const o = old[u.id]; return { ...u, lon0: u.lon, lat0: u.lat, la: o ? o.la : 0, _lp: o ? o._lp : -1 }; }));
      clickable = new Set(unis.map(u => u.country).filter(Boolean)); prepare(); need();
    },
    setSelection(s) { sel = { country: s.country || '', region: s.region || '' }; need(); },
    fitEurope() { flyTo(fitBox(EU, 10)); },
    fitEuropeNow() { if (W) setCam(fitBox(EU, 10)); else fitted = false; },
    fitCountry(c) {
      prepare(); const ms = mainShape[c]; if (!ms) return false;   // Hauptfläche (z. B. ohne Alaska/Hawaii bei den USA)
      flyTo(fitBox(ms.box, 40, 400));
      return true;
    },
    fitState(n, c) {
      prepare(); if (!c) c = stCountries.DE && stCountries.DE.list.some(x => x.n === n) ? 'DE' : Object.keys(stCountries).find(k => stCountries[k].list.some(x => x.n === n));
      if (!c || !stCountries[c]) return false;
      ensureStateInfo(c); const i = stateInfo[c + '|' + n]; if (!i) return false;
      flyTo(fitBox(i.box, 40, 600 * stCountries[c].k)); return true;
    },
    stateAt(c, lon, lat) { prepare(); const st = stateAtPoint(c, lon, lat); return st ? st.n : ''; },   // Name der Region an einem Punkt ('' wenn keine/ausserhalb)
    hasStates(c) { prepare(); return !!stCountries[c]; },
    fitUnis(list, now) {
      if (!list.length) return;
      const t = list.length === 1 ? { lon: list[0].lon, lat: list[0].lat, s: 320 } : fitBox(pointsBox(list), 70, 6000);
      now ? setCam(t) : flyTo(t);
    },
    focusPoint(lon, lat, s, now) { const t = { lon, lat, s: s || 260 }; now ? setCam(t) : flyTo(t); },
    zoomBy(f, mx, my) { zoomAt(f, mx == null ? W / 2 : mx, my == null ? H / 2 : my); },
    toGlobe() { flyTo({ lon: cam.lon, lat: clamp(cam.lat, 20, 60), s: 0.44 * ref() / 57.29578 }); },
    isGlobe() { return pj.b > 0.5; },
    project(lon, lat) { setProj(); const ok = P(lon, lat); return ok ? [px + W / 2, py + H / 2] : null; },
    redraw: need
  };

  function zoomAt(f, mx, my) {
    const base = tgt || { ...cam }; if (tween) { tween = null; }
    const ns = clamp(base.s * f, sMin(), SMAX); if (ns === base.s) return;
    const cl = Math.max(0.05, Math.cos(base.lat * D2R)), damp = 1 - 0.65 * pj.b, ox = (mx - W / 2) * damp, oy = (my - H / 2) * damp;
    const plon = base.lon + ox / (base.s * cl), plat = base.lat - oy / base.s;
    tgt = { lon: wrapLon(plon - ox / (ns * cl)), lat: clamp(plat + oy / ns, -82, 82), s: ns }; need();
  }

  // ---------- Treffer / Zeigereingaben ----------
  function hitTest(mx, my) {
    let best = null, bd = 1e9;
    unis.forEach(u => { if (!u._v) return; const d = Math.hypot(u._x - mx, u._y - my); if (d < Math.max(9, u._r + 5) && d < bd) { bd = d; best = u; } });
    if (best) return { t: 'uni', k: best.id, u: best };
    const g = inverse(mx, my); if (!g) return null;
    if (pj.b < 0.2) for (const c of Object.keys(stCountries)) {
      if (!clickable.has(c) || stAlpha(c) <= 0.4) continue;
      const st = stateAtPoint(c, g.lon, g.lat);
      if (st) return { t: 'state', k: st.n, c };
    }
    for (const s of shapes) { if (!clickable.has(s.c)) continue; if (g.lon < s.box[0] || g.lon > s.box[2] || g.lat < s.box[1] || g.lat > s.box[3]) continue; if (pip(s.ring, g.lon, g.lat)) return { t: 'country', k: s.c }; }
    return null;
  }
  function bind() {
    const pts = new Map(); let pinch = null, moved = false, downAt = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); pts.set(e.pointerId, { x, y, ox: x, oy: y });
      if (pts.size === 1) { moved = false; downAt = [x, y]; } else { moved = true; const a = [...pts.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
      tween = null; cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', e => {
      const [x, y] = pos(e); mouse = [x, y];
      if (pts.has(e.pointerId)) {
        const p = pts.get(e.pointerId), dx = x - p.x, dy = y - p.y; p.x = x; p.y = y;
        if (pts.size >= 2) {
          const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
          if (pinch && d > 0) { zoomAt(d / pinch, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2); } pinch = d; return;
        }
        if (!moved && Math.hypot(x - downAt[0], y - downAt[1]) > 5) moved = true;
        if (moved) {
          const base = tgt || cam; tgt = null;
          cam.lon = wrapLon(cam.lon - dx / (cam.s * Math.max(0.05, pj.cl))); cam.lat = clamp(cam.lat + dy / cam.s, -82, 82); hooks.tip && hooks.tip(null); need();
        }
        return;
      }
      const h = hitTest(x, y), k = h && h.t !== 'uni' ? h.t + ':' + (h.c || '') + ':' + h.k : '';
      if (k !== (hov.t ? hov.t + ':' + hov.c + ':' + hov.k : '')) { hov = k ? { t: h.t, k: h.k, c: h.c || '' } : { t: '', k: '', c: '' }; need(); }
      cv.style.cursor = h ? 'pointer' : 'grab';
      if (hooks.tip) hooks.tip(h, x, y);
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      const [x, y] = pos(e), wasMoved = moved; pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      cv.style.cursor = 'grab';
      if (!wasMoved && pts.size === 0) {
        const h = hitTest(x, y);
        if (h && h.t === 'uni') hooks.onUni && hooks.onUni(h.k); else if (h && h.t === 'state') hooks.onState && hooks.onState(h.k, h.c); else if (h && h.t === 'country') hooks.onCountry && hooks.onCountry(h.k);
      }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { if (hov.t) { hov = { t: '', k: '', c: '' }; need(); } hooks.tip && hooks.tip(null); });
    cv.addEventListener('wheel', e => {
      e.preventDefault(); const [x, y] = pos(e);
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAt(Math.exp(-clamp(d, -240, 240) * 0.0022), x, y);
    }, { passive: false });
  }
  return api;
})();
