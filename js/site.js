/**
 * Guy Medalsi (@guymdls) — Interactive Platform Controller
 * Classic vanilla JS (no build step, works cleanly on file:// and GitHub Pages).
 */
(function (global, doc) {
  'use strict';

  var PROFILE = global.GUY_PROFILE;
  if (!PROFILE) return;

  var VALID_TABS = {
    overview: 'overview',
    labs: 'labs',
    projects: 'projects',
    about: 'about',
    background: 'about'
  };

  var currentTab = 'overview';
  var currentLabFilter = 'all';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function arrowUpRightSvg() {
    return (
      '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M5 15L15 5M15 5H7.5M15 5V12.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
    );
  }

  function buildPreviewSvg(type) {
    if (type === 'siliconstack') {
      return (
        '<svg viewBox="0 0 220 120" width="100%" height="114" role="img" aria-label="SiliconStack multi-layer architecture schematic">' +
        '  <rect x="10" y="14" width="200" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <rect x="20" y="24" width="54" height="32" rx="4" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.2"/>' +
        '  <text x="47" y="38" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#2563EB">CPU / GPU</text>' +
        '  <text x="47" y="49" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" fill="#475569">HBM · GDS</text>' +
        '  <rect x="86" y="24" width="48" height="32" rx="4" fill="#F8FAFC" stroke="#64748B" stroke-width="1.2"/>' +
        '  <text x="110" y="38" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#0F172A">PCIe 6/7</text>' +
        '  <text x="110" y="49" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" fill="#64748B">CXL · FLIT</text>' +
        '  <rect x="146" y="24" width="54" height="32" rx="4" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.2"/>' +
        '  <text x="173" y="38" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#DC2626">NVMe-oF</text>' +
        '  <text x="173" y="49" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" fill="#475569">SR-IOV·ZNS</text>' +
        '  <line x1="74" y1="40" x2="86" y2="40" stroke="#2563EB" stroke-width="1.4"/>' +
        '  <line x1="134" y1="40" x2="146" y2="40" stroke="#DC2626" stroke-width="1.4"/>' +
        '  <rect x="20" y="68" width="180" height="26" rx="4" fill="#0F172A"/>' +
        '  <text x="30" y="84" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#93C5FD">SILICON</text>' +
        '  <text x="77" y="84" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#94A3B8">→</text>' +
        '  <text x="88" y="84" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#FFFFFF">KERNEL</text>' +
        '  <text x="131" y="84" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#94A3B8">→</text>' +
        '  <text x="142" y="84" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#FCA5A5">AI STACK</text>' +
        '  <line x1="47" y1="56" x2="47" y2="68" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <line x1="110" y1="56" x2="110" y2="68" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <line x1="173" y1="56" x2="173" y2="68" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '</svg>'
      );
    }

    if (type === 'ssd3d') {
      return (
        '<svg viewBox="0 0 220 120" width="100%" height="114" role="img" aria-label="Isometric 3D NVMe enterprise SSD exploded assembly">' +
        '  <!-- Top Chassis Lid (Exploded) -->' +
        '  <polygon points="110,12 194,35 110,58 26,35" fill="#FFFFFF" stroke="#64748B" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '  <!-- Main Enterprise PCB Layer -->' +
        '  <polygon points="110,44 198,68 110,92 22,68" fill="#0F172A" stroke="#334155" stroke-width="1.3"/>' +
        '  <polygon points="22,68 110,92 110,98 22,74" fill="#1E293B"/>' +
        '  <polygon points="198,68 110,92 110,98 198,74" fill="#334155"/>' +
        '  <!-- NVMe Controller Die (Crimson Thermal Accent) -->' +
        '  <polygon points="74,58 98,64.5 74,71 50,64.5" fill="#DC2626" stroke="#FCA5A5" stroke-width="1"/>' +
        '  <!-- DRAM Cache -->' +
        '  <polygon points="103,50 120,54.8 103,59.5 86,54.8" fill="#2563EB" stroke="#93C5FD" stroke-width="0.9"/>' +
        '  <!-- 3D NAND Packages -->' +
        '  <polygon points="134,58 158,64.5 134,71 110,64.5" fill="#334155" stroke="#94A3B8" stroke-width="1"/>' +
        '  <polygon points="114,70 138,76.5 114,83 90,76.5" fill="#334155" stroke="#94A3B8" stroke-width="1"/>' +
        '  <!-- PLP Holdup Capacitors -->' +
        '  <circle cx="164" cy="68" r="4" fill="#059669" stroke="#A7F3D0" stroke-width="1"/>' +
        '  <circle cx="174" cy="65" r="4" fill="#059669" stroke="#A7F3D0" stroke-width="1"/>' +
        '  <!-- Exploded Guide Lines -->' +
        '  <line x1="26" y1="35" x2="26" y2="66" stroke="#94A3B8" stroke-width="0.9" stroke-dasharray="2 2"/>' +
        '  <line x1="194" y1="35" x2="194" y2="66" stroke="#94A3B8" stroke-width="0.9" stroke-dasharray="2 2"/>' +
        '  <text x="110" y="112" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#475569">CTRL · DRAM · 3D NAND · PLP CAPS</text>' +
        '</svg>'
      );
    }

    if (type === 'learning') {
      return (
        '<svg viewBox="0 0 220 120" width="100%" height="114" role="img" aria-label="4-phase Storage and Validation Engineering curriculum roadmap">' +
        '  <rect x="10" y="14" width="200" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <line x1="28" y1="62" x2="192" y2="62" stroke="#CBD5E1" stroke-width="2"/>' +
        '  <line x1="28" y1="62" x2="152" y2="62" stroke="#059669" stroke-width="2.2"/>' +
        '  <circle cx="34" cy="62" r="7" fill="#059669"/>' +
        '  <text x="34" y="64.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" fill="#FFF">P1</text>' +
        '  <text x="34" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.8" fill="#334155">NVMe</text>' +
        '  <circle cx="84" cy="62" r="7" fill="#059669"/>' +
        '  <text x="84" y="64.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" fill="#FFF">P2</text>' +
        '  <text x="84" y="84" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.8" fill="#334155">PCIe 6 SI</text>' +
        '  <circle cx="134" cy="62" r="7" fill="#2563EB"/>' +
        '  <text x="134" y="64.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" fill="#FFF">P3</text>' +
        '  <text x="134" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.8" fill="#334155">PLP · TLA+</text>' +
        '  <circle cx="184" cy="62" r="7" fill="#DC2626"/>' +
        '  <text x="184" y="64.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" fill="#FFF">P4</text>' +
        '  <text x="184" y="84" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.8" fill="#334155">AI Tiering</text>' +
        '  <text x="110" y="29" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#059669">4 PHASES · 24 WEEKS · 102 CONCEPTS</text>' +
        '</svg>'
      );
    }

    // kiops roofline simulator
    return (
      '<svg viewBox="0 0 220 120" width="100%" height="114" role="img" aria-label="4-ceiling analytical Host-to-NVMe KIOPS roofline curve">' +
      '  <rect x="10" y="14" width="200" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
      '  <!-- Axes -->' +
      '  <line x1="30" y1="26" x2="30" y2="92" stroke="#475569" stroke-width="1.2"/>' +
      '  <line x1="30" y1="92" x2="196" y2="92" stroke="#475569" stroke-width="1.2"/>' +
      '  <!-- Ceiling Reference Lines -->' +
      '  <line x1="30" y1="36" x2="194" y2="36" stroke="#BFDBFE" stroke-width="1" stroke-dasharray="3 2"/>' +
      '  <line x1="30" y1="50" x2="194" y2="50" stroke="#FECACA" stroke-width="1" stroke-dasharray="3 2"/>' +
      '  <!-- Roofline Curve -->' +
      '  <polyline points="32,88 76,50 132,36 192,36" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linejoin="round"/>' +
      '  <polyline points="32,88 76,58 124,50 192,50" fill="none" stroke="#DC2626" stroke-width="1.8" stroke-linejoin="round"/>' +
      '  <circle cx="132" cy="36" r="3.5" fill="#2563EB"/>' +
      '  <circle cx="124" cy="50" r="3.5" fill="#DC2626"/>' +
      '  <text x="140" y="33" font-family="JetBrains Mono, monospace" font-size="6.8" font-weight="700" fill="#2563EB">PCIe / FLIT</text>' +
      '  <text x="134" y="61" font-family="JetBrains Mono, monospace" font-size="6.8" font-weight="700" fill="#DC2626">CORE / DDR5</text>' +
      '  <text x="114" y="102" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" fill="#64748B">QUEUE DEPTH · 4-CEILING ROOFLINE</text>' +
      '</svg>'
    );
  }

  function renderDomainStrip() {
    var container = doc.getElementById('domain-strip');
    if (!container) return;

    container.innerHTML = PROFILE.domains
      .map(function (item) {
        var crimsonClass = item.accent === 'crimson' ? ' is-crimson' : '';
        return (
          '<article class="domain-card">' +
          '  <div class="domain-top">' +
          '    <span class="domain-index' + crimsonClass + '">' + esc(item.index) + '</span>' +
          '    <span class="domain-label">' + esc(item.label) + '</span>' +
          '  </div>' +
          '  <h3 class="domain-title">' + esc(item.title) + '</h3>' +
          '  <p class="domain-summary">' + esc(item.summary) + '</p>' +
          '</article>'
        );
      })
      .join('');
  }

  function renderFeaturedLabs() {
    var container = doc.getElementById('featured-labs-grid');
    if (!container) return;

    var featured = PROFILE.features
      .filter(function (f) { return f.featured; })
      .sort(function (a, b) { return (a.featuredRank || 99) - (b.featuredRank || 99); });

    container.innerHTML = featured
      .map(function (app) {
        var isCrimson = app.badgeTone === 'crimson';
        var btnClass = isCrimson ? 'btn-crimson' : 'btn-primary';
        var targetAttrs = app.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        var chipsHtml = app.tags
          .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; })
          .join('');

        return (
          '<article class="feature-card feature-card-horizontal' + (isCrimson ? ' is-crimson' : '') + '">' +
          '  <div class="feature-preview">' +
          '    <span class="preview-stat-tag">' + esc(app.statTag) + '</span>' +
               buildPreviewSvg(app.previewType) +
          '  </div>' +
          '  <div class="feature-body">' +
          '    <div>' +
          '      <div class="feature-meta-row">' +
          '        <span class="badge badge-' + esc(app.badgeTone) + '">' +
          '          <span class="live-dot" aria-hidden="true"></span>' + esc(app.badge) +
          '        </span>' +
          '      </div>' +
          '      <h3 class="feature-title">' + esc(app.title) + '</h3>' +
          '      <p class="feature-desc">' + esc(app.description) + '</p>' +
          '    </div>' +
          '    <div>' +
          '      <div class="chip-row" style="margin-bottom: 10px;">' + chipsHtml + '</div>' +
          '      <div class="feature-actions">' +
          '        <a href="' + esc(app.href) + '" class="btn ' + btnClass + ' btn-sm"' + targetAttrs + '>' +
          '          <span>' + esc(app.ctaLabel) + '</span>' + arrowUpRightSvg() +
          '        </a>' +
          (app.repoUrl
            ? '<a href="' + esc(app.repoUrl) + '" class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer">Source Repo</a>'
            : '') +
          '      </div>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');
  }

  function renderLabsGrid(filter) {
    var container = doc.getElementById('labs-grid');
    if (!container) return;

    var items = PROFILE.features.filter(function (app) {
      if (filter === 'all') return true;
      return app.categories && app.categories.indexOf(filter) !== -1;
    });

    var cardsHtml = items
      .map(function (app) {
        var isCrimson = app.badgeTone === 'crimson';
        var btnClass = isCrimson ? 'btn-crimson' : app.badgeTone === 'cobalt' ? 'btn-primary' : 'btn-dark';
        var targetAttrs = app.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        var highlightsHtml = (app.highlights || [])
          .map(function (h) { return '<li>' + esc(h) + '</li>'; })
          .join('');
        var tagsHtml = (app.tags || [])
          .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; })
          .join('');

        return (
          '<article class="feature-card lab-card-compact' + (isCrimson ? ' is-crimson' : '') + '">' +
          '  <div class="feature-preview">' +
          '    <span class="preview-stat-tag">' + esc(app.statTag) + '</span>' +
               buildPreviewSvg(app.previewType) +
          '  </div>' +
          '  <div class="feature-body">' +
          '    <div>' +
          '      <div class="feature-meta-row">' +
          '        <span class="badge badge-' + esc(app.badgeTone) + '">' + esc(app.badge) + '</span>' +
          '      </div>' +
          '      <h3 class="feature-title">' + esc(app.title) + '</h3>' +
          '      <p class="feature-subtitle">' + esc(app.subtitle) + '</p>' +
          '      <ul class="highlights-list" style="margin-bottom:8px;">' + highlightsHtml + '</ul>' +
          '    </div>' +
          '    <div>' +
          '      <div class="chip-row" style="margin-bottom:9px;">' + tagsHtml + '</div>' +
          '      <div class="feature-actions">' +
          '        <a href="' + esc(app.href) + '" class="btn ' + btnClass + ' btn-sm"' + targetAttrs + '>' +
          '          <span>' + esc(app.ctaLabel) + '</span>' + arrowUpRightSvg() +
          '        </a>' +
          (app.repoUrl && app.repoUrl !== app.href
            ? '<a href="' + esc(app.repoUrl) + '" class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer">Source ↗</a>'
            : '') +
          '      </div>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');

    var pluginSlotHtml =
      '<article class="plugin-slot-card">' +
      '  <div>' +
      '    <span class="badge badge-slate">Extensible Platform · More Labs Coming</span>' +
      '    <h3 class="plugin-slot-title">Zero-Build Modular App Registry</h3>' +
      '    <p class="plugin-slot-desc">' +
      '      This platform is engineered so new simulators, hardware visualizers, and telemetry dashboards plug in without touching layout code. ' +
      '      Drop any static tool under <code class="mono">./&lt;lab-slug&gt;/index.html</code> and register one descriptor object inside <code class="mono">js/profile-data.js</code>.' +
      '    </p>' +
      '    <div class="chip-row">' +
      '      <span class="chip">Static HTML/CSS/JS</span>' +
      '      <span class="chip">file:// &amp; GitHub Pages Ready</span>' +
      '      <span class="chip">Single-Array Registry</span>' +
      '    </div>' +
      '  </div>' +
      '  <pre class="code-blueprint" aria-label="Example plugin registration object in js/profile-data.js"><code><span class="code-comment">// js/profile-data.js → window.GUY_PROFILE.features.push(...)</span>\n' +
      esc(PROFILE.pluginSchemaExample) +
      '</code></pre>' +
      '</article>';

    container.innerHTML = cardsHtml + pluginSlotHtml;
  }

  function renderProjectsGrid() {
    var container = doc.getElementById('projects-grid');
    if (!container) return;

    container.innerHTML = PROFILE.repositories
      .map(function (repo) {
        var highlightsHtml = repo.highlights
          .map(function (h) { return '<li>' + esc(h) + '</li>'; })
          .join('');
        var stackHtml = repo.stack
          .map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; })
          .join('');
        var liveTarget = repo.liveExternal ? ' target="_blank" rel="noopener noreferrer"' : '';

        return (
          '<article class="repo-card">' +
          '  <div>' +
          '    <div class="repo-header">' +
          '      <span class="repo-lang">' +
          '        <span class="lang-dot" style="background:' + esc(repo.langColor) + ';"></span>' +
                   esc(repo.language) +
          '      </span>' +
          '      <span class="badge badge-slate">' + esc(repo.status) + '</span>' +
          '    </div>' +
          '    <h3 class="repo-name">' + esc(repo.displayTitle) + '</h3>' +
          '    <p class="repo-desc">' + esc(repo.description) + '</p>' +
          '    <ul class="highlights-list">' + highlightsHtml + '</ul>' +
          '  </div>' +
          '  <div>' +
          '    <div class="chip-row" style="margin-bottom:12px;">' + stackHtml + '</div>' +
          '    <div class="repo-footer">' +
          '      <div class="feature-actions" style="padding-top:0;">' +
          (repo.liveUrl
            ? '<a href="' + esc(repo.liveUrl) + '" class="btn btn-primary btn-sm"' + liveTarget + '>' +
              '  <span>' + esc(repo.liveLabel || 'Live Demo') + '</span>' + arrowUpRightSvg() +
              '</a>'
            : '') +
          '        <a href="' + esc(repo.repoUrl) + '" class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer">' +
          '          <span>GitHub Repo</span>' + arrowUpRightSvg() +
          '        </a>' +
          '      </div>' +
          '      <span class="mono" style="font-size:11px;color:#64748B;">guymdls/' + esc(repo.name) + '</span>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');
  }

  function renderAboutSection() {
    var philosophyEl = doc.getElementById('about-philosophy');
    if (philosophyEl) {
      philosophyEl.innerHTML =
        '<p>' + esc(PROFILE.meta.intro) + '</p>' +
        PROFILE.meta.philosophy
          .map(function (p) { return '<p>' + esc(p) + '</p>'; })
          .join('');
    }

    var timelineEl = doc.getElementById('background-timeline');
    if (timelineEl) {
      timelineEl.innerHTML = PROFILE.experience
        .map(function (item) {
          var bulletsHtml =
            item.highlights && item.highlights.length
              ? '<ul class="highlights-list">' +
                item.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') +
                '</ul>'
              : '';

          var orgLine =
            item.organization && item.organization !== item.role
              ? item.organization + (item.location ? ' · ' + item.location : '')
              : item.location || '';

          return (
            '<div class="timeline-item" data-type="' + esc(item.type) + '">' +
            '  <div class="timeline-meta">' +
            '    <span class="timeline-period">' + esc(item.period) + ' · ' + esc(item.type) + '</span>' +
            '    <span class="badge badge-slate">' + esc(item.sourceTag) + '</span>' +
            '  </div>' +
            '  <h4 class="timeline-role">' + esc(item.role) + '</h4>' +
            (orgLine ? '<p class="timeline-org">' + esc(orgLine) + '</p>' : '') +
            '  <p class="timeline-summary">' + esc(item.summary) + '</p>' +
               bulletsHtml +
            '</div>'
          );
        })
        .join('');
    }

    var stackEl = doc.getElementById('stack-matrix');
    if (stackEl) {
      stackEl.innerHTML = PROFILE.stackMatrix
        .map(function (group) {
          var isCrimson = group.accent === 'crimson';
          var chips = group.items
            .map(function (skill) { return '<span class="stack-chip">' + esc(skill) + '</span>'; })
            .join('');
          return (
            '<section class="stack-card' + (isCrimson ? ' is-crimson' : '') + '">' +
            '  <div class="stack-card-top">' +
            '    <span class="stack-code">' + esc(group.code) + '</span>' +
            '    <span class="mono" style="font-size:10.5px;color:#64748B;">' + group.items.length + ' areas</span>' +
            '  </div>' +
            '  <h4 class="stack-title">' + esc(group.title) + '</h4>' +
            '  <div class="stack-chips">' + chips + '</div>' +
            '</section>'
          );
        })
        .join('');
    }
  }

  function updateNavCounts() {
    var labsCount = doc.getElementById('nav-count-labs');
    var projectsCount = doc.getElementById('nav-count-projects');
    if (labsCount) labsCount.textContent = String(PROFILE.features.length);
    if (projectsCount) projectsCount.textContent = String(PROFILE.repositories.length);
  }

  function activateTab(tabId, updateHash) {
    var resolved = VALID_TABS[tabId] || 'overview';
    currentTab = resolved;

    var tabButtons = doc.querySelectorAll('.nav-tab');
    var tabPanels = doc.querySelectorAll('.tab-panel');

    for (var i = 0; i < tabButtons.length; i++) {
      var btn = tabButtons[i];
      var isMatch = btn.getAttribute('data-tab') === resolved;
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    }

    for (var j = 0; j < tabPanels.length; j++) {
      var panel = tabPanels[j];
      var matchPanel = panel.id === 'panel-' + resolved;
      panel.classList.toggle('is-active', matchPanel);
    }

    if (updateHash) {
      try {
        var nextHash = '#' + resolved;
        if (global.location.hash !== nextHash) {
          if (global.history && global.history.replaceState) {
            global.history.replaceState(null, '', nextHash);
          } else {
            global.location.hash = nextHash;
          }
        }
      } catch (e) {
        // Safe fallback if history API is restricted
      }
    }

    if (global.scrollY > 40) {
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function initTabsAndRouting() {
    var tabButtons = doc.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabButtons.length; i++) {
      tabButtons[i].addEventListener('click', function () {
        activateTab(this.getAttribute('data-tab'), true);
      });
    }

    // Keyboard arrow-key navigation across tabs
    var tabList = doc.querySelector('.nav-tabs');
    if (tabList) {
      tabList.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
        var tabs = Array.prototype.slice.call(doc.querySelectorAll('.nav-tab'));
        var idx = tabs.indexOf(doc.activeElement);
        if (idx === -1) return;
        ev.preventDefault();
        var nextIdx = ev.key === 'ArrowRight'
          ? (idx + 1) % tabs.length
          : (idx - 1 + tabs.length) % tabs.length;
        tabs[nextIdx].focus();
        activateTab(tabs[nextIdx].getAttribute('data-tab'), true);
      });
    }

    // Cross-links inside panels / brand
    var tabLinks = doc.querySelectorAll('[data-tab-link]');
    for (var k = 0; k < tabLinks.length; k++) {
      tabLinks[k].addEventListener('click', function (ev) {
        ev.preventDefault();
        activateTab(this.getAttribute('data-tab-link'), true);
      });
    }

    function applyHash() {
      var raw = (global.location.hash || '').replace(/^#/, '').toLowerCase();
      activateTab(VALID_TABS[raw] || 'overview', false);
    }

    global.addEventListener('hashchange', applyHash);
    applyHash();
  }

  function initLabFilters() {
    var filterBar = doc.getElementById('labs-filter-bar');
    if (!filterBar) return;

    filterBar.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.filter-pill');
      if (!btn) return;
      var nextFilter = btn.getAttribute('data-filter') || 'all';
      currentLabFilter = nextFilter;

      var pills = filterBar.querySelectorAll('.filter-pill');
      for (var i = 0; i < pills.length; i++) {
        pills[i].classList.toggle('is-active', pills[i] === btn);
      }

      renderLabsGrid(currentLabFilter);
    });
  }

  function initHeroSchematic() {
    var nodes = doc.querySelectorAll('.schematic-node');
    var codeEl = doc.getElementById('readout-code');
    var textEl = doc.getElementById('readout-text');
    if (!nodes.length || !codeEl || !textEl) return;

    var stageMap = {};
    PROFILE.schematicStages.forEach(function (st) {
      stageMap[st.id] = st;
    });

    function selectStage(stageId) {
      var stage = stageMap[stageId];
      if (!stage) return;

      for (var i = 0; i < nodes.length; i++) {
        nodes[i].classList.toggle('is-selected', nodes[i].getAttribute('data-stage') === stageId);
      }

      codeEl.textContent = stage.code;
      codeEl.classList.toggle('is-crimson', stage.accent === 'crimson');
      textEl.innerHTML = '<strong>' + esc(stage.label) + ':</strong> ' + esc(stage.spec);
    }

    for (var j = 0; j < nodes.length; j++) {
      (function (node) {
        var stageId = node.getAttribute('data-stage');
        node.addEventListener('click', function () { selectStage(stageId); });
        node.addEventListener('mouseenter', function () { selectStage(stageId); });
        node.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            selectStage(stageId);
          }
        });
      })(nodes[j]);
    }
  }

  function init() {
    updateNavCounts();
    renderDomainStrip();
    renderFeaturedLabs();
    renderLabsGrid(currentLabFilter);
    renderProjectsGrid();
    renderAboutSection();
    initHeroSchematic();
    initLabFilters();
    initTabsAndRouting();
    if (global.requestAnimationFrame) {
      global.requestAnimationFrame(function () {
        doc.documentElement.classList.add('is-ready');
      });
    } else {
      doc.documentElement.classList.add('is-ready');
    }
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
