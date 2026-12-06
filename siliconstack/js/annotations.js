/* =====================================================================
   ATLAS_ANNOTATE — labeled-parts overlay for the generated 3D art.
   Classic script, no dependencies, works on file:// and http.

   Label data (written by js/labels/*.js):
     window.ATLAS_LABELS['cpu-internals'] = {
       imageW: 1376, imageH: 768,          // natural image size (optional)
       items: [
         { n: 1, x: 47.5, y: 22.0,          // anchor point on the part (% of image W / H)
           lx: 18.0, ly: 9.0,               // label point (% of image W / H)
           label: 'Integrated Heat Spreader',
           sub: 'Nickel-plated copper lid (lifted)',   // optional 2nd line
           align: 'left' | 'right'          // optional; default: label sits on the side of lx relative to x
         }, ...
       ]
     };

   API:
     var ctl = ATLAS_ANNOTATE.mount(hostEl, entityId, {
       img: imgEl,            // optional: the <img> inside host (object-fit: contain) to align with
       mode: 'full',          // 'full' | 'pins' | 'off'
       autoCompact: true,     // switch to 'pins' automatically when frame < compactBelow px wide
       compactBelow: 520,
       onHover: function (n|null) {}
     });
     ctl.setMode('full'|'pins'|'off'); ctl.highlight(n|null); ctl.getItems(); ctl.refresh(); ctl.destroy();
     ATLAS_ANNOTATE.has(entityId) -> boolean
   ===================================================================== */
