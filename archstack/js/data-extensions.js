/* ==========================================================================
   ArchStack — Dataset & Visual Extensions
   Layer L4 (NVMe Storage Topologies & Virtualization)
   Plates #18 – #23 · Classic Browser Script (HTTP + file:// compatible)
   ========================================================================== */

(function () {
  'use strict';

  if (!window.ATLAS_DATA) {
    window.ATLAS_DATA = { tracks: [], layers: [], fields: [], signalPaths: [], entities: [] };
  }
  if (!Array.isArray(window.ATLAS_DATA.layers)) window.ATLAS_DATA.layers = [];
  if (!Array.isArray(window.ATLAS_DATA.fields)) window.ATLAS_DATA.fields = [];
  if (!Array.isArray(window.ATLAS_DATA.entities)) window.ATLAS_DATA.entities = [];
  if (!window.ATLAS_VISUALS) window.ATLAS_VISUALS = {};

  /* ------------------------------------------------------------------------
     1. APPEND L4 ARCHITECTURAL STRATUM (Idempotent)
     ------------------------------------------------------------------------ */
  var newLayers = [
    {
      id: 'nvme-topologies',
      code: 'L4',
      name: 'NVMe Storage Topologies & Virtualization',
      shortName: 'NVMe Topologies',
      description: 'Host-to-flash attachment, SR-IOV hardware virtualization, dual-port active-active HA, NVMe over Fabrics (RDMA/TCP), GPUDirect P2P DMA, and ZNS/FDP/computational namespaces.',
      color: '#DC2626'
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
     3. APPEND PLATES #18 – #23 (L4 NVMe Topologies)
     ------------------------------------------------------------------------ */
  var newEntities = [
    /* ======================================================================
       LAYER 4 — NVMe STORAGE TOPOLOGIES & VIRTUALIZATION (18–23)
       ====================================================================== */
    {
      id: 'nvme-direct-switch',
      track: 'nvme-storage',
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
      whatItDoes: 'Direct-attached NVMe wires M.2, U.2, or EDSFF E3.S/E1.S drives straight into CPU PCIe Gen5/Gen6 Root Complex `x4` ports (via MCIO cables or backplane traces) for minimum latency, whereas high-density storage servers and JBOFs interpose 64- to 144-lane non-blocking PCIe switches (such as Broadcom PEX89000 or Microchip Switchtec) to fan a single `x16` host trunk out to 24–48 SSDs with controlled bandwidth oversubscription. At the host interface, every NVMe controller exposes up to 64K Submission and Completion Queue (`SQ`/`CQ`) pairs pinned 1:1 to physical CPU cores with dedicated MSI-X interrupt vectors, completely eliminating legacy HBA spinlock contention. Software stacks choose between the Linux kernel multi-queue path (`blk-mq` + `io_uring` with `IORING_SETUP_IOPOLL` / `SQPOLL`) for POSIX/filesystem safety and user-space `SPDK` (`vfio-pci` polled-mode drivers) to bypass syscalls, context switches, and interrupts altogether when driving >10M IOPS per socket.',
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
      track: 'nvme-storage',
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
      example: 'On a bare-metal cloud hypervisor hosting 64 isolated Kubernetes Kata/Firecracker microVMs over two 30.72 TB PCIe Gen5 E3.S SSDs, the host PF driver (`nvme0`) runs `nvme virt-mgmt` to assign 4 `SQ`/`CQ` pairs and 4 MSI-X vectors to each of 32 SR-IOV VFs per drive, creates 32 Private Namespaces (`480 GB` each) with hardware QoS ceilings of `100K IOPS` and `450 MB/s`, and binds every VF to `vfio-pci`. Inside Guest VM #19, the stock Linux NVMe driver rings its VF BAR0 doorbell directly, achieving 55 µs 4 KB read latency and zero hypervisor CPU overhead—within 3 µs of bare metal—until a maintenance event triggers NVMe 2.x Live Migration controller state serialization and IOMMU dirty-bitmap tracking to seamlessly relocate the VM in <280 ms downtime.',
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
          name: 'NVMe 2.x Live Migration & vhost Fallback',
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
      track: 'nvme-storage',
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
      track: 'nvme-storage',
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
      example: 'An AI/cloud cluster disaggregates 4.6 PB of flash into four 2U E3.S JBOF target nodes—each armed with dual 400GbE SmartNICs/DPUs and 32 PCIe Gen5 SSDs—serving 256 diskless compute blades over a Leaf-Spine RoCEv2 fabric (PFC + ECN enabled). When a compute host issues a 128 KB read to remote namespace `nqn.2026-01.io.archstack:pool04`, its local DPU posts an NVMe Command Capsule via RDMA `SEND` in 1.8 µs; the target DPU fetches data via P2P DMA from the local SSD in 52 µs, executes a hardware one-sided `RDMA WRITE` straight into the initiator’s pinned host buffer in 3.1 µs at 48 GB/s line rate, and returns the 16-byte Response Capsule—delivering 58 µs end-to-end network storage latency with zero target CPU copies.',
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
        { targetId: 'ocp-rack', relation: 'Disaggregates rack-scale ORv3 E3.S JBOD shelves across 400G/800G Top-of-Rack fabrics to eliminate stranded local flash' }
      ]
    },

    {
      id: 'nvme-gpudirect-p2p',
      track: 'nvme-storage',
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
        { targetId: 'nvme-essd-onfi', relation: 'Programs GPU BAR1 HBM3E bus addresses directly into the eSSD controller PRP/SGL DMA engine and exposes on-drive CMB/PMR apertures' }
      ]
    },

    {
      id: 'nvme-zns-fdp-cs',
      track: 'nvme-storage',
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
        { targetId: 'nvme-sriov-vfio', relation: 'Combines FDP Reclaim Unit Handle stream isolation with SR-IOV multi-tenant namespaces to eliminate noisy-neighbor GC tail latency' }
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
    }
  };

  Object.keys(newVisuals).forEach(function (id) {
    if (!window.ATLAS_VISUALS[id]) {
      window.ATLAS_VISUALS[id] = newVisuals[id];
    }
  });
})();
