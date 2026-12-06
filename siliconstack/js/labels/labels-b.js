/* =====================================================================
   Atlas v2 — labeled parts for 3D art, entities 07–12 (annotator-B)
   Coordinates are percent of the 1376×768 image (x,y = pin on part,
   lx,ly = label anchor). Classic script.
   ===================================================================== */
window.ATLAS_LABELS = window.ATLAS_LABELS || {};

/* 07 — DC-SCM 2.0 card on host board */
window.ATLAS_LABELS['bmc-ocp-dcscm'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 52.5, y: 34.0, lx: 44.0, ly: 5.0, label: 'Hardware Root of Trust', sub: 'Verifies BMC/BIOS firmware before boot' },
    { n: 2, x: 41.5, y: 42.5, lx: 30.0, ly: 14.0, label: 'BMC SoC (AST2600-class)', sub: 'Arm BMC: IPMI / Redfish, KVM, sensors' },
    { n: 3, x: 35.0, y: 33.0, lx: 22.0, ly: 25.0, label: 'CPLD (power sequencing)', sub: 'Rails, resets, LTPI glue logic' },
    { n: 4, x: 25.0, y: 44.0, lx: 17.0, ly: 36.0, label: 'BMC DDR4 DRAM', sub: 'BMC OS memory' },
    { n: 5, x: 24.0, y: 53.8, lx: 14.0, ly: 63.0, label: 'SPI flash', sub: 'BMC / BIOS images' },
    { n: 6, x: 29.0, y: 62.0, lx: 20.0, ly: 80.0, label: 'RJ45 management port', sub: '1 GbE out-of-band network' },
    { n: 7, x: 55.0, y: 55.5, lx: 40.0, ly: 89.0, label: 'DC-SCI edge connector (LTPI)', sub: 'Card ↔ host board signals' },
    { n: 8, x: 57.5, y: 72.5, lx: 62.0, ly: 95.0, label: 'Host BIOS SPI flash', sub: 'Muxed to BMC for updates' },
    { n: 9, x: 84.0, y: 34.5, lx: 80.0, ly: 70.0, label: 'Host VRMs / sensors', sub: 'Power stages monitored by BMC', align: 'right' },
    { n: 10, x: 52.0, y: 20.0, lx: 56.0, ly: 5.0, label: 'EMI shield / heat spreader', sub: 'Covers SoC + RoT' }
  ]
};

/* 08 — TPM 2.0 / Root-of-Trust package with chain-of-trust beams */
window.ATLAS_LABELS['tcg-security'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 50.0, y: 11.0, lx: 36.0, ly: 6.0, label: 'Host CPU (CRTM)', sub: 'Starts measured boot' },
    { n: 2, x: 37.0, y: 24.0, lx: 24.0, ly: 17.0, label: 'Boot firmware (SPI flash)', sub: 'UEFI images hashed into PCRs' },
    { n: 3, x: 42.3, y: 45.0, lx: 28.0, ly: 38.0, label: 'Chain-of-trust path', sub: 'Measure → extend, stage by stage' },
    { n: 4, x: 42.5, y: 56.0, lx: 28.0, ly: 52.0, label: 'Endorsement Key (EK) seed', sub: 'Unique identity fused at manufacture' },
    { n: 5, x: 49.0, y: 69.0, lx: 26.0, ly: 80.0, label: 'Key vault / sealed storage', sub: 'NV memory; unseals only on good PCRs' },
    { n: 6, x: 44.0, y: 79.0, lx: 34.0, ly: 92.0, label: 'TPM 2.0 package', sub: 'Discrete RoT on SPI / LPC bus' },
    { n: 7, x: 65.5, y: 66.0, lx: 78.0, ly: 74.0, label: 'Package leads', sub: 'SPI / LPC bus to host' },
    { n: 8, x: 57.0, y: 59.0, lx: 76.0, ly: 58.0, label: 'Entropy source (TRNG)', sub: 'Hardware randomness for keys' },
    { n: 9, x: 51.0, y: 48.0, lx: 74.0, ly: 42.0, label: 'PCR banks', sub: 'SHA-256 boot measurements' },
    { n: 10, x: 66.0, y: 24.0, lx: 76.0, ly: 12.0, label: 'Self-encrypting drive (Opal)', sub: 'Unlock key released by TPM' }
  ]
};

/* 09 — DPU / NIC fabric */
window.ATLAS_LABELS['nic-dpu-fabric'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 39.0, y: 9.0, lx: 28.0, ly: 4.0, label: 'Host CPU board', sub: 'PCIe root complex' },
    { n: 2, x: 33.0, y: 22.0, lx: 24.0, ly: 13.0, label: 'NVLink bridge', sub: 'Direct GPU ↔ GPU link' },
    { n: 3, x: 14.5, y: 50.0, lx: 22.0, ly: 72.0, label: 'GPU board (SXM / OAM)', sub: 'Accelerator on baseboard' },
    { n: 4, x: 37.0, y: 79.0, lx: 24.0, ly: 82.0, label: 'QSFP-DD optics', sub: '200/400 GbE transceivers' },
    { n: 5, x: 36.0, y: 89.0, lx: 24.0, ly: 92.0, label: 'Fiber uplink', sub: 'Duplex fiber to ToR' },
    { n: 6, x: 56.0, y: 77.0, lx: 62.0, ly: 96.0, label: 'PCIe Gen5 x16 edge', sub: 'Host interface' },
    { n: 7, x: 52.5, y: 60.0, lx: 72.0, ly: 64.0, label: 'DPU SoC (Arm cores)', sub: 'Offloads net / storage' },
    { n: 8, x: 64.0, y: 61.0, lx: 74.0, ly: 74.0, label: 'DDR5 memory', sub: 'DPU local RAM' },
    { n: 9, x: 56.0, y: 42.0, lx: 64.0, ly: 24.0, label: 'Heatsink', sub: 'Passive fins' },
    { n: 10, x: 81.0, y: 32.0, lx: 76.0, ly: 6.0, label: 'ToR switch', sub: 'Leaf switch ASIC + ports', align: 'right' }
  ]
};

