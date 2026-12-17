/**
 * Guy Medalsi (@guymdls) — Personal Engineering Platform Data Registry
 * ============================================================================
 * Classic browser script (attaches to window.GUY_PROFILE) — works identically
 * over file:// and GitHub Pages HTTPS with zero build step.
 *
 * HOW TO EXTEND THIS PLATFORM:
 * 1. Add a new project or interactive lab:
 *    - Drop your static app into ./<slug>/index.html (or link an external URL)
 *    - Append one object to `projects` below — it renders automatically in
 *      both Overview (when `featured: true`) and Projects & Labs.
 * 2. Update career history, education, skills, or certifications:
 *    - Edit `experience`, `education`, `skills`, `certifications`, or `languages`.
 */
(function (global) {
  'use strict';

  global.GUY_PROFILE = {
    meta: {
      name: 'Guy Medalsi',
      monogram: 'GM',
      avatarUrl: './assets/profile.jpg',
      handle: '@guymdls',
      headline: 'Staff SW Engineer, SSD Flash Product at SanDisk',
      location: 'Beer Yaakov, Israel',
      locationFull: 'Beer Yaakov, Center District, Israel',
      domain: 'guymdls.github.io',
      degreeShort: 'B.Sc. Electrical & Electronics Engineering',
      heroSummary:
        'Bachelor of Science (B.Sc.) in Electrical & Electronics Engineering with hands-on experience spanning enterprise NVMe/PCIe SSD firmware verification and reliability at SanDisk, Pre-Silicon 802.11 WLAN RTL verification and performance automation at Celeno (acquired by Renesas Electronics), and RF/GNSS validation and lab ramp-up at Intel.',
      aboutParagraphs: [
        'Bachelor of Science (B.Sc.) in Electrical & Electronics Engineering (Afeka Tel Aviv Academic College of Engineering), building software verification infrastructure, protocol-level test automation, and interactive engineering visualizers across storage, wireless, and RF hardware systems.',
        'At SanDisk, I work on SSD Flash Product software verification infrastructure over NVMe/PCIe host-controller transport layers, investigating firmware root causes and strengthening enterprise SSD reliability. Previously, I automated Pre-Silicon 802.11 WLAN RTL verification and Python/iPerf throughput evaluation at Celeno (acquired by Renesas Electronics), and led GPS/GNSS validation and the Santa Clara validation lab ramp-up at Intel Corporation.'
      ],
      links: {
        linkedin: 'https://www.linkedin.com/in/guy-medalsi-a78334125/',
        github: 'https://github.com/guymdls',
        site: 'https://guymdls.github.io/'
      }
    },

    /**
     * Hero Interactive Host-to-Flash Data-Path Schematic Nodes
     * Clicking or hovering any stage updates the readout bar in the hero.
     */
    schematicStages: [
      {
        id: 'host',
        code: 'STG-01',
        label: 'Host I/O & OS',
        short: 'io_uring · SPDK · Linux',
        accent: 'cobalt',
        spec: 'Linux host stacks, io_uring & SPDK poll-mode drivers, per-core SQ/CQ ring scaling, and host-controller verification harnesses.'
      },
      {
        id: 'bus',
        code: 'STG-02',
        label: 'Interconnects',
        short: 'PCIe 3–7 · CXL 3.1 · GDS',
        accent: 'cobalt',
        spec: 'PCIe Gen 3–7 transport framing (128b/130b & 256B FLIT), CXL 3.1 memory pooling, DDR5/HBM hierarchies, and GPUDirect Storage.'
      },
      {
        id: 'ctrl',
        code: 'STG-03',
        label: 'NVMe Ctrl',
        short: 'FTL · DRAM · NVMe-MI',
        accent: 'crimson',
        spec: 'Enterprise NVMe controller pipelines, Dual-Port HA, SR-IOV, ZNS/FDP placement, DRAM FTL caching, NVMe-MI OOB, and Power-Loss Protection.'
      },
      {
        id: 'media',
        code: 'STG-04',
        label: 'Flash / AI',
        short: '3D NAND · HBF · KV-Cache',
        accent: 'crimson',
        spec: '3D NAND channels, ONFI 5.x/6.0 buses, OCP High Bandwidth Flash (HBF), LLM KV-Cache tiering, RAG, and Vector DB / DiskANN data paths.'
      }
    ],

    /**
     * Unified 5-Module Engineering Suite (Single Source of Truth)
     * Renders in Explore (All 5 Modules Showcase, filterable by pillar)
     * Filter categories: 'classic-ai-hw' | 'io-path' | 'specs' | 'ai-stack'
     */
    projects: [
      {
        id: 'archstack',
        title: 'ArchStack',
        subtitle: 'Computer Architecture & NVMe Topologies · 23 Plates (L1–L4)',
        badge: 'Live App · Built-In',
        badgeTone: 'cobalt',
        statTag: '23 Plates · L1–L4',
        categories: ['classic-ai-hw', 'io-path'],
        categoryLabel: 'Classic & AI HW · NVMe',
        previewType: 'archstack',
        featured: true,
        featuredRank: 1,
        overviewSummary:
          'Interactive 23-plate explorer spanning L1–L4 hardware cutaways and animated data flows across compute, interconnects, OS I/O, and enterprise NVMe topologies.',
        description:
          'Interactive 23-plate computer architecture and storage topology explorer organized across layers L1–L4, combining labeled hardware cutaways with animated block diagrams for interconnects, host I/O stacks, and enterprise NVMe deployments.',
        highlights: [
          '23 interactive plates organized cleanly across L1–L4 architecture layers',
          'Covers CPU/memory hierarchies, PCIe Gen 3–7, CXL 3.1, and OS kernel I/O paths',
          'Enterprise NVMe topologies: SR-IOV, Dual-Port HA, NVMe-oF, GDS, ZNS & FDP'
        ],
        tags: ['23 Plates', 'L1–L4', 'NVMe Topologies', 'PCIe / CXL'],
        primaryLinks: [
          {
            label: 'Launch ArchStack',
            overviewLabel: 'Launch ArchStack',
            href: './archstack/index.html',
            external: false,
            style: 'btn-primary'
          }
        ],
        repoUrl: 'https://github.com/guymdls/computing-architecture-atlas'
      },
      {
        id: 'speclab',
        title: 'SpecLab',
        subtitle: 'Industry Specification 3D Explorer · NVMe 2.4, OCP HBF v0.7.0, OCP DSSD v2.7 & NVMe FDP Live GC Sim',
        badge: 'Live App · Industry Specs + FDP Sim',
        badgeTone: 'emerald',
        statTag: '30 Plates + Live FDP Sim',
        categories: ['specs'],
        categoryLabel: 'Industry Specs',
        previewType: 'speclab',
        featured: true,
        featuredRank: 2,
        overviewSummary:
          'Dedicated specification explorer covering NVM Express Base 2.4, OCP HBF v0.7.0, OCP DSSD v2.7, and a dedicated NVMe FDP section with an interactive Host-to-NAND & live GC WAF simulator.',
        description:
          'Specification-focused 3D explorer separated into NVM Express Base Rev. 2.4, OCP HBF v0.7.0, OCP Datacenter NVMe SSD v2.7, and NVMe Flexible Data Placement (FDP) — 30 labeled models plus a live Host-to-NAND & Garbage Collection simulator comparing FDP WAF (~1.00x) vs Conventional FTL (~3.2x).',
        highlights: [
          'Four specification tracks: NVMe Base 2.4, OCP HBF v0.7.0, OCP DSSD v2.7 & dedicated NVMe FDP',
          'Live NVMe FDP Host-to-NAND & GC Simulator breaking down RU, RUH, PH, PID, RUAMW, II vs PI & LID 22h/23h',
          '30 labeled plates spanning SQ/CQ rings, Latency Monitor, MMIO registers, NVMe-MI, SPDM/TCG & CacheLib/Linux FDP'
        ],
        tags: ['NVMe Rev. 2.4', 'OCP HBF v0.7.0', 'OCP DSSD v2.7', 'NVMe FDP + GC Sim'],
        primaryLinks: [
          {
            label: 'Launch SpecLab',
            overviewLabel: 'Launch SpecLab',
            href: 'https://guymdls.github.io/speclab/',
            external: true,
            style: 'btn-emerald'
          },
          {
            label: 'NVMe FDP + GC Sim',
            overviewLabel: 'FDP + GC Sim',
            href: 'https://guymdls.github.io/speclab/?spec=fdp',
            external: true,
            style: 'btn-secondary'
          }
        ],
        repoUrl: 'https://github.com/guymdls/speclab'
      },
      {
        id: 'aistack',
        title: 'AIStack',
        subtitle: '7-Layer AI Ecosystem, Lifecycle & Workload Data Paths · 12 Plates (6 3D Cutaways + 6 Animated Flows)',
        badge: 'Live App · 3D & AI Data Paths',
        badgeTone: 'violet',
        statTag: '12 Plates · 6 3D Models',
        categories: ['ai-stack'],
        categoryLabel: 'AI Stack',
        previewType: 'aistack',
        featured: true,
        featuredRank: 3,
        overviewSummary:
          '12-plate interactive AI ecosystem explorer combining 6 labeled 3D cutaway models (7-Layer AI Stack, 6-Phase Lifecycle, CUDA/PyTorch, Checkpoints, vLLM & MLPerf) with 6 animated workload data paths.',
        description:
          'Standalone visual AI engineering suite pairing 6 labeled 3D cutaway architecture models (7-Layer AI Stack, 6-Phase Lifecycle, CUDA/PyTorch/Slurm/K8s, PyTorch DCP Checkpoints, vLLM PagedAttention & MLPerf) with 6 interactive animated workload data-path plates.',
        highlights: [
          '6 labeled 3D cutaway models: 7-Layer AI Stack, 6-Phase Lifecycle, CUDA/PyTorch, Checkpoints, vLLM & MLPerf',
          '6 animated data-path plates: Pre-Training, LLM Prefill/Decode & KV-Cache, RAG, DiskANN, RLHF & Checkpointing',
          'Complete mapping of CUDA, PyTorch, Checkpoints, vLLM, Dynamo/llm-d, MCP & MLPerf Storage v3.0'
        ],
        tags: ['7-Layer AI Stack', '6 3D Models', 'CUDA · PyTorch · vLLM', 'MLPerf'],
        primaryLinks: [
          {
            label: 'Launch AIStack',
            overviewLabel: 'Launch AIStack',
            href: 'https://guymdls.github.io/aistack/',
            external: true,
            style: 'btn-violet'
          }
        ],
        repoUrl: 'https://github.com/guymdls/aistack'
      },
      {
        id: 'nvme-3d-lab',
        title: 'NVMe 3D Hardware Lab',
        subtitle: 'Dual-Layout 3D WebGL Lab · eSSD Device Cutaway & System Host / NVMe-MI OOB',
        badge: 'Live 3D WebGL · Dual Layout',
        badgeTone: 'crimson',
        statTag: '2 Interactive 3D Views',
        categories: ['io-path'],
        categoryLabel: 'Host-to-NAND & 3D',
        previewType: 'nvme3d',
        featured: true,
        featuredRank: 4,
        overviewSummary:
          'Dual-layout interactive 3D WebGL lab combining an exploded eSSD device cutaway (PLP flush, ONFI traffic, thermal map) with a full System Host ↔ eSSD & NVMe-MI OOB view.',
        description:
          'Dual-layout 3D WebGL hardware laboratory pairing an exploded Enterprise NVMe eSSD device cutaway with a full Host-to-Drive system architecture and Out-of-Band NVMe-MI management visualizer.',
        highlights: [
          'Layout 1 (Device): 360° exploded chassis, controller, DRAM, 3D NAND, PLP flush & thermal map',
          'Layout 2 (System): Host CPU, PCIe lanes, eSSD target & BMC NVMe-MI OOB management path',
          'Real-time raycast component inspection and animated 4KB Read / ONFI channel flows'
        ],
        tags: ['3D WebGL', 'eSSD Cutaway', 'Host ↔ eSSD', 'NVMe-MI OOB'],
        primaryLinks: [
          {
            label: 'eSSD Device 3D',
            overviewLabel: 'eSSD Device 3D',
            href: './ssd-3d/index.html',
            external: false,
            style: 'btn-crimson'
          },
          {
            label: 'System Host & NVMe-MI 3D',
            overviewLabel: 'System & NVMe-MI 3D',
            href: './ssd-3d/system.html',
            external: false,
            style: 'btn-crimson-outline'
          }
        ],
        repoUrl: 'https://github.com/guymdls/guymdls.github.io'
      },
      {
        id: 'iopath',
        title: 'IOPath',
        subtitle: 'AI Workload → NAND I/O Journey Simulator · Step-by-Step 3D (Standard LBA, FDP, ZNS, NVMe KV, GC, GDS, PLP & OCP Telemetry)',
        badge: 'Live 3D Simulation · Flagship',
        badgeTone: 'indigo',
        statTag: '10 Step-by-Step Scenarios',
        categories: ['io-path'],
        categoryLabel: 'Host-to-NAND & 3D',
        previewType: 'iopath',
        featured: true,
        featuredRank: 0.5,
        wide: true,
        overviewSummary:
          'Follow one AI-workload I/O command end to end — io_uring, blk-mq, NVMe driver, SQ/CQ rings, doorbells, IOMMU, PCIe, controller fetch, DMA, FTL/L2P, write buffer, FDP/ZNS/KV, GC, NAND, PLP and OCP telemetry — as a pausable, zoomable 3D step-by-step simulation.',
        description:
          'Dedicated simulator focused strictly on the data path: an animated, step-by-step 3D world showing how an AI workload command travels from the application through the Linux NVMe stack and PCIe into the SSD controller, FTL, and NAND — comparing Standard LBA, FDP, ZNS, and NVMe Key-Value modes.',
        highlights: [
          '10 scenarios: Standard LBA Write & Read, FDP, ZNS Zone Append, NVMe Key-Value (CSI 01h), GC (Standard vs FDP WAF), GPUDirect Storage P2P, PLP Flush & OCP Telemetry/NVMe-MI',
          'Live state inspector: SQ/CQ slots & phase tags, doorbells, IOTLB, L2P/KV map, write buffer, NAND page map, WAF & OCP C0h/C3h counters',
          'Play / pause / step / scrub timeline, speed control, auto-follow camera, zoom & pan, and actor isolate mode'
        ],
        tags: ['Step-by-Step 3D', 'LBA · FDP · ZNS · KV', 'FTL · GC · DMA', 'OCP DSSD v2.7'],
        primaryLinks: [
          {
            label: 'Launch IOPath',
            overviewLabel: 'Launch IOPath',
            href: 'https://guymdls.github.io/iopath/',
            external: true,
            style: 'btn-indigo'
          },
          {
            label: 'Dark Silicon 3D Cinema',
            overviewLabel: '3D Cinema',
            href: 'https://guymdls.github.io/iopath/cinema.html',
            external: true,
            style: 'btn-dark'
          }
        ],
        repoUrl: 'https://github.com/guymdls/iopath'
      },
      {
        id: 'onestoragewiki',
        title: 'OneStorageWiki',
        subtitle: 'Isometric Engineering Architecture & Protocol Atlas · Host OS, PCIe, NVMe, FDP, SSD FTL/NAND, OCP HBF/DSSD & OOB Security',
        badge: 'Live App · Spec-Grounded Atlas',
        badgeTone: 'cobalt',
        statTag: '8 Subsystems · Step-by-Step Flows',
        categories: ['specs', 'io-path'],
        categoryLabel: 'Industry Specs · Host-to-NAND',
        previewType: 'onestoragewiki',
        featured: true,
        featuredRank: 5,
        overviewSummary:
          'Isometric, spec-grounded atlas of the storage stack — Host OS, PCIe, NVMe controller & queues, namespaces/FDP, SSD SoC/FTL/NAND, OCP HBF, OCP DSSD telemetry and OOB/NVMe-MI security — with step-by-step protocol flows and bit-level micro views.',
        description:
          'Interactive isometric architecture atlas that maps every block of the storage data path across eight subsystems and replays protocol flows step by step, with an inspector drawer, global search, and micro views of ring buffers, mapping tables, NAND cell matrices and register bitfields — grounded in NVMe, PCIe and OCP specifications.',
        highlights: [
          '8 subsystems: Host OS, PCIe, NVMe Controller & Queues, Namespaces & FDP, SSD SoC/FTL/NAND, OCP HBF, OCP DSSD Telemetry & OOB/NVMe-MI Security',
          'Step-by-step protocol flows with a timeline scrubber, flow picker and per-entity inspector drawer',
          'Micro views: SQ/CQ ring buffers, L2P mapping tables, NAND cell matrices & register bitfield strips'
        ],
        tags: ['Isometric Atlas', 'NVMe · PCIe · OCP', 'FDP · FTL · NAND', 'Spec-Grounded'],
        primaryLinks: [
          {
            label: 'Launch OneStorageWiki',
            overviewLabel: 'Launch OneStorageWiki',
            href: 'https://guymdls.github.io/onestoragewiki/',
            external: true,
            style: 'btn-primary'
          }
        ],
        repoUrl: 'https://github.com/guymdls/onestoragewiki'
      }
    ],

    /**
     * Exact Verified LinkedIn Experience Timeline
     */
    experience: [
      {
        id: 'exp-sandisk',
        company: 'SanDisk',
        shortCompany: 'SanDisk',
        employmentType: 'Full-time',
        period: 'May 2021 – Present',
        location: 'Kfar Saba, Israel',
        role: 'Staff SW Engineer / Senior Software Engineer — SSD Flash Product',
        shortRole: 'Staff SW / Senior SW Engineer · SSD Flash Product',
        accent: 'crimson',
        isCurrent: true,
        overviewNote: 'NVMe/PCIe SSD firmware verification infrastructure, root-cause analysis & reliability.',
        highlights: [
          'Contributed to software infrastructure for verifying firmware functionality over NVMe/PCIe host-controller transport layers',
          'Reporting firmware bugs, investigating root causes, and improving SSD product reliability'
        ],
        skills: ['NVM Express (NVMe)', 'Solid-State Drive (SSD)', 'C', 'Python', 'Linux']
      },
      {
        id: 'exp-celeno',
        company: 'Celeno (Acquired by Renesas Electronics)',
        shortCompany: 'Celeno / Renesas',
        employmentType: 'Full-time',
        period: 'Aug 2019 – May 2021',
        location: "Ra'anana, Israel",
        role: 'Pre-Silicon WLAN Verification Engineer',
        shortRole: 'Pre-Silicon WLAN Verification Engineer',
        accent: 'cobalt',
        isCurrent: false,
        overviewNote: '802.11 RTL verification over Palladium (TCL/Perl) & Python/iPerf throughput automation.',
        highlights: [
          'Automated RTL verification for 802.11 chipsets using TCL and Perl over Cadence Palladium emulator',
          'Developed Python and iPerf-based framework for performance testing and network throughput evaluation',
          'Deep protocol verification across 802.11 MAC/PHY layers, UDP, and TCP'
        ],
        skills: ['Test Automation', 'Python', 'TCL / Perl', '802.11 MAC/PHY', 'UDP / TCP']
      },
      {
        id: 'exp-intel',
        company: 'Intel Corporation',
        shortCompany: 'Intel Corporation',
        employmentType: 'Full-time',
        period: 'Jan 2017 – Jun 2019',
        location: 'Israel',
        role: 'RF Validation Engineer',
        shortRole: 'RF Validation Engineer',
        accent: 'cobalt',
        isCurrent: false,
        overviewNote: 'GPS/GNSS receiver validation, LTE coexistence KPIs & Santa Clara lab ramp-up.',
        highlights: [
          'Tested GPS/GNSS receivers and analyzed navigation performance metrics and KPIs',
          "Led the ramp-up of Intel's new validation lab in Santa Clara, USA — equipment setup, test planning, and team coordination",
          'Validated GNSS receiver performance under varied conditions, including LTE interference, using spectrum analyzers, power meters, and GNSS simulators'
        ],
        skills: ['GPS / GNSS', 'RF Validation', 'DSP', 'Lab Ramp-Up']
      }
    ],

    /**
     * Exact Verified LinkedIn Education Records
     */
    education: [
      {
        id: 'edu-afeka',
        institution: 'Afeka Tel Aviv Academic College of Engineering',
        degree: 'Bachelor of Science (B.Sc.), Electrical and Electronics Engineering',
        period: '2012 – 2016',
        location: 'Tel Aviv, Israel',
        details: null
      },
      {
        id: 'edu-interlligent',
        institution: 'Interlligent',
        degree: 'RF & Microwave Engineering Solutions',
        period: 'Specialized Training',
        location: 'Israel',
        details:
          'Amplifiers design, wireless communication, mm-waves, ADC/DACs, and practical RF hardware design'
      }
    ],

    /**
     * Exact 10 Verified LinkedIn Skills
     */
    skills: [
      'NVM Express (NVMe)',
      'Solid-State Drive (SSD)',
      'C',
      'Python',
      'Linux',
      'Test Automation',
      'DSP',
      'Prompt Engineering',
      'GitHub Copilot',
      'Engineering'
    ],

    /**
     * Structured Technical Stack Summary (Profile & Career Tab)
     */
    stackGroups: [
      {
        label: 'Storage & Transport',
        accent: 'crimson',
        items: ['NVMe / PCIe', 'SSD Firmware Verification', 'ZNS / FDP / NVMe-MI', '3D NAND & HBF']
      },
      {
        label: 'Languages & Systems',
        accent: 'cobalt',
        items: ['C / C++', 'Python', 'Linux', 'TCL / Perl', 'iPerf']
      },
      {
        label: 'Verification & RF',
        accent: 'emerald',
        items: ['Test Automation', 'Cadence Palladium', '802.11 MAC/PHY', 'GPS / GNSS & DSP']
      },
      {
        label: 'AI-Assisted Engineering',
        accent: 'violet',
        items: ['Prompt Engineering', 'GitHub Copilot', 'AI Data-Path Modeling']
      }
    ],

    /**
     * Exact 4 Deduplicated LinkedIn Licenses & Certifications
     */
    certifications: [
      {
        id: 'cert-code-clinic-cpp',
        title: 'Code Clinic: C++',
        issuer: 'Lynda.com',
        issued: 'Oct 2016',
        credentialId: '502207'
      },
      {
        id: 'cert-cpp-essential',
        title: 'C++ Essential Training',
        issuer: 'Lynda.com',
        issued: 'Oct 2016',
        credentialId: '52A491'
      },
      {
        id: 'cert-oop-design',
        title: 'Foundations of Programming: Object-Oriented Design',
        issuer: 'Lynda.com',
        issued: 'Oct 2016',
        credentialId: 'B88145'
      },
      {
        id: 'cert-up-running-cpp',
        title: 'Up and Running with C++',
        issuer: 'Lynda.com',
        issued: 'Oct 2016',
        credentialId: '6DCA3C'
      }
    ],

    /**
     * Exact Verified LinkedIn Languages
     */
    languages: [
      {
        name: 'Hebrew',
        proficiency: 'Native or bilingual proficiency'
      },
      {
        name: 'English',
        proficiency: 'Full professional proficiency'
      }
    ]
  };
})(window);
