/**
 * SuiteMeta — Canonical Pillars, 14 Big Picture Primers, 4 Guided Journeys
 * and Curated Cross-App "Continue In..." Links.
 * Compiled into kit/suite-index.js by tools/build-kit.js (all IDs verified!).
 */
(function (global) {
  'use strict';

  var BASE = {
    hub:       'https://guymdls.github.io/',
    archstack: 'https://guymdls.github.io/archstack/',
    speclab:   'https://guymdls.github.io/speclab/',
    aistack:   'https://guymdls.github.io/aistack/',
    iopath:    'https://guymdls.github.io/iopath/',
    ssd3d:     'https://guymdls.github.io/ssd-3d/'
  };

  var PILLARS = [
    {
      id: 'ai-stack',
      order: 5,
      learningOrder: 4,
      code: 'PILLAR 5',
      title: 'AI Workloads & Lifecycle',
      subtitle: '7-Layer AI Ecosystem, 6 Lifecycle Phases, CUDA/PyTorch/vLLM & MLPerf',
      accent: '#7C3AED',
      apps: ['aistack'],
      primerId: 'pillar-ai-stack',
      startUrl: BASE.aistack + '?plate=ai-7layer-stack',
      summary: 'Where software workloads originate — training loops, checkpoint bursts, LLM prefill/decode KV-cache tiering, RAG retrieval, and MLPerf benchmarks that drive every hardware layer below.'
    },
    {
      id: 'io-path',
      order: 4,
      learningOrder: 3,
      code: 'PILLAR 4',
      title: 'Storage I/O Path: Host to NAND',
      subtitle: 'Live Packet Simulation (IOPath), 3D eSSD Cutaway (3D Lab) & NVMe Topologies',
      accent: '#4F46E5',
      apps: ['iopath', 'ssd3d', 'archstack'],
      primerId: 'pillar-io-path',
      startUrl: BASE.iopath + '?scenario=std-write',
      summary: 'Follow a single logical I/O from io_uring and blk-mq across PCIe/IOMMU/DMA and BAR0 doorbells into the FTL, DRAM write buffer, GC/FDP/ZNS/KV placement, ONFI channels, and 3D NAND pages.'
    },
    {
      id: 'ai-hw',
      order: 3,
      learningOrder: 2,
      code: 'PILLAR 3',
      title: 'Data-Center & AI Hardware',
      subtitle: 'GPUs, HBM, HBF, CXL 3.1 Pooling, SmartNIC/RDMA, OCP Racks & BMC/Security',
      accent: '#0D9488',
      apps: ['archstack'],
      primerId: 'pillar-ai-hw',
      startUrl: BASE.archstack + '?track=ai-hw&plate=memory-hierarchy',
      summary: 'How modern AI servers break past single-host CPU and DRAM ceilings by combining GPU tensor compute, 3D-stacked HBM/HBF, CXL memory pools, RDMA fabrics, and out-of-band DC-SCM management.'
    },
    {
      id: 'classic',
      order: 2,
      learningOrder: 1,
      code: 'PILLAR 2',
      title: 'Classic Computer Architecture',
      subtitle: 'Start Here · CPU Microarchitecture, MMU/TLB, DDR5 DRAM, PCIe & OS Kernel',
      accent: '#2563EB',
      apps: ['archstack'],
      primerId: 'pillar-classic',
      startUrl: BASE.archstack + '?track=classic&plate=fullstack-os-hw',
      summary: 'The bedrock fundamentals every systems engineer relies on: how user-space code crosses the OS kernel, virtual memory (MMU/TLB), DDR5 channels, and PCIe lanes to reach hardware.'
    },
    {
      id: 'specs',
      order: 0,
      learningOrder: 5,
      code: 'SPECS RAIL',
      title: 'Industry Specifications',
      subtitle: 'Normative Wire & Register Contracts · NVMe Base 2.4 · OCP DSSD 2.7 · OCP HBF 0.7 · NVMe FDP + Sim',
      accent: '#059669',
      apps: ['speclab'],
      primerId: 'pillar-specs',
      startUrl: BASE.speclab + '?plate=ocp-00',
      summary: 'The exact cross-cutting engineering standards defining every 64-byte SQE, 16-byte CQE, C0h–CAh log page, Latency Monitor threshold, UCIe/AXI HBF channel, and SPDM/TCG security handshake.'
    }
  ];

  var PRIMERS = {
    /* ── 1 Suite-Level Primer ──────────────────────────────────────────── */
    'suite-overview': {
      kicker: 'Platform Big Picture',
      title: 'How a Byte Travels From an AI Model to 3D NAND — and Where Each App Fits',
      pillar: 'all',
      summary: 'Modern AI infrastructure is one continuous vertical machine: PyTorch and vLLM issue tensor reads and checkpoint bursts at the top, classic CPU/OS and PCIe/CXL/HBM fabrics move bytes in the middle, and NVMe enterprise SSDs commit pages onto 3D NAND silicon under strict NVMe and OCP specifications.',
      flow: [
        'Start with Classic Computer Architecture (CPU, MMU/TLB, DDR5, PCIe, OS Kernel) to anchor virtual memory, interrupts, and DMA.',
        'Scale up to Data-Center & AI Hardware (GPUs, HBM, HBF, CXL 3.1, RDMA, OCP Rack, BMC/RoT) to see how AI servers shatter single-socket limits.',
        'Trace the live Storage I/O Path in IOPath & NVMe 3D Lab to watch every 4 KiB LBA cross IOMMU, SQ/CQ rings, FTL/L2P, GC/FDP/ZNS, and ONFI into NAND.',
        'Move up to AI Workloads & Lifecycle (AIStack) to see how pre-training, DCP checkpoints, vLLM KV-Cache tiering, and MLPerf stress the hardware below.',
        'Cross-reference any opcode, bitfield, log page (C0h–CAh), or HBF register anytime in the SpecLab Specs Rail.'
      ],
      keyTerms: ['pcie', 'dma', 'ftl', 'waf', 'fdp', 'hbf', 'kv-cache', 'plp'],
      startLabel: 'Begin Bottom-Up Path (Classic Architecture)',
      startUrl: BASE.archstack + '?track=classic&plate=fullstack-os-hw',
      connectsTo: [
        { label: 'Simulate Live I/O in IOPath', url: BASE.iopath + '?scenario=std-write' },
        { label: 'Browse All 121 Terms', url: 'https://guymdls.github.io/glossary/' }
      ]
    },

    /* ── 4 Pillar Primers ──────────────────────────────────────────────── */
    'pillar-classic': {
      kicker: 'Pillar 2 · Learning Step 1 (Start Here)',
      title: 'Classic Computer Architecture: CPU, Virtual Memory, PCIe & OS Kernel',
      pillar: 'classic',
      summary: 'Every GPU launch, network packet, and NVMe write begins on classic host primitives: CPU cores executing instructions, the MMU/TLB translating virtual pages to DDR5 DRAM, the OS kernel managing syscalls and block queues, and PCIe carrying memory-mapped I/O and DMA.',
      flow: [
        'Application code executes on multi-core CPU chiplets backed by SRAM caches and DDR5 DRAM.',
        'The MMU and TLB translate virtual addresses to physical DRAM frames while enforcing user/kernel isolation.',
        'Syscalls or ring buffers (io_uring) cross into the Linux OS kernel VFS, iomap, and blk-mq driver stack.',
        'The kernel configures IOMMU IOVA mappings and writes BAR0 MMIO registers across PCIe lanes.',
        'Devices DMA payloads directly to or from host DRAM and signal completion via per-core MSI-X interrupts.'
      ],
      keyTerms: ['mmu', 'tlb', 'dram', 'pcie', 'dma', 'iommu', 'msix', 'io-uring'],
      startLabel: 'Open Hardware-to-OS Stack',
      startUrl: BASE.archstack + '?track=classic&plate=fullstack-os-hw',
      connectsTo: [
        { label: 'Next: Data-Center & AI Hardware', url: BASE.archstack + '?track=ai-hw&plate=memory-hierarchy' },
        { label: 'Watch Live DMA in IOPath', url: BASE.iopath + '?scenario=std-write' }
      ]
    },

    'pillar-ai-hw': {
      kicker: 'Pillar 3 · Learning Step 2',
      title: 'Data-Center & AI Hardware: GPUs, HBM, HBF, CXL & Scale-Up Fabrics',
      pillar: 'ai-hw',
      summary: 'Frontier AI models exceed what a single CPU socket or GPU HBM stack can hold. Modern AI racks bridge the Memory Wall by pairing massive GPU tensor arrays with 3D-stacked HBM and HBF, rack-pooled CXL 3.1 memory, RDMA/NVLink interconnects, and zero-trust BMC/RoT rack management.',
      flow: [
        'OCP racks standardize 48V busbar power, liquid cooling, and modular DC-SCM server sleds.',
        'GPUs deliver dense matrix math fed by multi-terabyte-per-second HBM3E/HBM4 stacks over silicon interposers.',
        'Emerging OCP HBF (16-Hi 3D NAND over UCIe) and CXL 3.1 memory pools expand capacity 8×–16× beyond HBM.',
        'NVLink/NVSwitch scales tensor parallelism inside a rack while SmartNICs/DPUs run 800G RoCEv2/InfiniBand RDMA across racks.',
        'Independent BMC (DC-SCM) and Hardware RoT/TPM enforce out-of-band telemetry, attestation, and fleet recovery.'
      ],
      keyTerms: ['hbm', 'hbf', 'cxl', 'nvlink', 'rdma', 'ucie', 'bmc', 'smartnic-dpu'],
      startLabel: 'Open Memory Hierarchy',
      startUrl: BASE.archstack + '?track=ai-hw&plate=memory-hierarchy',
      connectsTo: [
        { label: 'Inspect OCP HBF Spec', url: BASE.speclab + '?plate=hbf-01' },
        { label: 'Simulate GPUDirect Storage', url: BASE.iopath + '?scenario=gds-read' }
      ]
    },

    'pillar-io-path': {
      kicker: 'Pillar 4 · Learning Step 3',
      title: 'Storage I/O Path: From Host LBA Down to 3D NAND Pages',
      pillar: 'io-path',
      summary: 'Enterprise NVMe SSDs hide raw flash physics behind a high-speed parallel computer. Understanding why SSDs experience Write Amplification, tail-latency spikes, or power-loss risk requires seeing the exact packet journey alongside the physical board and host topologies.',
      flow: [
        'Host software submits 64-byte SQEs into lock-free per-core SQ rings (via blk-mq, io_uring, SPDK, or GPUDirect) and rings a BAR0 Doorbell.',
        'The NVMe controller DMAs the SQE and data payload through the IOMMU using PRP or SGL pointers into a PLP-protected DRAM write buffer.',
        'The FTL updates the DRAM L2P table and assigns physical NAND pages — either mixed (causing GC and WAF) or isolated via FDP, ZNS, or NVMe KV.',
        'Multi-channel ONFI buses program 3D NAND dies/planes in parallel while LDPC ECC safeguards data integrity.',
        'The drive posts a 16-byte CQE + MSI-X interrupt while OCP Latency Monitor, Telemetry, and OOB NVMe-MI track fleet health.'
      ],
      keyTerms: ['sq-cq', 'ftl', 'l2p', 'waf', 'gc', 'fdp', 'zns', 'plp'],
      startLabel: 'Launch Live I/O Simulation',
      startUrl: BASE.iopath + '?scenario=std-write',
      connectsTo: [
        { label: 'Inspect 3D eSSD Hardware', url: BASE.ssd3d },
        { label: 'NVMe Topologies (ArchStack)', url: BASE.archstack + '?track=nvme-storage&plate=nvme-essd-onfi' }
      ]
    },

    'pillar-ai-stack': {
      kicker: 'Pillar 5 · Learning Step 4',
      title: 'AI Workloads & Lifecycle: From 7-Layer Stack to Production Serving',
      pillar: 'ai-stack',
      summary: 'CUDA, PyTorch, Checkpoints, vLLM, and MLPerf sit at different layers of one 7-layer stack. Pre-training saturates compute, collectives, and bursty checkpoint storage; production serving splits into compute-bound Prefill and HBM-bandwidth-bound Decode driven by KV-Cache management.',
      flow: [
        'Data ETL and tokenization pack petabytes on parallel filesystems (Lustre/WEKA/S3) feeding Layer 4 pipelines.',
        'Cluster schedulers (Slurm, Kubernetes DRA/Kueue, Ray) launch PyTorch FSDP2/Megatron jobs compiling down to CUDA/Triton/FlashAttention and NCCL.',
        'Periodic async checkpoints (PyTorch DCP / Orbax) burst terabytes to NVMe/parallel storage before exporting quantized safetensors weights.',
        'Serving orchestrators (Dynamo/llm-d) route prompts to vLLM/SGLang using PagedAttention and 3-tier HBM→DRAM→NVMe KV-Cache offloading.',
        'MLPerf Training, Inference, and Storage v3.0 validate end-to-end throughput, TTFT/TPOT SLAs, and storage ceilings.'
      ],
      keyTerms: ['cuda', 'pytorch', 'dcp', 'vllm', 'paged-attention', 'kv-cache', 'prefill', 'mlperf'],
      startLabel: 'Explore the 7-Layer AI Stack',
      startUrl: BASE.aistack + '?plate=ai-7layer-stack',
      connectsTo: [
        { label: 'Simulate Checkpoint Write in IOPath', url: BASE.iopath + '?scenario=fdp-write' },
        { label: 'Compare Memory Tiers', url: BASE.archstack + '?track=ai-hw&plate=memory-hierarchy' }
      ]
    },

    'pillar-specs': {
      kicker: 'Cross-Cutting Specs Rail',
      title: 'Industry Specifications: NVMe Base 2.4, OCP DSSD 2.7, OCP HBF v0.7.0 & NVMe FDP',
      pillar: 'specs',
      summary: 'Architecture concepts become interoperable data-center silicon only when codified into wire-level specifications. SpecLab separates four foundational standards — including a dedicated NVMe FDP section with a live Host-to-NAND + GC simulator — so you can inspect exact byte offsets, opcodes, log pages, MMIO registers, and placement handles.',
      flow: [
        'NVMe Base Rev. 2.4 defines the universal transport model (PCIe & Fabrics), 64B SQE / 16B CQE, PRP/SGL, Admin/I/O commands, ANA, and Live Migration.',
        'OCP Datacenter NVMe SSD v2.7 layers hyperscale fleet contracts atop NVMe: EDSFF form factors, LID C0h–CAh logs, Latency Monitor, Telemetry FIFOs, PLP, NVMe-MI, and SPDM/TCG.',
        'OCP HBF v0.7.0 defines the new 16-Hi 3D NAND memory tier: UCIe/AXI base die, 16 independent channels, ECC status codes, MMIO 0x14C REDCAP, and LTT/STT/CATTRIP thermal ladders.',
        'NVMe FDP + Live GC Sim breaks down EG -> RG -> RU -> RUH -> PH -> PID, II vs PI isolation, LID 20h–23h, and Linux/CacheLib telemetry while simulating live GC WAF.'
      ],
      keyTerms: ['sqe', 'prp', 'fdp', 'ruh', 'placement-id', 'ocp-dssd', 'nvme-mi', 'hbf'],
      startLabel: 'Launch FDP Live Simulator',
      startUrl: BASE.speclab + '?spec=fdp',
      connectsTo: [
        { label: 'Watch Specs Execute in IOPath', url: BASE.iopath + '?scenario=telemetry' },
        { label: 'Inspect Physical OOB Bus (3D Lab)', url: BASE.ssd3d + 'system.html' }
      ]
    },

    /* ── 9 Track-Level Primers (inside apps) ───────────────────────────── */
    'arch-classic': {
      kicker: 'ArchStack · Track 1 of 3 (Classic Computer Architecture)',
      title: 'Foundational Host Architecture: CPU, Memory, PCIe & OS Kernel',
      pillar: 'classic',
      summary: 'Seven core plates covering the classic single-server computing stack — from multi-core CPU chiplets and MMU/TLB address translation through DDR5 memory, PCIe 6.0 fabrics, and the Linux OS kernel.',
      flow: [
        'Start with the Hardware-to-OS Stack (03) and Server Motherboard (02) to orient every bus and boundary.',
        'Inspect CPU Internals (10), MMU/TLB (11), and DDR5 DRAM (14) to understand latency and cache hierarchy.',
        'Examine the OS Kernel (17) and PCIe 6.0 Fabric (04) to see how software drives high-speed I/O devices.'
      ],
      keyTerms: ['mmu', 'tlb', 'dram', 'sram', 'pcie', 'flit', 'dma', 'io-uring'],
      startLabel: 'Start Plate 03 · HW-to-OS Stack',
      startUrl: BASE.archstack + '?track=classic&plate=fullstack-os-hw',
      connectsTo: [{ label: 'Next Track: AI Hardware', url: BASE.archstack + '?track=ai-hw' }]
    },

    'arch-ai-hw': {
      kicker: 'ArchStack · Track 2 of 3 (Data-Center & AI Hardware)',
      title: 'Accelerated Data-Center Systems: GPU, HBM, HBF, CXL & Rack Management',
      pillar: 'ai-hw',
      summary: 'Nine plates detailing how hyperscale AI nodes scale beyond classic host boundaries using OCP racks, GPUs, 3D-stacked HBM and HBF, CXL 3.1 coherent memory pools, SmartNIC/RDMA fabrics, and BMC/TCG security.',
      flow: [
        'Start at the OCP Rack (01) and Memory Hierarchy (06) to see capacity vs. bandwidth across all 5 tiers.',
        'Dive into GPU Internals (12), HBM (13), HBF (15), and CXL 3.1 Pooling (05) to see how AI models fit in memory.',
        'Inspect SmartNIC/DPU/RDMA (09), BMC/DC-SCM (07), and TCG Security (08) for rack-scale fabrics and trust.'
      ],
      keyTerms: ['hbm', 'hbf', 'cxl', 'nvlink', 'rdma', 'smartnic-dpu', 'dc-scm', 'tpm'],
      startLabel: 'Start Plate 06 · Memory Hierarchy',
      startUrl: BASE.archstack + '?track=ai-hw&plate=memory-hierarchy',
      connectsTo: [
        { label: 'AI Software Stack (AIStack)', url: BASE.aistack + '?plate=ai-7layer-stack' },
        { label: 'OCP HBF Spec (SpecLab)', url: BASE.speclab + '?plate=hbf-01' }
      ]
    },

    'arch-nvme-storage': {
      kicker: 'ArchStack · Track 3 of 3 (NVMe Storage: Device & Topologies)',
      title: 'Enterprise NVMe eSSD Internals & Data-Center Storage Topologies',
      pillar: 'io-path',
      summary: 'Seven plates spanning the internal NVMe eSSD + ONFI architecture through multi-tenant PCIe switches, SR-IOV/VFIO virtualization, dual-port HA/ANA, NVMe-oF, GPUDirect Storage, and ZNS/FDP placement.',
      flow: [
        'Begin with Plate 16 (NVMe eSSD & ONFI) to see the controller SoC, DRAM L2P, PLP caps, and flash bus.',
        'Explore host scaling with Direct/Switch (18), SR-IOV/VFIO (19), Dual-Port ANA (20), and NVMe-oF (21).',
        'Finish with AI-critical paths: GPUDirect Storage P2P DMA (22) and ZNS/FDP placement (23).'
      ],
      keyTerms: ['ftl', 'onfi', 'sriov', 'ana', 'nvme-of', 'gds', 'fdp', 'zns'],
      startLabel: 'Start Plate 16 · NVMe eSSD & ONFI',
      startUrl: BASE.archstack + '?track=nvme-storage&plate=nvme-essd-onfi',
      connectsTo: [
        { label: 'Simulate Live Packets (IOPath)', url: BASE.iopath + '?scenario=std-write' },
        { label: 'Inspect 3D eSSD Cutaway', url: BASE.ssd3d }
      ]
    },

    'spec-nvme': {
      kicker: 'SpecLab · Track 1 of 4 (NVM Express Base Spec Rev. 2.4)',
      title: 'The Universal NVMe Protocol Contract: Queues, Commands, FDP & Cloud Mobility',
      pillar: 'specs',
      summary: 'Eight 3D cutaway plates distilling the ratified NVMe Base Rev. 2.4 specification — from PCIe vs. Fabrics transports and subsystem hierarchy down to 64B SQEs, PRP/SGL data pointers, FDP/ANA, and Live Migration.',
      flow: [
        'Contrast Memory-Based (PCIe) vs. Message-Based (Fabrics) transport models (N01) and Subsystem Hierarchy (N02).',
        'Master the submission loop: Circular SQ/CQ + BAR0 Doorbells (N03), 64B SQE / 16B CQE layouts (N04), and PRP vs. SGL (N05).',
        'Explore Command Sets & Reset State Machine (N06), FDP/ANA multipathing (N07), and Rev. 2.4 Live Migration (N08).'
      ],
      keyTerms: ['sq-cq', 'sqe', 'cqe', 'doorbell', 'prp', 'sgl', 'fdp', 'ana'],
      startLabel: 'Open N01 · Transport Models',
      startUrl: BASE.speclab + '?plate=nvme-01',
      connectsTo: [{ label: 'Watch SQE/PRP Live in IOPath', url: BASE.iopath + '?scenario=std-write' }]
    },

    'spec-hbf': {
      kicker: 'SpecLab · Track 2 of 4 (OCP HBF Architecture Spec v0.7.0)',
      title: 'High Bandwidth Flash: Bridging HBM Bandwidth and 3D NAND Capacity',
      pillar: 'specs',
      summary: 'Eight 3D cutaway plates covering the OCP HBF v0.7.0 architecture — 16-Hi 3D NAND CBA stacks, TSVs, UCIe/AXI chiplet attach, 16 independent host channels, ECC/REDCAP registers, and thermal protection.',
      flow: [
        'Anchor the AI Memory Wall tiering role in H01 (HBM ↔ HBF ↔ eSSD) and 16-Hi CBA/TSV physical packaging (H02).',
        'Trace the chiplet datapath: UCIe SiP attach (H03), 16-channel interleaving (H04), flash geometry (H05), and AXI reads/writes (H06).',
        'Inspect reliability and thermal contracts: ECC 0x4/0x5 & MMIO 0x14C REDCAP (H07) and LTT/STT/CATTRIP ladder (H08).'
      ],
      keyTerms: ['hbf', 'hbm', 'ucie', 'tsv', 'ecc', 'thermal-throttling', 'kv-cache', 'moe'],
      startLabel: 'Open H01 · HBF Memory Tier',
      startUrl: BASE.speclab + '?plate=hbf-01',
      connectsTo: [{ label: 'See KV-Cache Tiering in AIStack', url: BASE.aistack + '?plate=ai-vllm-serving-path' }]
    },

    'spec-ocp': {
      kicker: 'SpecLab · Track 3 of 4 (OCP Datacenter NVMe SSD v2.7)',
      title: 'Hyperscale Fleet SSD Contract: Logs, Latency Monitor, PLP, NVMe-MI & Zero-Trust',
      pillar: 'specs',
      summary: 'Nine 3D cutaway plates breaking down the 253-page OCP DSSD v2.7 specification — starting with the O01 End-to-End Fleet Contract Big Picture down through EDSFF, C0h–CAh logs, Latency Monitor, Telemetry, PLP, NVMe-MI, and SPDM/TCG.',
      flow: [
        'Start with O01 (Big Picture Fleet Contract) and O02 (Compliance Stack & EDSFF E1.S/E3.S/U.2 form factors).',
        'Master observability: C0h–CAh Log Map & Extended SMART (O03), Latency Monitor C3h/C5h (O04), Telemetry DA1/DA2 FIFOs (O05), and Features C0h–CBh (O06).',
        'Review hardware protection: PLP/Thermal/FDP/DIF-DIX (O07), Out-of-Band NVMe-MI/MCTP/VPD (O08), and SPDM/TCG RoT Security (O09).'
      ],
      keyTerms: ['ocp-dssd', 'smart', 'latency-monitor', 'telemetry', 'plp', 'nvme-mi', 'spdm', 'tcg-opal'],
      startLabel: 'Open O01 · OCP Fleet Big Picture',
      startUrl: BASE.speclab + '?plate=ocp-00',
      connectsTo: [
        { label: 'Simulate Tail-Latency Spike (IOPath)', url: BASE.iopath + '?scenario=telemetry' },
        { label: 'Inspect OOB Bus (NVMe 3D Lab)', url: BASE.ssd3d + 'system.html' }
      ]
    },

    'spec-fdp': {
      kicker: 'SpecLab · Track 4 of 4 (NVMe FDP Deep Dive + Live Host-to-NAND GC Simulator)',
      title: 'Flexible Data Placement: RU, RUH, PH, PID, II vs PI & Live Garbage Collection WAF',
      pillar: 'specs',
      summary: 'Interactive Host-to-NAND + live Garbage Collection simulator paired with 5 architectural cutaway plates covering every FDP entity, 16-bit PID splitting, FID 1Dh/1Eh, LID 20h–23h telemetry, OCP Single-RG/Die-Placement profiles, and Linux io_uring_cmd / CacheLib Navy workloads.',
      flow: [
        'Use the interactive Simulator above to click entities (EG, RG, RU, RUH, PH, PID, RUAMW), trigger TRIM (09h) & Force GC, and race FDP (~1.0x WAF) side-by-side against Conventional FTL (~2.5–3.2x).',
        'Switch to 3D Spec Plates F01–F03 to inspect hierarchy, RGIF bit splitting, II (01h) vs PI (02h) isolation, LID 20h–23h, and I/O Mgmt 12h/1Dh.',
        'Finish with F04–F05 for zero-copy GC math and Meta CacheLib Navy / FIO io_uring_cmd / QEMU v8.0+ enablement.'
      ],
      keyTerms: ['fdp', 'ruh', 'placement-id', 'waf', 'gc', 'trim-deallocate', 'endurance-group', 'ocp-dssd'],
      startLabel: 'Explore F01 · FDP Entity Hierarchy',
      startUrl: BASE.speclab + '?plate=fdp-01',
      connectsTo: [
        { label: 'Compare 3D GC Standard vs FDP (IOPath)', url: BASE.iopath + '?scenario=gc-fdp' },
        { label: 'AI Checkpoint Burst Loop (AIStack)', url: BASE.aistack + '?plate=ai-checkpoint-storage-loop' }
      ]
    },

    'ai-ecosystem': {
      kicker: 'AIStack · Track 1 of 2 (7-Layer Stack, Lifecycle & 3 Core Data Flows)',
      title: 'The Modern AI Ecosystem: How CUDA, PyTorch, Checkpoints, vLLM & MLPerf Fit Together',
      pillar: 'ai-stack',
      summary: 'Six labeled 3D cutaway models mapping the complete 7-layer AI stack, 6 end-to-end lifecycle phases, and 3 operational highways (Training-to-Checkpoint, Prompt-to-Token Serving, and MLPerf Full-Stack Validation).',
      flow: [
        'Map all 7 layers + the cross-cutting MLPerf/Telemetry rail in A01 and the 6-phase flywheel in A02.',
        'Trace compute & orchestration (Slurm/K8s → PyTorch/FSDP2 → CUDA/Triton/NCCL/GDS) in A03.',
        'Follow the 3 operational loops: DCP Checkpoints (A04), vLLM PagedAttention & KV Tiering (A05), and MLPerf Storage/Training/Inference (A06).'
      ],
      keyTerms: ['cuda', 'pytorch', 'dcp', 'safetensors', 'vllm', 'paged-attention', 'kv-cache', 'mlperf'],
      startLabel: 'Open A01 · 7-Layer AI Stack',
      startUrl: BASE.aistack + '?plate=ai-7layer-stack',
      connectsTo: [{ label: 'Simulate AI I/O in IOPath', url: BASE.iopath + '?scenario=fdp-write' }]
    },

    'ai-workloads': {
      kicker: 'AIStack · Track 2 of 2 (Animated AI Workload Data Paths)',
      title: 'Deep Dive: Pre-Training, Prefill/Decode, RAG, Vector DB, RLHF & Checkpointing',
      pillar: 'ai-stack',
      summary: 'Six step-by-step animated architecture diagrams zooming into the exact tensor, network, memory, and storage bottlenecks of modern AI workloads.',
      flow: [
        'Step through 3D parallel Pre-Training (A07) and SFT/LoRA/RLHF/GRPO post-training alignment (A11).',
        'Examine disaggregated Prefill vs. Decode inference & MoE KV-Cache tiering (A08).',
        'Inspect heterogeneous RAG pipelines (A09), DiskANN/HNSW Vector DBs (A10), and ETL/Checkpoint storage (A12).'
      ],
      keyTerms: ['fsdp', 'prefill', 'ttft', 'tpot', 'rag', 'diskann', 'lora', 'rlhf-grpo'],
      startLabel: 'Open A08 · Prefill vs Decode',
      startUrl: BASE.aistack + '?plate=ai-inference-prefill-decode',
      connectsTo: [{ label: 'See Hardware Memory Tiers', url: BASE.archstack + '?track=ai-hw&plate=memory-hierarchy' }]
    },

    'iopath-sim': {
      kicker: 'IOPath · Live 3D Host-to-NAND Packet Simulator',
      title: 'Watch Every I/O Step Across Host OS, PCIe/IOMMU, NVMe Queues, FTL & 3D NAND',
      pillar: 'io-path',
      summary: 'Ten step-by-step interactive 3D scenarios showing exactly what happens to LBAs, PRPs, doorbells, write buffers, L2P entries, garbage collection, and flash pages across Standard LBA, FDP, ZNS, NVMe KV, GPUDirect, PLP, and OCP Telemetry.',
      flow: [
        'Start with Standard LBA Write & Read to master io_uring, blk-mq, IOMMU/IOTLB, PRPs, BAR0 doorbells, and FTL L2P updates.',
        'Compare Placement Modes: watch FDP (DTYPE 02h), ZNS (Zone Append 7Dh), and NVMe KV (CSI 01h) eliminate internal overhead.',
        'Compare Steady-State GC (WAF 2.50) vs. FDP GC (WAF 1.00), then trace GPUDirect Storage, PLP hold-up flush, and OCP Latency Monitor triage.'
      ],
      keyTerms: ['io-uring', 'iommu', 'prp', 'doorbell', 'ftl', 'waf', 'fdp', 'zns', 'nvme-kv', 'plp'],
      startLabel: 'Run Scenario 1 · Standard LBA Write',
      startUrl: BASE.iopath + '?scenario=std-write',
      connectsTo: [
        { label: 'Inspect Physical 3D eSSD', url: BASE.ssd3d },
        { label: 'Open SpecLab NVMe 2.4', url: BASE.speclab + '?plate=nvme-03' }
      ]
    }
  };

  /* ── 4 Guided Cross-App Journeys ─────────────────────────────────────── */
  var JOURNEYS = [
    {
      id: 'classic-nvme',
      title: 'Classic NVMe Read/Write Path',
      level: 'Foundation → Wire → Flash',
      accent: '#2563EB',
      summary: 'Follow a standard 4 KiB / 16 KiB host I/O from the Linux kernel across PCIe and NVMe SQ/CQ rings into physical NAND hardware.',
      steps: [
        { app: 'archstack', id: 'os-kernel',     short: 'OS Kernel',  label: 'Linux VFS, io_uring & blk-mq Driver Stack',        note: 'How user-space I/O enters the kernel block layer', url: BASE.archstack + '?track=classic&plate=os-kernel' },
        { app: 'archstack', id: 'pcie-fabric',   short: 'PCIe 6.0',   label: 'PCIe High-Speed Serial Transport & DMA Fabric',    note: 'TLP/FLIT framing carrying MMIO & DMA payloads',     url: BASE.archstack + '?track=classic&plate=pcie-fabric' },
        { app: 'iopath',    id: 'std-write',     short: 'IOPath Sim', label: 'Live 3D Simulation: 16 KiB Standard LBA Write',    note: 'Step through IOMMU, PRP List, BAR0 doorbell & FTL', url: BASE.iopath + '?scenario=std-write' },
        { app: 'speclab',   id: 'nvme-03',       short: 'SQ/CQ Spec', label: 'NVMe 2.4 Spec: Circular SQ/CQ & BAR0 Doorbells',   note: 'Exact doorbell stride math & WRR arbitration',      url: BASE.speclab + '?plate=nvme-03' },
        { app: 'speclab',   id: 'nvme-05',       short: 'PRP/SGL',    label: 'NVMe 2.4 Spec: PRP vs. SGL Data Pointers',         note: 'How host memory pages are described to DMA',        url: BASE.speclab + '?plate=nvme-05' },
        { app: 'ssd3d',     id: 'device',        short: '3D eSSD',    label: 'NVMe 3D Lab: Physical Enterprise SSD Cutaway',     note: 'Inspect the controller ASIC, DRAM, PLP & NAND',     url: BASE.ssd3d }
      ]
    },
    {
      id: 'ai-checkpoint',
      title: 'AI Checkpoint to Flash (WAF & FDP)',
      level: 'AI Workload → Placement → Spec',
      accent: '#7C3AED',
      summary: 'See why multi-terabyte PyTorch checkpoints cause severe SSD garbage collection, and how NVMe FDP drives WAF down from 2.50 to 1.00.',
      steps: [
        { app: 'aistack',   id: 'ai-checkpoint-storage-loop', short: 'AIStack A04', label: 'AIStack A04: Training-to-Checkpoint Storage Loop',  note: 'PyTorch DCP async staging & bursty NVMe writes',    url: BASE.aistack + '?plate=ai-checkpoint-storage-loop' },
        { app: 'archstack', id: 'nvme-zns-fdp-cs',            short: 'ZNS / FDP',   label: 'ArchStack 23: ZNS & FDP Placement Architecture',    note: 'Why separating write lifetimes eliminates GC',      url: BASE.archstack + '?track=nvme-storage&plate=nvme-zns-fdp-cs' },
        { app: 'iopath',    id: 'gc-std',                     short: 'GC WAF 2.50', label: 'IOPath: Steady-State GC Without Isolation (WAF 2.50)', note: 'Watch 24 KiB of valid data get copied per 16 KiB', url: BASE.iopath + '?scenario=gc-std' },
        { app: 'iopath',    id: 'fdp-write',                  short: 'FDP Streams', label: 'IOPath: FDP 3-Stream Placement (DTYPE 02h)',        note: 'Route Checkpoints, KV & Logs to isolated RUs',      url: BASE.iopath + '?scenario=fdp-write' },
        { app: 'iopath',    id: 'gc-fdp',                     short: 'GC WAF 1.00', label: 'IOPath: Steady-State GC With FDP (WAF 1.00)',       note: 'Zero valid pages copied — clean block erase',       url: BASE.iopath + '?scenario=gc-fdp' },
        { app: 'speclab',   id: 'nvme-07',                    short: 'FDP Spec',    label: 'SpecLab N07: NVMe 2.4 FDP & Reclaim Unit Spec',     note: 'Normative PIDs, RUHs & LID 22h HBMW/MBMW',          url: BASE.speclab + '?plate=nvme-07' }
      ]
    },
    {
      id: 'memory-wall',
      title: 'Solving the AI Memory Wall',
      level: 'vLLM → HBM/HBF/CXL → GPUDirect',
      accent: '#0D9488',
      summary: 'Trace how long-context LLM serving exceeds GPU HBM capacity and spans DRAM, CXL 3.1, OCP HBF 16-Hi NAND, and GPUDirect Storage.',
      steps: [
        { app: 'aistack',   id: 'ai-vllm-serving-path', short: 'vLLM A05',    label: 'AIStack A05: Prompt-to-Token & 3-Tier KV-Cache',  note: 'PagedAttention & HBM→DRAM→NVMe KV offloading',  url: BASE.aistack + '?plate=ai-vllm-serving-path' },
        { app: 'archstack', id: 'memory-hierarchy',     short: 'Mem Tiers',   label: 'ArchStack 06: 5-Tier Memory & Storage Hierarchy', note: 'SRAM → HBM → DDR5/CXL → HBF → NVMe eSSD',      url: BASE.archstack + '?track=ai-hw&plate=memory-hierarchy' },
        { app: 'archstack', id: 'hbm-stack',            short: 'HBM Stack',   label: 'ArchStack 13: 3D-Stacked HBM3E / HBM4 Internals', note: 'Why 8 TB/s bandwidth comes with tight capacity', url: BASE.archstack + '?track=ai-hw&plate=hbm-stack' },
        { app: 'speclab',   id: 'hbf-01',               short: 'OCP HBF H01', label: 'SpecLab H01: OCP HBF Memory-Tier Specification',  note: '8×–16× HBM capacity via 16-Hi 3D NAND chiplets', url: BASE.speclab + '?plate=hbf-01' },
        { app: 'iopath',    id: 'gds-read',             short: 'GPUDirect',   label: 'IOPath: GPUDirect Storage P2P DMA to GPU HBM',    note: 'Bypass host DRAM bounce via cuFileRead()',       url: BASE.iopath + '?scenario=gds-read' }
      ]
    },
    {
      id: 'hyperscale-oob',
      title: 'Hyperscale Reliability, PLP & OOB Triage',
      level: 'OCP Contract → Live Fault → 3D OOB',
      accent: '#059669',
      summary: 'See how hyperscale fleets enforce power-loss durability, catch 100 ms tail-latency outliers, and manage drives out-of-band over NVMe-MI.',
      steps: [
        { app: 'speclab', id: 'ocp-00',    short: 'OCP O01',    label: 'SpecLab O01: OCP Datacenter NVMe SSD Big Picture', note: 'End-to-end fleet contract across 5 planes',       url: BASE.speclab + '?plate=ocp-00' },
        { app: 'speclab', id: 'ocp-03',    short: 'Lat Mon',    label: 'SpecLab O04: Latency Monitor (FID C5h / LID C3h)', note: 'Active vs. Static buckets & CAh debug trigger',   url: BASE.speclab + '?plate=ocp-03' },
        { app: 'iopath',  id: 'telemetry', short: 'Spike Sim',  label: 'IOPath: Tail-Latency Spike & OOB NVMe-MI Triage',  note: 'Watch 112 ms outlier trigger C3h + BMC poll',     url: BASE.iopath + '?scenario=telemetry' },
        { app: 'iopath',  id: 'plp-flush', short: 'PLP Flush',  label: 'IOPath: Mid-Write Power Loss & Hold-Up Flush',     note: 'Capacitors save dirty write buffer & L2P',        url: BASE.iopath + '?scenario=plp-flush' },
        { app: 'ssd3d',   id: 'system',    short: '3D OOB Lab', label: 'NVMe 3D Lab: System Host ↔ eSSD & NVMe-MI OOB',    note: 'Inspect physical SMBus/I3C BMC management bus',   url: BASE.ssd3d + 'system.html' }
      ]
    }
  ];

  /* ── Curated High-Value Cross-App "Continue In..." Links ─────────────── */
  var CONTINUE_LINKS = {
    'aistack:ai-7layer-stack': [
      { app: 'archstack', id: 'fullstack-os-hw', why: 'Compare with the classic Hardware-to-OS stack below Layer 1' },
      { app: 'iopath',    id: 'std-write',       why: 'Trace an actual checkpoint I/O down to 3D NAND' },
      { app: 'speclab',   id: 'ocp-00',          why: 'See the hyperscale SSD contract powering Layer 1 storage' }
    ],
    'aistack:ai-checkpoint-storage-loop': [
      { app: 'iopath',    id: 'fdp-write',       why: 'Simulate 3-stream FDP checkpoint writes live in 3D' },
      { app: 'iopath',    id: 'gc-std',          why: 'See why unisolated checkpoint writes hit WAF 2.50' },
      { app: 'speclab',   id: 'nvme-07',         why: 'Inspect NVMe 2.4 FDP Reclaim Units & LID 22h spec' }
    ],
    'aistack:ai-vllm-serving-path': [
      { app: 'archstack', id: 'memory-hierarchy', why: 'Compare SRAM, HBM, DDR5/CXL, HBF & eSSD bandwidths' },
      { app: 'speclab',   id: 'hbf-01',           why: 'Inspect OCP HBF v0.7.0 AI memory-tier specification' },
      { app: 'iopath',    id: 'gds-read',         why: 'Watch GPUDirect Storage DMA straight into GPU HBM' }
    ],
    'aistack:ai-cuda-pytorch-cluster': [
      { app: 'archstack', id: 'gpu-internals',    why: 'Zoom inside GPU Tensor Cores & warp schedulers' },
      { app: 'archstack', id: 'nic-dpu-fabric',   why: 'Inspect NVLink/NVSwitch & 800G RoCEv2 RDMA fabrics' },
      { app: 'iopath',    id: 'gds-read',         why: 'Simulate cuFile P2P DMA bypassing host DRAM' }
    ],
    'aistack:ai-mlperf-observability': [
      { app: 'speclab',   id: 'ocp-03',           why: 'Inspect OCP Latency Monitor (FID C5h / LID C3h)' },
      { app: 'iopath',    id: 'telemetry',        why: 'Simulate a 112 ms tail-latency spike & telemetry latch' },
      { app: 'iopath',    id: 'gc-fdp',           why: 'See how FDP stabilizes steady-state storage benchmarks' }
    ],
    'aistack:ai-inference-prefill-decode': [
      { app: 'archstack', id: 'hbm-stack',        why: 'Why Decode is HBM bandwidth-bound (HBM3E/HBM4)' },
      { app: 'speclab',   id: 'hbf-08',           why: 'OCP HBF AI serving data placement & thermal ladder' },
      { app: 'iopath',    id: 'gds-read',         why: 'Trace KV/weight reads via GPUDirect Storage' }
    ],
    'aistack:ai-data-checkpoint-pipeline': [
      { app: 'iopath',    id: 'std-write',        why: 'Step through a PyTorch DCP checkpoint shard write' },
      { app: 'iopath',    id: 'plp-flush',        why: 'See how PLP capacitors protect mid-burst writes' },
      { app: 'archstack', id: 'nvme-zns-fdp-cs',  why: 'Compare ZNS & FDP for multi-TB checkpoint bursts' }
    ],
    'archstack:nvme-essd-onfi': [
      { app: 'ssd3d',     id: 'device',           why: 'Orbit and explode the physical 3D eSSD cutaway' },
      { app: 'iopath',    id: 'std-write',        why: 'Watch a live write cross FTL, DRAM & ONFI to NAND' },
      { app: 'speclab',   id: 'nvme-03',          why: 'Inspect NVMe 2.4 SQ/CQ rings & BAR0 doorbells' }
    ],
    'archstack:nvme-zns-fdp-cs': [
      { app: 'iopath',    id: 'fdp-write',        why: 'Simulate FDP DTYPE 02h 3-stream placement live' },
      { app: 'iopath',    id: 'zns-append',       why: 'Simulate ZNS Zone Append (7Dh) & Zone Reset (79h)' },
      { app: 'speclab',   id: 'nvme-07',          why: 'Read the normative NVMe 2.4 FDP specification' }
    ],
    'archstack:nvme-gpudirect-p2p': [
      { app: 'iopath',    id: 'gds-read',         why: 'Step through cuFileRead() P2P DMA to GPU HBM' },
      { app: 'aistack',   id: 'ai-cuda-pytorch-cluster', why: 'See how GDS fits into the 7-Layer AI cluster stack' },
      { app: 'speclab',   id: 'nvme-05',          why: 'Inspect PRP/SGL DMA pointer rules for P2P bars' }
    ],
    'archstack:hbf-stack': [
      { app: 'speclab',   id: 'hbf-01',           why: 'Open all 8 OCP HBF v0.7.0 specification cutaways' },
      { app: 'aistack',   id: 'ai-vllm-serving-path', why: 'See how HBF expands KV-Cache & MoE weight capacity' }
    ],
    'archstack:memory-hierarchy': [
      { app: 'aistack',   id: 'ai-vllm-serving-path', why: 'See 3-tier KV-Cache movement across this hierarchy' },
      { app: 'speclab',   id: 'hbf-01',               why: 'Deep dive into the OCP HBF memory tier' }
    ],
    'archstack:bmc-ocp-dcscm': [
      { app: 'ssd3d',     id: 'system',           why: 'Explore the 3D motherboard BMC ↔ eSSD NVMe-MI bus' },
      { app: 'speclab',   id: 'ocp-07',           why: 'Inspect OCP NVMe-MI (SMBus/I3C + MCTP) & VPD spec' },
      { app: 'iopath',    id: 'telemetry',        why: 'Watch BMC poll NVMe-MI during a tail-latency spike' }
    ],
    'speclab:nvme-03': [
      { app: 'iopath',    id: 'std-write',        why: 'Watch SQ1TDBL (1008h) & CQ1HDBL (100Ch) run live' },
      { app: 'archstack', id: 'nvme-essd-onfi',   why: 'See how queues fit inside the eSSD controller SoC' }
    ],
    'speclab:nvme-05': [
      { app: 'iopath',    id: 'std-write',        why: 'Step through a real 16 KiB PRP1 + PRP List DMA' },
      { app: 'archstack', id: 'pcie-fabric',      why: 'See PCIe TLP/FLIT transport carrying DMA reads' }
    ],
    'speclab:nvme-07': [
      { app: 'iopath',    id: 'fdp-write',        why: 'Watch 3 AI streams route to isolated RUHs live' },
      { app: 'iopath',    id: 'gc-fdp',           why: 'Compare WAF 1.00 (FDP) vs WAF 2.50 (Conventional)' },
      { app: 'aistack',   id: 'ai-checkpoint-storage-loop', why: 'See AI checkpoint bursts driving FDP adoption' }
    ],
    'speclab:hbf-01': [
      { app: 'archstack', id: 'hbf-stack',        why: 'View HBF in context of the full hardware architecture' },
      { app: 'aistack',   id: 'ai-vllm-serving-path', why: 'See LLM KV-Cache & MoE workloads motivating HBF' }
    ],
    'speclab:ocp-03': [
      { app: 'iopath',    id: 'telemetry',        why: 'Simulate a 112 ms read triggering LID C3h Bucket 3' },
      { app: 'aistack',   id: 'ai-mlperf-observability', why: 'Connect SSD tail latency to MLPerf p99/TTFT SLAs' }
    ],
    'speclab:ocp-06': [
      { app: 'iopath',    id: 'plp-flush',        why: 'Simulate mid-write power loss & hold-up flush' },
      { app: 'ssd3d',     id: 'device',           why: 'Inspect the physical tantalum PLP capacitor bank in 3D' }
    ],
    'speclab:ocp-07': [
      { app: 'ssd3d',     id: 'system',           why: 'Inspect the physical BMC ↔ eSSD SMBus/I3C OOB bus' },
      { app: 'iopath',    id: 'telemetry',        why: 'Watch an OOB MCTP / NVMe-MI health poll in action' }
    ],
    'speclab:fdp-01': [
      { app: 'iopath',    id: 'fdp-write',        why: 'Watch FDP 3-stream write packets cross Host, FTL & NAND live' },
      { app: 'archstack', id: 'nvme-zns-fdp-cs',  why: 'Compare FDP entity abstractions against ZNS & NVMe KV' }
    ],
    'speclab:fdp-02': [
      { app: 'iopath',    id: 'fdp-write',        why: 'Step through SQE CDW12.DTYPE=02h & CDW13.DSPEC PID decoding' },
      { app: 'iopath',    id: 'gc-fdp',           why: 'Observe GC skipping relocation under clean FDP isolation' }
    ],
    'speclab:fdp-03': [
      { app: 'iopath',    id: 'gc-fdp',           why: 'Inspect live LID 22h HBMW/MBMW counters during FDP GC' },
      { app: 'iopath',    id: 'telemetry',        why: 'Explore OCP fleet telemetry alongside FDP event logging' }
    ],
    'speclab:fdp-04': [
      { app: 'iopath',    id: 'gc-std',           why: 'Compare steady-state Conventional GC (WAF 2.50) step-by-step' },
      { app: 'iopath',    id: 'gc-fdp',           why: 'Verify zero-copy FDP GC (WAF 1.00) in 3D' },
      { app: 'aistack',   id: 'ai-checkpoint-storage-loop', why: 'See AI checkpoints driving 3.2x vs 1.0x SSD WAF' }
    ],
    'speclab:fdp-05': [
      { app: 'iopath',    id: 'fdp-write',        why: 'Trace io_uring_cmd SQE submission into an FDP NVMe controller' },
      { app: 'archstack', id: 'os-kernel',        why: 'Review Linux io_uring, VFS & blk-mq host layers' }
    ],
    'iopath:std-write': [
      { app: 'speclab',   id: 'nvme-03',          why: 'Check the NVMe 2.4 SQ/CQ & BAR0 doorbell spec' },
      { app: 'ssd3d',     id: 'device',           why: 'Inspect the 3D eSSD hardware executing this write' },
      { app: 'aistack',   id: 'ai-checkpoint-storage-loop', why: 'See the PyTorch DCP workload issuing this shard' }
    ],
    'iopath:fdp-write': [
      { app: 'speclab',   id: 'nvme-07',          why: 'Read the NVMe 2.4 FDP & LID 22h specification' },
      { app: 'archstack', id: 'nvme-zns-fdp-cs',  why: 'Compare FDP against ZNS & Computational Storage' },
      { app: 'aistack',   id: 'ai-checkpoint-storage-loop', why: 'See why multi-stream AI storage needs FDP' }
    ],
    'iopath:zns-append': [
      { app: 'archstack', id: 'nvme-zns-fdp-cs',  why: 'Architectural overview of ZNS vs FDP placement' },
      { app: 'speclab',   id: 'nvme-02',          why: 'See ZNS namespaces inside NVMe Subsystem Hierarchy' }
    ],
    'iopath:kv-cmd': [
      { app: 'speclab',   id: 'nvme-06',          why: 'Review NVMe Command Sets (NVM, ZNS & KV CSI 01h)' },
      { app: 'ssd3d',     id: 'device',           why: 'Inspect the controller SoC running native KV lookup' }
    ],
    'iopath:gc-std': [
      { app: 'iopath',    id: 'gc-fdp',           why: 'Compare directly with FDP WAF 1.00 zero-copy GC' },
      { app: 'speclab',   id: 'ocp-02',           why: 'See OCP LID C0h Physical Media Units Written (WAF)' }
    ],
    'iopath:gc-fdp': [
      { app: 'speclab',   id: 'nvme-07',          why: 'Inspect FDP Reclaim Groups & HBMW/MBMW counters' },
      { app: 'aistack',   id: 'ai-checkpoint-storage-loop', why: 'See how FDP protects AI checkpoint burst QoS' }
    ],
    'iopath:gds-read': [
      { app: 'archstack', id: 'nvme-gpudirect-p2p', why: 'See the full PCIe P2P DMA & CMB/PMR topology' },
      { app: 'aistack',   id: 'ai-cuda-pytorch-cluster', why: 'See GDS inside the Layer 2 CUDA/NCCL stack' }
    ],
    'iopath:plp-flush': [
      { app: 'ssd3d',     id: 'device',           why: 'Trigger the 3D WebGL PLP capacitor flush view' },
      { app: 'speclab',   id: 'ocp-06',           why: 'Read OCP DSSD v2.7 PLP (FID C6h / PLP-1) rules' }
    ],
    'iopath:telemetry': [
      { app: 'speclab',   id: 'ocp-03',           why: 'Inspect Latency Monitor LID C3h & FID C5h layout' },
      { app: 'speclab',   id: 'ocp-07',           why: 'Read the NVMe-MI OOB over MCTP/SMBus/I3C spec' },
      { app: 'ssd3d',     id: 'system',           why: 'Inspect the physical BMC & SMBus traces in 3D' }
    ],
    'ssd3d:device': [
      { app: 'iopath',    id: 'plp-flush',        why: 'Simulate a live PLP emergency flush step by step' },
      { app: 'archstack', id: 'nvme-essd-onfi',   why: 'Study the annotated eSSD & ONFI block cutaway' },
      { app: 'speclab',   id: 'ocp-01',           why: 'Check OCP EDSFF E1.S / E3.S / U.2 hardware profiles' }
    ],
    'ssd3d:system': [
      { app: 'speclab',   id: 'ocp-07',           why: 'Read the NVMe-MI over MCTP/SMBus/I3C specification' },
      { app: 'iopath',    id: 'telemetry',        why: 'Watch BMC poll NVMe-MI during a live latency spike' },
      { app: 'archstack', id: 'bmc-ocp-dcscm',    why: 'Study the OCP DC-SCM 2.0 & OpenBMC architecture' }
    ]
  };

  global.SUITE_META = {
    baseUrls: BASE,
    pillars: PILLARS,
    primers: PRIMERS,
    journeys: JOURNEYS,
    continueLinks: CONTINUE_LINKS
  };
})(typeof window !== 'undefined' ? window : globalThis);