/* 10 — Chiplet CPU with lifted IHS */
window.ATLAS_LABELS['cpu-internals'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 44.0, y: 20.0, lx: 28.0, ly: 8.0, label: 'Integrated Heat Spreader (lifted)', sub: 'Nickel-plated copper lid' },
    { n: 2, x: 30.0, y: 52.0, lx: 24.0, ly: 21.0, label: 'Core Complex Die (CCD)', sub: '8 cores + shared L3 per chiplet' },
    { n: 3, x: 28.0, y: 61.0, lx: 22.0, ly: 70.0, label: 'Organic substrate + LGA pads', sub: 'Fans die bumps out to socket' },
    { n: 4, x: 43.0, y: 60.0, lx: 30.0, ly: 84.0, label: 'Execution units (ALU / AVX)', sub: 'Integer + vector pipelines' },
    { n: 5, x: 44.5, y: 66.5, lx: 38.0, ly: 94.0, label: 'L2 cache (per core)', sub: 'Private, ~1 MB each' },
    { n: 6, x: 49.0, y: 72.0, lx: 66.0, ly: 86.0, label: 'L3 cache SRAM', sub: 'Shared victim cache on CCD' },
    { n: 7, x: 64.0, y: 57.0, lx: 80.0, ly: 70.0, label: 'Die-to-die fabric traces', sub: 'CCD ↔ IOD links' },
    { n: 8, x: 73.0, y: 42.0, lx: 78.0, ly: 14.0, label: 'Core Complex Die (CCD)', sub: 'Another 8-core chiplet' },
    { n: 9, x: 50.0, y: 42.0, lx: 58.0, ly: 4.0, label: 'I/O die (IOD)', sub: 'Memory + PCIe controllers' }
  ]
};

/* 11 — MMU / TLB concept art */
window.ATLAS_LABELS['mmu-tlb'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 24.0, y: 19.0, lx: 22.0, ly: 5.0, label: 'Virtual address fields', sub: 'VPN indices + page offset' },
    { n: 2, x: 39.5, y: 15.0, lx: 52.0, ly: 4.0, label: 'TLB (L1 / L2)', sub: 'Cached VPN → PFN entries' },
    { n: 3, x: 62.0, y: 26.0, lx: 72.0, ly: 14.0, label: 'TLB hit path', sub: 'PFN in ~1 cycle' },
    { n: 4, x: 45.0, y: 42.0, lx: 24.0, ly: 66.0, label: 'Page-table walker', sub: 'Hardware walk on TLB miss' },
    { n: 5, x: 52.0, y: 49.0, lx: 32.0, ly: 78.0, label: 'Miss / walk path', sub: 'CR3 → PML4 → PDPT → PD → PT' },
    { n: 6, x: 62.0, y: 56.0, lx: 42.0, ly: 90.0, label: '4-level page tables in DRAM', sub: '512 PTEs per 4 KiB table' },
    { n: 7, x: 76.0, y: 71.0, lx: 70.0, ly: 90.0, label: 'PTE refill', sub: 'Walk result fills the TLB', align: 'right' },
    { n: 8, x: 82.0, y: 51.0, lx: 80.0, ly: 38.0, label: 'Permission check', sub: 'R/W/X, U/S, NX bits', align: 'right' },
    { n: 9, x: 89.0, y: 59.5, lx: 82.0, ly: 78.0, label: 'Physical address out', sub: 'PFN + offset → cache', align: 'right' }
  ]
};

/* 12 — GPU die on CoWoS interposer with HBM */
window.ATLAS_LABELS['gpu-internals'] = {
  imageW: 1376, imageH: 768,
  items: [
    { n: 1, x: 50.0, y: 12.0, lx: 32.0, ly: 6.0, label: 'Cold plate (cut away)', sub: 'Liquid-cooled copper block' },
    { n: 2, x: 45.5, y: 25.0, lx: 26.0, ly: 17.0, label: 'Microchannel fins', sub: 'Coolant flow channels' },
    { n: 3, x: 26.0, y: 35.0, lx: 20.0, ly: 28.0, label: 'HBM3E stack', sub: '12-Hi DRAM, ~1.2 TB/s' },
    { n: 4, x: 29.5, y: 48.0, lx: 18.0, ly: 41.0, label: 'HBM PHY wiring', sub: '1024-bit bus per stack' },
    { n: 5, x: 30.0, y: 58.0, lx: 20.0, ly: 66.0, label: 'CoWoS silicon interposer', sub: 'Die + HBM on one Si bridge' },
    { n: 6, x: 37.0, y: 51.0, lx: 26.0, ly: 80.0, label: 'Streaming Multiprocessor (SM) array', sub: 'CUDA cores, schedulers, L1' },
    { n: 7, x: 41.5, y: 55.5, lx: 34.0, ly: 91.0, label: 'Tensor Core blocks', sub: 'Matrix-multiply engines' },
    { n: 8, x: 50.0, y: 51.0, lx: 70.0, ly: 84.0, label: 'L2 cache spine', sub: 'Shared L2 + crossbar' },
    { n: 9, x: 57.0, y: 80.0, lx: 66.0, ly: 94.0, label: 'Decoupling capacitors', sub: 'Stabilise core power' },
    { n: 10, x: 75.0, y: 36.0, lx: 80.0, ly: 24.0, label: 'HBM3E stack', sub: 'Six stacks around the die' }
  ]
};