(function () {
  'use strict';

  window.ATLAS_LABELS = window.ATLAS_LABELS || {};

  var STYLE_ID = 'atlas-anno-styles';
  var CSS = [
    '.anno-layer{position:absolute;inset:0;pointer-events:none;z-index:3;}',
    '.anno-frame{position:absolute;}',
    '.anno-frame svg.anno-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;}',
    '.anno-line{stroke:#0F172A;stroke-width:1.25;vector-effect:non-scaling-stroke;fill:none;opacity:.85;transition:opacity .2s,stroke .2s;}',
    '.anno-pin{position:absolute;transform:translate(-50%,-50%);width:1.7em;height:1.7em;border-radius:50%;',
    '  background:#0F172A;color:#fff;font:600 1em/1.7em "JetBrains Mono",ui-monospace,Menlo,monospace;text-align:center;',
    '  box-shadow:0 0 0 2px #fff,0 2px 6px rgba(15,23,42,.35);pointer-events:auto;cursor:pointer;transition:transform .15s,background .15s,opacity .2s;}',
    '.anno-pin::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1.5px solid rgba(15,23,42,.35);}',
    '.anno-label{position:absolute;max-width:30%;padding:.32em .6em .36em;background:rgba(255,255,255,.95);',
    '  border:1px solid #CBD5E1;border-radius:4px;box-shadow:0 2px 8px rgba(15,23,42,.10);color:#0F172A;',
    '  font:600 1em/1.25 "IBM Plex Sans",system-ui,-apple-system,sans-serif;pointer-events:auto;cursor:default;',
    '  transition:opacity .2s,border-color .2s,box-shadow .2s;white-space:normal;}',
    '.anno-label .anno-num{display:inline-block;min-width:1.45em;margin-right:.4em;padding:0 .25em;border-radius:3px;background:#0F172A;color:#fff;',
    '  font:600 .85em/1.45em "JetBrains Mono",ui-monospace,Menlo,monospace;text-align:center;vertical-align:.05em;}',
    '.anno-label .anno-sub{display:block;margin-top:.12em;font-weight:400;font-size:.82em;color:#475569;line-height:1.25;}',
    '.anno-label.al-left{transform:translate(-100%,-50%);text-align:right;}',
    '.anno-label.al-left .anno-num{margin-right:0;margin-left:.4em;float:none;}',
    '.anno-label.al-right{transform:translate(0,-50%);text-align:left;}',
    '.anno-layer.mode-pins .anno-label,.anno-layer.mode-pins .anno-line{display:none;}',
    '.anno-layer.mode-off{display:none;}',
    '.anno-layer.has-active .anno-pin:not(.is-active),.anno-layer.has-active .anno-label:not(.is-active){opacity:.28;}',
    '.anno-layer.has-active .anno-line:not(.is-active){opacity:.15;}',
    '.anno-pin.is-active{background:#2563EB;transform:translate(-50%,-50%) scale(1.18);}',
    '.anno-label.is-active{border-color:#2563EB;box-shadow:0 0 0 2px rgba(37,99,235,.25),0 4px 14px rgba(15,23,42,.18);}',
    '.anno-line.is-active{stroke:#2563EB;opacity:1;}',
    '.anno-layer.mode-pins .anno-pin{width:1.9em;height:1.9em;line-height:1.9em;}'
  ].join('\n');

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function has(entityId) {
    var d = window.ATLAS_LABELS[entityId];
    return !!(d && d.items && d.items.length);
  }

  function mount(host, entityId, opts) {
    opts = opts || {};
    ensureStyles();
    var data = window.ATLAS_LABELS[entityId];
    if (!host || !data || !data.items || !data.items.length) {
      return { setMode: function () {}, highlight: function () {}, getItems: function () { return []; }, refresh: function () {}, destroy: function () {} };
    }
    var imgW = data.imageW || 1376;
    var imgH = data.imageH || 768;
    var mode = opts.mode || 'full';
    var autoCompact = opts.autoCompact !== false;
    var compactBelow = opts.compactBelow || 520;
    var imgEl = opts.img || null;

    var layer = document.createElement('div');
    layer.className = 'anno-layer';
    var frame = document.createElement('div');
    frame.className = 'anno-frame';
    layer.appendChild(frame);

    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'anno-lines');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    frame.appendChild(svg);

    var els = [];
    data.items.forEach(function (it, idx) {
      var n = it.n != null ? it.n : idx + 1;
      var hasLabelPos = typeof it.lx === 'number' && typeof it.ly === 'number';
      var line = null;
      if (hasLabelPos) {
        line = document.createElementNS(svgNS, 'line');
        line.setAttribute('class', 'anno-line');
        line.setAttribute('x1', it.x); line.setAttribute('y1', it.y);
        line.setAttribute('x2', it.lx); line.setAttribute('y2', it.ly);
        svg.appendChild(line);
      }
      var pin = document.createElement('div');
      pin.className = 'anno-pin';
      pin.style.left = it.x + '%';
      pin.style.top = it.y + '%';
      pin.textContent = n;
      pin.setAttribute('title', it.label + (it.sub ? ' — ' + it.sub : ''));
      pin.setAttribute('data-n', n);

      var lab = null;
      if (hasLabelPos) {
        lab = document.createElement('div');
        var align = it.align || (it.lx < it.x ? 'left' : 'right');
        lab.className = 'anno-label al-' + align;
        lab.style.left = it.lx + '%';
        lab.style.top = it.ly + '%';
        lab.setAttribute('data-n', n);
        var num = '<span class="anno-num">' + esc(n) + '</span>';
        lab.innerHTML = (align === 'left' ? esc(it.label) + num : num + esc(it.label)) +
          (it.sub ? '<span class="anno-sub">' + esc(it.sub) + '</span>' : '');
        frame.appendChild(lab);
      }
      frame.appendChild(pin);
      els.push({ n: n, pin: pin, lab: lab, line: line, item: it });
    });

    host.appendChild(layer);

    var activeN = null;
    function highlight(n) {
      activeN = n == null ? null : n;
      layer.classList.toggle('has-active', activeN != null);
      els.forEach(function (e) {
        var on = activeN != null && String(e.n) === String(activeN);
        e.pin.classList.toggle('is-active', on);
        if (e.lab) e.lab.classList.toggle('is-active', on);
        if (e.line) e.line.classList.toggle('is-active', on);
      });
    }
    function onEnter(ev) {
      var n = ev.currentTarget.getAttribute('data-n');
      highlight(n);
      if (typeof opts.onHover === 'function') opts.onHover(n);
    }
    function onLeave() {
      highlight(null);
      if (typeof opts.onHover === 'function') opts.onHover(null);
    }
    els.forEach(function (e) {
      e.pin.addEventListener('mouseenter', onEnter);
      e.pin.addEventListener('mouseleave', onLeave);
      if (e.lab) {
        e.lab.addEventListener('mouseenter', onEnter);
        e.lab.addEventListener('mouseleave', onLeave);
      }
    });

    function applyMode(fw) {
      var eff = mode;
      if (mode === 'full' && autoCompact && fw < compactBelow) eff = 'pins';
      layer.classList.remove('mode-full', 'mode-pins', 'mode-off');
      layer.classList.add('mode-' + eff);
    }

    function refresh() {
      var hw = host.clientWidth, hh = host.clientHeight;
      var bx = 0, by = 0, bw = hw, bh = hh;
      if (imgEl && imgEl.offsetWidth) {
        bx = imgEl.offsetLeft; by = imgEl.offsetTop; bw = imgEl.offsetWidth; bh = imgEl.offsetHeight;
        var p = imgEl.offsetParent;
        if (p && p !== host && host.contains(p)) {
          var hr = host.getBoundingClientRect(), ir = imgEl.getBoundingClientRect();
          bx = ir.left - hr.left; by = ir.top - hr.top;
        }
      }
      if (!bw || !bh) return;
      var r = imgW / imgH, fw, fh;
      if (bw / bh > r) { fh = bh; fw = bh * r; } else { fw = bw; fh = bw / r; }
      var fx = bx + (bw - fw) / 2, fy = by + (bh - fh) / 2;
      frame.style.left = fx + 'px';
      frame.style.top = fy + 'px';
      frame.style.width = fw + 'px';
      frame.style.height = fh + 'px';
      var fs = Math.max(9, Math.min(14.5, fw * 0.0118));
      frame.style.fontSize = fs.toFixed(2) + 'px';
      applyMode(fw);
    }

    var ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(function () { refresh(); });
      ro.observe(host);
      if (imgEl) ro.observe(imgEl);
    } else {
      window.addEventListener('resize', refresh);
    }
    if (imgEl && !imgEl.complete) imgEl.addEventListener('load', refresh, { once: true });
    refresh();

    return {
      setMode: function (m) { mode = m || 'full'; refresh(); },
      highlight: highlight,
      getItems: function () { return data.items.map(function (it, i) { return { n: it.n != null ? it.n : i + 1, label: it.label, sub: it.sub || '' }; }); },
      refresh: refresh,
      destroy: function () {
        if (ro) ro.disconnect(); else window.removeEventListener('resize', refresh);
        if (layer.parentNode) layer.parentNode.removeChild(layer);
      }
    };
  }

  window.ATLAS_ANNOTATE = { mount: mount, has: has };
})();
