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
    labs: 'projects',
    profile: 'profile',
    career: 'profile',
    about: 'profile',
    background: 'profile',
    resume: 'profile'
  };

  var currentProjectFilter = 'all';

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
        '<svg viewBox="0 0 240 112" width="100%" height="' + heightAttr + '" role="img" aria-label="SpecLab three-track industry specification explorer for NVMe Rev 2.4, OCP HBF v0.7.0, and OCP DSSD v2.7">' +
        '  <rect x="8" y="8" width="224" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '  <!-- Track 1: NVMe 2.4 (Crimson) -->' +
        '  <rect x="16" y="16" width="64" height="58" rx="4" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.1"/>' +
        '  <text x="48" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="700" fill="#DC2626">NVMe 2.4</text>' +
        '  <polygon points="48,33 65,40 48,47 31,40" fill="#DC2626" opacity="0.9"/>' +
        '  <polygon points="31,40 48,47 48,54 31,47" fill="#B91C1C"/>' +
        '  <polygon points="65,40 48,47 48,54 65,47" fill="#991B1B"/>' +
        '  <text x="48" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.6" fill="#334155">SQ/CQ · FDP</text>' +
        '  <!-- Track 2: OCP HBF v0.7.0 (Amber) -->' +
        '  <rect x="88" y="16" width="64" height="58" rx="4" fill="#FFFBEB" stroke="#D97706" stroke-width="1.1"/>' +
        '  <text x="120" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="700" fill="#D97706">HBF 0.7.0</text>' +
        '  <polygon points="120,33 137,40 120,47 103,40" fill="#D97706" opacity="0.9"/>' +
        '  <polygon points="103,40 120,47 120,54 103,47" fill="#B45309"/>' +
        '  <polygon points="137,40 120,47 120,54 137,47" fill="#92400E"/>' +
        '  <text x="120" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.6" fill="#334155">16-HI · UCIe</text>' +
        '  <!-- Track 3: OCP DSSD v2.7 (Emerald) -->' +
        '  <rect x="160" y="16" width="64" height="58" rx="4" fill="#ECFDF5" stroke="#059669" stroke-width="1.1"/>' +
        '  <text x="192" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="700" fill="#059669">OCP v2.7</text>' +
        '  <polygon points="192,33 209,40 192,47 175,40" fill="#059669" opacity="0.9"/>' +
        '  <polygon points="175,40 192,47 192,54 175,47" fill="#047857"/>' +
        '  <polygon points="209,40 192,47 192,54 209,47" fill="#065F46"/>' +
        '  <text x="192" y="67" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="5.6" fill="#334155">C0h · SPDM</text>' +
        '  <rect x="16" y="80" width="208" height="16" rx="3" fill="#0F172A"/>' +
        '  <text x="120" y="90.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" font-weight="600" fill="#A7F3D0">25 3D CUTAWAY MODELS · 3 SPEC TRACKS</text>' +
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
   * TAB 1: Balanced 2x2 4-Module Engineering Suite Grid
   */
  function renderOverviewSuite() {
    var container = doc.getElementById('overview-suite-grid');
    if (!container) return;

    var items = PROFILE.projects
      .filter(function (p) { return p.featured; })
      .sort(function (a, b) { return (a.featuredRank || 99) - (b.featuredRank || 99); });

    container.innerHTML = items
      .map(function (proj) {
        var chipsHtml = (proj.tags || [])
          .slice(0, 3)
          .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; })
          .join('');

        return (
          '<article class="suite-card' + toneCardClass(proj.badgeTone) + (proj.wide ? ' is-wide' : '') + '">' +
          '  <div class="suite-preview">' +
          '    <span class="preview-stat-tag">' + esc(proj.statTag) + '</span>' +
               buildPreviewSvg(proj.previewType, true) +
          '  </div>' +
          '  <div class="suite-body">' +
          '    <div>' +
          '      <div class="feature-meta-row">' +
          '        <span class="badge badge-' + esc(proj.badgeTone) + '">' +
          '          <span class="live-dot" aria-hidden="true"></span>' + esc(proj.badge) +
          '        </span>' +
          '      </div>' +
          '      <h3 class="suite-title">' + esc(proj.title) + '</h3>' +
          '      <p class="suite-desc">' + esc(proj.overviewSummary) + '</p>' +
          '    </div>' +
          '    <div class="suite-footer">' +
          '      <div class="chip-row">' + chipsHtml + '</div>' +
          '      <div class="feature-actions">' +
                   renderPrimaryActionButtons(proj.primaryLinks, true) +
          (proj.repoUrl
            ? '<a href="' + esc(proj.repoUrl) + '" class="btn btn-secondary btn-sm btn-repo-compact" target="_blank" rel="noopener noreferrer">' +
              githubIconSvg() + '<span>Repo</span></a>'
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
   * TAB 2: Unified Projects & Labs Showcase (Zero Duplication)
   */
  function renderUnifiedProjects(filter) {
    var container = doc.getElementById('unified-projects-grid');
    if (!container) return;

    var items = PROFILE.projects.filter(function (proj) {
      if (filter === 'all') return true;
      return proj.categories && proj.categories.indexOf(filter) !== -1;
    }).sort(function (a, b) { return (a.featuredRank || 99) - (b.featuredRank || 99); });

    container.innerHTML = items
      .map(function (proj) {
        var highlightsHtml = (proj.highlights || [])
          .map(function (h) { return '<li>' + esc(h) + '</li>'; })
          .join('');
        var tagsHtml = (proj.tags || [])
          .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; })
          .join('');

        return (
          '<article class="project-card' + toneCardClass(proj.badgeTone) + (proj.wide ? ' is-wide' : '') + '">' +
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
          '      <p class="project-desc">' + esc(proj.description) + '</p>' +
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
    initAvatars();
    updateNavCounts();
    renderCareerStrip();
    renderOverviewSuite();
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
