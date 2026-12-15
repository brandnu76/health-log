/* EMS session log for the workout tracker. Reads ems.json (committed sessions).
 * Adds an EMS tab. Does not touch the lifting log in localStorage or app.js. */
(function () {
  "use strict";

  var AREA_LABEL = { abs: "Abs", stomach: "Stomach", quads: "Quads", hamstrings: "Hamstrings", thighs: "Thighs", calves: "Calves", glutes: "Glutes", obliques: "Obliques", arms: "Arms", biceps: "Biceps", triceps: "Triceps" };
  var PALETTE = ["#5eead4", "#fbbf24", "#a78bfa", "#f472b6", "#60a5fa", "#fb923c", "#a3e635", "#f87171", "#22d3ee", "#e879f9", "#facc15"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  var data = null;
  var loadFailed = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function intOrNull(v) {
    if (typeof v === "string" && v.trim() === "") return null;
    if (typeof v !== "number" && typeof v !== "string") return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function fmtDate(iso) {
    var d = new Date(iso + "T12:00:00Z");
    if (isNaN(d.getTime())) return iso || "";
    return WEEKDAYS[d.getUTCDay()] + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCDate();
  }

  function shortDate(iso) {
    var d = new Date(iso + "T12:00:00Z");
    if (isNaN(d.getTime())) return iso || "";
    return (d.getUTCMonth() + 1) + "/" + d.getUTCDate();
  }

  function daysBetween(a, b) {
    return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
  }

  function areaLabel(key) {
    return AREA_LABEL[key] || (key.charAt(0).toUpperCase() + key.slice(1));
  }

  function modeGroup(mode, modes) {
    if (mode == null || !Array.isArray(modes)) return "";
    for (var i = 0; i < modes.length; i++) {
      var m = modes[i];
      if (m && mode >= m.from && mode <= m.to) return m.name || "";
    }
    return "";
  }

  function cleanSessions(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (s) {
      return s && typeof s === "object" && typeof s.date === "string" && DATE_RE.test(s.date);
    }).map(function (s) {
      var levels = {};
      if (s.levels && typeof s.levels === "object") {
        Object.keys(s.levels).forEach(function (k) {
          var n = intOrNull(s.levels[k]);
          if (n !== null) levels[k.toLowerCase()] = n;
        });
      }
      return {
        date: s.date,
        minutes: intOrNull(s.minutes),
        mode: intOrNull(s.mode),
        levels: levels,
        note: typeof s.note === "string" ? s.note.trim() : ""
      };
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  function areasIn(sessions) {
    var seen = {};
    sessions.forEach(function (s) { Object.keys(s.levels).forEach(function (k) { seen[k] = true; }); });
    // Keep the order the areas were first logged in.
    return Object.keys(seen);
  }

  function topLevel(s) {
    var vals = Object.keys(s.levels).map(function (k) { return s.levels[k]; });
    return vals.length ? Math.max.apply(null, vals) : null;
  }

  function levelsText(s, areas) {
    var parts = [];
    areas.forEach(function (a) {
      if (s.levels[a] != null) parts.push(areaLabel(a) + " " + s.levels[a]);
    });
    return parts.length ? parts.join(" · ") : "—";
  }

  function modeText(s, modes) {
    if (s.mode == null) return "—";
    var g = modeGroup(s.mode, modes);
    return "Mode " + s.mode + (g ? " (" + g + ")" : "");
  }

  function chartSvg(sessions, areas, maxLevel) {
    if (!sessions.length || !areas.length) return "";
    var W = 340, H = 200, L = 28, R = 10, T = 12, B = 28;
    var max = maxLevel || 19;
    var t0 = Date.parse(sessions[0].date + "T12:00:00Z");
    var t1 = Date.parse(sessions[sessions.length - 1].date + "T12:00:00Z");
    function x(iso) {
      if (t1 === t0) return L + (W - L - R) / 2;
      return L + (Date.parse(iso + "T12:00:00Z") - t0) / (t1 - t0) * (W - L - R);
    }
    function y(v) {
      var c = Math.max(0, Math.min(max, v));
      return T + (1 - c / max) * (H - T - B);
    }
    var svg = '<svg class="ems-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="EMS finishing intensity level by area over time">';
    var ticks = [0, Math.round(max / 2), max];
    ticks.forEach(function (v) {
      svg += '<line class="ems-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"></line>';
      svg += '<text class="ems-tick" x="' + (L - 5) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v + "</text>";
    });
    areas.forEach(function (a, ai) {
      var color = PALETTE[ai % PALETTE.length];
      var pts = [];
      sessions.forEach(function (s) {
        if (s.levels[a] != null) pts.push({ x: x(s.date), y: y(s.levels[a]), v: s.levels[a], d: s.date });
      });
      if (pts.length > 1) {
        svg += '<polyline fill="none" stroke="' + color + '" stroke-width="2" points="' +
          pts.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ") + '"></polyline>';
      }
      pts.forEach(function (p) {
        svg += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4" fill="' + color + '"><title>' +
          esc(areaLabel(a) + " · " + fmtDate(p.d) + " · level " + p.v) + "</title></circle>";
      });
    });
    var labels = sessions.length === 1 ? [sessions[0]] : [sessions[0], sessions[sessions.length - 1]];
    labels.forEach(function (s, i) {
      var anchor = sessions.length === 1 ? "middle" : (i === 0 ? "start" : "end");
      svg += '<text class="ems-tick" x="' + x(s.date).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + anchor + '">' + esc(shortDate(s.date)) + "</text>";
    });
    svg += "</svg>";
    var legend = '<ul class="ems-legend">' + areas.map(function (a, ai) {
      return '<li><span class="ems-swatch" style="background:' + PALETTE[ai % PALETTE.length] + '"></span>' + esc(areaLabel(a)) + "</li>";
    }).join("") + "</ul>";
    return svg + legend;
  }

  function render() {
    var root = document.getElementById("viewEms");
    if (!root) return;
    if (loadFailed || !data) {
      root.innerHTML = '<section class="card card-pad"><h2>EMS sessions</h2><p class="hint">' +
        (loadFailed ? "Could not load ems.json. Check the connection and reload." : "Loading…") + "</p></section>";
      return;
    }
    var exp = data.experiment || {};
    var modes = data.modes;
    var sessions = cleanSessions(data.sessions);
    var areas = areasIn(sessions);
    var html = '<section class="card card-pad">';
    html += "<h2>" + esc(exp.name || "EMS sessions") + "</h2>";
    if (exp.device) html += '<p class="meta-line">' + esc(exp.device) + "</p>";
    if (exp.start) {
      var line = "Day 1 " + fmtDate(exp.start);
      if (exp.midpoint) line += " · midpoint " + fmtDate(exp.midpoint);
      if (exp.end) line += " · final " + fmtDate(exp.end);
      html += '<p class="meta-line">' + esc(line) + "</p>";
    }
    if (exp.schedule) html += '<p class="hint">' + esc(exp.schedule) + "</p>";
    if (exp.modePlan) html += '<p class="hint">' + esc(exp.modePlan) + "</p>";
    var totalMin = 0, anyMin = false;
    sessions.forEach(function (s) { if (s.minutes != null) { totalMin += s.minutes; anyMin = true; } });
    html += '<p class="last-line">' + sessions.length + (sessions.length === 1 ? " session logged" : " sessions logged") +
      (anyMin ? " · " + totalMin + " min total" : "") + "</p>";
    html += "</section>";

    html += '<section class="card card-pad"><h2>Finishing level over time</h2>';
    if (!sessions.length) {
      html += '<p class="hint">No EMS sessions logged yet.</p>';
    } else {
      html += chartSvg(sessions, areas, intOrNull(data.maxLevel) || 19);
      html += '<div class="ems-table-wrap"><table class="ems-table"><thead><tr><th>Area</th><th>First</th><th>Latest</th><th>Highest</th></tr></thead><tbody>';
      areas.forEach(function (a) {
        var vals = [];
        sessions.forEach(function (s) { if (s.levels[a] != null) vals.push(s.levels[a]); });
        html += "<tr><td>" + esc(areaLabel(a)) + "</td><td>" + vals[0] + "</td><td>" + vals[vals.length - 1] + "</td><td>" + Math.max.apply(null, vals) + "</td></tr>";
      });
      html += "</tbody></table></div>";
      if (sessions.length < 2) html += '<p class="hint">The trend line starts once a second session is logged.</p>';
    }
    html += "</section>";

    html += '<section class="card card-pad"><h2>Sessions</h2>';
    if (!sessions.length) html += '<p class="hint">No EMS sessions logged yet.</p>';
    sessions.slice().reverse().forEach(function (s) {
      var dayN = exp.start && DATE_RE.test(exp.start) ? daysBetween(exp.start, s.date) + 1 : null;
      var title = fmtDate(s.date) + (dayN != null && dayN >= 1 ? " · Day " + dayN : "");
      html += '<details class="session" open><summary>' + esc(title) + " · " + esc(modeText(s, modes)) +
        (s.minutes != null ? " · " + s.minutes + " min" : "") + "</summary>";
      html += "<ul>";
      areas.forEach(function (a) {
        if (s.levels[a] != null) html += "<li>" + esc(areaLabel(a)) + ": level " + s.levels[a] + "</li>";
      });
      if (!Object.keys(s.levels).length) html += "<li>No levels recorded.</li>";
      html += "</ul>";
      if (s.note) html += '<p class="hint">' + esc(s.note) + "</p>";
      html += "</details>";
    });
    html += '<p class="hint">Sessions are logged in the repo (docs/workouts/ems.json), not on this phone.</p>';
    html += "</section>";
    root.innerHTML = html;
  }

  function setTabCurrent(id, on) {
    var el = document.getElementById(id);
    if (!el) return;
    if (on) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  }

  function showEms() {
    ["viewToday", "viewHistory", "viewSettings"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    var ems = document.getElementById("viewEms");
    if (ems) ems.hidden = false;
    ["tabToday", "tabHistory", "tabSettings"].forEach(function (id) { setTabCurrent(id, false); });
    setTabCurrent("tabEms", true);
    if (location.hash !== "#ems" && history.replaceState) history.replaceState(null, "", location.pathname + location.search + "#ems");
    render();
  }

  function hideEms() {
    var ems = document.getElementById("viewEms");
    if (ems) ems.hidden = true;
    setTabCurrent("tabEms", false);
  }

  function wire() {
    var tab = document.getElementById("tabEms");
    if (tab) tab.addEventListener("click", showEms);
    ["tabToday", "tabHistory", "tabSettings"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", hideEms);
    });
    // Opening a past lifting session from History switches to Today.
    var hist = document.getElementById("viewHistory");
    if (hist) hist.addEventListener("click", function (e) {
      var n = e.target;
      while (n && n !== hist) {
        if (n.getAttribute && n.getAttribute("data-action") === "open") { hideEms(); return; }
        n = n.parentNode;
      }
    });
    window.addEventListener("hashchange", function () {
      if (location.hash === "#ems") showEms();
      else hideEms();
    });
  }

  function boot() {
    wire();
    fetch("./ems.json", { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) { data = json; loadFailed = false; })
      .catch(function () { loadFailed = true; })
      .then(function () {
        if (location.hash === "#ems") showEms();
        else render();
      });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { cleanSessions: cleanSessions, areasIn: areasIn, modeGroup: modeGroup, topLevel: topLevel, levelsText: levelsText };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }
})();
