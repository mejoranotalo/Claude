// ---------- modelo ----------
const PRICE = 11000, UF = 39000, MAXUF = 12000;
const BANKS = [
  ["Banco de Chile", "Ch", 4.8, 60, 700], ["BancoEstado", "BE", 4.5, 65, 700], ["Santander", "San", 4.7, 60, 700],
  ["BCI", "BCI", 5.1, 55, 700], ["Itaú", "Itaú", 4.6, 60, 720], ["Scotiabank", "Sco", 4.9, 60, 700], ["Mutuaria", "Mut", 4.3, 60, null],
].map(([name, short, rate, times, score]) => ({ name, short, rate, times, score }));
const S = { renta: 5.9, largo: 0, corto: 0.2, pie: 20, score: 720, plazo: 30 };
const CONTROLS = [
  ["renta", "Tu renta líquida mensual", 2, 14, 0.1, (v) => "$" + num(v, 1) + " millones"],
  ["pie", "Tu pie", 10, 60, 1, (v) => v + "% · " + num(PRICE * v / 100) + " UF"],
  ["largo", "Cuotas de largo plazo", 0, 2, 0.05, (v) => pesos(v * 1e6)],
  ["corto", "Cuotas de consumo y tarjetas", 0, 2, 0.05, (v) => pesos(v * 1e6)],
  ["score", "Tu score", 500, 900, 10, (v) => String(v)],
  ["plazo", "Plazo del crédito", 10, 30, 1, (v) => v + " años"],
];
const num = (v, d = 0) => v.toLocaleString("es-CL", { minimumFractionDigits: d, maximumFractionDigits: d });
const pesos = (v) => "$" + num(Math.round(v / 1000) * 1000);
const factor = (rate, years) => { const r = rate / 1200; return r / (1 - Math.pow(1 + r, -years * 12)); };
function evaluate(bank, s = S) {
  const renta = s.renta * 1e6, share = bank.score && s.score >= bank.score ? 0.3 : 0.25, f = factor(bank.rate, s.plazo);
  const asked = PRICE * (1 - s.pie / 100), room = Math.max(0, renta * share - s.largo * 1e6);
  const limits = [asked, PRICE * 0.8, renta * bank.times / UF, room / UF / f];
  const amount = Math.min(...limits), by = limits.findIndex((v) => v <= amount + 1e-6);
  const quota = amount * f * UF, total = (quota + (s.largo + s.corto) * 1e6) / renta;
  const passes = total <= 0.4 + 1e-9 && amount > 0;
  return { limits, amount, by, share, room, quota, total, passes, covers: passes && amount >= asked - 0.5, asked };
}
function pick(results) {
  const ok = results.map((r, i) => ({ ...r, i })).filter((r) => r.passes);
  const cover = ok.filter((r) => r.covers).sort((a, b) => a.quota - b.quota);
  return cover[0] ?? ok.sort((a, b) => Math.round(b.amount - a.amount) || a.quota - b.quota)[0] ?? null;
}
const neededRent = () => { for (let r = 2; r <= 30; r += 0.1) if (BANKS.some((b) => evaluate(b, { ...S, renta: r }).covers)) return r; return null; };
let results = BANKS.map((b) => evaluate(b)), best = pick(results), chosen = best?.i ?? 0, followBest = true;

// ---------- dibujo ----------
const $ = (id) => document.getElementById(id);
const g = (cls, body, extra = "") => `<g class="${cls}"${extra}>${body}</g>`;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const kitFor = (P) => {
  const box = (x, y, z, w, d, h, o = {}) => solidSvg(slabOf({ x, y, w, d, r: o.r ?? 0.8 }, z, h, P, 3, o.bevel ?? 0), { tone: "mid", ...o });
  const cyl = (x, y, z, r, h, o = {}) => solidSvg(cylinder(x, y, r, z, h, P, o.n ?? 24), { tone: "mid", ...o });
  const line = (a, b, tone = "lo") => lineSvg(segment(a, b, P), { tone });
  const poly = (pts, shade) => { const d = pathOf(pts.map((p) => iso(p, P)), true); return `<path class="${shade === "top" ? "iso-top" : "iso-shade"}" data-shade="${shade}" d="${d}"/><path class="iso-line" data-tone="mid" d="${d}"/>`; };
  const front = (x, y, z, text, size, tone = "hi", anchor = "start") => faceTextSvg(sideMatrix([x, y], z, P, "left"), text, { size, tone, anchor });
  const side = (x, y, z, text, size, tone = "hi", anchor = "middle") => faceTextSvg(sideMatrix([x, y], z, P, "right"), text, { size, tone, anchor });
  const top = (x, y, z, text, size, tone = "hi", anchor = "start") => faceTextSvg(topMatrix([x, y], z, P), text, { size, tone, anchor });
  const roof = (x, y, z, w, d, rise, over = 1.5) => { const a = x - over, b = x + w + over, c = y - over, e = y + d + over, m = y + d / 2;
    return poly([[a, c, z], [b, c, z], [b, m, z + rise], [a, m, z + rise]], 3) + poly([[b, c, z], [b, e, z], [b, m, z + rise]], 0) + poly([[a, e, z], [b, e, z], [b, m, z + rise], [a, m, z + rise]], "top"); };
  const screws = (plan, inset, z, r = 1.6) => { const c = corners(plan, inset); return lineSvg(c.map(([x, y]) => ring(x, y, r, z, P, 14)).join(""), { tone: "lo" }) + dotsSvg(c.map(([x, y]) => iso([x, y, z], P)), { size: 0.5 }); };
  return { box, cyl, line, poly, front, side, top, roof, screws };
};

