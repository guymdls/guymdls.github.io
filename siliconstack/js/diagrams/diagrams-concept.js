/* =====================================================================
   CONCEPT DIAGRAMS — primary figures for concept / protocol entities.
   Schema: CONTRACTS.md §3. Rendered by js/diagram-engine.js.
   Design grid 1000 × 560; y < 44 is reserved for the auto title band.
   ===================================================================== */
(function () {
  'use strict';
  var D = window.ATLAS_DIAGRAMS = window.ATLAS_DIAGRAMS || {};

  /* ------------------------------------------------------------------
     mmu-tlb — virtual → physical address translation
     ------------------------------------------------------------------ */
  (function () {
    var BLUE = '#2563EB', TEAL = '#0D9488', AMBER = '#D97706', GREEN = '#059669', RED = '#DC2626', SLATE = '#475569';
    D['mmu-tlb'] = {
      title: 'Virtual → Physical Address Translation',
      subtitle: 'x86-64 4-level paging · 4 KiB pages',
      groups: [
        { id: 'tlbs', label: 'TLB hierarchy (CAM)', labelSide: 'right', x: 364, y: 52, w: 448, h: 124, color: BLUE },
        { id: 'walker', label: 'Hardware page walker · up to 4 memory reads', x: 24, y: 200, w: 788, h: 140, color: TEAL }
      ],
      nodes: [
        { id: 'va', label: 'Virtual Address', sub: '48-bit VA from a load / store',
          x: 24, y: 72, w: 316, h: 92, color: SLATE,
          fields: ['PML4 9b', 'PDPT 9b', 'PD 9b', 'PT 9b', 'Offset 12b'] },
        { id: 'l1', label: 'L1 dTLB', sub: '64–128 entries · ~1 cycle', x: 384, y: 82, w: 172, h: 74, color: BLUE },
        { id: 'l2', label: 'L2 STLB', sub: '2K–4K entries · ~7 cycles', x: 612, y: 82, w: 180, h: 74, color: BLUE, tag: 'PCID' },
        { id: 'pa', label: 'Physical Address', sub: 'to L1D / memory', x: 840, y: 72, w: 136, h: 120, color: GREEN,
          fieldsDir: 'col', fields: [{ label: 'PFN', note: 'PTE[51:12]' }, { label: 'Offset', note: 'VA[11:0]' }] },
        { id: 'cr3', label: 'CR3', sub: 'PML4 base + PCID', x: 632, y: 236, w: 140, h: 64, color: TEAL, shape: 'chip' },
        { id: 'pml4', label: 'PML4', sub: 'index VA[47:39]', x: 486, y: 236, w: 124, h: 64, color: TEAL },
        { id: 'pdpt', label: 'PDPT', sub: 'index VA[38:30]', x: 340, y: 236, w: 124, h: 64, color: TEAL },
        { id: 'pd', label: 'PD', sub: 'index VA[29:21]', x: 194, y: 236, w: 124, h: 64, color: TEAL },
        { id: 'pt', label: 'PT', sub: 'index VA[20:12]', x: 48, y: 236, w: 124, h: 64, color: TEAL },
        { id: 'perm', label: 'PTE OK?', sub: 'P · R/W · U/S · NX', x: 30, y: 374, w: 160, h: 100, color: AMBER, shape: 'diamond' },
        { id: 'fill', label: 'Fill STLB + L1 dTLB', sub: 'tag VPN + PCID → PFN, perms', x: 262, y: 392, w: 220, h: 60, color: BLUE },
        { id: 'fault', label: 'Page fault #PF → OS', sub: 'map page or SIGSEGV, then retry', x: 262, y: 486, w: 240, h: 58, color: RED }
      ],
      edges: [
        { id: 'e-va-l1', from: 'va', to: 'l1', label: 'VPN', color: SLATE },
        { id: 'e-l1-pa', from: 'l1', to: 'pa', label: 'hit', color: GREEN, fromSide: 'top', toSide: 'top', via: [[470, 44], [908, 44]] },
        { id: 'e-l1-l2', from: 'l1', to: 'l2', label: 'miss', color: AMBER },
        { id: 'e-l2-pa', from: 'l2', to: 'pa', label: 'hit', color: GREEN },
        { id: 'e-l2-cr3', from: 'l2', to: 'cr3', label: 'miss', color: AMBER },
        { id: 'e-cr3-pml4', from: 'cr3', to: 'pml4', color: TEAL },
        { id: 'e-pml4-pdpt', from: 'pml4', to: 'pdpt', color: TEAL },
        { id: 'e-pdpt-pd', from: 'pdpt', to: 'pd', color: TEAL },
        { id: 'e-pd-pt', from: 'pd', to: 'pt', color: TEAL },
        { id: 'e-pt-perm', from: 'pt', to: 'perm', color: TEAL, fromSide: 'bottom', toSide: 'top' },
        { id: 'e-pd-perm', from: 'pd', to: 'perm', label: '2 MiB page (PS=1)', color: TEAL, style: 'dashed',
          fromSide: 'bottom', toSide: 'top', via: [[256, 354], [110, 354]] },
        { id: 'e-perm-fill', from: 'perm', to: 'fill', label: 'yes', color: GREEN },
        { id: 'e-fill-pa', from: 'fill', to: 'pa', label: 'PA = PFN ‖ offset', color: GREEN, fromSide: 'right', toSide: 'bottom' },
        { id: 'e-perm-fault', from: 'perm', to: 'fault', label: 'no', color: RED, fromSide: 'bottom', toSide: 'left' }
      ],
      notes: [
        { x: 340, y: 306, w: 452, text: 'Paging-structure caches hold upper-level entries, so most walks skip the first reads.' },
        { x: 560, y: 472, w: 300, text: 'PCID / ASID tags keep other processes’ entries valid across a CR3 switch. A 1 GiB page stops the walk at the PDPT.' }
      ],
      steps: [
        { title: 'Overview', text: 'Every load, store and instruction fetch uses a virtual address. The MMU turns it into a physical address through the TLBs, and walks the page tables only when both TLBs miss.', nodes: [], edges: [] },
        { title: 'Split the virtual address', text: 'A load to VA 0x7f9a_1234_5678 is split into four 9-bit table indices (PML4 255, PDPT 104, PD 145, PT 325) and a 12-bit page offset (0x678) that needs no translation.',
          nodes: ['va'], edges: [] },
        { title: 'L1 dTLB lookup', text: 'The virtual page number is compared in parallel against every L1 dTLB entry. On a hit (~1 cycle) the frame number comes out at once and joins the offset.',
          nodes: ['va', 'l1', 'pa'], edges: ['e-va-l1', 'e-l1-pa'] },
        { title: 'L2 STLB lookup', text: 'On an L1 miss the unified L2 STLB (2K–4K entries, ~7 cycles) is checked. Its entries carry a PCID / ASID tag, so they stay valid across context switches.',
          nodes: ['l1', 'l2', 'pa'], edges: ['e-l1-l2', 'e-l2-pa'], notes: [1] },
        { title: 'Hardware page walk', text: 'On an STLB miss the walker starts at CR3 and makes up to four dependent memory reads. Each 9-bit index picks an entry that points to the next table level.',
          nodes: ['l2', 'cr3', 'pml4', 'pdpt', 'pd', 'pt'], edges: ['e-l2-cr3', 'e-cr3-pml4', 'e-pml4-pdpt', 'e-pdpt-pd', 'e-pd-pt'], notes: [0] },
        { title: 'Permission check', text: 'The leaf entry must be Present and allow the access: R/W for stores, U/S for user mode, NX for instruction fetch. A 2 MiB huge page ends the walk at the PD (PS = 1).',
          nodes: ['pt', 'pd', 'perm'], edges: ['e-pt-perm', 'e-pd-perm'] },
        { title: 'Fill the TLBs, form the PA', text: 'The translation is written into the STLB and the L1 dTLB. PA = PFN ‖ offset goes to the L1D cache, which was already indexed in parallel using the untranslated low bits.',
          nodes: ['perm', 'fill', 'pa'], edges: ['e-perm-fill', 'e-fill-pa'] },
        { title: 'Page fault path', text: 'If the entry is not present or the access is not allowed, the CPU raises #PF and puts the faulting VA in CR2. The OS maps the page (or sends SIGSEGV), then the instruction retries.',
          nodes: ['perm', 'fault'], edges: ['e-perm-fault'] }
      ]
    };
  })();

  /* ------------------------------------------------------------------
     1. fullstack-os-hw — layered software-to-silicon execution stack
     ------------------------------------------------------------------ */
  (function () {
    var GREEN = '#059669', TEAL = '#0D9488', PURPLE = '#7C3AED', AMBER = '#D97706', BLUE = '#2563EB', SLATE = '#475569';
    D['fullstack-os-hw'] = {
      title: 'Software-to-Silicon Full Execution Stack',
      subtitle: 'L5 user runtimes → L4 OS kernel → L3 firmware → L2 wire protocols → L1 silicon',
      groups: [
        { id: 'l5', label: 'L5 · User Space', x: 24, y: 48, w: 952, h: 72, color: GREEN },
        { id: 'l4', label: 'L4 · OS Kernel', x: 24, y: 148, w: 952, h: 72, color: TEAL },
        { id: 'l3', label: 'L3 · Firmware', x: 24, y: 248, w: 672, h: 72, color: PURPLE },
        { id: 'l2', label: 'L2 · Protocols', x: 24, y: 348, w: 952, h: 72, color: AMBER },
        { id: 'l1', label: 'L1 · Silicon', x: 24, y: 448, w: 952, h: 76, color: BLUE }
      ],
      nodes: [
        { id: 'workloads', label: 'DBs & Containers', sub: 'Postgres · JVM · cgroups & namespaces',
          x: 168, y: 56, w: 236, h: 56, color: GREEN },
        { id: 'app', label: 'AI Runtime (PyTorch)', sub: 'Python · safetensors · CUDA runtime',
          x: 444, y: 56, w: 236, h: 56, color: GREEN },
        { id: 'bypass', label: 'User-Mode Queues', sub: 'io_uring SQ/CQ · CUDA ring · SPDK',
          x: 720, y: 56, w: 240, h: 56, color: GREEN },

        { id: 'core-os', label: 'Scheduler, VMM & Net', sub: 'EEVDF · 4/5-lvl paging · TCP/RDMA',
          x: 168, y: 156, w: 236, h: 56, color: TEAL },
        { id: 'abi', label: 'Syscall ABI & VFS', sub: 'SYSCALL · POSIX read() · Page Cache',
          x: 444, y: 156, w: 236, h: 56, color: TEAL },
        { id: 'io-drv', label: 'blk-mq & Drivers', sub: 'NVMe · GPU/VFIO · IOMMU DMA map',
          x: 720, y: 156, w: 240, h: 56, color: TEAL },

        { id: 'uefi', label: 'UEFI & ACPI Tables', sub: 'POST · PCIe enumeration · NUMA SRAT',
          x: 168, y: 256, w: 236, h: 56, color: PURPLE },
        { id: 'rot-bmc', label: 'Hardware RoT & BMC', sub: 'PFR SPI verify · OpenBMC Redfish',
          x: 444, y: 256, w: 236, h: 56, color: PURPLE },

        { id: 'mem-bus', label: 'DDR5 & CXL 3.1', sub: '6400 MT/s channels · coherent CXL.mem',
          x: 168, y: 356, w: 236, h: 56, color: AMBER },
        { id: 'pcie-bus', label: 'PCIe 6.0 Fabric', sub: '64 GT/s PAM4 · 256B FLIT · bus-master',
          x: 444, y: 356, w: 236, h: 56, color: AMBER },
        { id: 'stor-bus', label: 'NVMe 2.1 & ONFI 6.0', sub: 'SQ/CQ doorbells · 8–16 flash channels',
          x: 720, y: 356, w: 240, h: 56, color: AMBER },

        { id: 'cpu-dram', label: 'CPU & DDR5 DRAM', sub: 'OoO cores · MMU · pinned host buffers',
          x: 168, y: 456, w: 236, h: 58, color: BLUE, shape: 'chip' },
        { id: 'gpu-hbm', label: 'GPU & HBM3E Stack', sub: 'Tensor Cores · 8 TB/s CoWoS memory',
          x: 444, y: 456, w: 236, h: 58, color: BLUE, shape: 'chip' },
        { id: 'essd', label: 'NVMe eSSD & 3D NAND', sub: 'SSD controller · LDPC · TLC/QLC dies',
          x: 720, y: 456, w: 240, h: 58, color: BLUE, shape: 'chip' }
      ],
      edges: [
        { id: 'e-rot-uefi', from: 'rot-bmc', to: 'uefi', color: PURPLE },
        { id: 'e-uefi-os', from: 'uefi', to: 'core-os', label: 'ACPI handoff', color: PURPLE },
        { id: 'e-rot-pcie', from: 'rot-bmc', to: 'pcie-bus', label: 'MCTP / OOB', color: PURPLE, style: 'dashed' },

        { id: 'e-wk-os', from: 'workloads', to: 'core-os', label: 'trap / sched', color: SLATE, style: 'dashed', bidir: true },
        { id: 'e-app-abi', from: 'app', to: 'abi', label: 'read() syscall', color: GREEN, bidir: true },
        { id: 'e-app-byp', from: 'app', to: 'bypass', color: GREEN },
        { id: 'e-byp-drv', from: 'bypass', to: 'io-drv', label: 'io_uring / ring', color: GREEN, style: 'dashed', bidir: true },

        { id: 'e-abi-os', from: 'abi', to: 'core-os', color: TEAL, bidir: true },
        { id: 'e-abi-drv', from: 'abi', to: 'io-drv', color: TEAL },

        { id: 'e-drv-stor', from: 'io-drv', to: 'stor-bus', label: 'SQ doorbell', color: AMBER,
          fromSide: 'bottom', fromAt: 0.28, toSide: 'top', toAt: 0.28, labelAt: 0.34 },
        { id: 'e-stor-irq', from: 'stor-bus', to: 'io-drv', label: 'MSI-X + CQE', color: GREEN, style: 'dashed',
          fromSide: 'top', fromAt: 0.76, toSide: 'bottom', toAt: 0.76, labelAt: 0.34 },

        { id: 'e-stor-essd', from: 'stor-bus', to: 'essd', label: 'ONFI read', color: AMBER, bidir: true },
        { id: 'e-stor-pcie', from: 'stor-bus', to: 'pcie-bus', color: BLUE },
        { id: 'e-pcie-mem', from: 'pcie-bus', to: 'mem-bus', color: BLUE },
        { id: 'e-mem-cpu', from: 'mem-bus', to: 'cpu-dram', label: 'DDR5 DMA', color: BLUE, bidir: true },
        { id: 'e-pcie-gpu', from: 'pcie-bus', to: 'gpu-hbm', label: 'HBM3E DMA', color: BLUE, bidir: true }
      ],
      steps: [
        { title: 'Overview', text: 'Five architectural strata translate Python and database requests across the Ring 3/0 kernel boundary, firmware tables, and wire protocols into physical transistor and flash operations.', nodes: [], edges: [] },
        { title: 'Firmware boot & hardware discovery', text: 'At power-on, the Hardware Root of Trust verifies SPI flash while OpenBMC monitors rails out-of-band. UEFI enumerates PCIe/CXL buses and hands ACPI/NUMA tables to the OS kernel.',
          nodes: ['rot-bmc', 'uefi', 'core-os', 'pcie-bus'], edges: ['e-rot-uefi', 'e-uefi-os', 'e-rot-pcie'] },
        { title: 'Python weight load & syscall crossing', text: 'PyTorch loads a safetensors weight shard by issuing POSIX read() across the SYSCALL gate into VFS, or enqueues lockless descriptors into shared user-mode io_uring and CUDA rings.',
          nodes: ['app', 'abi', 'bypass', 'io-drv'], edges: ['e-app-abi', 'e-app-byp', 'e-byp-drv'] },
        { title: 'VMM pinning & blk-mq dispatch', text: 'On a Page Cache miss, VFS consults the VMM to pin destination pages and program IOMMU mappings, then dispatches a block request through blk-mq to the NVMe driver.',
          nodes: ['abi', 'core-os', 'io-drv'], edges: ['e-abi-os', 'e-abi-drv'] },
        { title: 'Doorbell MMIO & ONFI NAND read', text: 'The NVMe driver writes the Submission Queue tail doorbell directly over MMIO, bypassing runtime firmware. The eSSD controller reads 3D NAND pages across parallel ONFI 6.0 channels.',
          nodes: ['io-drv', 'stor-bus', 'essd'], edges: ['e-drv-stor', 'e-stor-essd'] },
        { title: 'PCIe 6.0 DMA to DRAM & GPU HBM', text: 'The eSSD bus-masters 256B FLIT DMA writes across PCIe 6.0 into pinned host DDR5 DRAM or directly into GPU HBM3E via GPUDirect Storage with zero CPU copy.',
          nodes: ['essd', 'stor-bus', 'pcie-bus', 'mem-bus', 'cpu-dram', 'gpu-hbm'], edges: ['e-stor-essd', 'e-stor-pcie', 'e-pcie-mem', 'e-mem-cpu', 'e-pcie-gpu'] },
        { title: 'MSI-X completion & kernel launch', text: 'The eSSD posts a Completion Queue Entry and fires an MSI-X interrupt vector to wake the worker thread, letting CUDA immediately launch FP8 Tensor Core kernels.',
          nodes: ['stor-bus', 'io-drv', 'bypass', 'abi', 'app', 'gpu-hbm'], edges: ['e-stor-irq', 'e-byp-drv', 'e-app-abi', 'e-pcie-gpu'] }
      ]
    };
  })();

  /* ------------------------------------------------------------------
     2. pcie-fabric — topology + PCIe 6.0 protocol stack
     ------------------------------------------------------------------ */
  (function () {
    var BLUE = '#2563EB', TEAL = '#0D9488', AMBER = '#D97706', ORANGE = '#EA580C', GREEN = '#059669', PURPLE = '#7C3AED', CYAN = '#0891B2';
    D['pcie-fabric'] = {
      title: 'PCIe 6.0 Interconnect Topology & Protocol Stack',
      subtitle: '64 GT/s PAM4 · 256B FLIT + FEC · non-blocking switch & IOMMU DMA guard',
      groups: [
        { id: 'topo', label: 'Physical & Logical Topology', x: 24, y: 50, w: 530, h: 488, color: AMBER },
        { id: 'stack', label: 'PCIe 6.0 Protocol Stack', x: 576, y: 50, w: 400, h: 488, color: BLUE }
      ],
      nodes: [
        { id: 'iommu', label: 'IOMMU (VT-d / AMD-Vi)', sub: 'IOVA→PA walk · IOTLB · DevTable',
          x: 44, y: 80, w: 196, h: 62, color: PURPLE },
        { id: 'rc', label: 'CPU Root Complex', sub: 'Host bridge · MMIO · MSI-X sink',
          x: 304, y: 80, w: 232, h: 62, color: BLUE, shape: 'chip' },
        { id: 'host-dram', label: 'Host DDR5 & CPU L3', sub: 'DDIO cache-line & DRAM target',
          x: 44, y: 188, w: 196, h: 62, color: TEAL },
        { id: 'retimer', label: 'PAM4 Active Retimer', sub: 'CDR eye recovery · <12 ns · x16',
          x: 304, y: 188, w: 232, h: 62, color: AMBER },
        { id: 'switch', label: 'PCIe 6.0 Fabric Switch', sub: 'Non-blocking TLP crossbar · BDF/addr · P2P',
          x: 44, y: 298, w: 492, h: 64, color: AMBER },
        { id: 'ep-gpu', label: 'AI GPU (x16)', sub: '128 GB/s · P2P BAR',
          x: 44, y: 438, w: 148, h: 72, color: CYAN, shape: 'chip' },
        { id: 'ep-nvme', label: 'NVMe eSSD (x4)', sub: 'Bus-master DMA',
          x: 214, y: 438, w: 148, h: 72, color: GREEN, shape: 'chip' },
        { id: 'ep-nic', label: 'SmartNIC (x16)', sub: '800G · RDMA',
          x: 384, y: 438, w: 144, h: 72, color: PURPLE, shape: 'chip' },

        { id: 'tlp', label: 'Transaction Layer (TLP)', sub: 'MWr / MRd / CplD · credit flow ctrl',
          x: 600, y: 80, w: 356, h: 88, color: BLUE,
          fields: ['Hdr 16B', 'Req BDF', '64b IOVA', 'Payload'] },
        { id: 'dll', label: 'Data Link Layer (DLL)', sub: 'Seq# · 64b LCRC · ACK/NAK replay',
          x: 600, y: 214, w: 356, h: 86, color: TEAL,
          fields: ['TLP Slots', 'DLP 6B', 'LCRC 8B', 'Replay'] },
        { id: 'flit', label: 'PHY Logical (256B FLIT)', sub: 'Fixed 256B FLIT · 3-way interleaved FEC',
          x: 600, y: 346, w: 356, h: 86, color: AMBER,
          fields: ['236B TLP', '6B DLP', '8B CRC', '6B FEC'] },
        { id: 'pam4', label: 'PHY Electrical (PAM4)', sub: '64 GT/s · 2 bits/UI · Gray · FFE/DFE',
          x: 600, y: 468, w: 356, h: 56, color: ORANGE }
      ],
      edges: [
        { id: 'e-gpu-sw', from: 'ep-gpu', to: 'switch', label: 'x16 P2P', color: CYAN, bidir: true,
          fromSide: 'top', toSide: 'bottom', toAt: 74 / 492 },
        { id: 'e-nvme-sw', from: 'ep-nvme', to: 'switch', label: 'MWr DMA', color: GREEN, bidir: true,
          fromSide: 'top', toSide: 'bottom', toAt: 244 / 492 },
        { id: 'e-nic-sw', from: 'ep-nic', to: 'switch', label: 'x16 RDMA', color: PURPLE, bidir: true,
          fromSide: 'top', toSide: 'bottom', toAt: 412 / 492 },
        { id: 'e-sw-ret', from: 'switch', to: 'retimer', label: 'upstream x16', color: AMBER, bidir: true,
          fromSide: 'top', fromAt: 376 / 492, toSide: 'bottom' },
        { id: 'e-ret-rc', from: 'retimer', to: 'rc', label: '64 GT/s', color: AMBER, bidir: true },
        { id: 'e-rc-iommu', from: 'rc', to: 'iommu', label: 'IOVA', color: PURPLE },
        { id: 'e-iommu-dram', from: 'iommu', to: 'host-dram', label: 'PA write', color: TEAL },

        { id: 'e-tlp-dll', from: 'tlp', to: 'dll', label: 'credit + seq#', color: BLUE, bidir: true },
        { id: 'e-dll-flit', from: 'dll', to: 'flit', label: '64b LCRC + DLP', color: TEAL, bidir: true },
        { id: 'e-flit-pam4', from: 'flit', to: 'pam4', label: '256B FLIT + FEC', color: AMBER, bidir: true },
        { id: 'e-wire-ref', from: 'ep-nic', to: 'pam4', label: 'wire', color: ORANGE, style: 'dashed',
          fromSide: 'right', fromAt: 58 / 72, toSide: 'left', toAt: 0.5 }
      ],
      steps: [
        { title: 'Overview', text: 'PCIe 6.0 links GPUs, NVMe SSDs, and SmartNICs to the CPU Root Complex through switches and retimers, carrying TLPs inside fixed 256-byte FLITs at 64 GT/s PAM4.', nodes: [], edges: [] },
        { title: 'Build the DMA Write TLP', text: 'An NVMe eSSD or GPU DMA engine checks VC0 flow-control credits and constructs a Memory Write (MWr) TLP header containing its Requester BDF, 64-bit IOVA, and data payload.',
          nodes: ['ep-nvme', 'tlp'], edges: [] },
        { title: 'Data Link sequence & LCRC protection', text: 'The Data Link Layer assigns sequence numbers, appends a 6B Data Link Payload and 8B LCRC, and retains a copy in the retry buffer in case a NAK requests link-level replay.',
          nodes: ['tlp', 'dll'], edges: ['e-tlp-dll'] },
        { title: '256B FLIT framing, FEC & PAM4 wire', text: 'PCIe 6.0 packs 236B TLP + 6B DLP + 8B CRC + 6B lightweight 3-way FEC into a 256B FLIT and transmits 2 bits/symbol PAM4 at 64 GT/s (128 GB/s per direction on x16).',
          nodes: ['dll', 'flit', 'pam4', 'ep-nic'], edges: ['e-dll-flit', 'e-flit-pam4', 'e-wire-ref'] },
        { title: 'Switch crossbar & retimer regeneration', text: 'The PCIe 6.0 Switch decodes target addresses to route packets upstream—or directly peer-to-peer between SmartNIC and GPU—while an active Retimer restores PAM4 eye margins in <12 ns.',
          nodes: ['ep-nvme', 'ep-nic', 'ep-gpu', 'switch', 'retimer'], edges: ['e-nvme-sw', 'e-nic-sw', 'e-gpu-sw', 'e-sw-ret'] },
        { title: 'Root Complex & IOMMU translation', text: 'At the CPU Root Complex, the IOMMU looks up the Requester BDF in its Device Table, checks IOTLB permissions, and translates the guest/device IOVA into a host Physical Address.',
          nodes: ['retimer', 'rc', 'iommu'], edges: ['e-ret-rc', 'e-rc-iommu'] },
        { title: 'Coherent DDIO / DDR5 commit', text: 'Authorized DMA writes land directly into CPU L3 cache slices via DDIO or commit to DDR5 DRAM; rogue out-of-bounds IOVAs are aborted and logged in the IOMMU fault ring.',
          nodes: ['iommu', 'host-dram'], edges: ['e-iommu-dram'] }
      ]
    };
  })();

  /* ------------------------------------------------------------------
     3. cxl-pooling — CXL 3.1 coherent fabric & dynamic capacity pooling
     ------------------------------------------------------------------ */
  (function () {
    var BLUE = '#2563EB', ORANGE = '#EA580C', SLATE = '#475569', PURPLE = '#7C3AED', TEAL = '#0D9488';
    D['cxl-pooling'] = {
      title: 'CXL 3.1 Coherent Memory Pooling & Fabric Switch',
      subtitle: 'CXL.io · CXL.cache · CXL.mem multiplexed on 64 GT/s PCIe 6.0 PHY',
      groups: [
        { id: 'hosts', label: 'Hosts, Type-2 XPU & Fabric Manager', labelSide: 'right', x: 24, y: 46, w: 952, h: 104, color: SLATE },
        { id: 'chassis', label: 'Type-3 Pooled Memory Chassis', x: 24, y: 306, w: 768, h: 196, color: BLUE }
      ],
      nodes: [
        { id: 'host0', label: 'Host 0 CPU', sub: 'Home Agent · HDM decoder · CXL RP',
          x: 32, y: 74, w: 220, h: 66, color: BLUE, shape: 'chip' },
        { id: 'host1', label: 'Host 1 CPU', sub: 'Home Agent · HDM decoder · CXL RP',
          x: 288, y: 74, w: 220, h: 66, color: BLUE, shape: 'chip' },
        { id: 'type2', label: 'Type-2 Accelerator', sub: 'GPU/XPU · local HBM + DCOH cache',
          x: 544, y: 74, w: 228, h: 66, color: ORANGE, shape: 'chip' },
        { id: 'fm', label: 'Fabric Manager', sub: 'MCTP/CCI · DCD orchestrator',
          x: 808, y: 74, w: 164, h: 66, color: PURPLE },

        { id: 'switch', label: 'CXL 3.1 PBR Fabric Switch', sub: 'ARB/MUX 256B FLITs · PBR · Back-Invalidate',
          x: 32, y: 192, w: 740, h: 68, color: TEAL },

        { id: 'dcd-ctrl', label: 'Type-3 DCD Controller', sub: 'Multi-headed HDM-DB · extent map · ECC',
          x: 44, y: 330, w: 728, h: 54, color: TEAL, shape: 'chip' },
        { id: 'slice-a', label: 'Slice A · Host 0', sub: '512 GB DDR5 · exclusive HDM',
          x: 44, y: 420, w: 220, h: 72, color: BLUE, shape: 'cyl' },
        { id: 'slice-b', label: 'Slice B · Dynamic', sub: '256 GB DCD extent (H0 → H1)',
          x: 298, y: 420, w: 220, h: 72, color: PURPLE, shape: 'cyl', tag: 'DCD' },
        { id: 'slice-sh', label: 'Slice C · Shared', sub: '512 GB coherent · BI snoop',
          x: 552, y: 420, w: 220, h: 72, color: ORANGE, shape: 'cyl' }
      ],
      edges: [
        { id: 'e-h0-io', from: 'host0', to: 'switch', label: 'CXL.io', color: SLATE, style: 'dashed',
          fromSide: 'bottom', fromAt: 60 / 220, toSide: 'top', toAt: 60 / 740 },
        { id: 'e-h0-mem', from: 'host0', to: 'switch', label: 'CXL.mem', color: BLUE, bidir: true,
          fromSide: 'bottom', fromAt: 165 / 220, toSide: 'top', toAt: 165 / 740 },

        { id: 'e-h1-io', from: 'host1', to: 'switch', color: SLATE, style: 'dashed',
          fromSide: 'bottom', fromAt: 60 / 220, toSide: 'top', toAt: 316 / 740 },
        { id: 'e-h1-mem', from: 'host1', to: 'switch', label: 'CXL.mem', color: BLUE, bidir: true,
          fromSide: 'bottom', fromAt: 165 / 220, toSide: 'top', toAt: 421 / 740 },

        { id: 'e-t2-cache', from: 'type2', to: 'switch', label: 'CXL.cache', color: ORANGE, bidir: true,
          fromSide: 'bottom', fromAt: 64 / 228, toSide: 'top', toAt: 576 / 740 },
        { id: 'e-t2-io', from: 'type2', to: 'switch', label: 'CXL.io', color: SLATE, style: 'dashed',
          fromSide: 'bottom', fromAt: 178 / 228, toSide: 'top', toAt: 690 / 740 },

        { id: 'e-fm-sw', from: 'fm', to: 'switch', label: 'PBR cfg', color: PURPLE, style: 'dotted',
          fromSide: 'bottom', fromAt: 0.3, toSide: 'right', via: [[857, 226]], labelAt: 0.36 },
        { id: 'e-fm-dcd', from: 'fm', to: 'dcd-ctrl', label: 'DCD API', color: PURPLE, style: 'dotted',
          fromSide: 'bottom', fromAt: 0.78, toSide: 'right', via: [[936, 357]], labelAt: 0.52 },

        { id: 'e-sw-io', from: 'switch', to: 'dcd-ctrl', label: 'CXL.io', color: SLATE, style: 'dashed',
          fromSide: 'bottom', fromAt: 266 / 740, toSide: 'top', toAt: 254 / 728, labelAt: 0.4 },
        { id: 'e-sw-mem', from: 'switch', to: 'dcd-ctrl', label: 'CXL.mem', color: BLUE, bidir: true,
          fromSide: 'bottom', fromAt: 458 / 740, toSide: 'top', toAt: 446 / 728, labelAt: 0.4 },
        { id: 'e-sw-bi', from: 'dcd-ctrl', to: 'switch', label: 'BI snoop', color: ORANGE,
          fromSide: 'top', fromAt: 626 / 728, toSide: 'bottom', toAt: 638 / 740, labelAt: 0.6 },

        { id: 'e-dcd-a', from: 'dcd-ctrl', to: 'slice-a', color: BLUE, bidir: true,
          fromSide: 'bottom', fromAt: 110 / 728, toSide: 'top' },
        { id: 'e-dcd-b', from: 'dcd-ctrl', to: 'slice-b', color: PURPLE, bidir: true,
          fromSide: 'bottom', fromAt: 364 / 728, toSide: 'top' },
        { id: 'e-dcd-sh', from: 'dcd-ctrl', to: 'slice-sh', color: ORANGE, bidir: true,
          fromSide: 'bottom', fromAt: 618 / 728, toSide: 'top' }
      ],
      notes: [
        { x: 808, y: 374, w: 168, text: 'Pooled CXL.mem load-to-use is ~190–220 ns vs ~80 ns local DDR5, reclaiming 25–40% stranded DRAM.' }
      ],
      legend: {
        x: 24, y: 531,
        items: [
          { label: 'CXL.mem (host load/store)', color: BLUE, style: 'solid' },
          { label: 'CXL.cache / BI (coherence)', color: ORANGE, style: 'solid' },
          { label: 'CXL.io (discovery & cfg)', color: SLATE, style: 'dashed' },
          { label: 'FM / CCI (slice control)', color: PURPLE, style: 'dotted' }
        ]
      },
      steps: [
        { title: 'Overview', text: 'CXL 3.1 multiplexes CXL.io, CXL.cache, and CXL.mem over PCIe 6.0 lanes so multiple hosts and accelerators share a rack-scale DDR5 memory pool coherently.', nodes: [], edges: [] },
        { title: 'Link training & CXL.io enumeration', text: 'At boot, Host 0, Host 1, and the Type-2 accelerator use CXL.io (PCIe-compatible config/MMIO) through the PBR switch to discover endpoints and program HDM address decoders.',
          nodes: ['host0', 'host1', 'type2', 'switch', 'dcd-ctrl'], edges: ['e-h0-io', 'e-h1-io', 'e-t2-io', 'e-sw-io'] },
        { title: 'Coherent CPU load over CXL.mem', text: 'When Host 0 misses its LLC on a pooled NUMA address, its Home Agent issues a normal 64B cache-line read over CXL.mem through the switch to Slice A in ~200 ns.',
          nodes: ['host0', 'switch', 'dcd-ctrl', 'slice-a'], edges: ['e-h0-mem', 'e-sw-mem', 'e-dcd-a'], notes: [0] },
        { title: 'Accelerator snoop via CXL.cache & BI', text: 'The Type-2 accelerator caches host and shared pool lines via CXL.cache; on writes to Slice C, the DCD snoop filter sends Back-Invalidation (BI) probes to keep peer caches coherent.',
          nodes: ['type2', 'host0', 'switch', 'dcd-ctrl', 'slice-sh'], edges: ['e-t2-cache', 'e-h0-mem', 'e-sw-bi', 'e-dcd-sh'] },
        { title: 'Dynamic Capacity (DCD) slice reallocation', text: 'When Host 1 memory demand spikes, the Fabric Manager issues CCI commands to release a 256 GB DCD extent (Slice B) from Host 0 and hot-map it into Host 1 without a reboot.',
          nodes: ['fm', 'switch', 'dcd-ctrl', 'slice-b', 'host1'], edges: ['e-fm-sw', 'e-fm-dcd', 'e-dcd-b', 'e-h1-mem'] },
        { title: 'Multi-host scale-out utilization', text: 'Both hosts and the Type-2 XPU run concurrently over ARB/MUX 256B FLITs, eliminating per-server memory over-provisioning across the rack.',
          nodes: ['host0', 'host1', 'type2', 'switch', 'dcd-ctrl', 'slice-a', 'slice-b', 'slice-sh'],
          edges: ['e-h0-mem', 'e-h1-mem', 'e-t2-cache', 'e-sw-mem', 'e-dcd-a', 'e-dcd-b', 'e-dcd-sh'], notes: [0] }
      ]
    };
  })();

  /* ------------------------------------------------------------------
     4. memory-hierarchy — 6-tier latency / bandwidth / capacity continuum
     ------------------------------------------------------------------ */
  (function () {
    var TEAL = '#0D9488', CYAN = '#0284C7', BLUE = '#2563EB', PURPLE = '#7C3AED', ORANGE = '#EA580C', RED = '#DC2626', GREEN = '#059669', SLATE = '#64748B';
    D['memory-hierarchy'] = {
      title: 'Six-Tier Memory & Storage Hierarchy',
      subtitle: 'Registers/SRAM (~1 ns) → HBM → DDR5 → CXL Pool → 3D HBF → NVMe eSSD (~40 µs)',
      groups: [
        { id: 'g-vol', label: 'Tiers 1–3 · Package & Local Volatile', x: 48, y: 50, w: 428, h: 452, color: TEAL },
        { id: 'g-cap', label: 'Tiers 4–6 · Disaggregated & Non-Volatile', x: 524, y: 50, w: 452, h: 452, color: ORANGE }
      ],
      nodes: [
        { id: 't1', label: 'T1 · Regs & L1–L3 SRAM', sub: '6T CMOS on-die · 0.5–15 ns hit',
          x: 98, y: 78, w: 328, h: 110, color: TEAL, tag: '~1 ns',
          bars: [
            { label: 'BW', value: 1.00, text: '20–30 TB/s', color: TEAL },
            { label: 'CAP', value: 0.06, text: 'KB–512 MB', color: SLATE }
          ] },
        { id: 't2', label: 'T2 · HBM3E / HBM4 Stack', sub: '3D TSV DRAM on CoWoS · ~90–110 ns',
          x: 80, y: 226, w: 364, h: 110, color: CYAN, tag: '~100 ns',
          bars: [
            { label: 'BW', value: 0.78, text: '8–16 TB/s', color: CYAN },
            { label: 'CAP', value: 0.24, text: '192–512 GB', color: SLATE }
          ] },
        { id: 't3', label: 'T3 · Local DDR5 RDIMM', sub: '12-ch 1T1C main memory · ~75–90 ns',
          x: 62, y: 374, w: 400, h: 110, color: BLUE, tag: '~80 ns',
          bars: [
            { label: 'BW', value: 0.45, text: '0.6–1.2 TB/s', color: BLUE },
            { label: 'CAP', value: 0.48, text: '0.5–6 TB', color: SLATE }
          ] },
        { id: 't4', label: 'T4 · CXL 3.1 Pooled DRAM', sub: 'Switched rack HDM pool · ~180–250 ns',
          x: 562, y: 78, w: 376, h: 110, color: PURPLE, tag: '~200 ns',
          bars: [
            { label: 'BW', value: 0.30, text: '64–256 GB/s', color: PURPLE },
            { label: 'CAP', value: 0.68, text: '4–32 TB', color: SLATE }
          ] },
        { id: 't5', label: 'T5 · 3D HBF (Flash Stack)', sub: 'TSV 3D NAND + UCIe · ~15–25 µs read',
          x: 550, y: 226, w: 400, h: 110, color: ORANGE, tag: '~20 µs',
          bars: [
            { label: 'BW', value: 0.58, text: '0.4–3.0 TB/s', color: ORANGE },
            { label: 'CAP', value: 0.60, text: '2–8 TB/pkg', color: SLATE }
          ] },
        { id: 't6', label: 'T6 · NVMe Gen5/6 eSSD', sub: 'PCIe block flash + ONFI · ~15–50 µs',
          x: 538, y: 374, w: 424, h: 110, color: RED, tag: '~40 µs',
          bars: [
            { label: 'BW', value: 0.14, text: '14–28 GB/s', color: RED },
            { label: 'CAP', value: 1.00, text: '15–122 TB+', color: SLATE }
          ] }
      ],
      edges: [
        { id: 'e-t1-t2', from: 't1', to: 't2', label: 'SRAM / L2 miss', color: CYAN },
        { id: 'e-t2-t3', from: 't2', to: 't3', label: 'HBM spill', color: BLUE },
        { id: 'e-t3-t4', from: 't3', to: 't4', label: 'CXL.mem', color: PURPLE,
          fromSide: 'right', toSide: 'left', via: [[500, 429], [500, 133]], labelAt: 0.5 },
        { id: 'e-t4-t5', from: 't4', to: 't5', label: 'cold weights', color: ORANGE },
        { id: 'e-t5-t6', from: 't5', to: 't6', label: 'dataset miss', color: RED },
        { id: 'e-promote', from: 't6', to: 't1', label: 'DMA + hardware prefetch promotion into hot tiers', color: GREEN, style: 'dashed',
          fromSide: 'bottom', toSide: 'left', via: [[750, 528], [24, 528], [24, 133]], labelAt: 0.34 }
      ],
      steps: [
        { title: 'Overview', text: 'No single memory technology combines 1 ns latency, multi-TB/s bandwidth, and 100 TB persistence. Modern AI systems tier working sets across six strata from 6T SRAM to NVMe flash.', nodes: [], edges: [] },
        { title: 'Latency vs capacity trade-off', text: 'Moving down the hierarchy cuts cost per bit by >1,000× and expands capacity from megabytes to 100+ TB, while access latency grows ~50,000× from ~0.5 ns registers to ~40 µs SSD reads.',
          nodes: ['t1', 't6'], edges: [] },
        { title: 'On-die SRAM & HBM package tiers', text: 'Active attention tiles and operands hit L1–L3 / SM SRAM at 20–30 TB/s (~1–15 ns). Misses fetch from co-packaged 3D HBM3E/HBM4 stacks over a CoWoS interposer at 8–16 TB/s (~100 ns).',
          nodes: ['t1', 't2'], edges: ['e-t1-t2'] },
        { title: 'Local DDR5 & CXL 3.1 DRAM expansion', text: 'Host OS structures and spilled LLM KV caches reside in 12-channel DDR5 RDIMMs (~80 ns) and seamlessly overflow across CXL.mem into rack-pooled DRAM (~200 ns) without paging to disk.',
          nodes: ['t2', 't3', 't4'], edges: ['e-t2-t3', 'e-t3-t4'] },
        { title: '3D HBF: high-bandwidth non-volatile tier', text: 'Co-packaged 3D High Bandwidth Flash stacks 16-Hi NAND over UCIe to hold multi-terabyte frozen MoE weights—trading ~20 µs flash latency for 0.4–3.0 TB/s parallel read bursts.',
          nodes: ['t4', 't5'], edges: ['e-t4-t5'] },
        { title: 'NVMe eSSD miss & upward DMA promotion', text: 'Cold checkpoints and datasets stream from 122 TB NVMe Gen5/6 eSSDs (~40 µs); DMA engines, TMA copy units, and hardware prefetchers promote hot blocks back into HBM and SRAM.',
          nodes: ['t5', 't6', 't1'], edges: ['e-t5-t6', 'e-promote'] }
      ]
    };
  })();

  /* ------------------------------------------------------------------
     5. tcg-security — hardware root of trust, measured boot & attestation
     ------------------------------------------------------------------ */
  (function () {
    var PURPLE = '#6D28D9', BLUE = '#2563EB', TEAL = '#0D9488', AMBER = '#D97706', GREEN = '#059669', RED = '#DC2626', SLATE = '#475569';
    D['tcg-security'] = {
      title: 'TCG Hardware Root of Trust, Measured Boot & Attestation',
      subtitle: 'PFR SPI verification · UEFI Secure Boot · TPM 2.0 PCRs · SPDM & Opal SED',
      groups: [
        { id: 'g-pfr', label: '1 · Silicon Root of Trust & PFR', x: 24, y: 46, w: 952, h: 132, color: PURPLE },
        { id: 'g-boot', label: '2 · Host Secure Boot & SPDM Device Auth', x: 24, y: 204, w: 952, h: 112, color: BLUE },
        { id: 'g-attest', label: '3 · Attestation & SED Unlock', labelSide: 'right', x: 24, y: 386, w: 952, h: 118, color: TEAL }
      ],
      nodes: [
        { id: 'rot', label: 'Hardware RoT (PFR)', sub: 'Mask ROM · OTP root key',
          x: 40, y: 88, w: 188, h: 66, color: PURPLE, shape: 'chip' },
        { id: 'spi', label: 'SPI Flash (BMC + UEFI)', sub: 'Active SPI filter · SHA-384',
          x: 278, y: 88, w: 190, h: 66, color: SLATE },
        { id: 'sig-ok', label: 'Sig valid?', sub: 'ECDSA-P384',
          x: 536, y: 76, w: 172, h: 90, color: AMBER, shape: 'diamond' },
        { id: 'recovery', label: 'PFR Recovery Image', sub: 'Hold RESET# · golden SPI',
          x: 772, y: 88, w: 188, h: 66, color: RED },

        { id: 'kernel', label: 'OS Kernel & IMA', sub: 'Ring 0 init · TEE · module sigs',
          x: 40, y: 232, w: 192, h: 66, color: BLUE },
        { id: 'bootldr', label: 'Signed Bootloader', sub: 'SHIM / GRUB · verify kernel PE',
          x: 288, y: 232, w: 188, h: 66, color: BLUE },
        { id: 'uefi', label: 'UEFI Secure Boot', sub: 'db/dbx certs · release RESET#',
          x: 528, y: 232, w: 188, h: 66, color: BLUE },
        { id: 'spdm', label: 'DMTF SPDM 1.3 Auth', sub: 'DOE/MCTP · GPU & NIC certs',
          x: 772, y: 232, w: 188, h: 66, color: PURPLE },

        { id: 'opal', label: 'TCG Opal 2.0 SED', sub: 'Unseal MEK · AES-256-XTS',
          x: 40, y: 414, w: 192, h: 74, color: BLUE, shape: 'cyl' },
        { id: 'tpm', label: 'TPM 2.0 (PCR 0–7)', sub: 'SHA-384 Extend · AK/EK keys',
          x: 290, y: 414, w: 192, h: 74, color: TEAL, shape: 'chip' },
        { id: 'quote', label: 'Attestation Quote', sub: 'AK-signed PCRs + event log',
          x: 540, y: 414, w: 184, h: 74, color: PURPLE },
        { id: 'verifier', label: 'Remote Verifier', sub: 'Verify quote · KMS secrets',
          x: 780, y: 414, w: 180, h: 74, color: GREEN }
      ],
      edges: [
        { id: 'e-rot-spi', from: 'rot', to: 'spi', label: 'hash', color: PURPLE },
        { id: 'e-spi-sig', from: 'spi', to: 'sig-ok', label: 'verify', color: AMBER },
        { id: 'e-sig-fail', from: 'sig-ok', to: 'recovery', label: 'no', color: RED },
        { id: 'e-rec-spi', from: 'recovery', to: 'spi', label: 'restore golden', color: RED, style: 'dashed',
          fromSide: 'top', toSide: 'top', via: [[866, 58], [373, 58]], labelAt: 0.72 },

        { id: 'e-sig-uefi', from: 'sig-ok', to: 'uefi', label: 'yes', color: GREEN,
          fromSide: 'bottom', toSide: 'top', toAt: 94 / 188 },
        { id: 'e-uefi-bl', from: 'uefi', to: 'bootldr', color: BLUE },
        { id: 'e-bl-kern', from: 'bootldr', to: 'kernel', color: BLUE },
        { id: 'e-uefi-spdm', from: 'uefi', to: 'spdm', label: 'SPDM', color: PURPLE, bidir: true },

        { id: 'e-uefi-tpm', from: 'uefi', to: 'tpm', label: 'PCR 0–3', color: TEAL, style: 'dashed',
          fromSide: 'bottom', fromAt: 0.25, toSide: 'top', toAt: 0.82, via: [[575, 350], [447, 350]], labelAt: 0.48 },
        { id: 'e-bl-tpm', from: 'bootldr', to: 'tpm', label: 'PCR 4–5', color: TEAL, style: 'dashed',
          fromSide: 'bottom', fromAt: 94 / 188, toSide: 'top', toAt: 92 / 192, labelAt: 0.45 },
        { id: 'e-kern-tpm', from: 'kernel', to: 'tpm', label: 'PCR 7–9', color: TEAL, style: 'dashed',
          fromSide: 'bottom', fromAt: 0.72, toSide: 'top', toAt: 0.18, via: [[178, 350], [325, 350]], labelAt: 0.48 },

        { id: 'e-kern-opal', from: 'kernel', to: 'opal', label: 'SED auth', color: BLUE,
          fromSide: 'bottom', fromAt: 0.28, toSide: 'top', toAt: 0.28, labelAt: 0.45 },
        { id: 'e-tpm-opal', from: 'tpm', to: 'opal', label: 'unseal', color: TEAL },

        { id: 'e-tpm-quote', from: 'tpm', to: 'quote', label: 'sign', color: TEAL },
        { id: 'e-spdm-quote', from: 'spdm', to: 'quote', label: 'dev meas.', color: PURPLE, style: 'dashed',
          fromSide: 'bottom', toSide: 'top', toAt: 0.65, via: [[866, 350], [660, 350]], labelAt: 0.48 },
        { id: 'e-quote-ver', from: 'quote', to: 'verifier', label: 'TLS', color: GREEN }
      ],
      steps: [
        { title: 'Overview', text: 'A silicon-anchored chain of trust verifies every firmware, OS, and peripheral layer before boot, extending hashes into TPM 2.0 PCRs to unlock storage and prove integrity remotely.', nodes: [], edges: [] },
        { title: 'Hardware RoT & PFR flash check', text: 'While holding CPU and BMC in reset, the immutable mask-ROM Root of Trust intercepts the SPI bus and hashes BMC and UEFI flash images against OTP-fused public keys.',
          nodes: ['rot', 'spi', 'sig-ok'], edges: ['e-rot-spi', 'e-spi-sig'] },
        { title: 'Resilience branch: fail → golden recovery', text: 'If SPI flash is corrupted or tampered with, PFR blocks boot and copies a signed read-only Recovery Image back over the active region before re-verifying.',
          nodes: ['sig-ok', 'recovery', 'spi'], edges: ['e-sig-fail', 'e-rec-spi'] },
        { title: 'Secure Boot chain: UEFI → Bootloader → OS', text: 'Once verified, RoT releases RESET#; UEFI checks db/dbx X.509 certificates to launch the signed bootloader, which verifies the OS kernel and IMA integrity policy.',
          nodes: ['sig-ok', 'uefi', 'bootldr', 'kernel'], edges: ['e-sig-uefi', 'e-uefi-bl', 'e-bl-kern'] },
        { title: 'Measured Boot into TPM 2.0 PCRs', text: 'Before handing off control, each stage calls TPM2_PCR_Extend (PCR_new = SHA384(PCR_old ‖ digest)) across PCRs 0–9, creating an append-only cryptographic boot log.',
          nodes: ['uefi', 'bootldr', 'kernel', 'tpm'], edges: ['e-uefi-tpm', 'e-bl-tpm', 'e-kern-tpm'] },
        { title: 'SPDM device auth & TCG Opal SED unlock', text: 'Host firmware runs DMTF SPDM 1.3 challenge-response over PCIe DOE/MCTP to measure GPU/NIC firmware, while TPM PCR policy unseals the key that unlocks TCG Opal AES-256-XTS drives.',
          nodes: ['uefi', 'spdm', 'kernel', 'tpm', 'opal'], edges: ['e-uefi-spdm', 'e-kern-opal', 'e-tpm-opal'] },
        { title: 'Remote Attestation Quote → Verifier', text: 'TPM 2.0 signs the PCR digests and SPDM device log with its hardware Attestation Key (Quote); the Remote Verifier validates the quote against golden baselines before releasing KMS secrets.',
          nodes: ['tpm', 'spdm', 'quote', 'verifier'], edges: ['e-tpm-quote', 'e-spdm-quote', 'e-quote-ver'] }
      ]
    };
  })();

  /* ------------------------------------------------------------------
     6. os-kernel — Ring 3 / Ring 0 subsystems & zero-copy io_uring path
     ------------------------------------------------------------------ */
  (function () {
    var GREEN = '#059669', TEAL = '#0D9488', BLUE = '#2563EB', AMBER = '#D97706', PURPLE = '#7C3AED', SLATE = '#475569';
    D['os-kernel'] = {
      title: 'OS Kernel Subsystems & Zero-Copy io_uring Path',
      subtitle: 'Ring 3 user rings → Ring 0 scheduler, VMM, VFS & blk-mq → DMA & MSI-X',
      groups: [
        { id: 'g-user', label: 'User Space · Ring 3 / EL0', x: 24, y: 46, w: 944, h: 88, color: GREEN },
        { id: 'g-kern', label: 'OS Kernel · Ring 0 / EL1', labelSide: 'right', x: 24, y: 170, w: 944, h: 218, color: TEAL },
        { id: 'g-hw', label: 'Silicon', x: 24, y: 422, w: 944, h: 112, color: BLUE }
      ],
      nodes: [
        { id: 'proc', label: 'User Process & libc', sub: 'App threads · POSIX · pinned buffers',
          x: 40, y: 68, w: 408, h: 56, color: GREEN },
        { id: 'uring', label: 'io_uring SQ / CQ Rings', sub: 'Shared lockless mmap ring buffers',
          x: 504, y: 68, w: 220, h: 56, color: GREEN },
        { id: 'u-accel', label: 'User Bypass (CUDA/RDMA)', sub: 'Direct user doorbells & VFIO rings',
          x: 760, y: 68, w: 192, h: 56, color: PURPLE },

        { id: 'sched', label: 'EEVDF CPU Scheduler', sub: 'Virtual deadlines · per-core runqueues',
          x: 40, y: 194, w: 204, h: 62, color: TEAL },
        { id: 'syscall', label: 'Syscall & Trap Gate', sub: 'Ring 3→0 · io_uring_enter · #PF/IRQ',
          x: 280, y: 194, w: 204, h: 62, color: GREEN },
        { id: 'vfs', label: 'VFS & Page Cache', sub: 'Inodes · XArray DRAM cache · direct I/O',
          x: 520, y: 194, w: 204, h: 62, color: TEAL },
        { id: 'net', label: 'TCP/IP & RDMA Stack', sub: 'Sockets · sk_buff · RoCEv2 verbs',
          x: 760, y: 194, w: 192, h: 62, color: BLUE },

        { id: 'vmm', label: 'VMM, #PF & Buddy/Slab', sub: '4/5-lvl page tables · frame/obj alloc',
          x: 40, y: 310, w: 204, h: 62, color: TEAL },
        { id: 'nvme-drv', label: 'NVMe Kernel Driver', sub: 'PRP/SGL map · SQ doorbell · ISR',
          x: 280, y: 310, w: 204, h: 62, color: AMBER },
        { id: 'blkmq', label: 'blk-mq Block Layer', sub: 'Per-core SW queues → HW dispatch',
          x: 520, y: 310, w: 204, h: 62, color: AMBER },
        { id: 'vfio-iommu', label: 'VFIO & IOMMU Driver', sub: 'IOVA page tables · P2P DMA isolation',
          x: 760, y: 310, w: 192, h: 62, color: PURPLE },

        { id: 'hw-cpu-ram', label: 'CPU Cores & DDR5 DRAM', sub: 'Ring 0/3 · MMU · pinned RAM',
          x: 40, y: 448, w: 204, h: 68, color: BLUE, shape: 'chip' },
        { id: 'hw-nvme', label: 'NVMe Gen5/6 eSSD', sub: 'HW SQ/CQ · DMA engine · MSI-X',
          x: 312, y: 448, w: 380, h: 68, color: AMBER, shape: 'chip' },
        { id: 'hw-gpu-nic', label: 'GPU & 800G SmartNIC', sub: 'Tensor Cores · RoCEv2 · P2P',
          x: 760, y: 448, w: 192, h: 68, color: PURPLE, shape: 'chip' }
      ],
      edges: [
        { id: 'e-proc-uring', from: 'proc', to: 'uring', label: 'SQE', color: GREEN, bidir: true },
        { id: 'e-proc-sys', from: 'proc', to: 'syscall', label: 'io_uring_enter', color: GREEN,
          fromSide: 'bottom', fromAt: 342 / 408, toSide: 'top', toAt: 0.5, labelAt: 0.42 },
        { id: 'e-sched-proc', from: 'sched', to: 'proc', label: 'EEVDF wake', color: TEAL, style: 'dashed',
          fromSide: 'top', toSide: 'bottom', toAt: 0.25, labelAt: 0.58 },

        { id: 'e-sys-sched', from: 'syscall', to: 'sched', color: TEAL, bidir: true },
        { id: 'e-sys-vfs', from: 'syscall', to: 'vfs', color: TEAL },
        { id: 'e-uring-vfs', from: 'uring', to: 'vfs', label: 'SQE / CQE', color: GREEN, bidir: true,
          fromSide: 'bottom', fromAt: 118 / 220, toSide: 'top', toAt: 0.5, labelAt: 0.42 },

        { id: 'e-sched-vmm', from: 'sched', to: 'vmm', label: 'CR3 / #PF', color: TEAL, style: 'dashed' },
        { id: 'e-vfs-blkmq', from: 'vfs', to: 'blkmq', label: 'cache miss', color: AMBER },
        { id: 'e-blkmq-nvme', from: 'blkmq', to: 'nvme-drv', color: AMBER, bidir: true },
        { id: 'e-vmm-nvme', from: 'vmm', to: 'nvme-drv', color: TEAL },
        { id: 'e-vmm-ram', from: 'vmm', to: 'hw-cpu-ram', label: 'PTEs / pin', color: BLUE, bidir: true, labelAt: 0.44 },

        { id: 'e-nvme-db', from: 'nvme-drv', to: 'hw-nvme', label: 'SQ doorbell', color: AMBER,
          fromSide: 'bottom', fromAt: 70 / 204, toSide: 'top', toAt: 38 / 380, labelAt: 0.44 },
        { id: 'e-nvme-irq', from: 'hw-nvme', to: 'nvme-drv', label: 'MSI-X irq', color: GREEN, style: 'dashed',
          fromSide: 'top', fromAt: 144 / 380, toSide: 'bottom', toAt: 176 / 204, labelAt: 0.56 },
        { id: 'e-nvme-dma', from: 'hw-nvme', to: 'hw-cpu-ram', label: 'PCIe DMA', color: BLUE },

        { id: 'e-net-vfio', from: 'net', to: 'vfio-iommu', label: 'DMA map', color: SLATE, style: 'dashed' },
        { id: 'e-vfio-hw', from: 'vfio-iommu', to: 'hw-gpu-nic', label: 'MMIO / RDMA', color: PURPLE, bidir: true, labelAt: 0.4 },
        { id: 'e-byp-vfio', from: 'u-accel', to: 'vfio-iommu', color: PURPLE, style: 'dashed',
          fromSide: 'right', toSide: 'right', via: [[982, 96], [982, 341]] }
      ],
      steps: [
        { title: 'Overview', text: 'The OS kernel runs in Ring 0 / EL1 to multiplex CPU cores, virtual memory, filesystems, and multi-queue I/O across isolated Ring 3 processes while supporting lockless rings and VFIO bypass.', nodes: [], edges: [] },
        { title: 'Enqueue io_uring SQE & syscall gate', text: 'A user thread writes batched read descriptors (SQEs) into the shared mmap’d io_uring Submission Queue and crosses the Ring 3→0 Syscall Gate once via io_uring_enter().',
          nodes: ['proc', 'uring', 'syscall'], edges: ['e-proc-uring', 'e-proc-sys'] },
        { title: 'VFS lookup, Page Cache miss & VMM pin', text: 'Kernel io-wq/VFS checks the XArray Page Cache; on a miss (or O_DIRECT), the VMM walks page tables and Buddy/Slab allocators to pin user destination frames in DDR5 DRAM.',
          nodes: ['syscall', 'uring', 'vfs', 'vmm', 'hw-cpu-ram'], edges: ['e-sys-vfs', 'e-uring-vfs', 'e-vmm-ram'] },
        { title: 'blk-mq dispatch & NVMe SQ doorbell', text: 'VFS submits a bio into blk-mq’s lockless per-core software queue; the NVMe driver builds scatter-gather PRP/SGL DMA lists and writes the hardware Submission Queue tail doorbell.',
          nodes: ['vfs', 'blkmq', 'vmm', 'nvme-drv', 'hw-nvme'], edges: ['e-vfs-blkmq', 'e-blkmq-nvme', 'e-vmm-nvme', 'e-nvme-db'] },
        { title: 'Zero-copy PCIe DMA & IOMMU guard', text: 'While the EEVDF scheduler runs other runnable tasks, the NVMe eSSD fetches flash data and bus-masters PCIe DMA writes straight into the pinned user pages in DRAM.',
          nodes: ['sched', 'hw-nvme', 'hw-cpu-ram', 'vfio-iommu', 'u-accel', 'hw-gpu-nic'],
          edges: ['e-sys-sched', 'e-nvme-dma', 'e-byp-vfio', 'e-vfio-hw'] },
        { title: 'MSI-X interrupt, CQE post & EEVDF wake', text: 'On completion, the eSSD fires a per-core MSI-X interrupt; the NVMe ISR posts a CQE into the shared io_uring CQ ring and the EEVDF scheduler wakes the thread to read its buffer.',
          nodes: ['hw-nvme', 'nvme-drv', 'blkmq', 'vfs', 'uring', 'sched', 'proc'],
          edges: ['e-nvme-irq', 'e-blkmq-nvme', 'e-uring-vfs', 'e-sched-proc', 'e-proc-uring'] }
      ]
    };
  })();

})();
