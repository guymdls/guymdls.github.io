/* ==========================================================================
   Isometric Computing Architecture Atlas v2 — Dataset & Visual Extensions
   Layers L4 (NVMe Storage Topologies & Virtualization) & L5 (AI Workloads)
   Plates #18 – #29 · Classic Browser Script (HTTP + file:// compatible)
   ========================================================================== */

(function () {
  'use strict';

  if (!window.ATLAS_DATA) {
    window.ATLAS_DATA = { layers: [], fields: [], signalPaths: [], entities: [] };
  }
  if (!Array.isArray(window.ATLAS_DATA.layers)) window.ATLAS_DATA.layers = [];
  if (!Array.isArray(window.ATLAS_DATA.fields)) window.ATLAS_DATA.fields = [];
  if (!Array.isArray(window.ATLAS_DATA.entities)) window.ATLAS_DATA.entities = [];
  if (!window.ATLAS_VISUALS) window.ATLAS_VISUALS = {};

  /* ------------------------------------------------------------------------
     1. APPEND L4 & L5 ARCHITECTURAL STRATA (Idempotent)
     ------------------------------------------------------------------------ */
  var newLayers = [
    {
      id: 'nvme-topologies',
      code: 'L4',
      name: 'NVMe Storage Topologies & Virtualization',
      shortName: 'NVMe Topologies',
      description: 'Host-to-flash attachment, SR-IOV hardware virtualization, dual-port active-active HA, NVMe over Fabrics (RDMA/TCP), GPUDirect P2P DMA, and ZNS/FDP/computational namespaces.',
      color: '#DC2626'
    },
    {
      id: 'ai-workloads',
      code: 'L5',
      name: 'AI Workload Architectures & Data Paths',
      shortName: 'AI Workloads',
      description: 'End-to-end hardware, memory, interconnect, and storage stress profiles across distributed pre-training, prefill/decode inference, RAG, vector databases, RLHF/LoRA, and checkpointing.',
      color: '#7C3AED'
    }
  ];

  newLayers.forEach(function (layer) {
    var exists = window.ATLAS_DATA.layers.some(function (existing) {
      return existing && existing.id === layer.id;
    });
    if (!exists) {
      window.ATLAS_DATA.layers.push(layer);
    }
  });

  /* ------------------------------------------------------------------------
     2. EXTEND CANONICAL ENGINEERING FIELDS (Idempotent)
     ------------------------------------------------------------------------ */
  var newFields = [
    'Virtualization & Cloud Systems'
  ];

  newFields.forEach(function (field) {
    if (window.ATLAS_DATA.fields.indexOf(field) === -1) {
      window.ATLAS_DATA.fields.push(field);
    }
  });

  /* ------------------------------------------------------------------------
     3. APPEND PLATES #18 – #29 (L4 NVMe Topologies & L5 AI Workloads)
     ------------------------------------------------------------------------ */
  var newEntities = [
    /* ======================================================================
       LAYER 4 — NVMe STORAGE TOPOLOGIES & VIRTUALIZATION (18–23)
       ====================================================================== */
    {
      id: 'nvme-direct-switch',
      number: '18',
      layer: 'nvme-topologies',
      category: 'Host Attachment & PCIe JBOF Topologies',
      acronym: 'NVMe DIRECT / SW',
      title: 'Direct-Attached NVMe & High-Radix PCIe Switch Topologies',
      subtitle: 'CPU Root Complex x4 Direct Lanes vs 64–144 Lane PCIe Gen5/Gen6 Switch JBOF Fan-Out, Lockless MSI-X Queues & io_uring vs SPDK',
      aliases: [
        'Direct-Attached NVMe', 'DAS NVMe', 'PCIe Switch', 'JBOF', 'Just a Bunch of Flash',
        'M.2', 'U.2', 'E3.S', 'E1.S', 'MCIO', 'Root Complex', 'io_uring', 'IOPOLL',
        'SPDK', 'blk-mq', 'MSI-X', 'Submission Queue', 'Completion Queue', 'oversubscription'
      ],
      imagePath: '',
      accentColor: '#DC2626',
      whatItDoes: 'Direct-attached NVMe wires M.2, U.2, or EDSFF E3.S/E1.S drives straight into CPU PCIe Gen5/Gen6 Root Complex `x4` ports (via MCIO cables or backplane traces) for minimum latency, whereas high-density storage servers and JBOFs interpose 64- to 144-lane non-blocking PCIe switches (such as Broadcom Atlas 2/3 or Microchip Switchtec) to fan a single `x16` host trunk out to 24–48 SSDs with controlled bandwidth oversubscription. At the host interface, every NVMe controller exposes up to 64K Submission and Completion Queue (`SQ`/`CQ`) pairs pinned 1:1 to physical CPU cores with dedicated MSI-X interrupt vectors, completely eliminating legacy HBA spinlock contention. Software stacks choose between the Linux kernel multi-queue path (`blk-mq` + `io_uring` with `IORING_SETUP_IOPOLL` / `SQPOLL`) for POSIX/filesystem safety and user-space `SPDK` (`vfio-pci` polled-mode drivers) to bypass syscalls, context switches, and interrupts altogether when driving >10M IOPS per socket.',
      example: 'A 2U all-flash storage node attaches 8 E3.S PCIe Gen5 x4 SSDs directly to CPU Socket 0 (delivering 8 × 14.8 GB/s = 118.4 GB/s line-rate sequential read with zero switch hop at 51 µs 4K latency) while a second PCIe Gen6 x16 MCIO host port connects to a 100-lane PCIe switch fanning out to 20 capacity QLC E3.S drives at a 2.5:1 oversubscription ratio (120 GB/s upstream cap). Running `SPDK` user-space NVMe PMDs pinned across just 6 Zen 5 cores polling dedicated `SQ`/`CQ` rings in L3-resident hugepages, the server sustains 19.6M random 4 KB read IOPS (~3.26M IOPS per core) at 54 µs p99 latency—compared to ~850K IOPS per core on interrupt-driven POSIX `pread()`.',
      fields: [
        'Storage Systems',
        'High-Speed Interconnects',
        'Operating Systems',
        'Data Center Infrastructure'
      ],
      specs: [
        { label: 'Direct CPU Attachment', value: 'x4 PCIe Gen5 (15.8 GB/s) / Gen6 (31.5 GB/s) · 0 Switch Hops' },
        { label: 'PCIe Switch JBOF Fan-Out', value: '64–144 Lanes · x16 Upstream → 24–48× x4 SSDs (~110–150 ns Hop)' },
        { label: 'Core-Affine Queue Model', value: 'Up to 64K Lockless SQ/CQ Pairs + Per-Core MSI-X Vectors' },
        { label: 'Host Software Stacks', value: 'Linux blk-mq / io_uring IOPOLL vs User-Space SPDK (>3M IOPS/core)' }
      ],
      submodules: [
        {
          name: 'CPU Root Complex Direct x4 Ports',
          role: 'Bifurcated x16 → 4×x4 CPU I/O die lanes feeding MCIO/EDSFF bays with lowest latency and zero oversubscription',
          color: '#2563EB'
        },
        {
          name: 'High-Radix PCIe Gen5/6 Switch Fabric',
          role: '64–144 lane crossbar switch aggregating 24–48 downstream SSDs onto x16 host trunks and enabling P2P DMA',
          color: '#D97706'
        },
        {
          name: 'Per-Core NVMe SQ/CQ & Doorbell Rings',
          role: 'Lock-free 64B Submission and 16B Completion circular buffers in host RAM triggered via MMIO BAR0 doorbell writes',
          color: '#DC2626'
        },
        {
          name: 'Kernel blk-mq & io_uring Polled Path',
          role: 'Batched asynchronous ring submission with optional SQPOLL/IOPOLL modes avoiding syscall and IRQ storms',
          color: '#059669'
        },
        {
          name: 'SPDK User-Space Polled-Mode Driver',
          role: 'Zero-copy Ring 3 NVMe driver over VFIO/UIO hugepages eliminating kernel transitions for multi-million IOPS/core',
          color: '#7C3AED'
        }
      ],
      connections: [
        { targetId: 'pcie-fabric', relation: 'Bifurcates CPU Root Complex x16 ports into x4 SSD links or fans out JBOF enclosures via high-radix PCIe switches' },
        { targetId: 'nvme-essd-onfi', relation: 'Terminates host MMIO doorbells and scatter-gather PRP/SGL DMA descriptors at the eSSD controller front-end' },
        { targetId: 'os-kernel', relation: 'Maps per-CPU blk-mq hardware dispatch queues and io_uring rings—or detaches via VFIO for user-space SPDK polling' },
        { targetId: 'nvme-gpudirect-p2p', relation: 'Provides the shared PCIe switch hierarchy required for direct SSD-to-GPU peer-to-peer DMA transfers' }
      ]
    },

    {
      id: 'nvme-sriov-vfio',
      number: '19',
      layer: 'nvme-topologies',
      category: 'Hardware I/O Virtualization & Cloud Storage',
      acronym: 'NVMe SR-IOV',
      title: 'NVMe SR-IOV, Namespace Virtualization & VFIO Pass-Through',
      subtitle: '1 Physical Function + 32–128 Virtual Functions, Secondary Controllers, IOMMU DMA Isolation, NSID Partitioning & Live Migration',
      aliases: [
        'NVMe SR-IOV', 'SR-IOV', 'Single Root I/O Virtualization', 'Physical Function', 'PF',
        'Virtual Function', 'VF', 'Secondary Controller', 'VFIO', 'IOMMU', 'VT-d', 'AMD-Vi',
        'SMMUv3', 'NSID', 'Private Namespace', 'Shared Namespace', 'vhost-user-blk', 'VirtIO-blk',
        'NVMe Live Migration', 'Scalable IOV', 'SIOV'
      ],
      imagePath: '',
      accentColor: '#B91C1C',
      whatItDoes: 'NVMe Single Root I/O Virtualization (`SR-IOV`) enables a single enterprise SSD to impersonate 32 to 128 independent PCIe storage devices in hardware: the hypervisor retains privileged control over the Physical Function (`PF`, Primary Controller), while assigning lightweight Virtual Functions (`VFs`, NVMe Secondary Controllers) directly into untrusted multi-tenant VMs via `VFIO`. Each `VF` exposes its own isolated PCIe configuration space, BAR0 doorbell aperture, Submission/Completion Queue budget, and interrupt vectors, so guest OS NVMe drivers submit I/O directly to the SSD without VM-exit (`VMEXIT`) traps—while the host CPU IOMMU (`Intel VT-d` / `AMD-Vi` / `ARM SMMUv3`) translates Guest Physical Addresses (`GPA → HPA`) in hardware to prevent rogue cross-tenant DMA. On the flash backend, NVMe Namespace Management carves raw NAND capacity into hardware-isolated Private Namespaces (`NSID` per tenant with per-VF IOPS/MBps QoS token buckets and unique AES-256 keys) or Shared Namespaces, contrasting with software-defined `vhost-user-blk` / `VirtIO` and NVMe 2.x dirty-page tracking for stateful VM Live Migration.',
      example: 'On a bare-metal cloud hypervisor hosting 64 isolated Kubernetes Kata/Firecracker microVMs over two 30.72 TB PCIe Gen5 E3.S SSDs, the host PF driver (`nvme0`) runs `nvme virt-mgmt` to assign 4 `SQ`/`CQ` pairs and 4 MSI-X vectors to each of 32 SR-IOV VFs per drive, creates 32 Private Namespaces (`480 GB` each) with hardware QoS ceilings of `100K IOPS` and `450 MB/s`, and binds every VF to `vfio-pci`. Inside Guest VM #19, the stock Linux NVMe driver rings its VF BAR0 doorbell directly, achieving 55 µs 4 KB read latency and zero hypervisor CPU overhead—within 3 µs of bare metal—until a maintenance event triggers NVMe 2.1 Live Migration controller state serialization and IOMMU dirty-bitmap tracking to seamlessly relocate the VM in <280 ms downtime.',
      fields: [
        'Virtualization & Cloud Systems',
        'Storage Systems',
        'Operating Systems',
        'Hardware Security & Cryptography'
      ],
      specs: [
        { label: 'SR-IOV Topology', value: '1 Primary PF + 32–128 Secondary VF Controllers per SSD' },
        { label: 'Address & IRQ Isolation', value: 'VFIO + IOMMU 2-Stage DMA Translation + Posted MSI-X IRQs' },
        { label: 'Namespace & QoS Control', value: 'Dynamic NSID Carving · Per-VF IOPS/BW Token Buckets · Crypto Keys' },
        { label: 'Virtualization Overhead', value: '+2–4 µs Direct VFIO vs +15–40 µs VirtIO / vhost-user-blk' }
      ],
      submodules: [
        {
          name: 'Primary Physical Function (PF)',
          role: 'Hypervisor-owned NVMe admin controller managing VFs, namespace creation, firmware updates, and telemetry',
          color: '#B91C1C'
        },
        {
          name: 'Secondary Controller VFs (32–128×)',
          role: 'Hardware-sliced virtual PCIe endpoints granting each VM dedicated BAR0 doorbells and SQ/CQ queue slices',
          color: '#DC2626'
        },
        {
          name: 'VFIO Pass-Through & IOMMU Remapper',
          role: 'Hardware GPA→HPA DMA page-table enforcement and Posted Interrupt delivery bypassing hypervisor VMEXITs',
          color: '#2563EB'
        },
        {
          name: 'Namespace Table & Hardware QoS Shaper',
          role: 'Private/Shared NSID LBA isolation with per-namespace AES-256-XTS encryption keys and noisy-neighbor rate limiters',
          color: '#D97706'
        },
        {
          name: 'NVMe 2.1 Live Migration & vhost Fallback',
          role: 'Controller suspend/serialize commands and IOMMU dirty-RAM logging enabling stateful VM mobility across hosts',
          color: '#7C3AED'
        }
      ],
      connections: [
        { targetId: 'mmu-tlb', relation: 'Relies on the system IOMMU and IOTLB to translate guest VM DMA addresses and enforce strict tenant memory isolation' },
        { targetId: 'os-kernel', relation: 'Exposes Secondary Controller VFs through the Linux VFIO framework straight into QEMU/KVM guest address spaces' },
        { targetId: 'nvme-essd-onfi', relation: 'Partitions the physical eSSD queue engine, DRAM L2P namespace tables, and TCG Opal key slots across 32–128 VFs' },
        { targetId: 'nvme-direct-switch', relation: 'Multiplies physical PCIe Root Complex and switch downstream ports into hundreds of isolated cloud block devices' }
      ]
    },

    {
      id: 'nvme-dualport-ha',
      number: '20',
      layer: 'nvme-topologies',
      category: 'High-Availability Multipathing & Storage Clustering',
      acronym: 'DUAL-PORT / ANA',
      title: 'Dual-Port NVMe (2×2 Lanes), Active-Active HA & ANA Multipathing',
      subtitle: 'Electrically Isolated 2×x2 U.3/E3.S Drive Ports, Passive Midplane, Dual Storage Controllers, ANA States & NVMe Reservations',
      aliases: [
        'Dual-Port NVMe', '2x2 PCIe', 'Active-Active HA', 'High Availability', 'ANA',
        'Asymmetric Namespace Access', 'ANA Optimized', 'ANA Non-Optimized', 'ANA Inaccessible',
        'NVMe Multipathing', 'nvme-multipath', 'NVMe Reservations', 'fencing', 'split-brain',
        'U.3', 'EDSFF E3.S', 'passive midplane', 'PERST#'
      ],
      imagePath: '',
      accentColor: '#EA580C',
      whatItDoes: 'Mission-critical enterprise storage arrays eliminate single points of failure without sacrificing NVMe latency by bifurcating each U.3 or EDSFF E3.S SSD edge connector (`x4` physical lanes) into two completely independent `x2` PCIe ports (`Port A` and `Port B`), routed across a passive zero-logic midplane to redundant active-active Storage Controllers A and B. Each port maintains separate PCIe link state machines, independent reference clocks (`REFCLK`), isolated reset pins (`PERST#`), and non-interfering fault domains so a kernel panic, PCIe link drop, or hot-swap replacement of Controller A never disrupts Controller B’s in-flight DMA to the shared Namespace. Across the dual controllers, Asymmetric Namespace Access (`ANA`) advertises per-group path states (`ANA Optimized`, `ANA Non-Optimized` traversing an inter-controller NTB/PCIe mirror link, `ANA Inaccessible`, or `ANA Change`) to host native `nvme-multipath` drivers, while NVMe Reservations enforce atomic hardware write-exclusive fencing to prevent split-brain corruption.',
      example: 'In a 2U 24-bay E3.S PCIe Gen5 dual-controller enterprise SAN shelf, an `ENPWR` dual-port pin forces every 30.72 TB SSD into `2×x2` Gen5 mode (7.9 GB/s full-duplex per port, 15.8 GB/s aggregate). Namespace Group 1 (`NSID 1..12`) advertises `ANA Optimized` on Controller A (19 µs fabric+SSD latency) and `ANA Non-Optimized` on Controller B (+11 µs over a 64 GB/s PCIe NTB inter-controller mirror). When Controller A suffers an uncorrectable DRAM UE and resets, its `PERST#_A` assertion clears Port A queues in <2 ms without touching Port B; Controller B’s NVMe Reservation `Write Exclusive - Registrants Only` key preempts stale A-side DMA, promotes Group 1 to `ANA Optimized`, and notifies 128 connected database hosts via Asynchronous Event Notifications (`AEN`) with zero dropped transactions.',
      fields: [
        'Storage Systems',
        'Data Center Infrastructure',
        'High-Speed Interconnects',
        'Embedded Systems & Firmware'
      ],
      specs: [
        { label: 'Drive Link Bifurcation', value: 'Dual-Port 2×x2 PCIe Gen5/Gen6 (7.9 / 15.8 GB/s per Port)' },
        { label: 'Electrical Fault Isolation', value: 'Independent PERST#, REFCLK, SMBus/MCTP & Passive Midplane' },
        { label: 'ANA Path States', value: 'Optimized · Non-Optimized · Inaccessible · Persistent Loss · Change' },
        { label: 'Failover & Split-Brain', value: 'AEN + Native nvme-multipath (<50 ms) · Atomic NVMe Reservations' }
      ],
      submodules: [
        {
          name: 'Dual-Port E3.S / U.3 Front-End (Port A & B)',
          role: 'Bifurcated 2×x2 PCIe PHY/MAC complexes inside the SSD with isolated PERST# resets and independent SQ/CQ state',
          color: '#EA580C'
        },
        {
          name: 'Zero-SPOF Passive Enclosure Midplane',
          role: 'Active-component-free PCB routing Port A to Controller Sled A, Port B to Sled B, and dual 12V/48V power rails',
          color: '#D97706'
        },
        {
          name: 'Redundant Storage Controllers & NTB Link',
          role: 'Active-active HA head nodes cross-linked via PCIe Non-Transparent Bridging (NTB) or RDMA write-cache mirroring',
          color: '#2563EB'
        },
        {
          name: 'ANA Log Page & AEN State Machine',
          role: 'Dynamic Asymmetric Namespace Access group descriptors steering hosts toward direct local-owner SSD paths',
          color: '#059669'
        },
        {
          name: 'NVMe Reservations & Cluster Fencing',
          role: 'Persistent PR-key registration, preempt-and-abort semantics, and atomic write-exclusive locks preventing split-brain',
          color: '#DC2626'
        }
      ],
      connections: [
        { targetId: 'nvme-essd-onfi', relation: 'Splits the eSSD x4 host PHY into two isolated x2 ports sharing a coherent PLP-protected FTL and NAND pool' },
        { targetId: 'pcie-fabric', relation: 'Routes redundant Port A and Port B x2 links from dual controller switches across a hot-swappable passive midplane' },
        { targetId: 'nvme-of-rdma-tcp', relation: 'Exposes dual-controller HA flash enclosures to cluster hosts via multipath NVMe/RDMA, NVMe/TCP, or FC-NVMe targets' },
        { targetId: 'os-kernel', relation: 'Integrates directly with in-kernel Linux nvme-multipath I/O policies (round-robin, numa, queue-depth) and AEN handlers' }
      ]
    },

    {
      id: 'nvme-of-rdma-tcp',
      number: '21',
      layer: 'nvme-topologies',
      category: 'Disaggregated Storage Fabrics',
      acronym: 'NVMe-oF',
      title: 'NVMe over Fabrics — RDMA (RoCEv2 / InfiniBand), TCP & FC-NVMe',
      subtitle: 'Command/Response Capsules, SGL Memory Descriptors, Zero-Copy NVMe/RDMA (~15 µs), Ubiquitous NVMe/TCP & SAN Disaggregation',
      aliases: [
        'NVMe-oF', 'NVMe over Fabrics', 'NVMe/RDMA', 'NVMe/TCP', 'FC-NVMe', 'RoCEv2',
        'InfiniBand', 'iWARP', 'NVMe Capsule', 'SGL', 'Scatter-Gather List', 'NQN',
        'NVMe Qualified Name', 'Discovery Controller', 'CDC', 'PDU', 'disaggregated storage',
        'DPU storage offload', 'SNAP'
      ],
      imagePath: '',
      accentColor: '#DC2626',
      whatItDoes: 'NVMe over Fabrics (`NVMe-oF`) extends the parallel, lockless NVMe queue model across rack- and cluster-scale networks so disaggregated flash shelves look like local SSDs with only 10–30 µs of added network latency, eliminating stranded local drive capacity. Rather than translating NVMe into legacy SCSI (`iSCSI`), `NVMe-oF` encapsulates native 64-byte Submission and 16-byte Completion entries inside Capsules carrying Scatter-Gather Lists (`SGLs`) addressed to remote NVMe Qualified Names (`NQNs`). It supports three primary transport bindings: `NVMe/RDMA` over lossless `RoCEv2` or `InfiniBand` (using RNIC/DPU Queue Pairs `SEND` / `RDMA READ` / `RDMA WRITE` for zero-copy kernel-bypass transfers at ~15–25 µs overhead), `NVMe/TCP` over standard routed Leaf-Spine Ethernet (wrapping capsules in TCP PDUs with hardware CRC32C/TLS offload on SmartNICs at ~35–60 µs), and `FC-NVMe` over existing 64G/128G Fibre Channel enterprise SAN fabrics.',
      example: 'An AI/cloud cluster disaggregates 4.6 PB of flash into four 2U E3.S JBOF target nodes—each armed with dual 400GbE SmartNICs/DPUs and 32 PCIe Gen5 SSDs—serving 256 diskless compute blades over a Leaf-Spine RoCEv2 fabric (PFC + ECN enabled). When a compute host issues a 128 KB read to remote namespace `nqn.2026-01.io.atlas:pool04`, its local DPU posts an NVMe Command Capsule via RDMA `SEND` in 1.8 µs; the target DPU fetches data via P2P DMA from the local SSD in 52 µs, executes a hardware one-sided `RDMA WRITE` straight into the initiator’s pinned host buffer in 3.1 µs at 48 GB/s line rate, and returns the 16-byte Response Capsule—delivering 58 µs end-to-end network storage latency with zero target CPU copies.',
      fields: [
        'Storage Systems',
        'High-Performance Networking',
        'Data Center Infrastructure',
        'Virtualization & Cloud Systems'
      ],
      specs: [
        { label: 'NVMe/RDMA (RoCEv2 / IB)', value: '+12–25 µs Fabric Overhead · Zero-Copy Hardware QP Offload' },
        { label: 'NVMe/TCP (Routed Ethernet)', value: '+30–65 µs Overhead · Standard Leaf-Spine · TLS 1.3 + CRC32C' },
        { label: 'Capsule & Addressing', value: '64B Cmd / 16B Rsp Capsules · SGL Descriptors · NQN + CDC Discovery' },
        { label: 'Target Throughput', value: '400G / 800G SmartNIC/DPU Line Rate (~48–96 GB/s per Port)' }
      ],
      submodules: [
        {
          name: 'NVMe Capsule & SGL Framing Layer',
          role: 'Transport-agnostic encapsulation of NVMe Admin/I/O commands, completions, and in-capsule or SGL data pointers',
          color: '#DC2626'
        },
        {
          name: 'NVMe/RDMA Zero-Copy Transport',
          role: 'RoCEv2 / InfiniBand Queue Pair engine using one-sided RDMA READ/WRITE to move blocks without CPU intervention',
          color: '#0284C7'
        },
        {
          name: 'NVMe/TCP & Hardware Offload Engine',
          role: 'Ubiquitous TCP PDU framing (ICReq, H2CData, C2HData) accelerated by NIC/DPU TLS, TOE, and digest engines',
          color: '#2563EB'
        },
        {
          name: 'DPU SNAP / Bare-Metal Emulation',
          role: 'SmartNIC PCIe root-emulation presenting remote NVMe-oF namespaces to an unmodified host OS as local physical NVMe drives',
          color: '#7C3AED'
        },
        {
          name: 'Centralized Discovery Controller (CDC)',
          role: 'Fabric-wide NQN registry, zoning enforcement, and TP8010 pull-registration automating multipath discovery',
          color: '#059669'
        }
      ],
      connections: [
        { targetId: 'nic-dpu-fabric', relation: 'Executes zero-copy RDMA Queue Pair transfers, DPU NVMe-SNAP emulation, and 400G/800G Ethernet PDU framing' },
        { targetId: 'nvme-essd-onfi', relation: 'Pools dozens of local E3.S PCIe Gen5/Gen6 eSSDs behind fabric target controllers into elastic cluster-wide namespaces' },
        { targetId: 'nvme-dualport-ha', relation: 'Combines multipath fabric connections with ANA-aware dual-controller shelves for lossless storage high availability' },
        { targetId: 'ai-data-checkpoint-pipeline', relation: 'Provides the high-bandwidth disaggregated flash tier absorbing synchronized multi-terabyte GPU cluster checkpoints' }
      ]
    },

    {
      id: 'nvme-gpudirect-p2p',
      number: '22',
      layer: 'nvme-topologies',
      category: 'Accelerator Peer-to-Peer Storage DMA',
      acronym: 'GDS / P2P DMA',
      title: 'GPUDirect Storage (GDS), PCIe Peer-to-Peer DMA & CMB / PMR',
      subtitle: 'Zero-Bounce cuFile / nvidia-fs DMA into GPU HBM3E BAR1, PCIe 6.0 Switch Crossbars, SSD CMB Queues & Persistent Memory Regions',
      aliases: [
        'GPUDirect Storage', 'GDS', 'PCIe Peer-to-Peer', 'P2P DMA', 'cuFile', 'nvidia-fs',
        'dma-buf', 'P2PDMA', 'BAR1 aperture', 'bounce buffer', 'CMB', 'Controller Memory Buffer',
        'PMR', 'Persistent Memory Region', 'BaM', 'Big Accelerator Memory', 'PCIe ACS'
      ],
      imagePath: '',
      accentColor: '#EA580C',
      whatItDoes: 'Traditional storage-to-GPU I/O forces every tensor block through a costly double-copy detour: the NVMe SSD DMAs into a host OS `DDR5` page-cache bounce buffer, wakes a CPU thread, and triggers a second CUDA `host-to-device` DMA back out onto PCIe—wasting CPU cycles, saturating host memory channels, and doubling latency. GPUDirect Storage (`GDS`, `cuFile` + `nvidia-fs` / Linux `dma-buf` `P2PDMA`) eliminates the CPU and `DDR5` bounce buffer entirely: the GPU exposes physical `HBM3E` frames through a resizable PCIe `BAR1` address aperture, and the NVMe driver programs those bus addresses directly into the SSD’s PRP/SGL DMA descriptors so blocks flow straight across a local PCIe Gen5/Gen6 Switch between colocated SSDs and GPUs. Going even further, NVMe Controller Memory Buffers (`CMB`) and Persistent Memory Regions (`PMR`) expose byte-addressable SRAM/DRAM (backed by PLP capacitors) directly on the SSD’s own PCIe BARs, enabling GPU threads or RDMA NICs to place `SQ`/`CQ` rings on-drive or perform sub-microsecond load/store writes without host RAM.',
      example: 'Inside an 8-GPU ORv3 compute sled where each GPU shares a local 144-lane PCIe Gen6 switch with four E3.S Gen5/Gen6 NVMe SSDs and an 800G NIC (with PCIe ACS P2P redirect disabled for direct switch routing), restoring a 1.6 TB FP8 model checkpoint via POSIX `read()` + `cudaMemcpyAsync()` bottlenecks on dual-socket DDR5 memory channels at 78 GB/s while burning 48 CPU cores at 90% utilization. Switching to `cuFileRead()` over GDS programs GPU `BAR1` HBM3E physical addresses straight into the 32 local SSD DMA engines, sustaining 392 GB/s aggregate sled throughput (~49 GB/s per GPU), cutting checkpoint restore from 20.5 s down to 4.1 s, and dropping host CPU utilization below 6%.',
      fields: [
        'Parallel & AI Computing',
        'Storage Systems',
        'High-Speed Interconnects',
        'Memory Systems'
      ],
      specs: [
        { label: 'P2P Sled Throughput', value: '50–115+ GB/s per GPU · 400–850+ GB/s per 8-GPU Sled (Gen5/6)' },
        { label: 'Host Bounce Elimination', value: '0 DDR5 Copies · ~2–3× Lower Latency · >85% Less Host CPU' },
        { label: 'PCIe BAR Apertures', value: 'Resizable GPU BAR1 (Full HBM3E) + SSD BAR2/4 CMB & PMR' },
        { label: 'Kernel & API Stack', value: 'NVIDIA cuFile / KvikIO · nvidia-fs · Linux PCI P2PDMA / dma-buf' }
      ],
      submodules: [
        {
          name: 'cuFile API & nvidia-fs / dma-buf Driver',
          role: 'Resolves file extents (XFS/EXT4/raw/NVMe-oF) and translates GPU virtual pointers into PCIe bus SGL addresses',
          color: '#059669'
        },
        {
          name: 'GPU Resizable BAR1 HBM3E Aperture',
          role: 'Exposes up to 192–288 GB of on-package HBM3E physical memory directly on the PCIe 64-bit MMIO address map',
          color: '#7C3AED'
        },
        {
          name: 'PCIe Gen5/Gen6 Switch P2P Crossbar',
          role: 'Routes TLP Memory Read/Write packets directly between downstream SSD ports and GPU ports without CPU RC hops',
          color: '#D97706'
        },
        {
          name: 'NVMe Controller Memory Buffer (CMB)',
          role: 'On-SSD SRAM/DRAM mapped to PCIe BAR space hosting SQ/CQ rings or GPU-initiated autonomous BaM doorbells',
          color: '#EA580C'
        },
        {
          name: 'NVMe Persistent Memory Region (PMR)',
          role: 'PLP-backed byte-addressable SSD DRAM window accepting sub-microsecond PCIe P2P writes for WAL/journal commits',
          color: '#DC2626'
        }
      ],
      connections: [
        { targetId: 'gpu-internals', relation: 'Exposes GPU HBM3E memory via Resizable BAR1 so NVMe DMA engines write tensors straight into accelerator memory' },
        { targetId: 'pcie-fabric', relation: 'Executes direct Peer-to-Peer TLP routing inside local PCIe Gen5/Gen6 switches without traversing CPU Root Complexes' },
        { targetId: 'dram-dimm', relation: 'Eliminates host DDR5 page-cache bounce buffers, preserving CPU memory bandwidth for tokenization and OS tasks' },
        { targetId: 'ai-data-checkpoint-pipeline', relation: 'Powers line-rate multimodal training ingestion and multi-hundred-GB/s asynchronous GPU checkpoint flushes' }
      ]
    },

    {
      id: 'nvme-zns-fdp-cs',
      number: '23',
      layer: 'nvme-topologies',
      category: 'Host-Managed Flash Placement & Near-Data Compute',
      acronym: 'ZNS / FDP / CS',
      title: 'Zoned Namespaces (ZNS), Flexible Data Placement (FDP) & Computational Storage',
      subtitle: 'WAF → 1.0 Sequential Zones, OCP FDP Reclaim Unit Handles (RUHs) Without App Rewrites & In-SSD Parquet/Vector Offload',
      aliases: [
        'ZNS', 'Zoned Namespaces', 'TP4053', 'FDP', 'Flexible Data Placement', 'TP4146',
        'Reclaim Unit', 'RUH', 'Reclaim Unit Handle', 'Placement Identifier', 'PID',
        'WAF', 'Write Amplification Factor', 'garbage collection', 'QLC NAND',
        'Computational Storage', 'TP4091', 'CSD', 'in-storage compute', 'CacheLib', 'RocksDB'
      ],
      imagePath: '',
      accentColor: '#B91C1C',
      whatItDoes: 'Conventional block SSDs hide 3D NAND’s write-once/erase-in-megabyte-superblocks physics behind an opaque Flash Translation Layer (`FTL`); when multi-tenant or LSM-tree workloads interleave hot WAL logs with cold SSTable compactions, valid and invalid pages mix inside superblocks, forcing relentless FTL Garbage Collection (`GC`) that balloons Write Amplification Factor (`WAF`) to `2.5–5×`, burns QLC/TLC endurance, and causes 10–50 ms p99.9 read latency spikes. Zoned Namespaces (`ZNS`, `TP4053`) expose NAND erase superblocks directly as sequential append-only zones (`Zone Append` + explicit host `Zone Reset`), shrinking SSD DRAM L2P tables by ~75% and locking device `WAF` at `1.0`, while Flexible Data Placement (`FDP`, `TP4146` / OCP 2.5) preserves standard random-write block semantics—allowing unmodified filesystems (`XFS`/`btrfs`) and engines (`CacheLib`/`RocksDB`) to tag writes with `io_uring` Placement Identifiers (`PIDs`) mapped to isolated SSD Reclaim Unit Handles (`RUHs`) so hot and cold lifecycles never collide. Complementing placement, NVMe Computational Storage (`TP4091`) embeds ARM/RISC-V/FPGA engines next to the internal ONFI flash bus (often exceeding external PCIe bandwidth) to execute Parquet predicate pushdown, LZ4/Zstd decompression, and vector distance filtering inside the drive.',
      example: 'On a 61.44 TB QLC E3.S SSD running multi-tenant RocksDB + Meta CacheLib under standard block I/O at 70/30 read/write mix, mixed-lifetime writes drive device `WAF` to `3.4×`, throttling sustained write throughput from 3.2 GB/s down to 910 MB/s and spiking p99.99 4 KB read latency to 18.4 ms during background GC storms. Enabling NVMe `FDP` with 8 Reclaim Unit Handles—routing WAL journals to `RUH 0`, L0/L1 compactions to `RUH 1–2`, and cold L4+ SSTables to `RUH 3–7` via `io_uring` `IoPrio`/Directive hints—drops `WAF` to `1.06×`, triples QLC drive lifetime, restores 3.1 GB/s steady writes, and clamps p99.99 read latency to 145 µs; meanwhile, offloading cold Parquet column scans to an in-SSD Computational Storage engine filters 22 GB/s across 16 internal ONFI channels while transferring only 1.1 GB/s of matching rows over PCIe.',
      fields: [
        'Storage Systems',
        'Systems Software',
        'Computer Architecture',
        'Embedded Systems & Firmware'
      ],
      specs: [
        { label: 'Write Amplification (WAF)', value: 'ZNS = 1.00× · FDP = 1.02–1.12× (vs 2.5–5× Legacy Block FTL)' },
        { label: 'ZNS Host Interface', value: 'Sequential Append-Only Zones (1–2 GB) · Zone Append · 75% Less SSD DRAM' },
        { label: 'FDP Stream Isolation', value: 'Standard Block LBA + 8–64 Reclaim Unit Handles (RUH) via io_uring PID' },
        { label: 'Computational Storage (CS)', value: 'TP4091 Compute Namespaces · Internal ONFI > External PCIe Filter BW' }
      ],
      submodules: [
        {
          name: 'ZNS Zone State Machine & Zone Append',
          role: 'Maps sequential zones 1:1 to NAND superblocks (Empty → Implicitly Open → Full → Reset) with queue-depth-free Zone Append',
          color: '#B91C1C'
        },
        {
          name: 'FDP Reclaim Unit Handles (RUH / RG)',
          role: 'Routes tagged host LBA writes into physically isolated NAND superblock streams without requiring append-only host rewrites',
          color: '#EA580C'
        },
        {
          name: 'Host Placement Hints (io_uring / RocksDB)',
          role: 'Passes NVMe Directive Placement IDs from LSM compaction levels and cache tiers straight through XFS/passthrough queues',
          color: '#059669'
        },
        {
          name: 'Superblock Erase & Deterministic QoS',
          role: 'Eliminates FTL valid-page copy-back thrashing, tripling QLC endurance and eliminating multi-millisecond read tail spikes',
          color: '#DC2626'
        },
        {
          name: 'In-SSD Computational Storage Engine',
          role: 'Sandboxed eBPF/WASM/ASIC accelerators beside SSD DRAM executing decompression, SQL/Parquet scans, and ANN pre-filtering',
          color: '#7C3AED'
        }
      ],
      connections: [
        { targetId: 'nvme-essd-onfi', relation: 'Aligns host ZNS zones and FDP Reclaim Units directly with physical 3D TLC/QLC erase superblocks across ONFI channels' },
        { targetId: 'cpu-internals', relation: 'Saves host CPU cycles and PCIe ingress bandwidth by pushing decompression, regex/SQL predicates, and ANN filters into the SSD' },
        { targetId: 'os-kernel', relation: 'Transports NVMe FDP Placement Identifiers and ZNS Zone Append commands via Linux io_uring_cmd and zoned block layers' },
        { targetId: 'ai-vector-db', relation: 'Delivers deterministic sub-150 µs p99.99 SSD read tail latency and near-data PQ distance filtering for DiskANN vector stores' }
      ]
    },

    /* ======================================================================
       LAYER 5 — AI WORKLOAD ARCHITECTURES & DATA PATHS (24–29)
       ====================================================================== */
    {
      id: 'ai-pretraining-3d',
      number: '24',
      layer: 'ai-workloads',
      category: 'Frontier Distributed Model Training',
      acronym: 'PRE-TRAINING',
      title: 'Frontier Distributed Pre-Training — TP, PP, FSDP & RDMA Collectives',
      subtitle: 'Mapping Trillion-Parameter GEMMs & 4D Parallelism (TP + CP + PP + FSDP/ZeRO-3) onto Tensor Cores, NVLink Domains & 800G RoCE/IB',
      aliases: [
        'Distributed Pre-Training', '3D Parallelism', '4D Parallelism', 'Tensor Parallelism', 'TP',
        'Pipeline Parallelism', 'PP', 'Context Parallelism', 'CP', 'Expert Parallelism', 'EP',
        'FSDP', 'Fully Sharded Data Parallel', 'ZeRO-3', 'AllReduce', 'ReduceScatter', 'AllGather',
        'AllToAll', 'NCCL', 'NVLink', 'UALink', 'FP8', 'MFU', 'Model FLOPs Utilization'
      ],
      imagePath: '',
      accentColor: '#7C3AED',
      whatItDoes: 'Training a frontier 1T–2T+ parameter foundation model requires ~16–32 bytes per parameter of active state (FP8/BF16 forward weights, gradients, FP32 master weights, and AdamW first/second moments = 16–32 TB before activations), vastly exceeding any single GPU’s 192–288 GB `HBM3E` capacity and demanding 4D hardware-aligned parallelism across thousands of accelerators. Tensor Parallelism (`TP=8`) and Context/Expert Parallelism (`CP`/`EP`) split individual layer matrix multiplies and MoE token routing inside high-radix `NVLink` / `UALink` scale-up domains (1.8 TB/s bidirectional per GPU) because every transformer block triggers synchronous `AllReduce`, `ReduceScatter`, or `AllToAll` barriers; Pipeline Parallelism (`PP` / `DualPipe`) partitions layer stages across racks with small point-to-point activation micro-batches; and `ZeRO-3` / `FSDP` shards optimizer states, gradients, and parameters across rail-optimized 400G/800G `RoCEv2` or `InfiniBand` scale-out fabrics, overlapping `AllGather` (before forward/backward) and `ReduceScatter` (after backward) behind dense FP8/BF16 Tensor Core GEMMs to sustain 45–58% Model FLOPs Utilization (`MFU`).',
      example: 'Pre-training a 1.2T-parameter dense/MoE model on 8,192 Blackwell-class GPUs (128 ORv3 64-GPU NVLink72 racks) configures `TP=8` × `PP=8` × `FSDP=128` at a global batch of 16M tokens. Within each 72-GPU liquid-cooled rack, `TP` `ReduceScatter`/`AllGather` collectives stream across 1.8 TB/s NVLink switches in <180 µs per layer while Tensor Cores execute FP8 GEMMs at ~2.2 PFLOPS sustained per GPU; across racks, eight rail-optimized 800GbE RoCEv2 NICs per 8-GPU tray overlap `FSDP` gradient `ReduceScatter` at 720 Gbps per GPU via GPUDirect RDMA with Adaptive Routing. Every 250 steps (18 minutes), the cluster snapshots 19.2 TB of sharded optimizer + model state to pinned DDR5 in 0.42 s and asynchronously flushes to `NVMe-oF` at 1.4 TB/s, preserving 96.4% effective training goodput.',
      fields: [
        'Parallel & AI Computing',
        'High-Performance Networking',
        'High-Speed Interconnects',
        'Memory Systems'
      ],
      specs: [
        { label: 'Dominant Bottlenecks', value: 'FP8/BF16 Tensor Core TFLOPS + Scale-Up NVLink & Scale-Out RDMA' },
        { label: 'Memory State Footprint', value: '~16–18 Bytes/Param (Weights + Grads + FP32 Master + Adam m,v)' },
        { label: 'Scale-Up Domain (TP / EP)', value: '8–72 GPUs over 1.8 TB/s NVLink / UALink · Sub-2 µs Switch Latency' },
        { label: 'Scale-Out Fabric (PP / FSDP)', value: 'Rail-Optimized 400G/800G RoCEv2 or InfiniBand · GPUDirect RDMA' }
      ],
      submodules: [
        {
          name: 'FP8 / BF16 Tensor Core GEMM Engine',
          role: 'Executes compute-bound forward, activation-gradient, and weight-gradient matrix multiplies with high arithmetic intensity',
          color: '#7C3AED'
        },
        {
          name: 'Intra-Rack Tensor & Expert Parallelism (TP/EP)',
          role: 'Splits attention heads, MLP columns, and MoE routed tokens across 1.8 TB/s NVLink/UALink scale-up switches',
          color: '#4F46E5'
        },
        {
          name: 'Inter-Node Pipeline Parallelism (1F1B / DualPipe)',
          role: 'Stages contiguous transformer layer blocks across pods, hiding pipeline bubbles with interleaved forward/backward micro-batches',
          color: '#0284C7'
        },
        {
          name: 'ZeRO-3 / FSDP Sharded Collective Engine',
          role: 'Overlaps NCCL AllGather of next-layer weights and ReduceScatter of gradients over 800G RDMA behind ongoing compute',
          color: '#2563EB'
        },
        {
          name: 'Activation Checkpointing & Burst Snapshot',
          role: 'Recomputes selective attention activations to fit HBM3E budgets and copies distributed state to host RAM/NVMe-oF',
          color: '#DC2626'
        }
      ],
      connections: [
        { targetId: 'gpu-internals', relation: 'Drives SM Tensor Cores at peak FP8/BF16 throughput while orchestrating concurrent NCCL warp/TMA communication engines' },
        { targetId: 'nic-dpu-fabric', relation: 'Streams ZeRO-3/FSDP AllGather, ReduceScatter, and MoE AllToAll collectives across 400G/800G RoCEv2/InfiniBand fabrics' },
        { targetId: 'hbm-stack', relation: 'Holds sharded FP32 master parameters, AdamW moments, and activation checkpoints across 4.8–8.0 TB/s HBM3E stacks' },
        { targetId: 'ai-data-checkpoint-pipeline', relation: 'Ingests continuous tokenized multimodal batches and writes periodic fault-tolerant cluster checkpoints to NVMe-oF' }
      ]
    },

    {
      id: 'ai-inference-prefill-decode',
      number: '25',
      layer: 'ai-workloads',
      category: 'Disaggregated LLM Inference & KV-Cache Tiering',
      acronym: 'LLM INFERENCE',
      title: 'LLM Serving — Compute-Bound Prefill vs Memory-Bound Decode, KV-Cache & MoE',
      subtitle: 'Roofline Split (TTFT GEMMs vs TPOT HBM Bandwidth), PagedAttention KV-Cache, Disaggregated Prefill→Decode & HBF/CXL Offload',
      aliases: [
        'LLM Inference', 'Prefill', 'Decode', 'TTFT', 'Time to First Token', 'TPOT',
        'Time Per Output Token', 'ITL', 'KV-Cache', 'PagedAttention', 'vLLM', 'TensorRT-LLM',
        'SGLang', 'Disaggregated Serving', 'Mixture of Experts', 'MoE', 'Speculative Decoding',
        'Arithmetic Intensity', 'Roofline Model', 'Prefix Caching'
      ],
      imagePath: '',
      accentColor: '#4F46E5',
      whatItDoes: 'Autoregressive LLM serving splits into two diametrically opposed hardware regimes on the Roofline curve: Prefill processes all `N` prompt tokens in parallel (`matrix × matrix` GEMMs with high arithmetic intensity >250 FLOPs/byte), saturating GPU Tensor Cores and governing Time-to-First-Token (`TTFT`), whereas Decode generates one token per request step (`matrix × vector` GEMVs with ~1–32 FLOPs/byte even under continuous batching), leaving Tensor Cores >85% idle while starving on `HBM3E` memory bandwidth as every single token step must stream active model weights plus the growing `KV-Cache`, governing Time-Per-Output-Token (`TPOT`). To prevent co-located prefill spikes from stalling decode SLAs, modern engines (`vLLM`, `SGLang`, `TensorRT-LLM`, `Dynamo`) disaggregate Prefill and Decode onto separate GPU pools linked by RDMA/NVLink KV-Cache transfer (`NIXL`/`Mooncake`), manage non-contiguous `HBM` pages via `PagedAttention` virtual block tables, and offload 512 GB–2 TB of sparse Mixture-of-Experts (`MoE`) cold weights and multi-turn Prefix KV-Caches into on-package 3D High Bandwidth Flash (`HBF`), `CXL 3.1` DRAM pools, and NVMe `GDS`.',
      example: 'Serving a 671B-parameter FP8 MoE reasoning model (37B active parameters per token, 671 GB weights) with 128K-token context windows across a disaggregated cluster assigns 4 Prefill GPUs (`TP=4`) and 16 Decode GPUs (`EP=16`). A 32K-token enterprise prompt hits an 85% shared prefix in a 2 TB `CXL`/`HBF` KV-Cache tier, streaming 8.4 GB of cached KV blocks over CXL/RDMA in 42 ms instead of burning 1.1 s of Prefill GPU compute, yielding 95 ms `TTFT`. During Decode at batch size 128, each GPU reads ~42 GB of active MoE experts + `PagedAttention` KV blocks per step across its 8.0 TB/s `HBM3E` bus in 5.8 ms (plus 1.4 ms NVLink `AllToAll` expert dispatch), sustaining 138 tokens/s per user (`7.2 ms TPOT`) while speculative draft verification boosts effective throughput another 1.9×.',
      fields: [
        'Parallel & AI Computing',
        'Memory Systems',
        'Computer Architecture',
        'High-Speed Interconnects'
      ],
      specs: [
        { label: 'Prefill Regime (TTFT)', value: 'Compute-Bound (Matrix×Matrix GEMM) · High FLOP/B · Tensor Core Saturated' },
        { label: 'Decode Regime (TPOT / ITL)', value: 'Memory-BW-Bound (Matrix×Vector) · ~1–32 FLOP/B · HBM3E/HBM4 Bottlenecked' },
        { label: 'KV-Cache Virtualization', value: 'PagedAttention 16-Token Blocks · Zero External Fragmentation · Prefix Reuse' },
        { label: 'Tiered Offload Hierarchy', value: 'HBM3E (Hot) ↔ 3D HBF (MoE/Warm KV) ↔ CXL DRAM Pool ↔ NVMe GDS' }
      ],
      submodules: [
        {
          name: 'Compute-Bound Prefill Worker Pool',
          role: 'High-TFLOPS GPU instances running FlashAttention-3 and dense FP8 GEMMs to populate initial prompt KV-Caches at low TTFT',
          color: '#7C3AED'
        },
        {
          name: 'Memory-Bound Autoregressive Decode Pool',
          role: 'HBM3E/HBM4 bandwidth-optimized GPUs executing continuous batching, speculative decoding, and MoE token routing',
          color: '#4F46E5'
        },
        {
          name: 'PagedAttention KV-Cache Block Manager',
          role: 'OS-inspired virtual-to-physical KV page table eliminating 60–80% HBM reservation waste and enabling copy-on-write prefixes',
          color: '#0D9488'
        },
        {
          name: 'RDMA / NVLink Disaggregated KV Engine',
          role: 'Zero-copy layer-by-layer DMA streaming newly computed Prefill KV blocks directly into Decode GPU HBM apertures',
          color: '#0284C7'
        },
        {
          name: '3D HBF & CXL Warm KV / MoE Offload Tier',
          role: 'Stores 1–4 TB of sparse MoE expert weights and multi-turn session KV-Caches outside scarce HBM without SSD latency penalties',
          color: '#D97706'
        }
      ],
      connections: [
        { targetId: 'hbm-stack', relation: 'Dictates autoregressive Decode token/s ceiling via HBM3E/HBM4 read bandwidth on every generated token step' },
        { targetId: 'hbf-stack', relation: 'Offloads hundreds of gigabytes of read-mostly MoE expert weights and warm prefix KV-Caches onto 1.6+ TB/s on-package HBF' },
        { targetId: 'cxl-pooling', relation: 'Shares multi-terabyte session KV-Cache pools across disaggregated Prefill and Decode nodes via sub-250 ns CXL 3.1 DRAM' },
        { targetId: 'ai-rag-pipeline', relation: 'Consumes reranked RAG context passages while leveraging RadixAttention prefix KV-Cache hits to avoid redundant prefill' }
      ]
    },

    {
      id: 'ai-rag-pipeline',
      number: '26',
      layer: 'ai-workloads',
      category: 'Heterogeneous Retrieval & Grounded Inference',
      acronym: 'RAG PIPELINE',
      title: 'Retrieval-Augmented Generation (RAG) Heterogeneous System Pipeline',
      subtitle: 'End-to-End Orchestration Across DPU Ingress → Dense Embedding → Hybrid BM25 + ANN Vector Search → Cross-Encoder Rerank → LLM',
      aliases: [
        'RAG', 'Retrieval-Augmented Generation', 'GraphRAG', 'Agentic RAG', 'Hybrid Search',
        'BM25', 'Reciprocal Rank Fusion', 'RRF', 'Dense Embedding', 'Cross-Encoder Reranker',
        'ColBERT', 'late interaction', 'Context Assembly', 'Prefix KV-Cache', 'TTFT SLA'
      ],
      imagePath: '',
      accentColor: '#0284C7',
      whatItDoes: 'Production Retrieval-Augmented Generation (`RAG`) is not a single-accelerator workload—it is a latency-critical heterogeneous microservice DAG that exercises nearly every subsystem in a data center within a tight 150–400 ms Time-to-First-Token (`TTFT`) budget. An incoming user request terminates TLS/HTTP3 on a SmartNIC/DPU, tokenizes on CPU cores, and computes a 1,024–4,096-dimensional query vector on a small high-batch Embedding GPU; the orchestrator then fans out a Hybrid Retrieval query in parallel across CPU-resident inverted indexes (`BM25` lexical keyword matching in `DDR5`) and billion-scale Vector Databases (`HNSW`/`DiskANN` over `CXL` RAM and `NVMe` SSDs), merges the top-150 candidates via Reciprocal Rank Fusion (`RRF`), and fetches full raw text chunks from NVMe/object storage. Next, a compute-intensive Cross-Encoder / Late-Interaction (`ColBERT`) Reranker GPU scores `(query, passage)` attention pairs to distill the top-10 chunks, which CPU prompt templates assemble alongside cached document `Prefix KV-Caches` before streaming grounded tokens from the LLM Serving pool.',
      example: 'When an enterprise financial analyst submits a complex multi-hop compliance query, an OCP NIC 3.0 DPU terminates mTLS in 0.4 ms and dispatches to a BGE-M3 embedding service on an L40S/B40 GPU (`1.8 ms`). Parallel retrieval fans out across a 2.4-billion-chunk corpus: CPU `BM25` inverted lists in DDR5 return 100 exact ticker/statute hits in `4.2 ms` while a DiskANN/CXL vector shard fetches 100 semantic neighbors in `7.9 ms` (`180` random 4 KB NVMe reads via `io_uring`). After RRF fusion (`0.3 ms`), a Cross-Encoder Reranker scores 150×512-token pairs in FP8 on Tensor Cores in `11.5 ms`, selecting the top 12 passages (`6,144 tokens`); 9 of those passages match warm `Prefix KV-Cache` blocks in CXL/HBF, letting the 70B LLM emit its first grounded citation token at 84 ms end-to-end `TTFT`.',
      fields: [
        'Parallel & AI Computing',
        'Systems Software',
        'High-Performance Networking',
        'Storage Systems'
      ],
      specs: [
        { label: 'Hardware Span', value: 'DPU (Ingress) → CPU/DDR5 (BM25) → NVMe/CXL (ANN) → GPU (Rerank + LLM)' },
        { label: 'End-to-End Retrieval Budget', value: '~15–35 ms Total (Embed 2 ms + Hybrid Search 8 ms + Rerank 12 ms)' },
        { label: 'Hybrid Recall Architecture', value: 'Sparse Lexical BM25 + Dense ANN + RRF + Cross-Encoder Reranking' },
        { label: 'LLM Grounding Acceleration', value: 'Chunk-Level Prefix KV-Cache Reuse (Cuts Prefill FLOPs by 60–85%)' }
      ],
      submodules: [
        {
          name: 'DPU API Gateway & Query Embedder',
          role: 'Hardware TLS/gRPC termination on SmartNICs feeding low-latency BPE tokenization and dense bi-encoder GPU embedding',
          color: '#0284C7'
        },
        {
          name: 'Parallel Hybrid Retrieval (BM25 + ANN)',
          role: 'Simultaneous CPU DDR5 inverted-index lexical search and CXL/NVMe approximate nearest-neighbor vector graph traversal',
          color: '#7C3AED'
        },
        {
          name: 'Payload Store & Reciprocal Rank Fusion',
          role: 'Merges sparse/dense score lists on CPU SIMD units and fetches compressed raw document chunks from NVMe eSSDs',
          color: '#DC2626'
        },
        {
          name: 'Cross-Encoder / ColBERT GPU Reranker',
          role: 'High-precision cross-attention scoring over top-100..200 candidate passages on FP8 Tensor Cores to maximize precision@K',
          color: '#4F46E5'
        },
        {
          name: 'Prompt Assembler & Prefix KV-Cache Lookup',
          role: 'Constructs citation-enforced context windows and matches precomputed chunk KV blocks in HBF/CXL before LLM decode',
          color: '#059669'
        }
      ],
      connections: [
        { targetId: 'nic-dpu-fabric', relation: 'Offloads mTLS termination, HTTP/gRPC load balancing, and low-jitter microservice RPCs across retrieval and GPU tiers' },
        { targetId: 'cpu-internals', relation: 'Executes SIMD-accelerated BM25 postings-list intersections, Reciprocal Rank Fusion, ACL filtering, and prompt assembly' },
        { targetId: 'ai-vector-db', relation: 'Invokes sub-10 ms billion-scale ANN semantic lookups across HNSW in-memory and DiskANN SSD-backed vector shards' },
        { targetId: 'ai-inference-prefill-decode', relation: 'Feeds reranked context passages into disaggregated Prefill/Decode GPUs with chunk-level Prefix KV-Cache reuse' }
      ]
    },

    {
      id: 'ai-vector-db',
      number: '27',
      layer: 'ai-workloads',
      category: 'Approximate Nearest Neighbor (ANN) Search Systems',
      acronym: 'VECTOR DB / ANN',
      title: 'Vector Database & Billion-Scale ANN Search (HNSW, DiskANN, PQ & CXL)',
      subtitle: 'Pointer-Chasing TLB/DRAM Stalls in HNSW vs Parallel NVMe io_uring 4 KB Reads in DiskANN, Product Quantization & GPU CAGRA',
      aliases: [
        'Vector Database', 'ANN', 'Approximate Nearest Neighbor', 'HNSW', 'Hierarchical Navigable Small World',
        'DiskANN', 'Vamana', 'IVF-PQ', 'Product Quantization', 'PQ', 'RaBitQ', 'ScaNN',
        'CAGRA', 'cuVS', 'Milvus', 'Qdrant', 'Weaviate', 'pointer chasing', 'TLB miss', 'HugePages'
      ],
      imagePath: '',
      accentColor: '#7C3AED',
      whatItDoes: 'Billion-scale Approximate Nearest Neighbor (`ANN`) vector search exposes one of the harshest memory- and storage-hierarchy bottlenecks in modern computing: storing 1 billion 1,536-dimensional FP16 embeddings consumes 3.07 TB of raw vectors plus hundreds of gigabytes of graph edges. In-memory `HNSW` (Hierarchical Navigable Small World) search traverses data-dependent pointer hops across random graph vertices—defeating CPU hardware stride prefetchers, missing L1/L2/L3 caches on >90% of hops, triggering costly 4/5-level MMU page-table walks on TLB misses unless pinned in `1 GB HugePages`, and stalling cores on random `DDR5` row-cycle (`tRC ~48 ns`) or `CXL 3.1` Pooled Memory (`~190–240 ns`) latencies while AVX-512/AMX SIMD units compute inner-product distances. To slash DRAM costs by 10×, `DiskANN` (`Vamana`) keeps only compact Product Quantization (`PQ`, 64–128 B/vector) codes in RAM to guide greedy beam search while issuing parallel `io_uring`/SPDK 4 KB random reads (containing co-located full-precision vectors + neighbor adjacency lists) directly to NVMe eSSDs at multi-million IOPS—whereas ultra-high-QPS tiers deploy GPU `CAGRA` graphs inside 8 TB/s `HBM3E`.',
      example: 'Indexing 1 billion 1,536-dim embeddings (3 TB raw) with pure in-DRAM `HNSW` requires eight 512 GB DDR5 nodes (or a single dual-socket server attached to a 4 TB `CXL 3.1` memory pool configured with `1 GB HugePages`, cutting TLB walk overhead by 38% and delivering 2.8 ms p99 latency at 18,000 QPS). Alternatively, `DiskANN` compresses the in-RAM index to just 96 GB of 96-byte `PQ` codes, storing the full 4 KB vertex+edge sectors across four 15.36 TB PCIe Gen5 E3.S `FDP`-enabled NVMe SSDs; each query executes 5 beam-search hops × 8 parallel `io_uring` `IOPOLL` 4 KB reads (`40 SSD reads/query`), achieving 95% recall@10 in 3.4 ms p99 at 28,000 QPS (driving 1.12M random 4 KB IOPS on a single 1U node at <15% of all-DRAM cost).',
      fields: [
        'Memory Systems',
        'Storage Systems',
        'Parallel & AI Computing',
        'Operating Systems'
      ],
      specs: [
        { label: 'HNSW Bottleneck', value: 'Random Pointer-Chasing · L3 Cache & TLB Misses · DDR5/CXL Latency' },
        { label: 'DiskANN / Vamana Profile', value: '64–128 B PQ Codes in RAM + 30–60 Parallel 4 KB NVMe Reads/Query' },
        { label: 'SIMD & GPU Acceleration', value: 'CPU AVX-512 / AMX Lut16 PQ Scans · GPU cuVS CAGRA in HBM3E' },
        { label: '1B-Vector Footprint (1536d)', value: '~3.4 TB Raw HNSW (CXL Pool) vs ~96 GB RAM + 3.8 TB NVMe (DiskANN)' }
      ],
      submodules: [
        {
          name: 'HNSW Multi-Layer Proximity Graph',
          role: 'Logarithmic skip-list graph in DDR5 / CXL Pooled Memory backed by 1 GB HugePages to prevent MMU page-walk stalls',
          color: '#7C3AED'
        },
        {
          name: 'Product / Scalar Quantization (PQ / RaBitQ)',
          role: 'Compresses 3–6 KB embeddings by 16–48× into compact lookup-table codes scanned at >100 GB/s via AVX-512 shuffle/SIMD',
          color: '#4F46E5'
        },
        {
          name: 'DiskANN Vamana SSD Beam Search',
          role: 'Co-locates each full-precision vector and its out-neighbor IDs inside a single 4 KB NAND sector fetched via io_uring/SPDK',
          color: '#DC2626'
        },
        {
          name: 'Filtered Hybrid Metadata Engine',
          role: 'Intersects Roaring Bitmaps and tenant ACL predicates inline during graph traversal without post-filtering recall collapse',
          color: '#059669'
        },
        {
          name: 'GPU CAGRA Fixed-Degree Graph (HBM3E)',
          role: 'Warp-centric parallel graph search and IVF-PQ index building inside GPU HBM3E delivering >100K QPS for hot tiers',
          color: '#0284C7'
        }
      ],
      connections: [
        { targetId: 'mmu-tlb', relation: 'Triggers severe dTLB/STLB misses during random multi-TB HNSW pointer chasing unless pinned inside 2 MB / 1 GB HugePages' },
        { targetId: 'dram-dimm', relation: 'Stresses random DDR5 row-activation latency (tRCD + tRP) and bank-group parallelism on irregular graph neighbor fetches' },
        { targetId: 'cxl-pooling', relation: 'Consolidates 2–8 TB HNSW vector graphs into coherent CXL 3.1 DRAM pools, avoiding cross-network shard scatter-gather' },
        { targetId: 'nvme-zns-fdp-cs', relation: 'Drives millions of 4 KB DiskANN random reads via io_uring while using FDP stream isolation to prevent background compaction tail spikes' }
      ]
    },

    {
      id: 'ai-finetuning-rlhf',
      number: '28',
      layer: 'ai-workloads',
      category: 'Post-Training Alignment & Reasoning RL',
      acronym: 'LoRA / RLHF',
      title: 'Post-Training — SFT, LoRA / QLoRA & RLHF / GRPO Reasoning Loops',
      subtitle: 'NF4 Quantized Base Weights + FP16 Adapters, Paged CPU/CXL Optimizer Offload & Multi-Actor Rollout → Verifier → Policy RL Loops',
      aliases: [
        'Post-Training', 'Fine-Tuning', 'SFT', 'Supervised Fine-Tuning', 'PEFT', 'LoRA',
        'Low-Rank Adaptation', 'QLoRA', 'NF4', '4-bit NormalFloat', 'Paged Optimizers',
        'RLHF', 'PPO', 'DPO', 'GRPO', 'Group Relative Policy Optimization', 'RLVR',
        'Verifiable Rewards', 'Rollout Generation', 'vLLM Rollout', 'ZeRO-Offload'
      ],
      imagePath: '',
      accentColor: '#4F46E5',
      whatItDoes: 'Post-training adapts base foundation models via parameter-efficient fine-tuning (`LoRA` / `QLoRA`) and Reinforcement Learning (`RLHF`, `DPO`, and `GRPO` / RL with Verifiable Rewards for reasoning), creating sharply asymmetric memory and multi-actor orchestration workloads. `QLoRA` freezes the base model in 4-bit NormalFloat (`NF4`) double-quantized blocks inside GPU `HBM3E` (or read-intensive 3D `HBF`), dequantizing tiles on-the-fly in SRAM to multiply alongside tiny trainable FP16/BF16 Low-Rank Adapters (`r=16..64`, <1% of parameters), while Paged AdamW Optimizers (`ZeRO-Offload` / Unified Virtual Memory) automatically evict 32-bit optimizer states over PCIe Gen6 / NVLink-C2C / `CXL` into host `DDR5` during long-sequence activation spikes. At cluster scale, `RLHF` / `GRPO` alternates or disaggregates two fundamentally different phases: a memory-bandwidth-bound Rollout Inference Pool (`vLLM`/`SGLang`) generating `G=8–64` long chain-of-thought trajectories per prompt, CPU/Container Sandbox Verifiers (or GPU Reward Models) executing unit tests, compilers, and math provers, and a compute/RDMA-bound `FSDP` Policy + Reference Learner Pool updating weights and broadcasting delta tensors back to rollout engines over RDMA in milliseconds.',
      example: 'Fine-tuning a 70B model on a single 80 GB GPU with `QLoRA` compresses frozen base weights from 140 GB (BF16) to 36.5 GB (`NF4`), allocates 1.6 GB for `r=64` BF16 LoRA adapters + gradients, and pages 3.2 GB of FP32 AdamW states to host DDR5 over PCIe Gen5 at 54 GB/s whenever 64K-context activations spike—avoiding OOM without multi-node hardware. Conversely, a 512-GPU `GRPO` reasoning RL run splits 384 GPUs for continuous-batched FP8 Rollout generation (sampling 16 32K-token reasoning traces per coding prompt), dispatches generated code to a 4,096-core sandboxed CPU Verifier fleet scoring test suites in <400 ms, computes Reference KL + clipped Policy gradients on 128 `FSDP` Learner GPUs, and pushes updated weights via GPUDirect RDMA broadcast to all 384 Rollout GPUs in 1.1 seconds.',
      fields: [
        'Parallel & AI Computing',
        'Memory Systems',
        'Systems Software',
        'High-Performance Networking'
      ],
      specs: [
        { label: 'QLoRA Memory Compression', value: '4-Bit NF4 Base (~0.52 B/Param) + BF16 Adapters (<1% Trainable)' },
        { label: 'Tiered Memory Offload', value: 'Paged AdamW / ZeRO-Offload via PCIe 6.0, NVLink-C2C or CXL to DDR5' },
        { label: 'RLHF / GRPO Loop Actors', value: 'Rollout Serving GPUs → CPU/GPU Reward/Verifiers → FSDP Policy GPUs' },
        { label: 'Dominant Bottleneck', value: 'Long-Tail Rollout Decode Skew + Fast RDMA Policy→Rollout Weight Sync' }
      ],
      submodules: [
        {
          name: 'NF4 Frozen Base + LoRA Adapter Kernels',
          role: 'Fused SRAM dequantization of 4-bit NormalFloat weights combined with low-rank (A×B) BF16 adapter forward/backward passes',
          color: '#4F46E5'
        },
        {
          name: 'Paged Optimizer & Host DDR5 / CXL Offload',
          role: 'Evicts AdamW moments and activation tensors across PCIe/CXL Unified Memory to prevent long-context OOM crashes',
          color: '#D97706'
        },
        {
          name: 'High-Throughput Rollout Engine (GRPO / PPO)',
          role: 'Inference-optimized GPU pool sampling G=8–64 parallel long chain-of-thought reasoning completions per prompt',
          color: '#7C3AED'
        },
        {
          name: 'Sandboxed CPU Verifiers & Reward Models',
          role: 'Isolated microVM/container fleet running code compilers, unit tests, lean provers, and neural reward/critic scoring',
          color: '#059669'
        },
        {
          name: 'Policy Learner & RDMA Weight Refit Engine',
          role: 'Computes clipped policy-gradient + KL updates over FSDP and streams updated weights into live Rollout HBM via RDMA',
          color: '#0284C7'
        }
      ],
      connections: [
        { targetId: 'gpu-internals', relation: 'Executes fused NF4→BF16 dequantize-GEMM Tensor Core kernels and alternates between decode rollouts and gradient updates' },
        { targetId: 'dram-dimm', relation: 'Hosts paged 32-bit AdamW optimizer states and GRPO trajectory replay buffers offloaded from GPU HBM over PCIe/CXL' },
        { targetId: 'hbf-stack', relation: 'Stores multi-hundred-GB frozen base weights on-package in 3D HBF while keeping trainable LoRA adapters and KV-Caches in HBM3E' },
        { targetId: 'ai-pretraining-3d', relation: 'Shares TP/FSDP gradient collective primitives in the Policy Learner stage while coupling them to asynchronous RL rollout loops' }
      ]
    },

    {
      id: 'ai-data-checkpoint-pipeline',
      number: '29',
      layer: 'ai-workloads',
      category: 'AI Data Preprocessing & Fault-Tolerant Persistence',
      acronym: 'DATA & CKPT',
      title: 'Multimodal Data Ingestion, Tokenization & Fault-Tolerant Checkpointing',
      subtitle: '400G/800G DPU Ingest, CPU SIMD Deduplication/Decode/BPE, GPUDirect Parquet/WebDataset Streaming & Two-Tier Async Checkpointing',
      aliases: [
        'AI Data Pipeline', 'Data Ingestion', 'Dataloader', 'Multimodal Preprocessing',
        'MinHash Deduplication', 'BPE Tokenization', 'WebDataset', 'Parquet', 'MosaicML Streaming',
        'NVIDIA DALI', 'Checkpointing', 'Async Checkpointing', 'PyTorch DCP', 'Distributed Checkpointing',
        'Burst Buffer', 'MTBF', 'Goodput', 'Fault Tolerance'
      ],
      imagePath: '',
      accentColor: '#0284C7',
      whatItDoes: 'Keeping a 10,000+ GPU cluster above 95% effective goodput hinges on two relentless storage and CPU pipelines: forward multimodal data ingestion (preventing data-loader starvation) and reverse fault-tolerant checkpointing (recovering from hardware failures whose cluster Mean Time Between Failures `MTBF` drops to every 3–6 hours at scale). On the forward path, 400G/800G DPUs pull petabytes of raw web text, high-res images, and AV1/H.265 video from disaggregated `NVMe-oF` pools; host CPUs execute AVX-512/AMX MinHash LSH deduplication, PII/quality filtering, and fast Rust BPE tokenization into sequential `WebDataset` / `Parquet` tar shards, which stream via GPUDirect Storage (`cuFile`) and GPU hardware `NVDEC` (`DALI`) decoders straight into `HBM3E` ring buffers. On the reverse path, naive synchronous checkpointing stalls all GPUs for minutes while writing tens of terabytes to network storage; Two-Tier Asynchronous Checkpointing (`PyTorch DCP` / `CheckFreq` / `Velox`) pauses GPU compute for <0.5 seconds just to DMA sharded weights/optimizers at PCIe Gen6 speed into pinned Host `DDR5` (and peer-node RAM replicas), immediately resuming training while background CPU/DPU threads trickle-flush those buffers to local NVMe eSSDs and `NVMe-oF` pools.',
      example: 'Across a 16,384-GPU multimodal video+text training cluster where a GPU, HBM stack, or optical transceiver fails roughly every 4.2 hours, each 8-GPU node ingests `6.4 GB/s` of compressed video-text `WebDataset` shards over `NVMe/RDMA`, decodes keyframes via hardware `NVDEC` engines (`NVIDIA DALI`), and prefetches tokenized micro-batches into HBM3E with zero dataloader stall. Every 15 minutes, `PyTorch Distributed Checkpoint (DCP)` snapshots 24 TB of unique sharded state (`192 GB` per 8-GPU node): Stage 1 DMAs from GPU HBM3E into pinned host DDR5 across eight PCIe Gen6 x16 links (~420 GB/s/node), freezing GPU training for just 460 milliseconds, while Stage 2 asynchronously flushes from DDR5 through local RAID-0 E3.S burst SSDs out to a disaggregated `NVMe-oF` Lustre/3FS tier in 19 seconds in the background—cutting checkpoint waste from 14% of cluster wall-clock time down to 0.05%.',
      fields: [
        'Storage Systems',
        'Parallel & AI Computing',
        'High-Performance Networking',
        'Systems Software'
      ],
      specs: [
        { label: 'Scale-Out Failure Reality', value: '3–6 Hour Cluster MTBF at 10K–32K GPUs · Sub-Second Recovery Target' },
        { label: 'Ingestion & ETL Pipeline', value: 'NVMe-oF → CPU AVX-512 Dedup & BPE → GDS / GPU NVDEC (DALI) → HBM' },
        { label: 'Two-Tier Async Checkpoint', value: 'Stage 1: GPU→Pinned DDR5 (<0.5 s Stall) · Stage 2: BG Flush to NVMe-oF' },
        { label: 'Storage Access Pattern', value: 'Read: Large Sequential Shards (1–8 MB) · Write: Synchronized TB Bursts' }
      ],
      submodules: [
        {
          name: 'CPU SIMD Curation, MinHash & BPE Engine',
          role: 'Multi-core AVX-512/AMX pipeline performing fuzzy deduplication, quality scoring, and high-speed byte-pair tokenization',
          color: '#2563EB'
        },
        {
          name: 'Shard Streaming & GPU DALI Decode',
          role: 'Packs shuffled multimodal samples into sequential WebDataset/MDS tar extents decoded directly on GPU NVDEC/NVJPEG engines',
          color: '#0284C7'
        },
        {
          name: 'Stage-1 Sub-Second HBM → DDR5 Snapshot',
          role: 'Copies unique ZeRO/FSDP shards across PCIe Gen5/Gen6 into pinned host RAM (plus RDMA peer-RAM mirror) in <500 ms',
          color: '#7C3AED'
        },
        {
          name: 'Local NVMe Burst Buffer & GDS Fast Restore',
          role: 'In-sled E3.S NVMe SSDs absorbing checkpoint bursts at 60–120 GB/s/node and restoring failed ranks via GPUDirect Storage',
          color: '#EA580C'
        },
        {
          name: 'Background NVMe-oF / Parallel FS Commit',
          role: 'Asynchronous DPU/RDMA flush into petabyte-scale 3FS/Lustre/juicefs flash pools with atomic manifest swap on completion',
          color: '#DC2626'
        }
      ],
      connections: [
        { targetId: 'cpu-internals', relation: 'Saturates multi-core SIMD/AMX pipelines with MinHash deduplication, regex filtering, and multi-threaded BPE tokenization' },
        { targetId: 'nvme-gpudirect-p2p', relation: 'Streams sequential training shards and restores multi-terabyte checkpoints directly into GPU HBM3E via cuFile P2P DMA' },
        { targetId: 'nvme-of-rdma-tcp', relation: 'Flushes asynchronous distributed checkpoints across 400G/800G RoCEv2/InfiniBand fabrics into shared petabyte flash tiers' },
        { targetId: 'ai-pretraining-3d', relation: 'Protects multi-thousand-GPU training goodput (>95%) against frequent hardware faults via sub-second in-memory snapshot barriers' }
      ]
    }
  ];

  newEntities.forEach(function (entity) {
    var exists = window.ATLAS_DATA.entities.some(function (existing) {
      return existing && existing.id === entity.id;
    });
    if (!exists) {
      window.ATLAS_DATA.entities.push(entity);
    }
  });

  /* ------------------------------------------------------------------------
     4. REGISTER VISUAL AUDIT CONTRACTS IN window.ATLAS_VISUALS (Idempotent)
     ------------------------------------------------------------------------ */
  var newVisuals = {
    /* L4 NVMe Topologies & Virtualization (#18–#23): hybrid · diagram primary */
    'nvme-direct-switch': {
      kind: 'hybrid',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'physical-view',
      rationale: 'Direct CPU Root Complex lanes vs 144-lane PCIe switch JBOF fan-out and lockless per-core io_uring/SPDK SQ/CQ rings are defined by bus radix, oversubscription ratios, and queue topologies—which an interactive topology & queue block diagram captures far more clearly than a single static 3D object.'
    },
    'nvme-sriov-vfio': {
      kind: 'hybrid',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'physical-view',
      rationale: 'NVMe SR-IOV slices one physical SSD controller into a Primary PF and up to 128 Secondary VF controllers mapped through VFIO and IOMMU translation tables to isolated VM namespaces; a multi-tenant virtualization & DMA translation diagram is the natural representation.'
    },
    'nvme-dualport-ha': {
      kind: 'hybrid',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'physical-view',
      rationale: 'Dual-port 2×x2 lane bifurcation, passive midplane fault isolation, dual active-active controllers, ANA path states, and NVMe Reservations fencing form a redundant multipath failover architecture best understood through an interactive HA state & topology diagram.'
    },
    'nvme-of-rdma-tcp': {
      kind: 'hybrid',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'physical-view',
      rationale: 'NVMe over Fabrics spans compute initiators, DPU/RNIC Queue Pairs, Leaf-Spine networks, and JBOF targets via Command/Response Capsules and SGLs; a fabric protocol & zero-copy RDMA vs TCP flow diagram exposes the end-to-end data path.'
    },
    'nvme-gpudirect-p2p': {
      kind: 'hybrid',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'physical-view',
      rationale: 'The defining value of GPUDirect Storage, PCIe P2P DMA, and CMB/PMR is contrasting the eliminated CPU/DDR5 bounce-buffer path against direct SSD-to-GPU BAR1 HBM3E transfers across a PCIe switch—a side-by-side bus routing diagram makes this immediately clear.'
    },
    'nvme-zns-fdp-cs': {
      kind: 'hybrid',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'physical-view',
      rationale: 'Zoned Namespaces, Flexible Data Placement Reclaim Unit Handles, and Computational Storage operate at the boundary between host placement hints, FTL garbage collection, and internal ONFI NAND superblocks—best shown as a stream-isolation & near-data compute diagram.'
    },

    /* L5 AI Workload Architectures & Data Paths (#24–#29): concept · diagram primary */
    'ai-pretraining-3d': {
      kind: 'concept',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'illustrative',
      rationale: 'Frontier 4D pre-training (TP, CP/EP, PP, and ZeRO-3/FSDP) is a distributed computation and collective-communication schedule spanning Tensor Cores, NVLink domains, and 800G RDMA rails; a multi-stage system data-flow diagram best captures overlapping GEMMs and collectives.'
    },
    'ai-inference-prefill-decode': {
      kind: 'concept',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'illustrative',
      rationale: 'LLM serving spans compute-bound Prefill, memory-bandwidth-bound Decode, PagedAttention virtual block tables, RDMA KV-Cache disaggregation, and HBF/CXL MoE tiering—hardware bottlenecks across four memory tiers that require an end-to-end system data-flow diagram.'
    },
    'ai-rag-pipeline': {
      kind: 'concept',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'illustrative',
      rationale: 'Enterprise RAG is a heterogeneous multi-hop pipeline traversing DPU ingress, GPU query embedding, parallel CPU BM25 + NVMe/CXL ANN retrieval, GPU cross-encoder reranking, and Prefix KV-Cache reuse—naturally expressed as a staged system architecture flowchart.'
    },
    'ai-vector-db': {
      kind: 'concept',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'illustrative',
      rationale: 'Billion-scale ANN search trades off pointer-chasing HNSW graph walks (stressing TLBs, L3 caches, DDR5, and CXL pools) against PQ-guided DiskANN parallel 4 KB NVMe reads; a memory-and-storage hierarchy data-flow diagram pinpoints every latency bottleneck.'
    },
    'ai-finetuning-rlhf': {
      kind: 'concept',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'illustrative',
      rationale: 'QLoRA paged memory offloading and multi-actor RLHF/GRPO reasoning loops orchestrate Rollout GPUs, sandboxed CPU Verifiers, and FSDP Policy Learners connected by fast RDMA weight refits—best depicted as a closed-loop multi-stage system diagram.'
    },
    'ai-data-checkpoint-pipeline': {
      kind: 'concept',
      primary: 'diagram',
      views: ['diagram'],
      artRole: 'illustrative',
      rationale: 'Multimodal ETL ingestion (DPU → CPU SIMD dedup/BPE → GDS/DALI → HBM) and two-tier asynchronous checkpointing (sub-second HBM→DDR5 snapshot + background NVMe-oF flush) are bidirectional throughput pipelines best captured by a full-system flow diagram.'
    }
  };

  Object.keys(newVisuals).forEach(function (id) {
    if (!window.ATLAS_VISUALS[id]) {
      window.ATLAS_VISUALS[id] = newVisuals[id];
    }
  });
})();
