/* Shared behavior for the dealer show pages: config fill-in, countdown, live floor status,
   ad attribution capture, lead storage and submission, thank-you page details, calendar file,
   and the optional Meta pixel and Website Reveal script (each loads only when set in config.js).
   Separate from the Factory Sale pages: it uses its own localStorage keys. */
(function () {
  var C = window.GHT || {};
  var LEAD_KEY = "ght_dealer_lead";
  var UTM_KEY = "ght_dealer_utm";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "ttclid"];

  function ls(get, key, val) {
    try {
      if (get) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) { return null; }
  }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* 1. Fill [data-ght], [data-ght-href] and [data-ght-hours] from config.js */
  $$("[data-ght]").forEach(function (el) {
    var v = C[el.getAttribute("data-ght")];
    if (v != null && v !== "") el.textContent = v;
  });
  $$("[data-ght-href]").forEach(function (el) {
    var v = C[el.getAttribute("data-ght-href")];
    if (v) el.setAttribute("href", v);
  });
  function hourLabel(h) {
    var ap = h >= 12 ? "pm" : "am";
    var n = h % 12 === 0 ? 12 : h % 12;
    return n + " " + ap;
  }
  $$("[data-ght-hours]").forEach(function (el) {
    el.innerHTML = (C.days || []).map(function (d) {
      return '<div class="row"><b>' + d.name + ", " + d.short + "</b><span>" + hourLabel(d.open) + " to " + hourLabel(d.close) + "</span></div>";
    }).join("") + '<div class="row note"><span>All times Eastern. Drop by any time the floor is open.</span></div>';
  });

  /* 2. Clock in Eastern time. In preview mode, ?now=2027-01-26T14:30:00-05:00 pretends it is that moment. */
  var fmt = null;
  try {
    fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  } catch (e) {}
  function eastern(ms) {
    var o = {};
    if (fmt) {
      fmt.formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
    } else { // January is Eastern Standard Time, UTC minus 5
      var d = new Date(ms - 5 * 3600000), z = function (n) { return (n < 10 ? "0" : "") + n; };
      o = { year: d.getUTCFullYear(), month: z(d.getUTCMonth() + 1), day: z(d.getUTCDate()), hour: z(d.getUTCHours()), minute: z(d.getUTCMinutes()) };
    }
    return { ymd: o.year + "-" + o.month + "-" + o.day, mins: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }
  function nowMs() {
    if (C.preview) {
      var q = new URLSearchParams(location.search).get("now");
      var t = q ? Date.parse(q) : NaN;
      if (!isNaN(t)) return t;
    }
    return Date.now();
  }
  /* Where the show stands right now: before, open, closed (for the day) or ended. */
  function showStatus(ms) {
    var days = C.days || [];
    if (!days.length) return { state: "before", text: "" };
    var p = eastern(ms);
    var first = days[0], last = days[days.length - 1];
    if (p.ymd < first.date) return { state: "before", text: "The floor opens " + first.name + ", " + first.short + ", at " + hourLabel(first.open) + " Eastern." };
    var idx = -1;
    days.forEach(function (d, i) { if (d.date === p.ymd) idx = i; });
    if (p.ymd > last.date) return { state: "ended", text: "The show has ended." };
    if (idx < 0) return { state: "before", text: "" };
    var d = days[idx];
    if (p.mins < d.open * 60) return { state: "before", text: "The floor opens today at " + hourLabel(d.open) + " Eastern." };
    if (p.mins < d.close * 60) return { state: "open", text: "The floor is open now until " + hourLabel(d.close) + " Eastern." };
    var nx = days[idx + 1];
    if (nx) return { state: "closed", text: "The floor is closed for today. It opens tomorrow at " + hourLabel(nx.open) + " Eastern." };
    return { state: "ended", text: "The show has ended." };
  }

  /* 3. Countdown to opening bell (before page) */
  var timer = $$("[data-countdown]")[0];
  if (timer && C.showStart) {
    var start = new Date(C.showStart).getTime();
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var label = timer.parentElement.querySelector("[data-countdown-label]");
    var tick = function () {
      var now = nowMs();
      if (now >= start) {
        var st = showStatus(now);
        if (label) label.textContent = st.state === "ended" ? "Thank you, Atlantic City" : "The show is on";
        timer.innerHTML = "<span>" + (st.state === "ended" ? "See you next time" : "Booth " + (C.booth || "") + " is waiting") + "</span>";
        return;
      }
      var s = Math.floor((start - now) / 1000);
      var d = Math.floor(s / 86400); s -= d * 86400;
      var h = Math.floor(s / 3600); s -= h * 3600;
      var m = Math.floor(s / 60);
      timer.innerHTML =
        "<span><b>" + d + "</b>days</span>" +
        "<span><b>" + pad(h) + "</b>hrs</span>" +
        "<span><b>" + pad(m) + "</b>min</span>";
      timer.setAttribute("aria-label", d + " days, " + h + " hours, " + m + " minutes until the floor opens");
    };
    tick();
    setInterval(tick, 30000);
  }

  /* 4. Live floor status (during-the-show page) */
  var live = $$("[data-live-status]")[0];
  if (live) {
    var paint = function () {
      var st = showStatus(nowMs());
      var txt = live.querySelector("[data-live-text]");
      if (txt) txt.textContent = st.text;
      live.setAttribute("data-state", st.state);
      $$("[data-live-after]").forEach(function (a) { a.hidden = st.state !== "ended"; });
    };
    paint();
    setInterval(paint, 30000);
  }

  /* 5. Capture ad attribution from the URL so the lead carries it */
  (function () {
    var p = new URLSearchParams(location.search), o = {};
    UTM_KEYS.forEach(function (k) { if (p.get(k)) o[k] = p.get(k); });
    if (Object.keys(o).length) ls(false, UTM_KEY, JSON.stringify(o));
  })();
  function getUTM() {
    try { return JSON.parse(ls(true, UTM_KEY) || "{}") || {}; } catch (e) { return {}; }
  }

  /* 6. Lead storage and payload */
  var FORMS = {
    before: { name: "Dealer Show Before Form", source: "dealer-show-before-form", tag: "dealer-show-before" },
    during: { name: "Dealer Show During Form", source: "dealer-show-during-form", tag: "dealer-show-during" },
    after: { name: "Dealer Show After Form", source: "dealer-show-after-form", tag: "dealer-show-after" },
    scan: { name: "Dealer Show QR Scan Form", source: "dealer-show-qr-scan", tag: "dealer-show-qr" }
  };
  function saveLead(data, kind) {
    var lead = Object.assign({}, data);
    lead.kind = kind;
    lead.submittedAt = new Date().toISOString();
    lead.attribution = getUTM();
    lead.page = location.pathname;
    ls(false, LEAD_KEY, JSON.stringify(lead));
    return lead;
  }
  function loadLead() {
    try { return JSON.parse(ls(true, LEAD_KEY) || "null"); } catch (e) { return null; }
  }
  function webhookPayload(lead) {
    var f = FORMS[lead.kind] || FORMS.before;
    var utm = lead.attribution || {};
    var o = {
      first_name: lead.first_name || "",
      last_name: lead.last_name || "",
      full_name: [lead.first_name, lead.last_name].filter(Boolean).join(" "),
      business_name: lead.business_name || "",
      city_state: lead.city_state || "",
      phone: lead.phone ? "+1" + lead.phone : "",
      email: lead.email || "",
      tubs_per_year: lead.tubs_per_year || "",
      pricing_request: lead.pricing_request === "Yes" ? "Yes" : "No",
      consent: "Yes",
      form_name: f.name,
      lead_source: f.source,
      event: C.eventName || "",
      page_url: location.origin + (lead.page || location.pathname),
      submitted_at: lead.submittedAt || new Date().toISOString(),
      tags: ["dealer-show-2027", f.tag].concat(lead.pricing_request === "Yes" ? ["dealer-pricing-request"] : []).join(",")
    };
    UTM_KEYS.forEach(function (k) { o[k] = utm[k] || ""; });
    return o;
  }

  /* Never silently lose a lead: resolve only on a real success, reject on anything else. */
  function sendLead(lead) {
    return new Promise(function (resolve, reject) {
      var ctl = window.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { if (ctl) ctl.abort(); reject(new Error("timeout")); }, 8000);
      try {
        fetch(C.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(webhookPayload(lead)),
          keepalive: true,
          signal: ctl ? ctl.signal : undefined
        }).then(function (r) {
          clearTimeout(t);
          if (r.ok) resolve(); else reject(new Error("status " + r.status));
        }).catch(function (e) { clearTimeout(t); reject(e); });
      } catch (e) { clearTimeout(t); reject(e); }
    });
  }

  /* 7. Validation */
  function cleanPhone(v) { return (v || "").replace(/\D/g, "").replace(/^1(\d{10})$/, "$1"); }
  function validate(form) {
    var ok = true;
    $$(".field[data-req]", form).forEach(function (f) {
      var input = f.querySelector("input, select, textarea");
      var v = (input.value || "").trim();
      var bad = !v;
      if (!bad && input.type === "tel") bad = cleanPhone(v).length !== 10;
      if (!bad && input.type === "email") bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      if (bad) { f.setAttribute("data-bad", "1"); input.setAttribute("aria-invalid", "true"); ok = false; }
      else { f.removeAttribute("data-bad"); input.removeAttribute("aria-invalid"); }
    });
    var consent = form.querySelector("input[name=consent]");
    if (consent) {
      var wrap = consent.closest(".consent");
      if (!consent.checked) { wrap.setAttribute("data-bad", "1"); consent.setAttribute("aria-invalid", "true"); ok = false; }
      else { wrap.removeAttribute("data-bad"); consent.removeAttribute("aria-invalid"); }
    }
    return ok;
  }
  function formData(form) {
    var o = {};
    new FormData(form).forEach(function (v, k) { o[k] = typeof v === "string" ? v.trim() : v; });
    if (o.phone) o.phone = cleanPhone(o.phone);
    if (o.name && !o.first_name) { // the QR page has one "Your name" field
      var parts = o.name.split(/\s+/);
      o.first_name = parts.shift();
      o.last_name = parts.join(" ");
    }
    return o;
  }

  /* 8. Wire every dealer form */
  $$("form[data-dealer-form]").forEach(function (form) {
    var kind = form.getAttribute("data-dealer-form");
    var btn = form.querySelector("button[type=submit]");
    var btnText = btn ? btn.textContent : "";
    var err = form.querySelector("[data-form-error]");
    if (C.preview && btn) {
      var pn = document.createElement("p");
      pn.className = "preview-note";
      pn.textContent = "Preview build: this form sends nothing.";
      btn.parentNode.insertBefore(pn, btn);
    }
    function fail() {
      if (btn) { btn.disabled = false; btn.textContent = btnText; }
      if (err) {
        err.innerHTML = "We could not send that just now. Please call Rich Thompson, US Sales Manager, at <a href=\"" + (C.phoneHref || "tel:+14406674243") + "\"><b>" + (C.phone || "(440) 667-4243") + "</b></a> and a team member will take your details.";
        err.hidden = false;
        err.focus();
      }
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (err) err.hidden = true;
      if (!validate(form)) {
        var first = form.querySelector("[aria-invalid=true]");
        if (first) first.focus();
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = "Sending\u2026"; }
      var lead = saveLead(formData(form), kind);
      var next = form.getAttribute("data-next") || "thank-you.html";
      if (C.preview) { location.href = next; return; }
      if (!C.formEndpoint) { fail(); return; }
      sendLead(lead).then(function () { location.href = next; }, fail);
    });
  });

  /* 8b. "Request pricing" buttons: tick the form's "Send me dealer pricing" box and jump to the form.
        Works inside the combined review page too (it looks in the button's own page view). */
  $$("[data-request-pricing]").forEach(function (b) {
    b.addEventListener("click", function () {
      var root = b.closest("[data-view]") || document;
      var box = root.querySelector("form[data-dealer-form] input[name=pricing_request]");
      if (!box) return;
      box.checked = true;
      var row = box.closest(".pricing-opt");
      if (row) {
        row.classList.remove("flash");
        void row.offsetWidth;
        row.classList.add("flash");
      }
    });
  });

  /* 9. Thank-you pages: the visitor's first name, the booth card, and the calendar file.
        Takes a root element so a combined review page can run it for whichever page is showing. */
  function renderThanks(root) {
    root = root || document;
    var lead = loadLead();
    if (lead) {
      $$("[data-hello]", root).forEach(function (el) {
        if (lead.first_name) el.textContent = (el.getAttribute("data-hello") || "Thanks") + ", " + lead.first_name + ".";
      });
      var nm = root.querySelector("#pass-name");
      if (nm) {
        var full = [lead.first_name, lead.last_name].filter(Boolean).join(" ");
        if (full) nm.textContent = full;
      }
      var bz = root.querySelector("#pass-biz");
      if (bz && lead.business_name) bz.textContent = lead.business_name;
    }

    /* 10. Calendar file: one event per floor day, built in the browser so it works anywhere */
    var cal = root.querySelector("#cal-link");
    if (cal && C.days && C.days.length) {
      var iso = function (d) { return new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, ""); };
      var stamp = iso(new Date().toISOString());
      var loc = (C.venue || "") + ", " + (C.showAddress1 || "") + ", " + (C.showAddress2 || "");
      var esc = function (t) { return t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,"); };
      var z = function (n) { return (n < 10 ? "0" : "") + n; };
      var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Generation Hot Tubs//Dealer Show 2027//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
      C.days.forEach(function (d) {
        lines.push("BEGIN:VEVENT",
          "UID:ght-pool-spa-show-" + d.date + "@generationhottubs.com",
          "DTSTAMP:" + stamp,
          "DTSTART:" + iso(d.date + "T" + z(d.open) + ":00:00-05:00"),
          "DTEND:" + iso(d.date + "T" + z(d.close) + ":00:00-05:00"),
          "SUMMARY:" + esc("The Pool & Spa Show: Generation Hot Tubs, Booth " + (C.booth || "")),
          "LOCATION:" + esc(loc),
          "DESCRIPTION:" + esc("Drop by booth " + (C.booth || "") + " to meet the Generation Hot Tubs team. Floor hours are shown in your calendar's local time. Questions? Call Rich Thompson at " + (C.phone || "")),
          "END:VEVENT");
      });
      lines.push("END:VCALENDAR");
      cal.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n") + "\r\n");
      cal.setAttribute("download", "generation-hot-tubs-pool-spa-show-2027.ics");
    }
  }
  renderThanks(document);

  /* 11. Optional tracking: loads only when the value is set in config.js */
  if (C.metaPixelId) {
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", C.metaPixelId);
    window.fbq("track", "PageView");
    if (document.querySelector("[data-pixel-lead]")) window.fbq("track", "Lead");
  }
  if (C.revealScriptUrl) {
    var rs = document.createElement("script");
    rs.async = true; rs.src = C.revealScriptUrl;
    document.head.appendChild(rs);
  }

  window.GHTDealer = { renderThanks: renderThanks, validate: validate, status: showStatus, payload: webhookPayload, load: loadLead };
})();
