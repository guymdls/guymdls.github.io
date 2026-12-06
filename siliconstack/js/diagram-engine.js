/* =====================================================================
   ATLAS DIAGRAM ENGINE — animated block diagrams / flowcharts
   Classic script (no modules). Works on file:// and http://.

   window.ATLAS_DIAGRAM_ENGINE = {
     mount(hostEl, id | diagramObject, opts) -> handle,
     has(id), lint(id | diagramObject) -> [issues], version
   }
   opts = { autoplay:false, speed:1, step:0, showCaption:true, controls:true,
            showTitle:'auto', fit:'auto'|'fill'|'width',
            onStep:fn(i, step), onNodeClick:fn(nodeId), onPlayState:fn(bool) }
   handle = { play, pause, toggle, isPlaying, next, prev, goTo, getStep,
              getSteps, setSpeed, getSpeed, stepCount, issues, refresh, destroy }
   ===================================================================== */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var FONT = '"IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var MONO = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  var STEP_MS = 6000;
  var INK = '#0F172A', SUBINK = '#475569', MUTED = '#64748B';
  var DIM_NODE = 0.25, DIM_EDGE = 0.14, DIM_GROUP = 0.5, DIM_NOTE = 0.35;
  var ARROW = 8; // arrow length in user units
  var uidSeq = 0;

  /* ------------------------------------------------------------ utils */
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function hel(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function hexRgb(hex) {
    hex = String(hex || '#64748B').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex.slice(0, 6), 16);
    if (isNaN(n)) n = 0x64748B;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) { var c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function shade(hex, f) { // f<0 darken, f>0 lighten
    var c = hexRgb(hex), o = [];
    for (var i = 0; i < 3; i++) o.push(Math.round(f < 0 ? c[i] * (1 + f) : c[i] + (255 - c[i]) * f));
    return 'rgb(' + o.join(',') + ')';
  }
  function colorKey(hex) { return String(hex || 'x').replace(/[^a-zA-Z0-9]/g, ''); }
  function pt(p) { return Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y]; }
  function r1(v) { return Math.round(v * 10) / 10; }

  var mctx = null;
  function textW(str, size, weight, mono) {
    if (!mctx) { var c = document.createElement('canvas'); mctx = c.getContext('2d'); }
    mctx.font = (weight || 400) + ' ' + size + 'px ' + (mono ? MONO : FONT);
    return mctx.measureText(String(str)).width;
  }
  // greedy word wrap; returns { lines, overflow }
  function wrap(str, maxW, size, weight, mono, maxLines) {
    str = String(str == null ? '' : str);
    if (!str) return { lines: [], overflow: false };
    var words = str.split(/\s+/), lines = [], cur = '', overflow = false;
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (textW(t, size, weight, mono) <= maxW || !cur) cur = t;
      else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      overflow = true;
      var last = lines.slice(maxLines - 1).join(' ');
      lines = lines.slice(0, maxLines - 1);
      while (last.length > 1 && textW(last + '…', size, weight, mono) > maxW) last = last.slice(0, -1);
      lines.push(last.replace(/\s+$/, '') + '…');
    }
    for (var j = 0; j < lines.length; j++) if (textW(lines[j], size, weight, mono) > maxW + 0.5) overflow = true;
    return { lines: lines, overflow: overflow };
  }
  function easeInOut(t) { return 0.5 - 0.5 * Math.cos(Math.PI * t); }

  /* --------------------------------------------------------- styles */
  function injectCss() {
    if (document.getElementById('adg-styles')) return;
    var s = document.createElement('style');
    s.id = 'adg-styles';
    s.textContent = [
      '.adg-root{position:relative;width:100%;display:flex;flex-direction:column;background:#F8FAFC;font-family:' + FONT + ';color:' + INK + ';box-sizing:border-box;overflow:hidden}',
      '.adg-root.adg-fill{height:100%}',
      '.adg-svgwrap{position:relative;width:100%}',
      '.adg-fill .adg-svgwrap{flex:1 1 auto;min-height:0}',
      '.adg-svgwrap>svg{display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none}',
      '.adg-fill .adg-svgwrap>svg{position:absolute;left:0;top:0;height:100%}',
      '.adg-node,.adg-edge,.adg-elabel,.adg-group,.adg-note,.adg-legend{transition:opacity .3s ease}',
      '.adg-node .adg-outline{transition:stroke-width .3s ease}',
      '.adg-node.adg-on .adg-outline{stroke-width:2.4}',
      '.adg-edge path.adg-line{transition:stroke-width .3s ease}',
      '.adg-edge.adg-on path.adg-line{stroke-width:2.4}',
      '.adg-clickable .adg-node{cursor:pointer}',
      '.adg-cap{flex:0 0 auto;position:relative;background:#FFFFFF;border-top:1px solid #E2E8F0;padding:10px 16px 12px;box-sizing:border-box}',
      '.adg-cap-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.adg-chip{font:600 11px/1 ' + MONO + ';letter-spacing:.07em;color:#fff;background:' + INK + ';padding:5px 8px;border-radius:5px;white-space:nowrap}',
      '.adg-cap-title{flex:1 1 220px;min-width:0;font-weight:600;font-size:15.5px;line-height:1.3;color:' + INK + '}',
      '.adg-cap-text{margin-top:6px;font-size:14.5px;line-height:1.5;color:#334155;min-height:3em}',
      '.adg-ctrls{display:flex;align-items:center;gap:4px;flex:0 0 auto}',
      '.adg-sep{width:1px;height:18px;background:#E2E8F0;margin:0 4px}',
      '.adg-btn{font:500 12px/1 ' + MONO + ';height:26px;min-width:28px;padding:0 7px;border:1px solid #CBD5E1;background:#fff;color:' + INK + ';border-radius:6px;cursor:pointer}',
      '.adg-btn:hover{border-color:#94A3B8;background:#F1F5F9}',
      '.adg-btn.adg-active{background:' + INK + ';border-color:' + INK + ';color:#fff}',
      '.adg-pips{display:flex;gap:5px;align-items:center;margin-right:4px}',
      '.adg-pip{width:8px;height:8px;border-radius:50%;border:0;padding:0;background:#CBD5E1;cursor:pointer}',
      '.adg-pip.adg-active{background:' + INK + ';transform:scale(1.25)}',
      '.adg-prog{position:absolute;left:0;top:-1px;height:2px;width:0;background:' + INK + ';opacity:.7}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  }

  /* -------------------------------------------------------- geometry */
  var DIRS = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
  function isH(side) { return side === 'left' || side === 'right'; }

  function nodeBox(n) {
    var ext = n.shape === 'stack' ? 8 : 0;
    return { x: n.x, y: n.y, w: n.w + ext, h: n.h + ext };
  }
  function anchor(n, side, at) {
    var b = nodeBox(n);
    if (at == null) at = 0.5;
    if (n.shape === 'stack') { // anchor on the front card
      if (side === 'left') return [n.x, n.y + n.h * at];
      if (side === 'top') return [n.x + n.w * at, n.y];
      if (side === 'right') return [n.x + n.w + 8, n.y + 8 + n.h * at];
      return [n.x + 8 + n.w * at, n.y + n.h + 8];
    }
    if (side === 'left') return [b.x, b.y + b.h * at];
    if (side === 'right') return [b.x + b.w, b.y + b.h * at];
    if (side === 'top') return [b.x + b.w * at, b.y];
    return [b.x + b.w * at, b.y + b.h];
  }
  function autoSides(a, b) {
    var A = nodeBox(a), B = nodeBox(b);
    var gx = Math.max(B.x - (A.x + A.w), A.x - (B.x + B.w));
    var gy = Math.max(B.y - (A.y + A.h), A.y - (B.y + B.h));
    if (gx >= gy) return B.x + B.w / 2 >= A.x + A.w / 2 ? ['right', 'left'] : ['left', 'right'];
    return B.y + B.h / 2 >= A.y + A.h / 2 ? ['bottom', 'top'] : ['top', 'bottom'];
  }
  function opposite(s) { return { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[s]; }

  function simplify(pts) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = out[out.length - 1];
      if (q && Math.abs(q[0] - p[0]) < 0.01 && Math.abs(q[1] - p[1]) < 0.01) continue;
      out.push(p);
    }
    var res = [];
    for (var j = 0; j < out.length; j++) {
      if (res.length >= 2) {
        var a = res[res.length - 2], b = res[res.length - 1], c = out[j];
        var col = (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(b[0] - c[0]) < 0.01) ||
                  (Math.abs(a[1] - b[1]) < 0.01 && Math.abs(b[1] - c[1]) < 0.01);
        if (col) { res[res.length - 1] = c; continue; }
      }
      res.push(out[j]);
    }
    return res;
  }

  // Compute an orthogonal route for an edge. Returns { pts, fromSide, toSide }
  function routeEdge(e, nodeMap) {
    var a = nodeMap[e.from], b = nodeMap[e.to];
    if (!a || !b) return null;
    var via = (e.via || []).map(pt);
    var sides = autoSides(a, b);
    var fs = e.fromSide, ts = e.toSide;
    if (!fs && !ts) {
      if (via.length) {
        var fv = { x: via[0][0], y: via[0][1], w: 0, h: 0 }, lv = { x: via[via.length - 1][0], y: via[via.length - 1][1], w: 0, h: 0 };
        fs = autoSides(a, fv)[0]; ts = autoSides(lv, b)[1];
      } else { fs = sides[0]; ts = sides[1]; }
    } else if (!fs) fs = via.length ? opposite(ts) : (isH(ts) ? (nodeBox(b).x > nodeBox(a).x ? 'right' : 'left') : (nodeBox(b).y > nodeBox(a).y ? 'bottom' : 'top'));
    else if (!ts) ts = via.length ? opposite(fs) : (isH(fs) ? (nodeBox(b).x > nodeBox(a).x ? 'left' : 'right') : (nodeBox(b).y > nodeBox(a).y ? 'top' : 'bottom'));

    var fa = e.fromAt, ta = e.toAt;
    // straight-line alignment when boxes overlap on the cross axis
    var rectish = function (n) { return n.shape !== 'diamond' && n.shape !== 'pill'; };
    if (!via.length && fa == null && ta == null && rectish(a) && rectish(b)) {
      var A = nodeBox(a), B = nodeBox(b);
      if (isH(fs) && isH(ts) && fs === opposite(ts)) {
        var lo = Math.max(A.y, B.y), hi = Math.min(A.y + A.h, B.y + B.h);
        if (hi - lo >= 14) { var my = (lo + hi) / 2; fa = (my - A.y) / A.h; ta = (my - B.y) / B.h; }
      } else if (!isH(fs) && !isH(ts) && fs === opposite(ts)) {
        var lo2 = Math.max(A.x, B.x), hi2 = Math.min(A.x + A.w, B.x + B.w);
        if (hi2 - lo2 >= 14) { var mx = (lo2 + hi2) / 2; fa = (mx - A.x) / A.w; ta = (mx - B.x) / B.w; }
      }
    }
    var S = anchor(a, fs, fa), E = anchor(b, ts, ta);
    var dS = DIRS[fs], dE = DIRS[ts], pts;
    if (via.length) {
      var seq = [S].concat(via).concat([E]);
      pts = [S];
      var prevH = isH(fs);
      for (var i = 1; i < seq.length; i++) {
        var P = seq[i - 1], Q = seq[i];
        if (Math.abs(P[0] - Q[0]) > 0.01 && Math.abs(P[1] - Q[1]) > 0.01) {
          var hFirst;
          if (i === seq.length - 1) hFirst = !isH(ts);       // must enter along ts axis
          else if (i === 1) hFirst = isH(fs);
          else hFirst = !prevH;
          var C = hFirst ? [Q[0], P[1]] : [P[0], Q[1]];
          pts.push(C);
          prevH = !hFirst;
        } else prevH = Math.abs(P[1] - Q[1]) < 0.01;
        pts.push(Q);
      }
    } else {
      var ST = 18;
      var S2 = [S[0] + dS[0] * ST, S[1] + dS[1] * ST], E2 = [E[0] + dE[0] * ST, E[1] + dE[1] * ST];
      if (isH(fs) && isH(ts)) {
        if (fs === ts) {
          var X = fs === 'right' ? Math.max(S2[0], E2[0]) : Math.min(S2[0], E2[0]);
          pts = [S, [X, S[1]], [X, E[1]], E];
        } else if ((E[0] - S[0]) * dS[0] > 2 * 0) {
          var mx2 = e.midX != null ? e.midX : (S[0] + E[0]) / 2;
          pts = [S, [mx2, S[1]], [mx2, E[1]], E];
        } else {
          var my2 = e.midY != null ? e.midY : (S[1] + E[1]) / 2;
          pts = [S, S2, [S2[0], my2], [E2[0], my2], E2, E];
        }
      } else if (!isH(fs) && !isH(ts)) {
        if (fs === ts) {
          var Y = fs === 'bottom' ? Math.max(S2[1], E2[1]) : Math.min(S2[1], E2[1]);
          pts = [S, [S[0], Y], [E[0], Y], E];
        } else if ((E[1] - S[1]) * dS[1] > 0) {
          var my3 = e.midY != null ? e.midY : (S[1] + E[1]) / 2;
          pts = [S, [S[0], my3], [E[0], my3], E];
        } else {
          var mx3 = e.midX != null ? e.midX : (S[0] + E[0]) / 2;
          pts = [S, S2, [mx3, S2[1]], [mx3, E2[1]], E2, E];
        }
      } else if (isH(fs)) { // horizontal out, vertical in
        if ((E[0] - S[0]) * dS[0] >= 0 && (E[1] - S[1]) * -dE[1] >= 0) pts = [S, [E[0], S[1]], E];
        else pts = [S, S2, [S2[0], E2[1]], E2, E];
      } else {              // vertical out, horizontal in
        if ((E[1] - S[1]) * dS[1] >= 0 && (E[0] - S[0]) * -dE[0] >= 0) pts = [S, [S[0], E[1]], E];
        else pts = [S, S2, [E2[0], S2[1]], E2, E];
      }
    }
    return { pts: simplify(pts), fromSide: fs, toSide: ts };
  }

  function polyLen(pts) {
    var L = 0, cum = [0];
    for (var i = 1; i < pts.length; i++) { L += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); cum.push(L); }
    return { len: L, cum: cum };
  }
  function pointAt(pts, cum, d) {
    for (var i = 1; i < pts.length; i++) {
      if (d <= cum[i] || i === pts.length - 1) {
        var seg = cum[i] - cum[i - 1] || 1, t = Math.max(0, Math.min(1, (d - cum[i - 1]) / seg));
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
      }
    }
    return pts[0];
  }
  function shorten(pts, startBy, endBy) {
    var p = pts.map(function (q) { return [q[0], q[1]]; });
    function cut(i, j, by) {
      var dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1], L = Math.abs(dx) + Math.abs(dy);
      if (L < by + 4) by = Math.max(0, L - 4);
      if (L > 0) { p[i][0] += dx / L * by; p[i][1] += dy / L * by; }
    }
    if (endBy) cut(p.length - 1, p.length - 2, endBy);
    if (startBy) cut(0, 1, startBy);
    return p;
  }
  function roundedPath(pts, r) {
    if (pts.length < 2) return '';
    var d = 'M' + r1(pts[0][0]) + ',' + r1(pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) {
      var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      var l1 = Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1]);
      var l2 = Math.abs(p2[0] - p1[0]) + Math.abs(p2[1] - p1[1]);
      var rr = Math.min(r, l1 / 2, l2 / 2);
      var a = [p1[0] - Math.sign(p1[0] - p0[0]) * rr, p1[1] - Math.sign(p1[1] - p0[1]) * rr];
      var b = [p1[0] + Math.sign(p2[0] - p1[0]) * rr, p1[1] + Math.sign(p2[1] - p1[1]) * rr];
      d += ' L' + r1(a[0]) + ',' + r1(a[1]) + ' Q' + r1(p1[0]) + ',' + r1(p1[1]) + ' ' + r1(b[0]) + ',' + r1(b[1]);
    }
    var l = pts[pts.length - 1];
    return d + ' L' + r1(l[0]) + ',' + r1(l[1]);
  }
  function labelPos(e, pts) {
    var pl = polyLen(pts), p;
    if (e.labelAt != null) p = pointAt(pts, pl.cum, pl.len * e.labelAt);
    else {
      var best = 1, bl = -1;
      for (var i = 1; i < pts.length; i++) { var l = pl.cum[i] - pl.cum[i - 1]; if (l > bl + 0.5) { bl = l; best = i; } }
      p = [(pts[best - 1][0] + pts[best][0]) / 2, (pts[best - 1][1] + pts[best][1]) / 2];
    }
    return [p[0] + (e.labelDx || 0), p[1] + (e.labelDy || 0)];
  }

  /* ----------------------------------------------------------- lint */
  function segHitsRect(a, b, R) {
    var x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]), y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]);
    return x2 > R.x && x1 < R.x + R.w && y2 > R.y && y1 < R.y + R.h;
  }
  function rectsOverlap(A, B, gap) {
    gap = gap || 0;
    return A.x < B.x + B.w + gap && B.x < A.x + A.w + gap && A.y < B.y + B.h + gap && B.y < A.y + A.h + gap;
  }
  function lint(d) {
    if (typeof d === 'string') d = (window.ATLAS_DIAGRAMS || {})[d];
    var out = [];
    if (!d) return ['diagram not found'];
    var nodes = d.nodes || [], edges = d.edges || [], steps = d.steps || [];
    var W = d.width || 1000, H = d.height || 560, nodeMap = {}, edgeMap = {};
    if (nodes.length > 14) out.push('more than 14 nodes (' + nodes.length + ')');
    if (steps.length < 5 || steps.length > 9) out.push('steps: ' + (steps.length - 1) + ' (want 4–8 + overview)');
    nodes.forEach(function (n) {
      if (nodeMap[n.id]) out.push('duplicate node id ' + n.id);
      nodeMap[n.id] = n;
      if ((n.label || '').length > 28) out.push('label > 28 chars: ' + n.id);
      if ((n.sub || '').length > 44) out.push('sub > 44 chars: ' + n.id);
      var b = nodeBox(n);
      if (b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > H) out.push('node outside canvas: ' + n.id);
    });
    for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
      if (rectsOverlap(nodeBox(nodes[i]), nodeBox(nodes[j]), 15.5)) out.push('nodes closer than 16u: ' + nodes[i].id + ' / ' + nodes[j].id);
    }
    var labelRects = [];
    edges.forEach(function (e) {
      if (edgeMap[e.id]) out.push('duplicate edge id ' + e.id);
      edgeMap[e.id] = e;
      if (!nodeMap[e.from] || !nodeMap[e.to]) { out.push('edge ' + e.id + ' references unknown node'); return; }
      var r = routeEdge(e, nodeMap);
      nodes.forEach(function (n) {
        var b = nodeBox(n), shrink = (n.id === e.from || n.id === e.to) ? 3 : -2;
        var R = { x: b.x + shrink, y: b.y + shrink, w: b.w - 2 * shrink, h: b.h - 2 * shrink };
        for (var k = 1; k < r.pts.length; k++) {
          // own endpoints: skip first / last segment stubs touching the anchor
          if ((n.id === e.from && k === 1) || (n.id === e.to && k === r.pts.length - 1)) continue;
          if (segHitsRect(r.pts[k - 1], r.pts[k], R)) { out.push('edge ' + e.id + ' crosses node ' + n.id); break; }
        }
      });
      if (e.label) {
        var p = labelPos(e, r.pts), w = textW(e.label, 11, 600, false) + 14;
        var LR = { x: p[0] - w / 2, y: p[1] - 9, w: w, h: 18, id: e.id };
        nodes.forEach(function (n) { if (rectsOverlap(LR, nodeBox(n), 0)) out.push('edge label "' + e.label + '" overlaps node ' + n.id); });
        labelRects.forEach(function (o) { if (rectsOverlap(LR, o, 2)) out.push('edge labels overlap: ' + o.id + ' / ' + e.id); });
        labelRects.push(LR);
      }
    });
    steps.forEach(function (s, si) {
      (s.nodes || []).forEach(function (id) { if (!nodeMap[id]) out.push('step ' + si + ' unknown node ' + id); });
      (s.edges || []).forEach(function (id) { if (!edgeMap[id]) out.push('step ' + si + ' unknown edge ' + id); });
      if (si > 0 && (s.text || '').length > 260) out.push('step ' + si + ' text long (' + s.text.length + ' chars)');
    });
    return out;
  }

  /* ---------------------------------------------------------- mount */
  function mount(host, id, opts) {
    opts = opts || {};
    var d = typeof id === 'string' ? (window.ATLAS_DIAGRAMS || {})[id] : id;
    if (!host) throw new Error('ATLAS_DIAGRAM_ENGINE.mount: no host');
    injectCss();
    var uid = 'adg' + (++uidSeq);
    host.innerHTML = '';
    if (!d) {
      var miss = hel('div', 'adg-root', host);
      miss.style.padding = '24px'; miss.textContent = 'Diagram "' + id + '" not found.';
      return { play: noop, pause: noop, toggle: noop, isPlaying: function () { return false; }, next: noop, prev: noop, goTo: noop,
        getStep: function () { return 0; }, getSteps: function () { return []; }, setSpeed: noop, getSpeed: function () { return 1; },
        stepCount: 0, issues: function () { return ['not found']; }, refresh: noop, destroy: function () { host.innerHTML = ''; } };
    }
    var W = d.width || 1000, H = d.height || 560;
    var steps = (d.steps && d.steps.length) ? d.steps : [{ title: 'Overview', text: d.subtitle || '', nodes: [], edges: [] }];
    var speed = opts.speed || 1, playing = false, cur = 0, elapsed = 0, clock = 0;
    var raf = 0, last = 0, visible = true, destroyed = false, io = null;
    var renderIssues = [];

    var fit = opts.fit || 'auto';
    if (fit === 'auto') fit = host.clientHeight > 60 ? 'fill' : 'width';
    var root = hel('div', 'adg-root' + (fit === 'fill' ? ' adg-fill' : '') + (opts.onNodeClick !== false ? ' adg-clickable' : ''), host);
    var wrapEl = hel('div', 'adg-svgwrap', root);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': d.title || id }, wrapEl);
    if (fit !== 'fill') svg.style.aspectRatio = W + ' / ' + H;

    var defs, layers = {}, nodeEls = {}, edgeEls = {}, groupEls = [], noteEls = [], legendEl = null;
    var nodeMap = {}, edgeMap = {}, routes = {}, activeEdges = [], markerCache = {}, glowCache = {};

    function marker(color) {
      var k = colorKey(color);
      if (markerCache[k]) return markerCache[k];
      var mid = uid + '-arr-' + k;
      var m = el('marker', { id: mid, viewBox: '0 0 10 10', refX: 1, refY: 5, markerWidth: ARROW + 1, markerHeight: ARROW + 1,
        markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M0,0.6 L10,5 L0,9.4 L2.2,5 z', fill: color }, m);
      markerCache[k] = 'url(#' + mid + ')';
      return markerCache[k];
    }
    function glow(color) {
      var k = colorKey(color);
      if (glowCache[k]) return glowCache[k];
      var fid = uid + '-glow-' + k;
      var f = el('filter', { id: fid, x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs);
      el('feGaussianBlur', { 'in': 'SourceAlpha', stdDeviation: 6, result: 'b' }, f);
      el('feFlood', { 'flood-color': color, 'flood-opacity': 0.5 }, f);
      el('feComposite', { in2: 'b', operator: 'in', result: 'g' }, f);
      var mg = el('feMerge', null, f);
      el('feMergeNode', { 'in': 'g' }, mg);
      el('feMergeNode', { 'in': 'SourceGraphic' }, mg);
      glowCache[k] = 'url(#' + fid + ')';
      return glowCache[k];
    }

    function txt(parent, x, y, str, size, weight, fill, anchorPos, mono, extra) {
      var t = el('text', { x: r1(x), y: r1(y), 'font-size': size, 'font-weight': weight || 400, fill: fill || INK,
        'text-anchor': anchorPos || 'middle', 'font-family': mono ? MONO : FONT }, parent);
      if (extra) for (var k in extra) t.setAttribute(k, extra[k]);
      t.textContent = str;
      return t;
    }

    /* ---- render ---- */
    function render() {
      svg.innerHTML = '';
      renderIssues = [];
      markerCache = {}; glowCache = {};
      nodeEls = {}; edgeEls = {}; groupEls = []; noteEls = []; routes = {}; nodeMap = {}; edgeMap = {};
      defs = el('defs', null, svg);
      var pat = el('pattern', { id: uid + '-dots', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, defs);
      el('circle', { cx: 10, cy: 10, r: 0.9, fill: '#CBD5E1' }, pat);
      el('rect', { x: 0, y: 0, width: W, height: H, fill: '#F8FAFC' }, svg);
      el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#' + uid + '-dots)', opacity: 0.75 }, svg);
      ['groups', 'title', 'notes', 'edges', 'dots', 'nodes', 'labels', 'legend'].forEach(function (k) { layers[k] = el('g', { 'class': 'adg-l-' + k }, svg); });
      (d.nodes || []).forEach(function (n) { nodeMap[n.id] = n; });
      (d.edges || []).forEach(function (e) { edgeMap[e.id] = e; });

      drawTitle();
      (d.groups || []).forEach(drawGroup);
      (d.notes || []).forEach(drawNote);
      (d.edges || []).forEach(drawEdge);
      (d.nodes || []).forEach(drawNode);
      drawLegend();
      applyStep(cur, true);
    }

    function drawTitle() {
      var show = opts.showTitle;
      if (show === undefined || show === 'auto') {
        show = !!d.title;
        var items = (d.nodes || []).concat(d.groups || []);
        for (var i = 0; i < items.length; i++) if (items[i].y < 44) { show = false; break; }
        (d.notes || []).forEach(function (n) { if (n.y < 44) show = false; });
      }
      if (!show || !d.title) return;
      var g = layers.title;
      txt(g, 24, 30, d.title, 16, 600, INK, 'start');
      if (d.subtitle) {
        var tw = textW(d.title, 16, 600);
        txt(g, 24 + tw + 12, 30, d.subtitle, 12, 400, MUTED, 'start');
      }
    }

    function drawGroup(gp) {
      var c = gp.color || '#64748B';
      var g = el('g', { 'class': 'adg-group' }, layers.groups);
      el('rect', { x: gp.x, y: gp.y, width: gp.w, height: gp.h, rx: gp.r != null ? gp.r : 12,
        fill: gp.fill || rgba(c, gp.alpha != null ? gp.alpha : 0.055), stroke: rgba(c, 0.32), 'stroke-width': 1,
        'stroke-dasharray': gp.dashed ? '5 4' : null }, g);
      if (gp.label) {
        var lbl = String(gp.label).toUpperCase();
        if (gp.labelSide === 'left') {
          var cx = gp.x + 14, cy = gp.y + gp.h / 2;
          txt(g, cx, cy, lbl, 10.5, 600, shade(c, -0.15), 'middle', true,
            { transform: 'rotate(-90 ' + r1(cx) + ' ' + r1(cy) + ')', 'dominant-baseline': 'central', 'letter-spacing': '0.08em' });
        } else if (gp.labelSide === 'right') {
          txt(g, gp.x + gp.w - 12, gp.y + 16, lbl, 10.5, 600, shade(c, -0.15), 'end', true, { 'letter-spacing': '0.08em' });
        } else {
          txt(g, gp.x + 12, gp.y + 16, lbl, 10.5, 600, shade(c, -0.15), 'start', true, { 'letter-spacing': '0.08em' });
        }
      }
      groupEls.push({ g: g, data: gp });
    }

    function drawNote(nt, idx) {
      var g = el('g', { 'class': 'adg-note' }, layers.notes);
      var w = nt.w || 240, size = nt.size || 11.5, c = nt.color || '#94A3B8';
      var lines = [];
      String(nt.text || '').split('\n').forEach(function (para) { lines = lines.concat(wrap(para, w - 18, size, 400, false, 6).lines); });
      var lh = size * 1.38, h = lines.length * lh + 14;
      if (nt.box !== false) el('rect', { x: nt.x, y: nt.y, width: w, height: h, rx: 6, fill: 'rgba(255,255,255,0.88)', stroke: c, 'stroke-width': 1, 'stroke-dasharray': '4 3' }, g);
      lines.forEach(function (ln, i) { txt(g, nt.x + 9, nt.y + 7 + size + i * lh - 1, ln, size, 400, nt.ink || SUBINK, 'start'); });
      noteEls.push({ g: g, idx: idx });
    }

    function drawLegend() {
      var lg = d.legend;
      if (!lg) return;
      var items = Array.isArray(lg) ? lg : lg.items || [];
      if (!items.length) return;
      var g = el('g', { 'class': 'adg-legend' }, layers.legend);
      var x = lg.x != null ? lg.x : (d.legendAt ? d.legendAt[0] : 24);
      var y = lg.y != null ? lg.y : (d.legendAt ? d.legendAt[1] : H - 22);
      var vertical = lg.dir === 'col';
      var widths = items.map(function (it) { return 30 + textW(it.label, 11, 500, false) + 18; });
      var totalW = vertical ? Math.max.apply(null, widths) + 8 : widths.reduce(function (a, b) { return a + b; }, 0) + 8;
      var totalH = vertical ? items.length * 20 + 8 : 26;
      if (lg.title) totalH += 18;
      el('rect', { x: x, y: y - 13, width: totalW, height: totalH, rx: 6, fill: 'rgba(255,255,255,0.9)', stroke: '#E2E8F0' }, g);
      var cx = x + 8, cy = y;
      if (lg.title) { txt(g, cx, cy + 1, String(lg.title).toUpperCase(), 10, 600, MUTED, 'start', true, { 'letter-spacing': '0.08em' }); cy += 18; }
      items.forEach(function (it, i) {
        var c = it.color || INK;
        if (it.kind === 'box') el('rect', { x: cx, y: cy - 6, width: 22, height: 12, rx: 3, fill: rgba(c, 0.12), stroke: c, 'stroke-width': 1.3 }, g);
        else el('path', { d: 'M' + cx + ',' + cy + ' H' + (cx + 22), stroke: c, 'stroke-width': 2.4, fill: 'none',
          'stroke-dasharray': it.style === 'dashed' ? '5 4' : (it.style === 'dotted' ? '1.5 3.5' : null), 'stroke-linecap': 'round' }, g);
        txt(g, cx + 30, cy + 4, it.label, 11, 500, '#334155', 'start');
        if (vertical) cy += 20; else cx += widths[i];
      });
      legendEl = g;
    }

    function drawEdge(e) {
      var r = routeEdge(e, nodeMap);
      if (!r) { renderIssues.push('edge ' + e.id + ': unknown node'); return; }
      routes[e.id] = r;
      var c = e.color || '#64748B';
      var g = el('g', { 'class': 'adg-edge', 'data-id': e.id }, layers.edges);
      var noArrow = e.arrow === false;
      var p = shorten(r.pts, (e.bidir && !noArrow) ? ARROW : 0, noArrow ? 0 : ARROW);
      var path = el('path', { 'class': 'adg-line', d: roundedPath(p, 8), fill: 'none', stroke: c, 'stroke-width': e.width || 1.7,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'stroke-dasharray': e.style === 'dashed' ? '6 5' : (e.style === 'dotted' ? '1.5 4' : null) }, g);
      if (!noArrow) path.setAttribute('marker-end', marker(c));
      if (e.bidir && !noArrow) path.setAttribute('marker-start', marker(c));
      var lab = null;
      if (e.label) {
        var lp = labelPos(e, r.pts);
        lab = el('g', { 'class': 'adg-elabel' }, layers.labels);
        var fs = 11, w = textW(e.label, fs, 600, false) + 14;
        el('rect', { x: r1(lp[0] - w / 2), y: r1(lp[1] - 9), width: r1(w), height: 18, rx: 9, fill: '#FFFFFF', stroke: rgba(c, 0.45), 'stroke-width': 1 }, lab);
        txt(lab, lp[0], lp[1] + 3.9, e.label, fs, 600, shade(c, -0.25), 'middle');
      }
      var pl = polyLen(r.pts);
      edgeEls[e.id] = { g: g, label: lab, data: e, pts: r.pts, cum: pl.cum, len: pl.len, color: c, dots: [] };
    }

    function contentBox(n) {
      var x = n.x, y = n.y, w = n.w, h = n.h, s = n.shape || 'rect';
      var accent = n.accent || (s === 'pill' || s === 'diamond' || s === 'note' || s === 'cyl' ? 'none' : 'top');
      if (s === 'pill') return { x: x + Math.min(h / 2, 22), y: y + 5, w: w - 2 * Math.min(h / 2, 22), h: h - 10 };
      if (s === 'diamond') return { x: x + w * 0.2, y: y + h * 0.22, w: w * 0.6, h: h * 0.56 };
      if (s === 'cyl') { var ry = cylRy(n); return { x: x + 10, y: y + 2 * ry + 3, w: w - 20, h: h - 3 * ry - 7 }; }
      var top = accent === 'top' ? 9 : 6, left = accent === 'left' ? 14 : 10;
      return { x: x + left, y: y + top, w: w - left - 10, h: h - top - 6 };
    }
    function cylRy(n) { return Math.max(5, Math.min(11, n.h * 0.13, n.w * 0.12)); }

    function drawShape(g, n, c) {
      var x = n.x, y = n.y, w = n.w, h = n.h, s = n.shape || 'rect';
      var fill = n.fill || '#FFFFFF', sw = 1.5;
      var accent = n.accent || (s === 'pill' || s === 'diamond' || s === 'note' || s === 'cyl' ? 'none' : 'top');
      var outline;
      if (s === 'stack') {
        el('rect', { x: x + 8, y: y + 8, width: w, height: h, rx: 8, fill: '#FFFFFF', stroke: rgba(c, 0.45), 'stroke-width': 1.2 }, g);
        el('rect', { x: x + 4, y: y + 4, width: w, height: h, rx: 8, fill: '#FFFFFF', stroke: rgba(c, 0.7), 'stroke-width': 1.2 }, g);
      }
      if (s === 'chip') {
        var pins = el('g', { stroke: rgba(c, 0.7), 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g);
        var step = 10, k;
        for (k = x + 14; k <= x + w - 14; k += step) {
          el('line', { x1: k, y1: y - 5, x2: k, y2: y - 1 }, pins);
          el('line', { x1: k, y1: y + h + 1, x2: k, y2: y + h + 5 }, pins);
        }
        for (k = y + 12; k <= y + h - 12; k += step) {
          el('line', { x1: x - 5, y1: k, x2: x - 1, y2: k }, pins);
          el('line', { x1: x + w + 1, y1: k, x2: x + w + 5, y2: k }, pins);
        }
      }
      if (s === 'pill') {
        outline = el('rect', { 'class': 'adg-outline', x: x, y: y, width: w, height: h, rx: h / 2, fill: n.fill || rgba(c, 0.09), stroke: c, 'stroke-width': sw }, g);
      } else if (s === 'diamond') {
        outline = el('polygon', { 'class': 'adg-outline', points: [x + w / 2, y, x + w, y + h / 2, x + w / 2, y + h, x, y + h / 2].map(r1).join(' '),
          fill: n.fill || rgba(c, 0.08), stroke: c, 'stroke-width': sw, 'stroke-linejoin': 'round' }, g);
      } else if (s === 'cyl') {
        var ry = cylRy(n);
        outline = el('path', { 'class': 'adg-outline', d: 'M' + x + ',' + (y + ry) + ' A' + w / 2 + ',' + ry + ' 0 0 1 ' + (x + w) + ',' + (y + ry) +
          ' V' + (y + h - ry) + ' A' + w / 2 + ',' + ry + ' 0 0 1 ' + x + ',' + (y + h - ry) + ' Z', fill: fill, stroke: c, 'stroke-width': sw }, g);
        el('ellipse', { cx: x + w / 2, cy: y + ry, rx: w / 2, ry: ry, fill: rgba(c, 0.14), stroke: c, 'stroke-width': sw }, g);
      } else {
        var rx = n.r != null ? n.r : 8;
        outline = el('rect', { 'class': 'adg-outline', x: x, y: y, width: w, height: h, rx: rx, fill: s === 'note' ? (n.fill || '#FFFEF7') : fill, stroke: c, 'stroke-width': sw,
          'stroke-dasharray': s === 'note' ? '5 4' : null }, g);
        if (accent !== 'none') {
          var cid = uid + '-clip-' + n.id.replace(/[^a-zA-Z0-9_-]/g, '_');
          var cp = el('clipPath', { id: cid }, defs);
          el('rect', { x: x, y: y, width: w, height: h, rx: rx }, cp);
          if (accent === 'left') el('rect', { x: x, y: y, width: 5, height: h, fill: c, 'clip-path': 'url(#' + cid + ')' }, g);
          else el('rect', { x: x, y: y, width: w, height: 4.5, fill: c, 'clip-path': 'url(#' + cid + ')' }, g);
        }
        if (s === 'chip') el('circle', { cx: x + 9, cy: y + 13, r: 2.2, fill: rgba(c, 0.55) }, g);
      }
      return outline;
    }

    function drawNode(n) {
      var c = n.color || '#2563EB';
      var g = el('g', { 'class': 'adg-node', 'data-id': n.id }, layers.nodes);
      var sg = el('g', { 'class': 'adg-shape' }, g);
      drawShape(sg, n, c);
      var cb = contentBox(n);
      var align = n.align || 'center';
      var tx = align === 'left' ? cb.x : cb.x + cb.w / 2, ta = align === 'left' ? 'start' : 'middle';
      var LS = n.labelSize || 15.5, SS = n.subSize || 12;
      var fields = n.fields || null, bars = n.bars || null;
      if (n.value != null && !bars) bars = [{ value: n.value, text: n.valueLabel || '' }];
      var fieldsCol = fields && n.fieldsDir === 'col';

      function extraH(scale) {
        var hh = 0;
        if (fields) hh += fieldsCol ? fields.length * (n.fieldH || 21) + (fields.length - 1) * 3 : (n.fieldH || 22);
        if (bars) hh += bars.length * 16 - 2;
        return hh * (scale || 1);
      }
      var scale = 1, lab, sub, total, subLines = n.subLines || 2, tries = 0;
      while (true) {
        var lsz = LS * scale, ssz = SS * scale;
        lab = wrap(n.label || '', cb.w, lsz, 600, false, n.labelLines || 2);
        sub = wrap(n.sub || '', cb.w, ssz, 400, false, subLines);
        var ex = extraH();
        total = lab.lines.length * lsz * 1.2 + (sub.lines.length ? 3 + sub.lines.length * ssz * 1.25 : 0) + (ex ? (lab.lines.length || sub.lines.length ? 8 : 0) + ex : 0);
        if (total <= cb.h + 1 && !lab.overflow && !sub.overflow) break;
        if (tries > 6) { renderIssues.push('text does not fit in node ' + n.id); break; }
        if (subLines > 1 && sub.lines.length > 1 && total > cb.h + 1) subLines = 1; else scale *= 0.94;
        tries++;
      }
      var lsz2 = LS * scale, ssz2 = SS * scale;
      var yy = cb.y + Math.max(0, (cb.h - total) / 2);
      if (n.tag) {
        var tagW = textW(n.tag, 9.5, 600, true) + 10, tgx = n.x + n.w - tagW - 6, tgy = n.y + ((n.accent || 'top') === 'top' && !/pill|diamond|cyl|note/.test(n.shape || '') ? 9 : 6);
        if (n.shape === 'cyl') tgy = n.y + 2 * cylRy(n) + 2;
        el('rect', { x: r1(tgx), y: tgy, width: r1(tagW), height: 15, rx: 3, fill: rgba(c, 0.12) }, g);
        txt(g, tgx + tagW / 2, tgy + 11, n.tag, 9.5, 600, shade(c, -0.3), 'middle', true);
      }
      lab.lines.forEach(function (ln) { yy += lsz2 * 1.2; txt(g, tx, yy - lsz2 * 0.27, ln, lsz2, 600, INK, ta); });
      if (sub.lines.length) {
        yy += 3;
        sub.lines.forEach(function (ln) { yy += ssz2 * 1.25; txt(g, tx, yy - ssz2 * 0.3, ln, ssz2, 400, SUBINK, ta); });
      }
      if (fields || bars) yy += (lab.lines.length || sub.lines.length) ? 8 : 0;
      if (fields) yy = drawFields(g, n, c, fields, cb, yy, fieldsCol);
      if (bars) drawBars(g, n, c, bars, cb, yy);
      nodeEls[n.id] = { g: g, shape: sg, data: n, color: c };
      g.addEventListener('click', function () { onNodeClicked(n.id); });
    }

    function fieldObj(f) { return typeof f === 'string' ? { label: f } : f; }
    function drawFields(g, n, c, fields, cb, yy, col) {
      var fs0 = n.fieldSize || 10.5;
      if (col) {
        var fh = n.fieldH || 21;
        fields.forEach(function (f0) {
          var f = fieldObj(f0), fc = f.color || c;
          el('rect', { x: r1(cb.x), y: r1(yy), width: r1(cb.w), height: fh, rx: 4, fill: rgba(fc, 0.09), stroke: rgba(fc, 0.5), 'stroke-width': 1 }, g);
          var fs = fs0;
          var avail = cb.w - 14 - (f.note ? textW(f.note, fs, 500, true) + 10 : 0);
          while (fs > 8 && textW(f.label, fs, 500, true) > avail) fs -= 0.25;
          if (f.note) {
            txt(g, cb.x + 7, yy + fh / 2 + fs * 0.36, f.label, fs, 500, INK, 'start', true);
            txt(g, cb.x + cb.w - 7, yy + fh / 2 + fs * 0.36, f.note, fs, 400, SUBINK, 'end', true);
          } else txt(g, cb.x + cb.w / 2, yy + fh / 2 + fs * 0.36, f.label, fs, 500, INK, 'middle', true);
          yy += fh + 3;
        });
        return yy - 3;
      }
      var fh2 = n.fieldH || 22, fsz = fs0;
      var objs = fields.map(fieldObj);
      var nat = function (size) { return objs.map(function (f) { return f.w ? null : textW(f.label, size, 500, true) + 10; }); };
      var ws = nat(fsz), sum = 0, nAuto = 0, i;
      for (i = 0; i < ws.length; i++) if (ws[i] != null) { sum += ws[i]; nAuto++; }
      while (sum > cb.w && fsz > 8) { fsz -= 0.25; ws = nat(fsz); sum = 0; for (i = 0; i < ws.length; i++) if (ws[i] != null) sum += ws[i]; }
      if (sum > cb.w + 0.5) renderIssues.push('fields overflow in node ' + n.id);
      var weighted = objs.some(function (f) { return f.w; });
      var widths;
      if (weighted) { var tw = objs.reduce(function (a, f) { return a + (f.w || 1); }, 0); widths = objs.map(function (f) { return cb.w * (f.w || 1) / tw; }); }
      else { var extra = (cb.w - sum) / objs.length; widths = ws.map(function (v) { return v + extra; }); }
      var x = cb.x;
      el('rect', { x: r1(cb.x), y: r1(yy), width: r1(cb.w), height: fh2, rx: 4, fill: rgba(c, 0.06), stroke: rgba(c, 0.55), 'stroke-width': 1 }, g);
      objs.forEach(function (f, k) {
        if (f.color) el('rect', { x: r1(x + 1), y: r1(yy + 1), width: r1(widths[k] - 2), height: fh2 - 2, rx: 3, fill: rgba(f.color, 0.16) }, g);
        if (k > 0) el('line', { x1: r1(x), y1: r1(yy), x2: r1(x), y2: r1(yy + fh2), stroke: rgba(c, 0.55), 'stroke-width': 1 }, g);
        txt(g, x + widths[k] / 2, yy + fh2 / 2 + fsz * 0.36, f.label, fsz, 500, INK, 'middle', true);
        x += widths[k];
      });
      return yy + fh2;
    }
    function drawBars(g, n, c, bars, cb, yy) {
      var keyW = 0, valW = 0;
      bars.forEach(function (b) {
        if (b.label) keyW = Math.max(keyW, textW(b.label, 9.5, 600, true));
        if (b.text) valW = Math.max(valW, textW(b.text, 10.5, 500, true));
      });
      var tx0 = cb.x + (keyW ? keyW + 7 : 0), tx1 = cb.x + cb.w - (valW ? valW + 8 : 0);
      bars.forEach(function (b, i) {
        var cy = yy + i * 16 + 6, bc = b.color || c;
        if (b.label) txt(g, cb.x, cy + 3.4, b.label, 9.5, 600, MUTED, 'start', true);
        el('rect', { x: r1(tx0), y: r1(cy - 3.5), width: r1(Math.max(4, tx1 - tx0)), height: 7, rx: 3.5, fill: '#E2E8F0' }, g);
        var v = Math.max(0.02, Math.min(1, +b.value || 0));
        el('rect', { x: r1(tx0), y: r1(cy - 3.5), width: r1(Math.max(4, (tx1 - tx0) * v)), height: 7, rx: 3.5, fill: bc }, g);
        if (b.text) txt(g, cb.x + cb.w, cy + 3.8, b.text, 10.5, 500, INK, 'end', true);
      });
    }

    /* ---- step state ---- */
    function stepSets(i) {
      var st = steps[i] || {};
      var hn = {}, he = {}, overview = !(st.nodes && st.nodes.length) && !(st.edges && st.edges.length);
      if (!overview) {
        (st.nodes || []).forEach(function (id) { hn[id] = 1; });
        var list = st.edges;
        if (list == null) {
          list = [];
          (d.edges || []).forEach(function (e) { if (hn[e.from] && hn[e.to]) list.push(e.id); });
        }
        list.forEach(function (id) { var e = edgeMap[id]; if (e) { he[id] = 1; hn[e.from] = 1; hn[e.to] = 1; } });
      }
      return { st: st, hn: hn, he: he, overview: overview };
    }

    function applyStep(i, silent) {
      cur = Math.max(0, Math.min(steps.length - 1, i | 0));
      elapsed = 0;
      var S = stepSets(cur);
      Object.keys(nodeEls).forEach(function (id) {
        var ne = nodeEls[id], on = !S.overview && S.hn[id];
        ne.g.style.opacity = S.overview || on ? 1 : DIM_NODE;
        ne.g.classList.toggle('adg-on', !!on);
        if (on) ne.shape.setAttribute('filter', glow(ne.color)); else ne.shape.removeAttribute('filter');
      });
      activeEdges = [];
      layers.dots && (layers.dots.innerHTML = '');
      Object.keys(edgeEls).forEach(function (id) {
        var ee = edgeEls[id], on = !S.overview && S.he[id];
        var o = S.overview || on ? 1 : DIM_EDGE;
        ee.g.style.opacity = o;
        if (ee.label) ee.label.style.opacity = S.overview || on ? 1 : DIM_EDGE + 0.1;
        ee.g.classList.toggle('adg-on', !!on);
        ee.dots = [];
        if (on) {
          var k = ee.data.bidir ? 4 : 3;
          for (var j = 0; j < k; j++) {
            ee.dots.push(el('circle', { r: 4.2, fill: ee.color, stroke: '#FFFFFF', 'stroke-width': 1.6, opacity: 0 }, layers.dots));
          }
          activeEdges.push(ee);
        }
      });
      groupEls.forEach(function (ge) {
        var gp = ge.data, inside = S.overview;
        if (!inside) {
          var listed = S.st.groups && S.st.groups.indexOf(gp.id) >= 0;
          inside = listed || Object.keys(S.hn).some(function (id) {
            var n = nodeMap[id]; if (!n) return false;
            var cx = n.x + n.w / 2, cy = n.y + n.h / 2;
            return cx >= gp.x && cx <= gp.x + gp.w && cy >= gp.y && cy <= gp.y + gp.h;
          });
        }
        ge.g.style.opacity = inside ? 1 : DIM_GROUP;
      });
      noteEls.forEach(function (ne) {
        var on = S.overview || (S.st.notes && S.st.notes.indexOf(ne.idx) >= 0);
        ne.g.style.opacity = on ? 1 : DIM_NOTE;
      });
      if (legendEl) legendEl.style.opacity = 1;
      updateDots();
      updateCaption();
      if (!silent) fireStep();
      ensureLoop();
    }
    var fireTimer = 0;
    function fireStep() {
      if (typeof opts.onStep !== 'function') return;
      var i = cur;
      // defer so the caller has the handle when the first callback arrives
      if (!handle) { clearTimeout(fireTimer); fireTimer = setTimeout(function () { if (!destroyed) opts.onStep(cur, steps[cur]); }, 0); return; }
      opts.onStep(i, steps[i]);
    }

    function updateDots() {
      for (var a = 0; a < activeEdges.length; a++) {
        var ee = activeEdges[a], k = ee.dots.length, bid = !!ee.data.bidir;
        var period = Math.max(2600, ee.len * 1000 / 80); // ms per traversal at speed 1
        for (var j = 0; j < k; j++) {
          var fwd = !bid || j % 2 === 0;
          var idx = bid ? Math.floor(j / 2) : j, cnt = bid ? k / 2 : k;
          var t = ((clock / period) + idx / cnt + (fwd ? 0 : 0.5 / cnt)) % 1;
          var f = easeInOut(t);
          var p = pointAt(ee.pts, ee.cum, (fwd ? f : 1 - f) * ee.len);
          var o = Math.min(1, t / 0.12, (1 - t) / 0.12);
          var dot = ee.dots[j];
          dot.setAttribute('cx', r1(p[0])); dot.setAttribute('cy', r1(p[1])); dot.setAttribute('opacity', r1(Math.max(0, o)));
        }
      }
    }

    /* ---- loop ---- */
    function needLoop() { return !destroyed && visible && (playing || activeEdges.length > 0); }
    function ensureLoop() { if (!raf && needLoop()) { last = 0; raf = requestAnimationFrame(frame); } }
    function frame(t) {
      raf = 0;
      if (destroyed) return;
      if (!host.isConnected) { last = 0; return; }
      var dt = last ? Math.min(80, t - last) : 16;
      last = t;
      clock += dt * speed;
      if (playing) {
        elapsed += dt * speed;
        if (elapsed >= STEP_MS) { applyStep((cur + 1) % steps.length); }
        if (progEl) progEl.style.width = Math.min(100, elapsed / STEP_MS * 100) + '%';
      }
      updateDots();
      if (needLoop()) raf = requestAnimationFrame(frame);
    }
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) ensureLoop();
      });
      io.observe(host);
    }

    /* ---- caption ---- */
    var cap = null, chipEl, titleEl, textEl, progEl, playBtn, pipEls = [], speedBtns = [];
    function mkBtn(parent, label, title, fn) {
      var b = hel('button', 'adg-btn', parent, label);
      b.type = 'button'; b.title = title;
      b.addEventListener('click', function (ev) { ev.stopPropagation(); fn(); });
      return b;
    }
    if (opts.showCaption !== false) {
      cap = hel('div', 'adg-cap', root);
      progEl = hel('div', 'adg-prog', cap);
      var row = hel('div', 'adg-cap-row', cap);
      chipEl = hel('span', 'adg-chip', row);
      titleEl = hel('span', 'adg-cap-title', row);
      if (opts.controls !== false) {
        var ctr = hel('div', 'adg-ctrls', row);
        var pips = hel('div', 'adg-pips', ctr);
        steps.forEach(function (s, i) {
          var p = hel('button', 'adg-pip', pips); p.type = 'button';
          p.title = (i === 0 ? 'Overview' : 'Step ' + i) + (s.title ? ' — ' + s.title : '');
          p.addEventListener('click', function () { api.goTo(i); });
          pipEls.push(p);
        });
        mkBtn(ctr, '◀', 'Previous step', function () { api.prev(); });
        playBtn = mkBtn(ctr, '▶ Play', 'Play / pause', function () { api.toggle(); });
        mkBtn(ctr, '▶', 'Next step', function () { api.next(); });
        hel('span', 'adg-sep', ctr);
        [0.5, 1, 1.5].forEach(function (v) {
          var b = mkBtn(ctr, v + '×', 'Speed ' + v + '×', function () { api.setSpeed(v); });
          b.dataset.speed = v; speedBtns.push(b);
        });
      }
      textEl = hel('div', 'adg-cap-text', cap);
    }
    function updateCaption() {
      if (!cap) return;
      var st = steps[cur] || {}, N = steps.length - 1;
      chipEl.textContent = cur === 0 ? 'OVERVIEW' + (N > 0 ? ' · ' + N + ' STEPS' : '') : 'STEP ' + cur + ' / ' + N;
      titleEl.textContent = st.title || (cur === 0 ? (d.title || 'Overview') : '');
      textEl.textContent = st.text || '';
      pipEls.forEach(function (p, i) { p.classList.toggle('adg-active', i === cur); });
      if (progEl) progEl.style.width = playing ? '0%' : '0';
    }
    function updateControls() {
      if (playBtn) { playBtn.textContent = playing ? '❚❚ Pause' : '▶ Play'; playBtn.classList.toggle('adg-active', playing); }
      speedBtns.forEach(function (b) { b.classList.toggle('adg-active', +b.dataset.speed === speed); });
      if (progEl && !playing) progEl.style.width = '0';
    }

    function onNodeClicked(nid) {
      if (typeof opts.onNodeClick === 'function') opts.onNodeClick(nid);
      if (opts.onNodeClick === false) return;
      for (var i = 1; i < steps.length; i++) {
        if ((steps[i].nodes || []).indexOf(nid) >= 0) { api.goTo(i); return; }
      }
    }

    function noop() {}
    var handle = null;
    var api = {
      play: function () {
        if (playing) return;
        playing = true;
        if (cur === 0 && steps.length > 1) applyStep(1);
        updateControls(); ensureLoop();
        if (typeof opts.onPlayState === 'function') opts.onPlayState(true);
      },
      pause: function () {
        if (!playing) return;
        playing = false; updateControls();
        if (typeof opts.onPlayState === 'function') opts.onPlayState(false);
      },
      toggle: function () { if (playing) api.pause(); else api.play(); },
      isPlaying: function () { return playing; },
      next: function () { applyStep((cur + 1) % steps.length); },
      prev: function () { applyStep((cur - 1 + steps.length) % steps.length); },
      goTo: function (i) { applyStep(i); },
      getStep: function () { return cur; },
      getSteps: function () { return steps.slice(); },
      setSpeed: function (x) { speed = Math.max(0.1, +x || 1); updateControls(); },
      getSpeed: function () { return speed; },
      stepCount: steps.length,
      issues: function () { return lint(d).concat(renderIssues); },
      refresh: function () { render(); },
      destroy: function () {
        destroyed = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0; clearTimeout(fireTimer);
        if (io) io.disconnect();
        if (root.parentNode) root.parentNode.removeChild(root);
      }
    };

    cur = Math.max(0, Math.min(steps.length - 1, opts.step | 0));
    render();
    updateControls();
    fireStep();
    handle = api;
    if (opts.autoplay) { playing = true; updateControls(); ensureLoop(); }
    // re-layout once webfonts are ready (text metrics change)
    if (document.fonts && document.fonts.status !== 'loaded' && document.fonts.ready) {
      document.fonts.ready.then(function () { if (!destroyed) render(); });
    }
    return api;
  }

  window.ATLAS_DIAGRAM_ENGINE = {
    version: '2.0',
    mount: mount,
    has: function (id) { return !!(window.ATLAS_DIAGRAMS && window.ATLAS_DIAGRAMS[id]); },
    lint: lint,
    route: function (d, edgeId) { // debug helper: routed polyline for an edge
      if (typeof d === 'string') d = (window.ATLAS_DIAGRAMS || {})[d];
      var m = {}; (d.nodes || []).forEach(function (n) { m[n.id] = n; });
      var e = (d.edges || []).filter(function (x) { return x.id === edgeId; })[0];
      return e ? routeEdge(e, m) : null;
    }
  };
})();
