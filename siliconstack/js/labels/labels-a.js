/* =====================================================================
   Labeled-parts data for the 3D art, entities 01–06 (annotator-A).
   Coordinates are percent of the 1376×768 image: x,y = pin on the part,
   lx,ly = label anchor (label extends LEFT of lx when lx < x, else RIGHT).
   ===================================================================== */
window.ATLAS_LABELS = window.ATLAS_LABELS || {};

/* 01 · OCP Open Rack v3 (cut away) */
window.ATLAS_LABELS['ocp-rack'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 53, y: 20, lx: 70, ly: 14, label: 'Top-of-Rack switch (51.2T)', sub: '64×800G ports, leaf uplinks' },
    { n: 2, x: 46, y: 36, lx: 28, ly: 26, label: 'Compute sleds (1OU)', sub: 'Dual-socket nodes, 21″ OpenU' },
    { n: 3, x: 51, y: 51, lx: 28, ly: 42, label: 'Power shelf + BBU', sub: 'AC→48 V rectifiers, battery backup' },
    { n: 4, x: 58.3, y: 38, lx: 70, ly: 30, label: '48 V DC busbar', sub: 'Rear blind-mate power to every sled' },
    { n: 5, x: 45, y: 62, lx: 28, ly: 56, label: 'Liquid-cooled GPU trays', sub: 'Cold plates + hose loops' },
    { n: 6, x: 57, y: 61, lx: 70, ly: 47, label: 'Quick disconnects (UQD)', sub: 'Dripless blind-mate couplings' },
    { n: 7, x: 60.2, y: 66, lx: 70, ly: 62, label: 'Coolant return manifold (red)', sub: 'Warm water back to the CDU' },
    { n: 8, x: 58.2, y: 76, lx: 70, ly: 77, label: 'Coolant supply manifold (blue)', sub: 'Chilled water from the CDU' },
    { n: 9, x: 36, y: 72, lx: 28, ly: 70, label: 'Perforated front door', sub: 'Cold-aisle intake, front access' },
    { n: 10, x: 46, y: 80, lx: 28, ly: 84, label: 'JBOD / JBOF storage shelves', sub: 'Hot-swap drive bays' }
  ]
};

/* 02 · Server motherboard (2-socket) */
window.ATLAS_LABELS['server-motherboard'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 27, y: 37, lx: 22, ly: 17, label: 'VRM power stages', sub: 'Chokes + caps: 12 V → ~1 V core' },
    { n: 2, x: 24, y: 51, lx: 22, ly: 30, label: 'DDR5 RDIMM bank', sub: '8–12 channels per socket' },
    { n: 3, x: 37.5, y: 51, lx: 22, ly: 88, label: 'CPU socket 0 (LGA)', sub: 'Die + substrate under the lid' },
    { n: 4, x: 51, y: 35, lx: 40, ly: 5, label: 'CPU socket 1 (LGA)', sub: 'UPI / xGMI link to socket 0' },
    { n: 5, x: 62, y: 12, lx: 72, ly: 5, label: 'DC-SCM 2.0 module', sub: 'BMC + Root of Trust card' },
    { n: 6, x: 70, y: 35, lx: 78, ly: 14, label: 'PCIe x16 add-in card', sub: 'GPU / NIC in a Gen5 CEM slot' },
    { n: 7, x: 84, y: 38, lx: 78, ly: 24, align: 'right', label: 'Rear I/O (RJ45)', sub: 'Host LAN + BMC management' },
    { n: 8, x: 75, y: 58, lx: 78, ly: 78, label: 'M.2 NVMe SSDs', sub: 'Boot / scratch storage, PCIe x4' },
    { n: 9, x: 50, y: 65, lx: 60, ly: 94, label: 'PCH / chipset', sub: 'USB, SATA, SPI flash, eSPI to BMC' },
    { n: 10, x: 16, y: 58.5, lx: 22, ly: 75, align: 'left', label: 'Multilayer PCB stack-up', sub: 'Cu signal/power planes + FR-4' }
  ]
};

/* 03 · Full stack, OS ↔ hardware (concept: 5 exploded layers) */
window.ATLAS_LABELS['fullstack-os-hw'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 43.5, y: 10, lx: 26, ly: 10, label: 'L5 · Apps & AI runtimes', sub: 'Services, models, frameworks' },
    { n: 2, x: 61, y: 16, lx: 74, ly: 12, label: 'Containers / VMs', sub: 'Orchestrated workload units' },
    { n: 3, x: 43.5, y: 34, lx: 26, ly: 30, label: 'L4 · OS kernel', sub: 'Scheduler, virtual memory, VFS' },
    { n: 4, x: 61, y: 31, lx: 74, ly: 28, label: 'Drivers & I/O rings', sub: 'Block / net stacks, io_uring queues' },
    { n: 5, x: 37, y: 47, lx: 26, ly: 47, label: 'L3 · Firmware & Root of Trust', sub: 'Keys, measured & secure boot' },
    { n: 6, x: 61, y: 50, lx: 74, ly: 46, label: 'UEFI / BMC firmware flash', sub: 'SPI NOR images, signed updates' },
    { n: 7, x: 33, y: 63, lx: 26, ly: 63, label: 'L2 · Interconnect fabric', sub: 'PCIe / CXL lanes, UPI, Ethernet' },
    { n: 8, x: 57.5, y: 63.5, lx: 74, ly: 63, label: 'PCIe / CXL switch', sub: 'Fans lanes out to devices' },
    { n: 9, x: 42.5, y: 79, lx: 26, ly: 80, label: 'L1 · Silicon: CPU / GPU', sub: 'Compute dies on the board' },
    { n: 10, x: 58, y: 80, lx: 74, ly: 80, label: 'HBM stacks + NVMe SSDs', sub: 'Memory and storage silicon' }
  ]
};

