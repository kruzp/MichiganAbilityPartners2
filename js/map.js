/* Michigan Ability Partners — site behavior. No dependencies. */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* ---------- text size ---------- */
  function setSize(v) {
    if (v) root.dataset.text = v; else delete root.dataset.text;
    $$(".textsize button").forEach(function (b) { b.setAttribute("aria-pressed", String((b.dataset.size || "") === (v || ""))); });
    try { if (v) localStorage.setItem("map-text", v); else localStorage.removeItem("map-text"); } catch (e) {}
    requestAnimationFrame(drawJunction);
  }
  $$(".textsize button").forEach(function (b) { b.addEventListener("click", function () { setSize(b.dataset.size); }); });
  setSize(root.dataset.text || "");

  /* ---------- header + drawer ---------- */
  var hdr = $(".hdr");
  function onScroll() { if (hdr) hdr.classList.toggle("is-stuck", window.scrollY > 60); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  var drawer = $("#drawer"), menuBtn = $(".menu-btn");
  function openMenu(open) {
    if (!drawer) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
    if (open) $(".drawer__close").focus(); else menuBtn.focus();
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { openMenu(true); });
  if (drawer) {
    $(".drawer__close").addEventListener("click", function () { openMenu(false); });
    $$("a", drawer).forEach(function (a) { a.addEventListener("click", function () { openMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer.classList.contains("is-open")) openMenu(false); });
  }

  /* ---------- reveal + counters + scale bars ---------- */
  function countUp(el) {
    var target = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || "0", 10);
    var small = el.querySelector("small"); var suffix = small ? small.outerHTML : "";
    if (reduce) return;
    var t0 = null, dur = 1400;
    function fmt(v) { return v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.innerHTML = fmt(target * e) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      el.classList.add("is-in");
      var n = el.querySelector("[data-count]"); if (n) countUp(n);
      var sb = el.querySelector("[data-pct]");
      if (sb) { var f = sb.querySelector(".scalebar__fill"); setTimeout(function () { f.style.width = "calc(" + sb.dataset.pct + "% + 1.5px)"; }, 150); }
      if (el.matches("[data-lines]")) { el.classList.add("is-drawn"); drawJunction(true); }
      io.unobserve(el);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" }) : null;
  $$(".rv, [data-lines]").forEach(function (el) {
    if (io) io.observe(el); else { el.classList.add("is-in", "is-drawn"); }
  });

  /* ---------- system map junction (origin → each line) ---------- */
  var linesEl = $("[data-lines]");
  function drawJunction(animate) {
    if (!linesEl) return;
    var j = $(".lines__junction", linesEl), svg = $("svg", j);
    if (!j || getComputedStyle(j).display === "none") return;
    var jr = j.getBoundingClientRect(); if (!jr.height) return;
    var w = jr.width, oy = jr.height / 2, ox = 110;
    var colors = ["var(--l-housing)", "var(--l-payee)", "var(--l-vets)", "var(--l-evict)"];
    var paths = "";
    $$(".line__rail", linesEl).forEach(function (rail, i) {
      var r = rail.getBoundingClientRect();
      var y = r.top + r.height / 2 - jr.top;
      var spread = (i - 1.5) * 10;
      var d = "M" + ox + " " + (oy + spread) + " C" + (ox + w * 0.42) + " " + (oy + spread) + " " + (w * 0.55) + " " + y + " " + (w + 2) + " " + y;
      paths += '<path class="junction-path" stroke="' + colors[i] + '" d="' + d + '"/>';
    });
    paths += '<circle cx="' + ox + '" cy="' + oy + '" r="22" fill="var(--paper)" stroke="var(--ink)" stroke-width="6"/><circle cx="' + ox + '" cy="' + oy + '" r="7" fill="var(--ink)"/>';
    svg.setAttribute("viewBox", "0 0 " + w + " " + jr.height);
    svg.innerHTML = paths;
    if (animate === true && !reduce) {
      $$(".junction-path", svg).forEach(function (p, i) {
        var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
        p.getBoundingClientRect();
        p.style.transition = "stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1) " + (i * 0.12) + "s";
        p.style.strokeDashoffset = 0;
      });
    }
    var origin = $(".lines__origin", j); if (origin) { origin.style.top = (oy - 17) + "px"; origin.style.left = "0px"; origin.style.width = "76px"; origin.style.transform = "none"; origin.style.textAlign = "right"; }
  }
  if (linesEl) {
    window.addEventListener("resize", function () { drawJunction(false); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawJunction(false); });
    drawJunction(false);
  }

  /* ---------- trip planner ---------- */
  var OFFICES = {
    aa: { name: "Ann Arbor office", phone: "734-975-6880", tel: "+17349756880" },
    jx: { name: "Jackson office", phone: "517-841-5780", tel: "+15178415780" }
  };
  var ROUTES = {
    evict: {
      line: "evict", c: "var(--l-evict)", code: "Line 04 · Eviction Prevention", title: "Eviction Prevention",
      lede: "Emergency rent help — up to $3,000 — so you can stay in your home.",
      stops: [["Have your summons", "Stop 1"], ["Fill out the inquiry", "Stop 2"], ["Team review", "Stop 3"], ["Stay in your home", "Destination"]],
      bring: ["Your court summons for eviction (nonpayment of rent)", "The total amount you owe"],
      first: "Fill out the short inquiry form. A team member will contact you about next steps.",
      cta: ["Start the inquiry", "eviction-prevention.html#inquiry"],
      warn: "Balances over $3,000 can't be approved. Help depends on eligibility and available funds — apply as soon as you get your summons."
    },
    housing: {
      line: "housing", c: "var(--l-housing)", code: "Line 01 · Housing", title: "Permanent Supportive Housing",
      lede: "Subsidized rent, a case manager in your corner, and help building the routines that keep a home.",
      stops: [["Call HAWC", "Stop 1"], ["Referral to MAP", "Stop 2"], ["Move-in support", "Stop 3"], ["Stay housed", "Destination"]],
      bring: ["Documentation of your disability", "Anything showing your current housing situation and income"],
      first: "Call HAWC (Housing Access for Washtenaw County) at (734) 961-1999. MAP takes housing referrals through HAWC.",
      cta: ["Call HAWC · (734) 961-1999", "tel:+17349611999"]
    },
    vets: {
      line: "vets", c: "var(--l-vets)", code: "Line 03 · Veteran Services", title: "Homeless Veterans' Reintegration",
      lede: "Job training, placement and follow-up from a team that works with Veterans every day.",
      stops: [["Send a referral", "Stop 1"], ["Job readiness", "Stop 2"], ["Placement", "Stop 3"], ["Steady work", "Destination"]],
      bring: ["Your DD-214 or proof of service (not a dishonorable discharge)", "Your résumé, if you have one — we can help build it"],
      first: "Fill out the online referral form, or call and we'll do it with you.",
      cta: ["Learn about the program", "veteran-services.html"]
    },
    payee: {
      line: "payee", c: "var(--l-payee)", code: "Line 02 · Representative Payee", title: "Representative Payee",
      lede: "MAP receives your benefits, pays rent, utilities and food first, and helps you build a budget that holds.",
      stops: [["Apply any time", "Stop 1"], ["First meeting", "Stop 2"], ["Budget together", "Stop 3"], ["Bills paid on time", "Destination"]],
      bring: ["Copies of your essential bills (rent, utilities, phone)", "Your Social Security, SSI or VA benefit information"],
      first: "Get the application, or call and we'll walk you through it.",
      cta: ["See how it works", "representative-payee.html"]
    },
    unsure: {
      line: "talk", c: "var(--ink-2)", code: "Start with a conversation", title: "Talk to a person at MAP",
      lede: "Not knowing where to start is normal. Tell us what's going on, and we'll help you find your route — inside MAP or with a partner.",
      stops: [["Call or walk in", "Stop 1"], ["Talk it through", "Stop 2"], ["Your route", "Destination"]],
      bring: ["Nothing required — just you", "Any letters or bills that are worrying you can help"],
      first: "Call the office nearest you during open hours."
    }
  };

  var planner = $("[data-planner]"), ticket = $("[data-ticket]");
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function renderTicket() {
    if (!planner || !ticket) return;
    var cEl = planner.querySelector("input[name=county]:checked"), nEl = planner.querySelector("input[name=need]:checked");
    var county = cEl ? cEl.value : null, need = nEl ? nEl.value : null;
    $("[data-tk-county]", ticket).textContent = county ? (county === "other" ? "Outside our area" : county + " County") : "—";
    if (!need) return;
    var R = JSON.parse(JSON.stringify(ROUTES[need]));
    var off = county === "Jackson" ? OFFICES.jx : OFFICES.aa;
    var notes = [];

    if (need === "evict" && county && county !== "Washtenaw") {
      R = {
        line: "talk", c: "var(--ink-2)", code: "Line 04 · Not available here", title: "Let's find another route",
        lede: "Eviction Prevention funds are only for Washtenaw County renters. You still have options, and we'll help you find them.",
        stops: [["Call MAP", "Stop 1"], ["Get connected to local help", "Stop 2"], ["Stay in your home", "Destination"]],
        bring: ["Your court summons and the amount you owe"],
        first: "Call the " + off.name + ", or dial 2-1-1 for emergency rental help near you.",
        cta: null
      };
    }
    if (need === "housing" && county && county !== "Washtenaw") {
      notes.push("MAP's permanent supportive housing is in Washtenaw County, and referrals come through HAWC. Living elsewhere? Call the " + off.name + " and we'll help with next steps.");
    }
    if (county === "other") notes.push("MAP serves Jackson, Livingston, Oakland, Wayne and Washtenaw counties. Call us — we'll point you to the right help either way.");
    if (need === "unsure") R.cta = null;

    var start = county ? (county === "other" ? "You are here" : "You are here · " + county) : "You are here";
    var stops = [[start, "Start"]].concat(R.stops);
    var route = stops.map(function (s, i) {
      return '<li style="animation-delay:' + (0.1 + i * 0.12) + 's"><span>' + esc(s[0]) + "<small>" + esc(s[1]) + "</small></span></li>";
    }).join("");
    var bring = R.bring.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
    var acts = "";
    if (R.cta) acts += '<a class="btn btn--teal" href="' + R.cta[1] + '">' + esc(R.cta[0]) + "</a>";
    acts += '<a class="btn' + (R.cta ? " btn--ghost" : "") + '" href="tel:' + off.tel + '">Call ' + off.phone + "</a>";

    ticket.dataset.line = R.line;
    ticket.style.setProperty("--c", R.c);
    ticket.innerHTML =
      '<div class="ticket__band"><span>' + esc(R.code) + "</span><span data-tk-county>" + esc(county ? (county === "other" ? "Outside our area" : county + " County") : "Choose a county") + "</span></div>" +
      '<div class="ticket__body">' +
      "<h3>" + esc(R.title) + "</h3><p style=\"margin:0;color:var(--ink-2)\">" + esc(R.lede) + "</p>" +
      '<ol class="mroute" style="--c:' + R.c + '">' + route + "</ol>" +
      "<dl><div><dt>Your first step</dt><dd>" + esc(R.first) + "</dd></div><div><dt>What to bring</dt><dd><ul>" + bring + "</ul></dd></div>" +
      "<div><dt>Nearest office</dt><dd>" + off.name + " · " + off.phone + "</dd></div></dl>" +
      (R.warn ? '<div class="ticket__warn">' + esc(R.warn) + "</div>" : "") +
      notes.map(function (n) { return '<div class="ticket__warn" style="border-left-color:var(--teal);background:var(--paper-2)">' + esc(n) + "</div>"; }).join("") +
      '<div class="ticket__acts">' + acts + "</div>" +
      '<p class="ticket__note">Programs depend on eligibility and available funding. A MAP staff member will confirm what fits you.</p>' +
      "</div>";
  }
  if (planner) planner.addEventListener("change", renderTicket);

  /* ---------- office open/closed (Michigan time) ---------- */
  var HOURS = {
    aa: { 1: [[510, 720], [780, 990]], 3: [[510, 720], [780, 990]], 5: [[510, 720], [780, 990]], extra: [[510, 990]] },
    jx: { 1: [[600, 900]], 5: [[600, 900]], extra: [[600, 900]] }
  };
  var CLOSED = ["2026-01-01", "2026-01-19", "2026-05-25", "2026-06-19", "2026-07-03", "2026-09-07", "2026-11-26", "2026-11-27", "2026-12-25"];
  function miNow() {
    try {
      var p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Detroit", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return new Date(+o.year, +o.month - 1, +o.day, +o.hour, +o.minute);
    } catch (e) { return new Date(); }
  }
  function ymd(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function slotsFor(key, d) {
    if (CLOSED.indexOf(ymd(d)) > -1) return [];
    var dow = d.getDay(), H = HOURS[key];
    if (H[dow]) return H[dow];
    if ((d.getDate() === 1 || d.getDate() === 3) && dow !== 0 && dow !== 6) return H.extra;
    return [];
  }
  function hm(m) { var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + (mm ? ":" + String(mm).padStart(2, "0") : "") + ap; }
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function officeStatus(key) {
    var now = miNow(), mins = now.getHours() * 60 + now.getMinutes();
    var today = slotsFor(key, now);
    for (var i = 0; i < today.length; i++) {
      if (mins >= today[i][0] && mins < today[i][1]) return { open: true, text: "Open now · until " + hm(today[i][1]) };
      if (mins < today[i][0]) return { open: false, text: (i > 0 ? "Back at " : "Opens today ") + hm(today[i][0]) };
    }
    for (var k = 1; k <= 14; k++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), s = slotsFor(key, d);
      if (s.length) return { open: false, text: "Closed · opens " + (k === 1 ? "tomorrow" : DAYS[d.getDay()]) + " " + hm(s[0][0]) };
    }
    return { open: false, text: "Closed now" };
  }
  $$("[data-office]").forEach(function (el) {
    var s = officeStatus(el.dataset.office), b = $("[data-status]", el);
    if (b) { b.textContent = s.text; b.classList.toggle("is-open", s.open); }
  });

  /* closures list: mark past + next */
  var cl = $("[data-closures]");
  if (cl) {
    var todayStr = ymd(miNow()), nextSet = false;
    $$("li", cl).forEach(function (li) {
      if (li.dataset.date < todayStr) li.classList.add("is-past");
      else if (!nextSet) { li.classList.add("is-next"); nextSet = true; }
    });
  }

  /* ---------- stops progress (program pages) + history fill ---------- */
  var stopsEls = $$("[data-stops]"), hist = $("[data-history]");
  function progress() {
    var vh = window.innerHeight;
    stopsEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (vh * 0.65 - r.top) / r.height));
      el.style.setProperty("--p", reduce ? 1 : p);
    });
    if (hist) {
      var r = hist.getBoundingClientRect(), line = vh * 0.55;
      var h = Math.max(0, Math.min(r.height, line - r.top));
      hist.querySelector(".history__fill").style.height = (reduce ? r.height : h) + "px";
      $$(".yr", hist).forEach(function (y) { y.classList.toggle("is-past", reduce || y.getBoundingClientRect().top < line); });
    }
  }
  if (stopsEls.length || hist) { window.addEventListener("scroll", progress, { passive: true }); window.addEventListener("resize", progress); progress(); }

  /* ---------- forms → email (no server) ---------- */
  function mailto(subject, lines) {
    return "mailto:info@mapagency.org?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
  }
  function showMsg(form, text, warn) {
    var m = $("[data-msg]", form); m.textContent = text; m.classList.add("is-on"); m.classList.toggle("warn", !!warn);
  }
  var ev = $("[data-evict]");
  if (ev) ev.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = ev.elements, summons = ev.querySelector("input[name=summons]:checked");
    if (!f.name.value.trim() || !f.phone.value.trim() || !f.address.value.trim()) { showMsg(ev, "Please add your name, phone number and rental address.", true); return; }
    if (!summons) { showMsg(ev, "Please tell us whether you've received a court summons.", true); return; }
    var owed = parseFloat(String(f.owed.value).replace(/[^0-9.]/g, ""));
    if (summons.value === "No") { showMsg(ev, "This fund requires a court summons for nonpayment of rent. Please call 734-975-6880 — we can still talk through your options.", true); return; }
    if (owed > 3000) { showMsg(ev, "Balances over $3,000 can't be approved by this fund. Please call 734-975-6880 so our staff can help you look at other options.", true); return; }
    showMsg(ev, "Your email app should open with your inquiry filled in. Press send there to reach MAP. If nothing opens, call 734-975-6880 or email info@mapagency.org.");
    window.location.href = mailto("Eviction Prevention inquiry — " + f.name.value.trim(), [
      "Name: " + f.name.value, "Phone: " + f.phone.value, "Email: " + f.email.value, "Rental address: " + f.address.value,
      "Court summons received: " + summons.value, "Amount owed: " + (f.owed.value || "not given")]);
  });
  var ct = $("[data-contact]");
  if (ct) ct.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = ct.elements;
    if (!f.name.value.trim() || !f.reply.value.trim() || !f.message.value.trim()) { showMsg(ct, "Please fill in your name, how to reach you, and a message.", true); return; }
    showMsg(ct, "Your email app should open with your message ready. Press send there. If nothing opens, email info@mapagency.org directly.");
    window.location.href = mailto(f.topic.value + " — " + f.name.value.trim(), [f.message.value, "", "— " + f.name.value, "Reply to: " + f.reply.value]);
  });


  /* ======================= revenue features ======================= */
  function money(n) { return "$" + n.toLocaleString("en-US"); }

  /* countdowns */
  var cds = $$("[data-countdown]");
  function tick() {
    cds.forEach(function (c) {
      var ms = Math.max(0, new Date(c.dataset.countdown) - new Date());
      var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
      var set = function (k, v) { var el = $('[data-cd="' + k + '"]', c); if (el) el.textContent = v; };
      set("d", d); set("h", String(h).padStart(2, "0")); set("m", String(m).padStart(2, "0"));
    });
  }
  if (cds.length) { tick(); setInterval(tick, 30000); }

  /* modals */
  var lastFocus = null;
  function openModal(m) { lastFocus = document.activeElement; m.hidden = false; document.body.classList.add("menu-open"); var x = $("[data-close]", m); if (x) x.focus(); }
  function closeModal(m) { m.hidden = true; document.body.classList.remove("menu-open"); var v = $("[data-video-slot]", m); if (v) v.innerHTML = ""; if (lastFocus) lastFocus.focus(); }
  $$(".modal").forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target === m || e.target.closest("[data-close]")) closeModal(m); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") $$(".modal").forEach(function (m) { if (!m.hidden) closeModal(m); }); });

  /* branded receipt */
  function qr(el, seed) {
    var n = 21, h = 0, out = "";
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { h ^= h << 13; h >>>= 0; h ^= h >> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }
    function finder(x, y) {
      var c = [[0, 0], [n - 7, 0], [0, n - 7]];
      for (var k = 0; k < 3; k++) { var dx = x - c[k][0], dy = y - c[k][1];
        if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5)) ? 1 : 0; }
      if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) return 0;
      return -1;
    }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var f = finder(x, y); var on = f === -1 ? rnd() > .5 : f === 1; out += on ? "<i></i>" : '<i class="o"></i>'; }
    el.innerHTML = out;
  }
  function receipt(o) {
    var r = $("[data-receipt]"); if (!r) return;
    var no = o.prefix + "-" + String(Date.now()).slice(-6);
    $("[data-rc-title]", r).textContent = o.title;
    $("[data-rc-sub]", r).textContent = o.sub;
    $("[data-rc-lines]", r).innerHTML = o.lines.map(function (l) { return "<li><span>" + esc(l[0]) + "</span><b>" + money(l[1]) + "</b></li>"; }).join("");
    $("[data-rc-total]", r).textContent = money(o.total);
    $("[data-rc-no]", r).textContent = "Confirmation " + no;
    qr($("[data-qr]", r), no);
    openModal(r);
  }

  /* tickets */
  var tf = $("[data-tickets]");
  if (tf) {
    var qty = {};
    function tTotal() {
      var t = 0; $$("[data-tix]", tf).forEach(function (row) { t += (qty[row.dataset.tix] || 0) * +row.dataset.price; });
      $("[data-total]", tf).textContent = money(t); return t;
    }
    $$("[data-tix]", tf).forEach(function (row) {
      $$("button", row).forEach(function (b) {
        b.addEventListener("click", function () {
          var k = row.dataset.tix; qty[k] = Math.max(0, Math.min(20, (qty[k] || 0) + +b.dataset.d));
          $("output", row).textContent = qty[k]; tTotal();
        });
      });
    });
    tf.addEventListener("submit", function (e) {
      e.preventDefault();
      var total = tTotal(), f = tf.elements;
      if (!total) { showMsg(tf, "Choose at least one ticket.", true); return; }
      if (!f.name.value.trim() || !/\S+@\S+\.\S+/.test(f.email.value)) { showMsg(tf, "Add your name and an email for your receipt.", true); return; }
      $("[data-msg]", tf).classList.remove("is-on");
      var lines = [];
      $$("[data-tix]", tf).forEach(function (row) { var q = qty[row.dataset.tix] || 0; if (q) lines.push([q + " × " + $("b", row).textContent, q * +row.dataset.price]); });
      receipt({ prefix: "BB27", title: "You're on the lanes, " + f.name.value.trim().split(" ")[0] + ".",
        sub: "Impact Championship Bowling & Billiards · Thursday, April 8, 2027 · 5–9 PM. Show this code at check-in.", lines: lines, total: total });
    });
  }

  /* notify */
  var nf = $("[data-notify]");
  if (nf) nf.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!/\S+@\S+\.\S+/.test(nf.elements.email.value)) { showMsg(nf, "Enter an email address.", true); return; }
    showMsg(nf, "You're on the list. We'll email you when PickleFest 2028 opens.");
  });

  /* sponsorship store */
  var cart = $("[data-cart]");
  if (cart) {
    var items = {};
    var cards = $$(".pk");
    $$("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-filter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        cards.forEach(function (c) { c.hidden = b.dataset.filter !== "all" && c.dataset.cat !== b.dataset.filter; });
      });
    });
    var h = location.hash.replace("#cat-", "");
    if (h) { var fb = $('[data-filter="' + h + '"]'); if (fb) fb.click(); }
    function renderCart() {
      var keys = Object.keys(items), t = 0;
      $("[data-list]", cart).innerHTML = keys.length ? keys.map(function (k) { var it = items[k]; t += it.price;
        return '<li><span>' + esc(it.name) + '</span><b>' + money(it.price) + '</b><button type="button" data-rm="' + k + '" aria-label="Remove ' + esc(it.name) + '">×</button></li>'; }).join("")
        : '<li class="cart__empty">Add a package to get started.</li>';
      $("[data-total]", cart).textContent = money(t);
      $("[data-count]", cart).textContent = keys.length + (keys.length === 1 ? " item" : " items");
      cards.forEach(function (c) { var on = !!items[c.dataset.id]; c.classList.toggle("is-added", on); var b = $("[data-add]", c); if (b) b.firstChild.textContent = on ? "Added " : "Add "; });
      return t;
    }
    $$("[data-add]").forEach(function (b) {
      b.addEventListener("click", function () {
        var c = b.closest(".pk"), id = c.dataset.id;
        if (items[id]) delete items[id]; else items[id] = { name: c.dataset.name, price: +c.dataset.price };
        renderCart();
      });
    });
    cart.addEventListener("click", function (e) { var rm = e.target.closest("[data-rm]"); if (rm) { delete items[rm.dataset.rm]; renderCart(); } });
    $$("[data-talk]").forEach(function (b) {
      b.addEventListener("click", function () {
        var name = b.closest(".pk").dataset.name, sel = $("#tk-pkg");
        $$("option", sel).forEach(function (o) { if (o.textContent.indexOf(name) === 0) sel.value = o.textContent; });
        $("#talk").scrollIntoView({ behavior: "smooth" }); setTimeout(function () { $("#tk-name").focus({ preventScroll: true }); }, 500);
      });
    });
    var co = $("[data-checkout]");
    co.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = renderCart(), f = co.elements, pay = co.querySelector("input[name=pay]:checked").value;
      if (!t) { showMsg(co, "Add at least one package.", true); return; }
      if (!f.org.value.trim() || !/\S+@\S+\.\S+/.test(f.email.value)) { showMsg(co, "Add your business or name and an email.", true); return; }
      var lines = Object.keys(items).map(function (k) { return [items[k].name, items[k].price]; });
      if (pay === "invoice") {
        showMsg(co, "Your email app should open with the invoice request ready. Press send there. MAP replies with an invoice from Michigan Ability Partners.");
        window.location.href = mailto("Sponsorship invoice request — " + f.org.value.trim(),
          lines.map(function (l) { return l[0] + ": " + money(l[1]); }).concat(["Total: " + money(t), "", "Business: " + f.org.value, "Email: " + f.email.value]));
        return;
      }
      $("[data-msg]", co).classList.remove("is-on");
      receipt({ prefix: "SP27", title: "Thank you, " + f.org.value.trim() + ".", sub: "Your 2027 sponsorship of Michigan Ability Partners is confirmed. MAP will reach out for your logo and details.", lines: lines, total: t });
    });
    var tk = $("[data-talkform]");
    tk.addEventListener("submit", function (e) {
      e.preventDefault(); var f = tk.elements;
      if (!f.name.value.trim() || !f.reply.value.trim()) { showMsg(tk, "Add your name and how to reach you.", true); return; }
      showMsg(tk, "Your email app should open with your request ready. Press send there, and MAP's development team will follow up personally.");
      window.location.href = mailto("Sponsorship conversation — " + f.pkg.value, ["Name: " + f.name.value, "Business: " + f.org.value, "Reach me at: " + f.reply.value, "Interested in: " + f.pkg.value]);
    });
  }

  /* video */
  $$("[data-video]").forEach(function (b) {
    b.addEventListener("click", function () {
      var m = $("[data-modal]"), slot = $("[data-video-slot]", m), url = b.dataset.video;
      slot.innerHTML = url ? '<iframe src="' + esc(url) + '" allow="autoplay; fullscreen" allowfullscreen title="Roxann’s winter message"></iframe>'
        : "<div><b style=\"font-size:1.4rem\">Roxann’s winter message</b><p style=\"opacity:.75;margin:.5rem 0 0\">The video from MAP’s library plays here.</p></div>";
      openModal(m);
    });
  });


  /* Representative Payee intake — PREVIEW MOCKUP (nothing leaves the browser) */
  var IN = $("[data-intake]");
  if (IN) (function () {
    var form = $(".intake__form", IN), panes = $$("[data-pane]", IN), steps = $$("[data-go]", IN);
    var prev = $("[data-prev]", IN), next = $("[data-next]", IN), msg = $("[data-msg]", form), cur = 0;
    var caseId = "PY-27-" + String(Math.floor(1000 + Math.random() * 9000));
    var COLORS = ["#5A4FBF", "#0E6A7A", "#8C86D8", "#7DB5C2", "#A8432E", "#B87810", "#3A4652"];
    function ord(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
    function num(v) { var n = parseFloat(String(v || "").replace(/[^0-9.]/g, "")); return isNaN(n) ? 0 : n; }
    function val(n) { var el = form.elements[n]; return el ? (el.value || "").trim() : ""; }
    function radio(n) { var r = $('input[name="' + n + '"]:checked', form); return r ? r.value : ""; }
    function bills() {
      return $$("[data-bill]", IN).map(function (b) {
        return { name: $("[data-b-name]", b).value.trim() || "Bill", amt: num($("[data-b-amt]", b).value), due: Math.min(31, Math.max(0, parseInt($("[data-b-due]", b).value, 10) || 0)) };
      }).filter(function (b) { return b.amt > 0; });
    }
    function docs() {
      return $$("[data-doc]", IN).map(function (d) { var r = $("input:checked", d); return { k: d.dataset.doc, name: d.dataset.docName, v: r ? r.value : "" }; });
    }
    function data() {
      return { who: radio("who"), ref: val("referrer"), name: val("name"), phone: val("phone"), county: val("county"), contact: val("contact"),
        ben: $$('input[name="ben"]:checked', form).map(function (c) { return c.value; }), amount: num(val("amount")), payday: val("payday"), req: radio("req"),
        bills: bills(), docs: docs() };
    }

    function render() {
      var d = data(), $id = function (k) { return $("[data-cf-" + k + "]", IN); };
      $id("id").textContent = caseId;
      $id("name").textContent = d.name || "New applicant";
      var meta = [d.county ? d.county + " County".replace("Somewhere else County", "outside service area") : "", d.phone].filter(Boolean);
      if (d.who === "ref") meta.push("Referred" + (d.ref ? " by " + d.ref : ""));
      $id("meta").textContent = meta.join(" · ") || "County · phone";
      var out = d.bills.reduce(function (a, b) { return a + b.amt; }, 0), inc = d.amount, left = inc - out;
      $id("income").textContent = money(Math.round(inc)) + " in" + (d.ben.length ? " · " + d.ben.join(", ") : "");
      var total = Math.max(inc, out) || 1, bar = $id("bar"), lg = $id("legend");
      bar.innerHTML = d.bills.map(function (b, i) { return '<span style="flex-grow:' + (b.amt / total) + ';background:' + COLORS[i % COLORS.length] + '" title="' + esc(b.name) + '"></span>'; }).join("") +
        (left > 0 ? '<span style="flex-grow:' + (left / total) + ';background:#16202A"></span>' : "");
      lg.innerHTML = d.bills.length || inc ? d.bills.map(function (b, i) { return '<li><i style="background:' + COLORS[i % COLORS.length] + '"></i>' + esc(b.name) + " " + money(Math.round(b.amt)) + "</li>"; }).join("") +
        (left > 0 ? '<li><i style="background:#16202A"></i>Spending money</li>' : "") : '<li><i style="background:var(--paper-3)"></i>Add income and bills to build the budget</li>';
      var lf = $id("left"); lf.textContent = inc ? (left < 0 ? "−" : "") + money(Math.abs(Math.round(left))) : "—"; lf.classList.toggle("is-neg", left < 0);
      var cal = $id("cal"), pd = (d.payday.match(/\d/) && !/Wednesday/.test(d.payday)) ? parseInt(d.payday.match(/\d+/)[0], 10) : null;
      cal.innerHTML = [1, 10, 20, 31].map(function (t) { return '<span class="cf__tick" style="left:' + ((t - 1) / 30 * 100) + '%">' + t + "</span>"; }).join("") +
        (pd ? '<span class="cf__pin cf__pin--pay" style="left:' + ((pd - 1) / 30 * 100) + '%" title="Benefits arrive"></span>' : "") +
        d.bills.filter(function (b) { return b.due; }).map(function (b, i) { return '<span class="cf__pin" style="left:' + ((b.due - 1) / 30 * 100) + '%;background:' + COLORS[d.bills.indexOf(b) % COLORS.length] + '" title="' + esc(b.name) + " due " + b.due + '"></span>'; }).join("");
      var LBL = { have: ["Uploaded", "ok"], bring: ["Bringing", "bring"], na: ["Needs help", "need"], "": ["Not answered", ""] };
      $id("docs").innerHTML = d.docs.map(function (x) { var l = LBL[x.v]; return "<li><span>" + esc(x.name) + '</span><em class="' + l[1] + '">' + l[0] + "</em></li>"; }).join("");
      $id("docn").textContent = d.docs.filter(function (x) { return x.v === "have" || x.v === "bring"; }).length + " of " + d.docs.length + " ready";
      var flags = [];
      var rent = d.bills.filter(function (b) { return /rent/i.test(b.name); })[0];
      if (inc && left < 0) flags.push(["warn", "Bills are " + money(Math.round(-left)) + " more than income. Review the budget at the first meeting."]);
      if (inc && rent && rent.amt / inc > 0.6) flags.push(["warn", "Rent is " + Math.round(rent.amt / inc * 100) + "% of income. High housing-cost burden, so watch for eviction risk."]);
      if (d.req === "Yes, SSA or VA told them") flags.push(["", "Payee required by SSA or VA. Prioritize this case."]);
      if (d.county === "Somewhere else") flags.push(["warn", "Outside MAP's five-county area. Refer out."]);
      if (pd && rent && rent.due && rent.due < pd) flags.push(["", "Rent is due on the " + ord(rent.due) + ", before benefits arrive on the " + ord(pd) + ". Hold rent a month ahead."]);
      var need = d.docs.filter(function (x) { return x.v === "na"; });
      if (need.length) flags.push(["", "Help needed getting: " + need.map(function (x) { return x.name.toLowerCase(); }).join(", ") + "."]);
      $id("flags").innerHTML = flags.map(function (f) { return '<li class="' + f[0] + '">' + esc(f[1]) + "</li>"; }).join("");
    }

    function review() {
      var d = data(), out = d.bills.reduce(function (a, b) { return a + b.amt; }, 0);
      var rows = [["Applicant", (d.name || "—") + (d.who === "ref" ? " (referral" + (d.ref ? " from " + d.ref : "") + ")" : ""), 0],
        ["Contact", [d.phone, d.contact].filter(Boolean).join(" · ") || "—", 0], ["County", d.county || "—", 0],
        ["Benefits", (d.ben.join(", ") || "—") + (d.amount ? " · " + money(Math.round(d.amount)) + "/mo" : ""), 1], ["Payee required", d.req, 1],
        ["Monthly bills", d.bills.length ? d.bills.length + " bills · " + money(Math.round(out)) : "None listed", 2],
        ["Documents", d.docs.filter(function (x) { return x.v; }).length + " of 5 answered", 3]];
      $("[data-review]", IN).innerHTML = "<dl>" + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + ' <button type="button" data-go="' + r[2] + '">Edit</button></dd>'; }).join("") + "</dl>";
      $$("[data-review] [data-go]", IN).forEach(function (b) { b.addEventListener("click", function () { go(+b.dataset.go); }); });
    }

    function check(i) {
      if (i === 0 && !val("name")) return "Add the applicant's name so the payee team knows who to call.";
      if (i === 0 && !val("phone")) return "Add a phone number so MAP can reach you.";
      if (i === 1 && !data().ben.length) return "Choose at least one kind of benefit.";
      return "";
    }
    function go(i, init) {
      i = Math.max(0, Math.min(panes.length - 1, i));
      msg.classList.remove("is-on");
      for (var k = cur; k < i; k++) { var e = check(k); if (e) { i = k; if (k !== cur) break; showMsg(form, e, true); return; } }
      cur = i;
      panes.forEach(function (p, k) { p.classList.toggle("is-on", k === i); });
      steps.forEach(function (s, k) { if (k === i) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current"); s.classList.toggle("is-done", k < i); });
      $(".isteps", IN).style.setProperty("--ip", i / (panes.length - 1));
      prev.disabled = i === 0;
      next.innerHTML = i === panes.length - 1 ? "Submit application" : "Next " + ARR_SVG;
      $("[data-stepn]", IN).textContent = "Stop " + (i + 1) + " of " + panes.length;
      if (i === panes.length - 1) review();
      if (!init) {
        if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ behavior: "smooth", block: "start" });
        var lg = $("legend", panes[i]); if (lg) { lg.setAttribute("tabindex", "-1"); lg.focus({ preventScroll: true }); }
      }
    }
    var ARR_SVG = next.innerHTML.replace(/^Next\s*/, "");
    steps.forEach(function (s) { s.addEventListener("click", function () { go(+s.dataset.go); }); });
    prev.addEventListener("click", function () { go(cur - 1); });
    next.addEventListener("click", function () {
      var e = check(cur); if (e) { showMsg(form, e, true); return; }
      if (cur < panes.length - 1) { go(cur + 1); return; }
      var oks = $$("[data-sign-ok]", form).every(function (c) { return c.checked; });
      if (!oks || !val("sign")) { showMsg(form, "Check both boxes and type your name to sign.", true); return; }
      msg.classList.remove("is-on");
      var d = data(), m = $("[data-intake-done]");
      $("[data-done-id]", m).textContent = caseId;
      $("[data-done-list]", m).innerHTML = ["Bring your photo ID to the first meeting", "Bring any documents marked “I'll bring it”"]
        .concat(d.docs.some(function (x) { return x.v === "na"; }) ? ["Your payee will help with the documents you don't have yet"] : [])
        .map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
      openModal(m);
    });
    $("[data-print]") && $("[data-print]").addEventListener("click", function () { closeModal($("[data-intake-done]")); setTimeout(function () { window.print(); }, 100); });

    $$('input[name="who"]', form).forEach(function (r) { r.addEventListener("change", function () { $("[data-ref]", IN).hidden = radio("who") !== "ref"; }); });
    $("[data-b-add]", IN).addEventListener("click", function () {
      var row = document.createElement("div"); row.className = "bill"; row.setAttribute("data-bill", "");
      row.innerHTML = '<input aria-label="Bill name" placeholder="Bill name" data-b-name><span class="bill__amt"><i>$</i><input aria-label="Amount per month" inputmode="decimal" placeholder="0" data-b-amt></span><span class="bill__due"><i>Due day</i><input aria-label="Due day of month" inputmode="numeric" maxlength="2" data-b-due></span><button type="button" class="bill__x" data-b-del aria-label="Remove bill">×</button>';
      $("[data-bills]", IN).appendChild(row); $("[data-b-name]", row).focus(); render();
    });
    IN.addEventListener("click", function (e) { var x = e.target.closest("[data-b-del]"); if (x) { x.closest("[data-bill]").remove(); render(); } });
    form.addEventListener("input", render); form.addEventListener("change", render);
    render(); go(0, true);
  })();

  $$("[data-year]").forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();
