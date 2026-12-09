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

  function toneClasses(tone) {
    if (tone === 'crimson') {
      return { card: ' is-crimson', btn: 'btn-crimson' };
    }
    if (tone === 'emerald') {
      return { card: ' is-emerald', btn: 'btn-emerald' };
    }
    if (tone === 'cobalt') {
      return { card: '', btn: 'btn-primary' };
    }
    return { card: '', btn: 'btn-dark' };
  }

  function buildPreviewSvg(type) {
    if (type === 'siliconstack') {
      return (
        '<svg viewBox="0 0 220 112" width="100%" height="104" role="img" aria-label="SiliconStack multi-layer architecture schematic">' +
        '  <rect x="10" y="10" width="200" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <rect x="20" y="20" width="54" height="32" rx="4" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.2"/>' +
        '  <text x="47" y="34" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#2563EB">CPU / GPU</text>' +
        '  <text x="47" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" fill="#475569">HBM · GDS</text>' +
        '  <rect x="86" y="20" width="48" height="32" rx="4" fill="#F8FAFC" stroke="#64748B" stroke-width="1.2"/>' +
        '  <text x="110" y="34" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#0F172A">PCIe 6/7</text>' +
        '  <text x="110" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" fill="#64748B">CXL · FLIT</text>' +
        '  <rect x="146" y="20" width="54" height="32" rx="4" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.2"/>' +
        '  <text x="173" y="34" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#DC2626">NVMe-oF</text>' +
        '  <text x="173" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" fill="#475569">SR-IOV·ZNS</text>' +
        '  <line x1="74" y1="36" x2="86" y2="36" stroke="#2563EB" stroke-width="1.4"/>' +
        '  <line x1="134" y1="36" x2="146" y2="36" stroke="#DC2626" stroke-width="1.4"/>' +
        '  <rect x="20" y="64" width="180" height="26" rx="4" fill="#0F172A"/>' +
        '  <text x="30" y="80" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#93C5FD">SILICON</text>' +
        '  <text x="77" y="80" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#94A3B8">→</text>' +
        '  <text x="88" y="80" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#FFFFFF">KERNEL</text>' +
        '  <text x="131" y="80" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#94A3B8">→</text>' +
        '  <text x="142" y="80" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="600" fill="#FCA5A5">AI STACK</text>' +
        '  <line x1="47" y1="52" x2="47" y2="64" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <line x1="110" y1="52" x2="110" y2="64" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <line x1="173" y1="52" x2="173" y2="64" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '</svg>'
      );
    }

    if (type === 'siliconspec') {
      return (
        '<svg viewBox="0 0 220 112" width="100%" height="104" role="img" aria-label="SiliconSpec dual specification 3D isometric explorer for NVMe Rev 2.4 and OCP HBF v0.7.0">' +
        '  <rect x="10" y="10" width="200" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <!-- Left Spec Track: NVMe Rev. 2.4 -->' +
        '  <rect x="18" y="18" width="88" height="58" rx="4" fill="#ECFDF5" stroke="#059669" stroke-width="1.2"/>' +
        '  <text x="62" y="30" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.2" font-weight="700" fill="#059669">NVMe REV. 2.4</text>' +
        '  <polygon points="62,36 86,44 62,52 38,44" fill="#059669" opacity="0.9"/>' +
        '  <polygon points="38,44 62,52 62,59 38,51" fill="#047857"/>' +
        '  <polygon points="86,44 62,52 62,59 86,51" fill="#065F46"/>' +
        '  <text x="62" y="70" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" fill="#334155">SQ/CQ · MMIO · CMD</text>' +
        '  <!-- Center Partition -->' +
        '  <line x1="110" y1="18" x2="110" y2="76" stroke="#CBD5E1" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <!-- Right Spec Track: OCP HBF v0.7.0 -->' +
        '  <rect x="114" y="18" width="88" height="58" rx="4" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.2"/>' +
        '  <text x="158" y="30" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.2" font-weight="700" fill="#2563EB">OCP HBF v0.7.0</text>' +
        '  <polygon points="158,36 182,44 158,52 134,44" fill="#2563EB" opacity="0.92"/>' +
        '  <polygon points="134,44 158,52 158,59 134,51" fill="#1D4ED8"/>' +
        '  <polygon points="182,44 158,52 158,59 182,51" fill="#1E40AF"/>' +
        '  <text x="158" y="70" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" fill="#334155">3D DIE · CHANNELS</text>' +
        '  <!-- Bottom Register / Spec Strip -->' +
        '  <rect x="18" y="82" width="184" height="14" rx="3" fill="#0F172A"/>' +
        '  <text x="110" y="91.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.8" font-weight="600" fill="#A7F3D0">16 3D ISOMETRIC MODELS · BINARY &amp; MMIO</text>' +
        '</svg>'
      );
    }

    // ssd3d
    return (
      '<svg viewBox="0 0 220 112" width="100%" height="104" role="img" aria-label="Isometric 3D NVMe enterprise SSD exploded assembly">' +
      '  <!-- Top Chassis Lid (Exploded) -->' +
      '  <polygon points="110,8 194,31 110,54 26,31" fill="#FFFFFF" stroke="#64748B" stroke-width="1.2" stroke-dasharray="3 2"/>' +
      '  <!-- Main Enterprise PCB Layer -->' +
      '  <polygon points="110,40 198,64 110,88 22,64" fill="#0F172A" stroke="#334155" stroke-width="1.3"/>' +
      '  <polygon points="22,64 110,88 110,94 22,70" fill="#1E293B"/>' +
      '  <polygon points="198,64 110,88 110,94 198,70" fill="#334155"/>' +
      '  <!-- NVMe Controller Die (Crimson Thermal Accent) -->' +
      '  <polygon points="74,54 98,60.5 74,67 50,60.5" fill="#DC2626" stroke="#FCA5A5" stroke-width="1"/>' +
      '  <!-- DRAM Cache -->' +
      '  <polygon points="103,46 120,50.8 103,55.5 86,50.8" fill="#2563EB" stroke="#93C5FD" stroke-width="0.9"/>' +
      '  <!-- 3D NAND Packages -->' +
      '  <polygon points="134,54 158,60.5 134,67 110,60.5" fill="#334155" stroke="#94A3B8" stroke-width="1"/>' +
      '  <polygon points="114,66 138,72.5 114,79 90,72.5" fill="#334155" stroke="#94A3B8" stroke-width="1"/>' +
      '  <!-- PLP Holdup Capacitors -->' +
      '  <circle cx="164" cy="64" r="4" fill="#059669" stroke="#A7F3D0" stroke-width="1"/>' +
      '  <circle cx="174" cy="61" r="4" fill="#059669" stroke="#A7F3D0" stroke-width="1"/>' +
      '  <!-- Exploded Guide Lines -->' +
      '  <line x1="26" y1="31" x2="26" y2="62" stroke="#94A3B8" stroke-width="0.9" stroke-dasharray="2 2"/>' +
      '  <line x1="194" y1="31" x2="194" y2="62" stroke="#94A3B8" stroke-width="0.9" stroke-dasharray="2 2"/>' +
      '  <text x="110" y="106" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.3" font-weight="600" fill="#475569">CTRL · DRAM · 3D NAND · PLP CAPS</text>' +
      '</svg>'
    );
  }

  function initAvatars() {
    var avatarUrl = PROFILE.meta && PROFILE.meta.avatarUrl;
    var monogram = (PROFILE.meta && PROFILE.meta.monogram) || 'GM';
    var shells = doc.querySelectorAll('[data-avatar-shell]');

    for (var i = 0; i < shells.length; i++) {
      (function (shell) {
        var img = shell.querySelector('[data-profile-avatar]');
        var fallback = shell.querySelector('.avatar-fallback');
        if (fallback) fallback.textContent = monogram;
        if (!img) return;

        if (!avatarUrl) {
          shell.classList.add('is-fallback');
          return;
        }

        img.addEventListener('error', function () {
          shell.classList.add('is-fallback');
        });

        img.addEventListener('load', function () {
          if (img.naturalWidth === 0) {
            shell.classList.add('is-fallback');
          } else {
            shell.classList.remove('is-fallback');
          }
        });

        if (img.getAttribute('src') !== avatarUrl) {
          img.setAttribute('src', avatarUrl);
        }

        if (img.complete && img.naturalWidth === 0) {
          shell.classList.add('is-fallback');
        }
      })(shells[i]);
    }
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
        var tone = toneClasses(app.badgeTone);
        var targetAttrs = app.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        var chipsHtml = (app.tags || [])
          .slice(0, 3)
          .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; })
          .join('');

        return (
          '<article class="feature-card' + tone.card + '">' +
          '  <div class="feature-preview feature-preview-top">' +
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
          '      <div class="chip-row" style="margin-bottom: 9px;">' + chipsHtml + '</div>' +
          '      <div class="feature-actions">' +
          '        <a href="' + esc(app.href) + '" class="btn ' + tone.btn + ' btn-sm"' + targetAttrs + '>' +
          '          <span>' + esc(app.ctaLabel) + '</span>' + arrowUpRightSvg() +
          '        </a>' +
          (app.repoUrl
            ? '<a href="' + esc(app.repoUrl) + '" class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer">Repo</a>'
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
        var tone = toneClasses(app.badgeTone);
        var targetAttrs = app.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        var highlightsHtml = (app.highlights || [])
          .map(function (h) { return '<li>' + esc(h) + '</li>'; })
          .join('');
        var tagsHtml = (app.tags || [])
          .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; })
          .join('');

        return (
          '<article class="feature-card lab-card-vertical' + tone.card + '">' +
          '  <div class="feature-preview feature-preview-top">' +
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
          '        <a href="' + esc(app.href) + '" class="btn ' + tone.btn + ' btn-sm"' + targetAttrs + '>' +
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
      '      This platform is engineered so new simulators, hardware visualizers, and specification explorers plug in without touching layout code. ' +
      '      Drop any static tool under <code class="mono">./&lt;lab-slug&gt;/index.html</code> (or link a GitHub Pages app) and register one descriptor object inside <code class="mono">js/profile-data.js</code>.' +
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
        var liveBtnClass = repo.category === 'specs' ? 'btn-emerald' : 'btn-primary';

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
            ? '<a href="' + esc(repo.liveUrl) + '" class="btn ' + liveBtnClass + ' btn-sm"' + liveTarget + '>' +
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
    initAvatars();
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