// ---- figura 1: el banco de pruebas
const L = 300, PITCH = 54, X = (uf) => Math.min(1, uf / MAXUF) * L, WIDE = PITCH * 7;
const PLATE = { x: -118, y: -22, w: 646, d: WIDE + 58, r: 12 };
const P1 = fitProjection([...boxCorners(PLATE, -22, 0), [-90, 90, 66], [260, -12, 66]], 900, 680, { pad: 12, azimuth: 47, elevation: 35 });
const A = kitFor(P1);
const pinArt = { // cada tope es un objeto distinto: casa, monedas, calendario
  1: () => A.box(0, 0, 3, 13, 14, 9, { r: 0.4 }) + A.poly([[13, 0, 12], [13, 14, 12], [13, 7, 21]], 0) + g("dark", A.roof(0, 0, 12, 13, 14, 9, 1.8)) + g("dark", A.poly([[4.5, 14, 3], [8.5, 14, 3], [8.5, 14, 9], [4.5, 14, 9]], 2)),
  2: () => [0, 1, 2, 3, 4].map((i) => A.cyl(7, 7, 3 + i * 3.8, 7.4, 3.8, { n: 28, tone: "hi" })).join("") + A.top(4.2, 11, 22, "$", 11),
  3: () => A.box(1, -1, 3, 6, 16, 22, { r: 0.6, tone: "hi" }) + g("dark", A.box(0.6, -1.4, 19, 6.8, 16.8, 7, { r: 0.6 })) + dotsSvg([1, 5, 9, 13].flatMap((y) => [7, 11, 15].map((z) => iso([7, y, z], P1))), { size: 1.3, tone: "hi" }) + [3, 10].map((y) => A.cyl(4, y, 26, 1, 3, { n: 10 })).join(""),
};
const SLOT = { 1: 2, 2: 18.5, 3: 35 };
const flagArt = (text) => A.box(-38, 13, 22, 38, 3, 17, { r: 1.5 }) + A.front(-19, 16, 26, text, 14, "hi", "middle").replace("<text", '<text style="fill:#fff"');
function machine() {
  const out = [`<path class="iso-halo" d="${haloOf(PLATE, -22, 14, P1)}"/>`];
  for (const [x, y] of corners(PLATE, 26).sort((a, b) => a[0] + a[1] - b[0] - b[1])) out.push(A.cyl(x, y, -22, 10, 2, { tone: "lo" }), A.cyl(x, y, -20, 7, 8));
  out.push(A.box(PLATE.x, PLATE.y, -12, PLATE.w, PLATE.d, 12, { r: 12, bevel: 2 }));
  out.push(lineSvg(planOutline(insetPlan(PLATE, 5), 0, P1), { tone: "lo" }), A.screws(PLATE, 12, 0, 2.4));
  // carpeta única con sus cuatro antecedentes
  const cy = WIDE / 2;
  out.push(A.box(-104, cy - 48, 0, 74, 96, 5, { r: 4, bevel: 1 }), A.screws({ x: -104, y: cy - 48, w: 74, d: 96 }, 5, 5));
  out.push(g("blue", A.box(-98, cy - 40, 5, 3, 80, 56, { r: 1 })));
  [["Renta", 47], ["REDEC", 38], ["F22", 29], ["Pie", 20]].forEach(([t, h], i) => { const x = -90 + i * 12; out.push(A.box(x, cy - 35, 5, 1.6, 70, h, { r: 0.4 }), A.side(x + 1.6, cy, 5 + h - 8, t, 8.5)); });
  out.push(g("blue", A.box(-42, cy - 40, 5, 3, 80, 14, { r: 1 })));
  // distribuidor: una entrada, siete salidas
  out.push(A.box(-30, cy - 9, 1, 14, 18, 7), A.box(-18, -4, 0, 12, WIDE + 6, 9, { r: 3, bevel: 1 }));
  out.push(dotsSvg(BANKS.map((_, i) => iso([-12, i * PITCH + 25, 9], P1)), { size: 1.1, tone: "hi" }));
  // poste trasero del pórtico
  out.push(`<g id="post0">${A.cyl(4, -10, 0, 6, 3) + A.cyl(4, -10, 3, 2.4, 32)}${g("blue", A.box(0, -13, 40, 98, 4, 21, { r: 1 }))}${A.front(48, -9, 46, "Lo que pides", 15, "hi", "middle").replace("<text", '<text style="fill:#fff"')}</g>`);
  BANKS.forEach((b, i) => {
    const y = i * PITCH, l = [];
    l.push(A.box(-6, y, 0, L + 16, PITCH - 4, 3, { r: 2 }));
    for (const s of [1, 2, 3]) l.push(lineSvg(planOutline({ x: 2, y: y + SLOT[s] + 5.5, w: L + 2, d: 3, r: 1.5 }, 3, P1, 3), { tone: "faint" }));
    l.push(dotsSvg([[-3, y + 4], [-3, y + PITCH - 8]].map(([a, c]) => iso([a, c, 3], P1)), { size: 0.5 }));
    l.push(`<g class="blue" data-loan="${i}"></g>`);
    for (const s of [1, 2, 3]) l.push(`<g data-pin="${i}-${s}">${g("pin", pinArt[s]())}<g class="red" data-flag="${i}-${s}"></g></g>`);
    l.push(g("tile", A.box(L + 14, y, 0, 206, PITCH - 4, 7, { r: 4, bevel: 1.2 })));
    l.push(`<g data-lamp="${i}">${`<circle class="glow" cx="${iso([L + 28, y + 25, 12], P1)[0]}" cy="${iso([L + 28, y + 25, 12], P1)[1]}" r="17"/>` + g("dark", A.cyl(L + 28, y + 25, 7, 9, 2.5)) + A.cyl(L + 28, y + 25, 9.5, 7, 6, { bevel: 1.4 })}</g>`);
    l.push(g("dark", A.box(L + 42, y + 6, 7, 38, 38, 5, { r: 8, bevel: 1 })), A.top(L + 61, y + 25 + [0, 0, 7, 6, 5][b.short.length], 12, b.short, [0, 0, 20, 16, 14][b.short.length], "hi", "middle").replace("<text", '<text style="fill:#fff"'), A.top(L + 88, y + 23, 7, b.name, 17.5), `<g data-sum="${i}">${A.top(L + 88, y + 41, 7, "0 UF", 15.5)}</g>`);
    out.push(`<g class="lane" data-lane="${i}">${l.join("")}</g>`);
  });
  // regla en UF
  const ry = WIDE + 6;
  out.push(A.box(-6, ry, 0, L + 16, 24, 2, { r: 1.5 }));
  const t = topTicks(0, L, 25, 2, ry + 1, 2, [4, 7], P1);
  out.push(lineSvg(t.minor, { tone: "mid" }), lineSvg(t.major, { tone: "hi" }));
  for (const v of [2000, 4000, 6000, 8000, 10000]) out.push(A.top(X(v), ry + 20, 2, num(v), 11, "hi", "middle"));
  out.push(A.top(L + 16, ry + 20, 0, "UF", 13, "hi"));
  // pórtico: lo que pides, igual para todas
  out.push(`<g id="beam">${A.cyl(4, WIDE + 1, 0, 5, 3) + A.cyl(4, WIDE + 1, 3, 2.4, 32) + A.box(1.5, -14, 35, 5, WIDE + 20, 4, { r: 1.5, tone: "hi" }) + lineSvg(segment([4, -10, 39], [4, WIDE + 2, 39], P1), { tone: "faint" })}</g>`);
  return out.join("");
}
const loanArt = (x, y) => (x > 24 ? A.box(0, y + 17, 4, x - 22, 16, 5, { r: 1 }) : "") + A.box(Math.max(0, x - 24), y + 9, 4, Math.min(24, Math.max(4, x)) - 3, 32, 8, { r: 2, bevel: 0.8 })
  + (x > 24 ? lineSvg([15, 22, 28, 35].map((q) => segment([x - 20, y + q, 12], [x - 8, y + q, 12], P1)).join(""), { tone: "faint" }) : "") + A.box(Math.max(0, x - 4), y + 1, 3, 4, 48, 13, { r: 1 });
