/* Desk pages: sidebar progress and current section, j/k section keys, tool keys. Runs after app.js. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const home = $('.topbar a[href="index.html"]'); if (home) { home.href = "desk.html"; home.textContent = "Home"; }
  // narrow screens: the sidebar opens as a drawer from a ☰ button in the top bar
  const side = $(".dside");
  if (side) {
    const mb = document.createElement("button"); mb.type = "button"; mb.className = "dmenu"; mb.textContent = "☰"; mb.title = "Sections"; mb.setAttribute("aria-label", "Sections");
    const back = $(".topbar [data-back]"); (back ? back.after(mb) : $(".topbar").prepend(mb));
    const scrim = document.createElement("div"); scrim.className = "dscrim"; document.body.appendChild(scrim);
    const cb = document.createElement("button"); cb.type = "button"; cb.className = "dclose"; cb.textContent = "Close"; side.prepend(cb);
    const shut = () => document.body.classList.remove("sideon");
    mb.onclick = () => { document.body.classList.add("sideon"); const on = $("nav.secs a.on", side) || $("a.u.here", side); if (on) on.scrollIntoView({ block: "center" }); };
    scrim.onclick = shut; cb.onclick = shut;
    side.addEventListener("click", e => { if (e.target.closest("a")) shut(); });
  }
  $$(".topbar a").forEach(a => { if (a.textContent === "◀" || a.textContent === "▶") a.remove(); });
  $$(".pager:not(.dpager)").forEach(p => p.remove());
  const ttl = $(".topbar .ttl"), h1 = $("main h1"); if (ttl && h1 && document.body.dataset.desk) ttl.textContent = h1.textContent;
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const PAGE = document.body.dataset.page;
  const secs = $$(".dsec");
  function prog() {
    const st = get("cf_" + PAGE);
    secs.forEach(s => {
      const a = $('.dside a[data-sec="' + s.id + '"] em'); if (!a) return;
      const ps = $$("article.p", s), done = ps.filter(p => (st[p.id] || {}).done).length;
      a.textContent = ps.length ? done + "/" + ps.length : ""; a.classList.toggle("all", ps.length > 0 && done === ps.length);
    });
  }
  prog(); document.addEventListener("click", () => setTimeout(prog, 50));
  // current section in the sidebar
  const links = new Map($$(".dside a[data-sec]").map(a => [a.dataset.sec, a]));
  function spy() {
    let cur = null; for (const s of secs) { if (s.getBoundingClientRect().top < 140) cur = s; else break; }
    links.forEach(a => a.classList.remove("on"));
    if (cur && links.get(cur.id)) { const a = links.get(cur.id); a.classList.add("on"); }
  }
  addEventListener("scroll", spy, { passive: true }); spy();
  // keys: j/k sections, t/d/c tools (not while typing)
  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    const k = e.key.toLowerCase();
    if (k === "j" || k === "k") {
      const tops = secs.map(s => s.getBoundingClientRect().top);
      let cur = -1; tops.forEach((y, i) => { if (y <= 80) cur = i; });
      const target = k === "j" ? secs[cur + 1] : (cur >= 0 && tops[cur] < -5 ? secs[cur] : secs[cur - 1]);
      if (target) { target.scrollIntoView({ block: "start" }); e.preventDefault(); }
    } else if (k === "t" || k === "d" || k === "c") {
      const b = $('.topbar button.tool[data-t="' + ({ t: "pt", d: "data", c: "calc" })[k] + '"]'); if (b) { b.click(); e.preventDefault(); }
    }
  });
  // home: progress per unit
  $$(".dcard[data-pg]").forEach(c => {
    const st = get("cf_" + c.dataset.pg), tot = (get("cf_tot"))[c.dataset.pg];
    const done = Object.values(st).filter(x => x.done).length;
    const em = $("em.pr", c); if (em) em.textContent = tot ? done + " of " + tot + " problems done" : "not opened yet";
  });
})();
