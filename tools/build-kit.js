#!/usr/bin/env node
/**
 * SuiteKit Compiler & Validator (run locally; deployed site stays 100% static zero-build)
 * Usage:
 *   node tools/build-kit.js            # builds kit/glossary-data.js + kit/suite-index.js
 *   node tools/build-kit.js --check    # builds + runs full validation + linkify unit tests
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SCRATCH = '/Users/guymedalsi/.gemini/antigravity/scratch';
const HUB_DIR = path.join(SCRATCH, 'guymdls-site');
const KIT_DIR = path.join(HUB_DIR, 'kit');

const CHECK_MODE = process.argv.includes('--check');

function runScript(filePath, ctx) {
  const code = fs.readFileSync(filePath, 'utf8');
  vm.runInContext(code, ctx, { filename: filePath });
}

function loadGlossaryDomains() {
  const domains = ['flash', 'nvme', 'system', 'ai', 'ocp'];
  const ctx = { window: {}, globalThis: {} };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);

  for (const d of domains) {
    const fp = path.join(KIT_DIR, 'glossary', d + '.js');
    if (!fs.existsSync(fp)) {
      throw new Error('Missing glossary domain file: ' + fp);
    }
    runScript(fp, ctx);
  }
  return ctx.SUITE_GLOSSARY_REG || [];
}

function loadMeta() {
  const ctx = { window: {}, globalThis: {} };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  runScript(path.join(KIT_DIR, 'suite-meta.js'), ctx);
  return ctx.SUITE_META;
}

function loadDiagrams() {
  const ctx = { window: {}, globalThis: {} };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  runScript(path.join(KIT_DIR, 'diagrams.js'), ctx);
  return ctx.SUITE_DIAGRAMS;
}

function flattenStrings(obj, depth) {
  if (depth > 8 || obj == null) return '';
  if (typeof obj === 'string') return obj + ' ';
  if (Array.isArray(obj)) return obj.map(v => flattenStrings(v, depth + 1)).join(' ');
  if (typeof obj === 'object') {
    return Object.entries(obj)
      .filter(([k]) => !/^(image|src|href|url|color|coords|x|y|w|h|ops|steps3d|camera)$/i.test(k))
      .map(([, v]) => flattenStrings(v, depth + 1))
      .join(' ');
  }
  return '';
}

const ARCH_TRACK_MAP = {
  'server-motherboard': 'classic',
  'fullstack-os-hw': 'classic',
  'pcie-fabric': 'classic',
  'cpu-internals': 'classic',
  'mmu-tlb': 'classic',
  'dram-dimm': 'classic',
  'os-kernel': 'classic',
  'ocp-rack': 'ai-hw',
  'cxl-pooling': 'ai-hw',
  'memory-hierarchy': 'ai-hw',
  'bmc-ocp-dcscm': 'ai-hw',
  'tcg-security': 'ai-hw',
  'nic-dpu-fabric': 'ai-hw',
  'gpu-internals': 'ai-hw',
  'hbm-stack': 'ai-hw',
  'hbf-stack': 'ai-hw',
  'nvme-essd-onfi': 'nvme-storage',
  'nvme-direct-switch': 'nvme-storage',
  'nvme-sriov-vfio': 'nvme-storage',
  'nvme-dualport-ha': 'nvme-storage',
  'nvme-of-rdma-tcp': 'nvme-storage',
  'nvme-gpudirect-p2p': 'nvme-storage',
  'nvme-zns-fdp-cs': 'nvme-storage'
};

function scanAllSuiteItems(baseUrls) {
  const items = [];

  // 1. ArchStack (23 plates)
  {
    const ctx = { window: {} };
    vm.createContext(ctx);
    runScript(path.join(HUB_DIR, 'archstack/js/data.js'), ctx);
    runScript(path.join(HUB_DIR, 'archstack/js/data-extensions.js'), ctx);
    const entities = (ctx.window.ATLAS_DATA && ctx.window.ATLAS_DATA.entities) || [];
    for (const e of entities) {
      const track = e.track || ARCH_TRACK_MAP[e.id] || 'ai-hw';
      const pillar = track === 'classic' ? 'classic' : track === 'nvme-storage' ? 'io-path' : 'ai-hw';
      items.push({
        key: 'archstack:' + e.id,
        app: 'archstack',
        id: e.id,
        code: String(e.number || '').padStart(2, '0'),
        title: e.title,
        pillar,
        track,
        url: baseUrls.archstack + '?plate=' + encodeURIComponent(e.id),
        _text: flattenStrings(e, 0)
      });
    }
  }

  // 2. SpecLab (25 plates)
  {
    const ctx = { window: {} };
    vm.createContext(ctx);
    runScript(path.join(SCRATCH, 'speclab/js/spec-data.js'), ctx);
    const plates = (ctx.window.SPEC_DATA && ctx.window.SPEC_DATA.plates) || [];
    for (const p of plates) {
      items.push({
        key: 'speclab:' + p.id,
        app: 'speclab',
        id: p.id,
        code: p.number || '',
        title: p.title,
        pillar: 'specs',
        track: p.spec || p.track || 'nvme',
        url: baseUrls.speclab + '?plate=' + encodeURIComponent(p.id),
        _text: flattenStrings(p, 0)
      });
    }
  }

  // 3. AIStack (12 plates)
  {
    const ctx = { window: {} };
    vm.createContext(ctx);
    runScript(path.join(SCRATCH, 'aistack/js/ai-data.js'), ctx);
    const plates = (ctx.window.AISTACK_DATA && ctx.window.AISTACK_DATA.plates) || [];
    for (const p of plates) {
      items.push({
        key: 'aistack:' + p.id,
        app: 'aistack',
        id: p.id,
        code: p.number || '',
        title: p.title,
        pillar: 'ai-stack',
        track: p.visualType === '3d' ? 'ai-ecosystem' : 'ai-workloads',
        url: baseUrls.aistack + '?plate=' + encodeURIComponent(p.id),
        _text: flattenStrings(p, 0)
      });
    }
  }

  // 4. IOPath (10 scenarios)
  {
    const ctx = { window: {} };
    vm.createContext(ctx);
    runScript(path.join(SCRATCH, 'iopath/js/scenarios.js'), ctx);
    const scns = ctx.window.IOPATH_SCENARIOS || [];
    for (let i = 0; i < scns.length; i++) {
      const s = scns[i];
      items.push({
        key: 'iopath:' + s.id,
        app: 'iopath',
        id: s.id,
        code: 'S' + String(i + 1).padStart(2, '0'),
        title: s.title || s.name,
        pillar: 'io-path',
        track: s.group || 'iopath',
        url: baseUrls.iopath + '?scenario=' + encodeURIComponent(s.id),
        _text: flattenStrings(s, 0)
      });
    }
  }

  // 5. NVMe 3D Hardware Lab (2 interactive WebGL views)
  {
    const ctxDev = { window: {} };
    vm.createContext(ctxDev);
    runScript(path.join(HUB_DIR, 'ssd-3d/js/ssd-components-data.js'), ctxDev);
    items.push({
      key: 'ssd3d:device',
      app: 'ssd3d',
      id: 'device',
      code: '3D-1',
      title: 'NVMe Enterprise SSD — Interactive 3D Hardware Cutaway',
      pillar: 'io-path',
      track: 'device',
      url: baseUrls.ssd3d,
      _text: flattenStrings(ctxDev.window, 0)
    });

    const ctxSys = { window: {} };
    vm.createContext(ctxSys);
    runScript(path.join(HUB_DIR, 'ssd-3d/js/system-components-data.js'), ctxSys);
    items.push({
      key: 'ssd3d:system',
      app: 'ssd3d',
      id: 'system',
      code: '3D-2',
      title: 'Enterprise Server Platform — Host ↔ NVMe eSSD & NVMe-MI OOB',
      pillar: 'io-path',
      track: 'system',
      url: baseUrls.ssd3d + 'system.html',
      _text: flattenStrings(ctxSys.window, 0)
    });
  }

  return items;
}

function loadSuiteKitRuntime(terms) {
  const ctx = { window: {}, globalThis: {}, console };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.SUITE_GLOSSARY_TERMS = terms;
  vm.createContext(ctx);
  runScript(path.join(KIT_DIR, 'suite-kit.js'), ctx);
  ctx.SuiteKit.compileGlossary(terms);
  return ctx.SuiteKit;
}

function buildTermAppearances(items, suiteKit) {
  const termAppearances = {};
  const itemTerms = {};
  const counts = {};

  for (const item of items) {
    const linked = suiteKit.linkify(item._text, { firstOnly: false });
    const re = /data-sk-term="([^"]+)"/g;
    const perItemCount = {};
    let m;
    while ((m = re.exec(linked)) !== null) {
      const tid = m[1];
      perItemCount[tid] = (perItemCount[tid] || 0) + 1;
    }
    const tids = Object.keys(perItemCount).sort((a, b) => perItemCount[b] - perItemCount[a]);
    itemTerms[item.key] = tids;
    for (const tid of tids) {
      if (!counts[tid]) counts[tid] = [];
      counts[tid].push({ key: item.key, n: perItemCount[tid] });
    }
  }

  for (const [tid, arr] of Object.entries(counts)) {
    arr.sort((a, b) => b.n - a.n);
    termAppearances[tid] = arr.map(x => x.key);
  }

  return { termAppearances, itemTerms };
}

function validateAll(terms, meta, diagrams, items, suiteKit, termAppearances) {
  const errors = [];
  const warnings = [];
  const termMap = new Map();
  const itemMap = new Map(items.map(i => [i.key, i]));

  // 1. Validate glossary entries
  for (const t of terms) {
    if (!t.id || !t.term) {
      errors.push('Glossary entry missing id/term: ' + JSON.stringify(t).slice(0, 80));
      continue;
    }
    if (termMap.has(t.id)) errors.push('Duplicate glossary term id: ' + t.id);
    termMap.set(t.id, t);

    if (!['flash', 'nvme', 'system', 'ai', 'ocp'].includes(t.domain)) {
      errors.push(`Term "${t.id}" invalid domain "${t.domain}"`);
    }
    if (!['classic', 'ai-hw', 'io-path', 'specs', 'ai-stack'].includes(t.pillar)) {
      errors.push(`Term "${t.id}" invalid pillar "${t.pillar}"`);
    }
    for (const req of ['oneLine', 'bigPicture', 'example', 'whyItMatters']) {
      if (!t[req] || typeof t[req] !== 'string' || t[req].trim().length < 10) {
        errors.push(`Term "${t.id}" missing or too-short required field "${req}"`);
      }
    }
    if (!Array.isArray(t.howItWorks) || t.howItWorks.length < 3) {
      errors.push(`Term "${t.id}" needs >= 3 howItWorks steps`);
    }
    if (!Array.isArray(t.levers) || t.levers.length < 2) {
      errors.push(`Term "${t.id}" needs >= 2 levers`);
    }
    if (!Array.isArray(t.related) || t.related.length < 2) {
      errors.push(`Term "${t.id}" needs >= 2 related IDs`);
    }
    if (t.diagram && !diagrams.get(t.diagram)) {
      errors.push(`Term "${t.id}" references unknown diagram "${t.diagram}"`);
    }
    // Disambiguation guard: bare "KV" must NEVER be an alias
    const allP = [t.exactOnly ? null : t.term, ...(t.aliases || [])].filter(Boolean);
    for (const p of allP) {
      if (p.trim().toUpperCase() === 'KV') {
        errors.push(`Term "${t.id}" must NEVER match bare "KV" (disambiguate NVMe KV vs KV-Cache)`);
      }
    }

    const blob = JSON.stringify(t);
    if (/\*\*/.test(blob)) errors.push(`Term "${t.id}" contains raw ** markdown`);
    if (/\b(SiliconStack|SiliconSpec|Isometric|Atlas)\b/i.test(blob)) {
      errors.push(`Term "${t.id}" contains forbidden branding word`);
    }
  }

  // 2. Check related IDs
  for (const t of terms) {
    for (const rid of (t.related || [])) {
      if (!termMap.has(rid)) errors.push(`Term "${t.id}" references unknown related id "${rid}"`);
      if (rid === t.id) errors.push(`Term "${t.id}" self-references in related`);
    }
  }

  // 3. Check primers
  for (const [pid, pr] of Object.entries(meta.primers || {})) {
    for (const kt of (pr.keyTerms || [])) {
      if (!termMap.has(kt)) errors.push(`Primer "${pid}" references unknown keyTerm "${kt}"`);
    }
    if (/\*\*/.test(JSON.stringify(pr))) errors.push(`Primer "${pid}" contains raw ** markdown`);
  }

  // 4. Check journeys
  for (const j of (meta.journeys || [])) {
    for (const st of (j.steps || [])) {
      const k = st.app + ':' + st.id;
      if (!itemMap.has(k)) errors.push(`Journey "${j.id}" references unknown item "${k}"`);
    }
  }

  // 5. Check continueLinks
  for (const [srcKey, targets] of Object.entries(meta.continueLinks || {})) {
    if (!itemMap.has(srcKey)) errors.push(`continueLinks unknown source "${srcKey}"`);
    for (const tgt of targets) {
      const tk = tgt.app + ':' + tgt.id;
      if (!itemMap.has(tk)) errors.push(`continueLinks "${srcKey}" -> unknown target "${tk}"`);
    }
  }

  // 6. Report orphan terms (0 appearances across apps — warning only for core concepts)
  let orphans = 0;
  for (const t of terms) {
    if (!termAppearances[t.id] || termAppearances[t.id].length === 0) {
      orphans++;
      warnings.push(`Term "${t.id}" has 0 auto-detected appearances across apps (available in Glossary & related links)`);
    }
  }

  // 7. Linkify unit tests
  function assert(cond, msg) {
    if (!cond) errors.push('Linkify test FAILED: ' + msg);
  }

  const t1 = suiteKit.linkify('<a href="https://example.com/waf">WAF link</a> and WAF in prose.');
  assert(!/<a[^>]*data-sk-term/.test(t1), 'Must not link inside <a> tag');
  assert(t1.indexOf('and <button type="button" class="sk-term" data-sk-term="waf"') !== -1, 'Should link WAF in prose');

  const t2 = suiteKit.linkify('Visit https://guymdls.github.io/waf/fdp for WAF info.');
  assert(t2.indexOf('https://guymdls.github.io/waf/fdp') !== -1, 'Must not corrupt URLs');

  const t3 = suiteKit.linkify('OOB uses NVMe-MI over MCTP, while AI uses KV-Cache and NVMe KV.');
  assert(t3.indexOf('data-sk-term="nvme-mi"') !== -1, 'Longest match: NVMe-MI');
  assert(t3.indexOf('data-sk-term="kv-cache"') !== -1, 'KV-Cache links to kv-cache');
  assert(t3.indexOf('data-sk-term="nvme-kv"') !== -1, 'NVMe KV links to nvme-kv');

  const t4 = suiteKit.linkify('Bare KV should not link, nor should die, page, block, or decode alone.');
  assert(t4.indexOf('data-sk-term=') === -1, 'Bare KV and ambiguous common words must NOT link (got: ' + t4 + ')');

  const t5 = suiteKit.linkify('Exact <code>WAF</code> links, while <code>CDW12.DTYPE = 02h</code> stays plain.');
  assert(t5.indexOf('sk-term-code" data-sk-term="waf"') !== -1, 'Exact <code>WAF</code> must link');
  assert(t5.indexOf('<code>CDW12.DTYPE = 02h</code>') !== -1, 'Compound <code> must stay untouched');

  const t6a = suiteKit.linkify('WAF rises under GC when WAF hits 2.50.');
  const t6b = suiteKit.linkify(t6a);
  assert(t6a === t6b, 'linkify must be idempotent');
  const wafHits = (t6a.match(/data-sk-term="waf"/g) || []).length;
  assert(wafHits === 1, 'First-occurrence-only should wrap WAF once per block (got ' + wafHits + ')');

  return { errors, warnings, orphans };
}