const spring = (v) => ({ at: v, rate: 0, to: v });
const pins = BANKS.map(() => [null, spring(0), spring(0), spring(0)]), loans = BANKS.map(() => spring(0)), beam = spring(0);
const mEl = $("m"), pinEl = {}, loanEl = [];
mEl.setAttribute("viewBox", "8 74 884 526"); mEl.innerHTML = machine();
BANKS.forEach((_, i) => { loanEl[i] = mEl.querySelector(`[data-loan="${i}"]`); for (const s of [1, 2, 3]) pinEl[i + "-" + s] = mEl.querySelector(`[data-pin="${i}-${s}"]`); });
function step(s, dt) { // amortiguación crítica: parte lento, frena lento
  const k = 60; for (let n = 0; n < 4; n++) { const h = dt / 4; s.rate += ((s.to - s.at) * k - s.rate * 2 * Math.sqrt(k)) * h; s.at += s.rate * h; }
  if (Math.abs(s.to - s.at) < 0.05 && Math.abs(s.rate) < 0.05) { s.at = s.to; s.rate = 0; return false; } return true;
}
function drawMachine() {
  BANKS.forEach((_, i) => {
    let stop = beam.at;
    for (const s of [1, 2, 3]) { pinEl[i + "-" + s].setAttribute("transform", translateAlong(P1, [pins[i][s].at, i * PITCH + SLOT[s], 0])); stop = Math.min(stop, pins[i][s].at); }
    loanEl[i].innerHTML = loanArt(Math.max(1, Math.min(loans[i].at, stop)), i * PITCH);
  });
  $("beam").setAttribute("transform", translateAlong(P1, [beam.at, 0, 0])); $("post0").setAttribute("transform", translateAlong(P1, [beam.at, 0, 0]));
}
const LEGEND = [["Lo que pides", "Precio menos tu pie. Es igual para todas"], ["80% del valor", "Financian hasta el 80% de lo que vale la casa"], ["Veces tu renta", "Prestan hasta 55, 60 o 65 rentas mensuales"], ["Dividendo", "La cuota puede ocupar hasta 25% o 30% de tu renta"]];
let raf = 0, last = 0, seen = false;
function tick(now) {
  const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016); last = now;
  let busy = step(beam, dt); for (const l of loans) busy = step(l, dt) || busy; for (const row of pins) for (const s of [1, 2, 3]) busy = step(row[s], dt) || busy;
  drawMachine(); raf = busy ? requestAnimationFrame(tick) : 0;
}
function run() {
  if (still.matches) { for (const s of [beam, ...loans, ...pins.flatMap((r) => r.slice(1))]) { s.at = s.to; s.rate = 0; } drawMachine(); return; }
  if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
}

