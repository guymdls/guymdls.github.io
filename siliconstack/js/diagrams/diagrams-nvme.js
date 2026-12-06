/* =====================================================================
   NVME TOPOLOGIES DIAGRAMS — interactive block diagrams for NVMe fabrics,
   PCIe switching, SR-IOV/VFIO, Dual-Port HA, GPUDirect Storage & ZNS/FDP.
   Schema: CONTRACTS.md §3. Rendered by js/diagram-engine.js.
   Design grid 1000 × 560; y >= 46 and y + h <= 548 preserves title band.
   ===================================================================== */
(function () {
  'use strict';
  var D = window.ATLAS_DIAGRAMS = window.ATLAS_DIAGRAMS || {};

  var BLUE   = '#2563EB',
      INDIGO = '#4F46E5',
      TEAL   = '#0D9488',
      GREEN  = '#059669',
      AMBER  = '#D97706',
      PURPLE = '#7C3AED',
      RED    = '#DC2626',
      SLATE  = '#475569';

  /* ------------------------------------------------------------------
     1. nvme-direct-switch — Direct-Attached NVMe vs PCIe Gen5/Gen6 Switch
     ------------------------------------------------------------------ */
  D['nvme-direct-switch'] = {
    title: 'Direct-Attached NVMe vs PCIe Gen5/Gen6 Switch Fan-Out',
    subtitle: 'Per-core lockless SQ/CQ · Direct x4 (~10 µs) vs high-radix JBOF fan-out',
    groups: [
      { id: 'host', label: 'Host CPU Socket · Per-Core Lockless NVMe Queues', x: 20, y: 48, w: 960, h: 224, color: BLUE },
      { id: 'direct', label: 'Left Branch · Direct CPU Root Lanes', x: 20, y: 298, w: 356, h: 246, color: GREEN },
      { id: 'switched', label: 'Right Branch · High-Radix PCIe 6.0 Switch Fan-Out', x: 398, y: 298, w: 582, h: 246, color: AMBER }
    ],
    nodes: [
      { id: 'core0', label: 'Core 0 · SPDK Poller', sub: 'User-space NVMe PMD · 0 syscalls/IRQs',
        x: 36, y: 76, w: 250, h: 82, color: GREEN,
        fields: ['SQ 0', 'CQ 0 (poll)'] },
      { id: 'core1', label: 'Cores 1..N · io_uring', sub: 'Kernel blk-mq · per-core MSI-X vector',
        x: 312, y: 76, w: 268, h: 82, color: BLUE,
        fields: ['SQ 1..N', 'CQ 1..N', 'MSI-X'] },
      { id: 'dram', label: 'Host DDR5 RAM', sub: 'SQ/CQ rings + 4 KiB PRP / SGL pages',
        x: 730, y: 76, w: 234, h: 82, color: SLATE, shape: 'cyl' },
      { id: 'rc', label: 'CPU PCIe Root Complex', sub: '64–128 Gen5/Gen6 lanes · DMA + MSI-X',
        x: 312, y: 202, w: 340, h: 58, color: INDIGO, shape: 'chip' },

      { id: 'd_ssd', label: 'Direct M.2 / U.2 eSSD', sub: 'Dedicated CPU x4 lanes · ~10 µs read',
        x: 44, y: 332, w: 308, h: 88, color: GREEN,
        fields: ['NVMe Ctrl', 'DRAM FTL', 'TLC NAND'] },
      { id: 'd_prof', label: 'Direct Attach Profile', sub: 'Lowest tail latency · root-lane bound',
        x: 44, y: 446, w: 308, h: 82, color: GREEN,
        bars: [
          { label: 'LAT', value: 0.18, text: '~10 µs', color: GREEN },
          { label: 'BAYS', value: 0.25, text: '4–12 SSDs', color: SLATE }
        ] },

      { id: 'sw', label: 'High-Radix PCIe 6.0 Switch', sub: '96–144 lanes · non-blocking crossbar + P2P',
        x: 420, y: 332, w: 540, h: 66, color: AMBER, shape: 'chip' },
      { id: 'jbof1', label: 'E3.S Drives 1–8', sub: '8 × PCIe x4 · 128 GB/s raw',
        x: 420, y: 444, w: 160, h: 84, color: TEAL, shape: 'stack' },
      { id: 'jbof2', label: 'E3.S Drives 9–16', sub: '8 × PCIe x4 · 128 GB/s raw',
        x: 610, y: 444, w: 160, h: 84, color: TEAL, shape: 'stack' },
      { id: 'jbof3', label: 'E3.S Drives 17–24', sub: '24-bay JBOF · 3:1 oversub',
        x: 800, y: 444, w: 160, h: 84, color: AMBER, shape: 'stack' }
    ],
    edges: [
      { id: 'e-c0-rc', from: 'core0', to: 'rc', fromSide: 'bottom', toSide: 'left',
        via: [[161, 231]], label: 'SPDK doorbell + poll', color: GREEN },
      { id: 'e-c1-rc', from: 'core1', to: 'rc', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.5, toAt: 0.3941176, labelAt: 0.5, label: 'Doorbell / MSI-X', color: BLUE, bidir: true },
      { id: 'e-rc-dram', from: 'rc', to: 'dram', fromSide: 'right', toSide: 'bottom',
        via: [[847, 231]], label: 'DMA PRP / SGL', color: SLATE, bidir: true },
      { id: 'e-rc-direct', from: 'rc', to: 'd_ssd', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.15, via: [[363, 285], [198, 285]], label: 'Direct PCIe x4 (~10 µs)', color: GREEN, bidir: true },
      { id: 'e-d-prof', from: 'd_ssd', to: 'd_prof', fromSide: 'bottom', toSide: 'top',
        color: GREEN, style: 'dashed' },
      { id: 'e-rc-sw', from: 'rc', to: 'sw', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.82, via: [[591, 285], [690, 285]], label: 'PCIe 6.0 x16', color: AMBER, bidir: true },
      { id: 'e-sw-j1', from: 'sw', to: 'jbof1', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.148148, toAt: 0.5, labelAt: 0.5, label: '8× x4', color: TEAL },
      { id: 'e-sw-j2', from: 'sw', to: 'jbof2', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.5, toAt: 0.5, labelAt: 0.5, label: '8× x4', color: TEAL },
      { id: 'e-sw-j3', from: 'sw', to: 'jbof3', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.851852, toAt: 0.5, labelAt: 0.5, label: '8× x4', color: AMBER },
      { id: 'e-p2p', from: 'jbof1', to: 'jbof2', fromSide: 'top', toSide: 'top',
        fromAt: 0.85, toAt: 0.15, via: [[556, 418], [634, 418]], label: 'P2P', color: PURPLE, style: 'dashed', bidir: true }
    ],
    steps: [
      { title: 'Overview',
        text: 'NVMe eliminates legacy HBA serialization with up to 64K queue pairs. Architects trade direct CPU root-complex lanes (~10 µs latency) against high-radix PCIe Gen5/Gen6 switches that fan a single x16 upstream link out to 24+ E3.S drives.',
        nodes: [], edges: [] },
      { title: 'Per-core lockless SQ/CQ submission',
        text: 'Each CPU core owns a dedicated Submission and Completion Queue pair in Host DDR5 (via io_uring or SPDK), submitting 64-byte commands and ringing the BAR0 doorbell without cross-core spinlocks.',
        nodes: ['core0', 'core1', 'dram', 'rc'], edges: ['e-c0-rc', 'e-c1-rc', 'e-rc-dram'] },
      { title: 'Direct CPU root path (~10 µs)',
        text: 'Wiring 4 PCIe Gen5/Gen6 lanes straight from the CPU Root Complex to an M.2 or U.2 eSSD avoids any switch hop, delivering ~10 µs 4 KiB read latency at 14–28 GB/s per drive until CPU root lanes run out.',
        nodes: ['rc', 'd_ssd', 'd_prof', 'dram'], edges: ['e-rc-direct', 'e-d-prof', 'e-rc-dram'] },
      { title: 'High-radix PCIe 6.0 switch fan-out',
        text: 'A 96–144 lane PCIe 6.0 switch terminates an x16 host link (128 GB/s) and fans out to 24× E3.S x4 drives (3:1 oversubscription), adding only ~150–300 ns while enabling dense storage JBOFs.',
        nodes: ['rc', 'sw', 'jbof1', 'jbof2', 'jbof3'], edges: ['e-rc-sw', 'e-sw-j1', 'e-sw-j2', 'e-sw-j3'] },
      { title: 'Switch peer-to-peer (P2P) routing',
        text: 'Traffic between endpoints under the same PCIe switch routes directly across the internal non-blocking crossbar (drive-to-drive rebuilds or drive-to-NIC/GPU DMA) without consuming CPU root bandwidth.',
        nodes: ['sw', 'jbof1', 'jbof2'], edges: ['e-sw-j1', 'e-sw-j2', 'e-p2p'] },
      { title: 'SPDK polling vs blk-mq MSI-X completion',
        text: 'Kernel blk-mq uses interrupt coalescing and per-core MSI-X vectors to wake sleeping threads efficiently, whereas SPDK pins user-space pollers to CQ phase bits for sub-microsecond software overhead at >10M IOPS.',
        nodes: ['core0', 'core1', 'rc', 'dram'], edges: ['e-c0-rc', 'e-c1-rc', 'e-rc-dram'] }
    ]
  };

  /* ------------------------------------------------------------------
     2. nvme-sriov-vfio — NVMe SR-IOV, Namespace Virtualization & VFIO
     ------------------------------------------------------------------ */
  D['nvme-sriov-vfio'] = {
    title: 'NVMe SR-IOV, Namespace Virtualization & VFIO/IOMMU',
    subtitle: 'Direct guest VF doorbells · Hardware GPA→HPA DMA · Per-VF IOPS/BW QoS',
    groups: [
      { id: 'guests', label: 'Guest VMs · Ring 3 / Guest Kernel', x: 20, y: 48, w: 228, h: 356, color: BLUE },
      { id: 'ssd', label: 'Enterprise SR-IOV NVMe SSD Controller & Flash', x: 556, y: 48, w: 424, h: 496, color: GREEN }
    ],
    nodes: [
      { id: 'vm1', label: 'VM 1 · VFIO Guest', sub: 'Guest nvme.ko · owns VF 1 BAR0',
        x: 34, y: 78, w: 200, h: 72, color: BLUE },
      { id: 'vm2', label: 'VM 2 · SPDK Guest', sub: 'User-space poll · owns VF 2 BAR0',
        x: 34, y: 172, w: 200, h: 72, color: BLUE },
      { id: 'vm3', label: 'VM 3..64 · Tenants', sub: 'VFIO direct vs SW vhost-user-blk',
        x: 34, y: 266, w: 200, h: 120, color: PURPLE,
        fields: ['VFIO pass-thru', 'vs vhost-blk'] },
      { id: 'hyp', label: 'KVM / QEMU Hypervisor', sub: 'PF0 driver · VFIO setup · off I/O path',
        x: 20, y: 428, w: 228, h: 112, color: INDIGO,
        fields: ['SR-IOV cfg', 'NS attach'] },

      { id: 'iommu', label: 'Hardware IOMMU', sub: 'VT-d / AMD-Vi · per-BDF page tables',
        x: 320, y: 146, w: 156, h: 152, color: TEAL, shape: 'chip',
        fieldsDir: 'col',
        fields: [
          { label: 'DMA Remap', note: 'GPA→HPA' },
          { label: 'Posted IRQ', note: 'VF MSI-X' }
        ] },
      { id: 'vhost', label: 'vhost-user-blk (Alt)', sub: 'Host SPDK poll core + virtqueue',
        x: 320, y: 322, w: 156, h: 82, color: SLATE, shape: 'note' },

      { id: 'vf1', label: 'VF 1 · Sec. Ctrl 1', sub: 'Dedicated BAR0 doorbell + SQ/CQ',
        x: 572, y: 78, w: 178, h: 72, color: BLUE },
      { id: 'vf2', label: 'VF 2 · Sec. Ctrl 2', sub: 'Dedicated BAR0 doorbell + SQ/CQ',
        x: 572, y: 176, w: 178, h: 76, color: BLUE },
      { id: 'vfn', label: 'VF 3..64 · Sec. Ctrls', sub: 'Isolated PCIe requester IDs (BDF)',
        x: 572, y: 276, w: 178, h: 76, color: PURPLE },
      { id: 'pf0', label: 'PF 0 · Primary Ctrl', sub: 'Admin Queue · VF & QoS provisioning',
        x: 572, y: 428, w: 178, h: 102, color: INDIGO,
        fields: ['Admin SQ/CQ', 'QoS regs'] },

      { id: 'nsr', label: 'Namespace Router', sub: 'Controller-to-NSID access ACL',
        x: 784, y: 78, w: 180, h: 150, color: TEAL,
        fieldsDir: 'col',
        fields: [
          { label: 'NSID 1', note: 'Priv→VF1' },
          { label: 'NSID 2', note: 'Priv→VF2' },
          { label: 'NSID 3', note: 'Shared' }
        ] },
      { id: 'qos', label: 'HW QoS Arbiter', sub: 'Per-VF IOPS & BW token buckets',
        x: 784, y: 256, w: 180, h: 108, color: AMBER,
        bars: [
          { label: 'VF1', value: 0.82, text: '500K IO/s', color: BLUE },
          { label: 'VF2', value: 0.44, text: '250K IO/s', color: PURPLE }
        ] },
      { id: 'nand', label: 'Shared TLC NAND', sub: '16-ch ONFI · hardware FTL pool',
        x: 784, y: 408, w: 180, h: 122, color: GREEN, shape: 'cyl' }
    ],
    edges: [
      { id: 'e-vm1-vf1', from: 'vm1', to: 'vf1', fromSide: 'right', toSide: 'left',
        fromAt: 0.35, toAt: 0.35, labelAt: 0.5, label: 'Direct VF1 MMIO doorbell (0 VM-exits)', color: GREEN },
      { id: 'e-vm1-iommu', from: 'vm1', to: 'iommu', fromSide: 'right', toSide: 'left',
        fromAt: 0.82, toAt: 0.16, via: [[278, 137], [278, 170]], color: BLUE, bidir: true },
      { id: 'e-vm2-iommu', from: 'vm2', to: 'iommu', fromSide: 'right', toSide: 'left',
        color: BLUE, bidir: true },
      { id: 'e-vm3-iommu', from: 'vm3', to: 'iommu', fromSide: 'right', toSide: 'left',
        fromAt: 0.16, toAt: 0.88, color: PURPLE, bidir: true },
      { id: 'e-vm3-vhost', from: 'vm3', to: 'vhost', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'SW poll', color: SLATE, style: 'dashed' },
      { id: 'e-vhost-vfn', from: 'vhost', to: 'vfn', fromSide: 'right', toSide: 'left',
        color: SLATE, style: 'dashed' },
      { id: 'e-iommu-vf1', from: 'iommu', to: 'vf1', fromSide: 'right', toSide: 'left',
        fromAt: 0.14, toAt: 0.78, via: [[516, 167], [516, 134]], color: TEAL, bidir: true },
      { id: 'e-iommu-vf2', from: 'iommu', to: 'vf2', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'GPA→HPA', color: TEAL, bidir: true },
      { id: 'e-iommu-vfn', from: 'iommu', to: 'vfn', fromSide: 'right', toSide: 'left',
        fromAt: 0.86, toAt: 0.35, via: [[516, 277], [516, 303]], color: TEAL, bidir: true },
      { id: 'e-hyp-iommu', from: 'hyp', to: 'iommu', fromSide: 'right', toSide: 'left',
        fromAt: 0.20, toAt: 0.94, via: [[278, 450], [278, 289]], color: INDIGO, style: 'dashed' },
      { id: 'e-hyp-pf0', from: 'hyp', to: 'pf0', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'Admin Queue · VF & NS provisioning', color: INDIGO },
      { id: 'e-vf1-nsr', from: 'vf1', to: 'nsr', fromSide: 'right', toSide: 'left',
        color: BLUE },
      { id: 'e-vf2-nsr', from: 'vf2', to: 'nsr', fromSide: 'right', toSide: 'left',
        color: BLUE },
      { id: 'e-vfn-qos', from: 'vfn', to: 'qos', fromSide: 'right', toSide: 'left',
        color: PURPLE },
      { id: 'e-pf0-qos', from: 'pf0', to: 'qos', fromSide: 'right', toSide: 'left',
        fromAt: 0.25, toAt: 0.85, via: [[766, 454], [766, 348]], color: INDIGO, style: 'dashed' },
      { id: 'e-nsr-qos', from: 'nsr', to: 'qos', fromSide: 'bottom', toSide: 'top',
        color: TEAL },
      { id: 'e-qos-nand', from: 'qos', to: 'nand', fromSide: 'bottom', toSide: 'top',
        labelAt: 0.5, label: 'Arbitrated flash I/O', color: GREEN }
    ],
    steps: [
      { title: 'Overview',
        text: 'Enterprise NVMe SSDs combine PCIe SR-IOV with NVMe Namespace Management so up to 64 guest VMs get near-bare-metal storage latency without hypervisor I/O mediation or noisy-neighbor interference.',
        nodes: [], edges: [] },
      { title: 'Hypervisor configures PF0, VFs & namespaces',
        text: 'KVM/QEMU binds PF0 on the host, issues NVMe Admin commands to carve out Private (NSID 1, 2) and Shared (NSID 3) namespaces, assigns Secondary Controllers to VF1..VF64, and maps each VF via VFIO.',
        nodes: ['hyp', 'iommu', 'pf0', 'nsr', 'qos'], edges: ['e-hyp-pf0', 'e-hyp-iommu', 'e-pf0-qos'] },
      { title: 'Guest VM rings VF doorbell with zero VM-exits',
        text: 'The VF1 BAR0 doorbell page is mapped straight into VM 1 guest address space. Writing the SQ tail pointer goes directly over PCIe to Secondary Controller 1, completely bypassing KVM/QEMU.',
        nodes: ['vm1', 'vf1'], edges: ['e-vm1-vf1'] },
      { title: 'IOMMU translates GPA→HPA & posts interrupts',
        text: 'When the SSD DMAs command and data buffers tagged with VF1/VF2 PCIe BDFs, the hardware IOMMU translates Guest Physical to Host Physical Addresses on the fly and posts MSI-X interrupts straight into guest vCPUs.',
        nodes: ['vm1', 'vm2', 'iommu', 'vf1', 'vf2'], edges: ['e-vm1-iommu', 'e-vm2-iommu', 'e-iommu-vf1', 'e-iommu-vf2'] },
      { title: 'Namespace isolation & hardware QoS arbitration',
        text: 'Inside the SSD controller, the Namespace Router enforces strict NSID access control per VF while hardware token-bucket arbiters cap per-VF IOPS and bandwidth before flash submission.',
        nodes: ['vf1', 'vf2', 'vfn', 'nsr', 'qos', 'nand'], edges: ['e-vf1-nsr', 'e-vf2-nsr', 'e-vfn-qos', 'e-nsr-qos', 'e-qos-nand'] },
      { title: 'Trade-off: VFIO pass-through vs vhost-user-blk',
        text: 'SR-IOV/VFIO saves host CPU cores and delivers bare-metal latency, whereas software vhost-user-blk burns dedicated host SPDK poll cores and memory copies in exchange for effortless VM live migration.',
        nodes: ['vm3', 'vhost', 'iommu', 'vfn'], edges: ['e-vm3-vhost', 'e-vhost-vfn', 'e-vm3-iommu', 'e-iommu-vfn'] }
    ]
  };

  /* ------------------------------------------------------------------
     3. nvme-dualport-ha — Dual-Port NVMe (2×2), Active-Active HA & ANA
     ------------------------------------------------------------------ */
  D['nvme-dualport-ha'] = {
    title: 'Dual-Port NVMe (2×2 Lanes), Active-Active HA & ANA',
    subtitle: 'Asymmetric Namespace Access multipathing · Redundant controllers · Sub-second failover',
    groups: [
      { id: 'hosts', label: 'Cluster Multipath Hosts', x: 20, y: 48, w: 192, h: 492, color: BLUE },
      { id: 'encl', label: 'HA Storage Enclosure', x: 316, y: 48, w: 204, h: 492, color: INDIGO },
      { id: 'dssd', label: 'Dual-Port E3.S / U.3 SSD (2×2 PCIe)', x: 672, y: 48, w: 308, h: 492, color: GREEN }
    ],
    nodes: [
      { id: 'h1', label: 'Host 1 · Multipath', sub: 'nvme-multipath · ANA state table',
        x: 34, y: 92, w: 164, h: 120, color: BLUE,
        fieldsDir: 'col',
        fields: [
          { label: 'Path A', note: 'ANA Opt' },
          { label: 'Path B', note: 'Non-Opt' }
        ] },
      { id: 'h2', label: 'Host 2 · Multipath', sub: 'Cluster peer · active-active I/O',
        x: 34, y: 356, w: 164, h: 120, color: BLUE,
        fieldsDir: 'col',
        fields: [
          { label: 'Path B', note: 'ANA Opt' },
          { label: 'Path A', note: 'Non-Opt' }
        ] },

      { id: 'ctrlA', label: 'Controller A (Top)', sub: 'PCIe RC A + Target · Fault Domain A',
        x: 332, y: 92, w: 172, h: 120, color: GREEN },
      { id: 'hb', label: 'NTB / RoCE Mirror', sub: 'Heartbeat + cache mirror',
        x: 328, y: 248, w: 180, h: 72, color: AMBER, shape: 'pill' },
      { id: 'ctrlB', label: 'Controller B (Bot)', sub: 'PCIe RC B + Target · Fault Domain B',
        x: 332, y: 356, w: 172, h: 120, color: TEAL },

      { id: 'mid', label: 'Passive Midplane', sub: 'Zero active ASIC · 2×2 traces',
        x: 540, y: 92, w: 92, h: 384, color: SLATE },

      { id: 'portA', label: 'Port A (PCIe x2)', sub: 'RefClk/Pwr A · Pri Ctrl 0',
        x: 688, y: 92, w: 136, h: 108, color: GREEN },
      { id: 'rsv', label: 'NVMe Reservations', sub: 'PR keys · split-brain fence',
        x: 688, y: 236, w: 136, h: 96, color: RED },
      { id: 'portB', label: 'Port B (PCIe x2)', sub: 'RefClk/Pwr B · Pri Ctrl 1',
        x: 688, y: 368, w: 136, h: 108, color: TEAL },

      { id: 'nspool', label: 'Shared NS Pool', sub: 'Dual-ported NSIDs + PLP caps',
        x: 848, y: 112, w: 118, h: 344, color: GREEN, shape: 'cyl',
        fieldsDir: 'col',
        fields: ['NSID 1 (Opt A)', 'NSID 2 (Opt B)', 'PLP Holdup'] }
    ],
    edges: [
      { id: 'e-h1-ca', from: 'h1', to: 'ctrlA', fromSide: 'right', toSide: 'left',
        fromAt: 0.35, toAt: 0.35, labelAt: 0.5, label: 'ANA Optimized', color: GREEN, bidir: true },
      { id: 'e-h2-cb', from: 'h2', to: 'ctrlB', fromSide: 'right', toSide: 'left',
        fromAt: 0.65, toAt: 0.65, labelAt: 0.5, label: 'ANA Optimized', color: GREEN, bidir: true },
      { id: 'e-h1-cb', from: 'h1', to: 'ctrlB', fromSide: 'right', toSide: 'left',
        fromAt: 0.78, toAt: 0.22, via: [[248, 186], [248, 382]],
        label: 'ANA Non-Opt', labelDx: 16, labelDy: -26, color: AMBER, style: 'dashed', bidir: true },
      { id: 'e-h2-ca', from: 'h2', to: 'ctrlA', fromSide: 'right', toSide: 'left',
        fromAt: 0.22, toAt: 0.78, via: [[282, 382], [282, 186]],
        label: 'Standby path', labelDx: -16, labelDy: 26, color: AMBER, style: 'dashed', bidir: true },
      { id: 'e-ca-hb', from: 'ctrlA', to: 'hb', fromSide: 'bottom', toSide: 'top',
        color: AMBER, bidir: true },
      { id: 'e-hb-cb', from: 'hb', to: 'ctrlB', fromSide: 'bottom', toSide: 'top',
        color: AMBER, bidir: true },
      { id: 'e-ca-mid', from: 'ctrlA', to: 'mid', fromSide: 'right', toSide: 'left',
        color: GREEN, bidir: true },
      { id: 'e-mid-pa', from: 'mid', to: 'portA', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'x2', color: GREEN, bidir: true },
      { id: 'e-cb-mid', from: 'ctrlB', to: 'mid', fromSide: 'right', toSide: 'left',
        color: TEAL, bidir: true },
      { id: 'e-mid-pb', from: 'mid', to: 'portB', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'x2', color: TEAL, bidir: true },
      { id: 'e-pa-rsv', from: 'portA', to: 'rsv', fromSide: 'bottom', toSide: 'top',
        color: RED, style: 'dashed' },
      { id: 'e-pb-rsv', from: 'portB', to: 'rsv', fromSide: 'top', toSide: 'bottom',
        color: RED, style: 'dashed' },
      { id: 'e-pa-ns', from: 'portA', to: 'nspool', fromSide: 'right', toSide: 'left',
        color: GREEN, bidir: true },
      { id: 'e-rsv-ns', from: 'rsv', to: 'nspool', fromSide: 'right', toSide: 'left',
        color: RED },
      { id: 'e-pb-ns', from: 'portB', to: 'nspool', fromSide: 'right', toSide: 'left',
        color: TEAL, bidir: true }
    ],
    steps: [
      { title: 'Overview',
        text: 'Enterprise HA storage bifurcates 4 drive lanes into 2×2 independent PCIe ports across a passive midplane, eliminating every single point of failure from enclosure controllers down to SSD clock/reset domains.',
        nodes: [], edges: [] },
      { title: 'Dual-port 2×2 physical & passive midplane isolation',
        text: 'An E3.S or U.3 drive splits its x4 edge connector into Port A (x2) and Port B (x2) with separate RefClk and PERST# reset pins wired across a purely passive midplane containing zero active silicon.',
        nodes: ['ctrlA', 'ctrlB', 'mid', 'portA', 'portB', 'nspool'],
        edges: ['e-ca-mid', 'e-mid-pa', 'e-cb-mid', 'e-mid-pb', 'e-pa-ns', 'e-pb-ns'] },
      { title: 'Normal active-active I/O via ANA Optimized paths',
        text: 'Controllers advertise Asymmetric Namespace Access (ANA) states per NSID: Host 1 sends NSID 1 I/O over its ANA Optimized path (Controller A -> Port A) while Host 2 drives NSID 2 via Controller B -> Port B.',
        nodes: ['h1', 'h2', 'ctrlA', 'ctrlB', 'mid', 'portA', 'portB', 'nspool'],
        edges: ['e-h1-ca', 'e-h2-cb', 'e-ca-mid', 'e-mid-pa', 'e-cb-mid', 'e-mid-pb', 'e-pa-ns', 'e-pb-ns'] },
      { title: 'Cache mirroring & NVMe Reservation persistent fencing',
        text: 'Dirty write metadata mirrors over the inter-controller NTB/RoCE link, while NVMe Reservations (Write Exclusive / Registrants Only) store persistent keys inside SSD non-volatile memory to prevent split-brain writes.',
        nodes: ['ctrlA', 'hb', 'ctrlB', 'portA', 'portB', 'rsv', 'nspool'],
        edges: ['e-ca-hb', 'e-hb-cb', 'e-pa-rsv', 'e-pb-rsv', 'e-rsv-ns'] },
      { title: 'Controller A hardware failure detection',
        text: 'When Controller A suffers a kernel panic, ASIC hang, or power loss, heartbeat keepalives drop immediately while isolated Port A clock/reset circuitry shields Port B and PLP holdup capacitors protect in-flight flash writes.',
        nodes: ['ctrlA', 'hb', 'ctrlB', 'mid', 'portA'],
        edges: ['e-ca-hb', 'e-hb-cb', 'e-ca-mid', 'e-mid-pa'] },
      { title: 'Sub-second ANA failover via Controller B & Port B',
        text: 'Controller B preempts Controller A reservation keys, transitions NSID 1 to ANA Optimized on Port B, and emits an Asynchronous Event Notification so Host 1 nvme-multipath reroutes queued I/O with zero downtime.',
        nodes: ['h1', 'ctrlB', 'mid', 'portB', 'rsv', 'nspool'],
        edges: ['e-h1-cb', 'e-cb-mid', 'e-mid-pb', 'e-pb-rsv', 'e-pb-ns'] }
    ]
  };

  /* ------------------------------------------------------------------
     4. nvme-of-rdma-tcp — NVMe over Fabrics: RDMA, TCP & FC-NVMe
     ------------------------------------------------------------------ */
  D['nvme-of-rdma-tcp'] = {
    title: 'NVMe over Fabrics (NVMe-oF): RDMA, TCP & FC-NVMe',
    subtitle: 'Capsule + SGL encapsulation · Zero-copy RoCEv2/IB (~18 µs) vs routed NVMe/TCP',
    groups: [
      { id: 'init', label: 'Compute Host Initiator', x: 20, y: 48, w: 204, h: 492, color: BLUE },
      { id: 'fab', label: '400G / 800G Fabric', x: 508, y: 48, w: 176, h: 492, color: INDIGO },
      { id: 'tgt', label: 'Disaggregated JBOF Target', x: 754, y: 48, w: 226, h: 492, color: TEAL }
    ],
    nodes: [
      { id: 'hram', label: 'Host DDR5 Buffers', sub: 'Pinned MR (VA + R_Key) · 0 copy',
        x: 32, y: 82, w: 180, h: 92, color: GREEN, shape: 'cyl' },
      { id: 'caps', label: 'NVMe Capsule Builder', sub: '64B SQE + SGL descriptor',
        x: 32, y: 208, w: 180, h: 108, color: BLUE,
        fields: ['64B Cmd', 'SGL + Key'] },
      { id: 'drv', label: 'NVMe-oF Host Drivers', sub: 'Unified blk-mq fabric layer',
        x: 32, y: 350, w: 180, h: 168, color: INDIGO,
        fieldsDir: 'col',
        fields: [
          { label: 'nvme-rdma', note: 'RoCE / IB' },
          { label: 'nvme-tcp', note: 'TCP PDU' },
          { label: 'nvme-fc', note: 'FC-NVMe' }
        ] },

      { id: 'rnic', label: 'Host RNIC / DPU', sub: '400G/800G · HW QP & RDMA DMA',
        x: 264, y: 112, w: 140, h: 200, color: TEAL, shape: 'chip',
        fieldsDir: 'col',
        fields: ['QP Send/Recv', 'RDMA Engine'] },
      { id: 'tnic', label: 'TCP NIC / FC HBA', sub: 'Socket PDU / FCP frame offload',
        x: 264, y: 368, w: 140, h: 140, color: AMBER, shape: 'chip' },

      { id: 'rdma_fab', label: 'Lossless RDMA Fabric', sub: 'RoCEv2 (PFC + ECN) / InfiniBand',
        x: 520, y: 112, w: 152, h: 200, color: GREEN,
        bars: [
          { label: 'LAT', value: 0.22, text: '~18 µs', color: GREEN },
          { label: 'CPU', value: 0.08, text: '~0%', color: TEAL }
        ] },
      { id: 'tcp_fab', label: 'Routed IP / FC SAN', sub: 'L3 Clos (NVMe/TCP) or FC fabric',
        x: 520, y: 368, w: 152, h: 140, color: AMBER,
        bars: [
          { label: 'LAT', value: 0.56, text: '~50 µs', color: AMBER },
          { label: 'SPAN', value: 0.95, text: 'DC-wide', color: BLUE }
        ] },

      { id: 'tdpu', label: 'Target DPU / JBOF SoC', sub: 'HW capsule parser + PCIe switch',
        x: 788, y: 112, w: 176, h: 200, color: TEAL, shape: 'chip',
        fieldsDir: 'col',
        fields: [
          { label: 'Capsule Engine', note: 'SQE/CQE' },
          { label: 'RDMA Master', note: 'R/W RAM' }
        ] },
      { id: 'pool1', label: 'eSSD Pool A (1–48)', sub: 'Gen5 E3.S · shared namespaces',
        x: 788, y: 338, w: 168, h: 80, color: GREEN, shape: 'stack' },
      { id: 'pool2', label: 'eSSD Pool B (49–96)', sub: 'Disaggregated elastic capacity',
        x: 788, y: 444, w: 168, h: 80, color: SLATE, shape: 'stack' }
    ],
    edges: [
      { id: 'e-ram-rnic', from: 'hram', to: 'rnic', fromSide: 'right', toSide: 'left',
        fromAt: 0.65, toAt: 0.15, color: GREEN, bidir: true },
      { id: 'e-caps-rnic', from: 'caps', to: 'rnic', fromSide: 'right', toSide: 'left',
        color: BLUE },
      { id: 'e-drv-caps', from: 'drv', to: 'caps', fromSide: 'top', toSide: 'bottom',
        color: INDIGO },
      { id: 'e-drv-tnic', from: 'drv', to: 'tnic', fromSide: 'right', toSide: 'left',
        color: AMBER, bidir: true },

      { id: 'e-cmd-1', from: 'rnic', to: 'rdma_fab', fromSide: 'right', toSide: 'left',
        fromAt: 0.20, toAt: 0.20, labelAt: 0.5, label: '1. Cmd Caps', color: BLUE },
      { id: 'e-cmd-2', from: 'rdma_fab', to: 'tdpu', fromSide: 'right', toSide: 'left',
        fromAt: 0.20, toAt: 0.20, labelAt: 0.5, label: 'RDMA Send', color: BLUE },

      { id: 'e-rw-1', from: 'tdpu', to: 'rdma_fab', fromSide: 'left', toSide: 'right',
        fromAt: 0.50, toAt: 0.50, labelAt: 0.5, label: '2. RDMA R/W', color: GREEN, bidir: true },
      { id: 'e-rw-2', from: 'rdma_fab', to: 'rnic', fromSide: 'left', toSide: 'right',
        fromAt: 0.50, toAt: 0.50, labelAt: 0.5, label: '0-copy DMA', color: GREEN, bidir: true },

      { id: 'e-cqe-1', from: 'tdpu', to: 'rdma_fab', fromSide: 'left', toSide: 'right',
        fromAt: 0.80, toAt: 0.80, labelAt: 0.5, label: '3. 16B CQE', color: TEAL },
      { id: 'e-cqe-2', from: 'rdma_fab', to: 'rnic', fromSide: 'left', toSide: 'right',
        fromAt: 0.80, toAt: 0.80, labelAt: 0.5, label: '~18 µs end', color: TEAL },

      { id: 'e-tcp-1', from: 'tnic', to: 'tcp_fab', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'TCP PDU', color: AMBER, bidir: true },
      { id: 'e-tcp-2', from: 'tcp_fab', to: 'tdpu', fromSide: 'right', toSide: 'left',
        fromAt: 0.5, toAt: 0.92, via: [[720, 438], [720, 296]], label: 'C2H / H2C', color: AMBER, bidir: true },

      { id: 'e-tdpu-p1', from: 'tdpu', to: 'pool1', fromSide: 'bottom', toSide: 'top',
        color: GREEN, bidir: true },
      { id: 'e-tdpu-p2', from: 'tdpu', to: 'pool2', fromSide: 'bottom', toSide: 'left',
        fromAt: 0.12, via: [[766, 326], [766, 484]], color: SLATE, bidir: true }
    ],
    steps: [
      { title: 'Overview',
        text: 'NVMe over Fabrics extends the native NVMe queue model across 400G/800G networks by replacing local PCIe PRPs with fabric Capsules and Scatter-Gather Lists (SGLs), pooling 24–96 eSSDs per JBOF.',
        nodes: [], edges: [] },
      { title: 'Host builds Command Capsule + SGL',
        text: 'Instead of physical page lists, nvme-rdma / nvme-tcp wraps the 64-byte NVMe Submission Queue Entry and a keyed SGL descriptor (Host Virtual Address, Length, R_Key) into a Command Capsule.',
        nodes: ['hram', 'caps', 'drv', 'rnic'], edges: ['e-drv-caps', 'e-caps-rnic', 'e-ram-rnic'] },
      { title: 'RDMA Send delivers capsule to JBOF target',
        text: 'The Host RNIC transmits the Command Capsule via two-sided RDMA Send across the lossless RoCEv2 (PFC/ECN) or InfiniBand spine-leaf fabric directly into a pre-posted receive queue on the Target DPU.',
        nodes: ['rnic', 'rdma_fab', 'tdpu'], edges: ['e-cmd-1', 'e-cmd-2'] },
      { title: 'Target drives zero-copy RDMA Read / Write',
        text: 'The Target DPU DMAs blocks from the NVMe eSSD pool and issues one-sided RDMA Write (for host reads) or RDMA Read (for host writes) straight into pinned Host DDR5 RAM with zero host CPU copies.',
        nodes: ['hram', 'rnic', 'rdma_fab', 'tdpu', 'pool1', 'pool2'],
        edges: ['e-ram-rnic', 'e-rw-1', 'e-rw-2', 'e-tdpu-p1', 'e-tdpu-p2'] },
      { title: 'Completion Capsule returns (~18 µs total)',
        text: 'Once data transfer settles, the Target sends a 16-byte Response Capsule (CQE) via RDMA Send to complete the I/O in ~18–22 µs end-to-end—within ~8 µs of local direct-attached flash.',
        nodes: ['rnic', 'rdma_fab', 'tdpu'], edges: ['e-cqe-1', 'e-cqe-2'] },
      { title: 'NVMe/TCP & FC-NVMe across routed data centers',
        text: 'NVMe/TCP encapsulates capsules + C2HData/H2CData PDUs over standard routed Ethernet (~45–80 µs, zero PFC tuning), while FC-NVMe runs natively alongside enterprise Fibre Channel SANs.',
        nodes: ['drv', 'tnic', 'tcp_fab', 'tdpu', 'pool1'],
        edges: ['e-drv-tnic', 'e-tcp-1', 'e-tcp-2', 'e-tdpu-p1'] }
    ]
  };

  /* ------------------------------------------------------------------
     5. nvme-gpudirect-p2p — GPUDirect Storage, PCIe P2P DMA & CMB/PMR
     ------------------------------------------------------------------ */
  D['nvme-gpudirect-p2p'] = {
    title: 'GPUDirect Storage (GDS), PCIe P2P DMA & CMB / PMR',
    subtitle: 'Zero-bounce eSSD → GPU HBM3E streaming vs legacy CPU page-cache copies',
    groups: [
      { id: 'host', label: 'Host CPU Complex · Legacy Bounce Path vs GDS Control Plane', x: 20, y: 48, w: 960, h: 188, color: SLATE },
      { id: 'essd_grp', label: 'Enterprise NVMe eSSD', x: 20, y: 290, w: 316, h: 254, color: TEAL },
      { id: 'gpu_grp', label: 'AI Accelerator (GPU)', x: 676, y: 290, w: 304, h: 254, color: PURPLE }
    ],
    nodes: [
      { id: 'cpu_rc', label: 'Host CPU & Root Complex', sub: 'Legacy IRQ + memcpy · CPU bottleneck',
        x: 34, y: 80, w: 200, h: 138, color: RED, shape: 'chip',
        bars: [
          { label: 'LEGACY', value: 0.90, text: '3 copies', color: RED },
          { label: 'GDS', value: 0.12, text: 'Ctrl only', color: GREEN }
        ] },
      { id: 'ddr5', label: 'Host DDR5 Page Cache', sub: 'Legacy bounce buffer · wasted DRAM BW',
        x: 316, y: 80, w: 220, h: 138, color: RED, shape: 'cyl',
        fields: ['1. SSD→RAM', '2. VFS', '3. H2D'] },
      { id: 'cufile', label: 'AI App · libcufile', sub: 'cuFileRead() / cuFileWrite() API',
        x: 592, y: 80, w: 176, h: 138, color: BLUE,
        fieldsDir: 'col',
        fields: ['cuFileBufRegister', 'cuFileRead async'] },
      { id: 'nvfs', label: 'nvidia-fs + nvme.ko', sub: 'Pins GPU BAR1 PA into NVMe SGL',
        x: 800, y: 80, w: 164, h: 138, color: INDIGO,
        fieldsDir: 'col',
        fields: ['BAR1 P2P map', 'NVMe SQ submit'] },

      { id: 'ssd_dma', label: 'NVMe DMA Engine & Flash', sub: 'Streams 64-bit PCIe MWrs to BAR1',
        x: 38, y: 320, w: 280, h: 98, color: GREEN,
        fields: ['16-ch TLC NAND', 'PCIe Gen6 x4/x8'] },
      { id: 'cmb', label: 'On-SSD CMB & PMR (BAR)', sub: 'BAR-mapped SQ/CQ + persistent metadata',
        x: 38, y: 444, w: 280, h: 86, color: PURPLE,
        fields: ['CMB (in-BAR SQ)', 'PMR (byte-NVM)'] },

      { id: 'pcie_sw', label: 'PCIe 6.0 P2P Switch', sub: 'Non-blocking crossbar · bypasses CPU',
        x: 418, y: 320, w: 176, h: 98, color: GREEN, shape: 'chip' },

      { id: 'gpu_bar', label: 'GPU PCIe BAR1 Aperture', sub: 'Exposes HBM3E slices on PCIe bus',
        x: 694, y: 320, w: 268, h: 80, color: PURPLE },
      { id: 'gpu_hbm', label: 'GPU SMs & HBM3E Memory', sub: 'Checkpoints & tensors ready in HBM3E',
        x: 694, y: 422, w: 268, h: 110, color: PURPLE, shape: 'cyl',
        fields: ['8 TB/s HBM3E', 'Tensor Cores'] }
    ],
    edges: [
      { id: 'e-leg-1', from: 'ssd_dma', to: 'cpu_rc', fromSide: 'top', toSide: 'bottom',
        fromAt: 0.342857, toAt: 0.5, labelAt: 0.56, label: '1: Legacy DMA', color: RED, style: 'dashed' },
      { id: 'e-leg-2', from: 'cpu_rc', to: 'ddr5', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: '2: Bounce', color: RED, style: 'dashed', bidir: true },
      { id: 'e-leg-3', from: 'ddr5', to: 'pcie_sw', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.7, toAt: 0.295455, labelAt: 0.44, label: '3: H2D copy', color: RED, style: 'dashed' },

      { id: 'e-app-nvfs', from: 'cufile', to: 'nvfs', fromSide: 'right', toSide: 'left',
        color: BLUE },
      { id: 'e-nvfs-bar', from: 'nvfs', to: 'gpu_bar', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.5, toAt: 0.701493, labelAt: 0.44, label: 'Pin BAR1', color: INDIGO, style: 'dashed' },
      { id: 'e-nvfs-sw', from: 'nvfs', to: 'pcie_sw', fromSide: 'bottom', toSide: 'top',
        fromAt: 0.18, toAt: 0.75, via: [[830, 264], [550, 264]], label: 'Submit SGL (BAR1 PA)', color: BLUE },

      { id: 'e-p2p-1', from: 'ssd_dma', to: 'pcie_sw', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'P2P DMA', color: GREEN, width: 2.6 },
      { id: 'e-p2p-2', from: 'pcie_sw', to: 'gpu_bar', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'Direct BAR1', color: GREEN, width: 2.6 },
      { id: 'e-bar-hbm', from: 'gpu_bar', to: 'gpu_hbm', fromSide: 'bottom', toSide: 'top',
        color: PURPLE, width: 2.4 },
      { id: 'e-cmb-p2p', from: 'pcie_sw', to: 'cmb', fromSide: 'bottom', toSide: 'right',
        via: [[506, 476]], label: 'BAR MMIO SQ/CQ (CMB/PMR)', labelDx: 18, color: PURPLE, bidir: true }
    ],
    notes: [
      { x: 350, y: 500, w: 312, text: 'GDS cuts checkpoint latency ~2× and frees DDR5 channels by keeping tensors below the Root Complex.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'GPUDirect Storage (GDS) eliminates the host CPU and DDR5 bounce-buffer bottleneck, allowing NVMe eSSDs and NICs to stream AI checkpoints and training datasets peer-to-peer straight into GPU HBM3E.',
        nodes: [], edges: [] },
      { title: 'Legacy host bounce-buffer bottleneck',
        text: 'Traditional POSIX reads DMA from NVMe through the CPU Root Complex into Host DDR5 page cache, copy into user buffers, and then cudaMemcpy back down PCIe to the GPU—burning 2–3× memory bandwidth and CPU cores.',
        nodes: ['ssd_dma', 'cpu_rc', 'ddr5', 'pcie_sw', 'gpu_bar'],
        edges: ['e-leg-1', 'e-leg-2', 'e-leg-3', 'e-p2p-2'] },
      { title: 'cuFile & nvidia-fs register GPU BAR1 memory',
        text: 'The AI runtime calls cuFileBufRegister() and cuFileRead(); the nvidia-fs kernel driver pins target HBM3E pages inside the GPU PCIe BAR1 aperture without staging through host page cache.',
        nodes: ['cufile', 'nvfs', 'gpu_bar'],
        edges: ['e-app-nvfs', 'e-nvfs-bar'] },
      { title: 'NVMe command submission with BAR1 SGLs',
        text: 'nvidia-fs passes 64-bit GPU BAR1 physical bus addresses to nvme.ko, which submits the NVMe Read/Write SQE across the PCIe Switch so the SSD DMA engine targets GPU memory directly.',
        nodes: ['nvfs', 'pcie_sw', 'ssd_dma'],
        edges: ['e-nvfs-sw', 'e-p2p-1'] },
      { title: 'Zero-copy PCIe Switch P2P DMA into HBM3E',
        text: 'The NVMe SSD emits Posted Memory Write TLPs to GPU BAR1; the PCIe 6.0 Switch routes packets peer-to-peer straight into GPU HBM3E at >100 GB/s per GPU while host CPUs remain idle.',
        nodes: ['ssd_dma', 'pcie_sw', 'gpu_bar', 'gpu_hbm'],
        edges: ['e-p2p-1', 'e-p2p-2', 'e-bar-hbm'], notes: [0] },
      { title: 'CMB & PMR BAR-mapped queues and metadata',
        text: 'Controller Memory Buffer (CMB) places NVMe SQ/CQs in SSD BAR SRAM so peers/GPUs submit commands without host RAM fetches, while Persistent Memory Region (PMR) exposes byte-addressable non-volatile BAR logs.',
        nodes: ['cmb', 'pcie_sw', 'gpu_bar'], edges: ['e-cmb-p2p', 'e-p2p-2'] }
    ]
  };

  /* ------------------------------------------------------------------
     6. nvme-zns-fdp-cs — ZNS, Flexible Data Placement & Compute Storage
     ------------------------------------------------------------------ */
  D['nvme-zns-fdp-cs'] = {
    title: 'ZNS, Flexible Data Placement (FDP) & Computational Storage',
    subtitle: 'Stream/zone superblock isolation (WAF ≈ 1.0) · In-SSD eBPF / FPGA analytics filter',
    groups: [
      { id: 'host_apps', label: 'Host Workloads & NVMe Directives', x: 20, y: 48, w: 252, h: 496, color: BLUE },
      { id: 'ssd_ctrl', label: 'NVMe SSD Controller · Placement & Compute', x: 376, y: 48, w: 260, h: 496, color: TEAL },
      { id: 'nand_grp', label: 'NAND Superblocks (Erase Units)', x: 734, y: 48, w: 246, h: 496, color: GREEN }
    ],
    nodes: [
      { id: 'legacy_app', label: 'Legacy Mixed Random I/O', sub: 'Untagged LBA writes · hot+cold mixed',
        x: 36, y: 80, w: 220, h: 80, color: RED },
      { id: 'fdp_app', label: 'LSM-Tree / AI · FDP Hints', sub: 'Standard LBA + Reclaim Unit Handle',
        x: 36, y: 182, w: 220, h: 132, color: BLUE,
        fieldsDir: 'col', fieldH: 19,
        fields: [
          { label: 'RUH 0', note: 'Hot Metadata' },
          { label: 'RUH 1', note: 'Warm Index' },
          { label: 'RUH 2', note: 'Cold Ckpt' }
        ] },
      { id: 'zns_app', label: 'Log-Structured · ZNS', sub: 'Sequential Zone Append + Zone Reset',
        x: 36, y: 336, w: 220, h: 82, color: TEAL },
      { id: 'cs_app', label: 'OLAP / Parquet Analytics', sub: 'Push filter · receive 2 GB vs 100 GB',
        x: 36, y: 440, w: 220, h: 86, color: PURPLE },

      { id: 'conv_ftl', label: 'Conventional Page FTL', sub: '1 GB/TB DRAM · heavy GC copy loop',
        x: 392, y: 80, w: 228, h: 82, color: RED,
        bars: [{ label: 'WAF', value: 0.88, text: '3.5–5.0×', color: RED }] },
      { id: 'fdp_eng', label: 'FDP Stream Placer', sub: 'Maps RUH 0/1/2 → isolated Reclaim Units',
        x: 392, y: 192, w: 228, h: 112, color: BLUE,
        bars: [{ label: 'WAF', value: 0.22, text: '~1.05×', color: GREEN }] },
      { id: 'zns_map', label: 'ZNS Zone Mapper', sub: 'Lightweight zone map · 0 drive-side GC',
        x: 392, y: 334, w: 228, h: 84, color: TEAL,
        bars: [{ label: 'WAF', value: 0.18, text: '1.00×', color: GREEN }] },
      { id: 'cs_eng', label: 'Computational Storage', sub: 'TP4091 CS · eBPF / FPGA Parquet scan',
        x: 392, y: 440, w: 228, h: 86, color: PURPLE, shape: 'chip' },

      { id: 'sb_gc', label: 'Mixed Block (GC Thrash)', sub: 'Valid+stale pages · read-modify-erase',
        x: 748, y: 80, w: 218, h: 82, color: RED,
        fields: ['Hot', 'Stale', 'Cold', 'GC!'] },
      { id: 'sb_ruh0', label: 'Superblock A · RU 0 (Hot)', sub: 'Hot metadata · invalidates together',
        x: 748, y: 186, w: 218, h: 70, color: BLUE },
      { id: 'sb_ruh12', label: 'Superblocks B/C (RU 1–2)', sub: 'Warm index & cold ckpt isolated',
        x: 748, y: 276, w: 218, h: 70, color: GREEN },
      { id: 'sb_zone', label: 'ZNS Sequential Zones', sub: '1–2 GiB zone = physical erase unit',
        x: 748, y: 366, w: 218, h: 70, color: TEAL },
      { id: 'sb_parq', label: 'Columnar Flash Pages', sub: '100 GB scanned on internal bus',
        x: 748, y: 456, w: 218, h: 70, color: PURPLE, shape: 'cyl' }
    ],
    edges: [
      { id: 'e-leg-ftl', from: 'legacy_app', to: 'conv_ftl', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'Random LBA', color: RED, style: 'dashed' },
      { id: 'e-ftl-gc', from: 'conv_ftl', to: 'sb_gc', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'GC copy 3–5×', color: RED, style: 'dashed', bidir: true },

      { id: 'e-fdp-in', from: 'fdp_app', to: 'fdp_eng', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'Write + PID', color: BLUE },
      { id: 'e-fdp-ru0', from: 'fdp_eng', to: 'sb_ruh0', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'RUH 0', color: BLUE },
      { id: 'e-fdp-ru12', from: 'fdp_eng', to: 'sb_ruh12', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'RUH 1 & 2', color: GREEN },

      { id: 'e-zns-in', from: 'zns_app', to: 'zns_map', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: 'Zone Append', color: TEAL },
      { id: 'e-zns-zn', from: 'zns_map', to: 'sb_zone', fromSide: 'right', toSide: 'left',
        labelAt: 0.5, label: '1:1 Zone→EU', color: TEAL },

      { id: 'e-cs-host', from: 'cs_eng', to: 'cs_app', fromSide: 'left', toSide: 'right',
        labelAt: 0.5, label: '2 GB match', color: PURPLE, bidir: true },
      { id: 'e-cs-scan', from: 'sb_parq', to: 'cs_eng', fromSide: 'left', toSide: 'right',
        labelAt: 0.5, label: '100 GB scan', color: PURPLE }
    ],
    steps: [
      { title: 'Overview',
        text: 'Modern NVMe placement specs (FDP and ZNS) eliminate Flash Translation Layer garbage-collection cliffs, while Computational Storage pushes analytics filters directly onto the SSD controller next to NAND.',
        nodes: [], edges: [] },
      { title: 'Why conventional random writes cause WAF 3–5×',
        text: 'NAND writes in 16 KiB pages but erases in multi-gigabyte superblocks; mixing short-lived WAL metadata with cold checkpoints forces background FTL garbage collection to copy valid pages repeatedly (WAF 3–5×).',
        nodes: ['legacy_app', 'conv_ftl', 'sb_gc'], edges: ['e-leg-ftl', 'e-ftl-gc'] },
      { title: 'Flexible Data Placement (FDP) stream isolation',
        text: 'FDP keeps standard random-write LBA semantics—hosts simply tag writes with Reclaim Unit Handles (RUH 0 Hot, RUH 1 Warm, RUH 2 Cold) so each lifetime class lands in clean, isolated superblocks (WAF ~1.05).',
        nodes: ['fdp_app', 'fdp_eng', 'sb_ruh0', 'sb_ruh12'],
        edges: ['e-fdp-in', 'e-fdp-ru0', 'e-fdp-ru12'] },
      { title: 'Zoned Namespaces (ZNS) append-only zones',
        text: 'ZNS exposes physical erase units directly as sequential zones: hosts issue nameless Zone Append writes and explicit Zone Resets on LSM compaction, achieving WAF = 1.00 with deterministic tail latency.',
        nodes: ['zns_app', 'zns_map', 'sb_zone'], edges: ['e-zns-in', 'e-zns-zn'] },
      { title: 'DRAM & over-provisioning economics (FDP vs ZNS)',
        text: 'Eliminating drive-side GC lets ZNS shrink controller DRAM from ~1 GB/TB to coarse zone tables and reclaim 20–28% spare NAND over-provisioning, while FDP delivers ~95% of the endurance gain without app rewrites.',
        nodes: ['conv_ftl', 'fdp_eng', 'zns_map', 'sb_ruh12', 'sb_zone'],
        edges: ['e-fdp-ru12', 'e-zns-zn'] },
      { title: 'Computational Storage in-SSD Parquet filtering',
        text: 'Instead of hauling 100 GB of cold Parquet/ORC rows across PCIe, the host offloads an eBPF/FPGA predicate to the SSD Computational Storage Engine, scanning flash internally and returning only the 2 GB match.',
        nodes: ['cs_app', 'cs_eng', 'sb_parq'], edges: ['e-cs-scan', 'e-cs-host'] }
    ]
  };

})();
