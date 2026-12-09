/**
 * Guy Medalsi (@guymdls) — Personal Engineering Platform Data Registry
 * ============================================================================
 * Classic browser script (attaches to window.GUY_PROFILE) — works identically
 * over file:// and GitHub Pages HTTPS with zero build step.
 *
 * HOW TO EXTEND THIS PLATFORM:
 * 1. Add a new interactive lab / web app:
 *    - Drop your static app into ./<lab-slug>/index.html (or link an external URL)
 *    - Append one object to `features` below — it automatically renders in
 *      Interactive Labs (and in Overview if `featured: true`).
 * 2. Add a LinkedIn role, date range, or accomplishment:
 *    - Append or update an entry in `experience` below.
 * 3. Add a public GitHub repository:
 *    - Append one object to `repositories` below.
 */
(function (global) {
  'use strict';

  global.GUY_PROFILE = {
    meta: {
      name: 'Guy Medalsi',
      monogram: 'GM',
      avatarUrl: './assets/profile.jpg',
      handle: '@guymdls',
      location: 'Israel',
      domain: 'guymdls.github.io',
      platformStatus: 'Platform Active · Israel',
      headline: 'Enterprise Storage, NVMe eSSD & Systems Engineering',
      tagline:
        'Designing analytical performance models, hardware validation methodologies, and interactive silicon-to-AI architecture visualizers.',
      intro:
        'I work at the intersection of enterprise NVMe storage hardware, high-speed PCIe/CXL interconnects, and host-to-media systems software. This platform brings together my live interactive architecture visualizers, industry specification explorers, and 3D hardware labs in one modular workspace.',
      philosophy: [
        'Complex storage and compute systems are easiest to validate and optimize when every layer — from Linux io_uring, SPDK, and Windows KMDF drivers across PCIe/CXL framing down to NVMe controllers, DRAM caches, and 3D NAND channels — can be modeled analytically and inspected visually.',
        'Every tool hosted here starts from real protocol and silicon mechanics: specification-accurate NVMe and OCP HBF architectures, wire-level packet framing, power-loss protection flushes, and modern AI data-path tiering across GPUDirect Storage, KV-cache, and Vector DB workloads.'
      ],
      links: {
        linkedin: 'https://www.linkedin.com/in/guy-medalsi-a78334125/',
        github: 'https://github.com/guymdls',
        site: 'https://guymdls.github.io/'
      }
    },

    /**
     * Hero Interactive Data-Path Schematic Nodes
     * Clicking or hovering any stage updates the telemetry spec bar in the hero.
     */
    schematicStages: [
      {
        id: 'host',
        code: 'STG-01',
        label: 'Host I/O & OS',
        short: 'io_uring · SPDK · KMDF',
        accent: 'cobalt',
        spec: 'Linux io_uring, SPDK poll-mode user-space drivers, Windows KMDF RawNVMe, per-core submission/completion queue scaling.'
      },
      {
        id: 'bus',
        code: 'STG-02',
        label: 'Interconnects',
        short: 'PCIe 3–7 · CXL 3.1 · GDS',
        accent: 'cobalt',
        spec: 'PCIe Gen 3–7 wire framing (128b/130b & 256B FLIT), CXL 3.1 memory pooling, DDR5/HBM hierarchies, GPUDirect Storage.'
      },
      {
        id: 'ctrl',
        code: 'STG-03',
        label: 'NVMe eSSD Ctrl',
        short: 'SR-IOV · ZNS/FDP · PLP',
        accent: 'crimson',
        spec: 'Enterprise NVMe controller pipelines, Dual-Port HA, SR-IOV, ZNS/FDP placement, DRAM FTL caching, and Power-Loss Protection.'
      },
      {
        id: 'media',
        code: 'STG-04',
        label: 'Flash & AI Media',
        short: '3D NAND · ONFI 6 · HBF',
        accent: 'crimson',
        spec: '3D NAND arrays, ONFI 5.x/6.0 channels, High Bandwidth Flash (HBF), KV-Cache & MoE tiering, Vector DB / DiskANN IOPS.'
      }
    ],

    /**
     * 4 Engineering Domain Telemetry Cards (Overview Strip)
     */
    domains: [
      {
        index: '01',
        label: 'Enterprise NVMe',
        title: 'eSSD Validation & Perf',
        accent: 'crimson',
        summary:
          'Enterprise storage systems, NVMe eSSD validation tools & performance optimization (SanDisk validation & performance optimization track).'
      },
      {
        index: '02',
        label: 'Interconnects',
        title: 'PCIe · CXL · Memory',
        accent: 'cobalt',
        summary:
          'PCIe Gen 3–7, CXL 3.1, DDR5, HBM, 3D NAND, ONFI 5.x/6.0 channels, and High Bandwidth Flash (HBF) hierarchies.'
      },
      {
        index: '03',
        label: 'Host Systems',
        title: 'I/O Drivers & Roofline',
        accent: 'cobalt',
        summary:
          'Linux io_uring, SPDK poll-mode drivers, Windows KMDF RawNVMe, analytical roofline modeling in Rust, TypeScript, Python & C/C++.'
      },
      {
        index: '04',
        label: 'AI Data Paths',
        title: 'GDS · KV-Cache · RAG',
        accent: 'crimson',
        summary:
          'GPUDirect Storage (GDS), KV-Cache & MoE tiering, and Vector DB / DiskANN IOPS modeling for modern AI pipelines.'
      }
    ],

    /**
     * Modular Interactive Labs & Features Registry
     * ------------------------------------------------------------------------
     * To plug a new app into the site, add a single object to this array.
     * Categories supported by filter pills: 'architecture' | 'specs' | '3d'
     */
    features: [
      {
        id: 'siliconstack',
        title: 'SiliconStack',
        subtitle: '29-Plate Computer Architecture & Data-Center Systems Explorer',
        href: './siliconstack/index.html',
        external: false,
        repoUrl: 'https://github.com/guymdls/computing-architecture-atlas',
        featured: true,
        featuredRank: 1,
        badge: 'Live App · Built-In Feature',
        badgeTone: 'cobalt',
        statTag: '29 Interactive Plates',
        categories: ['architecture'],
        previewType: 'siliconstack',
        ctaLabel: 'Launch SiliconStack',
        description:
          'Interactive 29-plate computer architecture and data-center systems explorer with labeled hardware cutaways and animated block diagrams spanning Silicon, Interconnects, OS Kernel, NVMe Topologies, and AI Workloads.',
        highlights: [
          'Silicon, Interconnects & OS Kernel architecture cutaways',
          'Full NVMe topologies: SR-IOV, Dual-Port HA, NVMe-oF, GDS, ZNS & FDP',
          'AI pipelines: Training, Prefill/Decode, RAG, Vector DB & RLHF'
        ],
        tags: ['29 Plates', 'NVMe Topologies', 'AI Workloads', 'Animated Diagrams']
      },
      {
        id: 'siliconspec',
        title: 'SiliconSpec',
        subtitle: 'NVMe Base Rev. 2.4 & OCP HBF v0.7.0 Industry Specification 3D Explorer',
        href: 'https://guymdls.github.io/siliconspec/',
        external: true,
        repoUrl: 'https://github.com/guymdls/siliconspec',
        featured: true,
        featuredRank: 2,
        badge: 'Live App · Industry Specs',
        badgeTone: 'emerald',
        statTag: '16 3D Spec Models',
        categories: ['specs', '3d'],
        previewType: 'siliconspec',
        ctaLabel: 'Launch SiliconSpec',
        description:
          'Separate industry specification 3D explorer strictly organized into NVM Express Base Specification Rev. 2.4 (Ratified July 2026) and OCP HBF Architecture Specification v0.7.0 with 16 labeled 3D isometric cutaway models.',
        highlights: [
          'Strictly separated NVM Express Base Spec Rev. 2.4 (July 2026) & OCP HBF v0.7.0 tracks',
          '16 labeled 3D isometric cutaway models covering principles, topologies & queues',
          'Detailed command formats, submission/completion rings & binary/MMIO layouts'
        ],
        tags: ['NVMe Rev. 2.4', 'OCP HBF v0.7.0', '16 3D Models', 'Binary / MMIO']
      },
      {
        id: 'ssd-3d-lab',
        title: 'NVMe eSSD 3D Hardware Lab',
        subtitle: 'Interactive 3D WebGL Enterprise SSD Explorer & Flow Simulator',
        href: './ssd-3d/index.html',
        external: false,
        repoUrl: null,
        featured: true,
        featuredRank: 3,
        badge: 'Live 3D WebGL · Built-In',
        badgeTone: 'crimson',
        statTag: '360° Exploded 3D',
        categories: ['architecture', '3d'],
        previewType: 'ssd3d',
        ctaLabel: 'Launch 3D SSD Lab',
        description:
          'Full interactive 3D WebGL model of an Enterprise NVMe SSD with 360° orbit controls, exploded chassis/PCB/die assembly, raycast component inspection, live 4KB Read / ONFI / PLP power-fail flush animations, and thermal heatmap.',
        highlights: [
          '360° orbit & exploded chassis, PCB, controller, DRAM & NAND dies',
          'Raycast component inspector across internal hardware blocks',
          'Animated 4KB Read, ONFI channel traffic, PLP flush & thermal heatmap'
        ],
        tags: ['3D WebGL', 'Exploded Assembly', 'PLP Flush Sim', 'Thermal Map']
      }
    ],

    /**
     * Curated Public GitHub Repositories
     */
    repositories: [
      {
        id: 'repo-siliconstack',
        name: 'computing-architecture-atlas',
        displayTitle: 'computing-architecture-atlas / SiliconStack',
        repoUrl: 'https://github.com/guymdls/computing-architecture-atlas',
        liveUrl: './siliconstack/index.html',
        liveExternal: false,
        liveLabel: 'Launch SiliconStack',
        language: 'HTML · SVG · JavaScript',
        langColor: '#2563EB',
        category: 'architecture',
        status: 'Featured · Built-In',
        description:
          'Interactive 29-plate computer architecture and data-center systems explorer combining labeled hardware cutaways with animated step-by-step data-flow block diagrams.',
        highlights: [
          'Spans Silicon, Interconnects, OS Kernel, NVMe Topologies & AI Workloads',
          'Covers SR-IOV, Dual-Port HA, NVMe-oF, GDS, ZNS/FDP & Prefill/Decode pipelines',
          'Zero-build static architecture integrated directly into this platform'
        ],
        stack: ['HTML5', 'SVG Schematics', 'Vanilla JS', '29 Plates']
      },
      {
        id: 'repo-siliconspec',
        name: 'siliconspec',
        displayTitle: 'siliconspec / SiliconSpec',
        repoUrl: 'https://github.com/guymdls/siliconspec',
        liveUrl: 'https://guymdls.github.io/siliconspec/',
        liveExternal: true,
        liveLabel: 'Launch SiliconSpec',
        language: 'HTML · 3D Isometric · Specs',
        langColor: '#059669',
        category: 'specs',
        status: 'Featured · Industry Specs',
        description:
          'Separate industry specification 3D explorer strictly separated into NVM Express Base Specification Rev. 2.4 (Ratified July 2026) and OCP HBF Architecture Specification v0.7.0 — 16 labeled 3D isometric cutaway models covering principles, topologies, commands, queues, and binary/MMIO layouts.',
        highlights: [
          'Dedicated separate spec explorer built cleanly alongside SiliconStack',
          'NVM Express Base Specification Rev. 2.4 (Ratified July 2026) & OCP HBF v0.7.0',
          '16 labeled 3D isometric cutaway models for principles, topologies, commands, queues & binary/MMIO layouts'
        ],
        stack: ['NVMe Rev. 2.4', 'OCP HBF v0.7.0', '16 3D Isometric Models', 'Binary / MMIO']
      }
    ],

    /**
     * Structured Technical Stack Matrix (About & Background Tab)
     */
    stackMatrix: [
      {
        code: 'STACK-01',
        title: 'Enterprise Storage & NVMe',
        accent: 'crimson',
        items: [
          'NVMe eSSD Validation',
          'Performance Optimization',
          'SR-IOV & Dual-Port HA',
          'NVMe-oF',
          'ZNS & FDP Placement',
          '3D NAND & ONFI 5.x / 6.0',
          'High Bandwidth Flash (HBF)',
          'PLP & Fault Injection'
        ]
      },
      {
        code: 'STACK-02',
        title: 'Interconnects & Memory',
        accent: 'cobalt',
        items: [
          'PCIe Gen 3–7',
          '128b/130b & 256B FLIT',
          'PCIe 6.0 Signal Integrity',
          'CXL 3.1',
          'DDR5 Memory Ceilings',
          'HBM Hierarchies',
          'Thermal & Liquid Cooling'
        ]
      },
      {
        code: 'STACK-03',
        title: 'Host I/O & Systems Software',
        accent: 'cobalt',
        items: [
          'Linux io_uring',
          'SPDK Poll-Mode Drivers',
          'Windows KMDF RawNVMe',
          'Rust',
          'TypeScript',
          'Python',
          'C / C++'
        ]
      },
      {
        code: 'STACK-04',
        title: 'Modeling, Validation & AI Paths',
        accent: 'crimson',
        items: [
          '4-Ceiling Analytical Roofline',
          'Little\'s Law Tail Latency',
          'TLA+ & Validation Methods',
          'GPUDirect Storage (GDS)',
          'KV-Cache & MoE Tiering',
          'Vector DB / DiskANN IOPS'
        ]
      }
    ],

    /**
     * Verified Background & Education Timeline
     * ------------------------------------------------------------------------
     * NOTE FOR GUY: Add any additional LinkedIn role titles, dates, or bullet
     * accomplishments directly to this array — each entry renders automatically.
     *
     * Entry shape:
     * {
     *   id: 'unique-id',
     *   type: 'Engineering Track' | 'Industry Experience' | 'Education',
     *   period: '2026',
     *   role: 'Role or Track Title',
     *   organization: 'Organization Name',
     *   location: 'Location',
     *   sourceTag: 'Active Track' | 'Public LinkedIn Record',
     *   summary: 'Concise factual summary.',
     *   highlights: ['Optional bullet 1', 'Optional bullet 2']
     * }
     */
    experience: [
      {
        id: 'exp-storage-validation-2026',
        type: 'Engineering Track',
        period: '2026',
        role: 'Storage Validation & Performance Engineering',
        organization: 'Enterprise NVMe eSSD · SanDisk Validation & Perf Track',
        location: 'Israel',
        sourceTag: 'Active Focus',
        summary:
          'Building analytical NVMe/PCIe performance simulators, interactive hardware architecture & industry specification visualizers, validation methodologies, and host-to-media observability tools.',
        highlights: [
          'SiliconStack 29-plate architecture explorer & NVMe eSSD 3D WebGL hardware lab',
          'SiliconSpec 3D specification explorer for NVMe Base Rev. 2.4 & OCP HBF v0.7.0',
          'Host-to-media validation methodologies across PCIe, CXL, 3D NAND, PLP & AI tiering'
        ]
      },
      {
        id: 'exp-odem',
        type: 'Industry Experience',
        period: 'LinkedIn Record',
        role: 'Odem Scientific Applications Ltd.',
        organization: 'Odem Scientific Applications Ltd.',
        location: 'Israel',
        sourceTag: 'Public LinkedIn Record',
        summary:
          'Verified industry affiliation on public LinkedIn profile. Full role history and details are linked directly via LinkedIn.',
        highlights: []
      },
      {
        id: 'edu-afeka',
        type: 'Education',
        period: 'Engineering Education',
        role: 'Afeka Tel Aviv Academic College of Engineering',
        organization: 'Afeka Tel Aviv Academic College of Engineering',
        location: 'Tel Aviv, Israel',
        sourceTag: 'Public LinkedIn Record',
        summary:
          'Engineering academic background in Tel Aviv, Israel (public LinkedIn record).',
        highlights: []
      }
    ],

    /**
     * Plugin Schema Example shown in the "More Labs Coming" modular slot
     */
    pluginSchemaExample: `{
  id: "pcie-flit-analyzer",
  title: "PCIe 6.0 FLIT Packet Analyzer",
  href: "./pcie-flit/index.html",
  featured: true,
  badge: "Live App · Built-In Feature",
  categories: ["specs", "3d"],
  tags: ["PCIe 6.0", "256B FLIT", "FEC"]
}`
  };
})(window);