function main() {
  const terms = loadGlossaryDomains();
  const meta = loadMeta();
  const diagrams = loadDiagrams();
  const items = scanAllSuiteItems(meta.baseUrls);
  const suiteKit = loadSuiteKitRuntime(terms);
  const { termAppearances, itemTerms } = buildTermAppearances(items, suiteKit);

  const cleanItems = items.map(({ _text, ...rest }) => rest);
  const itemsByKey = {};
  for (const it of cleanItems) itemsByKey[it.key] = it;

  const glossaryOut =
    '/* Auto-generated by tools/build-kit.js from kit/glossary/*.js — do not hand-edit. */\n' +
    '(function (global) {\n  \'use strict\';\n  global.SUITE_GLOSSARY_TERMS = ' +
    JSON.stringify(terms, null, 2) +
    ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n';

  const indexPayload = {
    version: '1.0.0',
    pillars: meta.pillars,
    items: cleanItems,
    itemsByKey,
    termAppearances,
    itemTerms,
    primers: meta.primers,
    journeys: meta.journeys,
    continueLinks: meta.continueLinks
  };

  const indexOut =
    '/* Auto-generated by tools/build-kit.js from kit/suite-meta.js + all 5 apps — do not hand-edit. */\n' +
    '(function (global) {\n  \'use strict\';\n  global.SUITE_INDEX = ' +
    JSON.stringify(indexPayload, null, 2) +
    ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n';

  fs.writeFileSync(path.join(KIT_DIR, 'glossary-data.js'), glossaryOut, 'utf8');
  fs.writeFileSync(path.join(KIT_DIR, 'suite-index.js'), indexOut, 'utf8');

  console.log(`Built kit/glossary-data.js (${terms.length} full-depth terms, ${(glossaryOut.length / 1024).toFixed(1)} KB)`);
  console.log(`Built kit/suite-index.js (${cleanItems.length} suite items, ${Object.keys(meta.primers).length} primers, ${meta.journeys.length} journeys, ${(indexOut.length / 1024).toFixed(1)} KB)`);

  const { errors, warnings } = validateAll(terms, meta, diagrams, items, suiteKit, termAppearances);
  if (warnings.length) {
    console.log(`Warnings (${warnings.length}):`);
    warnings.slice(0, 12).forEach(w => console.log('  [WARN]', w));
  }
  if (errors.length) {
    console.error(`Validation FAILED (${errors.length} errors):`);
    errors.forEach(e => console.error('  [ERR]', e));
    process.exit(1);
  }
  console.log(CHECK_MODE ? 'ALL CHECKS + LINKIFY UNIT TESTS PASSED (0 errors)!' : 'Validation passed (0 errors).');
}

main();