// ---- textos de la figura 1
$("controls").innerHTML = CONTROLS.map(([k, label, min, max, st]) => `<label for="c-${k}"><span>${label}</span><output id="o-${k}"></output><input type="range" id="c-${k}" min="${min}" max="${max}" step="${st}"></label>`).join("");
const P0 = fitProjection([[0, 0, 0], [12, 0, 0], [0, 12, 0], [12, 12, 0], [5, 5, 24]], 46, 46, { pad: 3 });
const boxes = {}, icon = (s) => `<svg viewBox="${boxes[s] ?? "0 0 900 680"}" data-icon="${s}" aria-hidden="true">${s ? pinArt[s]() : g("blue", A.cyl(2.5, 1, 0, 2, 16) + A.cyl(2.5, 23, 0, 2, 16) + A.box(0, -2, 16, 5, 28, 5))}</svg>`;
const tag = (r, b) => ["", "80%", b.times + "×", num(r.share * 100) + "%"];
const brake = (r, b) => ["Llega a todo lo que pides", "Tope: 80% del valor de la casa", `Tope: ${b.times} veces tu renta`, `Tope: dividendo de hasta ${num(r.share * 100)}% de tu renta`][r.by];
function drawBanks() { // primero las que cubren, de menor a mayor dividendo; después las que se quedan cortas
  const focus = document.activeElement?.dataset?.b, all = results.map((r, i) => ({ ...r, i })), top = Math.max(...all.map((r) => r.asked));
  const row = (r) => { const b = BANKS[r.i], gap = Math.max(1, r.asked - r.amount);
    return `<button class="bank ${r.covers ? "yes" : ""}" data-b="${r.i}" aria-pressed="${r.i === chosen}"><span class="logo ${r.covers ? "yes" : ""}" aria-hidden="true">${b.short}</span><b>${b.name}${best?.i === r.i && r.covers ? ' <em>Conviene</em>' : ""}</b><b class="${r.passes ? (r.covers ? "ok" : "") : "bad"}">${!r.passes ? "No aprueba" : r.covers ? pesos(r.quota) + " al mes" : "Faltan " + num(gap) + " UF"}</b>`
      + `<span class="bar"><span style="width:${r.passes ? r.amount / top * 100 : 0}%"></span></span><i><span>${r.passes ? "Presta " + num(r.amount) + " UF" : "Tu deuda total pasa el 40% de tu renta"}</span>${r.passes ? `<span class="why${r.by ? " hit" : ""}">${icon(r.by)}${brake(r, b)}</span>` : ""}</i></button>`; };
  const group = (title, list) => (list.length ? `<h4>${title} <span>${list.length} de 7</span></h4>` + list.map(row).join("") : "");
  $("banks").innerHTML = group("Cubren lo que pides", all.filter((r) => r.covers).sort((a, b) => a.quota - b.quota)) + group("Se quedan cortas", all.filter((r) => r.passes && !r.covers).sort((a, b) => b.amount - a.amount)) + group("No aprueban", all.filter((r) => !r.passes));
  if (focus) $("banks").querySelector(`[data-b="${focus}"]`)?.focus();
}
$("legend").innerHTML = LEGEND.map(([t, d], i) => `<div>${icon(i)}<p><b>${t}</b>${d}</p></div>`).join("");
for (const el of $("legend").querySelectorAll("svg")) { const q = el.getBBox(), v = `${q.x - 2} ${q.y - 2} ${q.width + 4} ${q.height + 4}`; boxes[el.dataset.icon] = v; el.setAttribute("viewBox", v); }
function refresh() {
  results = BANKS.map((b) => evaluate(b)); best = pick(results); if (followBest && best) chosen = best.i;
  for (const [k, , min, max, , fmt] of CONTROLS) { const el = $("c-" + k); el.value = S[k]; el.style.setProperty("--p", (S[k] - min) / (max - min) * 100 + "%"); $("o-" + k).textContent = fmt(S[k]); el.setAttribute("aria-valuetext", fmt(S[k])); }
  beam.to = X(results[0].asked);
  results.forEach((r, i) => {
    loans[i].to = X(r.amount);
    for (const s of [1, 2, 3]) { pins[i][s].to = X(r.limits[s]); const f = mEl.querySelector(`[data-flag="${i}-${s}"]`), t = r.by === s ? tag(r, BANKS[i])[s] : ""; if (f.dataset.t !== t) { f.dataset.t = t; f.innerHTML = t ? flagArt(t) : ""; } pinEl[i + "-" + s].firstChild.setAttribute("class", "pin" + (r.by === s ? " red" : "")); }
    mEl.querySelector(`[data-lamp="${i}"]`).setAttribute("class", r.covers ? "green" : "red");
    mEl.querySelector(`[data-lane="${i}"]`).classList.toggle("sel", i === chosen);
    const sum = mEl.querySelector(`[data-sum="${i}"] text`); sum.textContent = r.passes ? num(r.amount) + " UF" : "No aprueba"; sum.style.fill = !r.passes ? "var(--red)" : r.covers ? "var(--blue)" : "var(--soft)";
  });
  drawBanks();
  const n = results.filter((r) => r.covers).length, v = $("verdict"); v.classList.toggle("no", !n);
  v.textContent = n ? `${n === 7 ? "Las 7" : n + " de 7"} ${n === 1 ? "cubre" : "cubren"} tu crédito. Conviene ${BANKS[best.i].name}: ${pesos(best.quota)} al mes a ${num(BANKS[best.i].rate, 1)}% anual`
    : best ? `Ninguna cubre las ${num(best.asked)} UF que pides. ${results.filter((r) => r.passes && Math.round(r.amount - best.amount) === 0).length > 1 ? `Varias llegan hasta ${num(best.amount)} UF y ${BANKS[best.i].name} tiene el dividendo más bajo` : `La que más se acerca es ${BANKS[best.i].name}, con ${num(best.amount)} UF`}` : "Hoy ninguna aprueba: tus deudas ocupan demasiado de tu renta";
  const r = results[chosen], b = BANKS[chosen], total = r.total, rent = "$" + num(S.renta, 1) + " millones";
  $("ftitle").textContent = "Las cuentas de " + b.name;
  const rows = [
    ["Lo que pides", `Precio − pie = ${num(PRICE)} − ${num(PRICE * S.pie / 100)}`],
    ["80% del valor", `0,80 × ${num(PRICE)} UF`],
    [`${b.times} veces tu renta`, `${b.times} × ${rent} ÷ $${num(UF)}`],
    [`Dividendo hasta ${r.share * 100}% de tu renta`, `${num(r.share, 2)} × ${rent} − deudas largas = ${pesos(r.room)} al mes, a ${num(b.rate, 1)}% y ${S.plazo} años`],
  ];
  $("rules").innerHTML = rows.map(([t, f], i) => `<div class="rule${i === r.by ? (i ? " min" : " min goal") : ""}">${icon(i)}<div>${t}</div><b>${num(r.limits[i])} UF</b><span>${f}</span></div>`).join("")
    + `<div class="rule lone"><div>Deuda total, máximo 40%</div><b class="${total > 0.4 ? "alert" : ""}">${num(total * 100)}%</b><span>(dividendo + todas tus cuotas) ÷ renta${b.score ? `. Con score desde ${b.score}, el dividendo puede llegar a 30%` : ". Esta institución no hace excepción por score"}</span></div>`;
  if (seen) run(); journeyUpdate();
}
$("controls").addEventListener("input", (e) => { const k = e.target.id.slice(2); S[k] = Number(e.target.value); refresh(); });
const choose = (i) => { followBest = i === best?.i; chosen = i; refresh(); };
$("banks").addEventListener("click", (e) => { const b = e.target.closest("[data-b]"); if (b) choose(+b.dataset.b); });
mEl.addEventListener("click", (e) => { const l = e.target.closest("[data-lane]"); if (l) choose(+l.dataset.lane); });
new IntersectionObserver((en) => { if (en.at(-1).isIntersecting && !seen) { seen = true; run(); } }, { threshold: 0.2 }).observe(mEl);

