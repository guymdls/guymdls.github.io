/* ==========================================================================
   ArchStack — Compute, Memory & NVMe Systems Explorer (2026)
   Classic browser script (no ES module syntax) for zero-build HTTP & file://
   ========================================================================== */

window.ATLAS_DATA = {
  meta: {
    title: "ArchStack",
    subtitle: "Compute, Memory & NVMe Systems Explorer",
    edition: "23 interactive plates · L1–L4"
  },

  tracks: [
    { id: 'all',          label: 'All Architecture',              short: 'All',          count: 23, accent: '#0F172A', primerId: 'suite-overview' },
    { id: 'classic',      label: 'Classic Computer Architecture', short: 'Classic Arch', count: 7,  accent: '#2563EB', primerId: 'arch-classic' },
    { id: 'ai-hw',        label: 'Data-Center & AI Hardware',     short: 'AI & DC HW',   count: 9,  accent: '#0D9488', primerId: 'arch-ai-hw' },
    { id: 'nvme-storage', label: 'NVMe Storage & Topologies',     short: 'NVMe Storage', count: 7,  accent: '#4F46E5', primerId: 'arch-nvme-storage' }
  ],

  layers: [
    {
      id: 'high-level',
      code: 'L1',
      name: 'High-Level Architecture',
      shortName: 'High-Level',
      description: 'Rack-scale Open Compute systems, full server motherboard topology, and the vertical software-to-silicon abstraction stack.',
      color: '#2563EB'
    },
    {
      id: 'lower-level',
      code: 'L2',
      name: 'Lower-Level Subsystems, Protocols & Management',
      shortName: 'Lower-Level',
      description: 'High-speed interconnect buses (PCIe, CXL), tiered memory hierarchies, out-of-band management (BMC/OCP DC-SCM), trusted hardware security (TCG), and accelerator/RDMA fabrics.',
      color: '#D97706'
    },
    {
      id: 'per-module',
      code: 'L3',
      name: 'Per-Module Internals',
      shortName: 'Per-Module Internals',
      description: 'Silicon-level microarchitecture cutaways of CPUs, MMU/TLB, GPUs, 3D-stacked HBM, DDR5 DRAM, High Bandwidth Flash (HBF), NVMe eSSD with ONFI, and OS Kernel submodules.',
      color: '#0D9488'
    }
  ],

  fields: [
    'Computer Architecture',
    'Operating Systems',
    'Memory Systems',
    'Storage Systems',
    'High-Speed Interconnects',
    'Semiconductor Packaging & VLSI',
    'Parallel & AI Computing',
    'Hardware Security & Cryptography',
    'Embedded Systems & Firmware',
    'Data Center Infrastructure',
    'High-Performance Networking',
    'Systems Software'
  ],

  signalPaths: [
    {
      id: 'all',
      name: 'Full System Overview',
      description: 'All 4 strata active: High-Level Systems → Interconnects & Mgmt → Hardware & OS Internals → NVMe Topologies',
      entities: []
    },
    {
      id: 'accelerator-datapath',
      name: 'Accelerator & Storage Data Path',
      description: 'Model weights stream from NVMe eSSD (ONFI) & 3D HBF over PCIe/CXL/UCIe into GPU Tensor Cores & HBM3E',
      entities: ['nvme-essd-onfi', 'nvme-gpudirect-p2p', 'pcie-fabric', 'hbf-stack', 'cxl-pooling', 'gpu-internals', 'hbm-stack', 'nic-dpu-fabric']
    },
    {
      id: 'virtual-memory',
      name: 'Virtual Memory & TLB Miss',
      description: 'User process virtual address → OS Kernel VMM → CPU MMU/TLB → Hardware Page Table Walk in DDR5 DRAM',
      entities: ['fullstack-os-hw', 'os-kernel', 'cpu-internals', 'mmu-tlb', 'dram-dimm']
    },
    {
      id: 'cxl-pool',
      name: 'CXL 3.1 Coherent Memory Pool',
      description: 'Host CPU caches remote disaggregated DDR5 transparently via CXL.mem & CXL.cache over PCIe 6.0 PHY',
      entities: ['server-motherboard', 'cpu-internals', 'cxl-pooling', 'pcie-fabric', 'memory-hierarchy', 'dram-dimm']
    },
    {
      id: 'oob-security',
      name: 'Zero-Trust Boot & Telemetry',
      description: 'OCP DC-SCM BMC (OpenBMC/Redfish) + TCG Hardware Root of Trust/TPM 2.0 verify firmware before host boot',
      entities: ['ocp-rack', 'bmc-ocp-dcscm', 'tcg-security', 'server-motherboard']
    }
  ],

  entities: [
    /* ======================================================================
       LAYER 1 — HIGH-LEVEL ARCHITECTURE (01–03)
       ====================================================================== */
    {
      id: 'ocp-rack',
      track: 'ai-hw',
      layer: 'high-level',
      number: '01',
      acronym: 'OCP',
      title: 'Open Compute Project (OCP) Data Center Rack & Chassis',
      subtitle: 'Open Rack v3 (ORv3), 48V DC Busbars, Blind-Mate Liquid Cooling & Modular Sleds',
      aliases: [
        'OCP', 'Open Compute Project', 'ORv3', 'Open Rack v3', 'ORv3 HPR',
        '48V busbar', 'liquid cooling', 'blind-mate', 'JBOD', 'rack scale',
        'OCP NIC 3.0', 'DC-SCM', 'power shelf', 'BBU'
      ],
      imagePath: 'assets/images/01-ocp-rack.png',
      accentColor: '#2563EB',
      whatItDoes: 'Open Compute Project (OCP) Open Rack v3 (ORv3) replaces proprietary 19-inch AC servers with a standardized 21-inch (48 mm OpenU pitch) rack-scale architecture built for hyperscale efficiency and AI density. By centralizing AC-to-48V DC power conversion in shared power shelves feeding rear vertical copper busbars—and integrating blind-mate direct-to-chip liquid cooling manifolds—ORv3 eliminates redundant per-node power supplies and removes up to 132 kW+ of heat per rack. Standardized mechanical interfaces for compute/GPU sleds, E3.S NVMe JBOD trays, top-of-rack switches, OCP NIC 3.0 cages, and DC-SCM 2.0 security modules enable rapid tool-less front serviceability across multi-vendor fleets.',
      example: 'A 120 kW ORv3 High Power Rack (HPR) housing 8 liquid-cooled 8-GPU compute sleds (64 accelerators total) draws 2,400 A across dual 50 V DC rear busbars sourced by four 33 kW Power Shelves and a 48V lithium-ion Battery Backup Unit (BBU) shelf at 97.5% conversion efficiency. Direct-to-chip cold plates pull 1,200 W per GPU using 35°C facility coolant circulating at 110 L/min through rack-side manifolds. When a technician hot-swaps a degraded compute sled from the cold aisle, blind-mate drip-free Universal Quick Disconnect (UQD) couplings seal automatically while the remaining 7 sleds sustain uninterrupted distributed training.',
      fields: [
        'Data Center Infrastructure',
        'Computer Architecture',
        'High-Performance Networking',
        'Embedded Systems & Firmware'
      ],
      specs: [
        { label: 'Rack Standard & Power', value: 'ORv3 / HPR · 48V (50V) DC Busbar · 30–132 kW+' },
        { label: 'Thermal Architecture', value: 'Blind-Mate UQD Direct Liquid Cooling (32–45°C)' },
        { label: 'Chassis Pitch & Width', value: '21-inch Open Rack · 44 OU (48 mm per OpenU)' },
        { label: 'Modular Interfaces', value: 'OCP NIC 3.0 · DC-SCM 2.0 · E3.S JBOD · ToR 51.2T' }
      ],
      submodules: [
        {
          name: '48V DC Power Shelf & Busbar',
          role: 'Centralized >97% efficient rectifiers and 48V BBU feeding tool-less blind-mate rear busbar clips',
          color: '#2563EB'
        },
        {
          name: 'Blind-Mate Liquid Cooling Manifold',
          role: 'Vertical supply/return stainless manifolds with drip-free UQD couplings serving GPU & CPU cold plates',
          color: '#0284C7'
        },
        {
          name: 'Modular Compute & GPU Sleds',
          role: 'Front-serviceable 1OU–2OU CPU and 8-GPU OAM/UBB accelerator trays with zero rear cabling',
          color: '#1D4ED8'
        },
        {
          name: 'NVMe Storage JBOD & ToR Switch',
          role: 'High-density E3.S flash shelves paired with 51.2 Tbps 800G Ethernet/InfiniBand Top-of-Rack fabric',
          color: '#3B82F6'
        },
        {
          name: 'OCP NIC 3.0 & DC-SCM Control Plane',
          role: 'Front-accessible standardized network cages and decoupled BMC/RoT management cards across every sled',
          color: '#6366F1'
        }
      ],
      connections: [
        { targetId: 'server-motherboard', relation: 'Houses modular Host Processor Mainboards (HPMs) inside hot-swappable ORv3 sleds' },
        { targetId: 'bmc-ocp-dcscm', relation: 'Standardizes out-of-band rack telemetry and power capping via OCP DC-SCM 2.0 & Rack Manager' },
        { targetId: 'nic-dpu-fabric', relation: 'Routes 400G/800G front-panel OCP NIC 3.0 ports to the Top-of-Rack switch and NVLink backplane' },
        { targetId: 'tcg-security', relation: 'Enforces fleet-wide zero-trust hardware attestation across every rack sled before production admission' }
      ]
    },

    {
      id: 'server-motherboard',
      track: 'classic',
      layer: 'high-level',
      number: '02',
      acronym: 'HPM / SYS',
      title: 'Server Motherboard & Node System Topology',
      subtitle: 'DC-MHS Host Processor Mainboard, Dual-Socket Coherent Fabric, DDR5 & OAM/SXM Interconnects',
      aliases: [
        'HPM', 'Host Processor Mainboard', 'DC-MHS', 'motherboard', 'system board',
        'dual socket', 'UPI', 'xGMI', 'VRM', 'OAM', 'SXM', 'UBB', 'backplane',
        'server node', 'E3.S', 'U.2'
      ],
      imagePath: 'assets/images/02-server-motherboard.png',
      accentColor: '#1D4ED8',
      whatItDoes: 'The Host Processor Mainboard (HPM)—increasingly standardized under OCP DC-MHS (Data Center Modular Hardware System)—is the high-layer-count PCB substrate that unifies compute sockets, volatile memory channels, accelerator baseboards, storage backplanes, and power delivery into a coherent server node. Dual-socket CPUs maintain cache-coherent shared memory across ultra-high-speed socket-to-socket fabrics (Intel UPI 2.0 or AMD xGMI3) while fanning out 128–160 PCIe 6.0 / CXL 3.1 lanes to switches, GPUs, SmartNICs, and NVMe bays. Multi-phase digital VRMs step 48V/12V bus input down to sub-volt, 600+ amp processor rails with microsecond transient response.',
      example: 'On a dual-socket DC-MHS M-FLW HPM populated with two 192-core CPUs and 24× 128 GB DDR5-6400 RDIMMs (3 TB total), Core 42 on Socket 0 misses its local L3 cache and pulls a 64-byte line from Socket 1\'s memory controller over four x16 xGMI3 links (36 GT/s) in ~138 ns. Concurrently, PCIe Gen5/6 switch lanes bridge to an 8-GPU OAM Universal Baseboard (UBB), eight front-panel 400G OCP NIC 3.0 ports, and 16 E3.S NVMe drives via low-loss MCIO cabling while a 20-phase 48V-to-0.85V VRM sustains 500 W per socket.',
      fields: [
        'Computer Architecture',
        'Data Center Infrastructure',
        'High-Speed Interconnects',
        'Memory Systems'
      ],
      specs: [
        { label: 'Socket Interconnect', value: 'Dual-Socket UPI 2.0 / xGMI3 (32–36 GT/s Coherent)' },
        { label: 'Memory Topology', value: '24× DDR5 RDIMM Channels (12/Socket · up to 6 TB)' },
        { label: 'High-Speed I/O', value: '128–160× PCIe 5.0/6.0 & CXL 3.1 Lanes via MCIO' },
        { label: 'Power Delivery', value: 'Multi-Phase Digital VRMs (48V/12V → 0.85V @ >600 A)' }
      ],
      submodules: [
        {
          name: 'Dual CPU Sockets & Coherent Bridge',
          role: 'LGA sockets linked by 3–4 x16 cache-coherent UPI/xGMI fabrics for NUMA shared-memory execution',
          color: '#1D4ED8'
        },
        {
          name: '24-Channel DDR5 DIMM Banks',
          role: 'Length-matched PCB trace routing for 12 independent DDR5 channels per socket at 6,400–8,800 MT/s',
          color: '#0D9488'
        },
        {
          name: 'PCIe 6.0 / CXL Switch & OAM Bridge',
          role: 'Low-loss Megtron-7/8 PCB traces, retimers, and MCIO cables feeding GPU UBB trays and CXL expanders',
          color: '#D97706'
        },
        {
          name: 'NVMe E3.S Backplane & OCP NIC 3.0',
          role: 'Hot-swap EDSFF E3.S/U.2 storage cages and front-panel 400G/800G network mezzanine slots',
          color: '#2563EB'
        },
        {
          name: 'Multi-Phase VRM & DC-SCM Slot',
          role: 'High-current DrMOS voltage regulators paired with the 168-pin DC-SCI connector for BMC & RoT',
          color: '#7C3AED'
        }
      ],
      connections: [
        { targetId: 'cpu-internals', relation: 'Seats dual multi-core chiplet CPUs and routes their memory, coherent, and I/O pins' },
        { targetId: 'pcie-fabric', relation: 'Distributes Root Complex lanes across switches, retimers, MCIO cables, and expansion slots' },
        { targetId: 'dram-dimm', relation: 'Hosts up to 24 DDR5 RDIMM/MRDIMM modules across symmetric dual-socket memory channels' },
        { targetId: 'bmc-ocp-dcscm', relation: 'Connects to the modular DC-SCM 2.0 card via DC-SCI and LTPI for out-of-band power & telemetry' }
      ]
    },

    {
      id: 'fullstack-os-hw',
      track: 'classic',
      layer: 'high-level',
      number: '03',
      acronym: 'STACK',
      title: 'Hardware-to-OS Full Computing Stack',
      subtitle: 'Vertical Abstraction from AI Runtimes & OS Kernel through Firmware & Protocols to Silicon',
      aliases: [
        'full stack', 'abstraction stack', 'syscall', 'ABI', 'UEFI', 'ACPI',
        'PyTorch', 'CUDA', 'SPDK', 'DPDK', 'kernel bypass', 'computing stack',
        'software to silicon'
      ],
      imagePath: 'assets/images/03-fullstack-os-hw.png',
      accentColor: '#059669',
      whatItDoes: 'Modern desktop and data center machines operate as a disciplined six-stratum vertical stack translating high-level application intent into physical voltage transitions across billions of transistors. User-space runtimes (PyTorch, CUDA, databases) cross the System Call / ABI boundary into the OS Kernel for protected scheduling, virtual memory, and I/O—or engage kernel-bypass queues (SPDK, io_uring, RDMA) for sub-microsecond paths—while UEFI/ACPI/BMC firmware initializes and attests physical hardware. Standardized wire protocols (PCIe 6.0, CXL 3.1, NVMe 2.x, ONFI 6.0) decouple software evolution from underlying CMOS, 1T1C DRAM, and 3D NAND silicon.',
      example: 'When a PyTorch inference worker loads a 64 MB weight shard and executes a matrix multiply, `io_uring` submits an asynchronous read that crosses the Linux VFS and `blk-mq` NVMe driver (or bypasses the kernel via SPDK/GPUDirect Storage), triggering PCIe Gen5 DMA from ONFI 5.2 flash channels straight into pinned memory in 4.6 ms. Next, the CUDA user-mode runtime writes a command packet into a mapped ring buffer and rings a GPU MMIO doorbell over PCIe without a kernel trap, launching 160 SMs that complete the FP8 GEMM kernel in 380 µs.',
      fields: [
        'Systems Software',
        'Operating Systems',
        'Computer Architecture',
        'Embedded Systems & Firmware'
      ],
      specs: [
        { label: 'User/Kernel Crossing', value: 'SYSCALL ~45–90 ns · Kernel-Bypass Doorbell ~150 ns' },
        { label: 'Firmware Handoff', value: 'RoT → UEFI / Coreboot → ACPI/SMBIOS → OS Boot' },
        { label: 'Transport Protocols', value: 'PCIe 6.0 · CXL 3.1 · NVMe 2.x · RoCEv2 · ONFI 6.0' },
        { label: 'Silicon Substrates', value: '2–3 nm GAAFET Logic · 3D HBM/HBF · 1T1C DDR5' }
      ],
      submodules: [
        {
          name: 'User-Space Apps & AI Runtimes',
          role: 'Ring 3 / EL0 workloads including PyTorch, CUDA/ROCm, JVM, databases, and SPDK/DPDK fast-path engines',
          color: '#059669'
        },
        {
          name: 'Syscall, ABI & User-Queue Boundary',
          role: 'POSIX system calls, IOCTLs, io_uring shared rings, and VFIO/CUDA direct user-space doorbell mappings',
          color: '#10B981'
        },
        {
          name: 'OS Kernel & Device Drivers',
          role: 'Ring 0 / EL1 EEVDF scheduler, Virtual Memory Manager, VFS, multi-queue block/net stacks, and GPU/CXL drivers',
          color: '#0D9488'
        },
        {
          name: 'Firmware & Out-of-Band Control Plane',
          role: 'Hardware RoT, UEFI/ACPI discovery tables, microcode patches, and independent OpenBMC management',
          color: '#7C3AED'
        },
        {
          name: 'Buses, Protocols & Physical Silicon',
          role: 'PCIe/CXL/NVMe/ONFI wire protocols driving CPU/GPU pipelines, MMU/TLB CAMs, HBM stacks, and NAND arrays',
          color: '#2563EB'
        }
      ],
      connections: [
        { targetId: 'os-kernel', relation: 'Implements the core Ring 0 / EL1 virtualization, scheduling, VMM, and I/O orchestration layer' },
        { targetId: 'bmc-ocp-dcscm', relation: 'Provides the out-of-band firmware and telemetry control plane beneath the host OS' },
        { targetId: 'pcie-fabric', relation: 'Carries hardware protocol transactions between OS drivers and peripheral silicon' },
        { targetId: 'cpu-internals', relation: 'Executes compiled machine instructions and privilege transitions in physical processor pipelines' }
      ]
    },

    /* ======================================================================
       LAYER 2 — LOWER-LEVEL SUBSYSTEMS, PROTOCOLS & MANAGEMENT (04–09)
       ====================================================================== */
    {
      id: 'pcie-fabric',
      track: 'classic',
      layer: 'lower-level',
      number: '04',
      acronym: 'PCIe',
      title: 'PCIe 6.0 High-Speed Serial Interconnect Fabric',
      subtitle: '64 GT/s PAM4 Signaling, 256B FLIT Mode, Lightweight FEC, Switches, Retimers & IOMMU DMA',
      aliases: [
        'PCIe', 'PCIe 6.0', 'PCI Express', 'PAM4', 'FLIT', 'Root Complex',
        'retimer', 'PCIe switch', 'DMA', 'IOMMU', 'TLP', 'SerDes', 'FEC'
      ],
      imagePath: 'assets/images/04-pcie-fabric.png',
      accentColor: '#D97706',
      whatItDoes: 'Peripheral Component Interconnect Express (PCIe) is the ubiquitous high-speed point-to-point serial fabric connecting CPUs to GPUs, NVMe SSDs, SmartNICs, and CXL expanders across desktops and hyperscale servers. PCIe 6.0 doubles link rate to 64 GT/s per lane using PAM4 (4-level Pulse Amplitude Modulation, 2 bits per symbol) to deliver 128 GB/s unidirectional (256 GB/s bidirectional) on a x16 slot, while shifting to fixed 256-byte FLIT (Flow Control Unit) packets protected by low-latency Forward Error Correction (FEC) and 64-bit CRC. Active PCIe Switches expand fan-out, Retimers (<12 ns) regenerate signal eye margins across long chassis traces, and IOMMUs translate and isolate endpoint DMA writes.',
      example: 'An 800 GbE SmartNIC executes a 4 KB bus-mastering DMA write into host memory across a PCIe 6.0 x16 link (128 GB/s per direction): the Transaction Layer packs 16 fixed 256-byte FLITs carrying Memory Write TLPs, encodes 2 bits/UI PAM4 across 16 differential pairs through a 9 ns retimer and PCIe switch, verifies lightweight 3-way interleaved FEC + CRC at the Data Link Layer without replay, passes IOMMU IOVA-to-PA translation at the Root Complex, and injects the lines straight into CPU L3 cache via DDIO in ~680 ns.',
      fields: [
        'High-Speed Interconnects',
        'Computer Architecture',
        'High-Performance Networking',
        'Semiconductor Packaging & VLSI'
      ],
      specs: [
        { label: 'Signaling & Line Rate', value: '64 GT/s/lane PAM4 · 128 GB/s Uni / 256 GB/s Bi (x16)' },
        { label: 'Packet & Error Control', value: 'Fixed 256-Byte FLIT Mode · 1-Cycle FEC + 64-bit CRC' },
        { label: 'Fabric Reach & Latency', value: 'PCIe Switches + <12 ns PAM4 Retimers · L0p Scaling' },
        { label: 'Memory Isolation', value: 'Bus-Mastering DMA + IOMMU (VT-d / AMD-Vi) + IDE Crypto' }
      ],
      submodules: [
        {
          name: 'CPU Root Complex & IOMMU',
          role: 'Host bridge generating configuration/MMIO transactions and translating endpoint DMA IOVAs with page-level isolation',
          color: '#D97706'
        },
        {
          name: 'Transaction Layer (256B FLIT / TLP)',
          role: 'Credit-based flow control packing Memory Read/Write, Completion, and Atomic TLPs into fixed 256-byte FLITs',
          color: '#EA580C'
        },
        {
          name: 'Data Link Layer (FEC, CRC & Retry)',
          role: 'Low-latency 3-way interleaved FEC, 64-bit CRC verification, and ACK/NAK replay buffers ensuring zero-loss delivery',
          color: '#F59E0B'
        },
        {
          name: 'Physical Layer (64 GT/s PAM4 SerDes)',
          role: 'LTSSM link training, TX/RX FFE/DFE equalization, Gray coding, and dynamic L0p lane-width power scaling',
          color: '#B45309'
        },
        {
          name: 'PCIe Switch & Active Retimers',
          role: 'Non-blocking multi-port packet crossbar for peer-to-peer DMA and <12 ns clock-data recovery retimers for long traces',
          color: '#CA8A04'
        }
      ],
      connections: [
        { targetId: 'cxl-pooling', relation: 'Provides the physical 64 GT/s PAM4 electrical layer and 256B FLIT framing leveraged by CXL 3.1' },
        { targetId: 'gpu-internals', relation: 'Connects host CPUs to GPU DMA/Copy Engines and peer-to-peer accelerator domains' },
        { targetId: 'nvme-essd-onfi', relation: 'Transports NVMe 2.x Submission/Completion Queue DMAs and MSI-X interrupts over x4/x8 lanes' },
        { targetId: 'mmu-tlb', relation: 'Uses IOMMU I/O page tables and IOTLBs to sandbox peripheral DMA into authorized physical frames' }
      ]
    },

    {
      id: 'cxl-pooling',
      track: 'ai-hw',
      layer: 'lower-level',
      number: '05',
      acronym: 'CXL',
      title: 'Compute Express Link (CXL 3.1) Coherent Memory Pooling',
      subtitle: 'CXL.io, CXL.cache & CXL.mem Multiplexing, Type 1/2/3 Devices & Multi-Host Dynamic Capacity',
      aliases: [
        'CXL', 'CXL 3.1', 'Compute Express Link', 'CXL.mem', 'CXL.cache', 'CXL.io',
        'memory pooling', 'Type 3', 'DCD', 'Dynamic Capacity Device', 'disaggregated memory',
        'PBR', 'Back-Invalidation'
      ],
      imagePath: 'assets/images/05-cxl-pooling.png',
      accentColor: '#EA580C',
      whatItDoes: 'Compute Express Link (CXL 3.1) is an open, cache-coherent interconnect multiplexed over the PCIe 6.0 electrical PHY (64 GT/s) that breaks the fixed memory-per-CPU wall in modern data centers. By layering three sub-protocols—CXL.io for discovery/DMA, CXL.cache for device caching of host memory, and CXL.mem for direct CPU load/store access to device-attached memory—CXL unifies SmartNICs (Type 1), GPUs/accelerators (Type 2), and Memory Expanders (Type 3) into a single coherent address space. CXL 3.1 adds Port-Based Routing (PBR) switching, Back-Invalidation peer coherence, and Dynamic Capacity Devices (DCD) so multiple servers share a rack-scale DRAM pool on demand, reclaiming 25–40% of historically stranded cloud memory.',
      example: 'A 16-host cloud analytics cluster attaches to an 8 TB CXL 3.1 Type-3 Memory Pool appliance through a low-latency PBR CXL switch. When an in-memory graph database on Host 4 surges from 512 GB to 1.5 TB, the CXL Fabric Manager dynamically assigns 1 TB of DCD memory extents in <15 ms without rebooting; Host 4\'s CPU transparently issues normal cache-line loads over CXL.mem x8 (64 GB/s) at ~215 ns unloaded latency, while CXL Back-Invalidation keeps shared read-mostly feature tables coherent across neighboring nodes.',
      fields: [
        'High-Speed Interconnects',
        'Memory Systems',
        'Computer Architecture',
        'Data Center Infrastructure'
      ],
      specs: [
        { label: 'Protocol Suite', value: 'CXL.io + CXL.cache + CXL.mem over PCIe 6.0 PHY' },
        { label: 'Bandwidth & Latency', value: '64 GB/s (x8) / 128 GB/s (x16) · ~180–250 ns Load-to-Use' },
        { label: 'Device Taxonomy', value: 'Type 1 (SmartNIC) · Type 2 (XPU) · Type 3 (Mem Pool)' },
        { label: 'CXL 3.1 Fabric Features', value: 'PBR Multi-Level Switching · Back-Invalidation · DCD' }
      ],
      submodules: [
        {
          name: 'ARB/MUX over PCIe 6.0 PHY',
          role: 'Arbitrates CXL.io, CXL.cache, and CXL.mem into shared 256-byte FLITs across 64 GT/s PAM4 lanes',
          color: '#EA580C'
        },
        {
          name: 'CXL.mem Host-Managed Engine',
          role: 'Exposes remote Type 3 DRAM/HBF capacity as standard NUMA cacheable physical memory via CPU load/store',
          color: '#D97706'
        },
        {
          name: 'CXL.cache & Back-Invalidation',
          role: 'Enables Type 1/2 accelerators to cache host memory coherently with hardware snoop & peer invalidation',
          color: '#F97316'
        },
        {
          name: 'PBR CXL Switch & Fabric Manager',
          role: 'Port-Based Routing crossbar interconnecting up to dozens of hosts and pooled memory appliances rack-wide',
          color: '#C2410C'
        },
        {
          name: 'Dynamic Capacity Device (DCD) Controller',
          role: 'Hot-adds and reclaims fine-grained memory extents (e.g., 256 MB chunks) across multi-tenant hosts on demand',
          color: '#9A3412'
        }
      ],
      connections: [
        { targetId: 'pcie-fabric', relation: 'Shares the underlying PCIe 6.0 electrical SerDes, 256B FLIT PHY, and CXL.io enumeration layer' },
        { targetId: 'memory-hierarchy', relation: 'Forms the disaggregated rack-pooled memory tier bridging local DDR5 DRAM and persistent HBF/NVMe' },
        { targetId: 'dram-dimm', relation: 'Pools remote DDR5 RDIMMs inside Type 3 memory expander chassis to eliminate stranded host capacity' },
        { targetId: 'cpu-internals', relation: 'Extends the CPU coherent mesh directory and NUMA memory map transparently across CXL Root Ports' }
      ]
    },

    {
      id: 'memory-hierarchy',
      track: 'ai-hw',
      layer: 'lower-level',
      number: '06',
      acronym: 'MEM TIERS',
      title: 'Memory & Storage Hierarchy (SRAM → HBM → DRAM → HBF → eSSD)',
      subtitle: 'Six-Tier Latency, Bandwidth & Capacity Continuum Bridging 0.5 ns Registers to 100 TB Flash',
      aliases: [
        'memory hierarchy', 'SRAM', 'cache hierarchy', 'memory tiers', 'latency pyramid',
        'storage tiering', 'HBM vs DRAM', 'HBF tier', 'KV cache tiering', 'locality'
      ],
      imagePath: 'assets/images/06-memory-hierarchy.png',
      accentColor: '#0D9488',
      whatItDoes: 'Because no single memory technology simultaneously achieves sub-nanosecond latency, multi-terabyte-per-second bandwidth, non-volatility, and terabyte-scale affordability, every computer organizes data into a strict hierarchy exploiting temporal and spatial locality. In 2026 AI and cloud architectures, this continuum spans six distinct tiers: on-die Registers/SRAM (~0.5–15 ns, tens of TB/s), 3D-stacked HBM (~100 ns, >1.2 TB/s per stack), local DDR5 DRAM (~80 ns, TBs), CXL 3.1 pooled DRAM (~200 ns, tens of TBs), High Bandwidth Flash HBF (~20 µs, 0.4–3.0 TB/s read, 512 GB/stack), and NVMe eSSD (~15–50 µs, 15–122 TB/drive). Intelligent hardware prefetchers, OS page caches, and AI KV-cache schedulers continually promote hot working sets upward to keep compute units saturated.',
      example: 'During a 128K-token Frontier LLM inference session, active attention matrix tiles reside in 256 KB per-SM SRAM (~25 TB/s aggregate), hot model weights and active KV-cache blocks sit in 192 GB of HBM3E (8 TB/s), inactive multi-turn user KV caches spill into 2 TB of local DDR5 and CXL-pooled DRAM (~200 ns), cold Mixture-of-Experts weights stream on demand from 4 TB of co-packaged 3D HBF (1.6 TB/s burst), and full multi-terabyte checkpoints persist on 122 TB NVMe Gen5 eSSDs.',
      fields: [
        'Memory Systems',
        'Computer Architecture',
        'Storage Systems',
        'Parallel & AI Computing'
      ],
      specs: [
        { label: 'On-Die SRAM / L1–L3', value: '0.5–15 ns · 10–30+ TB/s · KB to 512 MB/chip' },
        { label: 'HBM3E / HBM4 & DDR5', value: 'HBM ~100 ns (1.2–2 TB/s/stack) · DDR5 ~80 ns (TBs)' },
        { label: 'CXL Pool & 3D HBF', value: 'CXL ~200 ns · HBF 0.4–3.0 TB/s Read (512 GB/stack)' },
        { label: 'NVMe Gen5/6 eSSD', value: '10–50 µs Latency · 14–28 GB/s · 15–122 TB/drive' }
      ],
      submodules: [
        {
          name: 'Tier 0–1: Registers & L1/L2/L3 SRAM',
          role: '6T CMOS static latches embedded in CPU/GPU silicon delivering single-cycle operands and coherent LLC hits',
          color: '#0D9488'
        },
        {
          name: 'Tier 2: 3D-Stacked HBM3E / HBM4',
          role: 'Co-packaged interposer DRAM stacks feeding GPU Tensor Cores at multi-terabyte/s bandwidth',
          color: '#0F766E'
        },
        {
          name: 'Tier 3: Local DDR5 & CXL 3.1 Pooled DRAM',
          role: 'Byte-addressable multi-terabyte volatile main memory and rack-shared coherent expansion pools',
          color: '#14B8A6'
        },
        {
          name: 'Tier 4: High Bandwidth Flash (3D HBF)',
          role: 'TSV-stacked non-volatile NAND memory tier delivering 8×–16× HBM capacity for frozen AI weights & KV caches',
          color: '#EA580C'
        },
        {
          name: 'Tier 5: NVMe Enterprise SSDs (eSSD)',
          role: 'Block-addressable PCIe Gen5/6 flash drives providing durable petabyte-scale data lakes and checkpoints',
          color: '#DC2626'
        }
      ],
      connections: [
        { targetId: 'hbm-stack', relation: 'Anchors the ultra-high-bandwidth volatile accelerator tier directly adjacent to GPU compute silicon' },
        { targetId: 'dram-dimm', relation: 'Supplies the primary byte-addressable main memory tier for OS kernels and host workloads' },
        { targetId: 'hbf-stack', relation: 'Introduces the 2026 non-volatile high-bandwidth flash tier bridging DRAM/HBM and block SSDs' },
        { targetId: 'nvme-essd-onfi', relation: 'Provides the durable, high-capacity persistent enterprise storage foundation at the base of the stack' }
      ]
    },

    {
      id: 'bmc-ocp-dcscm',
      track: 'ai-hw',
      layer: 'lower-level',
      number: '07',
      acronym: 'BMC / DC-SCM',
      title: 'Baseboard Management Controller & OCP DC-SCM 2.0',
      subtitle: 'Out-of-Band ARM SoC, DC-SCI/LTPI Modular Card, OpenBMC Linux & DMTF Redfish REST Control Plane',
      aliases: [
        'BMC', 'Baseboard Management Controller', 'OCP DC-SCM', 'DC-SCM 2.0', 'DC-SCI',
        'LTPI', 'OpenBMC', 'Redfish', 'AST2600', 'AST2700', 'out-of-band', 'OOB',
        'KVM-over-IP', 'MCTP', 'I3C', 'IPMI'
      ],
      imagePath: 'assets/images/07-bmc-ocp-dcscm.png',
      accentColor: '#7C3AED',
      whatItDoes: 'The Baseboard Management Controller (BMC) is an autonomous, always-on embedded ARM SoC (such as the Aspeed AST2600/AST2700) powered by standby rails so data center operators can monitor, provision, attest, and recover a server completely out-of-band—even if the host CPUs are powered off, hung, or running an untrusted tenant OS. Under the OCP DC-SCM 2.0 (Datacenter-ready Secure Control Module) specification, the BMC, TPM, and Hardware Root of Trust are decoupled onto a standardized plug-in card linked to the motherboard via the 168-pin DC-SCI connector and LTPI (LVDS Tunneling Protocol & Interface). Running OpenBMC Linux with D-Bus services, it exposes secure DMTF Redfish REST APIs for fleet telemetry, thermal fan PID control, KVM-over-IP, and zero-touch firmware updates.',
      example: 'When a bare-metal GPU node suffers an uncorrectable PCIe bus fatal error and stops responding to SSH, fleet automation sends an authenticated HTTPS `POST /redfish/v1/Systems/1/Actions/ComputerSystem.Reset` (`{"ResetType":"ForceRestart"}`) to the OpenBMC Redfish service on the dedicated management VLAN. Over DC-SCI/LTPI, the AST2600 BMC reads VRM currents and thermal diodes via PMBus/I3C, pulls the host PCIe/NIC crash telemetry over MCTP, logs the fault to Redfish LogService, toggles the power-sequencer GPIO, streams BIOS POST codes over Serial-over-LAN, and restores the node in 48 seconds.',
      fields: [
        'Embedded Systems & Firmware',
        'Data Center Infrastructure',
        'Hardware Security & Cryptography',
        'Systems Software'
      ],
      specs: [
        { label: 'Control SoC & OS', value: 'ARM Cortex-A7/A35 (AST2600/2700) · OpenBMC Linux + D-Bus' },
        { label: 'OCP Modular Interface', value: 'DC-SCM 2.0 · 168-Pin DC-SCI + LTPI LVDS Tunneling' },
        { label: 'Management API', value: 'DMTF Redfish HTTPS/JSON (/redfish/v1/Systems, Chassis)' },
        { label: 'Sideband Telemetry', value: 'I2C / I3C / PMBus / MCTP · HTML5 KVM-over-IP & SOL' }
      ],
      submodules: [
        {
          name: 'Out-of-Band ARM BMC SoC',
          role: 'Standby-powered embedded dual/quad-core ARM processor with dedicated DDR4, eMMC, and 1GbE management NIC',
          color: '#7C3AED'
        },
        {
          name: 'DC-SCI Connector & LTPI Tunnel',
          role: 'OCP DC-SCM 2.0 electrical bridge multiplexing UART, I2C, GPIO, and eSPI over low-pin-count LVDS pairs',
          color: '#6D28D9'
        },
        {
          name: 'OpenBMC Linux & Redfish API',
          role: 'Yocto-based D-Bus microservice stack serving RESTful DMTF Redfish endpoints, event alerts, and firmware updates',
          color: '#8B5CF6'
        },
        {
          name: 'I2C / I3C / MCTP Sensor Bus',
          role: 'Continuous polling of CPU/GPU thermal diodes, 48V power meters, fan tachometers, and NVMe/NIC PLDM telemetry',
          color: '#9333EA'
        },
        {
          name: 'KVM-over-IP & Power Sequencer',
          role: 'Hardware video capture, virtual ISO media mount, Serial-over-LAN, and hard power-cycle control',
          color: '#A855F7'
        }
      ],
      connections: [
        { targetId: 'tcg-security', relation: 'Co-locates Hardware Root of Trust and TPM 2.0 on the DC-SCM 2.0 card to verify BMC & host SPI flash' },
        { targetId: 'server-motherboard', relation: 'Plugs into the HPM DC-SCI slot to control power sequencing, BIOS flash mux, and board sensors' },
        { targetId: 'ocp-rack', relation: 'Reports sled power, coolant temperature, and health up to the ORv3 Rack Manager' },
        { targetId: 'fullstack-os-hw', relation: 'Operates independently beneath the host OS stack as the hardware lifecycle and recovery control plane' }
      ]
    },

    {
      id: 'tcg-security',
      track: 'ai-hw',
      layer: 'lower-level',
      number: '08',
      acronym: 'TCG / RoT',
      title: 'TCG Hardware Security, TPM 2.0 & Root of Trust',
      subtitle: 'Platform Firmware Resilience (PFR), TPM 2.0 PCRs, TCG Opal SED, SPDM Attestation & Confidential TEEs',
      aliases: [
        'TCG', 'Trusted Computing Group', 'TPM', 'TPM 2.0', 'RoT', 'Root of Trust',
        'PFR', 'Platform Firmware Resilience', 'TCG Opal', 'SED', 'SPDM', 'TEE',
        'Secure Boot', 'Measured Boot', 'PCR', 'Confidential Computing', 'TDX', 'SEV-SNP'
      ],
      imagePath: 'assets/images/08-tcg-security.png',
      accentColor: '#6D28D9',
      whatItDoes: 'Trusted Computing Group (TCG) specifications anchor zero-trust security directly in tamper-resistant silicon so cloud providers and desktop users can mathematically verify every byte of firmware, OS, and peripheral code before trusting a machine with secrets. A dedicated Platform Firmware Resilience (PFR) Hardware Root of Trust inspects and recovers SPI flash images before CPU or BMC boot, while a discrete TPM 2.0 records cryptographic SHA-256/384 boot measurements in immutable Platform Configuration Registers (PCRs) to seal encryption keys. Extended across the node by DMTF SPDM cryptographic device attestation, TCG Opal 2.0 Self-Encrypting Drives, and Confidential Computing TEEs (TDX / SEV-SNP), this silicon chain defends against supply-chain implants, evil-maid attacks, and rogue hypervisors.',
      example: 'At power-on, the DC-SCM Hardware Root of Trust intercepts the SPI bus and hashes the 64 MB UEFI and 128 MB OpenBMC flash images against OTP-fused ECDSA-P384 public keys in 190 ms before releasing `CPU_RESET#`. During Measured Boot, UEFI and GRUB extend digests of firmware, kernel, and initramfs into TPM 2.0 PCRs 0–9, while the host executes SPDM 1.3 `GET_MEASUREMENTS` over MCTP/PCIe DOE to cryptographically verify 8 GPU VBIOS images and TCG Opal 2.0 SSD identities; only when remote attestation validates the signed TPM Quote and SEV-SNP report does the KMS release the tenant\'s AI model-weight decryption key.',
      fields: [
        'Hardware Security & Cryptography',
        'Embedded Systems & Firmware',
        'Computer Architecture',
        'Storage Systems'
      ],
      specs: [
        { label: 'TPM 2.0 Engine', value: '24 SHA-256/384 PCRs · Hardware TRNG · RSA/ECC Sealing' },
        { label: 'Firmware Resilience', value: 'NIST SP 800-193 PFR Hardware RoT · Active SPI Filtering' },
        { label: 'Device & Media Crypto', value: 'DMTF SPDM 1.3 Attestation · TCG Opal 2.0 AES-256-XTS' },
        { label: 'Runtime Isolation', value: 'Confidential Computing TEEs (TDX / SEV-SNP / GPU CC)' }
      ],
      submodules: [
        {
          name: 'Hardware Root of Trust (PFR RoT)',
          role: 'Immutable OTP-fused silicon/FPGA gating SPI flash buses to detect, block, and auto-recover corrupted firmware',
          color: '#6D28D9'
        },
        {
          name: 'TPM 2.0 Cryptographic Co-Processor',
          role: 'Isolated tamper-resistant chip holding Platform Configuration Registers (PCRs), Endorsement Keys, and hardware TRNG',
          color: '#7C3AED'
        },
        {
          name: 'Measured & Secure Boot Chain',
          role: 'Cryptographic signature verification and sequential PCR hash extension from ROM → UEFI → Bootloader → OS Kernel',
          color: '#5B21B6'
        },
        {
          name: 'DMTF SPDM Device Attestation',
          role: 'Challenge-response certificate verification and firmware measurement of PCIe/CXL GPUs, DPUs, and NVMe SSDs',
          color: '#8B5CF6'
        },
        {
          name: 'TCG Opal SED & Confidential TEEs',
          role: 'Inline AES-256-XTS self-encrypting storage paired with hardware-encrypted VM/GPU memory enclaves',
          color: '#4C1D95'
        }
      ],
      connections: [
        { targetId: 'bmc-ocp-dcscm', relation: 'Resides on the OCP DC-SCM 2.0 security module to verify OpenBMC and host BIOS before boot release' },
        { targetId: 'nvme-essd-onfi', relation: 'Governs TCG Opal 2.0 Self-Encrypting Drive key hierarchies, crypto-erase, and SPDM drive attestation' },
        { targetId: 'os-kernel', relation: 'Hands off Measured Boot PCRs, IMA integrity logs, and TEE encrypted page domains to the OS kernel' },
        { targetId: 'server-motherboard', relation: 'Interposes on HPM SPI/I2C/PCIe buses to authenticate all installed platform components' }
      ]
    },

    {
      id: 'nic-dpu-fabric',
      track: 'ai-hw',
      layer: 'lower-level',
      number: '09',
      acronym: 'DPU / NVLink',
      title: 'SmartNIC / DPU, RDMA (RoCEv2) & Scale-Up Accelerator Fabrics',
      subtitle: '1.8 TB/s Coherent NVLink/UALink Domains, 400G/800G RoCEv2 RDMA & Hardware-Offloaded DPUs',
      aliases: [
        'DPU', 'SmartNIC', 'IPU', 'RDMA', 'RoCEv2', 'InfiniBand', 'NVLink', 'NVSwitch',
        'UALink', 'Ultra Ethernet', 'UEC', 'GPUDirect RDMA', '400G', '800G', 'OVS offload'
      ],
      imagePath: 'assets/images/09-nic-dpu-fabric.png',
      accentColor: '#0284C7',
      whatItDoes: 'Modern AI clusters and multi-tenant clouds split networking into two specialized fabric planes: ultra-low-latency scale-up accelerator fabrics (NVLink 5 / NVSwitch or open UALink) that fuse dozens of GPUs into a single coherent memory domain at up to 1.8 TB/s per GPU, and scale-out cluster networks (400G/800G Ethernet RoCEv2, Ultra Ethernet, or InfiniBand) scaling to 100,000+ GPUs. On the scale-out edge, Data Processing Units (DPUs / SmartNICs) pair high-speed MAC/SerDes with embedded ARM Neoverse cores and crypto/switch ASICs to offload OVS virtual switching, IPsec/TLS 1.3 encryption, and NVMe-oF storage. Using GPUDirect RDMA, NICs transfer tensor gradients directly between remote GPU HBM stacks with zero CPU involvement or host DRAM bounces.',
      example: 'During distributed 1,024-GPU LLM training, intra-rack tensor-parallel All-Reduce executes across an NVLink 5 / NVSwitch rack domain at 1.8 TB/s bidirectional per GPU (<1.4 µs hop latency) via direct load/store semantics. Simultaneously, cross-rack data-parallel gradient synchronization fires GPUDirect RDMA `RDMA_WRITE` operations over eight 400 GbE RoCEv2 DPU ports per 8-GPU node (3.2 Tbps scale-out), moving 256 MB gradient buckets straight from local HBM3E to remote HBM3E across spine switches in ~720 µs with 0% host CPU overhead while inline MACsec encrypts every frame at line rate.',
      fields: [
        'High-Performance Networking',
        'High-Speed Interconnects',
        'Parallel & AI Computing',
        'Hardware Security & Cryptography'
      ],
      specs: [
        { label: 'Scale-Up GPU Fabric', value: 'NVLink 5 / UALink · 1.8 TB/s Bi/GPU · 72-GPU Coherent' },
        { label: 'Scale-Out RDMA Links', value: '400G / 800G RoCEv2 (UEC) & InfiniBand · ~2–3 µs Hop' },
        { label: 'DPU Offload Silicon', value: 'Embedded ARM Cores + OVS, TCP/IP, NVMe-oF, IPsec/TLS' },
        { label: 'Zero-Copy Accelerator I/O', value: 'GPUDirect RDMA Bypassing Host CPU & DDR5 DRAM' }
      ],
      submodules: [
        {
          name: 'Scale-Up Coherent Fabric (NVLink / UALink)',
          role: 'Ultra-high-radix switched copper/optical backplane enabling 1.8 TB/s per-GPU direct load/store memory pooling',
          color: '#0284C7'
        },
        {
          name: '400G/800G Ethernet & IB SerDes/MAC',
          role: '112G/224G PAM4 optical transceivers, PFC/ECN/UEC congestion control, and hardware RDMA transport engines',
          color: '#0369A1'
        },
        {
          name: 'GPUDirect RDMA DMA Engine',
          role: 'Peer-to-peer PCIe BAR mapping allowing NICs to read/write remote GPU HBM directly without touching host RAM',
          color: '#0891B2'
        },
        {
          name: 'DPU ARM SoC & OVS Switch Offload',
          role: 'Isolated infrastructure control plane executing SDN virtual switching, firewalling, and bare-metal tenant isolation',
          color: '#0EA5E9'
        },
        {
          name: 'Inline Crypto & Storage Offload',
          role: 'Line-rate AES-GCM IPsec/TLS/MACsec encryption engines and hardware-accelerated NVMe-oF / VirtIO-blk targets',
          color: '#7C3AED'
        }
      ],
      connections: [
        { targetId: 'gpu-internals', relation: 'Links GPUs via scale-up NVLink/UALink domains and feeds remote gradients via GPUDirect RDMA' },
        { targetId: 'hbm-stack', relation: 'Transfers RDMA payloads directly in and out of GPU HBM3E memory bypassing host CPU DRAM' },
        { targetId: 'pcie-fabric', relation: 'Bridges SmartNIC/DPU PCIe Gen5/6 x16 endpoints to the Root Complex and peer GPU switches' },
        { targetId: 'ocp-rack', relation: 'Mounts via front-accessible OCP NIC 3.0 cages connecting sleds to Top-of-Rack 800G switches' }
      ]
    },

    /* ======================================================================
       LAYER 3 — PER-MODULE INTERNALS (10–17)
       ====================================================================== */
    {
      id: 'cpu-internals',
      track: 'classic',
      layer: 'per-module',
      number: '10',
      acronym: 'CPU',
      title: 'CPU Internals — Multi-Core Chiplet Microarchitecture',
      subtitle: 'Disaggregated CCD + I/O Die via UCIe, Superscalar Out-of-Order Core, AVX-512/AMX & Coherent Mesh',
      aliases: [
        'CPU', 'processor', 'chiplet', 'CCD', 'I/O Die', 'UCIe', 'Out-of-Order',
        'OoO', 'ROB', 'Reorder Buffer', 'branch predictor', 'AVX-512', 'AMX',
        'L1 cache', 'L2 cache', 'L3 cache', 'LLC', 'NoC', 'IMC'
      ],
      imagePath: 'assets/images/10-cpu-internals.png',
      accentColor: '#2563EB',
      whatItDoes: 'Modern server and high-end desktop CPUs achieve 64–192+ cores per socket by disaggregating silicon into leading-edge 2–3 nm Core Complex Dies (CCDs) bridged via high-density UCIe/fabric links to a central I/O Die (IOD) housing DDR5 Memory Controllers and PCIe 6.0/CXL root complexes. Each core is a deeply speculative, superscalar Out-of-Order (OoO) engine engineered to minimize single-thread latency: an advanced branch predictor and 6–8-wide decoder feed a 500–700+ entry Reorder Buffer (ROB) that dynamically schedules independent integer, floating-point, vector (AVX-512/SVE2), and matrix (AMX/SME) operations around cache misses. Private L1/L2 SRAM caches tie into a shared L3 slice mesh maintaining strict cache coherence across every core.',
      example: 'Executing a vectorized SQL hash-join probe at 4.2 GHz, the Front-End TAGE predictor hits 99.4% branch accuracy and dispatches 8 decoded µops/cycle through the Register Renamer into a 576-entry ROB. When a pointer-chasing load misses the 2 MB private L2 and 384 MB shared L3 (waiting ~80 ns on DDR5), the Out-of-Order scheduler speculatively retires 140 independent arithmetic and AVX-512 compare µops across 6 execution ports and keeps 32 Line Fill Buffers active concurrently—sustaining 3.7 IPC despite irregular memory access.',
      fields: [
        'Computer Architecture',
        'Semiconductor Packaging & VLSI',
        'Memory Systems',
        'Operating Systems'
      ],
      specs: [
        { label: 'Chiplet Packaging', value: '2–3 nm CCDs + Central I/O Die via UCIe / EMIB Interconnect' },
        { label: 'OoO Core Pipeline', value: '6–8-Wide Decode · 500–700+ ROB · Speculative Execution' },
        { label: 'Vector & Matrix Units', value: 'Dual 512-bit AVX-512 / SVE2 FMA + AMX / SME Matrix Tiles' },
        { label: 'Cache & Mesh Fabric', value: '48–64 KB L1 · 1–2 MB L2 · 256–512 MB Coherent L3 Mesh' }
      ],
      submodules: [
        {
          name: 'Front-End (Branch Predictor & Decoder)',
          role: 'Multi-level TAGE/neural branch predictor, 32–64 KB L1 I-Cache, µop cache, and 6–8-wide instruction decoders',
          color: '#2563EB'
        },
        {
          name: 'Out-of-Order Engine (Rename & ROB)',
          role: 'Register Alias Table eliminating false dependencies, 500–700+ entry Reorder Buffer, and distributed issue schedulers',
          color: '#1D4ED8'
        },
        {
          name: 'Execution Units (ALU, FPU, AVX-512/AMX)',
          role: 'Parallel integer ALUs, address generation units, 512-bit SIMD FMA pipelines, and BF16/INT8 matrix tile engines',
          color: '#3B82F6'
        },
        {
          name: 'L1/L2/L3 Cache & Coherent Mesh NoC',
          role: 'Low-latency private L1/L2 SRAMs bridged via 2D coherent mesh directory (MESIF/MOESI) to shared L3 slices',
          color: '#0D9488'
        },
        {
          name: 'Central I/O Die (IMC & UCIe/PCIe)',
          role: 'Chiplet hub integrating 12-channel DDR5 controllers, PCIe 6.0 / CXL 3.1 root ports, and inter-socket UPI/xGMI',
          color: '#D97706'
        }
      ],
      connections: [
        { targetId: 'mmu-tlb', relation: 'Integrates L1/L2 TLBs and Hardware Page Table Walkers directly inside each core\'s Load-Store Unit' },
        { targetId: 'dram-dimm', relation: 'Drives 12 channels of DDR5 RDIMMs directly from the I/O Die Integrated Memory Controllers' },
        { targetId: 'os-kernel', relation: 'Provides privilege rings (Ring 0/3, EL1/EL0), timer/MSI-X interrupts, and atomic instructions for the kernel' },
        { targetId: 'cxl-pooling', relation: 'Coherently maps external CXL.mem memory expanders into the CPU physical address space' }
      ]
    },

    {
      id: 'mmu-tlb',
      track: 'classic',
      layer: 'per-module',
      number: '11',
      acronym: 'MMU / TLB',
      title: 'MMU & TLB — Virtual-to-Physical Address Translation',
      subtitle: 'L1/L2 CAM TLBs, Hardware Page Table Walker, 4/5-Level Radix Paging, Huge Pages & IOMMU Isolation',
      aliases: [
        'MMU', 'TLB', 'Memory Management Unit', 'Translation Lookaside Buffer',
        'iTLB', 'dTLB', 'STLB', 'Page Table Walker', 'PTW', 'CR3', 'TTBR',
        'Huge Pages', 'PCID', 'ASID', 'IOMMU', 'virtual memory', 'page fault'
      ],
      imagePath: 'assets/images/11-mmu-tlb.png',
      accentColor: '#4F46E5',
      whatItDoes: 'The Memory Management Unit (MMU) and Translation Lookaside Buffer (TLB) embedded inside every CPU core translate every instruction fetch and data load/store from a process\'s private Virtual Address (VA) into a real Physical Address (PA) while enforcing read/write/execute (RWX/NX) and kernel/user protection bits. Because walking multi-level OS page tables in DRAM on every access would slow execution by 4×–5×, high-speed Content-Addressable Memory (CAM) caches—split L1 iTLB/dTLB (1-cycle hit) and a unified L2 STLB tagged with PCID/ASID—memoize hot translations. On an STLB miss, a dedicated Hardware Page Table Walker (PTW) traverses 4- or 5-level radix tables from `CR3`/`TTBR0` in memory, while an analogous IOMMU performs the same translation and isolation for PCIe device DMA.',
      example: 'A 64-bit Linux process loads VA `0x00007f9a_1234_5678`, which 4-level x86-64 paging slices into PML4=255, PDPT=104, PD=145, PT=325, and 12-bit offset `0x678`. On an L1 dTLB hit (~0.25 ns, 1 cycle), the CAM instantly outputs physical frame `0x00000004_8a10_2000` + `0x678` and verifies User+Read permissions in parallel with L1D cache indexing. On a cold STLB miss over a 512 GB sparse graph, the PTW executes up to 4 sequential radix lookups (~140–240 ns if hitting DDR5) or raises `#PF` if unmapped; mapping the heap with 1 GB Huge Pages collapses the walk to 2 levels and expands L2 STLB reach from 16 MB to 2 TB, slashing TLB-miss stalls from 19% to <1%.',
      fields: [
        'Computer Architecture',
        'Operating Systems',
        'Memory Systems',
        'Hardware Security & Cryptography'
      ],
      specs: [
        { label: 'L1 / L2 TLB Geometry', value: '64–128 L1 i/dTLB (1 cyc) · 2K–4K Unified L2 STLB (~7 cyc)' },
        { label: 'Paging Depth & Sizes', value: '4-Level (48-bit) / 5-Level (57-bit) · 4 KB, 2 MB, 1 GB' },
        { label: 'Context & Protection', value: 'PCID / ASID Tagging · RWX, NX/XD, SMEP/SMAP Bits' },
        { label: 'Device DMA Translation', value: 'IOMMU (Intel VT-d / AMD-Vi / ARM SMMU) + Device IOTLB' }
      ],
      submodules: [
        {
          name: 'L1 iTLB & dTLB Associative CAM',
          role: 'Single-cycle parallel content-addressable lookup translating instruction and data virtual page numbers',
          color: '#4F46E5'
        },
        {
          name: 'Unified L2 STLB & PCID/ASID Tagging',
          role: '2,048–4,096 entry second-level translation cache retaining multi-process mappings across context switches',
          color: '#6366F1'
        },
        {
          name: 'Hardware Page Table Walker (PTW)',
          role: 'Autonomous finite-state machine traversing CR3/TTBR 4- or 5-level radix tables with paging-structure caches',
          color: '#4338CA'
        },
        {
          name: 'Permission & Page-Fault Checker',
          role: 'Enforces Ring 0/3 privilege, RWX/NX execute-disable, dirty/accessed flags, and triggers #PF traps to the OS',
          color: '#7C3AED'
        },
        {
          name: 'IOMMU & PCIe ATS / IOTLB',
          role: 'Translates peripheral IOVAs to host physical frames for secure VM device pass-through and VFIO DMA isolation',
          color: '#2563EB'
        }
      ],
      connections: [
        { targetId: 'cpu-internals', relation: 'Sits directly in the core fetch and Load-Store pipeline to supply physical tags for L1/L2/L3 caches' },
        { targetId: 'os-kernel', relation: 'Reads radix page tables managed by the OS Kernel VMM and triggers #PF exceptions on demand paging' },
        { targetId: 'dram-dimm', relation: 'Fetches page table entries (PML4/PDPT/PD/PT) from main DDR5 memory when PTW misses CPU caches' },
        { targetId: 'pcie-fabric', relation: 'Partners with PCIe Root Complex IOMMU and ATS to isolate bus-mastering endpoint DMA' }
      ]
    },

    {
      id: 'gpu-internals',
      track: 'ai-hw',
      layer: 'per-module',
      number: '12',
      acronym: 'GPU',
      title: 'GPU Internals — Massively Parallel Compute & Tensor Architecture',
      subtitle: 'Streaming Multiprocessors (SMs), SIMT Warp Schedulers, FP8/BF16 Tensor Cores & 2.5D CoWoS Interposer',
      aliases: [
        'GPU', 'Streaming Multiprocessor', 'SM', 'Compute Unit', 'SIMT', 'warp scheduler',
        'Tensor Core', 'Matrix Core', 'FP8', 'FP4', 'BF16', 'Shared Memory', 'TMA',
        'CoWoS', 'interposer', 'accelerator', 'XPU'
      ],
      imagePath: 'assets/images/12-gpu-internals.png',
      accentColor: '#0891B2',
      whatItDoes: 'Whereas a CPU dedicates silicon area to deep single-thread speculation and massive caches, a modern data center GPU packs 132–192+ Streaming Multiprocessors (SMs) executing tens of thousands of simultaneous SIMT (Single Instruction, Multiple Threads) threads to maximize raw arithmetic throughput. Each SM houses warp schedulers that swap between resident 32-thread warps in zero clock cycles—hiding 100+ ns memory latency using massive 256 KB per-SM Register Files and software-managed Shared Memory scratchpads—while specialized Tensor/Matrix Cores execute dense and sparse FP4/FP8/BF16 matrix multiply-accumulate operations at multi-petaFLOPS rates. Mounted on a 2.5D CoWoS silicon interposer, dual-reticle GPU compute dies bridge directly to 6–8 HBM3E/HBM4 stacks, TMA async copy engines, and NVLink/PCIe SerDes.',
      example: 'Running a FlashAttention-3 forward kernel on a 160-SM AI GPU, hardware Tensor Memory Accelerator (TMA) copy engines asynchronously prefetch 128×128 BF16 Query/Key/Value tiles from 8 TB/s HBM3E into each SM\'s 228 KB Shared Memory while four Warp Schedulers keep Tensor Cores saturated at >1,600 TFLOPS FP8 throughput. By keeping 64 active warps resident across 40 MB of chip-wide register SRAM and fusing softmax directly in registers, the kernel achieves >260 FLOPs/byte arithmetic intensity and avoids round-tripping intermediate attention matrices to external memory.',
      fields: [
        'Parallel & AI Computing',
        'Computer Architecture',
        'Semiconductor Packaging & VLSI',
        'Memory Systems'
      ],
      specs: [
        { label: 'Compute Array', value: '132–192+ SMs · >200,000 Concurrent SIMT Threads' },
        { label: 'AI Matrix Throughput', value: '2–5+ PFLOPS FP8 / FP4 Dense Tensor Core Compute' },
        { label: 'On-Chip SRAM', value: '32–50 MB Register File + Shared Mem + 64–128 MB L2' },
        { label: 'Package & Bandwidth', value: '2.5D CoWoS Interposer · 8–16 TB/s HBM · 1.8 TB/s NVLink' }
      ],
      submodules: [
        {
          name: 'Streaming Multiprocessors & Warp Schedulers',
          role: 'SIMT execution engines issuing 32-thread warps with zero-cycle context switching to hide memory latency',
          color: '#0891B2'
        },
        {
          name: 'FP4 / FP8 / BF16 Tensor Cores',
          role: 'Systolic matrix multiply-accumulate (MMA) units with structured 2:4 sparsity delivering multi-petaFLOPS AI math',
          color: '#06B6D4'
        },
        {
          name: 'Register File & Shared Memory / L1',
          role: 'Massive 256 KB/SM register banks and configurable software-managed SRAM scratchpads for tile reuse',
          color: '#0D9488'
        },
        {
          name: 'Unified L2 Cache & TMA Copy Engines',
          role: '64–128+ MB partitioned L2 crossbar paired with async Tensor Memory Accelerators moving multi-D tensors',
          color: '#0284C7'
        },
        {
          name: '2.5D CoWoS Interposer & SerDes Edge',
          role: 'Ultra-dense silicon redistribution bridge connecting compute chiplets to HBM stacks, NVLink, and PCIe 6.0 PHYs',
          color: '#2563EB'
        }
      ],
      connections: [
        { targetId: 'hbm-stack', relation: 'Streams weights, activations, and KV caches across an 8,192–16,384-bit interposer bus to HBM3E/HBM4' },
        { targetId: 'hbf-stack', relation: 'Attaches co-packaged 3D High Bandwidth Flash stacks over UCIe for multi-terabyte frozen LLM capacity' },
        { targetId: 'nic-dpu-fabric', relation: 'Scales across multi-GPU racks via NVLink/UALink and cross-rack clusters via GPUDirect RDMA' },
        { targetId: 'pcie-fabric', relation: 'Receives host kernel launch queues, driver MMIO doorbells, and storage DMAs over PCIe 6.0 x16' }
      ]
    },

    {
      id: 'hbm-stack',
      track: 'ai-hw',
      layer: 'per-module',
      number: '13',
      acronym: 'HBM',
      title: 'HBM (High Bandwidth Memory) — 3D-Stacked DRAM & Interposer',
      subtitle: 'HBM3E/HBM4 8-Hi to 16-Hi TSV Vertical Stacks, Custom Logic Base Die & 1024/2048-Bit CoWoS Bus',
      aliases: [
        'HBM', 'HBM3', 'HBM3E', 'HBM4', 'High Bandwidth Memory', 'TSV',
        'Through-Silicon Via', 'Logic Base Die', 'Silicon Interposer', 'CoWoS',
        '1024-bit', '2048-bit', '3D-stacked DRAM', 'pseudo-channel'
      ],
      imagePath: 'assets/images/13-hbm-stack.png',
      accentColor: '#0D9488',
      whatItDoes: 'High Bandwidth Memory (HBM) breaks the memory bandwidth wall for AI GPUs, TPUs, and HPC processors by stacking 8 to 16 ultra-thin (~30 µm) DRAM dies vertically atop a custom foundry Logic Base Die rather than spreading chips across a motherboard. Thousands of microscopic copper Through-Silicon Vias (TSVs) and micro-bumps (or direct hybrid copper bonds) link the vertical cube, which sits millimeters from the compute silicon on a 2.5D Silicon Interposer (CoWoS-S/L). By widening the interface to 1,024 bits per stack in HBM3E (16 independent 64-bit pseudo-channels) and 2,048 bits in HBM4 (32 channels) at moderate per-pin frequencies, HBM delivers 1.2–2.0+ TB/s per stack at roughly one-third the picojoules per bit of conventional DDR/GDDR.',
      example: 'An 8-stack HBM3E 12-Hi AI accelerator integrates 288 GB of memory (36 GB per stack) wired across an aggregate 8,192-bit silicon interposer operating at 9.6 Gbps/pin to deliver 9.8 TB/s peak bandwidth at ~3.5 pJ/bit. During autoregressive decode of a 70B-parameter FP8 LLM (70 GB weights), GPU Tensor Cores are strictly memory-bandwidth bound; streaming the entire 70 GB parameter set across all 128 independent HBM3E pseudo-channels takes ~8.4 ms per token (~119 tokens/sec single-stream), whereas an HBM4 2,048-bit upgrade nearly doubles effective throughput per stack.',
      fields: [
        'Memory Systems',
        'Semiconductor Packaging & VLSI',
        'Parallel & AI Computing',
        'High-Speed Interconnects'
      ],
      specs: [
        { label: 'Stack Height & Capacity', value: '8-Hi to 16-Hi Vertical DRAM Dies · 24–64 GB/Stack' },
        { label: 'Interface Width', value: '1,024-bit (HBM3E, 16 Ch) · 2,048-bit (HBM4, 32 Ch)' },
        { label: 'Per-Stack Bandwidth', value: '1.2 TB/s (HBM3E @ 9.6 Gbps) · 2.0+ TB/s (HBM4)' },
        { label: '3D/2.5D Interconnect', value: 'Thousands of Copper TSVs + Logic Base Die + CoWoS' }
      ],
      submodules: [
        {
          name: '8-Hi to 16-Hi Thinned DRAM Core Dies',
          role: 'Vertically stacked ~30 µm 1T1C DRAM slices partitioned into 16–32 independent pseudo-channels for bank parallelism',
          color: '#0D9488'
        },
        {
          name: 'Through-Silicon Vias (TSVs) & Hybrid Bonds',
          role: 'Thousands of vertical microscopic copper pillars carrying data, address, clock, and power cleanly through every die',
          color: '#14B8A6'
        },
        {
          name: 'Custom Foundry Logic Base Die',
          role: 'Bottom-layer 4–12 nm logic die hosting wide PHY drivers, on-die ECC, thermal sensors, repair lanes, and HBM4 custom compute',
          color: '#0F766E'
        },
        {
          name: '2.5D Silicon Interposer Routing',
          role: 'Sub-micron redistribution metal layers (CoWoS-S/L) routing 1,024–2,048 ultra-short lines directly into the GPU edge',
          color: '#0284C7'
        },
        {
          name: 'Pseudo-Channel & Refresh Controller',
          role: 'Fine-grained per-bank refresh and independent 32-byte burst scheduling maximizing effective AI bandwidth utilization',
          color: '#0891B2'
        }
      ],
      connections: [
        { targetId: 'gpu-internals', relation: 'Co-packages directly beside GPU compute dies on a 2.5D silicon interposer as primary accelerator memory' },
        { targetId: 'memory-hierarchy', relation: 'Serves as the ultra-high-bandwidth Tier 2 volatile memory layer between on-die SRAM and DDR5/HBF' },
        { targetId: 'hbf-stack', relation: 'Pairs in hybrid HBM+HBF packages where HBM holds hot activations/KV tiles and HBF stores massive frozen weights' },
        { targetId: 'dram-dimm', relation: 'Shares fundamental 1T1C capacitive DRAM array physics while trading DIMM modularity for 3D vertical TSV width' }
      ]
    },

    {
      id: 'dram-dimm',
      track: 'classic',
      layer: 'per-module',
      number: '14',
      acronym: 'DRAM',
      title: 'DDR5 DRAM — DIMM Module & 1T1C Bank Array Internals',
      subtitle: 'Dual 32-Bit+ECC Sub-Channels, On-DIMM PMIC & RCD, 1T1C Capacitor Cells, Sense Amps & Same-Bank Refresh',
      aliases: [
        'DRAM', 'DDR5', 'RDIMM', 'MRDIMM', 'DIMM', '1T1C', 'PMIC', 'RCD',
        'Sense Amplifier', 'Row Buffer', 'On-Die ECC', 'Same-Bank Refresh', 'REFsb',
        'main memory', 'RAM'
      ],
      imagePath: 'assets/images/14-dram-dimm.png',
      accentColor: '#0F766E',
      whatItDoes: 'DDR5 SDRAM (packaged as 288-pin RDIMMs and multiplexed MRDIMMs in servers, or UDIMM/CUDIMMs in desktops) serves as the high-capacity, byte-addressable volatile main memory of general-purpose computers. DDR5 splits each 64-bit DIMM into two independent 32-bit (+8-bit sideband ECC) sub-channels to double concurrency, relocates voltage regulation onto the module via a dedicated PMIC, cleans high-speed command signaling through an RCD (Registering Clock Driver), and embeds On-Die ECC inside every silicon chip. Deep inside each DRAM die, every bit lives as a microscopic charge (~15 femtofarads) in a 1-Transistor-1-Capacitor (1T1C) cell matrix read via destructive charge-sharing into Sense Amplifiers (the Row Buffer) and periodically restored by Same-Bank Refresh circuitry every 32 ms.',
      example: 'On a dual-rank 128 GB DDR5-6400 RDIMM (51.2 GB/s per channel), a CPU L3 miss targeting a closed bank sends an `ACTIVATE` command through the RCD to turn on a wordline, charge-sharing an entire 1 KB row of 1T1C cells into the Sense Amplifiers (`tRCD` = 14.3 ns). Next, the column decoder fires a `READ` (`tCL` = 14.3 ns) returning a 64-byte Burst-Length-16 cache line over Sub-Channel A in ~45 ns device latency (~78 ns end-to-end from the core), while Bank Group 4 concurrently executes a Same-Bank Refresh (`REFsb`) without blocking Sub-Channel B.',
      fields: [
        'Memory Systems',
        'Computer Architecture',
        'Semiconductor Packaging & VLSI',
        'Data Center Infrastructure'
      ],
      specs: [
        { label: 'Data Rate & Bandwidth', value: 'DDR5-6400 to MRDIMM-8800+ · 51.2–70.4 GB/s per Channel' },
        { label: 'Channel Architecture', value: 'Dual Independent 32-Bit (+8-Bit ECC) Sub-Channels · BL16' },
        { label: 'Module Support Silicon', value: 'On-DIMM 1.1V PMIC · RCD Clock Buffer · On-Die ECC' },
        { label: 'Array Geometry & Refresh', value: '1T1C Cell Arrays · 8 Bank Groups (32 Banks) · 32 ms REFsb' }
      ],
      submodules: [
        {
          name: 'On-DIMM PMIC & RCD Buffer',
          role: 'Local Power Management IC stepping 5V/12V to clean 1.1V VDD and Registering Clock Driver redriving CA/clock signals',
          color: '#0F766E'
        },
        {
          name: 'Dual 32-Bit + ECC Sub-Channels',
          role: 'Two independent 40-bit data buses per DIMM enabling 64-byte BL16 bursts with higher bank parallelism',
          color: '#0D9488'
        },
        {
          name: '1T1C Memory Cell Bank Arrays',
          role: '32 banks across 8 Bank Groups storing bits as electric charge on deep-trench/stacked capacitors gated by access FETs',
          color: '#14B8A6'
        },
        {
          name: 'Row/Col Decoders & Sense Amplifiers',
          role: 'Amplify millivolt 1T1C charge-sharing signals into latched Row Buffers and write restored charges back to cells',
          color: '#0284C7'
        },
        {
          name: 'On-Die ECC & Same-Bank Refresh',
          role: 'Internal single-bit error correction inside every DRAM chip plus non-blocking REFsb counteracting capacitor leakage',
          color: '#059669'
        }
      ],
      connections: [
        { targetId: 'cpu-internals', relation: 'Connects directly to the CPU I/O Die Integrated Memory Controllers across up to 12 channels per socket' },
        { targetId: 'cxl-pooling', relation: 'Populates CXL 3.1 Type-3 memory expansion chassis to form rack-wide disaggregated memory pools' },
        { targetId: 'mmu-tlb', relation: 'Stores the OS 4-/5-level radix page tables walked by the CPU Hardware Page Table Walker on TLB misses' },
        { targetId: 'memory-hierarchy', relation: 'Provides the cost-effective multi-terabyte volatile main memory stratum between HBM and flash' }
      ]
    },

    {
      id: 'hbf-stack',
      track: 'ai-hw',
      layer: 'per-module',
      number: '15',
      acronym: 'HBF',
      title: 'HBF (High Bandwidth Flash) — 3D-Stacked NAND AI Memory Tier',
      subtitle: '8-Hi/16-Hi TSV 3D BiCS/CBA NAND Stacks, UCIe Logic Base Die, 512 GB/Stack & 0.4–3.0 TB/s AI Read Tier',
      aliases: [
        'HBF', 'High Bandwidth Flash', '3D-stacked NAND', 'CBA', 'BiCS',
        'SanDisk HBF', 'SK Hynix HBF', 'OCP HBF', 'UCIe', 'AI memory tier',
        'MoE weights', 'KV cache flash', 'TSV NAND'
      ],
      imagePath: 'assets/images/15-hbf-stack.png',
      accentColor: '#EA580C',
      whatItDoes: 'High Bandwidth Flash (HBF)—an open-standard memory architecture championed by SanDisk, SK Hynix, and OCP—brings HBM-style 3D vertical TSV stacking directly to non-volatile 3D NAND flash to solve the AI inference capacity wall. By stacking 8-Hi to 16-Hi high-density CBA (CMOS-Directly-Bonded-to-Array) / BiCS 3D NAND dies via Through-Silicon Vias atop a custom Logic Base Die equipped with a UCIe chiplet interface, a single HBF stack packs up to 512 GB—8× to 16× the capacity of an HBM stack in a matching footprint. Although write endurance and random page latency remain flash-like, massive internal multi-plane parallelism delivers 0.4–3.0 TB/s of aggregate read bandwidth, creating an ideal co-packaged tier for trillion-parameter LLM weights, sparse Mixture-of-Experts (MoE) tables, and multi-million-token persistent KV caches.',
      example: 'An inference accelerator board serving a 1-trillion-parameter sparse MoE LLM co-packages 288 GB of HBM3E alongside eight 512 GB 16-Hi HBF stacks (4 TB non-volatile capacity) bridged over UCIe chiplets—eliminating the need to buy 12 extra GPUs solely for HBM capacity. When the gating router selects two inactive 1.6 GB expert FFNs for the current batch, the HBF Logic Base Die fires 128 internal NAND planes in parallel, streaming all 3.2 GB of weights through on-die LDPC ECC into HBM3E at 1.6 TB/s in just ~2.0 ms.',
      fields: [
        'Memory Systems',
        'Storage Systems',
        'Semiconductor Packaging & VLSI',
        'Parallel & AI Computing'
      ],
      specs: [
        { label: 'Stack Density & Scale', value: '8-Hi / 16-Hi 3D NAND · up to 512 GB/Stack (4 TB/8-Stack)' },
        { label: 'Aggregate Read Bandwidth', value: '0.4–3.0 TB/s via Massive Multi-Plane Internal Parallelism' },
        { label: 'Cell & Bonding Tech', value: 'BiCS / CBA (CMOS-Bonded-to-Array) + Vertical Copper TSVs' },
        { label: 'Host Chiplet Interface', value: 'Custom Logic Base Die + UCIe / Wide Interposer PHY' }
      ],
      submodules: [
        {
          name: '8-Hi / 16-Hi CBA 3D NAND Core Dies',
          role: 'Vertically stacked CMOS-Directly-Bonded-to-Array multi-hundred-layer NAND slices delivering 8×–16× HBM capacity',
          color: '#EA580C'
        },
        {
          name: 'Vertical TSV Parallel Plane Interconnect',
          role: 'Thousands of Through-Silicon Vias wiring hundreds of independent NAND planes directly down to the base die',
          color: '#D97706'
        },
        {
          name: 'HBF Logic Base Die & LDPC Engine',
          role: 'Integrated flash controller die performing parallel read scheduling, wear management, and ultra-low-latency LDPC ECC',
          color: '#F97316'
        },
        {
          name: 'UCIe Chiplet & Interposer PHY',
          role: 'High-density die-to-die interface attaching HBF stacks beside GPUs, XPUs, or CXL memory controllers',
          color: '#C2410C'
        },
        {
          name: 'SRAM Read Buffer & Prefetch Cache',
          role: 'On-base-die SRAM staging buffers absorbing NAND page-sense granularity to stream clean bursts into HBM',
          color: '#0D9488'
        }
      ],
      connections: [
        { targetId: 'hbm-stack', relation: 'Complements HBM in hybrid AI packages by providing 8×–16× higher non-volatile weight and KV-cache capacity' },
        { targetId: 'gpu-internals', relation: 'Streams frozen LLM weights and MoE expert parameters over UCIe/interposer links into GPU memory' },
        { targetId: 'memory-hierarchy', relation: 'Establishes the new Tier 4 high-bandwidth non-volatile flash stratum between DRAM/HBM and NVMe SSDs' },
        { targetId: 'nvme-essd-onfi', relation: 'Shares 3D NAND flash cell physics while replacing board-level ONFI/PCIe buses with 3D vertical TSV stacking' }
      ]
    },

    {
      id: 'nvme-essd-onfi',
      track: 'nvme-storage',
      layer: 'per-module',
      number: '16',
      acronym: 'NVMe / ONFI',
      title: 'NVMe Enterprise SSD (eSSD) & ONFI Flash Bus Internals',
      subtitle: 'PCIe Gen5/6 NVMe 2.x 64K Queues, ARM FTL Controller, PLP Capacitors & ONFI (Open NAND Flash Interface — sometimes transposed as OFNI) 5.2/6.0 Bus',
      aliases: [
        'NVMe', 'NVMe 2.x', 'eSSD', 'Enterprise SSD', 'SSD', 'ONFI', 'OFNI',
        'ONFI 5.2', 'ONFI 6.0', 'Open NAND Flash Interface', 'FTL', 'L2P',
        'PLP', 'Power-Loss Protection', '3D NAND', 'TLC', 'QLC', 'SCA', 'E3.S', 'TCG Opal'
      ],
      imagePath: 'assets/images/16-nvme-essd-onfi.png',
      accentColor: '#DC2626',
      whatItDoes: 'An NVMe Enterprise SSD (eSSD) delivers multi-million-IOPS persistent storage in data center E3.S/E1.S/U.2 form factors using NVMe 2.x over PCIe Gen5/Gen6 with up to 64K lock-free Submission and Completion Queue pairs mapped directly to CPU cores. Inside the drive, a multi-core ARM Controller SoC runs the Flash Translation Layer (FTL)—maintaining a gigabyte-scale DRAM Logical-to-Physical (L2P) mapping table, wear-leveling, garbage collection, and inline TCG Opal AES-256-XTS encryption—guarded by Power-Loss Protection (PLP) holdup capacitors that flush in-flight writes during sudden outages. Between the controller and dozens of 3D TLC/QLC NAND flash packages runs an 8- to 16-channel ONFI (Open NAND Flash Interface — sometimes transposed as OFNI) 5.2/6.0 bus operating at 3,600–4,800 MT/s per pin with NV-LPDDR4 signaling, Separate Command Address (SCA), and FFE/DFE equalization.',
      example: 'On an E3.S PCIe Gen5 x4 15.36 TB eSSD rated at 14.8 GB/s sequential and 3.4M 4K random IOPS, a database thread submits a 4 KB read into NVMe Submission Queue 8 and rings its PCIe doorbell. The 12-core ARM SSD controller fetches the 64-byte SQE via DMA, translates the LBA in its 16 GB DRAM L2P table in 110 ns, dispatches a read command over ONFI 5.2 Channel 11 at 3,600 MT/s (waiting 40 µs for 3D TLC cell sensing and 1.2 µs for wire transfer), corrects 16 raw bit errors in the LDPC decoder, decrypts AES-256-XTS inline, DMAs the 4 KB page to host memory, and posts an MSI-X completion in ~52 µs total.',
      fields: [
        'Storage Systems',
        'High-Speed Interconnects',
        'Embedded Systems & Firmware',
        'Hardware Security & Cryptography'
      ],
      specs: [
        { label: 'Host Protocol & Queues', value: 'NVMe 2.x over PCIe Gen5/6 x4 · 64K SQ/CQ · 14–28 GB/s' },
        { label: 'Flash Bus (ONFI / OFNI)', value: '8–16× ONFI 5.2 / 6.0 Channels · 3,600–4,800 MT/s · SCA' },
        { label: 'Controller & Protection', value: 'Multi-Core ARM FTL + DRAM L2P + Tantalum PLP Capacitors' },
        { label: 'Media & Security', value: '200+ Layer 3D TLC/QLC NAND · LDPC + TCG Opal AES-256-XTS' }
      ],
      submodules: [
        {
          name: 'NVMe 2.x Host Front-End (64K SQ/CQ)',
          role: 'PCIe Gen5/6 DMA engine managing lockless per-core Submission/Completion ring buffers, namespaces, and MSI-X',
          color: '#DC2626'
        },
        {
          name: 'ARM SSD Controller & FTL / DRAM L2P',
          role: 'Real-time embedded cores running Logical-to-Physical mapping, wear-leveling, garbage collection, and ZNS/FDP placement',
          color: '#B91C1C'
        },
        {
          name: '8–16 Channel ONFI 5.2 / 6.0 Flash Bus',
          role: '3,600–4,800 MT/s NV-LPDDR4 parallel flash channels featuring Separate Command Address (SCA) and FFE/DFE equalization',
          color: '#EA580C'
        },
        {
          name: '3D TLC/QLC NAND Packages & LDPC ECC',
          role: 'High-density vertical charge-trap NAND die stacks paired with soft-decision LDPC error correction engines',
          color: '#EF4444'
        },
        {
          name: 'PLP Capacitor Bank & TCG Opal Crypto',
          role: 'Tantalum/polymer energy holdup bank guaranteeing atomic metadata flush on power cut plus inline AES-256-XTS engine',
          color: '#7C3AED'
        }
      ],
      connections: [
        { targetId: 'pcie-fabric', relation: 'Connects to the host CPU Root Complex via PCIe Gen5/6 x4/x8 lanes for DMA transfers and MSI-X completions' },
        { targetId: 'os-kernel', relation: 'Interfaces directly with the OS multi-queue blk-mq NVMe driver and io_uring asynchronous I/O rings' },
        { targetId: 'tcg-security', relation: 'Implements TCG Opal 2.0 Self-Encrypting Drive key locking, instant crypto-erase, and SPDM attestation' },
        { targetId: 'hbf-stack', relation: 'Shares 3D NAND flash cell technology while targeting massive block-level persistence over ONFI channels' }
      ]
    },

    {
      id: 'os-kernel',
      track: 'classic',
      layer: 'per-module',
      number: '17',
      acronym: 'OS KERNEL',
      title: 'Operating System Kernel & Driver Submodule Internals',
      subtitle: 'Ring 0/EL1 Privilege Boundary, EEVDF Scheduler, VMM, VFS/Page Cache, blk-mq/io_uring & VFIO/IOMMU Drivers',
      aliases: [
        'OS Kernel', 'Linux Kernel', 'Ring 0', 'EL1', 'EEVDF', 'CFS', 'scheduler',
        'VMM', 'Virtual Memory Manager', 'VFS', 'Page Cache', 'blk-mq', 'io_uring',
        'VFIO', 'MSI-X', 'DMA ring', 'Slab', 'Buddy allocator', 'device driver'
      ],
      imagePath: 'assets/images/17-os-kernel.png',
      accentColor: '#059669',
      whatItDoes: 'The Operating System Kernel runs in privileged hardware mode (x86 Ring 0 / ARM64 EL1) to virtualize, schedule, and protect all CPU cores, physical memory frames, storage queues, and accelerator devices across isolated user-space processes and containers (Ring 3 / EL0). Its core subsystems cooperate continuously: the EEVDF/CFS Scheduler allocates CPU time with NUMA awareness, the Virtual Memory Manager (VMM) builds hardware radix page tables and handles page faults, the VFS and Page Cache accelerate file I/O in DRAM, and the Multi-Queue Block (`blk-mq` / `io_uring`) and Network stacks drive NVMe SSDs and SmartNICs via MSI-X interrupts and DMA ring buffers. For cloud VMs and AI runtimes, VFIO/IOMMU and CXL/GPU drivers grant safe, near-native hardware pass-through without sacrificing multi-tenant isolation.',
      example: 'When an AI training dataloader submits a batch of 64 asynchronous 128 KB reads via Linux `io_uring_enter()`, the kernel skips 63 separate `SYSCALL` transitions, pins user buffers through the VMM and IOMMU into scatter-gather DMA descriptors on `blk-mq` per-core queue 12, and invokes the NVMe driver to ring hardware doorbell 12. Just 58 µs later, the eSSD finishes DMA and asserts MSI-X interrupt vector 74 on Core 12; the ISR posts 64 completions into the shared `io_uring` CQ ring, and the EEVDF scheduler wakes the worker thread within 14 µs based on its earliest virtual deadline.',
      fields: [
        'Operating Systems',
        'Systems Software',
        'Memory Systems',
        'Storage Systems'
      ],
      specs: [
        { label: 'Privilege & Syscall ABI', value: 'Ring 0 / EL1 Isolation · SYSCALL ~50 ns · io_uring Lockless' },
        { label: 'CPU Scheduling', value: 'EEVDF / CFS Virtual-Deadline · NUMA & Cgroup Topology' },
        { label: 'Memory Management', value: '4/5-Level Page Tables · Buddy/Slab Allocators · THP' },
        { label: 'I/O & Accelerator Paths', value: 'blk-mq Multi-Queue · VFIO/IOMMU Pass-Through · MSI-X' }
      ],
      submodules: [
        {
          name: 'Syscall Gate & Privilege Boundary',
          role: 'Controlled Ring 3 → Ring 0 entry, namespaces, cgroups, and seccomp sandboxing for multi-tenant processes',
          color: '#059669'
        },
        {
          name: 'EEVDF / CFS CPU Scheduler',
          role: 'Latency-aware virtual-deadline task dispatcher balancing per-core runqueues, SMT siblings, and NUMA locality',
          color: '#10B981'
        },
        {
          name: 'Virtual Memory Manager (VMM)',
          role: 'Page Fault (#PF) handler, radix page table builder, Buddy/Slab frame allocators, and CXL/NUMA tier balancing',
          color: '#0D9488'
        },
        {
          name: 'VFS, Page Cache & blk-mq / io_uring',
          role: 'Unified POSIX file abstraction, DRAM block caching, lock-free io_uring rings, and multi-queue NVMe/network drivers',
          color: '#047857'
        },
        {
          name: 'VFIO / IOMMU & MSI-X / DMA Engine',
          role: 'Safe GPU/DPU/CXL device pass-through, scatter-gather DMA ring setup, and per-core MSI-X interrupt routing',
          color: '#2563EB'
        }
      ],
      connections: [
        { targetId: 'fullstack-os-hw', relation: 'Forms the central privileged software orchestration stratum uniting applications with hardware buses' },
        { targetId: 'mmu-tlb', relation: 'Populates radix page tables read by the Hardware PTW, flushes TLBs via shootdowns, and services #PF faults' },
        { targetId: 'cpu-internals', relation: 'Schedules threads onto physical cores and responds to timer, syscall, and MSI-X hardware exceptions' },
        { targetId: 'nvme-essd-onfi', relation: 'Submits lock-free blk-mq and io_uring block requests directly into NVMe 2.x Submission Queue rings' }
      ]
    }
  ]
};
