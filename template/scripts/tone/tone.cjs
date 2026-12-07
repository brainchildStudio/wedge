/* Tone engine: analyze(text, kind) and applyFixes. Plain functions, no UI. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('./rules.cjs') : root.TONE_RULES;
  var RULES = R.RULES;

  var CLASS_LABEL = {
    en: { haeyo: 'polite (해요)', hapsyo: 'formal (합니다)', handa: 'plain (한다)', nf: 'noun form' },
    ko: { haeyo: '해요체', hapsyo: '합니다체', handa: '한다체', nf: '명사형' }
  };

  /* ---------- engine ---------- */
  function analyze(text, kind, off) {
    off = off || {};
    var raw = String(text).replace(/\r\n?/g, '\n').split('\n');
    var lines = [], gid = 0, groups = {};
    raw.forEach(function (ln, i) {
      if (!ln.trim()) { gid++; lines.push({ i: i, text: ln, blank: true, group: -1, hits: [] }); return; }
      var hits = [];
      RULES.forEach(function (r) {
        if (off[r.id] || r.scope === 'set' || r.kinds.indexOf(kind) < 0) return;
        r.find(ln, kind).forEach(function (h) {
          hits.push({ rule: r.id, sev: r.sev, s: h.s, e: h.e, rep: h.rep, why: h.why || null });
        });
      });
      lines.push({ i: i, text: ln, blank: false, group: gid, hits: hits });
      (groups[gid] = groups[gid] || { lines: [], counts: {}, major: null, mixed: false }).lines.push(lines.length - 1);
    });

    /* block-level: mixed endings */
    var mix = RULES.filter(function (r) { return r.id === 'ending-mix'; })[0];
    if (mix && !off[mix.id] && mix.kinds.indexOf(kind) >= 0) {
      Object.keys(groups).forEach(function (g) {
        var G = groups[g], marks = [];
        G.lines.forEach(function (li) {
          R.sentences(lines[li].text).forEach(function (s) {
            var c = R.classify(s.text);
            if (!c) return;
            G.counts[c] = (G.counts[c] || 0) + 1;
            var sp = R.endSpan(s);
            marks.push({ li: li, c: c, s: sp.s, e: sp.e });
          });
        });
        var keys = Object.keys(G.counts);
        if (keys.length < 2) return;
        keys.sort(function (a, b) { return G.counts[b] - G.counts[a]; });
        G.major = keys[0]; G.mixed = true;
        marks.forEach(function (m) {
          lines[m.li].hits.push({ rule: 'ending-mix', sev: mix.sev, s: m.s, e: m.e, rep: null, endClass: m.c, why: null });
        });
      });
    }

    /* order, then choose which fixes can apply together (no overlap) */
    var issues = 0, fixable = 0;
    lines.forEach(function (L) {
      L.hits.sort(function (a, b) { return a.s - b.s || (b.e - b.s) - (a.e - a.s); });
      var end = -1;
      L.hits.forEach(function (h) {
        h.applied = false;
        if (h.rep !== null && h.rep !== undefined && h.s >= end && L.text.slice(h.s, h.e) !== h.rep) { h.applied = true; end = h.e; fixable++; }
        issues++;
      });
    });
    return { lines: lines, groups: groups, issues: issues, fixable: fixable };
  }

  function fixLine(L) {
    var s = L.text;
    L.hits.filter(function (h) { return h.applied; }).sort(function (a, b) { return b.s - a.s; })
      .forEach(function (h) { s = s.slice(0, h.s) + h.rep + s.slice(h.e); });
    return s;
  }
  function applyFixes(res) {
    return res.lines.map(function (L) { return L.blank ? L.text : fixLine(L); }).join('\n');
  }

  var api = { analyze: analyze, applyFixes: applyFixes, fixLine: fixLine, CLASS_LABEL: CLASS_LABEL };
  module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