// ---- figura 2: la escalera de certeza
const STAGES = [
  ["Aviso", 5, "Curiosidad: ve una casa en el sur mientras espera su vuelo", "¿Vivir allá calza con mi turno?", () => "El aeropuerto Pichoy queda a unos 10 minutos en auto y la ficha es clara: 11.000 UF, 161 m², 5.000 m² de terreno"],
  ["Visita 3D", 15, "Ilusión: ya se imagina adentro", "¿Cómo se vería con mi estilo?", () => "Recorre la maqueta 3D desde donde esté y prueba cinco estilos de decoración"],
  ["WhatsApp", 22, "Ganas de conversar, sin compromiso", "¿Me alcanza?", () => "Una respuesta rápida y una sola pregunta para partir: su renta aproximada"],
  ["Datos una sola vez", 30, "Alivio: no tiene que repetir trámites", "¿Tengo que repetir esto en cada banco?", () => "Renta, REDEC, F22 y pie se cargan una sola vez y sirven para las siete instituciones"],
  ["Evaluación en paralelo", 45, "Ansiedad: espera el veredicto", "¿Y si un banco me rechaza?", () => { const n = results.filter((r) => r.covers).length; return n ? `Compara siete respuestas a la vez. Con los datos de arriba, ${n === 7 ? "las 7" : n + " de 7"} ${n === 1 ? "cubre" : "cubren"} el crédito y conviene ${BANKS[best.i].name}` : "Compara siete respuestas a la vez. Con los datos de arriba ninguna cubre el crédito completo, y ya sabe qué tope mover"; }],
  ["Mejora tributaria", 52, "Alivio: descubre que tiene palancas", "¿Es legal? ¿Me conviene?", () => { const r = neededRent(); return `Recibe ideas según su caso y las valida su contador antes de declarar.${r ? ` Con sus deudas y pie actuales, necesita demostrar una renta cercana a $${num(r, 1)} millones` : " Con sus deudas y pie actuales, subir la renta no basta: conviene bajar deudas o sumar pie"}`; }],
  ["Preaprobación", 62, "Orgullo: se siente comprador", "¿Me van a respetar estas condiciones?", () => best?.covers ? `Una carta con monto, tasa y vigencia: ${num(best.amount)} UF en ${BANKS[best.i].name}, ${pesos(best.quota)} al mes` : null],
  ["Visita y promesa", 74, "Emoción y vértigo: pisa el terreno", "¿Qué pasa si al final el crédito no sale?", () => `Visita en sus días de descanso y firma una promesa con plazos claros y una salida si el banco rechaza. Ya tiene listo su pie de ${num(PRICE * S.pie / 100)} UF`],
  ["Tasación y títulos", 84, "Impaciencia: ahora depende de otros", "¿Y si la tasación sale más baja?", () => "Un abogado estudia los títulos. Si la tasación baja, se recalcula el tope del 80% y sabe al tiro cuánto pie le falta"],
  ["Escritura", 94, "Solemnidad: firma ante notario", "¿Qué estoy firmando exactamente?", () => "Revisa antes, con calma, el monto, la tasa, el CAE, los seguros y los gastos operacionales"],
  ["Inscripción en el CBR", 98, "Calma, con algo de espera", "¿Ya es mía?", () => "El Conservador de Bienes Raíces inscribe la casa a su nombre: en ese momento pasa a ser dueño"],
  ["Llaves", 100, "Felicidad: empieza su vida en el sur", "¿Por dónde parto?", () => "Entrega con acta, acceso a las cámaras desde el celular y los contactos para la mudanza"],
];
const GATE = 6, STEPX = 114, W = 86, D = 92, H = (i) => 16 + STAGES[i][1] * 4.1;
const P2 = (() => { const pts = STAGES.flatMap((_, i) => boxCorners({ x: i * STEPX, y: 0, w: W, d: D }, 0, H(i) + 66)); return fitProjection(pts, 1320, 620, { pad: 16, azimuth: 66 }); })();
const B = kitFor(P2);
const house = (x, y, z, s = 1) => g("brick", B.box(x, y, z, 40 * s, 26 * s, 14 * s, { r: 0.3 })) + g("wood", B.box(x, y, z + 14 * s, 40 * s, 26 * s, 11 * s, { r: 0.3 }) + B.poly([[x + 40 * s, y, z + 25 * s], [x + 40 * s, y + 26 * s, z + 25 * s], [x + 40 * s, y + 13 * s, z + 36 * s]], 0))
  + g("dark", B.roof(x, y, z + 25 * s, 40 * s, 26 * s, 11 * s, 2 * s))
  + [5, 28].map((q) => B.poly([[x + q * s, y + 26 * s, z + 4 * s], [x + (q + 8) * s, y + 26 * s, z + 4 * s], [x + (q + 8) * s, y + 26 * s, z + 11 * s], [x + q * s, y + 26 * s, z + 11 * s]], "top")).join("")
  + [5, 16.5, 28].map((q) => B.poly([[x + q * s, y + 26 * s, z + 16.5 * s], [x + (q + 8) * s, y + 26 * s, z + 16.5 * s], [x + (q + 8) * s, y + 26 * s, z + 22.5 * s], [x + q * s, y + 26 * s, z + 22.5 * s]], "top")).join("")
  + g("dark", B.poly([[x + 17 * s, y + 26 * s, z], [x + 24 * s, y + 26 * s, z], [x + 24 * s, y + 26 * s, z + 11 * s], [x + 17 * s, y + 26 * s, z + 11 * s]], 2));
