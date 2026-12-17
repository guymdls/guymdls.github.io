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
    projects: 'projects',
    explore: 'projects',
    labs: 'projects',
    profile: 'profile',
    career: 'profile',
    about: 'profile',
    background: 'profile',
    resume: 'profile'
  };

  var CURATED_TOPICS = [
    { label: 'WAF', termId: 'waf' },
    { label: 'FDP', termId: 'fdp' },
    { label: 'HBF', termId: 'hbf' },
    { label: 'CXL', termId: 'cxl' },
    { label: 'KV-Cache', termId: 'kv-cache' },
    { label: 'NVMe KV', termId: 'nvme-kv' },
    { label: 'PLP', termId: 'plp' },
    { label: 'NVMe-MI', termId: 'nvme-mi' },
    { label: 'GDS', termId: 'gds' },
    { label: 'ZNS', termId: 'zns' },
    { label: 'IOMMU', termId: 'iommu' },
    { label: 'Latency Monitor', termId: 'latency-monitor' },
    { label: 'MLPerf', termId: 'mlperf' },
    { label: 'SQ/CQ', termId: 'sq-cq' }
  ];

  var APP_META = {
    iopath:    { label: 'IOPath',      tone: 'indigo',  order: 1 },
    archstack: { label: 'ArchStack',   tone: 'cobalt',  order: 2 },
    speclab:   { label: 'SpecLab',     tone: 'emerald', order: 3 },
    aistack:   { label: 'AIStack',     tone: 'violet',  order: 4 },
    ssd3d:     { label: 'NVMe 3D Lab', tone: 'crimson', order: 5 }
  };

  var currentProjectFilter = 'all';
  var topicFinderState = {
    query: '',
    activeTermId: '',
    expanded: false
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function linkifySafe(str, opts) {
    var escaped = esc(str);
    if (global.SuiteKit && typeof global.SuiteKit.linkify === 'function') {
      return global.SuiteKit.linkify(escaped, opts);
    }
    return escaped;
  }

  function resolveSuiteLink(url) {
    if (!url) return { href: '#', external: false };
    var str = String(url);
    var hostPrefix = 'https://guymdls.github.io/';
    if (str.indexOf(hostPrefix + 'archstack/') === 0) {
      var restArch = str.slice((hostPrefix + 'archstack/').length);
      if (!restArch || restArch.charAt(0) === '?') {
        return { href: './archstack/index.html' + restArch, external: false };
      }
      return { href: './archstack/' + restArch, external: false };
    }
    if (str.indexOf(hostPrefix + 'ssd-3d/') === 0) {
      var restSsd = str.slice((hostPrefix + 'ssd-3d/').length);
      if (!restSsd || restSsd.charAt(0) === '?') {
        return { href: './ssd-3d/index.html' + restSsd, external: false };
      }
      return { href: './ssd-3d/' + restSsd, external: false };
    }
    if (str.indexOf(hostPrefix + 'glossary/') === 0) {
      var restGloss = str.slice((hostPrefix + 'glossary/').length);
      if (!restGloss || restGloss.charAt(0) === '?') {
        return { href: './glossary/index.html' + restGloss, external: false };
      }
      return { href: './glossary/' + restGloss, external: false };
    }
    var isExt = /^https?:\/\//i.test(str);
    return { href: str, external: isExt };
  }

  function buildJourneyHref(url, journeyId, stepNum) {
    var resolved = resolveSuiteLink(url);
    var sep = resolved.href.indexOf('?') !== -1 ? '&' : '?';
    return {
      href: resolved.href + sep + 'journey=' + encodeURIComponent(journeyId) + '&j=' + stepNum,
      external: resolved.external
    };
  }

  function arrowUpRightSvg() {
    return (
      '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M5 15L15 5M15 5H7.5M15 5V12.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
    );
  }

  function githubIconSvg() {
    return (
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.86.09-.66.35-1.12.63-1.37-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"/>' +
      '</svg>'
    );
  }

  function toneCardClass(tone) {
    if (tone === 'crimson') return ' is-crimson';
    if (tone === 'emerald') return ' is-emerald';
    if (tone === 'violet') return ' is-violet';
    if (tone === 'indigo') return ' is-indigo';
    return ' is-cobalt';
  }

  /**
   * Four bespoke technical SVG schematics (ArchStack, SpecLab, AIStack, NVMe 3D Lab)
   */
  function buildPreviewSvg(type, compact) {
    var heightAttr = compact ? '96' : '112';

    if (type === 'archstack') {
      return (
        '<svg viewBox="0 0 240 112" width="100%" height="' + heightAttr + '" role="img" aria-label="ArchStack L1 to L4 computer architecture and NVMe topology schematic">' +
        '  <rect x="8" y="8" width="224" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <rect x="18" y="18" width="60" height="34" rx="4" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.2"/>' +
        '  <text x="48" y="33" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#2563EB">L1 · CORE</text>' +
        '  <text x="48" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" fill="#475569">CPU · HBM</text>' +
        '  <rect x="90" y="18" width="60" height="34" rx="4" fill="#F8FAFC" stroke="#475569" stroke-width="1.2"/>' +
        '  <text x="120" y="33" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#0F172A">L2 · BUS</text>' +
        '  <text x="120" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" fill="#64748B">PCIe 6 · CXL</text>' +
        '  <rect x="162" y="18" width="60" height="34" rx="4" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.2"/>' +
        '  <text x="192" y="33" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="700" fill="#DC2626">L4 · NVMe</text>' +
        '  <text x="192" y="45" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" fill="#475569">SR-IOV · ZNS</text>' +
        '  <line x1="78" y1="35" x2="90" y2="35" stroke="#2563EB" stroke-width="1.5"/>' +
        '  <line x1="150" y1="35" x2="162" y2="35" stroke="#DC2626" stroke-width="1.5"/>' +
        '  <line x1="48" y1="52" x2="48" y2="66" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <line x1="120" y1="52" x2="120" y2="66" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <line x1="192" y1="52" x2="192" y2="66" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="2 2"/>' +
        '  <rect x="18" y="66" width="204" height="26" rx="4" fill="#0F172A"/>' +
        '  <text x="120" y="82" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.3" font-weight="600" fill="#E2E8F0">23 PLATES · L1 COMPUTE → L3 OS → L4 NVMe</text>' +
        '</svg>'
      );
    }

    if (type === 'speclab') {
      return (
        '<svg viewBox="0 0 240 112" width="100%" height="' + heightAttr + '" role="img" aria-label="SpecLab four-track industry specification explorer for NVMe 2.4, OCP HBF v0.7.0, OCP DSSD v2.7, and NVMe FDP Live Simulator">' +
        '  <rect x="8" y="8" width="224" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <rect x="14" y="16" width="50" height="58" rx="4" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.1"/>' +
        '  <text x="39" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.1" font-weight="700" fill="#DC2626">NVMe 2.4</text>' +
        '  <polygon points="39,34 52,40 39,46 26,40" fill="#DC2626" opacity="0.9"/>' +
        '  <polygon points="26,40 39,46 39,53 26,47" fill="#B91C1C"/>' +
        '  <polygon points="52,40 39,46 39,53 52,47" fill="#991B1B"/>' +
        '  <text x="39" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#334155">SQ / PRP</text>' +
        '  <rect x="68" y="16" width="50" height="58" rx="4" fill="#FFFBEB" stroke="#D97706" stroke-width="1.1"/>' +
        '  <text x="93" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.1" font-weight="700" fill="#D97706">HBF 0.7</text>' +
        '  <polygon points="93,34 106,40 93,46 80,40" fill="#D97706" opacity="0.9"/>' +
        '  <polygon points="80,40 93,46 93,53 80,47" fill="#B45309"/>' +
        '  <polygon points="106,40 93,46 93,53 106,47" fill="#92400E"/>' +
        '  <text x="93" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#334155">16-HI · AXI</text>' +
        '  <rect x="122" y="16" width="50" height="58" rx="4" fill="#ECFDF5" stroke="#059669" stroke-width="1.1"/>' +
        '  <text x="147" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.1" font-weight="700" fill="#059669">OCP v2.7</text>' +
        '  <polygon points="147,34 160,40 147,46 134,40" fill="#059669" opacity="0.9"/>' +
        '  <polygon points="134,40 147,46 147,53 134,47" fill="#047857"/>' +
        '  <polygon points="160,40 147,46 147,53 160,47" fill="#065F46"/>' +
        '  <text x="147" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#334155">C0h · SPDM</text>' +
        '  <rect x="176" y="16" width="50" height="58" rx="4" fill="#F5F3FF" stroke="#7C3AED" stroke-width="1.1"/>' +
        '  <text x="201" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.1" font-weight="700" fill="#6D28D9">NVMe FDP</text>' +
        '  <polygon points="201,34 214,40 201,46 188,40" fill="#7C3AED" opacity="0.9"/>' +
        '  <polygon points="188,40 201,46 201,53 188,47" fill="#6D28D9"/>' +
        '  <polygon points="214,40 201,46 201,53 214,47" fill="#5B21B6"/>' +
        '  <text x="201" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#334155">RU · GC SIM</text>' +
        '  <rect x="14" y="80" width="212" height="16" rx="3" fill="#0F172A"/>' +
        '  <text x="120" y="90.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="600" fill="#A7F3D0">30 3D PLATES + LIVE FDP GC SIM · 4 TRACKS</text>' +
        '</svg>'
      );
    }

    if (type === 'iopath') {
      return (
        '<svg viewBox="0 0 240 112" width="100%" height="' + heightAttr + '" role="img" aria-label="IOPath I/O journey from AI workload through NVMe queues, PCIe and FTL to NAND">' +
        '  <rect x="8" y="8" width="224" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <rect x="16" y="20" width="40" height="26" rx="3" fill="#EEF2FF" stroke="#4F46E5" stroke-width="1.1"/>' +
        '  <text x="36" y="31" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6" font-weight="700" fill="#4338CA">AI APP</text>' +
        '  <text x="36" y="40" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#475569">io_uring</text>' +
        '  <rect x="64" y="20" width="40" height="26" rx="3" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.1"/>' +
        '  <text x="84" y="31" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6" font-weight="700" fill="#1D4ED8">SQ/CQ</text>' +
        '  <text x="84" y="40" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#475569">IOMMU</text>' +
        '  <rect x="112" y="20" width="40" height="26" rx="3" fill="#F8FAFC" stroke="#64748B" stroke-width="1.1"/>' +
        '  <text x="132" y="31" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6" font-weight="700" fill="#334155">PCIe</text>' +
        '  <text x="132" y="40" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#475569">DMA TLP</text>' +
        '  <rect x="160" y="20" width="64" height="26" rx="3" fill="#ECFDF5" stroke="#059669" stroke-width="1.1"/>' +
        '  <text x="192" y="31" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6" font-weight="700" fill="#047857">FTL · L2P</text>' +
        '  <text x="192" y="40" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.2" fill="#475569">GC · FDP</text>' +
        '  <line x1="56" y1="33" x2="64" y2="33" stroke="#4F46E5" stroke-width="1.4"/>' +
        '  <line x1="104" y1="33" x2="112" y2="33" stroke="#4F46E5" stroke-width="1.4"/>' +
        '  <line x1="152" y1="33" x2="160" y2="33" stroke="#4F46E5" stroke-width="1.4"/>' +
        '  <circle cx="60" cy="33" r="2.6" fill="#4F46E5"/>' +
        '  <circle cx="156" cy="33" r="2.6" fill="#10B981"/>' +
        '  <g fill="#E2E8F0" stroke="#94A3B8" stroke-width="0.5">' +
        '    <rect x="162" y="52" width="7" height="7"/><rect x="171" y="52" width="7" height="7" fill="#10B981"/><rect x="180" y="52" width="7" height="7" fill="#10B981"/><rect x="189" y="52" width="7" height="7" fill="#F59E0B"/><rect x="198" y="52" width="7" height="7"/><rect x="207" y="52" width="7" height="7" fill="#7C3AED"/>' +
        '    <rect x="162" y="61" width="7" height="7" fill="#CBD5E1"/><rect x="171" y="61" width="7" height="7"/><rect x="180" y="61" width="7" height="7" fill="#7C3AED"/><rect x="189" y="61" width="7" height="7" fill="#7C3AED"/><rect x="198" y="61" width="7" height="7" fill="#2563EB"/><rect x="207" y="61" width="7" height="7"/>' +
        '  </g>' +
        '  <text x="188" y="76" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.4" fill="#475569">NAND PAGES</text>' +
        '  <rect x="16" y="54" width="136" height="20" rx="3" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1"/>' +
        '  <rect x="20" y="60" width="14" height="8" rx="1.5" fill="#4F46E5"/><rect x="38" y="60" width="14" height="8" rx="1.5" fill="#7C3AED"/><rect x="56" y="60" width="14" height="8" rx="1.5" fill="#64748B"/><rect x="74" y="60" width="14" height="8" rx="1.5" fill="#10B981"/><rect x="92" y="60" width="14" height="8" rx="1.5" fill="#F59E0B"/><rect x="110" y="60" width="14" height="8" rx="1.5" fill="#DC2626"/><rect x="128" y="60" width="14" height="8" rx="1.5" fill="#0891B2"/>' +
        '  <rect x="16" y="80" width="208" height="16" rx="3" fill="#0F172A"/>' +
        '  <text x="120" y="90.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="600" fill="#C7D2FE">SQE → DOORBELL → DMA → FTL → NAND → CQE</text>' +
        '</svg>'
      );
    }

    if (type === 'aistack') {
      return (
        '<svg viewBox="0 0 240 112" width="100%" height="' + heightAttr + '" role="img" aria-label="AIStack AI workload architecture and storage data-path schematic">' +
        '  <rect x="8" y="8" width="224" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <!-- Top Pipeline: Training / Inference / Retrieval -->' +
        '  <rect x="18" y="16" width="60" height="32" rx="4" fill="#F5F3FF" stroke="#7C3AED" stroke-width="1.2"/>' +
        '  <text x="48" y="30" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.1" font-weight="700" fill="#6D28D9">PRE-TRAIN</text>' +
        '  <text x="48" y="41" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.2" fill="#475569">CKPT · INGEST</text>' +
        '  <rect x="90" y="16" width="60" height="32" rx="4" fill="#EDE9FE" stroke="#7C3AED" stroke-width="1.4"/>' +
        '  <text x="120" y="30" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.1" font-weight="700" fill="#5B21B6">LLM DECODE</text>' +
        '  <text x="120" y="41" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.2" fill="#475569">KV-CACHE</text>' +
        '  <rect x="162" y="16" width="60" height="32" rx="4" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.2"/>' +
        '  <text x="192" y="30" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.1" font-weight="700" fill="#2563EB">RAG / VEC</text>' +
        '  <text x="192" y="41" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.2" fill="#475569">DiskANN</text>' +
        '  <line x1="78" y1="32" x2="90" y2="32" stroke="#7C3AED" stroke-width="1.4"/>' +
        '  <line x1="150" y1="32" x2="162" y2="32" stroke="#2563EB" stroke-width="1.4"/>' +
        '  <!-- Middle SFT/RLHF & Tiering Bus -->' +
        '  <rect x="18" y="55" width="96" height="17" rx="3" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1"/>' +
        '  <text x="66" y="66" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="600" fill="#334155">SFT · LoRA · RLHF</text>' +
        '  <rect x="126" y="55" width="96" height="17" rx="3" fill="#FEF2F2" stroke="#FECACA" stroke-width="1"/>' +
        '  <text x="174" y="66" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="600" fill="#B91C1C">HBM ↔ NVMe TIER</text>' +
        '  <line x1="66" y1="48" x2="66" y2="55" stroke="#94A3B8" stroke-width="1"/>' +
        '  <line x1="174" y1="48" x2="174" y2="55" stroke="#94A3B8" stroke-width="1"/>' +
        '  <!-- Bottom Label Strip -->' +
        '  <rect x="18" y="79" width="204" height="17" rx="3" fill="#0F172A"/>' +
        '  <text x="120" y="90" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="600" fill="#DDD6FE">12 PLATES · 6 3D STACK MODELS + 6 AI FLOWS</text>' +
        '</svg>'
      );
    }

    if (type === 'onestoragewiki') {
      return (
        '<svg viewBox="0 0 240 112" width="100%" height="' + heightAttr + '" role="img" aria-label="OneStorageWiki isometric map of Host OS, PCIe, NVMe controller, FTL and NAND subsystems with OCP and OOB side channels">' +
        '  <rect x="8" y="8" width="224" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <!-- Isometric layer stack: HOST / PCIe / NVMe / FTL-NAND -->' +
        '  <polygon points="70,16 116,26 70,36 24,26" fill="#EFF6FF" stroke="#2563EB" stroke-width="1.1"/>' +
        '  <text x="70" y="28.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.6" font-weight="700" fill="#2563EB">HOST OS</text>' +
        '  <polygon points="70,31 116,41 70,51 24,41" fill="#F8FAFC" stroke="#475569" stroke-width="1.1"/>' +
        '  <text x="70" y="43.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.6" font-weight="700" fill="#0F172A">PCIe</text>' +
        '  <polygon points="70,46 116,56 70,66 24,56" fill="#EEF2FF" stroke="#4F46E5" stroke-width="1.1"/>' +
        '  <text x="70" y="58.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.6" font-weight="700" fill="#4338CA">NVMe · FDP</text>' +
        '  <polygon points="70,61 116,71 70,81 24,71" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.1"/>' +
        '  <text x="70" y="73.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.6" font-weight="700" fill="#DC2626">FTL · NAND</text>' +
        '  <!-- Side channels: OCP HBF / DSSD / OOB -->' +
        '  <rect x="134" y="18" width="88" height="16" rx="3" fill="#ECFDF5" stroke="#059669" stroke-width="1"/>' +
        '  <text x="178" y="28.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.3" font-weight="700" fill="#059669">OCP HBF · DSSD</text>' +
        '  <rect x="134" y="40" width="88" height="16" rx="3" fill="#F5F3FF" stroke="#7C3AED" stroke-width="1"/>' +
        '  <text x="178" y="50.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.3" font-weight="700" fill="#6D28D9">OOB · NVMe-MI · SPDM</text>' +
        '  <rect x="134" y="62" width="88" height="16" rx="3" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1"/>' +
        '  <text x="178" y="72.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.3" font-weight="600" fill="#334155">SQ/CQ · L2P · CELLS</text>' +
        '  <line x1="116" y1="26" x2="134" y2="26" stroke="#059669" stroke-width="1" stroke-dasharray="2 2"/>' +
        '  <line x1="116" y1="56" x2="134" y2="48" stroke="#7C3AED" stroke-width="1" stroke-dasharray="2 2"/>' +
        '  <line x1="116" y1="71" x2="134" y2="70" stroke="#94A3B8" stroke-width="1" stroke-dasharray="2 2"/>' +
        '  <!-- Bottom Strip -->' +
        '  <rect x="16" y="86" width="208" height="12" rx="3" fill="#0F172A"/>' +
        '  <text x="120" y="94.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="600" fill="#BFDBFE">ONESTORAGEWIKI · 8 SUBSYSTEMS · STEP FLOWS</text>' +
        '</svg>'
      );
    }

    // nvme3d — Dual-Layout (Device Cutaway + System Host & NVMe-MI OOB)
    return (
      '<svg viewBox="0 0 240 112" width="100%" height="' + heightAttr + '" role="img" aria-label="NVMe 3D Hardware Lab dual layout showing eSSD Device Cutaway and System Host with NVMe-MI OOB">' +
      '  <rect x="8" y="8" width="224" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
      '  <!-- Left Half: Layout 1 Device Cutaway -->' +
      '  <rect x="16" y="15" width="100" height="60" rx="4" fill="#FEF2F2" stroke="#FECACA" stroke-width="1.1"/>' +
      '  <text x="66" y="25.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.6" font-weight="700" fill="#DC2626">01 · eSSD DEVICE</text>' +
      '  <polygon points="66,31 104,42 66,53 28,42" fill="#FFFFFF" stroke="#64748B" stroke-width="0.9" stroke-dasharray="2 2"/>' +
      '  <polygon points="66,44 106,56 66,68 26,56" fill="#0F172A" stroke="#334155" stroke-width="1"/>' +
      '  <polygon points="50,51 62,54.5 50,58 38,54.5" fill="#DC2626"/>' +
      '  <polygon points="68,48 80,51.5 68,55 56,51.5" fill="#2563EB"/>' +
      '  <polygon points="82,53 94,56.5 82,60 70,56.5" fill="#475569"/>' +
      '  <circle cx="94" cy="54" r="2.6" fill="#059669"/>' +
      '  <!-- Right Half: Layout 2 System Host & NVMe-MI OOB -->' +
      '  <rect x="124" y="15" width="100" height="60" rx="4" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.1"/>' +
      '  <text x="174" y="25.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.6" font-weight="700" fill="#0F172A">02 · HOST &amp; OOB</text>' +
      '  <rect x="131" y="32" width="36" height="17" rx="3" fill="#EFF6FF" stroke="#2563EB" stroke-width="1"/>' +
      '  <text x="149" y="42.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.2" font-weight="700" fill="#2563EB">HOST</text>' +
      '  <rect x="181" y="32" width="36" height="17" rx="3" fill="#FEF2F2" stroke="#DC2626" stroke-width="1"/>' +
      '  <text x="199" y="42.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.2" font-weight="700" fill="#DC2626">eSSD</text>' +
      '  <line x1="167" y1="40.5" x2="181" y2="40.5" stroke="#0F172A" stroke-width="1.3"/>' +
      '  <rect x="145" y="55" width="58" height="14" rx="3" fill="#ECFDF5" stroke="#059669" stroke-width="1"/>' +
      '  <text x="174" y="64" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6" font-weight="700" fill="#059669">NVMe-MI OOB</text>' +
      '  <line x1="199" y1="49" x2="199" y2="55" stroke="#059669" stroke-width="1.1" stroke-dasharray="2 1"/>' +
      '  <!-- Bottom Strip -->' +
      '  <rect x="16" y="80" width="208" height="16" rx="3" fill="#0F172A"/>' +
      '  <text x="120" y="90.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.7" font-weight="600" fill="#FCA5A5">DUAL 3D WEBGL · DEVICE + SYSTEM HOST</text>' +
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

  function renderPrimaryActionButtons(links, isOverview) {
    return (links || [])
      .map(function (lnk) {
        var targetAttrs = lnk.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        var label = isOverview && lnk.overviewLabel ? lnk.overviewLabel : lnk.label;
        return (
          '<a href="' + esc(lnk.href) + '" class="btn ' + esc(lnk.style || 'btn-primary') + ' btn-sm"' + targetAttrs + '>' +
          '  <span>' + esc(label) + '</span>' + arrowUpRightSvg() +
          '</a>'
        );
      })
      .join('');
  }

  /**
   * TAB 1: Compact 3-Company Career Strip (SanDisk · Celeno/Renesas · Intel)
   */
  function renderCareerStrip() {
    var container = doc.getElementById('career-strip');
    if (!container) return;

    container.innerHTML = PROFILE.experience
      .map(function (role, idx) {
        var idxLabel = '0' + String(idx + 1);
        var periodRight = role.isCurrent
          ? '<span class="career-current-pill"><span class="live-dot" aria-hidden="true"></span>' + esc(role.period) + '</span>'
          : '<span class="career-period-tag">' + esc(role.period) + '</span>';

        return (
          '<button type="button" class="career-card' + (role.isCurrent ? ' is-current' : '') + '" data-tab-link="profile" aria-label="View ' + esc(role.company) + ' experience in Profile and Career">' +
          '  <div class="career-card-top">' +
          '    <span class="career-company-row">' +
          '      <span class="career-index' + (role.accent === 'crimson' ? ' is-crimson' : '') + '">' + idxLabel + '</span>' +
          '      <span class="career-company">' + esc(role.shortCompany) + '</span>' +
          '    </span>' +
               periodRight +
          '  </div>' +
          '  <div class="career-role">' + esc(role.shortRole) + '</div>' +
          '  <div class="career-meta-line">' + esc(role.employmentType) + ' · ' + esc(role.location) + '</div>' +
          '  <p class="career-note">' + esc(role.overviewNote) + '</p>' +
          '</button>'
        );
      })
      .join('');
  }

  /**
   * TAB 1: Compact 5-Pillar Stack Map (2-Column Vertical Stack + Full-Height Specs Rail)
   * Symmetrical architecture map with zero orphan cards + Bottom Learning Path Bar.
   */
  function renderOverviewSuite() {
    var container = doc.getElementById('overview-suite-grid');
    if (!container) return;

    var extAttrs = ' target="_blank" rel="noopener noreferrer"';

    var bandsHtml =
      /* Pillar 5: AI Workloads & Lifecycle (Violet) */
      '<article class="pillar-band is-violet">' +
      '  <div class="pillar-band-main">' +
      '    <div class="pillar-band-head">' +
      '      <span class="pillar-code-badge is-violet">PILLAR 5</span>' +
      '      <h3 class="pillar-band-title">AI Workloads &amp; Lifecycle</h3>' +
      '      <span class="pillar-band-count">AIStack · 12 plates (6 3D + 6 SVG)</span>' +
      '    </div>' +
      '    <p class="pillar-band-desc">' +
             linkifySafe('7-layer AI stack, 6 lifecycle phases, PyTorch DCP checkpoints, vLLM PagedAttention & KV-Cache tiering, RAG, DiskANN & MLPerf.') +
      '    </p>' +
      '  </div>' +
      '  <div class="pillar-band-actions">' +
      '    <a href="https://guymdls.github.io/aistack/" class="btn btn-violet btn-sm"' + extAttrs + '>' +
      '      <span>Launch AIStack</span>' + arrowUpRightSvg() +
      '    </a>' +
      '    <a href="https://guymdls.github.io/aistack/?plate=ai-7layer-stack" class="pillar-pill-link is-violet"' + extAttrs + '>7-Layer Stack ↗</a>' +
      '    <a href="https://guymdls.github.io/aistack/?plate=ai-vllm-serving-path" class="pillar-pill-link is-violet"' + extAttrs + '>vLLM KV-Cache ↗</a>' +
      '  </div>' +
      '</article>' +

      /* Pillar 4: Storage I/O Path: Host to NAND (Indigo) */
      '<article class="pillar-band is-indigo">' +
      '  <div class="pillar-band-main">' +
      '    <div class="pillar-band-head">' +
      '      <span class="pillar-code-badge is-indigo">PILLAR 4</span>' +
      '      <h3 class="pillar-band-title">Storage I/O Path: Host to NAND</h3>' +
      '      <span class="pillar-band-count">IOPath (10 3D) · 3D Lab (2) · ArchStack NVMe (7)</span>' +
      '    </div>' +
      '    <p class="pillar-band-desc">' +
             linkifySafe('Trace live host commands across io_uring, SQ/CQ, IOMMU, PCIe DMA, FTL/L2P, GC/FDP/ZNS/NVMe KV, PLP & 3D NAND hardware.') +
      '    </p>' +
      '  </div>' +
      '  <div class="pillar-band-actions">' +
      '    <a href="https://guymdls.github.io/iopath/" class="btn btn-indigo btn-sm"' + extAttrs + '>' +
      '      <span>IOPath (10 3D sims)</span>' + arrowUpRightSvg() +
      '    </a>' +
      '    <a href="https://guymdls.github.io/iopath/cinema.html" class="pillar-pill-link is-indigo"' + extAttrs + '>3D Cinema (Dark Silicon) ↗</a>' +
      '    <a href="./ssd-3d/index.html" class="pillar-pill-link is-crimson">NVMe 3D Lab (2 WebGL) →</a>' +
      '    <a href="./archstack/index.html?track=nvme-storage" class="pillar-pill-link is-indigo">ArchStack NVMe Storage (7) →</a>' +
      '  </div>' +
      '</article>' +

      /* Pillar 3: Data-Center & AI Hardware (Teal) */
      '<article class="pillar-band is-teal">' +
      '  <div class="pillar-band-main">' +
      '    <div class="pillar-band-head">' +
      '      <span class="pillar-code-badge is-teal">PILLAR 3</span>' +
      '      <h3 class="pillar-band-title">Data-Center &amp; AI Hardware</h3>' +
      '      <span class="pillar-band-count">ArchStack AI Hardware Track · 9 plates</span>' +
      '    </div>' +
      '    <p class="pillar-band-desc">' +
             linkifySafe('GPU, HBM, HBF, CXL 3.1 coherent pooling, SmartNIC/RDMA fabrics, OCP Rack power/cooling, BMC DC-SCM & hardware Root of Trust.') +
      '    </p>' +
      '  </div>' +
      '  <div class="pillar-band-actions">' +
      '    <a href="./archstack/index.html?track=ai-hw" class="btn btn-teal btn-sm">' +
      '      <span>AI Hardware Track (9)</span>' + arrowUpRightSvg() +
      '    </a>' +
      '    <a href="./archstack/index.html?track=ai-hw&plate=memory-hierarchy" class="pillar-pill-link is-teal">Memory Tiers →</a>' +
      '    <a href="./archstack/index.html?track=ai-hw&plate=cxl-pooling" class="pillar-pill-link is-teal">CXL 3.1 Pooling →</a>' +
      '  </div>' +
      '</article>' +

      /* Pillar 2: Classic Computer Architecture (Cobalt + START HERE) */
      '<article class="pillar-band is-cobalt">' +
      '  <div class="pillar-band-main">' +
      '    <div class="pillar-band-head">' +
      '      <span class="pillar-code-badge is-cobalt">PILLAR 2</span>' +
      '      <span class="pillar-start-badge">START HERE</span>' +
      '      <h3 class="pillar-band-title">Classic Computer Architecture</h3>' +
      '      <span class="pillar-band-count">ArchStack Classic Track · 7 plates</span>' +
      '    </div>' +
      '    <p class="pillar-band-desc">' +
             linkifySafe('CPU chiplets, MMU/TLB address translation, DDR5 DRAM channels, PCIe 6.0 FLIT interconnect & Linux OS Kernel I/O stack.') +
      '    </p>' +
      '  </div>' +
      '  <div class="pillar-band-actions">' +
      '    <a href="./archstack/index.html?track=classic" class="btn btn-primary btn-sm">' +
      '      <span>Classic Track (7)</span>' + arrowUpRightSvg() +
      '    </a>' +
      '    <a href="./archstack/index.html?track=classic&plate=fullstack-os-hw" class="pillar-pill-link is-cobalt">HW-to-OS Stack →</a>' +
      '    <a href="./archstack/index.html?track=classic&plate=pcie-fabric" class="pillar-pill-link is-cobalt">PCIe 6.0 Fabric →</a>' +
      '  </div>' +
      '</article>';

    var specsRailHtml =
      '<aside class="specs-rail-card" aria-label="Industry Specifications Rail — SpecLab">' +
      '  <div class="specs-rail-top">' +
      '    <div class="specs-rail-kicker-row">' +
      '      <span class="pillar-code-badge is-emerald">SPECS RAIL</span>' +
      '      <span class="specs-rail-span-tag">Spans All 4 Layers</span>' +
      '    </div>' +
      '    <h3 class="specs-rail-title">Industry Specifications Rail</h3>' +
      '    <div class="specs-rail-sub">SpecLab · 30 Interactive Plates + FDP Sim</div>' +
      '    <p class="specs-rail-desc">' +
             linkifySafe('Normative wire, queue, register & fleet contracts: 64B SQE/CQE, PRP/SGL, LID C0h–CAh, Latency Monitor, NVMe-MI, SPDM, UCIe/AXI HBF & NVMe FDP RU/RUH/GC.') +
      '    </p>' +
      '    <div class="specs-rail-tracks">' +
      '      <a href="https://guymdls.github.io/speclab/?spec=nvme" class="specs-track-btn"' + extAttrs + '>' +
      '        <span class="specs-track-info">' +
      '          <span class="specs-track-name">NVMe Base Rev. 2.4</span>' +
      '          <span class="specs-track-meta">Queues · SQE/CQE · PRP/SGL · ANA</span>' +
      '        </span>' +
      '        <span class="specs-track-count">8 ↗</span>' +
      '      </a>' +
      '      <a href="https://guymdls.github.io/speclab/?spec=ocp" class="specs-track-btn"' + extAttrs + '>' +
      '        <span class="specs-track-info">' +
      '          <span class="specs-track-name">OCP DSSD v2.7</span>' +
      '          <span class="specs-track-meta">C0h–CAh · Lat Mon · PLP · NVMe-MI</span>' +
      '        </span>' +
      '        <span class="specs-track-count">9 ↗</span>' +
      '      </a>' +
      '      <a href="https://guymdls.github.io/speclab/?spec=hbf" class="specs-track-btn"' + extAttrs + '>' +
      '        <span class="specs-track-info">' +
      '          <span class="specs-track-name">OCP HBF v0.7.0</span>' +
      '          <span class="specs-track-meta">16-Hi NAND · UCIe/AXI · REDCAP</span>' +
      '        </span>' +
      '        <span class="specs-track-count">8 ↗</span>' +
      '      </a>' +
      '      <a href="https://guymdls.github.io/speclab/?spec=fdp" class="specs-track-btn"' + extAttrs + '>' +
      '        <span class="specs-track-info">' +
      '          <span class="specs-track-name">NVMe FDP + Live GC Sim</span>' +
      '          <span class="specs-track-meta">RU · RUH · PH · PID · Live GC WAF</span>' +
      '        </span>' +
      '        <span class="specs-track-count">5+Sim ↗</span>' +
      '      </a>' +
      '    </div>' +
      '  </div>' +
      '  <div class="specs-rail-bottom">' +
      '    <a href="https://guymdls.github.io/speclab/" class="btn btn-emerald btn-sm specs-rail-launch"' + extAttrs + '>' +
      '      <span>Open SpecLab (30 Plates + FDP Sim)</span>' + arrowUpRightSvg() +
      '    </a>' +
      '    <a href="./glossary/index.html" class="specs-rail-glossary">' +
      '      <span>122-Term Technical Glossary</span>' +
      '      <span class="specs-rail-glossary-arrow" aria-hidden="true">→</span>' +
      '    </a>' +
      '  </div>' +
      '</aside>';

    var learningBarHtml =
      '<div class="learning-path-bar" role="region" aria-label="Recommended Bottom-Up Learning Flow">' +
      '  <div class="learning-flow-wrap">' +
      '    <span class="learning-flow-label">Start Here</span>' +
      '    <div class="learning-flow-steps">' +
      '      <a href="./archstack/index.html?track=classic" class="learning-step-chip is-cobalt"><span class="l-dot"></span>2 Classic Arch</a>' +
      '      <span class="learning-step-arrow" aria-hidden="true">→</span>' +
      '      <a href="./archstack/index.html?track=ai-hw" class="learning-step-chip is-teal"><span class="l-dot"></span>3 AI Hardware</a>' +
      '      <span class="learning-step-arrow" aria-hidden="true">→</span>' +
      '      <a href="https://guymdls.github.io/iopath/" class="learning-step-chip is-indigo"' + extAttrs + '><span class="l-dot"></span>4 Host-to-NAND Path</a>' +
      '      <span class="learning-step-arrow" aria-hidden="true">→</span>' +
      '      <a href="https://guymdls.github.io/aistack/" class="learning-step-chip is-violet"' + extAttrs + '><span class="l-dot"></span>5 AI Stack</a>' +
      '      <span class="learning-specs-note"><span class="l-dot"></span>Specs Rail at every step</span>' +
      '    </div>' +
      '  </div>' +
      '  <button type="button" class="btn btn-dark btn-sm learning-explore-btn" data-tab-link="projects">' +
      '    <span>Explore Journeys &amp; Topic Finder →</span>' +
      '  </button>' +
      '</div>';

    container.innerHTML =
      '<div class="pillar-stack-map">' +
      '  <div class="pillar-bands-col">' + bandsHtml + '</div>' +
         specsRailHtml +
      '</div>' +
      learningBarHtml;
  }

  /**
   * TAB 2 (EXPLORE) · Section 1: Big Picture Suite Primer (SuiteKit)
   */
  function initExplorePrimer() {
    var primerEl = doc.getElementById('hub-suite-primer');
    if (!primerEl || !global.SuiteKit || typeof global.SuiteKit.mountPrimer !== 'function') return;
    global.SuiteKit.mountPrimer(primerEl, 'suite-overview', { defaultCollapsed: false });
  }

  /**
   * TAB 2 (EXPLORE) · Section 2: Cross-Suite Topic Finder
   */
  function searchGlossaryAndSuite(rawQuery, forcedTermId) {
    var terms = (global.SuiteKit && global.SuiteKit.getAllTerms) ? global.SuiteKit.getAllTerms() : (global.SUITE_GLOSSARY_TERMS || []);
    var idx = global.SUITE_INDEX || { items: [], itemsByKey: {}, termAppearances: {} };
    var q = String(rawQuery || '').trim();
    var qLow = q.toLowerCase();

    var termHits = [];
    if (forcedTermId) {
      var forced = null;
      for (var fi = 0; fi < terms.length; fi++) {
        if (terms[fi].id === forcedTermId) { forced = terms[fi]; break; }
      }
      if (forced) {
        termHits.push({ entry: forced, score: 200 });
      }
    }

    if (qLow) {
      for (var i = 0; i < terms.length; i++) {
        var entry = terms[i];
        if (!entry || (forcedTermId && entry.id === forcedTermId)) continue;
        var score = 0;
        var termLow = (entry.term || '').toLowerCase();
        var idLow = (entry.id || '').toLowerCase();
        var fullLow = (entry.fullName || '').toLowerCase();
        var aliases = Array.isArray(entry.aliases) ? entry.aliases : [];

        if (idLow === qLow || termLow === qLow) {
          score = 120;
        } else {
          for (var a = 0; a < aliases.length; a++) {
            var al = String(aliases[a] || '').toLowerCase();
            if (al === qLow) { score = Math.max(score, 115); break; }
            if (al.indexOf(qLow) === 0) score = Math.max(score, 80);
            else if (al.indexOf(qLow) !== -1) score = Math.max(score, 58);
          }
          if (score < 115) {
            if (termLow.indexOf(qLow) === 0) score = Math.max(score, 85);
            else if (fullLow.indexOf(qLow) === 0) score = Math.max(score, 72);
            else if (termLow.indexOf(qLow) !== -1 || fullLow.indexOf(qLow) !== -1) score = Math.max(score, 56);
            else if ((entry.oneLine || '').toLowerCase().indexOf(qLow) !== -1) score = Math.max(score, 30);
            else if (qLow.length >= 3 && (entry.bigPicture || '').toLowerCase().indexOf(qLow) !== -1) score = Math.max(score, 15);
          }
        }

        if (score > 0) {
          termHits.push({ entry: entry, score: score });
        }
      }
    }

    termHits.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return (a.entry.term || '').localeCompare(b.entry.term || '');
    });

    // When clicking a curated pill, show the exact term (and closely matching aliases) without noisy substring clutter
    var strongTerms = termHits.filter(function (h) { return h.score >= 56; });
    var visibleTerms = forcedTermId
      ? termHits.filter(function (h) { return h.score >= 80; }).slice(0, 4)
      : (strongTerms.length ? strongTerms.slice(0, 6) : termHits.slice(0, 5));

    // Gather matching suite items via termAppearances + direct search across SUITE_INDEX.items
    var suiteScoreByKey = {};
    var appearances = idx.termAppearances || {};
    var itemsByKey = idx.itemsByKey || {};

    var appearanceSources = forcedTermId
      ? visibleTerms.slice(0, 1)
      : visibleTerms.filter(function (h) { return h.score >= 56; }).slice(0, 4);

    for (var s = 0; s < appearanceSources.length; s++) {
      var tHit = appearanceSources[s];
      var refKeys = appearances[tHit.entry.id] || [];
      for (var rk = 0; rk < refKeys.length; rk++) {
        var key = refKeys[rk];
        if (!itemsByKey[key]) continue;
        suiteScoreByKey[key] = Math.max(suiteScoreByKey[key] || 0, tHit.score >= 115 ? 95 : 65);
      }
    }

    if (qLow) {
      var allItems = idx.items || [];
      for (var j = 0; j < allItems.length; j++) {
        var it = allItems[j];
        var hayTitle = (it.title || '').toLowerCase();
        var hayCode = (it.code || '').toLowerCase();
        var hayId = (it.id || '').toLowerCase();
        var hayTrack = (it.track || '').toLowerCase();
        var hayApp = ((APP_META[it.app] && APP_META[it.app].label) || it.app || '').toLowerCase();
        var itemScore = 0;
        if (hayCode === qLow || hayId === qLow) itemScore = 110;
        else if (hayTitle.indexOf(qLow) !== -1) itemScore = 100;
        else if (hayTrack.indexOf(qLow) !== -1 || hayApp.indexOf(qLow) !== -1 || hayId.indexOf(qLow) !== -1) itemScore = 70;
        if (itemScore > 0) {
          suiteScoreByKey[it.key] = Math.max(suiteScoreByKey[it.key] || 0, itemScore);
        }
      }
    }

    var suiteHits = Object.keys(suiteScoreByKey).map(function (k) {
      return { item: itemsByKey[k], score: suiteScoreByKey[k] };
    });

    suiteHits.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      var oa = (APP_META[a.item.app] && APP_META[a.item.app].order) || 9;
      var ob = (APP_META[b.item.app] && APP_META[b.item.app].order) || 9;
      if (oa !== ob) return oa - ob;
      return (a.item.code || '').localeCompare(b.item.code || '');
    });

    return {
      terms: visibleTerms.map(function (h) { return h.entry; }),
      items: suiteHits.map(function (h) { return h.item; })
    };
  }

  function renderTopicFinderResults() {
    var resultsEl = doc.getElementById('topic-finder-results');
    var clearBtn = doc.getElementById('topic-finder-clear');
    if (!resultsEl) return;

    var q = (topicFinderState.query || '').trim();
    if (clearBtn) clearBtn.hidden = !q;

    if (!q && !topicFinderState.activeTermId) {
      resultsEl.innerHTML =
        '<div class="topic-default-prompt">' +
        '  <span class="topic-prompt-dot" aria-hidden="true"></span>' +
        '  <span>Select any topic pill above or type a term (e.g. <strong>WAF</strong>, <strong>FDP</strong>, <strong>HBF</strong>, <strong>KV-Cache</strong>, <strong>Latency Monitor</strong>) to inspect its glossary explainer and jump straight to every matching plate, spec, and 3D simulation across all 5 apps.</span>' +
        '</div>';
      return;
    }

    var res = searchGlossaryAndSuite(q, topicFinderState.activeTermId);
    var domainLabels = (global.SuiteKit && global.SuiteKit.DOMAIN_LABELS) || {};

    if (!res.terms.length && !res.items.length) {
      resultsEl.innerHTML =
        '<div class="topic-empty-state">' +
        '  <span>No glossary terms or suite plates matched <strong>“' + esc(q) + '”</strong>. Try WAF, FDP, HBF, CXL, KV-Cache, PLP, NVMe-MI, or SQ/CQ.</span>' +
        '  <button type="button" class="btn btn-secondary btn-sm" data-topic-reset>Reset search</button>' +
        '</div>';
      return;
    }

    var termsHtml = '';
    if (res.terms.length) {
      termsHtml = res.terms
        .map(function (entry) {
          var domLabel = domainLabels[entry.domain] || entry.domain || 'Glossary';
          return (
            '<div class="topic-term-card">' +
            '  <div class="topic-term-head">' +
            '    <div class="topic-term-titles">' +
            '      <span class="topic-term-name">' + esc(entry.term) + '</span>' +
            (entry.fullName && entry.fullName !== entry.term
              ? '<span class="topic-term-full">' + esc(entry.fullName) + '</span>'
              : '') +
            '    </div>' +
            '    <span class="sk-badge sk-badge-' + esc(entry.domain || 'system') + '">' + esc(domLabel) + '</span>' +
            '  </div>' +
            '  <p class="topic-term-one">' + esc(entry.oneLine || '') + '</p>' +
            '  <div class="topic-term-foot">' +
            '    <button type="button" class="topic-explainer-btn" data-sk-term="' + esc(entry.id) + '">' +
            '      Open Full Explainer →' +
            '    </button>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');
    } else {
      termsHtml = '<div class="topic-col-empty">No direct glossary term — see matching suite views alongside.</div>';
    }

    var maxVisible = topicFinderState.expanded ? res.items.length : 10;
    var shownItems = res.items.slice(0, maxVisible);
    var itemsHtml = '';

    if (shownItems.length) {
      itemsHtml =
        '<div class="topic-hit-list">' +
        shownItems
          .map(function (it) {
            var meta = APP_META[it.app] || { label: it.app, tone: 'slate' };
            var link = resolveSuiteLink(it.url);
            var extAttr = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
            return (
              '<a class="topic-hit-item" href="' + esc(link.href) + '"' + extAttr + '>' +
              '  <span class="topic-app-badge is-' + esc(meta.tone) + '">' + esc(meta.label) + '</span>' +
              (it.code ? '<span class="topic-hit-code">' + esc(it.code) + '</span>' : '') +
              '  <span class="topic-hit-title">' + esc(it.title) + '</span>' +
              '  <span class="topic-hit-arrow" aria-hidden="true">' + (link.external ? '↗' : '→') + '</span>' +
              '</a>'
            );
          })
          .join('') +
        '</div>' +
        (res.items.length > maxVisible
          ? '<button type="button" class="topic-show-more" data-topic-expand>Show all ' + res.items.length + ' cross-suite matches ▾</button>'
          : '');
    } else {
      itemsHtml = '<div class="topic-col-empty">No matching plates or simulations indexed for this query yet.</div>';
    }

    resultsEl.innerHTML =
      '<div class="topic-results-meta">' +
      '  <span class="mono">Results for <strong>“' + esc(q) + '”</strong></span>' +
      '  <span class="topic-results-counts">' +
           res.terms.length + ' glossary ' + (res.terms.length === 1 ? 'explainer' : 'explainers') +
      '    · ' + res.items.length + ' cross-suite ' + (res.items.length === 1 ? 'match' : 'matches') +
      '  </span>' +
      '</div>' +
      '<div class="topic-results-grid">' +
      '  <div class="topic-results-col">' +
      '    <div class="topic-col-kicker">Glossary Explainers (' + res.terms.length + ')</div>' +
      '    <div class="topic-term-list">' + termsHtml + '</div>' +
      '  </div>' +
      '  <div class="topic-results-col">' +
      '    <div class="topic-col-kicker">Matching Plates, Specs, Sims &amp; 3D Views (' + res.items.length + ')</div>' +
           itemsHtml +
      '  </div>' +
      '</div>';
  }

  function syncTopicPillStates() {
    var pillsBar = doc.getElementById('topic-finder-pills');
    if (!pillsBar) return;
    var qLow = (topicFinderState.query || '').trim().toLowerCase();
    var btns = pillsBar.querySelectorAll('.topic-quick-pill');
    for (var i = 0; i < btns.length; i++) {
      var termId = btns[i].getAttribute('data-topic-id');
      var labelLow = (btns[i].getAttribute('data-topic-label') || '').toLowerCase();
      var active = (topicFinderState.activeTermId && topicFinderState.activeTermId === termId) || (qLow && qLow === labelLow);
      btns[i].classList.toggle('is-active', !!active);
      btns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function initTopicFinder() {
    var pillsBar = doc.getElementById('topic-finder-pills');
    var inputEl = doc.getElementById('topic-finder-input');
    var clearBtn = doc.getElementById('topic-finder-clear');
    var resultsEl = doc.getElementById('topic-finder-results');
    if (!pillsBar || !inputEl || !resultsEl) return;

    pillsBar.innerHTML = CURATED_TOPICS
      .map(function (t) {
        return (
          '<button type="button" class="topic-quick-pill" data-topic-id="' + esc(t.termId) + '" data-topic-label="' + esc(t.label) + '" aria-pressed="false">' +
          esc(t.label) +
          '</button>'
        );
      })
      .join('');

    pillsBar.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.topic-quick-pill');
      if (!btn) return;
      var termId = btn.getAttribute('data-topic-id') || '';
      var label = btn.getAttribute('data-topic-label') || '';
      if (topicFinderState.activeTermId === termId && topicFinderState.query === label) {
        topicFinderState.activeTermId = '';
        topicFinderState.query = '';
        inputEl.value = '';
      } else {
        topicFinderState.activeTermId = termId;
        topicFinderState.query = label;
        inputEl.value = label;
      }
      topicFinderState.expanded = false;
      syncTopicPillStates();
      renderTopicFinderResults();
    });

    inputEl.addEventListener('input', function () {
      var val = inputEl.value || '';
      topicFinderState.query = val;
      topicFinderState.activeTermId = '';
      topicFinderState.expanded = false;
      // Match exact curated pill if user typed it
      var low = val.trim().toLowerCase();
      for (var i = 0; i < CURATED_TOPICS.length; i++) {
        if (CURATED_TOPICS[i].label.toLowerCase() === low) {
          topicFinderState.activeTermId = CURATED_TOPICS[i].termId;
          break;
        }
      }
      syncTopicPillStates();
      renderTopicFinderResults();
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        topicFinderState.query = '';
        topicFinderState.activeTermId = '';
        topicFinderState.expanded = false;
        inputEl.value = '';
        syncTopicPillStates();
        renderTopicFinderResults();
        inputEl.focus();
      });
    }

    resultsEl.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-topic-expand]')) {
        topicFinderState.expanded = true;
        renderTopicFinderResults();
        return;
      }
      if (ev.target.closest('[data-topic-reset]')) {
        topicFinderState.query = '';
        topicFinderState.activeTermId = '';
        topicFinderState.expanded = false;
        inputEl.value = '';
        syncTopicPillStates();
        renderTopicFinderResults();
        inputEl.focus();
      }
    });

    renderTopicFinderResults();
  }

  /**
   * TAB 2 (EXPLORE) · Section 3: 4 Guided Cross-App Journeys (2x2 Grid)
   */
  function renderJourneys() {
    var gridEl = doc.getElementById('hub-journeys-grid');
    if (!gridEl || !global.SUITE_INDEX || !Array.isArray(global.SUITE_INDEX.journeys)) return;

    gridEl.innerHTML = global.SUITE_INDEX.journeys
      .map(function (journey) {
        var steps = journey.steps || [];
        var accent = journey.accent || '#2563EB';
        var firstStep = steps[0];
        var startLink = firstStep ? buildJourneyHref(firstStep.url, journey.id, 1) : { href: '#', external: false };
        var startExt = startLink.external ? ' target="_blank" rel="noopener noreferrer"' : '';

        var stepsHtml = steps
          .map(function (st, idx) {
            var num = idx + 1;
            var stepLink = buildJourneyHref(st.url, journey.id, num);
            var stExt = stepLink.external ? ' target="_blank" rel="noopener noreferrer"' : '';
            var tooltip = st.label + (st.note ? ' — ' + st.note : '');
            return (
              '<a class="journey-step-pill" href="' + esc(stepLink.href) + '"' + stExt + ' title="' + esc(tooltip) + '">' +
              '  <span class="journey-step-num">' + num + '.</span>' +
              '  <span>' + esc(st.short || st.label) + '</span>' +
              '</a>' +
              (idx < steps.length - 1 ? '<span class="journey-step-arrow" aria-hidden="true">→</span>' : '')
            );
          })
          .join('');

        return (
          '<article class="journey-card" style="--journey-accent:' + esc(accent) + '">' +
          '  <div class="journey-card-top">' +
          '    <div class="journey-meta-row">' +
          '      <span class="journey-level-badge">' + esc(journey.level) + '</span>' +
          '      <span class="badge badge-slate">' + steps.length + ' Steps</span>' +
          '    </div>' +
          '    <h3 class="journey-title">' + esc(journey.title) + '</h3>' +
          '    <p class="journey-summary">' + linkifySafe(journey.summary) + '</p>' +
          '    <div class="journey-steps-flow" aria-label="Journey steps">' + stepsHtml + '</div>' +
          '  </div>' +
          '  <div class="journey-footer">' +
          '    <span class="journey-start-note">Begins at Step 1 · ' + esc(firstStep ? firstStep.short : '') + '</span>' +
          '    <a href="' + esc(startLink.href) + '" class="btn btn-sm btn-journey"' + startExt + '>' +
          '      <span>Start Journey →</span>' +
          '    </a>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');
  }

  /**
   * TAB 2 (EXPLORE) · Section 4: All 5 Modules Grouped & Filterable (with SuiteKit Linkify)
   */
  function renderUnifiedProjects(filter) {
    var container = doc.getElementById('unified-projects-grid');
    if (!container) return;

    var items = PROFILE.projects.filter(function (proj) {
      if (filter === 'all') return true;
      return proj.categories && proj.categories.indexOf(filter) !== -1;
    }).sort(function (a, b) { return (a.featuredRank || 99) - (b.featuredRank || 99); });

    container.classList.toggle('is-single-result', items.length === 1);

    container.innerHTML = items
      .map(function (proj) {
        var highlightsHtml = (proj.highlights || [])
          .map(function (h) { return '<li>' + linkifySafe(h) + '</li>'; })
          .join('');
        var tagsHtml = (proj.tags || [])
          .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; })
          .join('');
        var isWideCard = proj.wide || items.length === 1;

        return (
          '<article class="project-card' + toneCardClass(proj.badgeTone) + (isWideCard ? ' is-wide' : '') + '">' +
          '  <div class="project-preview-banner">' +
          '    <span class="preview-stat-tag">' + esc(proj.statTag) + '</span>' +
               buildPreviewSvg(proj.previewType, false) +
          '  </div>' +
          '  <div class="project-body">' +
          '    <div class="project-body-top">' +
          '      <div class="feature-meta-row">' +
          '        <span class="badge badge-' + esc(proj.badgeTone) + '">' +
          '          <span class="live-dot" aria-hidden="true"></span>' + esc(proj.badge) +
          '        </span>' +
          '        <span class="badge badge-slate">' + esc(proj.categoryLabel) + '</span>' +
          '      </div>' +
          '      <h3 class="project-title">' + esc(proj.title) + '</h3>' +
          '      <p class="project-subtitle">' + esc(proj.subtitle) + '</p>' +
          '      <p class="project-desc">' + linkifySafe(proj.description) + '</p>' +
          '      <ul class="highlights-list">' + highlightsHtml + '</ul>' +
          '    </div>' +
          '    <div class="project-body-bottom">' +
          '      <div class="chip-row">' + tagsHtml + '</div>' +
          '      <div class="project-actions-row">' +
                   renderPrimaryActionButtons(proj.primaryLinks, false) +
          (proj.repoUrl
            ? '<a href="' + esc(proj.repoUrl) + '" class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer">' +
              githubIconSvg() + '<span>GitHub Repo</span>' + arrowUpRightSvg() + '</a>'
            : '') +
          '      </div>' +
          '    </div>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');
  }

  /**
   * TAB 3: Faithful LinkedIn-Style Profile & Career View
   */
  function renderProfileSection() {
    // About / Summary
    var aboutEl = doc.getElementById('profile-about-summary');
    if (aboutEl && PROFILE.meta && PROFILE.meta.aboutParagraphs) {
      aboutEl.innerHTML = PROFILE.meta.aboutParagraphs
        .map(function (p) { return '<p>' + esc(p) + '</p>'; })
        .join('');
    }

    // Experience Timeline
    var expEl = doc.getElementById('experience-timeline');
    if (expEl) {
      expEl.innerHTML = PROFILE.experience
        .map(function (item) {
          var bulletsHtml = (item.highlights || [])
            .map(function (h) { return '<li>' + esc(h) + '</li>'; })
            .join('');
          var skillChips = (item.skills || [])
            .map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; })
            .join('');

          return (
            '<div class="timeline-item' + (item.isCurrent ? ' is-current' : '') + '">' +
            '  <div class="timeline-meta">' +
            '    <span class="timeline-period">' + esc(item.period) + ' · ' + esc(item.employmentType) + '</span>' +
            (item.isCurrent
              ? '<span class="badge badge-crimson"><span class="live-dot" aria-hidden="true"></span>Current Role</span>'
              : '<span class="badge badge-slate">' + esc(item.location) + '</span>') +
            '  </div>' +
            '  <h4 class="timeline-role">' + esc(item.role) + '</h4>' +
            '  <p class="timeline-org"><strong>' + esc(item.company) + '</strong> · ' + esc(item.location) + '</p>' +
            '  <ul class="highlights-list">' + bulletsHtml + '</ul>' +
            (skillChips ? '<div class="chip-row timeline-chips">' + skillChips + '</div>' : '') +
            '</div>'
          );
        })
        .join('');
    }

    // Education
    var eduEl = doc.getElementById('education-list');
    if (eduEl) {
      eduEl.innerHTML = PROFILE.education
        .map(function (edu) {
          return (
            '<div class="edu-card">' +
            '  <div class="edu-top">' +
            '    <h4 class="edu-institution">' + esc(edu.institution) + '</h4>' +
            '    <span class="badge badge-slate">' + esc(edu.period) + '</span>' +
            '  </div>' +
            '  <p class="edu-degree">' + esc(edu.degree) + '</p>' +
            (edu.details ? '<p class="edu-details">' + esc(edu.details) + '</p>' : '') +
            '</div>'
          );
        })
        .join('');
    }

    // Exact 10 LinkedIn Skills
    var skillsEl = doc.getElementById('linkedin-skills-list');
    if (skillsEl) {
      skillsEl.innerHTML = PROFILE.skills
        .map(function (skill, idx) {
          var isPrimary = idx < 2;
          return '<span class="skill-pill' + (isPrimary ? ' is-primary' : '') + '">' + esc(skill) + '</span>';
        })
        .join('');
    }

    // Compact Technical Stack Groups
    var stackEl = doc.getElementById('stack-groups-grid');
    if (stackEl && PROFILE.stackGroups) {
      stackEl.innerHTML = PROFILE.stackGroups
        .map(function (grp) {
          return (
            '<div class="stack-mini-card is-' + esc(grp.accent) + '">' +
            '  <span class="stack-mini-label">' + esc(grp.label) + '</span>' +
            '  <span class="stack-mini-items">' + esc(grp.items.join(' · ')) + '</span>' +
            '</div>'
          );
        })
        .join('');
    }

    // Licenses & Certifications (4 deduplicated)
    var certsEl = doc.getElementById('certifications-list');
    if (certsEl) {
      certsEl.innerHTML = PROFILE.certifications
        .map(function (cert) {
          return (
            '<div class="cert-item">' +
            '  <div class="cert-main">' +
            '    <h4 class="cert-title">' + esc(cert.title) + '</h4>' +
            '    <div class="cert-meta">' + esc(cert.issuer) + ' · Issued ' + esc(cert.issued) + '</div>' +
            '  </div>' +
            '  <span class="cert-id mono">ID ' + esc(cert.credentialId) + '</span>' +
            '</div>'
          );
        })
        .join('');
    }

    // Languages
    var langEl = doc.getElementById('languages-list');
    if (langEl) {
      langEl.innerHTML = PROFILE.languages
        .map(function (lang) {
          return (
            '<div class="language-item">' +
            '  <span class="language-name">' + esc(lang.name) + '</span>' +
            '  <span class="language-level">' + esc(lang.proficiency) + '</span>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  function updateNavCounts() {
    var projectsCount = doc.getElementById('nav-count-projects');
    if (projectsCount) projectsCount.textContent = String(PROFILE.projects.length);
    var allFilterPill = doc.querySelector('.filter-pill[data-filter="all"]');
    if (allFilterPill) allFilterPill.textContent = 'All (' + PROFILE.projects.length + ')';
  }

  function activateTab(tabId, updateHash) {
    var resolved = VALID_TABS[tabId] || 'overview';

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

    doc.addEventListener('click', function (ev) {
      var linkEl = ev.target.closest('[data-tab-link]');
      if (!linkEl) return;
      ev.preventDefault();
      activateTab(linkEl.getAttribute('data-tab-link'), true);
    });

    function applyHash() {
      var raw = (global.location.hash || '').replace(/^#/, '').toLowerCase();
      activateTab(VALID_TABS[raw] || 'overview', false);
    }

    global.addEventListener('hashchange', applyHash);
    applyHash();
  }

  function initProjectFilters() {
    var filterBar = doc.getElementById('projects-filter-bar');
    if (!filterBar) return;

    filterBar.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.filter-pill');
      if (!btn) return;
      var nextFilter = btn.getAttribute('data-filter') || 'all';
      currentProjectFilter = nextFilter;

      var pills = filterBar.querySelectorAll('.filter-pill');
      for (var i = 0; i < pills.length; i++) {
        pills[i].classList.toggle('is-active', pills[i] === btn);
      }

      renderUnifiedProjects(currentProjectFilter);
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
    if (global.SuiteKit && global.SUITE_GLOSSARY_TERMS && !global.SuiteKit.getAllTerms().length) {
      global.SuiteKit.compileGlossary(global.SUITE_GLOSSARY_TERMS);
    }
    initAvatars();
    updateNavCounts();
    renderCareerStrip();
    renderOverviewSuite();
    initExplorePrimer();
    initTopicFinder();
    renderJourneys();
    renderUnifiedProjects(currentProjectFilter);
    renderProfileSection();
    initHeroSchematic();
    initProjectFilters();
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
