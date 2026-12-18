/* Chem final flight book: shared script. No network needed.
   Page sets <body data-page="9b">. Problems are <article class="p" id="9b-03" ...> (see AUTHORING.md). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const PAGE = document.body.dataset.page || "x", PAGES = window.PAGES || [];
  const here = location.pathname.split("/").pop() || "index.html";
  const LS = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

  /* ---------- top bar ---------- */
  const idx = PAGES.findIndex(p => p[0] === here), prev = PAGES[idx - 1], next = PAGES[idx + 1];
  const bar = h("div", "topbar");
  bar.innerHTML = '<button type="button" data-back title="Back">←</button><a href="index.html">Home</a>' + (prev ? '<a href="' + prev[0] + '" title="' + prev[1] + '">◀</a>' : "") +
    '<span class="ttl">' + (idx >= 0 ? PAGES[idx][1] : document.title).split(" · ")[0].replace(/^Mixed set /, "Mix ").replace(/^Mock final /, "Mock ").replace("Chapter 9 mixed set", "9 mix").replace("Flight 2", "Restart").replace("Data sheet", "Data").replace("My misses", "Misses").replace("Start here", "Start") + '</span>' + (next ? '<a href="' + next[0] + '" title="' + next[1] + '">▶</a>' : "") +
    '<button class="tool" data-t="pt" type="button">Table</button><button class="tool" data-t="data" type="button">Data</button><button class="tool" data-t="calc" type="button">Calc</button>';
  document.body.prepend(bar);
  bar.querySelector("[data-back]").onclick = () => { if (history.length > 1) history.back(); else location.href = "index.html"; };
  const main = $("main.sheet");
  if (main && (prev || next) && !$(".pager")) {
    const pg = h("div", "pager", (prev ? '<a href="' + prev[0] + '">◀ ' + prev[1] + '</a>' : "<span></span>") + (next ? '<a href="' + next[0] + '">' + next[1] + ' ▶</a>' : ""));
    main.appendChild(pg);
  }

  /* ---------- number parsing and checking ---------- */
  function toNum(s) {
    s = String(s).trim().replace(/[−–]/g, "-").replace(/,/g, "").replace(/\s+/g, "").replace(/[x×*]10\^?\(?(-?\d+)\)?/i, "e$1").replace(/^10\^\(?(-?\d+)\)?$/, "1e$1");
    if (/^-?\d*\.?\d+\/-?\d*\.?\d+$/.test(s)) { const p = s.split("/").map(Number); return p[1] ? p[0] / p[1] : NaN; }
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : NaN;
  }
  // Text compare ignores case, spaces and stray dots (hydrate dots, a sentence period) but keeps a real decimal point (6.40 is not 640).
  const norm = s => String(s).toLowerCase().replace(/[−–]/g, "-").replace(/(^|[^a-z\d])(\d+)\.(?=\d)/g, "$1$2\u0001").replace(/[\s_·.]/g, "").replace(/\u0001/g, ".");
  function judge(a, raw) { // returns {ok, msg}
    if (a.dataset.text !== undefined) {
      // A key made only of digits is a sig-fig answer: the decimal point and trailing zeros are the whole point, so keep them.
      const numLike = t => /^[-+−–\d.,eE×x*^() ]+$/.test(t) && /\d/.test(t);
      const normNum = t => String(t).trim().toLowerCase().replace(/[−–]/g, "-").replace(/[\s,]/g, "").replace(/[x×*]10\^?\(?(-?\d+)\)?/, "e$1").replace(/e\+/, "e").replace(/^\+/, "");
      const keys = a.dataset.text.split("|");
      const ok = keys.some(t => numLike(t) ? normNum(t) === normNum(raw) : norm(t) === norm(raw));
      // A formula is accepted whatever the capitals (phone keyboards), but CO and Co are different things, so say so.
      const ELS = new Set("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U".split(" "));
      const isFormula = t => /^(\d*[A-Z][a-z]?\d*|[()\[\]·.^+\-−\s]|\d)+(\((aq|s|l|g)\))?$/.test(t) && /[A-Z]/.test(t) && !/^[A-Z][a-z]+$/.test(t)
        && !(/\s/.test(t) && !/[\d()]/.test(t)) && (t.match(/[A-Z][a-z]?/g) || []).every(e => ELS.has(e));  // letter codes like "E C HO" or "BD" are not formulas
      const strip = t => String(t).replace(/[−–]/g, "-").replace(/[\s_·.]/g, "");
      let caps = "";
      if (ok) { const hit = keys.filter(t => !numLike(t) && norm(t) === norm(raw)); if (hit.length && hit.every(isFormula) && !hit.some(t => strip(t) === strip(raw))) caps = hit[0]; }
      return { ok, caps, msg: ok ? "" : keys.every(numLike) ? "Not a match. This one is graded on the exact digits: check the value, the number of significant figures, and the decimal point." : "Not a match. Check spelling, charges and subscripts, or open the solution." };
    }
    const ans = a.dataset.ans;
    if (/^[A-F]$/.test(ans)) return { ok: raw.trim().toUpperCase() === ans, msg: "Not that one. Think about which idea each choice is testing." };
    const u = toNum(raw); if (isNaN(u)) return { ok: false, msg: "Type a number, like 0.449 or 3.65e-19 or -6132.", bad: true };
    const tol = (parseFloat(a.dataset.tol) || 2) / 100;
    const list = ans.split("|").map(Number);
    for (const v of list) {
      if (v === 0 ? Math.abs(u) < 1e-9 : Math.abs(u - v) <= tol * Math.abs(v)) return { ok: true };
    }
    const v = list[0], r = v ? u / v : 0, near = (x, y) => Math.abs(x - y) <= tol * 1.5 * Math.abs(y);
    if (v && near(-u, v)) return { ok: false, msg: "The size is right but the sign is wrong. Whose point of view is the question asking about, and is energy leaving or entering it?" };
    if (v && (near(r, 1000) || near(r, 0.001))) return { ok: false, msg: "You are off by exactly 1000. Check the units the question asks for (J vs kJ, g vs kg, mL vs L)." };
    if (v && (near(u - 273.15, v) || near(u + 273.15, v) || near(u - 273, v) || near(u + 273, v))) return { ok: false, msg: "Off by 273: check whether the question wants kelvin or degrees Celsius." };
    if (v && Math.abs(u - v) <= 0.08 * Math.abs(v)) return { ok: false, msg: "Close, but outside rounding range. Carry extra digits through the middle steps and round only at the end." };
    return { ok: false, msg: "Not yet. Recheck the setup before the arithmetic: what is being asked, and in what unit?" };
  }

  /* ---------- problem cards ---------- */
  const KEY = "cf_" + PAGE, WHY = ["didn't know the method", "set it up wrong", "sign or unit", "sig figs / rounding", "arithmetic slip", "misread it"];
  let st = LS.get(KEY, {});
  const save = () => LS.set(KEY, st);
  const probs = $$("article.p");
  if (probs.length) { const tot = LS.get("cf_tot", {}); tot[PAGE] = probs.length; LS.set("cf_tot", tot); }
  const pageTitle = idx >= 0 ? PAGES[idx][1] : document.title;
  function status(s) { // 2 right first try, 1 right after miss/partly, 0 missed/shown, undefined untouched
    if (!s || !(s.done || s.wrongs)) return undefined;
    if (!s.done) return 0;
    if (s.self !== undefined) return s.self;
    if (s.right) return s.wrongs ? 1 : 2;
    return 0;
  }
  probs.forEach((a, i) => {
    const id = a.id || (a.id = PAGE + "-" + (i + 1));
    const auto = a.dataset.ans !== undefined || a.dataset.text !== undefined, mc = /^[A-F]$/.test(a.dataset.ans || "");
    const head = h("div", "ph", '<span class="n">Q' + (i + 1) + '</span><span class="tp">' + (a.dataset.topic || "") + '</span>' +
      (a.dataset.src === "slide" ? '<span class="badge">from her slides</span>' : "") + '<button class="star" type="button" aria-pressed="false">redo later</button>');
    a.prepend(head);
    const sol = $(".sol", a);
    const row = h("div", "prow"), fb = h("div", "result"), self = h("div", "selfrow"), why = h("div", "whyrow");
    fb.style.display = "none";
    if (mc) row.innerHTML = '<span class="mc">' + $$("ol.choices>li", a).map((_, k) => '<button type="button" data-pick="' + "ABCDEF"[k] + '">' + "ABCDEF"[k] + '</button>').join("") + '</span>';
    else if (auto) row.innerHTML = '<input type="text" inputmode="' + (a.dataset.text !== undefined ? "text" : "text") + '" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="your answer" aria-label="Your answer">' + (a.dataset.unit ? '<span class="unit">' + a.dataset.unit + '</span>' : "");
    row.insertAdjacentHTML("beforeend", (auto ? '<button class="btn" data-check type="button">Check</button>' : "") + '<button class="btn ghost" data-show type="button">' + (auto ? "Show solution" : "I worked it on paper: show solution") + '</button><button class="btn ghost small" data-redo type="button" style="display:none">Redo</button>');
    self.innerHTML = 'How did yours compare? <button type="button" data-self="2">Got it</button><button type="button" data-self="1">Partly</button><button type="button" data-self="0">Missed</button>';
    why.innerHTML = 'What went wrong? ' + WHY.map((w, k) => '<button type="button" data-why="' + k + '">' + w + '</button>').join("");
    if (sol) { a.insertBefore(row, sol); a.insertBefore(fb, sol); } else { a.append(row, fb); }
    a.append(self, why);
    const inp = $("input", row);
    const S = () => st[id] || (st[id] = {});
    function paint() {
      const s = st[id] || {}, v = status(s);
      a.classList.toggle("revealed", !!s.done);
      a.classList.toggle("right", v === 2); a.classList.toggle("part", v === 1); a.classList.toggle("wrong", v === 0);
      if (inp) { if (document.activeElement !== inp) inp.value = s.raw || ""; inp.disabled = !!s.done; }
      $$("[data-pick]", row).forEach(b => { b.setAttribute("aria-pressed", s.raw === b.dataset.pick); b.disabled = !!s.done; });
      const chk = $("[data-check]", row), sh = $("[data-show]", row), rd = $("[data-redo]", row);
      if (chk) chk.style.display = s.done ? "none" : ""; sh.style.display = s.done ? "none" : ""; rd.style.display = s.done ? "" : "none";
      self.style.display = s.done && (!auto || !s.right) ? "" : "none";
      $$("[data-self]", self).forEach(b => b.setAttribute("aria-pressed", String(s.self) === b.dataset.self));
      why.style.display = (s.wrongs || (s.done && v !== 2 && v !== undefined)) ? "" : "none";
      $$("[data-why]", why).forEach(b => b.setAttribute("aria-pressed", String(s.why) === b.dataset.why));
      $(".star", head).setAttribute("aria-pressed", !!s.star);
      if (s.done && auto) { fb.style.display = ""; fb.innerHTML = '<span class="verdict ' + (s.right ? "right" : "wrong") + '">' + (s.right ? (s.wrongs ? "Correct after " + s.wrongs + (s.wrongs === 1 ? " miss" : " misses") : "Correct, first try") : "Solution shown") + '</span>' + (s.right && s.caps ? '<span class="note"><b>Capitals matter on paper:</b> write ' + s.caps.replace(/</g, "&lt;") + ', exactly like that. Each capital starts a new element (Co is cobalt, CO is carbon plus oxygen).</span>' : "") + (s.right ? '<span class="note">Now compare your setup with the solution below, line by line. Same route?</span>' : ""); }
      else if (s.msg) { fb.style.display = ""; fb.innerHTML = '<span class="verdict wrong">' + s.msg + '</span>'; }
      else fb.style.display = "none";
      summary();
    }
    const set = o => { Object.assign(S(), o, { t: Date.now(), topic: a.dataset.topic || "", pg: here, pt: pageTitle, n: i + 1 }); save(); paint(); };
    const cur = () => inp ? inp.value : (S().raw || "");
    $$("[data-pick]", row).forEach(b => b.onclick = () => set({ raw: b.dataset.pick }));
    const chk = $("[data-check]", row);
    if (chk) chk.onclick = () => {
      const raw = cur(); if (!raw.trim()) return; const r = judge(a, raw), s = S();
      if (r.ok) set({ raw, done: true, right: true, msg: "", caps: r.caps || "" });
      else if (r.bad) set({ raw, msg: r.msg });
      else set({ raw, msg: r.msg, wrongs: (s.lastWrong === raw ? s.wrongs || 1 : (s.wrongs || 0) + 1), lastWrong: raw });
    };
    if (inp) inp.addEventListener("keydown", e => { if (e.key === "Enter") chk.click(); });
    $("[data-show]", row).onclick = () => set({ raw: cur(), done: true, right: false, shown: true, msg: "" });
    $("[data-redo]", row).onclick = () => { const star = S().star; st[id] = star ? { star } : {}; if (!star) delete st[id]; save(); $$("details", a).forEach(d => d.open = false); paint(); };
    $$("[data-self]", self).forEach(b => b.onclick = () => set({ self: +b.dataset.self }));
    $$("[data-why]", why).forEach(b => b.onclick = () => set({ why: +b.dataset.why }));
    $(".star", head).onclick = () => set({ star: !S().star });
    a._paint = paint;
  });
  function summary() {
    const box = $("#summary"); if (!box) return;
    let done = 0, r2 = 0, r1 = 0, r0 = 0;
    probs.forEach(a => { const v = status(st[a.id]); if (v !== undefined && (st[a.id] || {}).done) { done++; if (v === 2) r2++; else if (v === 1) r1++; else r0++; } });
    let pts = 0, got = 0, graded = 0;
    probs.forEach(a => { const p = parseFloat(a.dataset.pts); if (!p) return; pts += p; const s = st[a.id] || {}, v = status(s); if (!s.done) return; if (s.shown && s.self === undefined) return; graded += p; got += v === 2 ? p : v === 1 ? p / 2 : 0; });
    const score = pts ? '<span class="chip ok" style="font-weight:700">Estimated score: ' + Math.round(got) + " / " + pts + (graded < pts ? " (" + graded + " pts graded so far)" : "") + '</span>' : "";
    box.innerHTML = score + '<span class="chip">' + done + " of " + probs.length + ' done</span><span class="chip ok">' + r2 + ' clean</span><span class="chip">' + r1 + ' partly / after a miss</span><span class="chip ' + (r0 ? "warn" : "") + '">' + r0 + ' missed</span>';
  }
  probs.forEach(a => a._paint());
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 60); }

  /* ---------- checklists (index) ---------- */
  $$(".plan input[type=checkbox]").forEach(c => {
    const k = "cf_plan", m = LS.get(k, {}); c.checked = !!m[c.dataset.k];
    c.onchange = () => { const mm = LS.get(k, {}); mm[c.dataset.k] = c.checked; LS.set(k, mm); };
  });
  /* ---------- index progress ---------- */
  $$(".cards a[data-pg]").forEach(a => {
    const s = LS.get("cf_" + a.dataset.pg, {}), tot = (LS.get("cf_tot", {}))[a.dataset.pg];
    const done = Object.values(s).filter(x => x.done).length, miss = Object.values(s).filter(x => x.done && status(x) === 0).length;
    const em = h("em", "", tot ? done + "/" + tot + (miss ? "<br>" + miss + " missed" : "") : "not opened");
    a.appendChild(em); if (tot && done >= tot) a.classList.add("done");
  });
  /* ---------- review queue ---------- */
  const rv = $("#reviewlist");
  if (rv) {
    const items = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!/^cf_/.test(k) || /^cf_(tot|plan|calc)$/.test(k)) continue;
      const m = LS.get(k, {}); for (const id in m) { const s = m[id], v = status(s); if (s.star || v === 0 || v === 1 || (s.wrongs && !s.done)) items.push(Object.assign({ id, v }, s)); }
    }
    const ord = PAGES.map(p => p[0]); items.sort((a, b) => ord.indexOf(a.pg) - ord.indexOf(b.pg) || a.n - b.n);
    rv.innerHTML = items.length ? items.map(s => '<a href="' + s.pg + "#" + s.id + '"><b>' + (s.pt || s.pg) + " · Q" + s.n + '</b><span>' + (s.topic || "") + (s.why !== undefined ? " · " + WHY[s.why] : "") + '</span><em>' + (s.star ? "★ " : "") + (s.v === 0 ? "missed" : s.v === 1 ? "partly" : s.wrongs && !s.done ? "stuck" : "flagged") + '</em></a>').join("") : '<p class="note">Nothing here yet. Every problem you miss, get partly, or flag with “redo later” lands on this page.</p>';
    const cp = $("#copyres"); if (cp) cp.onclick = () => {
      const t = "Chem final results: " + items.map(s => (s.pt || s.pg) + " Q" + s.n + " [" + (s.topic || "") + "] " + (s.v === 0 ? "MISSED" : s.v === 1 ? "partly" : "flagged") + (s.why !== undefined ? " (" + WHY[s.why] + ")" : "")).join("; ");
      navigator.clipboard && navigator.clipboard.writeText(t); cp.textContent = "Copied. Paste it to Claude";
    };
  }

  /* ---------- image zoom ---------- */
  document.addEventListener("click", e => {
    const im = e.target.closest(".fig img, img.slidefig"); if (!im) return;
    const z = h("div", "zoom"); z.appendChild(Object.assign(document.createElement("img"), { src: im.src })); z.onclick = () => z.remove(); document.body.appendChild(z);
  });

  /* ---------- periodic table ---------- */
  const EL = "H,Hydrogen,1.008,2.1;He,Helium,4.003,;Li,Lithium,6.941,1.0;Be,Beryllium,9.012,1.5;B,Boron,10.81,2.0;C,Carbon,12.01,2.5;N,Nitrogen,14.01,3.0;O,Oxygen,16.00,3.5;F,Fluorine,19.00,4.0;Ne,Neon,20.18,;Na,Sodium,22.99,0.9;Mg,Magnesium,24.31,1.2;Al,Aluminum,26.98,1.5;Si,Silicon,28.09,1.8;P,Phosphorus,30.97,2.1;S,Sulfur,32.07,2.5;Cl,Chlorine,35.45,3.0;Ar,Argon,39.95,;K,Potassium,39.10,0.8;Ca,Calcium,40.08,1.0;Sc,Scandium,44.96,1.3;Ti,Titanium,47.87,1.5;V,Vanadium,50.94,1.6;Cr,Chromium,52.00,1.6;Mn,Manganese,54.94,1.5;Fe,Iron,55.85,1.8;Co,Cobalt,58.93,1.8;Ni,Nickel,58.69,1.8;Cu,Copper,63.55,1.9;Zn,Zinc,65.38,1.6;Ga,Gallium,69.72,1.6;Ge,Germanium,72.63,1.8;As,Arsenic,74.92,2.0;Se,Selenium,78.97,2.4;Br,Bromine,79.90,2.8;Kr,Krypton,83.80,3.0;Rb,Rubidium,85.47,0.8;Sr,Strontium,87.62,1.0;Y,Yttrium,88.91,1.2;Zr,Zirconium,91.22,1.4;Nb,Niobium,92.91,1.6;Mo,Molybdenum,95.95,1.8;Tc,Technetium,(98),1.9;Ru,Ruthenium,101.1,2.2;Rh,Rhodium,102.9,2.2;Pd,Palladium,106.4,2.2;Ag,Silver,107.9,1.9;Cd,Cadmium,112.4,1.7;In,Indium,114.8,1.7;Sn,Tin,118.7,1.8;Sb,Antimony,121.8,1.9;Te,Tellurium,127.6,2.1;I,Iodine,126.9,2.5;Xe,Xenon,131.3,2.6;Cs,Cesium,132.9,0.7;Ba,Barium,137.3,0.9;La,Lanthanum,138.9,1.1;Ce,Cerium,140.1,;Pr,Praseodymium,140.9,;Nd,Neodymium,144.2,;Pm,Promethium,(145),;Sm,Samarium,150.4,;Eu,Europium,152.0,;Gd,Gadolinium,157.3,;Tb,Terbium,158.9,;Dy,Dysprosium,162.5,;Ho,Holmium,164.9,;Er,Erbium,167.3,;Tm,Thulium,168.9,;Yb,Ytterbium,173.0,;Lu,Lutetium,175.0,;Hf,Hafnium,178.5,1.3;Ta,Tantalum,180.9,1.5;W,Tungsten,183.8,1.7;Re,Rhenium,186.2,1.9;Os,Osmium,190.2,2.2;Ir,Iridium,192.2,2.2;Pt,Platinum,195.1,2.2;Au,Gold,197.0,2.4;Hg,Mercury,200.6,1.9;Tl,Thallium,204.4,1.8;Pb,Lead,207.2,1.8;Bi,Bismuth,209.0,1.9;Po,Polonium,(209),2.0;At,Astatine,(210),2.2;Rn,Radon,(222),;Fr,Francium,(223),0.7;Ra,Radium,(226),0.9;Ac,Actinium,(227),1.1;Th,Thorium,232.0,;Pa,Protactinium,231.0,;U,Uranium,238.0,;Np,Neptunium,(237),;Pu,Plutonium,(244),;Am,Americium,(243),;Cm,Curium,(247),;Bk,Berkelium,(247),;Cf,Californium,(251),;Es,Einsteinium,(252),;Fm,Fermium,(257),;Md,Mendelevium,(258),;No,Nobelium,(259),;Lr,Lawrencium,(262),;Rf,Rutherfordium,(267),;Db,Dubnium,(270),;Sg,Seaborgium,(271),;Bh,Bohrium,(270),;Hs,Hassium,(277),;Mt,Meitnerium,(276),;Ds,Darmstadtium,(281),;Rg,Roentgenium,(280),;Cn,Copernicium,(285),;Nh,Nihonium,(284),;Fl,Flerovium,(289),;Mc,Moscovium,(288),;Lv,Livermorium,(293),;Ts,Tennessine,(294),;Og,Oganesson,(294),"
    .split(";").map((r, i) => { const p = r.split(","); return { z: i + 1, s: p[0], name: p[1], m: p[2], en: p[3] }; });
  window.ELEMENTS = EL;
  const MASS = {}; EL.forEach(e => MASS[e.s] = parseFloat(String(e.m).replace(/[()]/g, "")));
  function pos(z) {
    if (z === 1) return [1, 1]; if (z === 2) return [1, 18];
    if (z <= 4) return [2, z - 2]; if (z <= 10) return [2, z + 8];
    if (z <= 12) return [3, z - 10]; if (z <= 18) return [3, z];
    if (z <= 36) return [4, z - 18]; if (z <= 54) return [5, z - 36];
    if (z <= 56) return [6, z - 54]; if (z <= 71) return [9, z - 54]; if (z <= 86) return [6, z - 68];
    if (z <= 88) return [7, z - 86]; if (z <= 103) return [10, z - 86]; return [7, z - 100];
  }
  const NM = "H C N O P S Se F Cl Br I".split(" "), ML = "B Si Ge As Sb Te".split(" "), NG = "He Ne Ar Kr Xe Rn Og".split(" ");
  const cfg = z => { // ground-state configuration by Madelung order with the common exceptions
    const ex = { 24: "[Ar] 4s1 3d5", 29: "[Ar] 4s1 3d10", 42: "[Kr] 5s1 4d5", 47: "[Kr] 5s1 4d10", 79: "[Xe] 6s1 4f14 5d10" }; if (ex[z]) return ex[z];
    const order = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"], cap = { s: 2, p: 6, d: 10, f: 14 };
    const cores = [[86, "Rn"], [54, "Xe"], [36, "Kr"], [18, "Ar"], [10, "Ne"], [2, "He"]]; let left = z, out = [], n = 0;
    const core = cores.find(c => c[0] < z); let skip = core ? core[0] : 0;
    for (const o of order) { const c = cap[o[1]], take = Math.min(c, left); if (take <= 0) break; left -= take; n += take; if (n > skip) out.push(o + take); }
    return (core ? "[" + core[1] + "] " : "") + out.join(" ");
  };
  let ptov;
  function openPT() {
    if (!ptov) {
      ptov = h("div", "sheetov", '<div class="oh">Periodic table<span class="sp"></span><button class="btn ghost small" type="button" data-x>Close</button></div><div class="ob"><div class="ptinfo">Tap an element. Mass in g/mol. Teal = nonmetal, amber = metalloid, blue = noble gas, plain = metal.</div><div class="tw"><div class="ptgrid"></div></div><p class="note" style="margin-top:10px">Electronegativities are the rounded Pauling values from your Chapter 4 slide. Zn²⁺, Cd²⁺, Ag⁺ and Al³⁺ have one charge only; groups 1 and 2 are always +1 and +2.</p></div>');
      const g = $(".ptgrid", ptov);
      EL.forEach(e => { const p = pos(e.z), d = h("div", "el" + (NM.includes(e.s) ? " nm" : ML.includes(e.s) ? " ml" : NG.includes(e.s) ? " ng" : ""), "<i>" + e.z + "</i><b>" + e.s + "</b><u>" + e.m + "</u>"); d.style.gridRow = p[0]; d.style.gridColumn = p[1]; d.onclick = () => { $(".ptinfo", ptov).innerHTML = "<b>" + e.z + " · " + e.name + " (" + e.s + ")</b> · molar mass " + e.m + " g/mol" + (e.en ? " · EN " + e.en : "") + (e.z <= 86 ? "<br>" + cfg(e.z) : ""); }; g.appendChild(d); });
      const gap = h("div"); gap.style.gridRow = 8; gap.style.height = "8px"; g.appendChild(gap);
      $("[data-x]", ptov).onclick = () => ptov.classList.remove("on"); document.body.appendChild(ptov);
    }
    ptov.classList.add("on");
  }
  let dataov;
  function openData() {
    if (here === "data.html") return;
    if (!dataov) { dataov = h("div", "sheetov", '<div class="oh">Data sheet<span class="sp"></span><button class="btn ghost small" type="button" data-x>Close</button></div><iframe src="data.html?embed=1" title="Data sheet"></iframe>'); $("[data-x]", dataov).onclick = () => dataov.classList.remove("on"); document.body.appendChild(dataov); }
    dataov.classList.add("on");
  }
  if (/embed=1/.test(location.search)) bar.style.display = "none";

  /* ---------- calculator ---------- */
  function molarMass(f) {
    f = f.replace(/\s+/g, "").replace(/[·•*.](?=\d*[A-Z(])/g, "+"); let total = 0;
    for (const part of f.split("+")) {
      const m = part.match(/^(\d+)?(.*)$/), mult = m[1] ? +m[1] : 1; let i = 0; const s = m[2];
      const grp = () => { let sum = 0; while (i < s.length && s[i] !== ")") { let v; if (s[i] === "(") { i++; v = grp(); if (s[i] !== ")") throw 0; i++; } else { const mm = s.slice(i).match(/^[A-Z][a-z]?/); if (!mm || !(mm[0] in MASS)) throw 0; v = MASS[mm[0]]; i += mm[0].length; } const n = s.slice(i).match(/^\d+/); if (n) { v *= +n[0]; i += n[0].length; } sum += v; } return sum; };
      const v = grp(); if (i !== s.length) throw 0; total += mult * v;
    }
    return total;
  }
  window.molarMass = molarMass;
  function calcEval(expr, ans) {
    let e = expr.replace(/[×x]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/\^/g, "**").replace(/√/g, "sqrt").replace(/π/g, "pi").replace(/,/g, "");
    e = e.replace(/(\d|\.)E([-+]?\d)/g, "$1e$2");
    const ids = e.match(/[A-Za-z_]+/g) || [];
    for (const w of ids) if (!["sqrt", "ln", "log", "exp", "abs", "pi", "ans", "e"].includes(w)) throw new Error("unknown: " + w);
    if (!/^[-+*/().\d\sA-Za-z]*$/.test(e)) throw new Error("bad character");
    e = e.replace(/\be\b(?![-+]?\d)/g, "Math.E");
    return Function("sqrt", "ln", "log", "exp", "abs", "pi", "ans", '"use strict";return (' + e + ")")(Math.sqrt, Math.log, Math.log10, Math.exp, Math.abs, Math.PI, ans);
  }
  window.calcEval = calcEval;
  const sf = (x, n) => { if (!isFinite(x)) return String(x); if (x === 0) return "0"; const a = Math.abs(x); return (a >= 1e6 || a < 1e-3) ? x.toExponential(n - 1).replace("e", " × 10^").replace("^+", "^") : Number(x.toPrecision(n)).toString() === x.toPrecision(n) ? x.toPrecision(n) : x.toPrecision(n); };
  let calc, last = 0;
  function openCalc() {
    if (!calc) {
      calc = h("div", "calc");
      const keys = ["7", "8", "9", "÷", "(", ")", "4", "5", "6", "×", "^", "√", "1", "2", "3", "−", "EE", "ln", "0", ".", "ans", "+", "log", "⌫", "C", "hide", "=", "=", "=", "="];
      calc.innerHTML = '<div class="hist"></div><div class="disp"><input class="expr" type="text" inputmode="none" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="e.g. (26.70×4.184×5.00)÷(19.6×31.67)"><div class="res"></div></div><div class="keys">' +
        keys.slice(0, 26).map(k => '<button type="button" class="' + (/[÷×−+^√()]|EE|ln|log|ans/.test(k) ? "op" : "") + '" data-k="' + k + '">' + k + "</button>").join("") + '<button type="button" class="eq" data-k="=" style="grid-column:span 4">=</button></div>' +
        '<div class="mm">molar mass <input type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="formula, e.g. Ca3(PO4)2"><b></b></div>';
      document.body.appendChild(calc);
      const inp = $(".expr", calc), res = $(".res", calc), hist = $(".hist", calc);
      const ins = t => { const a = inp.selectionStart ?? inp.value.length, b = inp.selectionEnd ?? a; inp.value = inp.value.slice(0, a) + t + inp.value.slice(b); const c = a + t.length; inp.setSelectionRange(c, c); };
      const run = () => { if (!inp.value.trim()) return; try { const v = calcEval(inp.value, last); if (typeof v !== "number" || isNaN(v)) throw 0; last = v; res.innerHTML = "= " + ((Math.abs(v) >= 1e9 || (v !== 0 && Math.abs(v) < 1e-4)) ? Number(v.toPrecision(9)).toExponential().replace("e", " × 10^").replace("^+", "^") : String(Number(v.toPrecision(9)))) + ' <span class="u" style="font-size:12px;font-weight:400">· 3 sf ' + sf(v, 3) + " · 4 sf " + sf(v, 4) + "</span>"; hist.textContent = inp.value + " = " + String(Number(v.toPrecision(7))) + "\n" + hist.textContent; hist.style.whiteSpace = "pre"; } catch (e) { res.textContent = "check the expression"; } };
      $(".keys", calc).addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return; const k = b.dataset.k;
        if (k === "=") run(); else if (k === "C") { inp.value = ""; res.textContent = ""; } else if (k === "⌫") { const a = inp.selectionStart ?? inp.value.length; if (a > 0) { inp.value = inp.value.slice(0, a - 1) + inp.value.slice(a); inp.setSelectionRange(a - 1, a - 1); } }
        else if (k === "hide") { calc.classList.remove("on"); document.body.classList.remove("calcon"); }
        else if (k === "√") ins("sqrt("); else if (k === "ln" || k === "log") ins(k + "("); else if (k === "EE") ins("E"); else ins(k);
      });
      inp.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
      inp.addEventListener("focus", () => { if (matchMedia("(pointer:fine)").matches) inp.setAttribute("inputmode", "text"); });
      const mi = $(".mm input", calc), mo = $(".mm b", calc);
      mi.addEventListener("input", () => { try { const v = molarMass(mi.value); mo.textContent = mi.value ? v.toFixed(2) + " g/mol" : ""; } catch (e) { mo.textContent = mi.value ? "…" : ""; } });
    }
    const on = calc.classList.toggle("on"); document.body.classList.toggle("calcon", on);
  }
  bar.addEventListener("click", e => { const b = e.target.closest("button.tool"); if (!b) return; ({ pt: openPT, data: openData, calc: openCalc })[b.dataset.t](); });

  /* ---------- offline status ---------- */
  const foot = h("div", "offl", location.protocol.startsWith("http") ? "Checking offline copy…" : "Opened from a file: works offline as is.");
  document.body.appendChild(foot);
  function showOff(n, total, v) {
    const ok = n >= total; foot.className = "offl" + (ok ? " ok" : ""); foot.textContent = (ok ? "Saved for offline: " + n + " of " + total + " files. Works offline." : "Saving for offline: " + n + " of " + total + " files… keep this page open.") + (v ? " Version " + v + "." : "");
    const big = $("#offlinestatus"); if (big) { big.className = ok ? "rule" : "trap"; big.textContent = foot.textContent; }
  }
  /* ---------- print mode (?print=1): used to build the PDF backup. Solutions move to the end of the page. ---------- */
  if (/[?&]print=1/.test(location.search)) {
    document.body.classList.add("printing");
    $$("details").forEach(d => { if (!d.closest("article.p")) d.open = true; });
    if (probs.length) {
      const back = h("section", "solback", '<h2 id="solutions">Hints and solutions</h2><p class="note">Work each problem on paper before you look. Numbers match the Q numbers above.</p>');
      probs.forEach((a, i) => {
        const box = h("div", "solitem"); box.id = "s-" + a.id;
        const key = a.dataset.text !== undefined ? a.dataset.text.split("|")[0] : a.dataset.ans !== undefined ? a.dataset.ans.split("|")[0] + (a.dataset.unit && !/^[A-F]$/.test(a.dataset.ans) ? " " + a.dataset.unit : "") : "";
        box.appendChild(h("div", "solhead", '<b>Q' + (i + 1) + '</b> <span class="tp">' + (a.dataset.topic || "") + '</span>' + (key ? ' <span class="key">Answer: ' + key.replace(/</g, "&lt;") + '</span>' : "")));
        $$("details.hint", a).forEach((d, k) => { const hb = h("div", "hintp", "<b>Hint " + (k + 1) + ".</b> "); [...d.childNodes].forEach(n => { if (!(n.tagName === "SUMMARY")) hb.appendChild(n); }); box.appendChild(hb); d.style.display = "none"; });
        const sol = $(".sol", a); if (sol) { sol.style.display = "grid"; box.appendChild(sol); }
        back.appendChild(box);
        const ph = $(".ph", a); if (ph) ph.appendChild(h("span", "tosol", "solution at the end"));
      });
      const anchor = $("#results");
      if (anchor && anchor.parentNode === main) main.insertBefore(back, anchor); else main.appendChild(back);
    }
    return;
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !document.body.dataset.nosw) {
    navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.type === "cache") showOff(e.data.n, e.data.total, e.data.v); });
    const hadCtl = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadCtl && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js").then(r => { try { r.update(); } catch (e) { } return navigator.serviceWorker.ready; }).then(reg => {
      const ask = () => reg.active && reg.active.postMessage({ type: "status" }); ask(); let k = 0; const t = setInterval(() => { ask(); if (++k > 60) clearInterval(t); }, 2000);
    }).catch(() => { foot.textContent = "Offline saving is not available in this browser. Use the PDF copy."; });
  }
})();
