/* Chem final: sprint decks and home screen. Phone-first, one card per screen. No network needed.
   A deck page is <body data-deck="9b" data-page="9b"> with <main class="deck"><section class="sec" data-title><div class="card" data-k=...>.
   Problem cards carry the verified key from the full lesson (data-ans / data-text / data-unit / data-tol) and share its saved state (cf_<page>). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const B = document.body, DECKS = window.DECKS || {}, PAGES = window.PAGES || [];
  const LS = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const COARSE = matchMedia("(pointer:coarse)").matches || /[?&]touch=1/.test(location.search);
  const pgOf = id => id.replace(/-[^-]*$/, "");
  const pageTitle = p => { const r = PAGES.find(x => x[0] === p + ".html"); return r ? r[1] : p; };
  // The teacher's review packet is the scope (12-13). TRACK is the packet in her order; MORE is the older, wider material.
  const TRACK = [
    ["Part 1 · Chapter 9 · 40% of the exam", "Her 19 review problems, in her order.", ["p1a", "p1b", "p1c", "p1d", "r1"]],
    ["Part 2 · Chapters 1 to 8 · 60% of the exam", "Her seven worksheets, plus the topics on her list that have no worksheet problem.", ["w1", "w2", "w3", "w3b", "w4", "w5", "w7", "w12", "r2", "r3"]],
    ["Last look", "", ["cheat"]]
  ];
  const MORE = [
    ["Chapter 9", "", ["9a", "9b", "9c", "9d", "9mix"]],
    ["Chapters 1, 2, 6, 7, 8", "", ["1", "2", "6a", "6b", "7a", "7b", "8a", "8b", "mix1"]],
    ["Chapters 3, 4, 5", "", ["3a", "3b", "4a", "4b", "5", "mix2"]],
    ["Older mixed sets and mock finals", "", ["restart", "mock1", "mock2"]]
  ];
  const ORDER = [].concat(...TRACK.map(g => g[2]));

  /* ---------- answer checking (same rules as the full lessons) ---------- */
  function toNum(s) {
    s = String(s).trim().replace(/[−–]/g, "-").replace(/,/g, "").replace(/\s+/g, "").replace(/[x×*]10\^?\(?(-?\d+)\)?/i, "e$1").replace(/^10\^\(?(-?\d+)\)?$/, "1e$1");
    if (/^-?\d*\.?\d+\/-?\d*\.?\d+$/.test(s)) { const p = s.split("/").map(Number); return p[1] ? p[0] / p[1] : NaN; }
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : NaN;
  }
  const norm = s => String(s).toLowerCase().replace(/[−–]/g, "-").replace(/(^|[^a-z\d])(\d+)\.(?=\d)/g, "$1$2\u0001").replace(/[\s_·.]/g, "").replace(/\u0001/g, ".");
  function judge(d, raw) {
    if (d.text !== undefined) {
      const numLike = t => /^[-+−–\d.,eE×x*^() ]+$/.test(t) && /\d/.test(t);
      const normNum = t => String(t).trim().toLowerCase().replace(/[−–]/g, "-").replace(/[\s,]/g, "").replace(/[x×*]10\^?\(?(-?\d+)\)?/, "e$1").replace(/e\+/, "e").replace(/^\+/, "");
      const keys = d.text.split("|");
      const ok = keys.some(t => numLike(t) ? normNum(t) === normNum(raw) : norm(t) === norm(raw));
      const ELS = new Set("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U".split(" "));
      const isFormula = t => /^(\d*[A-Z][a-z]?\d*|[()\[\]·.^+\-−\s]|\d)+(\((aq|s|l|g)\))?$/.test(t) && /[A-Z]/.test(t) && !/^[A-Z][a-z]+$/.test(t)
        && !(/\s/.test(t) && !/[\d()]/.test(t)) && (t.match(/[A-Z][a-z]?/g) || []).every(e => ELS.has(e));  // letter codes like "E C HO" or "BD" are not formulas
      const strip = t => String(t).replace(/[−–]/g, "-").replace(/[\s_·.]/g, "");
      let caps = "";
      if (ok) { const hit = keys.filter(t => !numLike(t) && norm(t) === norm(raw)); if (hit.length && hit.every(isFormula) && !hit.some(t => strip(t) === strip(raw))) caps = hit[0]; }
      return { ok, caps, msg: ok ? "" : keys.every(numLike) ? "Not a match. Graded on the exact digits: check the value, the sig figs and the decimal point." : "Not a match. Check spelling, charges and subscripts." };
    }
    const ans = d.ans;
    if (/^[A-F]$/.test(ans)) return { ok: raw.trim().toUpperCase() === ans, msg: "Not that one. Which idea is each choice testing?" };
    const u = toNum(raw); if (isNaN(u)) return { ok: false, msg: "Enter a number, like 0.449 or 3.65×10^-19 or -6132.", bad: true };
    const tol = (parseFloat(d.tol) || 2) / 100, list = ans.split("|").map(Number);
    for (const v of list) if (v === 0 ? Math.abs(u) < 1e-9 : Math.abs(u - v) <= tol * Math.abs(v)) return { ok: true };
    const v = list[0], r = v ? u / v : 0, near = (x, y) => Math.abs(x - y) <= tol * 1.5 * Math.abs(y);
    if (v && near(-u, v)) return { ok: false, msg: "Right size, wrong sign. Is energy leaving or entering the thing the question asks about?" };
    if (v && (near(r, 1000) || near(r, 0.001))) return { ok: false, msg: "Off by exactly 1000. Check the unit asked for (J vs kJ, g vs kg, mL vs L)." };
    if (v && (near(u - 273.15, v) || near(u + 273.15, v) || near(u - 273, v) || near(u + 273, v))) return { ok: false, msg: "Off by 273: kelvin or degrees Celsius?" };
    if (v && Math.abs(u - v) <= 0.08 * Math.abs(v)) return { ok: false, msg: "Close, but outside rounding range. Carry extra digits and round only at the end." };
    return { ok: false, msg: "Not yet. Recheck the setup before the arithmetic." };
  }
  function status(s) { // 2 right first try, 1 right after a miss / partly, 0 missed or shown, undefined untouched
    if (!s || !(s.done || s.wrongs)) return undefined;
    if (!s.done) return 0;
    if (s.self !== undefined) return s.self;
    if (s.right) return s.wrongs ? 1 : 2;
    return 0;
  }
  const stores = {};
  const store = p => stores[p] || (stores[p] = LS.get("cf_" + p, {}));
  const peek = id => store(pgOf(id))[id];
  const deckProgress = name => { // problems done in a deck, counted from the shared per-lesson state
    const d = DECKS[name]; if (!d) return null;
    let done = 0, right = 0; (d.probs || []).forEach(id => { const s = peek(id); if (s && s.done) { done++; if (status(s) === 2) right++; } });
    const f = LS.get("cfd_" + name, {}).flash || {}; const fl = Object.keys(f).length;
    return { done: done + fl, total: (d.probs || []).length + (d.flash || 0), right };
  };

  /* ---------- offline copy ---------- */
  function offline(show) {
    if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) { show && show(null); return; }
    navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.type === "cache" && show) show(e.data); });
    const hadCtl = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadCtl && !reloaded && B.classList.contains("home")) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js").then(r => { try { r.update(); } catch (e) { } return navigator.serviceWorker.ready; }).then(reg => {
      if (!show) return; const ask = () => reg.active && reg.active.postMessage({ type: "status" }); ask(); let k = 0; const t = setInterval(() => { ask(); if (++k > 90) clearInterval(t); }, 2000);
    }).catch(() => { show && show(false); });
  }

  /* ================= HOME ================= */
  if (B.classList.contains("home")) {
    const st = $("#offl");
    offline(d => {
      if (!st) return;
      if (d === null) { st.textContent = "Opened from a file: works offline as is."; return; }
      if (d === false) { st.className = "offl warn"; st.textContent = "Offline saving is not available in this browser."; return; }
      const ok = d.n >= d.total; st.className = "offl " + (ok ? "ok" : "warn");
      st.textContent = (ok ? "Saved for offline: " + d.n + " of " + d.total + " files. Safe to fly." : "Saving for offline: " + d.n + " of " + d.total + " files. Keep this open.") + (d.v ? " Version " + d.v + "." : "");
    });
    const last = LS.get("cfd_last", null), box = $("#cont");
    const firstOpen = ORDER.find(n => { const p = deckProgress(n); return p && p.total && p.done < p.total; });
    const pick = (last && DECKS[last.deck] && ORDER.includes(last.deck)) ? last.deck : firstOpen;  // an older chapter deck is not where to continue: the packet is
    if (box && pick) {
      const p = deckProgress(pick), d = DECKS[pick];
      box.innerHTML = '<a class="cont" href="d-' + pick + '.html"><small>' + (last && last.deck === pick ? "Continue" : "Start here") + '</small><b>' + esc(d.title) + '</b><span>' + (last && last.deck === pick ? "card " + (last.pos + 1) + " of " + last.n + " · " : "") + p.done + " of " + p.total + ' problems done</span></a>';
    }
    const tracks = (tr, T) => { if (tr) T.forEach(g => {
      tr.appendChild(h("div", "grp", esc(g[0]) + (g[1] ? "<small>" + esc(g[1]) + "</small>" : "")));
      const rows = h("div", "rows");
      g[2].forEach(n => {
        const d = DECKS[n];
        if (d) {
          const p = deckProgress(n), pct = p.total ? Math.round(100 * p.done / p.total) : 0, fin = p.total && p.done >= p.total;
          const a = h("a", "rowi" + (fin ? " done" : ""), "<b>" + esc(d.title) + "</b><span>" + (d.kind === "sprint" || d.kind === "packet" ? "about " + d.min + " min · " : "") + (p.total ? p.total + (d.flash && !(d.probs || []).length ? " cards" : " problems") : "one page") + "</span><em>" + (fin ? "done ✓" : p.done ? p.done + " / " + p.total : "") + "</em>" + (p.total ? '<div class="pb"><i style="width:' + pct + '%"></i></div>' : ""));
          a.href = "d-" + n + ".html"; rows.appendChild(a);
        } else if (PAGES.some(x => x[0] === n + ".html")) {
          const a = h("a", "rowi", "<b>" + esc(pageTitle(n)) + "</b><span>long form only for now</span><em></em>"); a.href = n + ".html"; rows.appendChild(a);
        }
      });
      tr.appendChild(rows);
    }); };
    tracks($("#track"), TRACK); tracks($("#more"), MORE);
    return;
  }

  /* ================= DECK ================= */
  const NAME = B.dataset.deck, PAGE = B.dataset.page, AUTO = !!B.dataset.auto, TITLE = B.dataset.title || NAME, PACKETDECK = B.dataset.kind === "packet";
  const main = $("main.deck"), secs = $$("section.sec", main), cards = [];
  secs.forEach((s, si) => $$(".card", s).forEach(c => { if (c.parentNode === s) { c._s = si; cards.push(c); } }));
  const isQ = c => c.dataset.k === "q" || c.dataset.k === "gate";
  const probs = cards.filter(isQ), flashes = cards.filter(c => c.dataset.k === "flash");
  const LABEL = { idea: "Idea", steps: "Method", ex: "Worked example", trap: "Trap", recap: "Recap", gate: "Try it cold", q: "Practice", flash: "From memory", info: "Exam data" };

  if (/[?&]print=1/.test(location.search)) { // short PDF: everything stacked, solutions open
    B.classList.add("printing");
    secs.forEach(s => { const f = $(".card", s); if (f) s.insertBefore(h("div", "sechead", esc(s.dataset.title)), f); });
    cards.forEach((c, i) => { const k = c.dataset.k; c.insertBefore(h("span", "kind " + k, (LABEL[k] || k) + (isQ(c) ? " " + (probs.indexOf(c) + 1) : "")), c.firstChild); });
    main.insertBefore(h("h1", "", esc(TITLE)), main.firstChild);
    return;
  }

  const S = id => { const st = store(pgOf(id)); return st[id] || (st[id] = {}); };
  const saveS = id => LS.set("cf_" + pgOf(id), store(pgOf(id)));
  let D = LS.get("cfd_" + NAME, {}); D.flash = D.flash || {};
  const saveD = () => { LS.set("cfd_" + NAME, D); LS.set("cfd_last", { deck: NAME, pos: cur, n: cards.length }); };

  /* done card */
  const doneCard = h("div", "card"); doneCard.dataset.k = "done"; doneCard._s = secs.length - 1; (secs[secs.length - 1] || main).appendChild(doneCard); cards.push(doneCard);

  /* prepare cards */
  cards.forEach(c => {
    const k = c.dataset.k; if (k === "done") return;
    const lab = h("span", "kind " + k, LABEL[k] || k);
    if (isQ(c)) {
      const src = c.dataset.src, pk = c.dataset.pk;
      lab.textContent = (src === "packet" ? "Her packet" + (pk ? " · " + pk : "") : src === "twin" && PACKETDECK ? (pk === "On her list" ? "On her list" : "Twin · new numbers") : src === "mock" ? "Rehearsal" : k === "gate" ? "Try it cold" : "Practice") + " · " + (probs.indexOf(c) + 1) + " of " + probs.length;
      if (src === "packet") lab.classList.add("pk");
      const sol = $(".sol", c), v = h("div", "verdict"), tp = h("div", "topic");
      if (sol) { c.insertBefore(v, sol); c.insertBefore(tp, sol); const more = h("button", "more", "See the full working"); more.type = "button"; more.onclick = () => { sol.classList.remove("fold"); }; sol.appendChild(more); } else { c.appendChild(v); c.appendChild(tp); }
      $$("ol.choices li", c).forEach((li, i) => li.onclick = () => { if (S(c.dataset.id).done) return; $$("ol.choices li", c).forEach(x => x.classList.remove("sel")); li.classList.add("sel"); c._pick = "ABCDEF"[i]; paint(); });
    }
    if (k === "flash") lab.textContent = "From memory · " + (flashes.indexOf(c) + 1) + " of " + flashes.length;
    const h3 = $(":scope > h3", c); if (h3 && /^(method|trap|traps|idea|recap|worked example)$/i.test(h3.textContent.trim())) h3.remove(); // the chip already says it
    c.insertBefore(lab, c.firstChild);
  });

  /* chrome */
  const head = h("header", "dh", '<div class="row"><a class="ib" href="index.html" aria-label="Home">✕</a><div class="mid"><div class="bar"><i></i></div><div class="where"></div></div><button class="tb" type="button" data-calc>Calc</button><button class="ib" type="button" data-menu aria-label="Menu">⋯</button></div>');
  const foot = h("footer", "df", '<div class="in"></div>'), fin = $(".in", foot);
  B.insertBefore(head, main); B.appendChild(foot);
  const shade = h("div", "shade"); B.appendChild(shade);
  let cur = -1, hist = [], kpOpen = false, msg = "";
  const kindOf = c => { if (!isQ(c)) return c.dataset.k; const d = c.dataset; if (d.text !== undefined) return /^[-+−–\d.,eE×x*^() |]+$/.test(d.text) ? "num" : "text"; if (d.ans !== undefined) return /^[A-F]$/.test(d.ans) ? "mc" : "num"; return "self"; };

  function show(i, back) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    if (!back && cur >= 0 && cur !== i) hist.push(cur);
    cards.forEach((c, k) => c.classList.toggle("on", k === i));
    cur = i; D.pos = i; saveD(); kpOpen = false; msg = ""; main.scrollTop = 0; paint();
  }
  const next = () => show(cur + 1), prev = () => { if (hist.length) show(hist.pop(), true); else if (cur > 0) show(cur - 1, true); };
  const skipTo = c => { let j = cur + 1; while (j < cards.length && cards[j]._s === c._s && !isQ(cards[j])) j++; show(j); };

  function paintHead() {
    const c = cards[cur]; $(".bar i", head).style.width = Math.round(100 * cur / (cards.length - 1)) + "%";
    const st = c.dataset.k === "done" ? "Finished" : (secs[c._s] ? secs[c._s].dataset.title : "");
    $(".where", head).innerHTML = '<span class="wt"><b>' + esc(TITLE.split(" · ")[0]) + "</b> · " + esc(st) + '</span><span class="wn">' + (cur + 1) + "/" + cards.length + "</span>";
  }

  function paintQ(c) {
    const id = c.dataset.id, s = S(id), kd = kindOf(c), done = !!s.done, v = $(".verdict", c), sol = $(".sol", c), first = done && s.right && !s.wrongs && !s.shown;
    c.classList.toggle("rev", done);
    $(".topic", c).textContent = done && c.dataset.topic ? c.dataset.topic : "";
    if (sol) sol.classList.toggle("fold", first && !!$(":scope > .ans", sol) && !c._unfold);
    if (kd === "mc") $$("ol.choices li", c).forEach((li, i) => { li.classList.toggle("is", done && "ABCDEF"[i] === c.dataset.ans); if (done) li.classList.toggle("sel", "ABCDEF"[i] === s.raw && s.raw !== c.dataset.ans); });
    v.className = "verdict" + (done ? " on " + (kd === "self" ? "shown" : s.right ? "right" : "wrong") : "");
    if (done) v.innerHTML = kd === "self" ? (s.self === undefined ? "Compare with your paper, line by line." : ["Marked missed", "Marked partly", "Marked got it"][s.self]) :
      s.right ? "Correct" + (s.wrongs ? " after " + s.wrongs + (s.wrongs === 1 ? " miss" : " misses") : c.dataset.k === "gate" ? " on a cold try" : ", first try") + (s.caps ? "<small>Capitals matter on paper: write " + esc(s.caps) + " exactly. Each capital starts a new element.</small>" : "") + (first && c.dataset.k === "gate" ? "<small>You already have this section. Skip its lesson cards, or read them anyway.</small>" : "") :
        "Solution shown. This one goes on your redo list.";
    // footer
    const backB = '<button class="btn sm ghost" type="button" data-a="back" aria-label="Back">‹</button>';
    if (done) {
      if (kd === "self" && s.self === undefined) fin.innerHTML = '<div class="arow"><button class="btn r0" type="button" data-a="self0">Missed</button><button class="btn r1" type="button" data-a="self1">Partly</button><button class="btn r2" type="button" data-a="self2">Got it</button></div>';
      else if (first && c.dataset.k === "gate" && cards[cur + 1] && cards[cur + 1]._s === c._s && !isQ(cards[cur + 1])) fin.innerHTML = '<div class="arow">' + backB + '<button class="btn ghost" type="button" data-a="next">Lesson cards</button><button class="btn go" type="button" data-a="skip">Skip lesson ›</button></div>';
      else fin.innerHTML = '<div class="arow">' + backB + '<button class="btn ghost" type="button" data-a="redo" style="flex:none;padding:0 16px">Redo</button><button class="btn go" type="button" data-a="next">Continue ›</button></div>';
      return;
    }
    const m = msg ? '<div class="msg">' + esc(msg) + "</div>" : "";
    if (kd === "self") { fin.innerHTML = '<div class="arow">' + backB + '<button class="btn" type="button" data-a="show">I worked it on paper: show solution</button></div>'; return; }
    if (kd === "mc") { fin.innerHTML = m + '<div class="arow">' + backB + '<button class="btn ghost" type="button" data-a="show" style="flex:none;padding:0 16px">Solution</button><button class="btn" type="button" data-a="check"' + (c._pick ? "" : " disabled") + ">Check</button></div>"; return; }
    const val = c._val !== undefined ? c._val : (s.raw || ""), unit = c.dataset.unit ? '<span class="unit">' + esc(c.dataset.unit) + "</span>" : "";
    const numeric = kd === "num";
    fin.innerHTML = m + '<div class="arow"><label class="field' + (kpOpen ? " act" : "") + '"><input type="text" ' + (numeric ? 'inputmode="none"' + (COARSE ? " readonly" : "") : "") + ' autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + (numeric ? "tap to enter your answer" : "type your answer") + '">' + unit + "</label></div>" +
      (numeric ? '<div class="kp' + (kpOpen ? " on" : "") + '">' + ["7", "8", "9", "⌫", "4", "5", "6", "−", "1", "2", "3", "×10ⁿ", "0", ".", "Check"].map(k => '<button type="button" data-k="' + k + '" class="' + (k === "Check" ? "chk" : /[⌫−×]/.test(k) ? "op" : "") + '">' + k + "</button>").join("") + "</div>" : "") +
      (kpOpen ? '<div class="links"><button type="button" data-a="back">‹ Back</button><button type="button" data-a="kpoff">Hide keypad</button><button type="button" data-a="show">Show solution</button></div>' :
        '<div class="arow">' + backB + '<button class="btn ghost" type="button" data-a="show" style="flex:none;padding:0 16px">Solution</button><button class="btn" type="button" data-a="check">Check</button></div>');
    const inp = $("input", fin); inp.value = val; inp.oninput = () => { c._val = inp.value; };
    inp.onkeydown = e => { if (e.key === "Enter") act("check"); };
    if (numeric) $(".field", fin).onclick = () => { if (COARSE && !kpOpen) { kpOpen = true; paint(); } };
    else { inp.onfocus = () => fitKeyboard(true); inp.onblur = () => fitKeyboard(false); }
  }

  function paintDone() {
    let r2 = 0, r1 = 0, r0 = 0, un = 0; const redo = [];
    probs.forEach((c, i) => { const s = peek(c.dataset.id), v = s && s.done ? status(s) : undefined; if (v === 2) r2++; else if (v === 1) { r1++; redo.push([c, i, "partly"]); } else if (v === 0) { r0++; redo.push([c, i, "missed"]); } else { un++; redo.push([c, i, "not done"]); } });
    let fg = 0, fm = 0; flashes.forEach((c, i) => { const v = D.flash[cards.indexOf(c)]; if (v === 1) fg++; else { fm++; if (v === 0) redo.push([c, i, "missed", true]); } });
    const ni = ORDER.indexOf(NAME), nx = ORDER.slice(ni + 1).find(n => DECKS[n]);
    doneCard.innerHTML = '<div class="donebox"><span class="kind recap">Deck finished</span><h3>' + esc(TITLE) + "</h3>" +
      (probs.length ? '<div class="stat"><span class="g">' + r2 + " first try</span><span>" + r1 + ' partly</span><span class="r">' + r0 + " missed</span>" + (un ? "<span>" + un + " not done</span>" : "") + "</div>" : "") +
      (flashes.length ? '<div class="stat"><span class="g">' + fg + " from memory</span><span>" + fm + " to redo</span></div>" : "") +
      (redo.length ? "<p>Redo these before you move on. Tap one to go back to it.</p>" : (probs.length ? "<p>Clean sweep. Move on.</p>" : "")) + '<ul class="misslist"></ul>' +
      (PACKETDECK && PAGES.some(x => x[0] === PAGE + ".html") ? '<p class="note">Her problems, the twins and the rehearsal set with full answers on one scrolling page: <a href="' + PAGE + '.html">answer key</a>.</p>' : "") +
      (DECKS[PAGE + "-more"] && !AUTO ? '<p class="note">Want more of this lesson? <a href="d-' + PAGE + '-more.html">All ' + DECKS[PAGE + "-more"].probs.length + ' practice problems</a> or the <a href="' + PAGE + '.html">full long-form lesson</a>.</p>' : "") + "</div>";
    const ul = $(".misslist", doneCard);
    redo.slice(0, 40).forEach(([c, i, why, fl]) => { const b = h("button", "", (fl ? "Card " : "Problem ") + (i + 1) + " · " + why + (c.dataset.topic ? " · " + esc(c.dataset.topic) : "")); b.type = "button"; b.onclick = () => { if (!fl) { const s = S(c.dataset.id); if (s.done) { const star = s.star; Object.keys(s).forEach(k => delete s[k]); if (star) s.star = star; saveS(c.dataset.id); } c._val = undefined; c._pick = undefined; } else delete D.flash[cards.indexOf(c)]; show(cards.indexOf(c)); }; ul.appendChild(h("li")).appendChild(b); });
    fin.innerHTML = '<div class="arow"><button class="btn sm ghost" type="button" data-a="back" aria-label="Back">‹</button><a class="btn ghost" href="index.html" style="display:grid;place-items:center;text-decoration:none">Home</a>' + (nx ? '<a class="btn go" href="d-' + nx + '.html" style="display:grid;place-items:center;text-decoration:none;flex:2">Next: ' + esc(DECKS[nx].title.split(" · ")[0]) + " ›</a>" : "") + "</div>";
  }

  function paint() {
    const c = cards[cur]; paintHead();
    const k = c.dataset.k, backB = '<button class="btn sm ghost" type="button" data-a="back" aria-label="Back"' + (cur === 0 && !hist.length ? " disabled" : "") + ">‹</button>";
    if (isQ(c)) return paintQ(c);
    if (k === "done") return paintDone();
    if (k === "flash") {
      const v = D.flash[cur]; c.classList.toggle("rev", v !== undefined || !!c._open);
      fin.innerHTML = (v === undefined && !c._open) ? '<div class="arow">' + backB + '<button class="btn" type="button" data-a="flip">Say it, then show the answer</button></div>' :
        '<div class="arow">' + backB + '<button class="btn r0" type="button" data-a="f0">Missed</button><button class="btn r2" type="button" data-a="f1">Got it</button></div>';
      return;
    }
    fin.innerHTML = '<div class="arow">' + backB + '<button class="btn go" type="button" data-a="next">Continue ›</button></div>';
  }

  function act(a) {
    const c = cards[cur], id = c.dataset.id;
    if (a === "back") return prev();
    if (a === "next") return next();
    if (a === "skip") return skipTo(c);
    if (a === "kpoff") { kpOpen = false; return paint(); }
    if (a === "flip") { c._open = true; return paint(); }
    if (a === "f0" || a === "f1") { D.flash[cur] = a === "f1" ? 1 : 0; c._open = false; saveD(); return next(); }
    if (!id) return;
    const s = S(id), tag = () => { if (!s.pg) { s.pg = pgOf(id) + ".html"; s.n = parseInt(id.split("-").pop(), 10) || 0; s.pt = pageTitle(pgOf(id)); s.topic = c.dataset.topic || ""; } };
    if (a === "show") { tag(); const raw = c._val !== undefined ? c._val : (c._pick || s.raw || ""); Object.assign(s, { raw, done: true, right: false, shown: true }); saveS(id); kpOpen = false; msg = ""; main.scrollTop = Math.max(0, $(".verdict", c).offsetTop - 12); return paint(); }
    if (a === "redo") { const star = s.star; Object.keys(s).forEach(k => delete s[k]); if (star) s.star = star; saveS(id); c._val = undefined; c._pick = undefined; c._unfold = false; $$("ol.choices li", c).forEach(x => x.classList.remove("sel", "is")); msg = ""; main.scrollTop = 0; return paint(); }
    if (/^self[012]$/.test(a)) { s.self = +a.slice(4); saveS(id); return next(); }
    if (a === "check") {
      const raw = kindOf(c) === "mc" ? (c._pick || "") : ($("input", fin) ? $("input", fin).value : ""); if (!raw.trim()) return;
      const r = judge(c.dataset, raw); tag();
      if (r.ok) { Object.assign(s, { raw, done: true, right: true, caps: r.caps || "" }); saveS(id); kpOpen = false; msg = ""; fitKeyboard(false); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); paint(); main.scrollTop = Math.max(0, $(".verdict", c).offsetTop - 12); }
      else if (r.bad) { msg = r.msg; paint(); }
      else { s.wrongs = (s.lastWrong === raw ? s.wrongs || 1 : (s.wrongs || 0) + 1); s.lastWrong = raw; s.raw = raw; saveS(id); msg = r.msg + (s.wrongs >= 2 ? " Open a hint or the solution if you are stuck." : ""); c._val = raw; paint(); }
    }
  }
  foot.addEventListener("click", e => {
    const kb = e.target.closest(".kp button");
    if (kb) {
      const k = kb.dataset.k, c = cards[cur], inp = $("input", fin); if (!inp) return;
      if (k === "Check") return act("check");
      let v = inp.value;
      if (k === "⌫") v = /×10\^-?$/.test(v) ? v.replace(/×10\^-?$/, "") : v.slice(0, -1);
      else if (k === "−") v = (v === "" || /\^$/.test(v)) ? v + "-" : /\^-$/.test(v) ? v.slice(0, -1) : v[0] === "-" ? v.slice(1) : "-" + v;
      else if (k === "×10ⁿ") { if (v && !/×10\^/.test(v)) v += "×10^"; }
      else v += k;
      inp.value = v; c._val = v; return;
    }
    const b = e.target.closest("[data-a]"); if (b && !b.disabled) act(b.dataset.a);
  });
  // iOS: keep the answer row above the on-screen keyboard for typed (text) answers
  function fitKeyboard(on) { if (!window.visualViewport) return; if (!on) { B.style.height = ""; return; } const f = () => { if (document.activeElement && document.activeElement.tagName === "INPUT" && !document.activeElement.readOnly) { B.style.height = visualViewport.height + "px"; window.scrollTo(0, 0); } }; setTimeout(f, 60); setTimeout(f, 350); }
  if (window.visualViewport) visualViewport.addEventListener("resize", () => { const a = document.activeElement; if (a && a.tagName === "INPUT" && !a.readOnly && a.closest(".df")) { B.style.height = visualViewport.height + "px"; window.scrollTo(0, 0); } else B.style.height = ""; });
  document.addEventListener("keydown", e => { if (e.target.tagName === "INPUT") return; if (e.key === "ArrowRight" || e.key === "Enter") { const b = $('.df [data-a="next"], .df [data-a="skip"]'); if (b) b.click(); } else if (e.key === "ArrowLeft") prev(); });

  /* ---------- menu sheet ---------- */
  let menu;
  function openMenu() {
    if (menu) menu.remove();
    menu = h("div", "sheet on"); const inn = h("div", "in"); menu.appendChild(inn);
    inn.appendChild(h("h4", "", "Tools"));
    const tool = (t, f, em) => { const b = h("button", "li", esc(t) + (em ? "<em>" + em + "</em>" : "")); b.type = "button"; b.onclick = () => { closeSheets(); f(); }; inn.appendChild(b); };
    tool("Calculator", openCalc); tool("Periodic table", openPT, "masses, electronegativity"); tool("Data sheet", openData, "constants, ions, solubility, ΔH°f");
    inn.appendChild(h("h4", "", "Sections"));
    secs.forEach((s, si) => { const first = cards.findIndex(c => c._s === si), qs = probs.filter(c => c._s === si), dn = qs.filter(c => { const x = peek(c.dataset.id); return x && x.done; }).length;
      const b = h("button", "li" + (cards[cur]._s === si ? " cur" : ""), esc(s.dataset.title) + "<em>" + (qs.length ? dn + " / " + qs.length : "") + "</em>"); b.type = "button"; b.onclick = () => { closeSheets(); show(first); }; inn.appendChild(b); });
    inn.appendChild(h("h4", "", "Go to"));
    if (!AUTO && PAGES.some(x => x[0] === PAGE + ".html")) { const a = h("a", "li", PACKETDECK ? "Answer key on one page<em>her problems, twins, rehearsal</em>" : "Full lesson (long form)<em>all the detail</em>"); a.href = PAGE + ".html"; inn.appendChild(a); }
    if (AUTO && PAGES.some(x => x[0] === PAGE + ".html")) { const a = h("a", "li", "Same set as one long page"); a.href = PAGE + ".html"; inn.appendChild(a); }
    const hm = h("a", "li", "Home"); hm.href = "index.html"; inn.appendChild(hm);
    B.appendChild(menu); shade.classList.add("on");
  }
  function closeSheets() { if (menu) { menu.remove(); menu = null; } if (calc) calc.classList.remove("on"); shade.classList.remove("on"); }
  shade.onclick = closeSheets;
  head.addEventListener("click", e => { if (e.target.closest("[data-menu]")) openMenu(); else if (e.target.closest("[data-calc]")) openCalc(); });

  /* ---------- periodic table and data sheet (full-screen) ---------- */
  const EL = "H,Hydrogen,1.008,2.1;He,Helium,4.003,;Li,Lithium,6.941,1.0;Be,Beryllium,9.012,1.5;B,Boron,10.81,2.0;C,Carbon,12.01,2.5;N,Nitrogen,14.01,3.0;O,Oxygen,16.00,3.5;F,Fluorine,19.00,4.0;Ne,Neon,20.18,;Na,Sodium,22.99,0.9;Mg,Magnesium,24.31,1.2;Al,Aluminum,26.98,1.5;Si,Silicon,28.09,1.8;P,Phosphorus,30.97,2.1;S,Sulfur,32.07,2.5;Cl,Chlorine,35.45,3.0;Ar,Argon,39.95,;K,Potassium,39.10,0.8;Ca,Calcium,40.08,1.0;Sc,Scandium,44.96,1.3;Ti,Titanium,47.87,1.5;V,Vanadium,50.94,1.6;Cr,Chromium,52.00,1.6;Mn,Manganese,54.94,1.5;Fe,Iron,55.85,1.8;Co,Cobalt,58.93,1.8;Ni,Nickel,58.69,1.8;Cu,Copper,63.55,1.9;Zn,Zinc,65.38,1.6;Ga,Gallium,69.72,1.6;Ge,Germanium,72.63,1.8;As,Arsenic,74.92,2.0;Se,Selenium,78.97,2.4;Br,Bromine,79.90,2.8;Kr,Krypton,83.80,3.0;Rb,Rubidium,85.47,0.8;Sr,Strontium,87.62,1.0;Y,Yttrium,88.91,1.2;Zr,Zirconium,91.22,1.4;Nb,Niobium,92.91,1.6;Mo,Molybdenum,95.95,1.8;Tc,Technetium,(98),1.9;Ru,Ruthenium,101.1,2.2;Rh,Rhodium,102.9,2.2;Pd,Palladium,106.4,2.2;Ag,Silver,107.9,1.9;Cd,Cadmium,112.4,1.7;In,Indium,114.8,1.7;Sn,Tin,118.7,1.8;Sb,Antimony,121.8,1.9;Te,Tellurium,127.6,2.1;I,Iodine,126.9,2.5;Xe,Xenon,131.3,2.6;Cs,Cesium,132.9,0.7;Ba,Barium,137.3,0.9;La,Lanthanum,138.9,1.1;Ce,Cerium,140.1,;Pr,Praseodymium,140.9,;Nd,Neodymium,144.2,;Pm,Promethium,(145),;Sm,Samarium,150.4,;Eu,Europium,152.0,;Gd,Gadolinium,157.3,;Tb,Terbium,158.9,;Dy,Dysprosium,162.5,;Ho,Holmium,164.9,;Er,Erbium,167.3,;Tm,Thulium,168.9,;Yb,Ytterbium,173.0,;Lu,Lutetium,175.0,;Hf,Hafnium,178.5,1.3;Ta,Tantalum,180.9,1.5;W,Tungsten,183.8,1.7;Re,Rhenium,186.2,1.9;Os,Osmium,190.2,2.2;Ir,Iridium,192.2,2.2;Pt,Platinum,195.1,2.2;Au,Gold,197.0,2.4;Hg,Mercury,200.6,1.9;Tl,Thallium,204.4,1.8;Pb,Lead,207.2,1.8;Bi,Bismuth,209.0,1.9;Po,Polonium,(209),2.0;At,Astatine,(210),2.2;Rn,Radon,(222),;Fr,Francium,(223),0.7;Ra,Radium,(226),0.9;Ac,Actinium,(227),1.1;Th,Thorium,232.0,;Pa,Protactinium,231.0,;U,Uranium,238.0,;Np,Neptunium,(237),;Pu,Plutonium,(244),;Am,Americium,(243),;Cm,Curium,(247),;Bk,Berkelium,(247),;Cf,Californium,(251),;Es,Einsteinium,(252),;Fm,Fermium,(257),;Md,Mendelevium,(258),;No,Nobelium,(259),;Lr,Lawrencium,(262),;Rf,Rutherfordium,(267),;Db,Dubnium,(270),;Sg,Seaborgium,(271),;Bh,Bohrium,(270),;Hs,Hassium,(277),;Mt,Meitnerium,(276),;Ds,Darmstadtium,(281),;Rg,Roentgenium,(280),;Cn,Copernicium,(285),;Nh,Nihonium,(284),;Fl,Flerovium,(289),;Mc,Moscovium,(288),;Lv,Livermorium,(293),;Ts,Tennessine,(294),;Og,Oganesson,(294),"
    .split(";").map((r, i) => { const p = r.split(","); return { z: i + 1, s: p[0], name: p[1], m: p[2], en: p[3] }; });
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
  const cfg = z => {
    const ex = { 24: "[Ar] 4s1 3d5", 29: "[Ar] 4s1 3d10", 42: "[Kr] 5s1 4d5", 47: "[Kr] 5s1 4d10", 79: "[Xe] 6s1 4f14 5d10" }; if (ex[z]) return ex[z];
    const order = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"], cap = { s: 2, p: 6, d: 10, f: 14 };
    const cores = [[86, "Rn"], [54, "Xe"], [36, "Kr"], [18, "Ar"], [10, "Ne"], [2, "He"]]; let left = z, out = [], n = 0;
    const core = cores.find(c => c[0] < z); const skip = core ? core[0] : 0;
    for (const o of order) { const c = cap[o[1]], take = Math.min(c, left); if (take <= 0) break; left -= take; n += take; if (n > skip) out.push(o + take); }
    return (core ? "[" + core[1] + "] " : "") + out.join(" ");
  };
  let ptov, dataov;
  function openPT() {
    if (!ptov) {
      ptov = h("div", "full", '<div class="oh"><span>Periodic table</span><button type="button" data-x>Close</button></div><div class="ob"><div class="ptinfo">Tap an element for its molar mass, electronegativity and configuration. Scroll sideways.</div><div class="tw"><div class="ptgrid"></div></div><p class="note" style="margin-top:10px">Teal = nonmetal, amber = metalloid, blue = noble gas, plain = metal. Electronegativities are the rounded values from your Chapter 4 slide.</p></div>');
      const g = $(".ptgrid", ptov);
      EL.forEach(e => { const p = pos(e.z), d = h("div", "el" + (NM.includes(e.s) ? " nm" : ML.includes(e.s) ? " ml" : NG.includes(e.s) ? " ng" : ""), "<i>" + e.z + "</i><b>" + e.s + "</b><u>" + e.m + "</u>"); d.style.gridRow = p[0]; d.style.gridColumn = p[1]; d.onclick = () => { $(".ptinfo", ptov).innerHTML = "<b>" + e.z + " · " + e.name + " (" + e.s + ")</b> · " + e.m + " g/mol" + (e.en ? " · EN " + e.en : "") + (e.z <= 86 ? "<br>" + cfg(e.z) : ""); }; g.appendChild(d); });
      const gap = h("div"); gap.style.gridRow = 8; gap.style.height = "8px"; g.appendChild(gap);
      $("[data-x]", ptov).onclick = () => ptov.classList.remove("on"); B.appendChild(ptov);
    }
    ptov.classList.add("on");
  }
  function openData() {
    if (!dataov) { dataov = h("div", "full", '<div class="oh"><span>Data sheet</span><button type="button" data-x>Close</button></div><iframe src="data.html?embed=1" title="Data sheet"></iframe>'); $("[data-x]", dataov).onclick = () => dataov.classList.remove("on"); B.appendChild(dataov); }
    dataov.classList.add("on");
  }

  /* ---------- calculator (bottom sheet) ---------- */
  function molarMass(f) {
    f = f.replace(/\s+/g, "").replace(/[·•*.](?=\d*[A-Z(])/g, "+"); let total = 0;
    for (const part of f.split("+")) {
      const m = part.match(/^(\d+)?(.*)$/), mult = m[1] ? +m[1] : 1; let i = 0; const s = m[2];
      const grp = () => { let sum = 0; while (i < s.length && s[i] !== ")") { let v; if (s[i] === "(") { i++; v = grp(); if (s[i] !== ")") throw 0; i++; } else { const mm = s.slice(i).match(/^[A-Z][a-z]?/); if (!mm || !(mm[0] in MASS)) throw 0; v = MASS[mm[0]]; i += mm[0].length; } const n = s.slice(i).match(/^\d+/); if (n) { v *= +n[0]; i += n[0].length; } sum += v; } return sum; };
      const v = grp(); if (i !== s.length) throw 0; total += mult * v;
    }
    return total;
  }
  function calcEval(expr, ans) {
    let e = expr.replace(/[×x]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/\^/g, "**").replace(/√/g, "sqrt").replace(/π/g, "pi").replace(/,/g, "");
    e = e.replace(/(\d|\.)E([-+]?\d)/g, "$1e$2");
    const ids = e.match(/[A-Za-z_]+/g) || [];
    for (const w of ids) if (!["sqrt", "ln", "log", "exp", "abs", "pi", "ans", "e"].includes(w)) throw new Error("unknown: " + w);
    if (!/^[-+*/().\d\sA-Za-z]*$/.test(e)) throw new Error("bad character");
    e = e.replace(/\be\b(?![-+]?\d)/g, "Math.E");
    return Function("sqrt", "ln", "log", "exp", "abs", "pi", "ans", '"use strict";return (' + e + ")")(Math.sqrt, Math.log, Math.log10, Math.exp, Math.abs, Math.PI, ans);
  }
  const sfStr = (x, n) => { if (!isFinite(x)) return String(x); if (x === 0) return "0"; const a = Math.abs(x); const t = (a >= 1e6 || a < 1e-3) ? x.toExponential(n - 1) : x.toPrecision(n); return t.replace(/e\+?(-?\d+)/, "×10^$1"); };
  let calc, last = 0;
  function openCalc() {
    if (!calc) {
      calc = h("div", "sheet calc");
      const keys = ["7", "8", "9", "÷", "(", ")", "4", "5", "6", "×", "^", "√", "1", "2", "3", "−", "EE", "ln", "0", ".", "ans", "+", "log", "⌫"];
      calc.innerHTML = '<div class="in"><input class="expr" type="text" inputmode="none"' + (COARSE ? " readonly" : "") + ' autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="(26.70×4.184×5.00)÷(19.6×31.67)"><div class="res"></div><div class="sfs"></div><div class="keys">' +
        keys.map(k => '<button type="button" class="' + (/[÷×−+^√()]|EE|ln|log|ans|⌫/.test(k) ? "op" : "") + '" data-k="' + k + '">' + k + "</button>").join("") +
        '<button type="button" data-k="C">C</button><button type="button" data-k="hide" style="grid-column:span 2">Close</button><button type="button" class="eqk" data-k="=">=</button></div>' +
        '<div class="mm">Molar mass <input type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Ca3(PO4)2"><b></b></div></div>';
      B.appendChild(calc);
      const inp = $(".expr", calc), res = $(".res", calc), sfs = $(".sfs", calc);
      const run = () => {
        if (!inp.value.trim()) return;
        try {
          const v = calcEval(inp.value, last); if (typeof v !== "number" || isNaN(v)) throw 0; last = v;
          res.textContent = "= " + ((Math.abs(v) >= 1e9 || (v !== 0 && Math.abs(v) < 1e-4)) ? Number(v.toPrecision(9)).toExponential().replace(/e\+?(-?\d+)/, " × 10^$1") : String(Number(v.toPrecision(9))));
          const c = cards[cur], can = isQ(c) && kindOf(c) === "num" && !S(c.dataset.id).done;
          sfs.innerHTML = [2, 3, 4, 5].map(n => '<button type="button" data-v="' + sfStr(v, n) + '">' + n + " sf  " + sfStr(v, n) + "</button>").join("") ;
          sfs.dataset.can = can ? "1" : "";
        } catch (e) { res.textContent = "check the expression"; sfs.innerHTML = ""; }
      };
      $(".keys", calc).addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return; const k = b.dataset.k;
        if (k === "=") run(); else if (k === "C") { inp.value = ""; res.textContent = ""; sfs.innerHTML = ""; } else if (k === "⌫") inp.value = inp.value.replace(/(sqrt\(|ln\(|log\(|ans|.)$/, "");
        else if (k === "hide") closeSheets();
        else inp.value += k === "√" ? "sqrt(" : (k === "ln" || k === "log") ? k + "(" : k === "EE" ? "E" : k;
      });
      sfs.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const c = cards[cur]; if (isQ(c) && kindOf(c) === "num" && !S(c.dataset.id).done) { c._val = b.dataset.v; closeSheets(); paint(); } });
      inp.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
      const mi = $(".mm input", calc), mo = $(".mm b", calc);
      mi.addEventListener("input", () => { try { const v = molarMass(mi.value); mo.textContent = mi.value ? v.toFixed(2) + " g/mol" : ""; } catch (e) { mo.textContent = mi.value ? "…" : ""; } });
    }
    calc.classList.add("on"); shade.classList.add("on");
  }

  /* image zoom */
  main.addEventListener("click", e => { const im = e.target.closest(".card img"); if (!im) return; const z = h("div", "zoom"); z.appendChild(Object.assign(document.createElement("img"), { src: im.src })); z.onclick = () => z.remove(); B.appendChild(z); });

  offline(null);
  // open where he left off; a finished deck opens on its summary
  let start = typeof D.pos === "number" ? D.pos : 0;
  const qc = location.search.match(/[?&]c=(\d+)/); if (qc) start = +qc[1];
  const m = location.hash.match(/^#(.+)$/); if (m) { const k = cards.findIndex(c => c.dataset.id === m[1]); if (k >= 0) start = k; }
  show(Math.min(start, cards.length - 1), true);
  if (/[?&]kp=1/.test(location.search)) { kpOpen = true; paint(); }
  window.__deck = { cards, show, act, judge, kindOf };
})();