const tree = (x, y, z, s = 1) => g("wood", B.cyl(x, y, z, 1.6 * s, 8 * s, { n: 10 })) + g("tree", [[8, 9], [15, 7], [22, 4.6]].map(([q, r]) => B.cyl(x, y, z + q * s, r * s, 7 * s, { n: 14 })).join(""));
const phone = (x, y, z, w = 30, h = 50) => B.box(x - 3, y - 4, z, w + 6, 13, 3, { r: 2 }) + g("dark", B.box(x, y, z + 3, w, 4, h, { r: 1.6 })) + B.poly([[x + 2.5, y + 4, z + 8], [x + w - 2.5, y + 4, z + 8], [x + w - 2.5, y + 4, z + h - 1], [x + 2.5, y + 4, z + h - 1]], "top");
const paper = (x, y, z, w = 34, d = 26, n = 5) => B.box(x, y, z, w, d, 1.4, { r: 0.6 }) + Array.from({ length: n }, (_, i) => B.line([x + 4, y + 5 + i * 4, z + 1.4], [x + w - (i % 2 ? 4 : 9), y + 5 + i * 4, z + 1.4], "mid")).join("");
const ART = [
  (z) => B.box(16, 22, z, 5, 5, 52) + B.box(66, 22, z, 5, 5, 52) + B.box(10, 27, z + 18, 67, 3, 32, { r: 1 }) + g("blue", B.box(10, 27, z + 50, 67, 3, 5, { r: 1 })) + B.front(43.5, 30, z + 34, "Se vende", 13, "hi", "middle") + B.front(43.5, 30, z + 23, "11.000 UF", 9.5, "hi", "middle") + tree(80, 14, z, 0.8),
  (z) => phone(6, 10, z, 66, 46) + B.cyl(40, 40, z, 25, 3, { n: 40 }) + B.cyl(40, 40, z + 3, 22, 1.4, { n: 40 }) + house(24, 30, z + 4.4, 0.8),
  (z) => phone(26, 16, z, 32, 58) + g("blue", B.box(31, 21, z + 38, 34, 2, 13, { r: 1 })) + B.box(18, 21, z + 22, 32, 2, 12, { r: 1 }) + [26, 34, 42].map((x) => dotsSvg([iso([x, 23, z + 28], P2)], { size: 1.6, tone: "hi" })).join("") + g("blue", B.box(35, 21, z + 9, 28, 2, 10, { r: 1 })),
  (z) => B.box(10, 8, z, 62, 40, 4, { r: 3, bevel: 1 }) + g("blue", B.box(14, 12, z + 4, 54, 3, 40, { r: 1 })) + ["Renta", "REDEC", "F22", "Pie"].map((t, i) => B.box(17, 18 + i * 7, z + 4, 48, 1.4, 34 - i * 8, { r: 0.4 }) + B.front(41, 19.4 + i * 7, z + 38 - i * 8 - 8, t, 8.4, "hi", "middle")).join("") + g("blue", B.box(14, 46, z + 4, 54, 2, 3, { r: 1 })),
  (z) => B.box(6, 4, z, 74, 54, 5, { r: 3, bevel: 1 }) + `<g id="mini"></g>`,
  (z) => B.box(8, 10, z, 40, 44, 6, { r: 3, bevel: 1.2 }) + g("dark", B.box(12, 14, z + 6, 32, 9, 1.4, { r: 1 })) + [0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => g(r === 3 && c === 2 ? "blue" : "", B.box(12 + c * 11.2, 26.5 + r * 6.6, z + 6, 8.6, 4.6, 2, { r: 1 })))).join("") + [[62, 18, 9], [72, 34, 6], [58, 42, 4]].map(([x, y, n]) => Array.from({ length: n }, (_, i) => B.cyl(x, y, z + i * 3.2, 8, 3.2)).join("")).join(""),
  (z) => paper(10, 12, z, 44, 40, 7) + g("blue", B.cyl(42, 42, z + 1.4, 6, 0.8)) + B.cyl(66, 30, z, 8, 3) + B.cyl(66, 30, z + 3, 3, 14) + B.cyl(66, 30, z + 17, 5, 4),
  (z) => B.box(8, 14, z, 70, 34, 3, { r: 2 }) + g("wood", B.box(20, 20, z + 3, 5, 6, 48) + B.box(53, 20, z + 3, 5, 6, 48) + B.box(18, 19, z + 51, 42, 8, 5)) + B.poly([[25, 21, z + 3], [53, 21, z + 3], [53, 21, z + 51], [25, 21, z + 51]], "top") + tree(36, 21, z + 3, 0.7) + g("brick", (() => B.poly([[53, 24, z + 3], [78, 36, z + 3], [78, 36, z + 49], [53, 24, z + 49]], 2))()) + paper(24, 30, z + 3, 26, 15, 2),
  (z) => B.box(6, 6, z, 50, 40, 3, { r: 2 }) + house(11, 10, z + 3, 0.95) + B.box(6, 48, z, 74, 8, 2, { r: 1 }) + lineSvg(topTicks(9, 78, 3, 5, 48.6, z + 2, [2.4, 4.6], P2).minor, { tone: "mid" }) + lineSvg(topTicks(9, 78, 3, 5, 48.6, z + 2, [2.4, 4.6], P2).major, { tone: "hi" }) + [0, 1, 2, 3].map((i) => B.box(61 + (i % 2), 12, z + i * 2.6, 19, 28, 2.6, { r: 0.6 })).join(""),
  (z) => g("wood", B.box(10, 12, z, 6, 6, 20) + B.box(68, 12, z, 6, 6, 20) + B.box(10, 46, z, 6, 6, 20) + B.box(68, 46, z, 6, 6, 20) + B.box(5, 8, z + 20, 75, 48, 4, { r: 2, bevel: 1 })) + paper(14, 16, z + 24, 38, 32, 6) + g("dark", B.cyl(66, 22, z + 24, 6, 3) + B.cyl(66, 22, z + 27, 2.2, 6)) + g("blue", B.cyl(66, 22, z + 30, 1.5, 24, { n: 12 })) + g("red", B.cyl(44, 41, z + 25.4, 4, 1)),
  (z) => B.box(12, 14, z, 60, 34, 4, { r: 1 }) + B.box(14, 16, z + 4, 56, 30, 58, { r: 1 }) + [0, 1, 2, 3].map((i) => (i === 2 ? g("blue", B.box(17, 46, z + 7 + i * 14, 50, 10, 11, { r: 0.6 })) : B.box(17, 46, z + 7 + i * 14, 50, 1.4, 11, { r: 0.6 })) + g("dark", B.box(37, i === 2 ? 56 : 47.4, z + 11 + i * 14, 10, 1.6, 2.4, { r: 0.6 }))).join("") + B.box(12, 14, z + 62, 60, 34, 3, { r: 1 }),
  (z) => tree(10, 10, z, 1.15) + tree(78, 12, z, 1.3) + house(18, 12, z, 1.12) + g("wood", B.box(67, 30, z, 15, 16, 11, { r: 0.4 })) + g("dark", B.roof(67, 30, z + 11, 15, 16, 6, 1)) + tree(9, 44, z, 0.7) + g("blue", B.cyl(30, 52, z, 5.4, 2) + B.box(35, 50.6, z, 18, 2.8, 2, { r: 0.4 }) + B.box(46, 53, z, 2.4, 4, 2, { r: 0.2 }) + B.box(50.6, 53, z, 2.4, 4, 2, { r: 0.2 })) + B.cyl(30, 52, z + 2, 2.4, 0.4, { n: 14 }),
];
function stairs() {
  const all = boxCorners({ x: 0, y: 0, w: STEPX * 11 + W, d: D }, 0, 0), out = [`<path class="iso-halo" d="${haloOf({ x: 0, y: 0, w: STEPX * 11 + W, d: D, r: 6 }, -6, 6, P2)}"/>`, B.box(-10, -8, -8, STEPX * 11 + W + 20, D + 18, 8, { r: 8, bevel: 1.5 })];
  STAGES.forEach(([name, pct], i) => {
    const x = i * STEPX, h = H(i), s = [];
    s.push(B.box(x, 0, 0, W, D, h - 5, { r: 2 }));
    // regla de certeza en la cara frontal: una línea cada 10%
    for (let q = 10; q <= pct - 1; q += 10) s.push(B.line([x, D, 16 + q * 4.1 - 5], [x + (q % 50 ? 10 : 20), D, 16 + q * 4.1 - 5], "mid"));
    s.push(`<g class="cap" data-cap="${i}">${B.box(x - 1.5, -1.5, h - 5, W + 3, D + 3, 5, { r: 3, bevel: 1 })}</g>`);
    s.push(lineSvg(planOutline({ x: x + 3, y: 63, w: W - 6, d: 25, r: 3 }, h, P2, 3), { tone: "faint" }));
    s.push(B.front(x + W / 2, D, h > 44 ? h - 31 : h - 24, pct + "%", h > 44 ? 25 : 19, "hi", "middle"));
    s.push(`<g transform="${translateAlong(P2, [x, 0, 0])}">${ART[i](h)}</g>`);
    if (i < 11) { const n = 4, dh = (H(i + 1) - h) / n; for (let q = 0; q < n; q++) s.push(B.box(x + W + 1.5 + q * 6.2, 64, h - 8, 6.4, 23, Math.max(2, (q + 0.6) * dh) + 8, { r: 0.3 })); }
    if (i === GATE) s.push(`<g id="gate"></g>`);
    out.push(`<g class="st" data-st="${i}">${s.join("")}</g><g data-slot="${i}"></g>`);
  });
  return out.join("");
}
const jEl = $("j"); jEl.innerHTML = stairs();
const token = document.createElementNS("http://www.w3.org/2000/svg", "g"); token.setAttribute("class", "bot");
{ // el copiloto: un robot que vuela con propulsores y lleva a la persona sentada en los hombros
  const K = 1.7, q = (v) => v.map((n) => n * K), at = (...v) => iso(q(v), P2), zero = iso([0, 0, 0], P2);
  const box = (x, y, z, w, d, h, r = 1, bevel = 0) => B.box(...q([x, y, z, w, d, h]), { r: r * K, bevel: bevel * K });
  const face = (x0, x1, y, z0, z1) => B.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]].map(q), 2);
  const limb = (pts, w, cls) => { const d = "M" + pts.map((v) => v.map((n) => n.toFixed(1)).join(" ")).join("L"); return `<g class="limb ${cls}"><path class="edge" d="${d}" stroke-width="${w * K + 2.2}"/><path class="fill" d="${d}" stroke-width="${w * K}"/></g>`; };
  const dot = ([x, y], rad, cls) => `<circle class="${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rad * K).toFixed(1)}"/>`;
  const flame = (x) => { const [cx, cy] = at(x, 0, 0.5), f = (w, h, cls) => `<path class="${cls}" d="M${-w} 0Q${-w} ${h * 0.45} 0 ${h}Q${w} ${h * 0.45} ${w} 0Z"/>`; return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><g class="flame">${f(8, 34, "f1") + f(4.4, 20, "f2")}</g></g>`; };
  const legs = [-1, 1].map((s) => limb([at(s * 12 - 1, 0, 28.5), at(s * 13 - 1, 11, 27), at(s * 13 - 1, 12, 17)], 4.6, "pants") + limb([at(s * 13 - 1, 12, 15.5), at(s * 13 - 1, 15, 15)], 4.4, "shoe")).join("");
  const [hx, hy] = at(0, -3, 57), [sx, sy] = at(6.5, -2, 46), h = (n) => n * K;
  const head = dot([hx, hy], 8, "skin") + `<path class="hair" d="M${hx - h(8)} ${hy - h(0.6)}A${h(8)} ${h(8)} 0 0 1 ${hx + h(8)} ${hy - h(0.6)}Q${hx + h(4)} ${hy - h(4.6)} ${hx - h(1)} ${hy - h(3.6)}Q${hx - h(5)} ${hy - h(3)} ${hx - h(8)} ${hy - h(0.6)}Z"/>`
    + dot([hx + h(0.2), hy + h(0.6)], 0.95, "ink") + dot([hx + h(5), hy + h(0.6)], 0.95, "ink") + `<path class="smile" d="M${hx + h(0.2)} ${hy + h(3.2)}Q${hx + h(2.6)} ${hy + h(5.8)} ${hx + h(5)} ${hy + h(3.2)}"/>`;
  const arm = `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})"><g class="arm"><g class="wag">${limb([[0, 0], [h(12), 0]], 4.2, "shirt") + limb([[h(14.5), 0], [h(20), 0]], 1.7, "hand") + dot([h(14), 0], 2.5, "skin")}</g></g></g>`;
  const eyes = [-2.2, 4.9].map((x) => { const [ex, ey] = at(x, 8, 34); return `<g transform="translate(${ex.toFixed(1)} ${ey.toFixed(1)})"><path class="eye" d="M-2.6 1.6Q0 -4 2.6 1.6"/></g>`; }).join("");
  token.innerHTML = `<g class="lean" data-c="${zero[0].toFixed(1)} ${(zero[1] - 45).toFixed(1)}"><g class="hover">` + flame(-8) + flame(8)
    + g("dark", [-8, 8].map((x) => B.cyl(...q([x, 0, 0, 5, 5]))).join("")) + limb([at(-17, 0, 22), at(-20, 3, 15), at(-15, 11, 14)], 4.6, "metal")
    + g("white", box(-15, -9, 5, 30, 18, 20, 6, 2)) + g("blue", box(-6.5, 9, 9, 13, 1, 10, 0.6)) + B.front(...q([0, 10, 11.2]), "IA", 14, "hi", "middle").replace("<text", '<text style="fill:#fff"')
    + g("blue", box(-7, -7, 28, 14, 8, 21, 3.5, 1.5)) + limb([at(-7, -2, 46), at(-11, 3, 42), at(-6, 4, 42)], 4.2, "shirt")
    + g("blue", box(-12, -2, 30, 24, 6, 7, 1)) + g("white", box(-10, -5, 26, 20, 13, 16, 5, 1.5)) + g("dark", face(-7.6, 7.6, 8, 29.5, 38.5)) + eyes
    + dot(at(-6, 4, 42.5), 2.4, "skin") + limb([at(17, 0, 22), at(21, 3, 15), at(15, 11, 14)], 4.6, "metal") + legs + head + arm + "</g></g>";
  jEl.appendChild(token);
}
const lean = token.querySelector(".lean"); let tilt = 0, prevPos = 0;
let at = 0, pos = 0, move = null, playing = 0, jraf = 0, view = null, gateAt = 1, gateTo = 1;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function place(p) { // vuela por encima de los objetos, en línea continua entre pilares
  const i = Math.min(10, Math.floor(p)), u = p - i, x = p * STEPX + 43, z = H(i) + (H(i + 1) - H(i)) * u;
  token.setAttribute("transform", translateAlong(P2, [x, 40, z + 92]));
  lean.setAttribute("transform", `rotate(${tilt.toFixed(2)} ${lean.dataset.c})`);
  return iso([x, 46, z], P2);
}
function drawGate() { // barrera a la salida de la preaprobación, con letrero
  const x = GATE * STEPX + 70, z = H(GATE), t = (1 - gateAt) * 1.35, len = 33, c = Math.cos(t), s = Math.sin(t), y = 58, w = 8;
  const at = (q, u) => [x + 5, y + q * len * c - u * w * s, z + 13 + q * len * s + u * w * c];
  const arm = [0, 1, 2, 3].map((i) => g(i % 2 ? "white" : gateTo ? "red" : "green", B.poly([at(i / 4, 0), at((i + 1) / 4, 0), at((i + 1) / 4, 1), at(i / 4, 1)], 2))).join("");
  $("gate").innerHTML = g("dark", B.box(x - 3, y - 7, z, 10, 9, 18, { r: 1 }) + B.box(x, y - 5, z + 18, 4, 4, 32, { r: 0.6 })) + arm
    + g(gateTo ? "red" : "green", B.box(x - 62, y - 4, z + 50, 78, 4, 25, { r: 2 })) + B.front(x - 23, y, z + 57, gateTo ? "Cerrada" : "Abierta", 17, "hi", "middle").replace("<text", '<text style="fill:#fff"');
}
function frameView(focus, instant) {
  const small = jEl.clientWidth < 760, tw = small ? Math.max(330, jEl.clientWidth * 0.95) : 1320, th = small ? tw * 1.02 : 620;
  const goal = small ? [Math.max(0, Math.min(1320 - tw, focus[0] - tw / 2)), focus[1] - th * 0.66, tw, th] : [0, -54, 1320, 674];
  if (!view || instant || view[2] !== tw) view = goal; else view = view.map((v, i) => v + (goal[i] - v) * 0.12);
  jEl.setAttribute("viewBox", view.map((v) => v.toFixed(1)).join(" ")); return view.some((v, i) => Math.abs(v - goal[i]) > 0.4);
}
function jtick(now) {
  if (move) { move.t0 ??= now; const q = Math.min(1, (now - move.t0) / move.ms); pos = move.from + (move.to - move.from) * ease(q); if (q >= 1) move = null; }
  gateAt += (gateTo - gateAt) * 0.14; if (Math.abs(gateTo - gateAt) < 0.004) gateAt = gateTo; drawGate();
  const want = Math.max(-13, Math.min(13, (pos - prevPos) * 420)); prevPos = pos; tilt += (want - tilt) * 0.12; if (!move && Math.abs(tilt) < 0.05) tilt = 0;
  token.classList.toggle("fly", !!move);
  const spot = place(pos), busy = frameView(at === reach() ? spot : iso([at * STEPX + 43, 46, H(at)], P2)); jraf = busy || move || tilt || gateAt !== gateTo ? requestAnimationFrame(jtick) : 0;
}
const jrun = () => { if (still.matches) { pos = prevPos = reach(); move = null; tilt = 0; gateAt = gateTo; drawGate(); place(pos); frameView(iso([at * STEPX + 43, 46, H(at)], P2), true); } else if (!jraf) jraf = requestAnimationFrame(jtick); };
const open = () => !!best?.covers, reach = () => (open() ? at : Math.min(at, GATE)); // el robot no pasa la barrera cerrada
const send = () => { move = Math.abs(reach() - pos) < 1e-3 ? null : { from: pos, to: reach(), ms: Math.min(3200, 1100 + 260 * Math.abs(reach() - pos)) }; };
function goTo(i) { at = Math.max(0, Math.min(11, i)); send(); paint(); jrun(); }
function paint() {
  const [name, pct, feel, doubt, solve] = STAGES[at], blocked = at >= GATE && !open(), text = blocked && at === GATE ? null : solve();
  [...$("nav").children].forEach((b, i) => { b.className = i < at ? "done" : !open() && i >= GATE ? "off" : ""; i === at ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); });
  jEl.querySelectorAll("[data-cap]").forEach((c, i) => c.setAttribute("class", "cap" + (i <= reach() ? " on" : "")));
  $("detail").innerHTML = `<div><h3>${name}</h3><p class="pct">${pct}%<small>certeza de compra, ilustrativa</small></p></div><dl><dt>Qué siente</dt><dd>${feel}</dd></dl><dl><dt>Qué lo frena</dt><dd>${doubt}</dd></dl><dl><dt>Qué lo resuelve</dt><dd>${text ?? `<span class="alert">La barrera está cerrada.</span> ${best ? `Faltan ${num(best.asked - best.amount)} UF: más pie, menos deudas o más renta la abren` : "Primero hay que bajar deudas"}`}${blocked && at > GATE ? ' <span class="alert">Con los datos de arriba, el viaje se detiene en la preaprobación</span>' : ""}</dd></dl>`;
  token.classList.toggle("wait", blocked); token.classList.toggle("won", at === 11 && !blocked);
  $("prev").disabled = at === 0; $("next").disabled = at === 11;
}
function journeyUpdate() {
  gateTo = open() ? 0 : 1; const nc = results.filter((r) => r.covers).length, gb = $("gatebar"); gb.className = nc ? "yes" : "no";
  gb.textContent = nc ? `Barrera abierta: ${nc} de 7 ${nc === 1 ? "cubre" : "cubren"} el crédito` : "Barrera cerrada: ninguna cubre el crédito";
  const z = H(4) + 5, top = Math.max(1, ...results.map((r) => r.asked)); $("mini").innerHTML = results.map((r, i) => B.box(10, 8 + i * 6.8, z, 66, 5, 1.6, { r: 0.6 }) + g(r.covers ? "blue" : r.passes ? "ghost" : "red", B.box(10, 8.6 + i * 6.8, z + 1.6, Math.max(3, 62 * Math.min(1, r.amount / top)), 3.8, 8, { r: 0.6 }))).join("");
  if ((move ? move.to : pos) !== reach()) send(); paint(); jrun();
}
const stop = () => { clearInterval(playing); playing = 0; $("play").textContent = "Recorrer el viaje"; };
$("play").onclick = () => { if (playing) return stop(); if (at === 11 || (at >= GATE && !open())) { goTo(0); } else goTo(at + 1); $("play").textContent = "Pausar"; playing = setInterval(() => { if (at === 11 || (at === GATE && !open())) return stop(); goTo(at + 1); }, 7500); };
$("prev").onclick = () => { stop(); goTo(at - 1); }; $("next").onclick = () => { stop(); goTo(at + 1); };
$("nav").innerHTML = STAGES.map(([n], i) => `<button aria-label="${i + 1}. ${n}"><b>${i + 1}</b><span>${n}</span></button>`).join("");
[...$("nav").children].forEach((b, i) => (b.onclick = () => { stop(); goTo(i); }));
jEl.addEventListener("click", (e) => { const s = e.target.closest("[data-st]"); if (s) { stop(); goTo(+s.dataset.st); } });
$("trip").addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); stop(); goTo(at + d); } });
const stageEl = mEl.parentNode; stageEl.scrollLeft = stageEl.scrollWidth; // en celular parte mostrando bancos y topes
const jro = new ResizeObserver(() => frameView(place(pos), true)); jro.observe(jEl);
const boot = (d) => { if (d?.S) { Object.assign(S, d.S); at = pos = d.at ?? 0; } refresh(); drawMachine(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: { ...S }, at })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
