/* ==========================================================================
   ARCHSTACK — Compute, Memory & NVMe Systems Explorer
   Classic Vanilla JS (No build step · HTTP + file:// compatible)
   Integrates:
     - window.ATLAS_DATA
     - window.ATLAS_VISUALS / ATLAS_VIEW_LABELS / ATLAS_KIND_LABELS
     - window.ATLAS_ANNOTATE / window.ATLAS_LABELS
     - window.ATLAS_DIAGRAM_ENGINE / window.ATLAS_DIAGRAMS
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     APPLICATION STATE
     ------------------------------------------------------------------------ */
  const state = {
    browseMode: 'carousel',       // 'carousel' | 'grid'
    activeTrack: 'all',
    activeLayer: 'all',
    activeField: 'all',
    searchQuery: '',

    activePlateId: null,
    activeDatasheetTab: 'overview', // 'overview' | 'submodules' | 'rationale'
    plateViewOverride: new Map(),   // entityId -> '3d' | 'diagram'
    plateLabelMode: new Map(),      // entityId -> 'full' | 'pins' | 'off'
    plateSpeed: new Map(),          // entityId -> 0.5 | 1 | 1.5
    failedImages: new Set(),

    modalEntityId: null,
    modalView: '3d',
    modalLabelMode: 'full',
    modalSpeed: 1
  };

  /* Data Indexes */
  let dataStore = null;
  const entityMap = new Map();
  const trackMap = new Map();
  const layerMap = new Map();
  const reverseConnMap = new Map();
  const searchIndexMap = new Map();
  let canonicalFields = [];

  /* Mounted Visual Controllers */
  let stageInstance = null;
  let modalInstance = null;
  let activeWalkthrough = null;   // { key, pause }

  /* UI Helpers */
  let toastTimer = null;
  let lastFocusedElement = null;
  let initialStepPending = null;  // { entityId, step }
  let lastMountedPrimerTrack = null;
  let skDrawerHandledEsc = false;

  /* DOM Cache */
  const dom = {};

  /* ------------------------------------------------------------------------
     ENVIRONMENT-AWARE URL RESOLVERS
     ------------------------------------------------------------------------ */
  function isEmbeddedInArchStack() {
    const path = (window.location && window.location.pathname) || '';
    return path.toLowerCase().indexOf('/archstack/') !== -1;
  }

  function resolvePortfolioUrl() {
    return isEmbeddedInArchStack() ? '../index.html' : 'https://guymdls.github.io/';
  }

  function resolveEssd3dUrl() {
    return isEmbeddedInArchStack() ? '../ssd-3d/index.html' : 'https://guymdls.github.io/ssd-3d/';
  }

  /* ------------------------------------------------------------------------
     UTILITY HELPERS
     ------------------------------------------------------------------------ */
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRichText(value) {
    const html = escapeHtml(value).replace(/`([^`]+)`/g, '<code>$1</code>');
    return window.SuiteKit ? window.SuiteKit.linkify(html) : html;
  }

  function sanitizeColor(color, fallback) {
    const safeFallback = fallback || '#2563EB';
    if (typeof color !== 'string') return safeFallback;
    const trimmed = color.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed) || /^rgba?\([0-9.,\s%]+\)$/.test(trimmed)) {
      return trimmed;
    }
    return safeFallback;
  }

  function formatPlateNumber(num) {
    if (num === null || num === undefined) return '00';
    const str = String(num).replace(/^#/, '').trim();
    return /^\d+$/.test(str) ? str.padStart(2, '0') : str;
  }

  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      dom.toast.hidden = true;
    }, 2800);
  }

  function getLayerColor(layerId) {
    const layer = layerMap.get(layerId);
    return sanitizeColor(layer && layer.color, '#2563EB');
  }

  function getLayerCode(layerId) {
    const layer = layerMap.get(layerId);
    return (layer && layer.code) ? layer.code : String(layerId || '').toUpperCase();
  }

  function getCompactLayerLabel(layer) {
    if (!layer) return '';
    const map = {
      'high-level': 'System',
      'lower-level': 'Interconnects',
      'per-module': 'Internals',
      'nvme-topologies': 'NVMe'
    };
    const suffix = map[layer.id] || layer.shortName || layer.name || '';
    return (layer.code ? (layer.code + ' ') : '') + suffix;
  }

  function getTrackById(trackId) {
    return trackMap.get(trackId) || null;
  }

  function getPrimerIdForTrack(trackId) {
    const track = getTrackById(trackId);
    if (track && track.primerId) return track.primerId;
    const fallback = {
      'all': 'suite-overview',
      'classic': 'arch-classic',
      'ai-hw': 'arch-ai-hw',
      'nvme-storage': 'arch-nvme-storage'
    };
    return fallback[trackId] || 'suite-overview';
  }

  function renderTrackPrimer(force) {
    if (!dom.skPrimerSlot || !window.SuiteKit || typeof window.SuiteKit.mountPrimer !== 'function') return;
    if (!force && lastMountedPrimerTrack === state.activeTrack) return;
    lastMountedPrimerTrack = state.activeTrack;
    const primerId = getPrimerIdForTrack(state.activeTrack);
    window.SuiteKit.mountPrimer(dom.skPrimerSlot, primerId, {
      defaultCollapsed: state.activeTrack === 'all'
    });
  }

  function getFilmstripShortName(entity) {
    const overrides = {
      'ocp-rack': 'OCP Rack',
      'server-motherboard': 'HPM / Board',
      'fullstack-os-hw': 'OS / HW Stack',
      'pcie-fabric': 'PCIe 6.0',
      'cxl-pooling': 'CXL 3.1',
      'memory-hierarchy': 'Mem Tiers',
      'bmc-ocp-dcscm': 'BMC / DC-SCM',
      'tcg-security': 'TCG / RoT',
      'nic-dpu-fabric': 'DPU / NVLink',
      'cpu-internals': 'CPU',
      'mmu-tlb': 'MMU / TLB',
      'gpu-internals': 'GPU',
      'hbm-stack': 'HBM',
      'dram-dimm': 'DDR5 DRAM',
      'hbf-stack': 'HBF',
      'nvme-essd-onfi': 'NVMe / ONFI',
      'os-kernel': 'OS Kernel',
      'nvme-direct-switch': 'NVMe Switch',
      'nvme-sriov-vfio': 'NVMe SR-IOV',
      'nvme-dualport-ha': 'Dual-Port HA',
      'nvme-of-rdma-tcp': 'NVMe-oF',
      'nvme-gpudirect-p2p': 'GDS / P2P',
      'nvme-zns-fdp-cs': 'ZNS / FDP'
    };
    return overrides[entity.id] || entity.acronym || entity.title || entity.id;
  }

  /* ------------------------------------------------------------------------
     VISUAL CONFIG HELPERS (Strictly Cutaway Art & Block Diagram — NO live3d)
     ------------------------------------------------------------------------ */
  function getVisualConfig(entityId) {
    const map = window.ATLAS_VISUALS;
    const entity = entityMap.get(entityId);
    if (map && map[entityId]) {
      const cfg = map[entityId];
      const rawViews = Array.isArray(cfg.views) ? cfg.views : ['diagram'];
      const views = rawViews.filter(function (v) { return v === '3d' || v === 'diagram'; });
      const cleanViews = views.length ? views : ['diagram'];
      const primary = cleanViews.indexOf(cfg.primary) !== -1 ? cfg.primary : cleanViews[0];
      return {
        kind: cfg.kind || 'concept',
        primary: primary,
        views: cleanViews,
        artRole: cfg.artRole || 'illustrative',
        rationale: cfg.rationale || ''
      };
    }
    if (entity && !entity.imagePath) {
      return {
        kind: 'concept',
        primary: 'diagram',
        views: ['diagram'],
        artRole: 'illustrative',
        rationale: 'Protocol, topology, or workload architecture represented as an animated block diagram.'
      };
    }
    return {
      kind: 'hardware',
      primary: '3d',
      views: ['3d', 'diagram'],
      artRole: 'hardware',
      rationale: 'Physical computing subsystem cutaway.'
    };
  }

  function getViewTabLabel(view, config) {
    const labels = window.ATLAS_VIEW_LABELS || {};
    if (view === '3d') {
      const map3d = labels['3d'];
      if (map3d && typeof map3d === 'object') {
        return map3d[config.artRole] || map3d.hardware || 'Cutaway Art';
      }
      if (config.artRole === 'physical-view') return 'Physical View';
      if (config.artRole === 'illustrative') return 'Concept Art';
      return 'Cutaway Art';
    }
    if (view === 'diagram') return labels.diagram || 'Block Diagram';
    return String(view).toUpperCase();
  }

  function getKindInfo(kind) {
    const map = window.ATLAS_KIND_LABELS || {};
    if (map[kind]) return map[kind];
    if (kind === 'hybrid') return { label: 'Hardware + Protocol', note: 'Diagram primary · physical view kept' };
    if (kind === 'concept') return { label: 'Concept / Software', note: 'Block diagram primary' };
    return { label: 'Hardware', note: 'Cutaway art primary' };
  }

  function getPlateActiveView(entityId) {
    const cfg = getVisualConfig(entityId);
    if (state.plateViewOverride.has(entityId)) {
      const override = state.plateViewOverride.get(entityId);
      if (cfg.views.indexOf(override) !== -1) return override;
    }
    return cfg.primary;
  }

  function getPlateLabelMode(entityId) {
    return state.plateLabelMode.has(entityId) ? state.plateLabelMode.get(entityId) : 'full';
  }

  function getPlateSpeed(entityId) {
    return state.plateSpeed.has(entityId) ? state.plateSpeed.get(entityId) : 1;
  }

  function hasAnnotationsFor(entityId) {
    return !!(window.ATLAS_ANNOTATE && typeof window.ATLAS_ANNOTATE.has === 'function' && window.ATLAS_ANNOTATE.has(entityId));
  }

  function hasDiagramFor(entityId) {
    return !!(window.ATLAS_DIAGRAM_ENGINE && typeof window.ATLAS_DIAGRAM_ENGINE.mount === 'function' &&
      typeof window.ATLAS_DIAGRAM_ENGINE.has === 'function' && window.ATLAS_DIAGRAM_ENGINE.has(entityId));
  }

  /* ------------------------------------------------------------------------
     SINGLE-ACTIVE WALKTHROUGH COORDINATOR
     ------------------------------------------------------------------------ */
  function claimWalkthroughPlayback(key, pauseFn) {
    if (activeWalkthrough && activeWalkthrough.key !== key) {
      try { activeWalkthrough.pause(); } catch (err) { /* noop */ }
    }
    activeWalkthrough = { key: key, pause: pauseFn };
  }

  function releaseWalkthroughPlayback(key) {
    if (activeWalkthrough && activeWalkthrough.key === key) {
      activeWalkthrough = null;
    }
  }

  function pauseAllWalkthroughs() {
    if (!activeWalkthrough) return;
    const prev = activeWalkthrough;
    activeWalkthrough = null;
    try { prev.pause(); } catch (err) { /* noop */ }
  }

  /* ------------------------------------------------------------------------
     DATA INDEXING & SEARCH
     ------------------------------------------------------------------------ */
  function buildDataIndexes() {
    entityMap.clear();
    trackMap.clear();
    layerMap.clear();
    reverseConnMap.clear();
    searchIndexMap.clear();

    const tracks = Array.isArray(dataStore.tracks) ? dataStore.tracks : [];
    tracks.forEach(function (track) {
      if (track && track.id) trackMap.set(track.id, track);
    });

    const layers = Array.isArray(dataStore.layers) ? dataStore.layers : [];
    layers.forEach(function (layer) {
      if (layer && layer.id) layerMap.set(layer.id, layer);
    });

    const entities = Array.isArray(dataStore.entities) ? dataStore.entities : [];
    const fieldSet = new Set(Array.isArray(dataStore.fields) ? dataStore.fields : []);

    entities.forEach(function (entity) {
      if (!entity || !entity.id) return;
      entityMap.set(entity.id, entity);
      reverseConnMap.set(entity.id, []);
      if (Array.isArray(entity.fields)) {
        entity.fields.forEach(function (f) { if (f) fieldSet.add(f); });
      }
    });

    canonicalFields = Array.from(fieldSet);

    entities.forEach(function (entity) {
      if (!entity || !entity.id) return;

      if (Array.isArray(entity.connections)) {
        entity.connections.forEach(function (conn) {
          if (!conn || !conn.targetId) return;
          if (!reverseConnMap.has(conn.targetId)) reverseConnMap.set(conn.targetId, []);
          reverseConnMap.get(conn.targetId).push({
            sourceId: entity.id,
            relation: conn.relation || 'interfaces with'
          });
        });
      }

      const layer = layerMap.get(entity.layer);
      const track = trackMap.get(entity.track);
      const vis = getVisualConfig(entity.id);
      const kindInfo = getKindInfo(vis.kind);
      const chunks = [
        entity.id,
        formatPlateNumber(entity.number),
        '#' + formatPlateNumber(entity.number),
        entity.track,
        track ? track.label : '',
        track ? track.short : '',
        entity.layer,
        layer ? layer.code : '',
        layer ? layer.name : '',
        entity.category,
        entity.acronym,
        entity.title,
        entity.subtitle,
        vis.kind,
        kindInfo.label,
        vis.rationale,
        Array.isArray(entity.aliases) ? entity.aliases.join(' ') : (entity.aliases || ''),
        entity.whatItDoes,
        entity.example,
        Array.isArray(entity.fields) ? entity.fields.join(' ') : ''
      ];

      if (Array.isArray(entity.specs)) {
        entity.specs.forEach(function (s) { if (s) chunks.push(s.label, s.value); });
      }
      if (Array.isArray(entity.submodules)) {
        entity.submodules.forEach(function (sub) { if (sub) chunks.push(sub.name, sub.role); });
      }
      if (Array.isArray(entity.connections)) {
        entity.connections.forEach(function (conn) {
          if (!conn) return;
          const target = entityMap.get(conn.targetId);
          chunks.push(conn.targetId, conn.relation);
          if (target) chunks.push(target.title, target.acronym);
        });
      }

      let combined = chunks.filter(Boolean).join(' ').toLowerCase();
      if (combined.indexOf('onfi') !== -1 && combined.indexOf('ofni') === -1) combined += ' ofni';
      else if (combined.indexOf('ofni') !== -1 && combined.indexOf('onfi') === -1) combined += ' onfi';
      searchIndexMap.set(entity.id, combined);
    });
  }

  function entityMatchesQuery(entity, query) {
    const trimmed = (query || '').trim().toLowerCase();
    if (!trimmed) return true;
    const haystack = searchIndexMap.get(entity.id) || '';
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    return tokens.every(function (token) {
      if (haystack.indexOf(token) !== -1) return true;
      if (token === 'ofni' && haystack.indexOf('onfi') !== -1) return true;
      if (token === 'onfi' && haystack.indexOf('ofni') !== -1) return true;
      return false;
    });
  }

  function getFilteredEntities(options) {
    const opts = options || {};
    const trackFilter = opts.ignoreTrack ? 'all' : state.activeTrack;
    const layerFilter = opts.ignoreLayer ? 'all' : state.activeLayer;
    const fieldFilter = opts.ignoreField ? 'all' : state.activeField;
    const query = opts.ignoreSearch ? '' : state.searchQuery;

    return dataStore.entities.filter(function (entity) {
      if (trackFilter !== 'all' && entity.track !== trackFilter) return false;
      if (layerFilter !== 'all' && entity.layer !== layerFilter) return false;
      if (fieldFilter !== 'all') {
        if (!Array.isArray(entity.fields) || entity.fields.indexOf(fieldFilter) === -1) return false;
      }
      return entityMatchesQuery(entity, query);
    });
  }

  /* ------------------------------------------------------------------------
     URL STATE SYNC (Safe for HTTP & file://)
     ------------------------------------------------------------------------ */
  function syncUrlState() {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    if (window.location && window.location.protocol === 'file:') return;
    try {
      const currentParams = new URLSearchParams(window.location.search || '');
      const params = new URLSearchParams();
      if (state.browseMode === 'grid') {
        params.set('mode', 'grid');
      }
      if (state.activeTrack !== 'all') {
        params.set('track', state.activeTrack);
      }
      if (state.activeLayer !== 'all') {
        params.set('layer', state.activeLayer);
      }
      if (state.activeField !== 'all') {
        params.set('field', state.activeField);
      }
      if (state.searchQuery.trim()) {
        params.set('q', state.searchQuery.trim());
      }
      if (state.browseMode === 'carousel' && state.activePlateId) {
        params.set('plate', state.activePlateId);
        const view = getPlateActiveView(state.activePlateId);
        const cfg = getVisualConfig(state.activePlateId);
        if (view !== cfg.primary) {
          params.set('tab', view);
        }
      }
      if (currentParams.get('journey')) {
        params.set('journey', currentParams.get('journey'));
        if (currentParams.get('j')) {
          params.set('j', currentParams.get('j'));
        }
      }
      const qs = params.toString();
      const nextUrl = window.location.pathname + (qs ? ('?' + qs) : '');
      window.history.replaceState(null, '', nextUrl);
    } catch (err) {
      /* ignore restricted history environments */
    }
  }

  /* ------------------------------------------------------------------------
     HEADER, LAYER TABS & FILTER BAR
     ------------------------------------------------------------------------ */
  function hydrateStaticChrome() {
    const portfolioUrl = resolvePortfolioUrl();
    const essdUrl = resolveEssd3dUrl();

    if (dom.backPortfolioLink) dom.backPortfolioLink.href = portfolioUrl;
    if (dom.footerPortfolioLink) dom.footerPortfolioLink.href = portfolioUrl;
    if (dom.headerEssdLink) dom.headerEssdLink.href = essdUrl;
    if (dom.footerEssdLink) dom.footerEssdLink.href = essdUrl;
    if (dom.stageEssdCta) dom.stageEssdCta.href = essdUrl;
    if (dom.modalEssdCta) dom.modalEssdCta.href = essdUrl;

    const meta = dataStore.meta || {};
    if (dom.brandTitle && meta.title) dom.brandTitle.textContent = meta.title;
    if (dom.brandSubtitle && meta.subtitle) {
      dom.brandSubtitle.textContent = meta.subtitle;
    }

    /* Build Primary 3-Track Switcher dynamically from ATLAS_DATA.tracks */
    const tracks = Array.isArray(dataStore.tracks) ? dataStore.tracks : [];
    const layers = Array.isArray(dataStore.layers) ? dataStore.layers : [];
    const total = dataStore.entities.length;

    if (dom.trackSwitcherTabs && tracks.length) {
      dom.trackSwitcherTabs.innerHTML = tracks.map(function (track) {
        const count = track.id === 'all'
          ? total
          : dataStore.entities.filter(function (e) { return e.track === track.id; }).length;
        const accent = sanitizeColor(track.accent, '#0F172A');
        const isDefault = track.id === state.activeTrack;
        return (
          '<button type="button" class="track-pill' + (isDefault ? ' is-active' : '') + '" ' +
            'role="tab" aria-selected="' + (isDefault ? 'true' : 'false') + '" ' +
            'data-track-id="' + escapeHtml(track.id) + '" ' +
            'style="--track-accent:' + accent + '" ' +
            'title="' + escapeHtml(track.label || '') + ' (' + count + ' plates)">' +
            '<span class="track-dot" aria-hidden="true"></span>' +
            '<span class="track-label-full">' + escapeHtml(track.label || track.short || track.id) + '</span>' +
            '<span class="track-label-short">' + escapeHtml(track.short || track.label || track.id) + '</span>' +
            '<span class="track-count">' + count + '</span>' +
          '</button>'
        );
      }).join('');
    }

    /* Build Layer Selector Tabs dynamically from ATLAS_DATA.layers */
    if (dom.headerLayerNav) {
      const layerBtns = layers.map(function (layer) {
        const count = dataStore.entities.filter(function (e) { return e.layer === layer.id; }).length;
        const color = sanitizeColor(layer.color, '#2563EB');
        return (
          '<button type="button" class="nav-pill" data-layer-nav="' + escapeHtml(layer.id) + '" title="' + escapeHtml(layer.name || '') + '">' +
            '<span class="layer-dot" style="--dot-color:' + color + '" aria-hidden="true"></span>' +
            '<span>' + escapeHtml(getCompactLayerLabel(layer)) + '</span>' +
            '<span class="pill-count">' + count + '</span>' +
          '</button>'
        );
      }).join('');

      dom.headerLayerNav.innerHTML =
        '<button type="button" class="nav-pill is-active" data-layer-nav="all">' +
          '<span>All</span>' +
          '<span class="pill-count">' + total + '</span>' +
        '</button>' +
        layerBtns;
    }
  }

  function updateTrackSwitcherUI() {
    if (!dom.trackSwitcherTabs) return;
    dom.trackSwitcherTabs.querySelectorAll('[data-track-id]').forEach(function (btn) {
      const active = btn.getAttribute('data-track-id') === state.activeTrack;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function updateHeaderNavUI() {
    if (!dom.headerLayerNav) return;
    dom.headerLayerNav.querySelectorAll('[data-layer-nav]').forEach(function (btn) {
      const active = btn.getAttribute('data-layer-nav') === state.activeLayer;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function updateBrowseModeUI() {
    document.querySelectorAll('[data-browse-mode]').forEach(function (btn) {
      const active = btn.getAttribute('data-browse-mode') === state.browseMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderFieldPopoverList() {
    if (!dom.fieldFilterList) return;
    const baseMatches = getFilteredEntities({ ignoreField: true });

    const counts = new Map();
    canonicalFields.forEach(function (f) { counts.set(f, 0); });
    baseMatches.forEach(function (entity) {
      if (!Array.isArray(entity.fields)) return;
      entity.fields.forEach(function (f) {
        counts.set(f, (counts.get(f) || 0) + 1);
      });
    });

    const allActive = state.activeField === 'all';
    const itemsHtml = [
      '<button type="button" class="field-option' + (allActive ? ' is-active' : '') + '" role="option" aria-selected="' + (allActive ? 'true' : 'false') + '" data-field-opt="all">' +
        '<span>All Fields</span>' +
        '<span class="field-option-count">' + baseMatches.length + '</span>' +
      '</button>'
    ];

    canonicalFields.forEach(function (field) {
      const cnt = counts.get(field) || 0;
      const isActive = state.activeField === field;
      itemsHtml.push(
        '<button type="button" class="field-option' + (isActive ? ' is-active' : '') + '" role="option" aria-selected="' + (isActive ? 'true' : 'false') + '" data-field-opt="' + escapeHtml(field) + '">' +
          '<span>' + escapeHtml(field) + '</span>' +
          '<span class="field-option-count">' + cnt + '</span>' +
        '</button>'
      );
    });

    dom.fieldFilterList.innerHTML = itemsHtml.join('');

    if (dom.fieldFilterLabel && dom.fieldFilterBtn) {
      if (state.activeField === 'all') {
        dom.fieldFilterLabel.textContent = 'All Fields (' + baseMatches.length + ')';
        dom.fieldFilterBtn.classList.remove('has-selection');
      } else {
        const cnt = counts.get(state.activeField) || 0;
        dom.fieldFilterLabel.textContent = state.activeField + ' (' + cnt + ')';
        dom.fieldFilterBtn.classList.add('has-selection');
      }
    }
  }

  function setFieldPopoverOpen(isOpen) {
    if (!dom.fieldFilterPopover || !dom.fieldFilterBtn) return;
    dom.fieldFilterPopover.hidden = !isOpen;
    dom.fieldFilterBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  function updateFilterBarStatus(matchCount) {
    const total = dataStore.entities.length;
    const hasSearch = state.searchQuery.trim().length > 0;
    const hasFilter = state.activeTrack !== 'all' || state.activeLayer !== 'all' || state.activeField !== 'all' || hasSearch;

    if (dom.searchClearBtn) dom.searchClearBtn.hidden = !hasSearch;
    if (dom.searchKbd) dom.searchKbd.hidden = hasSearch;
    if (dom.resetFiltersBtn) dom.resetFiltersBtn.hidden = !hasFilter;

    if (dom.resultCounter) {
      dom.resultCounter.textContent = hasFilter
        ? (matchCount + ' / ' + total + ' plates')
        : (total + ' plates');
    }

    /* Compact active filter chips */
    if (dom.activeFilterChips) {
      const chips = [];
      if (state.activeTrack !== 'all') {
        const track = getTrackById(state.activeTrack);
        chips.push(
          '<span class="active-chip">' +
            '<span>' + escapeHtml(track ? (track.short || track.label) : state.activeTrack) + '</span>' +
            '<button type="button" class="active-chip-remove" data-clear-filter="track" aria-label="Clear track filter">&times;</button>' +
          '</span>'
        );
      }
      if (state.activeLayer !== 'all') {
        const layer = layerMap.get(state.activeLayer);
        chips.push(
          '<span class="active-chip">' +
            '<span>' + escapeHtml(layer ? getCompactLayerLabel(layer) : state.activeLayer) + '</span>' +
            '<button type="button" class="active-chip-remove" data-clear-filter="layer" aria-label="Clear layer filter">&times;</button>' +
          '</span>'
        );
      }
      if (state.activeField !== 'all') {
        chips.push(
          '<span class="active-chip">' +
            '<span>' + escapeHtml(state.activeField) + '</span>' +
            '<button type="button" class="active-chip-remove" data-clear-filter="field" aria-label="Clear field filter">&times;</button>' +
          '</span>'
        );
      }
      if (hasSearch) {
        chips.push(
          '<span class="active-chip">' +
            '<span>&ldquo;' + escapeHtml(state.searchQuery.trim()) + '&rdquo;</span>' +
            '<button type="button" class="active-chip-remove" data-clear-filter="search" aria-label="Clear search query">&times;</button>' +
          '</span>'
        );
      }
      dom.activeFilterChips.innerHTML = chips.join('');
      dom.activeFilterChips.hidden = chips.length === 0;
    }
  }

  /* ------------------------------------------------------------------------
     VISUAL MOUNTING ENGINE (Shared by Carousel Stage & Fullscreen Modal)
     ------------------------------------------------------------------------ */
  function buildPartsChipsHtml(items) {
    return items.map(function (it) {
      const n = escapeHtml(it.n);
      const label = escapeHtml(it.label || '');
      const sub = it.sub ? escapeHtml(it.sub) : '';
      return (
        '<button type="button" class="part-chip" data-part-n="' + n + '" title="' + label + (sub ? ' — ' + sub : '') + '">' +
          '<span class="part-chip-num">' + n + '</span>' +
          '<span class="part-chip-label">' + label + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function highlightPartChipIn(chipsWrap, n) {
    if (!chipsWrap) return;
    chipsWrap.querySelectorAll('.part-chip').forEach(function (chip) {
      const active = n !== null && n !== undefined && String(chip.getAttribute('data-part-n')) === String(n);
      chip.classList.toggle('is-active', active);
    });
  }

  function bindPartChipHover(chipsWrap, getAnnoCtl) {
    if (!chipsWrap || chipsWrap.dataset.chipsBound === '1') return;
    chipsWrap.dataset.chipsBound = '1';

    chipsWrap.addEventListener('mouseover', function (evt) {
      const chip = evt.target.closest('.part-chip');
      if (!chip) return;
      const n = chip.getAttribute('data-part-n');
      highlightPartChipIn(chipsWrap, n);
      const ctl = getAnnoCtl();
      if (ctl && typeof ctl.highlight === 'function') ctl.highlight(n);
    });

    chipsWrap.addEventListener('mouseout', function (evt) {
      const chip = evt.target.closest('.part-chip');
      if (!chip) return;
      if (evt.relatedTarget && chip.contains(evt.relatedTarget)) return;
      highlightPartChipIn(chipsWrap, null);
      const ctl = getAnnoCtl();
      if (ctl && typeof ctl.highlight === 'function') ctl.highlight(null);
    });

    chipsWrap.addEventListener('focusin', function (evt) {
      const chip = evt.target.closest('.part-chip');
      if (!chip) return;
      const n = chip.getAttribute('data-part-n');
      highlightPartChipIn(chipsWrap, n);
      const ctl = getAnnoCtl();
      if (ctl && typeof ctl.highlight === 'function') ctl.highlight(n);
    });

    chipsWrap.addEventListener('focusout', function (evt) {
      const chip = evt.target.closest('.part-chip');
      if (!chip) return;
      highlightPartChipIn(chipsWrap, null);
      const ctl = getAnnoCtl();
      if (ctl && typeof ctl.highlight === 'function') ctl.highlight(null);
    });
  }

  function formatDiagramStepLabel(index, totalSteps, firstStepTitle) {
    if (totalSteps <= 0) return 'Overview';
    const hasOverviewZero = typeof firstStepTitle === 'string' && /^overview/i.test(firstStepTitle.trim());
    if (hasOverviewZero) {
      const nSteps = Math.max(0, totalSteps - 1);
      if (index === 0) return nSteps > 0 ? ('Overview · ' + nSteps + ' steps') : 'Overview';
      return 'Step ' + index + ' / ' + nSteps;
    }
    return 'Step ' + (index + 1) + ' / ' + totalSteps;
  }

  function updateWalkthroughBarUI(barEl, info) {
    if (!barEl) return;
    const playBtn = barEl.querySelector('.wt-play');
    const prevBtn = barEl.querySelector('.wt-prev');
    const nextBtn = barEl.querySelector('.wt-next');
    const badgeEl = barEl.querySelector('.wt-step-badge');
    const titleEl = barEl.querySelector('.wt-caption-title');
    const textEl = barEl.querySelector('.wt-caption-text');

    if (playBtn) {
      const playing = !!info.playing;
      playBtn.classList.toggle('is-playing', playing);
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.innerHTML = playing ? '&#10074;&#10074; Pause' : '&#9654; Play walkthrough';
      playBtn.disabled = !!info.disabled;
    }
    if (prevBtn) prevBtn.disabled = !!info.disabled;
    if (nextBtn) nextBtn.disabled = !!info.disabled;
    if (badgeEl) badgeEl.textContent = info.stepLabel || 'Overview';
    if (titleEl) titleEl.textContent = info.title || 'Overview';
    if (textEl) textEl.innerHTML = formatRichText(info.text || '');

    barEl.querySelectorAll('.speed-btn').forEach(function (btn) {
      const spd = Number(btn.getAttribute('data-stage-wt-speed') || btn.getAttribute('data-modal-wt-speed'));
      const active = spd === info.speed;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function destroyVisualRecord(record, playbackKey) {
    if (!record) return;
    releaseWalkthroughPlayback(playbackKey);
    if (record.annoCtl && typeof record.annoCtl.destroy === 'function') {
      try { record.annoCtl.destroy(); } catch (e) { /* noop */ }
      record.annoCtl = null;
    }
    if (record.diagCtl && typeof record.diagCtl.destroy === 'function') {
      try { record.diagCtl.destroy(); } catch (e) { /* noop */ }
      record.diagCtl = null;
    }
  }

  function mountVisualInto(opts) {
    const entity = entityMap.get(opts.entityId);
    const cfg = getVisualConfig(opts.entityId);
    const record = {
      entityId: opts.entityId,
      view: opts.view,
      annoCtl: null,
      diagCtl: null,
      wtState: {
        playing: false,
        stepIndex: 0,
        steps: [],
        speed: opts.speed || 1,
        disabled: false
      }
    };

    function renderWt(title, text, stepLabel, disabled) {
      record.wtState.disabled = !!disabled;
      updateWalkthroughBarUI(opts.walkthroughBar, {
        playing: record.wtState.playing,
        stepLabel: stepLabel,
        title: title,
        text: text,
        speed: record.wtState.speed,
        disabled: !!disabled
      });
    }

    if (opts.partsStrip) opts.partsStrip.hidden = true;
    if (opts.walkthroughBar) opts.walkthroughBar.hidden = true;
    if (opts.labelsControl) opts.labelsControl.hidden = true;

    /* ---------------- CUTAWAY ART / PHYSICAL VIEW / CONCEPT ART ---------------- */
    if (opts.view === '3d') {
      const hasAnno = hasAnnotationsFor(opts.entityId);
      if (opts.labelsControl) opts.labelsControl.hidden = !hasAnno;

      if (hasAnno && opts.artHost) {
        try {
          const ctl = window.ATLAS_ANNOTATE.mount(opts.artHost, opts.entityId, {
            img: opts.artImg || null,
            mode: opts.labelMode || 'full',
            autoCompact: true,
            compactBelow: 520,
            onHover: function (n) {
              highlightPartChipIn(opts.partsChips, n);
            }
          });
          record.annoCtl = ctl;

          const items = typeof ctl.getItems === 'function' ? ctl.getItems() : [];
          if (items.length > 0 && opts.partsStrip && opts.partsChips) {
            opts.partsChips.innerHTML = buildPartsChipsHtml(items);
            opts.partsStrip.hidden = false;
            bindPartChipHover(opts.partsChips, function () {
              return opts.getLiveRecord ? (opts.getLiveRecord() && opts.getLiveRecord().annoCtl) : record.annoCtl;
            });
          }

          window.requestAnimationFrame(function () {
            if (record.annoCtl && typeof record.annoCtl.refresh === 'function') {
              record.annoCtl.refresh();
            }
          });
        } catch (err) {
          console.error('[ArchStack] Failed to mount annotations for ' + opts.entityId + ':', err);
        }
      }
      return record;
    }

    /* ---------------- BLOCK DIAGRAM VIEW ---------------- */
    if (opts.view === 'diagram') {
      if (!opts.diagHost) return record;
      opts.diagHost.innerHTML = '';

      if (!hasDiagramFor(opts.entityId)) {
        opts.diagHost.innerHTML =
          '<div class="stage-placeholder">' +
            '<span class="placeholder-code">BLOCK DIAGRAM &middot; #' + escapeHtml(formatPlateNumber(entity.number)) + '</span>' +
            '<p class="placeholder-desc">' + escapeHtml(cfg.rationale || entity.subtitle || 'Interactive diagram unavailable.') + '</p>' +
          '</div>';
        return record;
      }

      if (opts.walkthroughBar) opts.walkthroughBar.hidden = false;

      const startStep = (opts.initialStep !== null && opts.initialStep !== undefined && !isNaN(opts.initialStep))
        ? Math.max(0, Math.floor(opts.initialStep))
        : 0;

      try {
        const ctl = window.ATLAS_DIAGRAM_ENGINE.mount(opts.diagHost, opts.entityId, {
          autoplay: false,
          speed: record.wtState.speed,
          step: startStep,
          showCaption: false,
          controls: false,
          fit: 'width',
          onStep: function (idx, stepObj) {
            record.wtState.stepIndex = idx;
            const allSteps = (ctl && typeof ctl.getSteps === 'function') ? ctl.getSteps() : [];
            const total = ctl ? (ctl.stepCount || allSteps.length) : allSteps.length;
            const firstTitle = allSteps[0] ? allSteps[0].title : 'Overview';
            const st = stepObj || allSteps[idx] || {};
            renderWt(
              st.title || (idx === 0 ? (entity.title + ' — Overview') : ('Step ' + idx)),
              st.text || entity.subtitle || '',
              formatDiagramStepLabel(idx, total, firstTitle),
              total <= 1
            );
          },
          onPlayState: function (isPlaying) {
            record.wtState.playing = !!isPlaying;
            if (isPlaying) {
              claimWalkthroughPlayback(opts.playbackKey, function () {
                if (record.diagCtl && typeof record.diagCtl.pause === 'function') {
                  record.diagCtl.pause();
                }
              });
            } else {
              releaseWalkthroughPlayback(opts.playbackKey);
            }
            const cur = (ctl && typeof ctl.getStep === 'function') ? ctl.getStep() : (record.wtState.stepIndex || 0);
            const allSteps = (ctl && typeof ctl.getSteps === 'function') ? ctl.getSteps() : [];
            const total = ctl ? (ctl.stepCount || allSteps.length) : allSteps.length;
            const st = allSteps[cur] || {};
            renderWt(
              st.title || (cur === 0 ? (entity.title + ' — Overview') : ('Step ' + cur)),
              st.text || entity.subtitle || '',
              formatDiagramStepLabel(cur, total, allSteps[0] ? allSteps[0].title : 'Overview'),
              total <= 1
            );
          }
        });

        record.diagCtl = ctl;

        const allSteps = typeof ctl.getSteps === 'function' ? ctl.getSteps() : [];
        const curIdx = typeof ctl.getStep === 'function' ? ctl.getStep() : startStep;
        const total = ctl.stepCount || allSteps.length;
        const curStep = allSteps[curIdx] || {};
        record.wtState.stepIndex = curIdx;
        record.wtState.steps = allSteps;
        renderWt(
          curStep.title || (curIdx === 0 ? (entity.title + ' — Overview') : ('Step ' + curIdx)),
          curStep.text || entity.subtitle || '',
          formatDiagramStepLabel(curIdx, total, allSteps[0] ? allSteps[0].title : 'Overview'),
          total <= 1
        );
      } catch (err) {
        console.error('[ArchStack] Failed to mount diagram for ' + opts.entityId + ':', err);
      }
      return record;
    }

    return record;
  }

  function handleWalkthroughAction(record, playbackKey, barEl, action, payload) {
    if (!record || record.view !== 'diagram' || !record.diagCtl) return;
    const ctl = record.diagCtl;

    if (action === 'playToggle') {
      if (typeof ctl.isPlaying === 'function' && ctl.isPlaying()) {
        ctl.pause();
      } else {
        claimWalkthroughPlayback(playbackKey, function () {
          if (record.diagCtl && typeof record.diagCtl.pause === 'function') record.diagCtl.pause();
        });
        ctl.play();
      }
    } else if (action === 'next') {
      if (typeof ctl.next === 'function') ctl.next();
    } else if (action === 'prev') {
      if (typeof ctl.prev === 'function') ctl.prev();
    } else if (action === 'speed') {
      const spd = Number(payload) || 1;
      record.wtState.speed = spd;
      if (typeof ctl.setSpeed === 'function') ctl.setSpeed(spd);
      if (barEl) {
        barEl.querySelectorAll('.speed-btn').forEach(function (b) {
          const s = Number(b.getAttribute('data-stage-wt-speed') || b.getAttribute('data-modal-wt-speed'));
          b.classList.toggle('is-active', s === spd);
          b.setAttribute('aria-pressed', s === spd ? 'true' : 'false');
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     MODE A: CAROUSEL FILMSTRIP + ACTIVE PLATE STAGE + TABBED DATASHEET
     ------------------------------------------------------------------------ */
  function destroyStageVisual() {
    if (!stageInstance) return;
    destroyVisualRecord(stageInstance, 'stage');
    stageInstance = null;
  }

  function centerFilmstripActiveItem(instant) {
    if (!dom.filmstripTrack) return;
    const activeEl = dom.filmstripTrack.querySelector('.filmstrip-item.is-active');
    if (!activeEl) return;
    const trackRect = dom.filmstripTrack.getBoundingClientRect();
    const itemRect = activeEl.getBoundingClientRect();
    const currentScroll = dom.filmstripTrack.scrollLeft;
    const targetLeft = currentScroll + (itemRect.left - trackRect.left) - (trackRect.width - itemRect.width) / 2;
    dom.filmstripTrack.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: instant ? 'auto' : 'smooth'
    });
  }

  function renderFilmstrip(matches) {
    if (!dom.filmstripTrack) return;

    dom.filmstripTrack.innerHTML = matches.map(function (entity) {
      const isActive = entity.id === state.activePlateId;
      const layerColor = getLayerColor(entity.layer);
      const layerCode = getLayerCode(entity.layer);
      const num = formatPlateNumber(entity.number);
      const shortName = getFilmstripShortName(entity);
      return (
        '<button type="button" class="filmstrip-item' + (isActive ? ' is-active' : '') + '" ' +
          'role="tab" aria-selected="' + (isActive ? 'true' : 'false') + '" ' +
          'data-plate-id="' + escapeHtml(entity.id) + '" ' +
          'style="--chip-color:' + layerColor + '" ' +
          'title="#' + escapeHtml(num) + ' · ' + escapeHtml(entity.title) + '">' +
          '<span class="filmstrip-top">' +
            '<span class="filmstrip-num"><span class="filmstrip-dot" aria-hidden="true"></span>#' + escapeHtml(num) + '</span>' +
            '<span class="filmstrip-layer">' + escapeHtml(layerCode) + '</span>' +
          '</span>' +
          '<span class="filmstrip-label">' + escapeHtml(shortName) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function updateStageLabelModeUI(mode) {
    if (!dom.stageLabelsControl) return;
    dom.stageLabelsControl.querySelectorAll('[data-stage-label-mode]').forEach(function (btn) {
      const active = btn.getAttribute('data-stage-label-mode') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function updateDatasheetTabsUI() {
    if (!dom.datasheetTabs) return;
    dom.datasheetTabs.querySelectorAll('[data-ds-tab]').forEach(function (btn) {
      const active = btn.getAttribute('data-ds-tab') === state.activeDatasheetTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (dom.dsPanelOverview) dom.dsPanelOverview.hidden = state.activeDatasheetTab !== 'overview';
    if (dom.dsPanelSubmodules) dom.dsPanelSubmodules.hidden = state.activeDatasheetTab !== 'submodules';
    if (dom.dsPanelRationale) dom.dsPanelRationale.hidden = state.activeDatasheetTab !== 'rationale';
  }

  function renderStageDatasheet(entity, cfg) {
    const accent = sanitizeColor(entity.accentColor, getLayerColor(entity.layer));
    const kindInfo = getKindInfo(cfg.kind);

    /* Tab 1: Overview & Example */
    if (dom.dsPanelOverview) {
      const specs = Array.isArray(entity.specs) ? entity.specs : [];
      const specsHtml = specs.length > 0
        ? '<div class="spec-strip">' +
            specs.map(function (spec) {
              return (
                '<div class="spec-cell">' +
                  '<span class="spec-label">' + escapeHtml(spec.label) + '</span>' +
                  '<span class="spec-value">' + formatRichText(spec.value) + '</span>' +
                '</div>'
              );
            }).join('') +
          '</div>'
        : '';

      const fields = Array.isArray(entity.fields) ? entity.fields : [];
      const fieldsHtml = fields.length > 0
        ? '<div class="fields-inline-row">' +
            '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>RELATED FIELDS</span>' +
            '<div class="field-tags-list">' +
              fields.map(function (f) {
                const active = state.activeField === f;
                return '<button type="button" class="field-tag' + (active ? ' is-active' : '') + '" data-field-jump="' + escapeHtml(f) + '" title="Filter ArchStack by ' + escapeHtml(f) + '">' + escapeHtml(f) + '</button>';
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      dom.dsPanelOverview.innerHTML =
        specsHtml +
        '<div class="narrative-grid">' +
          '<div class="narrative-box">' +
            '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>WHAT IT DOES</span>' +
            '<p class="narrative-text">' + formatRichText(entity.whatItDoes || '') + '</p>' +
          '</div>' +
          '<div class="narrative-box is-example">' +
            '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>CONCRETE REAL-WORLD EXAMPLE</span>' +
            '<p class="narrative-text">' + formatRichText(entity.example || '') + '</p>' +
          '</div>' +
        '</div>' +
        fieldsHtml;
    }

    /* Tab 2: Submodules & Connections */
    const submodules = Array.isArray(entity.submodules) ? entity.submodules : [];
    const directConns = Array.isArray(entity.connections) ? entity.connections : [];
    const reverseConns = (reverseConnMap.get(entity.id) || []).filter(function (rev) {
      return !directConns.some(function (dc) { return dc.targetId === rev.sourceId; });
    });

    if (dom.dsSubCount) {
      dom.dsSubCount.textContent = submodules.length + ' · ' + (directConns.length + reverseConns.length);
    }

    if (dom.dsPanelSubmodules) {
      const submodulesHtml = submodules.length > 0
        ? '<div>' +
            '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>INTERNAL SUBMODULES (' + submodules.length + ')</span>' +
            '<div class="submodules-grid">' +
              submodules.map(function (sub) {
                const subColor = sanitizeColor(sub.color, accent);
                return (
                  '<div class="submodule-chip">' +
                    '<span class="submodule-dot" style="--sub-color:' + subColor + '" aria-hidden="true"></span>' +
                    '<div class="submodule-copy">' +
                      '<span class="submodule-name">' + escapeHtml(sub.name) + '</span>' +
                      '<span class="submodule-role">' + formatRichText(sub.role) + '</span>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      const directHtml = directConns.length > 0
        ? directConns.map(function (conn) {
            const target = entityMap.get(conn.targetId);
            const label = target ? ('#' + formatPlateNumber(target.number) + ' ' + (target.acronym || target.title)) : conn.targetId;
            const tAccent = target ? sanitizeColor(target.accentColor, getLayerColor(target.layer)) : accent;
            const fullTitle = target ? target.title : conn.targetId;
            return (
              '<button type="button" class="conn-pill" data-jump-entity="' + escapeHtml(conn.targetId) + '" style="--conn-accent:' + tAccent + '" title="Navigate to ' + escapeHtml(fullTitle) + '">' +
                '<span class="conn-arrow" aria-hidden="true">&rarr;</span>' +
                '<span class="conn-target">' + escapeHtml(label) + '</span>' +
                (conn.relation ? '<span class="conn-relation">&middot; ' + escapeHtml(conn.relation) + '</span>' : '') +
              '</button>'
            );
          }).join('')
        : '<p class="conn-empty">Top-level system boundary module.</p>';

      const reverseHtml = reverseConns.length > 0
        ? reverseConns.map(function (rev) {
            const src = entityMap.get(rev.sourceId);
            if (!src) return '';
            const label = '#' + formatPlateNumber(src.number) + ' ' + (src.acronym || src.title);
            const sAccent = sanitizeColor(src.accentColor, getLayerColor(src.layer));
            return (
              '<button type="button" class="conn-pill" data-jump-entity="' + escapeHtml(src.id) + '" style="--conn-accent:' + sAccent + '" title="Navigate to ' + escapeHtml(src.title) + '">' +
                '<span class="conn-arrow" aria-hidden="true">&larr;</span>' +
                '<span class="conn-target">' + escapeHtml(label) + '</span>' +
                (rev.relation ? '<span class="conn-relation">&middot; ' + escapeHtml(rev.relation) + '</span>' : '') +
              '</button>'
            );
          }).join('')
        : '<p class="conn-empty">All linked interfaces appear under Direct Interfaces.</p>';

      dom.dsPanelSubmodules.innerHTML =
        '<div class="submodules-panel-grid">' +
          submodulesHtml +
          '<div class="connections-split">' +
            '<div class="connections-group">' +
              '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>CONNECTED INTERFACES (' + directConns.length + ')</span>' +
              '<div class="connections-row">' + directHtml + '</div>' +
            '</div>' +
            '<div class="connections-group">' +
              '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>UPSTREAM &amp; PEER REFERENCES (' + reverseConns.length + ')</span>' +
              '<div class="connections-row">' + reverseHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    /* Tab 3: Why This Figure */
    if (dom.dsPanelRationale) {
      const primaryLabel = getViewTabLabel(cfg.primary, cfg);
      const availLabels = cfg.views.map(function (v) { return getViewTabLabel(v, cfg); }).join(' + ');
      dom.dsPanelRationale.innerHTML =
        '<div class="rationale-panel">' +
          '<div class="rationale-copy">' +
            '<div class="rationale-meta-row">' +
              '<span class="kind-badge kind-' + escapeHtml(cfg.kind) + '">' + escapeHtml(kindInfo.label) + '</span>' +
              '<span class="rationale-pill">Primary: ' + escapeHtml(primaryLabel) + '</span>' +
              '<span class="rationale-pill">Views: ' + escapeHtml(availLabels) + '</span>' +
            '</div>' +
            '<p class="rationale-text">' + formatRichText(cfg.rationale || 'Visual representation selected for maximum architectural clarity.') + '</p>' +
          '</div>' +
          '<button type="button" class="tech-btn" data-open-guide="1">Open Full ' + dataStore.entities.length + '-Plate Figure Guide &rarr;</button>' +
        '</div>';
    }

    if (window.SuiteKit && typeof window.SuiteKit.mountContinue === 'function') {
      window.SuiteKit.mountContinue(document.getElementById('sk-continue-slot'), 'archstack', entity.id);
    }

    updateDatasheetTabsUI();
  }

  function mountStageView(entity, view, initialStep) {
    const cfg = getVisualConfig(entity.id);
    const activeView = cfg.views.indexOf(view) !== -1 ? view : cfg.primary;

    destroyStageVisual();

    /* View Tabs active state */
    if (dom.stageViewTabs) {
      dom.stageViewTabs.querySelectorAll('[data-stage-view]').forEach(function (tab) {
        const active = tab.getAttribute('data-stage-view') === activeView;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    if (dom.stageViewTag) {
      dom.stageViewTag.textContent = getViewTabLabel(activeView, cfg).toUpperCase();
    }

    if (dom.stagePane3d) dom.stagePane3d.hidden = (activeView !== '3d');
    if (dom.stagePaneDiagram) dom.stagePaneDiagram.hidden = (activeView !== 'diagram');

    /* Plate #16 prominent 3D eSSD Model CTA */
    if (dom.stageEssdCta) {
      dom.stageEssdCta.hidden = entity.id !== 'nvme-essd-onfi';
    }

    /* Update 3D Art Image */
    if (activeView === '3d' && dom.stageArtImg && dom.stageArtFallback) {
      const hasFailed = state.failedImages.has(entity.id) || !entity.imagePath;
      dom.stageArtImg.hidden = hasFailed;
      dom.stageArtFallback.hidden = !hasFailed;
      dom.stageArtImg.alt = (entity.title || '') + ' labeled cutaway technical illustration';
      dom.stageArtImg.onerror = function () {
        state.failedImages.add(entity.id);
        dom.stageArtImg.hidden = true;
        dom.stageArtFallback.hidden = false;
      };
      if (!hasFailed) {
        dom.stageArtImg.src = entity.imagePath;
      } else {
        dom.stageArtImg.removeAttribute('src');
      }
    }

    const labelMode = getPlateLabelMode(entity.id);
    updateStageLabelModeUI(labelMode);

    stageInstance = mountVisualInto({
      entityId: entity.id,
      view: activeView,
      playbackKey: 'stage',
      artHost: dom.stageArtHost,
      artImg: dom.stageArtImg,
      artFallback: dom.stageArtFallback,
      diagHost: dom.stageDiagramHost,
      partsStrip: dom.stagePartsStrip,
      partsChips: dom.stagePartsChips,
      labelsControl: dom.stageLabelsControl,
      walkthroughBar: dom.stageWalkthroughBar,
      labelMode: labelMode,
      speed: getPlateSpeed(entity.id),
      initialStep: initialStep,
      getLiveRecord: function () { return stageInstance; }
    });
  }

  function renderActivePlateStage(matches, options) {
    const opts = options || {};
    const idx = matches.findIndex(function (e) { return e.id === state.activePlateId; });
    const entity = idx !== -1 ? matches[idx] : matches[0];
    if (!entity) return;

    const actualIdx = idx !== -1 ? idx : 0;
    state.activePlateId = entity.id;

    const accent = sanitizeColor(entity.accentColor, getLayerColor(entity.layer));
    const layerCode = getLayerCode(entity.layer);
    const plateNum = formatPlateNumber(entity.number);
    const cfg = getVisualConfig(entity.id);
    const kindInfo = getKindInfo(cfg.kind);

    if (dom.activePlateStage) {
      dom.activePlateStage.style.setProperty('--stage-accent', accent);
    }

    if (dom.stageBadges) {
      const entityTrack = getTrackById(entity.track);
      const trackPillHtml = entityTrack
        ? '<span class="track-stage-pill" style="--track-accent:' + sanitizeColor(entityTrack.accent, '#0F172A') + '" title="Track: ' + escapeHtml(entityTrack.label || '') + '">' +
            '<span class="track-dot" aria-hidden="true"></span>' +
            escapeHtml(entityTrack.short || entityTrack.label) +
          '</span>'
        : '';
      dom.stageBadges.innerHTML =
        '<span class="plate-pill">#' + escapeHtml(plateNum) + ' &middot; ' + escapeHtml(layerCode) + '</span>' +
        '<span class="acronym-pill">' + escapeHtml(entity.acronym || entity.id.toUpperCase()) + '</span>' +
        trackPillHtml +
        '<span class="kind-badge kind-' + escapeHtml(cfg.kind) + '" title="' + escapeHtml(kindInfo.note || '') + '">' + escapeHtml(kindInfo.label) + '</span>' +
        (entity.category ? '<span class="plate-category-crumb">' + escapeHtml(entity.category) + '</span>' : '');
    }

    if (dom.stageTitle) dom.stageTitle.textContent = entity.title || '';
    if (dom.stageSubtitle) dom.stageSubtitle.textContent = entity.subtitle || '';

    if (dom.stageCounter) {
      dom.stageCounter.textContent = formatPlateNumber(actualIdx + 1) + ' / ' + formatPlateNumber(matches.length);
    }
    if (dom.stagePrevBtn) dom.stagePrevBtn.disabled = matches.length <= 1;
    if (dom.stageNextBtn) dom.stageNextBtn.disabled = matches.length <= 1;

    /* View Switcher Tabs */
    if (dom.stageViewTabs) {
      dom.stageViewTabs.innerHTML = cfg.views.map(function (v) {
        const label = getViewTabLabel(v, cfg);
        return (
          '<button type="button" class="view-tab-btn" role="tab" aria-selected="false" data-stage-view="' + escapeHtml(v) + '">' +
            escapeHtml(label) +
          '</button>'
        );
      }).join('');
    }

    /* Resolve initial step if queued from URL */
    let stepToUse = null;
    if (initialStepPending && initialStepPending.entityId === entity.id) {
      stepToUse = initialStepPending.step;
      initialStepPending = null;
    }

    /* Update Filmstrip active state */
    if (dom.filmstripTrack) {
      dom.filmstripTrack.querySelectorAll('.filmstrip-item').forEach(function (btn) {
        const active = btn.getAttribute('data-plate-id') === entity.id;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      centerFilmstripActiveItem(!!opts.instantStrip);
    }

    mountStageView(entity, getPlateActiveView(entity.id), stepToUse);
    renderStageDatasheet(entity, cfg);
    syncUrlState();
  }

  /* ------------------------------------------------------------------------
     MODE B: COMPACT CARD GRID RENDERER
     ------------------------------------------------------------------------ */
  function buildDiagramThumbSvg() {
    return (
      '<svg class="diag-card-bg-glyph" viewBox="0 0 100 60" fill="none" aria-hidden="true">' +
        '<rect x="4" y="8" width="26" height="16" rx="3" stroke="currentColor" stroke-width="2"/>' +
        '<rect x="4" y="36" width="26" height="16" rx="3" stroke="currentColor" stroke-width="2"/>' +
        '<rect x="42" y="20" width="22" height="20" rx="3" stroke="currentColor" stroke-width="2"/>' +
        '<rect x="74" y="12" width="22" height="36" rx="3" stroke="currentColor" stroke-width="2"/>' +
        '<path d="M30 16H42M30 44H42M64 30H74" stroke="currentColor" stroke-width="2"/>' +
      '</svg>'
    );
  }

  function buildSummaryCardHtml(entity) {
    const accent = sanitizeColor(entity.accentColor, getLayerColor(entity.layer));
    const layerCode = getLayerCode(entity.layer);
    const num = formatPlateNumber(entity.number);
    const cfg = getVisualConfig(entity.id);
    const isCurrent = entity.id === state.activePlateId;
    const specs = Array.isArray(entity.specs) ? entity.specs : [];
    const primarySpec = specs[0];
    const twoSpecs = specs.slice(0, 2);
    const viewsSummary = cfg.views.map(function (v) { return getViewTabLabel(v, cfg); }).join(' · ');

    const hasArt = !!entity.imagePath && !state.failedImages.has(entity.id);

    const thumbHtml = hasArt
      ? '<div class="summary-thumb">' +
          '<div class="thumb-top-left">' +
            '<span class="plate-pill">#' + escapeHtml(num) + ' &middot; ' + escapeHtml(layerCode) + '</span>' +
          '</div>' +
          '<div class="thumb-top-right">' +
            '<span class="thumb-kind-pill">' + escapeHtml(getViewTabLabel(cfg.primary, cfg)) + '</span>' +
          '</div>' +
          '<img src="' + escapeHtml(entity.imagePath) + '" alt="' + escapeHtml(entity.title) + ' hardware cutaway preview" loading="lazy" decoding="async">' +
        '</div>'
      : '<div class="summary-thumb is-diagram-card">' +
          '<div class="thumb-top-left">' +
            '<span class="plate-pill">#' + escapeHtml(num) + ' &middot; ' + escapeHtml(layerCode) + '</span>' +
          '</div>' +
          '<div class="thumb-top-right">' +
            '<span class="thumb-kind-pill">Block Diagram</span>' +
          '</div>' +
          buildDiagramThumbSvg() +
          '<span class="diag-card-acronym">' + escapeHtml(entity.acronym || entity.title) + '</span>' +
          (primarySpec
            ? '<span class="diag-card-metric">' + escapeHtml(primarySpec.label) + ': ' + escapeHtml(primarySpec.value) + '</span>'
            : '') +
          (entity.category ? '<span class="diag-card-cat">' + escapeHtml(entity.category) + '</span>' : '') +
        '</div>';

    const specsHtml = twoSpecs.length > 0
      ? '<div class="summary-specs">' +
          twoSpecs.map(function (s) {
            return (
              '<div class="summary-spec-chip">' +
                '<span class="summary-spec-label">' + escapeHtml(s.label) + '</span>' +
                '<span class="summary-spec-val">' + escapeHtml(s.value) + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      : '';

    return (
      '<article class="summary-card' + (isCurrent ? ' is-current-plate' : '') + '" data-grid-plate="' + escapeHtml(entity.id) + '" tabindex="0" role="button" aria-label="Inspect #' + escapeHtml(num) + ' ' + escapeHtml(entity.title) + '" style="--card-accent:' + accent + '">' +
        thumbHtml +
        '<div class="summary-body">' +
          '<h3 class="summary-title">' + escapeHtml(entity.title) + '</h3>' +
          '<p class="summary-desc">' + escapeHtml(entity.subtitle || entity.whatItDoes || '') + '</p>' +
          specsHtml +
        '</div>' +
        '<div class="summary-footer">' +
          '<span class="summary-views-meta">' + escapeHtml(viewsSummary) + '</span>' +
          '<span class="summary-inspect-cta">Inspect Slide &rarr;</span>' +
        '</div>' +
      '</article>'
    );
  }

  function renderCardGrid(matches) {
    if (!dom.cardGridContainer) return;

    const layers = Array.isArray(dataStore.layers) ? dataStore.layers : [];
    const groupsHtml = layers.map(function (layer) {
      const layerMatches = matches.filter(function (e) { return e.layer === layer.id; });
      if (layerMatches.length === 0) return '';
      const color = sanitizeColor(layer.color, '#2563EB');
      return (
        '<div class="grid-layer-group">' +
          '<div class="grid-layer-header" style="--layer-color:' + color + '">' +
            '<div class="grid-layer-title-wrap">' +
              '<span class="layer-code-badge">' + escapeHtml(layer.code) + '</span>' +
              '<h2 class="grid-layer-title">' + escapeHtml(layer.name) + '</h2>' +
            '</div>' +
            '<span class="grid-layer-count">' + layerMatches.length + (layerMatches.length === 1 ? ' plate' : ' plates') + '</span>' +
          '</div>' +
          '<div class="summary-cards-grid">' +
            layerMatches.map(buildSummaryCardHtml).join('') +
          '</div>' +
        '</div>'
      );
    }).join('');

    dom.cardGridContainer.innerHTML = groupsHtml;
  }

  /* ------------------------------------------------------------------------
     MAIN WORKSPACE RENDER ORCHESTRATOR
     ------------------------------------------------------------------------ */
  function renderWorkspace(options) {
    const opts = options || {};
    const matches = getFilteredEntities();

    renderFieldPopoverList();
    updateFilterBarStatus(matches.length);
    updateTrackSwitcherUI();
    updateHeaderNavUI();
    updateBrowseModeUI();
    renderTrackPrimer();

    if (matches.length === 0) {
      pauseAllWalkthroughs();
      destroyStageVisual();
      if (dom.emptyState) dom.emptyState.hidden = false;
      if (dom.carouselWorkspace) dom.carouselWorkspace.hidden = true;
      if (dom.gridWorkspace) dom.gridWorkspace.hidden = true;
      return;
    }

    if (dom.emptyState) dom.emptyState.hidden = true;

    /* Ensure activePlateId belongs to current filtered set */
    const activeValid = matches.some(function (e) { return e.id === state.activePlateId; });
    if (!activeValid) {
      state.activePlateId = matches[0].id;
    }

    if (state.browseMode === 'carousel') {
      if (dom.gridWorkspace) dom.gridWorkspace.hidden = true;
      if (dom.carouselWorkspace) dom.carouselWorkspace.hidden = false;
      renderFilmstrip(matches);
      renderActivePlateStage(matches, opts);
    } else {
      pauseAllWalkthroughs();
      destroyStageVisual();
      if (dom.carouselWorkspace) dom.carouselWorkspace.hidden = true;
      if (dom.gridWorkspace) dom.gridWorkspace.hidden = false;
      renderCardGrid(matches);
      syncUrlState();
    }
  }

  /* ------------------------------------------------------------------------
     NAVIGATION & FILTER ACTIONS
     ------------------------------------------------------------------------ */
  function selectPlate(entityId, options) {
    const opts = options || {};
    const entity = entityMap.get(entityId);
    if (!entity) return;

    /* If plate is outside current filters, clear conflicting filters smoothly */
    let matches = getFilteredEntities();
    const inMatches = matches.some(function (e) { return e.id === entityId; });
    if (!inMatches) {
      state.activeTrack = 'all';
      state.activeLayer = 'all';
      state.activeField = 'all';
      state.searchQuery = '';
      if (dom.searchInput) dom.searchInput.value = '';
      matches = getFilteredEntities();
      if (!opts.silent) {
        showToast('Cleared active filters to open #' + formatPlateNumber(entity.number) + ' · ' + entity.acronym);
      }
    }

    state.activePlateId = entityId;
    if (opts.view) {
      state.plateViewOverride.set(entityId, opts.view);
    }
    if (opts.step !== undefined && opts.step !== null) {
      initialStepPending = { entityId: entityId, step: opts.step };
    }
    if (opts.switchToCarousel !== false) {
      state.browseMode = 'carousel';
    }

    renderWorkspace({ instantStrip: !!opts.instantStrip });

    if (opts.scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function stepActivePlate(delta) {
    const matches = getFilteredEntities();
    if (matches.length <= 1) return;
    const idx = matches.findIndex(function (e) { return e.id === state.activePlateId; });
    const cur = idx === -1 ? 0 : idx;
    const nextIdx = (cur + delta + matches.length) % matches.length;
    state.activePlateId = matches[nextIdx].id;
    renderActivePlateStage(matches, { instantStrip: false });
  }

  function setBrowseMode(mode) {
    if (mode !== 'carousel' && mode !== 'grid') return;
    if (state.browseMode === mode) return;
    state.browseMode = mode;
    renderWorkspace({ instantStrip: true });
  }

  function setTrackFilter(trackId) {
    state.activeTrack = trackId || 'all';
    state.activeLayer = 'all';
    renderWorkspace({ instantStrip: true });
  }

  function setLayerFilter(layerId) {
    const nextLayer = layerId || 'all';
    if (nextLayer !== 'all' && state.activeTrack !== 'all') {
      const hasOverlap = dataStore.entities.some(function (e) {
        return e.track === state.activeTrack && e.layer === nextLayer;
      });
      if (!hasOverlap) {
        state.activeTrack = 'all';
      }
    }
    state.activeLayer = nextLayer;
    renderWorkspace({ instantStrip: true });
  }

  function setFieldFilter(field) {
    state.activeField = field || 'all';
    setFieldPopoverOpen(false);
    renderWorkspace({ instantStrip: true });
  }

  function resetAllFilters(silent) {
    state.activeTrack = 'all';
    state.activeLayer = 'all';
    state.activeField = 'all';
    state.searchQuery = '';
    if (dom.searchInput) dom.searchInput.value = '';
    setFieldPopoverOpen(false);
    renderWorkspace({ instantStrip: true });
    if (!silent) showToast('Showing all ' + dataStore.entities.length + ' architecture plates');
  }

  /* ------------------------------------------------------------------------
     MODAL 1: FULLSCREEN BLUEPRINT INSPECTOR
     ------------------------------------------------------------------------ */
  function destroyModalVisual() {
    if (!modalInstance) return;
    destroyVisualRecord(modalInstance, 'modal');
    modalInstance = null;
  }

  function updateModalLabelModeUI() {
    if (!dom.modalLabelsControl) return;
    dom.modalLabelsControl.querySelectorAll('[data-modal-label-mode]').forEach(function (btn) {
      const active = btn.getAttribute('data-modal-label-mode') === state.modalLabelMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function switchModalView(view, initialStep) {
    if (!state.modalEntityId) return;
    const entity = entityMap.get(state.modalEntityId);
    if (!entity) return;
    const cfg = getVisualConfig(entity.id);
    const activeView = cfg.views.indexOf(view) !== -1 ? view : cfg.primary;
    state.modalView = activeView;

    destroyModalVisual();

    if (dom.modalViewTabs) {
      dom.modalViewTabs.querySelectorAll('[data-modal-view]').forEach(function (tab) {
        const active = tab.getAttribute('data-modal-view') === activeView;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    if (dom.modalViewTag) {
      dom.modalViewTag.textContent = getViewTabLabel(activeView, cfg).toUpperCase();
    }
    if (dom.modalEssdCta) {
      dom.modalEssdCta.hidden = entity.id !== 'nvme-essd-onfi';
    }
    if (dom.modalStage) {
      dom.modalStage.classList.toggle('is-diagram-mode', activeView === 'diagram');
    }
    if (dom.modalPane3d) dom.modalPane3d.hidden = (activeView !== '3d');
    if (dom.modalPaneDiagram) dom.modalPaneDiagram.hidden = (activeView !== 'diagram');

    if (activeView === '3d' && dom.modalArtImg && dom.modalArtFallback) {
      const hasFailed = state.failedImages.has(entity.id) || !entity.imagePath;
      dom.modalArtImg.hidden = hasFailed;
      dom.modalArtFallback.hidden = !hasFailed;
      dom.modalArtImg.alt = (entity.title || '') + ' high-resolution cutaway illustration';
      dom.modalArtImg.onerror = function () {
        state.failedImages.add(entity.id);
        dom.modalArtImg.hidden = true;
        dom.modalArtFallback.hidden = false;
      };
      if (!hasFailed) dom.modalArtImg.src = entity.imagePath;
      else dom.modalArtImg.removeAttribute('src');
    }

    updateModalLabelModeUI();

    modalInstance = mountVisualInto({
      entityId: entity.id,
      view: activeView,
      playbackKey: 'modal',
      artHost: dom.modalArtHost,
      artImg: dom.modalArtImg,
      artFallback: dom.modalArtFallback,
      diagHost: dom.modalDiagramHost,
      partsStrip: dom.modalPartsStrip,
      partsChips: dom.modalPartsChips,
      labelsControl: dom.modalLabelsControl,
      walkthroughBar: dom.modalWalkthroughBar,
      labelMode: state.modalLabelMode,
      speed: state.modalSpeed,
      initialStep: initialStep,
      getLiveRecord: function () { return modalInstance; }
    });
  }

  function renderModalChromeAndDatasheet(entity) {
    const accent = sanitizeColor(entity.accentColor, getLayerColor(entity.layer));
    const layerCode = getLayerCode(entity.layer);
    const plateNum = formatPlateNumber(entity.number);
    const cfg = getVisualConfig(entity.id);
    const kindInfo = getKindInfo(cfg.kind);
    const entityIndex = dataStore.entities.findIndex(function (e) { return e.id === entity.id; });

    if (dom.modalSheet) dom.modalSheet.style.setProperty('--modal-accent', accent);
    if (dom.modalSheet) dom.modalSheet.style.setProperty('--stage-accent', accent);

    if (dom.modalBadges) {
      dom.modalBadges.innerHTML =
        '<span class="plate-pill">#' + escapeHtml(plateNum) + ' &middot; ' + escapeHtml(layerCode) + '</span>' +
        '<span class="acronym-pill">' + escapeHtml(entity.acronym || entity.id.toUpperCase()) + '</span>' +
        '<span class="kind-badge kind-' + escapeHtml(cfg.kind) + '">' + escapeHtml(kindInfo.label) + '</span>';
    }

    if (dom.modalTitle) dom.modalTitle.textContent = entity.title || '';
    if (dom.modalSubtitle) dom.modalSubtitle.textContent = entity.subtitle || '';
    if (dom.modalStepIndex) {
      dom.modalStepIndex.textContent = formatPlateNumber(entityIndex + 1) + ' / ' + formatPlateNumber(dataStore.entities.length);
    }

    if (dom.modalViewTabs) {
      dom.modalViewTabs.innerHTML = cfg.views.map(function (v) {
        return (
          '<button type="button" class="view-tab-btn" role="tab" aria-selected="false" data-modal-view="' + escapeHtml(v) + '">' +
            escapeHtml(getViewTabLabel(v, cfg)) +
          '</button>'
        );
      }).join('');
    }

    if (!dom.modalDatasheet) return;

    const specs = Array.isArray(entity.specs) ? entity.specs : [];
    const specsHtml = specs.length > 0
      ? '<div class="spec-strip">' +
          specs.map(function (s) {
            return '<div class="spec-cell"><span class="spec-label">' + escapeHtml(s.label) + '</span><span class="spec-value">' + formatRichText(s.value) + '</span></div>';
          }).join('') +
        '</div>'
      : '';

    const submodules = Array.isArray(entity.submodules) ? entity.submodules : [];
    const submodulesHtml = submodules.length > 0
      ? '<div style="margin-top:12px;">' +
          '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>INTERNAL SUBMODULES (' + submodules.length + ')</span>' +
          '<div class="submodules-grid">' +
            submodules.map(function (sub) {
              const subColor = sanitizeColor(sub.color, accent);
              return (
                '<div class="submodule-chip">' +
                  '<span class="submodule-dot" style="--sub-color:' + subColor + '" aria-hidden="true"></span>' +
                  '<div class="submodule-copy">' +
                    '<span class="submodule-name">' + escapeHtml(sub.name) + '</span>' +
                    '<span class="submodule-role">' + formatRichText(sub.role) + '</span>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    const directConns = Array.isArray(entity.connections) ? entity.connections : [];
    const connsHtml = directConns.length > 0
      ? '<div style="margin-top:12px;">' +
          '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>CONNECTED INTERFACES (' + directConns.length + ')</span>' +
          '<div class="connections-row">' +
            directConns.map(function (conn) {
              const target = entityMap.get(conn.targetId);
              if (!target) return '';
              const tColor = sanitizeColor(target.accentColor, getLayerColor(target.layer));
              return (
                '<button type="button" class="conn-pill" data-modal-jump="' + escapeHtml(target.id) + '" style="--conn-accent:' + tColor + '">' +
                  '<span class="conn-arrow" aria-hidden="true">&rarr;</span>' +
                  '<span class="conn-target">#' + escapeHtml(formatPlateNumber(target.number)) + ' ' + escapeHtml(target.acronym || target.title) + '</span>' +
                  (conn.relation ? '<span class="conn-relation">&middot; ' + escapeHtml(conn.relation) + '</span>' : '') +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    dom.modalDatasheet.innerHTML =
      specsHtml +
      '<div class="narrative-grid">' +
        '<div class="narrative-box">' +
          '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>WHAT IT DOES</span>' +
          '<p class="narrative-text">' + formatRichText(entity.whatItDoes || '') + '</p>' +
        '</div>' +
        '<div class="narrative-box is-example">' +
          '<span class="tech-section-label"><span class="label-square" aria-hidden="true"></span>CONCRETE REAL-WORLD EXAMPLE</span>' +
          '<p class="narrative-text">' + formatRichText(entity.example || '') + '</p>' +
        '</div>' +
      '</div>' +
      submodulesHtml +
      connsHtml;
  }

  function openInspectorModal(entityId, options) {
    const opts = options || {};
    const entity = entityMap.get(entityId);
    if (!entity || !dom.modal) return;

    closeGuideModal();
    pauseAllWalkthroughs();

    if (dom.modal.hidden) lastFocusedElement = document.activeElement;

    const cfg = getVisualConfig(entityId);
    const requestedView = opts.view || getPlateActiveView(entityId) || cfg.primary;
    const resolvedView = cfg.views.indexOf(requestedView) !== -1 ? requestedView : cfg.primary;

    state.modalEntityId = entityId;
    state.modalLabelMode = getPlateLabelMode(entityId);
    state.modalSpeed = getPlateSpeed(entityId);

    renderModalChromeAndDatasheet(entity);

    dom.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (dom.modalBody) dom.modalBody.scrollTop = 0;

    switchModalView(resolvedView, opts.step !== undefined ? opts.step : null);

    if (dom.modalCloseBtn) dom.modalCloseBtn.focus();
  }

  function stepModalEntity(delta) {
    if (!state.modalEntityId || !dataStore.entities.length) return;
    const idx = dataStore.entities.findIndex(function (e) { return e.id === state.modalEntityId; });
    if (idx === -1) return;
    const nextIdx = (idx + delta + dataStore.entities.length) % dataStore.entities.length;
    const nextEnt = dataStore.entities[nextIdx];
    const nextCfg = getVisualConfig(nextEnt.id);
    openInspectorModal(nextEnt.id, { view: nextCfg.primary });
  }

  function closeInspectorModal() {
    if (!dom.modal || dom.modal.hidden) return;
    destroyModalVisual();
    dom.modal.hidden = true;
    state.modalEntityId = null;
    document.body.style.overflow = '';
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  /* ------------------------------------------------------------------------
     MODAL 2: FIGURE GUIDE (23-ROW VISUAL REPRESENTATION AUDIT)
     ------------------------------------------------------------------------ */
  function renderFigureGuideTable() {
    if (!dom.guideTableBody) return;
    const entities = dataStore.entities;
    let hwCount = 0, hybCount = 0, conCount = 0;

    const rowsHtml = entities.map(function (entity) {
      const cfg = getVisualConfig(entity.id);
      const kindInfo = getKindInfo(cfg.kind);
      const layerCode = getLayerCode(entity.layer);
      const trackObj = getTrackById(entity.track);
      const primaryLabel = getViewTabLabel(cfg.primary, cfg);

      if (cfg.kind === 'hardware') hwCount++;
      else if (cfg.kind === 'hybrid') hybCount++;
      else conCount++;

      const viewsChips = cfg.views.map(function (v) {
        const isPri = v === cfg.primary;
        return '<span class="audit-view-chip' + (isPri ? ' is-primary' : '') + '">' + escapeHtml(getViewTabLabel(v, cfg)) + '</span>';
      }).join('');

      return (
        '<tr class="audit-row" data-guide-plate="' + escapeHtml(entity.id) + '" tabindex="0">' +
          '<td class="audit-num-cell">#' + escapeHtml(formatPlateNumber(entity.number)) + '</td>' +
          '<td>' +
            '<span class="audit-mod-title">' + escapeHtml(entity.title) + '</span>' +
            '<span class="audit-mod-meta">' + escapeHtml(layerCode) + ' &middot; ' + escapeHtml(entity.acronym || '') + (trackObj ? (' &middot; ' + escapeHtml(trackObj.short || trackObj.label)) : '') + '</span>' +
          '</td>' +
          '<td><span class="kind-badge kind-' + escapeHtml(cfg.kind) + '">' + escapeHtml(kindInfo.label) + '</span></td>' +
          '<td><span class="audit-view-chip is-primary">' + escapeHtml(primaryLabel) + '</span></td>' +
          '<td><div class="audit-views-list">' + viewsChips + '</div></td>' +
          '<td class="audit-rationale-cell">' + escapeHtml(cfg.rationale || '') + '</td>' +
        '</tr>'
      );
    }).join('');

    dom.guideTableBody.innerHTML = rowsHtml;

    if (dom.guideEyebrow) {
      dom.guideEyebrow.textContent = 'FIGURE GUIDE · ' + entities.length + ' PLATES';
    }
    if (dom.guideSummaryStats) {
      dom.guideSummaryStats.textContent =
        hwCount + ' Hardware (Cutaway Art) · ' +
        hybCount + ' Hybrid (Block Diagram) · ' +
        conCount + ' Concept (Block Diagram)';
    }
  }

  function openGuideModal() {
    if (!dom.guideModal) return;
    closeInspectorModal();
    lastFocusedElement = document.activeElement;
    dom.guideModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (dom.guideCloseBtn) dom.guideCloseBtn.focus();
  }

  function closeGuideModal() {
    if (!dom.guideModal || dom.guideModal.hidden) return;
    dom.guideModal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  /* ------------------------------------------------------------------------
     EVENT BINDING
     ------------------------------------------------------------------------ */
  function bindEvents() {
    /* Primary 3-Track Switcher */
    if (dom.trackSwitcherTabs) {
      dom.trackSwitcherTabs.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-track-id]');
        if (btn) setTrackFilter(btn.getAttribute('data-track-id'));
      });
    }

    /* Smooth In-App Navigation for Intra-ArchStack Primer CTAs */
    if (dom.skPrimerSlot) {
      dom.skPrimerSlot.addEventListener('click', function (evt) {
        if (evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.altKey || evt.button !== 0) return;
        const link = evt.target.closest('a[href]');
        if (!link) return;
        const href = link.getAttribute('href') || '';
        if (href.indexOf('/archstack/') === -1) return;
        try {
          const parsed = new URL(href, window.location.href);
          const nextTrack = (parsed.searchParams.get('track') || '').trim().toLowerCase();
          const nextPlate = (parsed.searchParams.get('plate') || '').trim();
          evt.preventDefault();
          if (nextTrack && (nextTrack === 'all' || trackMap.has(nextTrack))) {
            state.activeTrack = nextTrack;
          }
          state.activeLayer = 'all';
          state.activeField = 'all';
          state.searchQuery = '';
          if (dom.searchInput) dom.searchInput.value = '';
          if (nextPlate && entityMap.has(nextPlate)) {
            const target = entityMap.get(nextPlate);
            if (state.activeTrack !== 'all' && target.track !== state.activeTrack) {
              state.activeTrack = 'all';
            }
            state.activePlateId = nextPlate;
            state.browseMode = 'carousel';
          }
          renderWorkspace({ instantStrip: true });
        } catch (err) {
          /* allow fallback browser navigation */
        }
      });
    }

    /* Header Layer Nav */
    if (dom.headerLayerNav) {
      dom.headerLayerNav.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-layer-nav]');
        if (btn) setLayerFilter(btn.getAttribute('data-layer-nav'));
      });
    }

    /* Brand Home Link */
    if (dom.brandHomeLink) {
      dom.brandHomeLink.addEventListener('click', function (evt) {
        evt.preventDefault();
        state.browseMode = 'carousel';
        resetAllFilters(true);
        selectPlate(dataStore.entities[0].id, { instantStrip: true, silent: true });
      });
    }

    /* Browse Mode Toggle */
    document.querySelectorAll('[data-browse-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setBrowseMode(btn.getAttribute('data-browse-mode'));
      });
    });

    /* Figure Guide Button */
    if (dom.openGuideBtn) {
      dom.openGuideBtn.addEventListener('click', openGuideModal);
    }

    /* Search Input */
    if (dom.searchInput) {
      dom.searchInput.addEventListener('input', function () {
        state.searchQuery = dom.searchInput.value;
        renderWorkspace({ instantStrip: true });
      });
    }

    if (dom.searchClearBtn) {
      dom.searchClearBtn.addEventListener('click', function () {
        state.searchQuery = '';
        if (dom.searchInput) {
          dom.searchInput.value = '';
          dom.searchInput.focus();
        }
        renderWorkspace({ instantStrip: true });
      });
    }

    /* Field Dropdown Popover */
    if (dom.fieldFilterBtn) {
      dom.fieldFilterBtn.addEventListener('click', function (evt) {
        evt.stopPropagation();
        const isOpen = dom.fieldFilterPopover && !dom.fieldFilterPopover.hidden;
        setFieldPopoverOpen(!isOpen);
      });
    }

    if (dom.fieldFilterList) {
      dom.fieldFilterList.addEventListener('click', function (evt) {
        const opt = evt.target.closest('[data-field-opt]');
        if (opt) setFieldFilter(opt.getAttribute('data-field-opt'));
      });
    }

    document.addEventListener('click', function (evt) {
      if (dom.fieldDropdownWrap && !dom.fieldDropdownWrap.contains(evt.target)) {
        setFieldPopoverOpen(false);
      }
    });

    /* Active Filter Chip Clear & Reset */
    if (dom.activeFilterChips) {
      dom.activeFilterChips.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-clear-filter]');
        if (!btn) return;
        const kind = btn.getAttribute('data-clear-filter');
        if (kind === 'track') state.activeTrack = 'all';
        else if (kind === 'layer') state.activeLayer = 'all';
        else if (kind === 'field') state.activeField = 'all';
        else if (kind === 'search') {
          state.searchQuery = '';
          if (dom.searchInput) dom.searchInput.value = '';
        }
        renderWorkspace({ instantStrip: true });
      });
    }

    if (dom.resetFiltersBtn) {
      dom.resetFiltersBtn.addEventListener('click', function () { resetAllFilters(false); });
    }
    if (dom.emptyResetBtn) {
      dom.emptyResetBtn.addEventListener('click', function () { resetAllFilters(false); });
    }

    /* Filmstrip Navigation */
    if (dom.filmstripPrev && dom.filmstripTrack) {
      dom.filmstripPrev.addEventListener('click', function () {
        dom.filmstripTrack.scrollBy({ left: -380, behavior: 'smooth' });
      });
    }
    if (dom.filmstripNext && dom.filmstripTrack) {
      dom.filmstripNext.addEventListener('click', function () {
        dom.filmstripTrack.scrollBy({ left: 380, behavior: 'smooth' });
      });
    }
    if (dom.filmstripTrack) {
      dom.filmstripTrack.addEventListener('click', function (evt) {
        const item = evt.target.closest('[data-plate-id]');
        if (!item) return;
        const id = item.getAttribute('data-plate-id');
        if (id && id !== state.activePlateId) {
          state.activePlateId = id;
          renderActivePlateStage(getFilteredEntities(), { instantStrip: false });
        }
      });
    }

    /* Stage Header & Toolbar Controls */
    if (dom.stagePrevBtn) dom.stagePrevBtn.addEventListener('click', function () { stepActivePlate(-1); });
    if (dom.stageNextBtn) dom.stageNextBtn.addEventListener('click', function () { stepActivePlate(1); });

    if (dom.stageViewTabs) {
      dom.stageViewTabs.addEventListener('click', function (evt) {
        const tab = evt.target.closest('[data-stage-view]');
        if (!tab || !state.activePlateId) return;
        const nextView = tab.getAttribute('data-stage-view');
        const entity = entityMap.get(state.activePlateId);
        if (!entity) return;
        state.plateViewOverride.set(entity.id, nextView);
        mountStageView(entity, nextView, null);
        syncUrlState();
      });
    }

    if (dom.stageLabelsControl) {
      dom.stageLabelsControl.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-stage-label-mode]');
        if (!btn || !state.activePlateId) return;
        const mode = btn.getAttribute('data-stage-label-mode');
        state.plateLabelMode.set(state.activePlateId, mode);
        updateStageLabelModeUI(mode);
        if (stageInstance && stageInstance.annoCtl && typeof stageInstance.annoCtl.setMode === 'function') {
          stageInstance.annoCtl.setMode(mode);
        }
      });
    }

    if (dom.stageExpandBtn) {
      dom.stageExpandBtn.addEventListener('click', function () {
        if (!state.activePlateId) return;
        const curStep = (stageInstance && stageInstance.diagCtl && typeof stageInstance.diagCtl.getStep === 'function')
          ? stageInstance.diagCtl.getStep()
          : null;
        openInspectorModal(state.activePlateId, {
          view: getPlateActiveView(state.activePlateId),
          step: curStep
        });
      });
    }

    if (dom.stageArtImg) {
      dom.stageArtImg.addEventListener('click', function () {
        if (state.activePlateId) {
          openInspectorModal(state.activePlateId, { view: '3d' });
        }
      });
    }

    /* Stage Walkthrough Controls */
    if (dom.stageWtPrev) {
      dom.stageWtPrev.addEventListener('click', function () {
        handleWalkthroughAction(stageInstance, 'stage', dom.stageWalkthroughBar, 'prev');
      });
    }
    if (dom.stageWtPlay) {
      dom.stageWtPlay.addEventListener('click', function () {
        handleWalkthroughAction(stageInstance, 'stage', dom.stageWalkthroughBar, 'playToggle');
      });
    }
    if (dom.stageWtNext) {
      dom.stageWtNext.addEventListener('click', function () {
        handleWalkthroughAction(stageInstance, 'stage', dom.stageWalkthroughBar, 'next');
      });
    }
    if (dom.stageWtSpeedPills) {
      dom.stageWtSpeedPills.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-stage-wt-speed]');
        if (!btn || !state.activePlateId) return;
        const spd = Number(btn.getAttribute('data-stage-wt-speed')) || 1;
        state.plateSpeed.set(state.activePlateId, spd);
        handleWalkthroughAction(stageInstance, 'stage', dom.stageWalkthroughBar, 'speed', spd);
      });
    }

    /* Tabbed Datasheet Events */
    if (dom.datasheetTabs) {
      dom.datasheetTabs.addEventListener('click', function (evt) {
        const tab = evt.target.closest('[data-ds-tab]');
        if (!tab) return;
        state.activeDatasheetTab = tab.getAttribute('data-ds-tab');
        updateDatasheetTabsUI();
      });
    }

    if (dom.stageDatasheet) {
      dom.stageDatasheet.addEventListener('click', function (evt) {
        const fieldBtn = evt.target.closest('[data-field-jump]');
        if (fieldBtn) {
          const field = fieldBtn.getAttribute('data-field-jump');
          const next = state.activeField === field ? 'all' : field;
          setFieldFilter(next);
          showToast(next === 'all' ? 'Showing all engineering disciplines' : ('Filtered by discipline: ' + next));
          return;
        }
        const jumpBtn = evt.target.closest('[data-jump-entity]');
        if (jumpBtn) {
          selectPlate(jumpBtn.getAttribute('data-jump-entity'), { switchToCarousel: true, scrollTop: true });
          return;
        }
        if (evt.target.closest('[data-open-guide]')) {
          openGuideModal();
        }
      });
    }

    /* Card Grid Click & Keyboard Activation */
    if (dom.cardGridContainer) {
      dom.cardGridContainer.addEventListener('click', function (evt) {
        const card = evt.target.closest('[data-grid-plate]');
        if (!card) return;
        selectPlate(card.getAttribute('data-grid-plate'), { switchToCarousel: true, scrollTop: true, instantStrip: true });
      });
      dom.cardGridContainer.addEventListener('keydown', function (evt) {
        if (evt.key !== 'Enter' && evt.key !== ' ') return;
        const card = evt.target.closest('[data-grid-plate]');
        if (!card) return;
        evt.preventDefault();
        selectPlate(card.getAttribute('data-grid-plate'), { switchToCarousel: true, scrollTop: true, instantStrip: true });
      });
    }

    /* Fullscreen Modal Events */
    if (dom.modalBackdrop) dom.modalBackdrop.addEventListener('click', closeInspectorModal);
    if (dom.modalCloseBtn) dom.modalCloseBtn.addEventListener('click', closeInspectorModal);
    if (dom.modalPrevBtn) dom.modalPrevBtn.addEventListener('click', function () { stepModalEntity(-1); });
    if (dom.modalNextBtn) dom.modalNextBtn.addEventListener('click', function () { stepModalEntity(1); });

    if (dom.modalViewTabs) {
      dom.modalViewTabs.addEventListener('click', function (evt) {
        const tab = evt.target.closest('[data-modal-view]');
        if (tab) switchModalView(tab.getAttribute('data-modal-view'), null);
      });
    }

    if (dom.modalLabelsControl) {
      dom.modalLabelsControl.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-modal-label-mode]');
        if (!btn) return;
        state.modalLabelMode = btn.getAttribute('data-modal-label-mode');
        updateModalLabelModeUI();
        if (modalInstance && modalInstance.annoCtl && typeof modalInstance.annoCtl.setMode === 'function') {
          modalInstance.annoCtl.setMode(state.modalLabelMode);
        }
      });
    }

    if (dom.modalWtPrev) {
      dom.modalWtPrev.addEventListener('click', function () {
        handleWalkthroughAction(modalInstance, 'modal', dom.modalWalkthroughBar, 'prev');
      });
    }
    if (dom.modalWtPlay) {
      dom.modalWtPlay.addEventListener('click', function () {
        handleWalkthroughAction(modalInstance, 'modal', dom.modalWalkthroughBar, 'playToggle');
      });
    }
    if (dom.modalWtNext) {
      dom.modalWtNext.addEventListener('click', function () {
        handleWalkthroughAction(modalInstance, 'modal', dom.modalWalkthroughBar, 'next');
      });
    }
    if (dom.modalWtSpeedPills) {
      dom.modalWtSpeedPills.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-modal-wt-speed]');
        if (!btn) return;
        const spd = Number(btn.getAttribute('data-modal-wt-speed')) || 1;
        state.modalSpeed = spd;
        handleWalkthroughAction(modalInstance, 'modal', dom.modalWalkthroughBar, 'speed', spd);
      });
    }

    if (dom.modalDatasheet) {
      dom.modalDatasheet.addEventListener('click', function (evt) {
        const btn = evt.target.closest('[data-modal-jump]');
        if (!btn) return;
        const targetId = btn.getAttribute('data-modal-jump');
        if (targetId && entityMap.has(targetId)) {
          openInspectorModal(targetId, { view: getVisualConfig(targetId).primary });
        }
      });
    }

    /* Figure Guide Modal Events */
    if (dom.guideBackdrop) dom.guideBackdrop.addEventListener('click', closeGuideModal);
    if (dom.guideCloseBtn) dom.guideCloseBtn.addEventListener('click', closeGuideModal);
    if (dom.guideTableBody) {
      dom.guideTableBody.addEventListener('click', function (evt) {
        const row = evt.target.closest('[data-guide-plate]');
        if (!row) return;
        const id = row.getAttribute('data-guide-plate');
        closeGuideModal();
        selectPlate(id, { switchToCarousel: true, scrollTop: true, instantStrip: true });
      });
      dom.guideTableBody.addEventListener('keydown', function (evt) {
        if (evt.key !== 'Enter' && evt.key !== ' ') return;
        const row = evt.target.closest('[data-guide-plate]');
        if (!row) return;
        evt.preventDefault();
        const id = row.getAttribute('data-guide-plate');
        closeGuideModal();
        selectPlate(id, { switchToCarousel: true, scrollTop: true, instantStrip: true });
      });
    }

    /* Track SuiteKit Drawer Escape so it does not also dismiss an open ArchStack modal */
    document.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape' && document.querySelector('.sk-drawer.is-open')) {
        skDrawerHandledEsc = true;
        window.setTimeout(function () { skDrawerHandledEsc = false; }, 0);
      }
    }, true);

    /* Global Keyboard Shortcuts */
    document.addEventListener('keydown', function (evt) {
      const inspectorOpen = dom.modal && !dom.modal.hidden;
      const guideOpen = dom.guideModal && !dom.guideModal.hidden;
      const popoverOpen = dom.fieldFilterPopover && !dom.fieldFilterPopover.hidden;

      if (evt.key === 'Escape') {
        if (skDrawerHandledEsc) return;
        if (inspectorOpen) { evt.preventDefault(); closeInspectorModal(); return; }
        if (guideOpen) { evt.preventDefault(); closeGuideModal(); return; }
        if (popoverOpen) { evt.preventDefault(); setFieldPopoverOpen(false); return; }
      }

      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      if (inspectorOpen && !isTyping) {
        if (evt.key === 'ArrowLeft') { evt.preventDefault(); stepModalEntity(-1); }
        else if (evt.key === 'ArrowRight') { evt.preventDefault(); stepModalEntity(1); }
        return;
      }

      if (!guideOpen && !isTyping) {
        if (evt.key === '/' && !evt.ctrlKey && !evt.metaKey && !evt.altKey) {
          evt.preventDefault();
          if (dom.searchInput) {
            dom.searchInput.focus();
            dom.searchInput.select();
          }
          return;
        }
        if (state.browseMode === 'carousel') {
          if (evt.key === 'ArrowLeft') { evt.preventDefault(); stepActivePlate(-1); }
          else if (evt.key === 'ArrowRight') { evt.preventDefault(); stepActivePlate(1); }
        }
      }
    });

    window.addEventListener('beforeunload', function () {
      pauseAllWalkthroughs();
      destroyStageVisual();
      destroyModalVisual();
    });
  }

  /* ------------------------------------------------------------------------
     INITIAL URL PARAMETERS
     Supports: ?track=<classic|ai-hw|nvme-storage>&plate=<id>&tab=<3d|diagram>&step=<n>&mode=<carousel|grid>&layer=<id>
     (plus legacy ?open=<id>, optional ?field=<name>, ?q=<query>)
     ------------------------------------------------------------------------ */
  function applyInitialUrlState() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || '');
    } catch (e) {
      params = null;
    }

    if (params) {
      const modeParam = (params.get('mode') || '').trim().toLowerCase();
      if (modeParam === 'grid' || modeParam === 'carousel') {
        state.browseMode = modeParam;
      }

      const trackParam = (params.get('track') || '').trim().toLowerCase();
      if (trackParam && (trackParam === 'all' || trackMap.has(trackParam))) {
        state.activeTrack = trackParam;
      }

      const layerParam = (params.get('layer') || '').trim();
      if (layerParam && (layerParam === 'all' || layerMap.has(layerParam))) {
        state.activeLayer = layerParam;
      }

      const fieldParam = (params.get('field') || '').trim();
      if (fieldParam && canonicalFields.indexOf(fieldParam) !== -1) {
        state.activeField = fieldParam;
      }

      const qParam = (params.get('q') || '').trim();
      if (qParam) {
        state.searchQuery = qParam;
        if (dom.searchInput) dom.searchInput.value = qParam;
      }

      const plateParam = (params.get('plate') || params.get('open') || '').trim();
      if (plateParam && entityMap.has(plateParam)) {
        state.activePlateId = plateParam;
        const targetEntity = entityMap.get(plateParam);
        /* Ensure explicit plate link is never hidden by a conflicting track or layer param */
        if (state.activeTrack !== 'all' && targetEntity.track !== state.activeTrack) {
          state.activeTrack = 'all';
        }
        if (state.activeLayer !== 'all' && targetEntity.layer !== state.activeLayer) {
          state.activeLayer = 'all';
        }

        const tabParam = (params.get('tab') || '').trim().toLowerCase();
        if (tabParam === '3d' || tabParam === 'diagram') {
          const cfg = getVisualConfig(plateParam);
          if (cfg.views.indexOf(tabParam) !== -1) {
            state.plateViewOverride.set(plateParam, tabParam);
          }
        }

        const stepRaw = params.get('step');
        if (stepRaw !== null && stepRaw !== '') {
          const stepNum = Number(stepRaw);
          if (Number.isFinite(stepNum)) {
            initialStepPending = { entityId: plateParam, step: Math.max(0, Math.floor(stepNum)) };
          }
        }
      }
    }

    /* Hash fallback (#cpu-internals or #card-cpu-internals) */
    if (!state.activePlateId && window.location.hash) {
      const hashId = window.location.hash.replace(/^#/, '').replace(/^card-/, '').trim();
      if (entityMap.has(hashId)) {
        state.activePlateId = hashId;
        const targetEntity = entityMap.get(hashId);
        if (state.activeTrack !== 'all' && targetEntity.track !== state.activeTrack) {
          state.activeTrack = 'all';
        }
        if (state.activeLayer !== 'all' && targetEntity.layer !== state.activeLayer) {
          state.activeLayer = 'all';
        }
      }
    }

    renderWorkspace({ instantStrip: true });
  }

  /* ------------------------------------------------------------------------
     DOM CACHE & BOOTSTRAP
     ------------------------------------------------------------------------ */
  function cacheDom() {
    dom.backPortfolioLink = document.getElementById('back-portfolio-link');
    dom.footerPortfolioLink = document.getElementById('footer-portfolio-link');
    dom.headerEssdLink = document.getElementById('header-essd-link');
    dom.footerEssdLink = document.getElementById('footer-essd-link');
    dom.brandHomeLink = document.getElementById('brand-home-link');
    dom.brandTitle = document.getElementById('brand-title');
    dom.brandSubtitle = document.getElementById('brand-subtitle');
    dom.headerLayerNav = document.getElementById('header-layer-nav');
    dom.openGuideBtn = document.getElementById('open-guide-btn');
    dom.trackSwitcherTabs = document.getElementById('track-switcher-tabs');
    dom.skPrimerSlot = document.getElementById('sk-primer-slot');
    dom.skContinueSlot = document.getElementById('sk-continue-slot');

    dom.searchInput = document.getElementById('explorer-search');
    dom.searchClearBtn = document.getElementById('search-clear-btn');
    dom.searchKbd = document.getElementById('search-kbd');
    dom.fieldDropdownWrap = document.getElementById('field-dropdown-wrap');
    dom.fieldFilterBtn = document.getElementById('field-filter-btn');
    dom.fieldFilterLabel = document.getElementById('field-filter-label');
    dom.fieldFilterPopover = document.getElementById('field-filter-popover');
    dom.fieldFilterList = document.getElementById('field-filter-list');
    dom.activeFilterChips = document.getElementById('active-filter-chips');
    dom.resultCounter = document.getElementById('result-counter');
    dom.resetFiltersBtn = document.getElementById('reset-filters-btn');

    dom.emptyState = document.getElementById('empty-state');
    dom.emptyResetBtn = document.getElementById('empty-reset-btn');
    dom.carouselWorkspace = document.getElementById('carousel-workspace');
    dom.gridWorkspace = document.getElementById('grid-workspace');
    dom.cardGridContainer = document.getElementById('card-grid-container');

    dom.filmstripPrev = document.getElementById('filmstrip-prev');
    dom.filmstripNext = document.getElementById('filmstrip-next');
    dom.filmstripTrack = document.getElementById('filmstrip-track');

    dom.activePlateStage = document.getElementById('active-plate-stage');
    dom.stageBadges = document.getElementById('stage-badges');
    dom.stageTitle = document.getElementById('stage-title');
    dom.stageSubtitle = document.getElementById('stage-subtitle');
    dom.stageViewTabs = document.getElementById('stage-view-tabs');
    dom.stagePrevBtn = document.getElementById('stage-prev-btn');
    dom.stageCounter = document.getElementById('stage-counter');
    dom.stageNextBtn = document.getElementById('stage-next-btn');

    dom.stageViewTag = document.getElementById('stage-view-tag');
    dom.stageEssdCta = document.getElementById('stage-essd-cta');
    dom.stageLabelsControl = document.getElementById('stage-labels-control');
    dom.stageExpandBtn = document.getElementById('stage-expand-btn');

    dom.stagePane3d = document.getElementById('stage-pane-3d');
    dom.stagePaneDiagram = document.getElementById('stage-pane-diagram');
    dom.stageArtHost = document.getElementById('stage-art-host');
    dom.stageArtImg = document.getElementById('stage-art-img');
    dom.stageArtFallback = document.getElementById('stage-art-fallback');
    dom.stageDiagramHost = document.getElementById('stage-diagram-host');

    dom.stagePartsStrip = document.getElementById('stage-parts-strip');
    dom.stagePartsChips = document.getElementById('stage-parts-chips');
    dom.stageWalkthroughBar = document.getElementById('stage-walkthrough-bar');
    dom.stageWtPrev = document.getElementById('stage-wt-prev');
    dom.stageWtPlay = document.getElementById('stage-wt-play');
    dom.stageWtNext = document.getElementById('stage-wt-next');
    dom.stageWtSpeedPills = document.getElementById('stage-wt-speed-pills');

    dom.stageDatasheet = document.getElementById('stage-datasheet');
    dom.datasheetTabs = document.getElementById('datasheet-tabs');
    dom.dsSubCount = document.getElementById('ds-sub-count');
    dom.dsPanelOverview = document.getElementById('ds-panel-overview');
    dom.dsPanelSubmodules = document.getElementById('ds-panel-submodules');
    dom.dsPanelRationale = document.getElementById('ds-panel-rationale');

    dom.modal = document.getElementById('inspector-modal');
    dom.modalBackdrop = document.getElementById('modal-backdrop');
    dom.modalSheet = document.getElementById('modal-sheet');
    dom.modalBody = document.getElementById('modal-body');
    dom.modalBadges = document.getElementById('modal-badges');
    dom.modalTitle = document.getElementById('modal-entity-title');
    dom.modalSubtitle = document.getElementById('modal-entity-subtitle');
    dom.modalViewTabs = document.getElementById('modal-view-tabs');
    dom.modalPrevBtn = document.getElementById('modal-prev-btn');
    dom.modalStepIndex = document.getElementById('modal-step-index');
    dom.modalNextBtn = document.getElementById('modal-next-btn');
    dom.modalCloseBtn = document.getElementById('modal-close-btn');

    dom.modalViewTag = document.getElementById('modal-view-tag');
    dom.modalEssdCta = document.getElementById('modal-essd-cta');
    dom.modalLabelsControl = document.getElementById('modal-labels-control');
    dom.modalStage = document.getElementById('modal-stage');
    dom.modalPane3d = document.getElementById('modal-pane-3d');
    dom.modalPaneDiagram = document.getElementById('modal-pane-diagram');
    dom.modalArtHost = document.getElementById('modal-art-host');
    dom.modalArtImg = document.getElementById('modal-art-img');
    dom.modalArtFallback = document.getElementById('modal-art-fallback');
    dom.modalDiagramHost = document.getElementById('modal-diagram-host');
    dom.modalPartsStrip = document.getElementById('modal-parts-strip');
    dom.modalPartsChips = document.getElementById('modal-parts-chips');
    dom.modalWalkthroughBar = document.getElementById('modal-walkthrough-bar');
    dom.modalWtPrev = document.getElementById('modal-wt-prev');
    dom.modalWtPlay = document.getElementById('modal-wt-play');
    dom.modalWtNext = document.getElementById('modal-wt-next');
    dom.modalWtSpeedPills = document.getElementById('modal-wt-speed-pills');
    dom.modalDatasheet = document.getElementById('modal-datasheet');

    dom.guideModal = document.getElementById('guide-modal');
    dom.guideBackdrop = document.getElementById('guide-backdrop');
    dom.guideCloseBtn = document.getElementById('guide-close-btn');
    dom.guideEyebrow = document.getElementById('guide-eyebrow');
    dom.guideSummaryStats = document.getElementById('guide-summary-stats');
    dom.guideTableBody = document.getElementById('guide-table-body');

    dom.toast = document.getElementById('ss-toast');
  }

  function init() {
    cacheDom();

    if (!window.ATLAS_DATA || !Array.isArray(window.ATLAS_DATA.entities)) {
      const ws = document.getElementById('main-workspace');
      if (ws) {
        ws.innerHTML =
          '<div class="container"><div class="ss-error-banner">' +
            '<strong>DATA MODULE NOT LOADED</strong> — Ensure <code>js/data.js</code> is present alongside <code>index.html</code> and reload.' +
          '</div></div>';
      }
      return;
    }

    dataStore = window.ATLAS_DATA;
    buildDataIndexes();
    hydrateStaticChrome();
    if (window.SuiteKit && typeof window.SuiteKit.mountHeaderTools === 'function') {
      window.SuiteKit.mountHeaderTools(document.querySelector('.header-right'));
    }
    renderFigureGuideTable();
    bindEvents();
    applyInitialUrlState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