/* 04 · PCIe fabric */
window.ATLAS_LABELS['pcie-fabric'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 30, y: 22, lx: 22, ly: 14, label: 'Root complex (CPU)', sub: 'Owns the PCIe hierarchy' },
    { n: 2, x: 37.6, y: 35.6, lx: 44, ly: 6, label: 'TLPs in flight', sub: 'Mem/Cfg/IO read & write packets' },
    { n: 3, x: 39, y: 43, lx: 22, ly: 50, label: 'PCIe retimer', sub: 'Re-clocks signal, extends reach' },
    { n: 4, x: 48, y: 50, lx: 22, ly: 61, label: 'PCIe 6.0 / CXL switch', sub: 'Upstream port → downstream ports' },
    { n: 5, x: 77, y: 16, lx: 78, ly: 5, label: 'GPU / accelerator (x16)', sub: 'Endpoint, BAR-mapped memory' },
    { n: 6, x: 84, y: 46, lx: 78, ly: 70, label: 'NVMe SSD add-in card', sub: 'Endpoint, x4 link, NVMe queues' },
    { n: 7, x: 48.3, y: 71, lx: 22, ly: 72, label: 'x16 link (copper lanes)', sub: '16 differential TX/RX pairs' },
    { n: 8, x: 62, y: 61, lx: 78, ly: 80, label: 'PCIe CEM x16 slot', sub: 'Edge-card connector on the board' },
    { n: 9, x: 55, y: 81, lx: 22, ly: 84, label: 'Ethernet NIC (2× QSFP)', sub: 'Network endpoint, DMA engine' },
    { n: 10, x: 68.5, y: 85, lx: 78, ly: 90, label: 'x16 slot (gold fingers)', sub: 'Card-edge contacts' }
  ]
};

/* 05 · CXL memory pooling */
window.ATLAS_LABELS['cxl-pooling'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 16, y: 22, lx: 31, ly: 5, label: 'Host A · CPU', sub: 'CXL root port, coherent caches' },
    { n: 2, x: 16, y: 67, lx: 24, ly: 96, label: 'Host B · CPU', sub: 'Shares the same memory pool' },
    { n: 3, x: 38, y: 70, lx: 47, ly: 89, label: 'CXL.io / .cache / .mem links', sub: 'Three protocols on one PCIe PHY' },
    { n: 4, x: 53, y: 46, lx: 64, ly: 14, label: 'CXL 3.x switch', sub: 'Crossbar routes hosts ↔ devices' },
    { n: 5, x: 70, y: 41, lx: 76, ly: 51, label: 'Downstream CXL x8 links', sub: 'Switch → memory devices' },
    { n: 6, x: 80, y: 24, lx: 80, ly: 4, label: 'Memory pool (JBOM)', sub: 'DDR5 RDIMM drawer, MLD' },
    { n: 7, x: 85, y: 67.5, lx: 68, ly: 71, label: 'DDR5 DRAM packages', sub: 'Capacity behind the expander' },
    { n: 8, x: 80.5, y: 73, lx: 68, ly: 80, label: 'Type-3 memory expander', sub: 'CXL controller ASIC on AIC' }
  ]
};

/* 06 · Memory hierarchy (concept: stepped tiers) */
window.ATLAS_LABELS['memory-hierarchy'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 50, y: 10, lx: 78, ly: 8, label: 'SRAM caches · L1/L2/L3', sub: '~1–40 ns, MBs, on the CPU die' },
    { n: 2, x: 42, y: 21, lx: 22, ly: 18, label: 'HBM tier', sub: 'On-package, TB/s bandwidth' },
    { n: 3, x: 54, y: 24, lx: 78, ly: 20, label: 'HBM stack (TSV)', sub: '8–12 DRAM dies on a base die' },
    { n: 4, x: 38, y: 37, lx: 22, ly: 33, label: 'DDR5 main-memory tier', sub: '~80–100 ns, 100s of GB' },
    { n: 5, x: 63, y: 43, lx: 78, ly: 34, label: 'DDR5 DIMMs', sub: 'RDIMMs on CPU memory channels' },
    { n: 6, x: 34, y: 52, lx: 22, ly: 46, label: 'CXL / HBF capacity tier', sub: '~200+ ns, TBs, byte or block' },
    { n: 7, x: 68, y: 57, lx: 78, ly: 46, label: 'CXL expander', sub: 'Type-3 card: DDR over CXL.mem' },
    { n: 8, x: 56, y: 64, lx: 78, ly: 80, label: 'HBF NAND stack', sub: 'High-Bandwidth Flash, stacked' },
    { n: 9, x: 24, y: 63, lx: 22, ly: 80, label: 'E3.S / U.2 NVMe SSDs', sub: '~10–100 µs, TBs, block storage' },
    { n: 10, x: 61, y: 82, lx: 78, ly: 90, label: 'NVMe SSD tier (M.2)', sub: 'NAND + controller, open view' }
  ]
};
