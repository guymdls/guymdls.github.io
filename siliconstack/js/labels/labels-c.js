/* =====================================================================
   labels-c.js — callouts for entities 13–17 (annotator-C)
   Owner: annotator-C. Classic script, no modules.
   Coordinates are authored in source-image pixels (1376 × 768) and
   converted to percent of image width/height for ATLAS_ANNOTATE.
   Fields: x,y = pin ON the part; lx,ly = label anchor in empty space.
   ===================================================================== */
(function () {
  'use strict';
  window.ATLAS_LABELS = window.ATLAS_LABELS || {};

  var W = 1376, H = 768;
  function r1(v) { return Math.round(v * 10) / 10; }
  // px(n, pinX, pinY, labelX, labelY, label, sub, align?)
  function px(n, x, y, lx, ly, label, sub, align) {
    var it = { n: n, x: r1(x / W * 100), y: r1(y / H * 100), lx: r1(lx / W * 100), ly: r1(ly / H * 100), label: label, sub: sub };
    if (align) it.align = align;
    return it;
  }
  function set(id, items) { window.ATLAS_LABELS[id] = { imageW: W, imageH: H, items: items }; }

  /* ---- 13 · HBM stack ------------------------------------------------ */
  set('hbm-stack', [
    px(1,  400, 380,  330, 276, 'GPU / XPU die', 'Memory controllers + HBM PHY'),
    px(2,  640, 525,  385, 630, '1024-bit interposer bus', 'Fine-pitch RDL wires, ~1 mm to the stack'),
    px(3,  770, 640,  853, 722, 'Silicon interposer', '2.5D CoWoS-style passive Si bridge', 'right'),
    px(4,  965, 488,  936, 653, 'Micro-bumps', '~40 µm pitch base-die ↔ interposer', 'right'),
    px(5, 1040, 445,  990, 584, 'Logic base die (PHY + test)', 'PHY, TSV I/O, DFT and repair logic', 'right'),
    px(6,  850, 235,  630, 104, 'DRAM core dies (12-Hi)', 'Thinned ~30 µm DRAM layers, 24–36 GB'),
    px(7,  945, 300,  560, 170, 'Through-Silicon Vias (TSVs)', 'Vertical Cu pillars carry data + power'),
    px(8,  800, 165,  690,  38, 'Inter-die micro-bumps', 'Bond each die to the TSVs of the next')
  ]);

  /* ---- 14 · DDR5 RDIMM ---------------------------------------------- */
  set('dram-dimm', [
    px(1,  560, 383,  370, 200, 'Gold edge fingers (288-pin)', 'Two 40-bit sub-channels (32 + 8 ECC)'),
    px(2,  730, 360,  370, 127, 'RCD (Registering Clock Driver)', 'Re-drives CA bus + clock to DRAMs'),
    px(3,  835, 322, 1020, 175, 'PMIC (on-DIMM power)', '12 V → VDD / VDDQ / VPP rails'),
    px(4,  730, 256, 1020,  95, 'Power inductors', 'Buck-converter coils for the PMIC'),
    px(5,  895, 375, 1020, 255, 'DRAM packages', '16–32 Gb DDR5 dies in FBGA'),
    px(6,  500, 130,  370,  54, 'Heatspreader (cut away)', 'Aluminium clip-on spreader, peeled'),
    px(7,  300, 470,  330, 273, 'Magnified DRAM die', 'Cutaway of one DRAM package', 'left'),
    px(8,  345, 520,  410, 730, '1T1C capacitor cells', 'Each bit = 1 transistor + 1 capacitor', 'left'),
    px(9,  480, 450,  690, 650, 'Word-lines / bit-lines', 'Row select (WL) and data columns (BL)'),
    px(10, 530, 612,  690, 725, 'Sense amplifiers (row buffer)', 'Latch an open row; 8 KB page per bank')
  ]);

  /* ---- 15 · HBF stack ----------------------------------------------- */
  set('hbf-stack', [
    px(1,  420, 270,  465, 169, 'AI accelerator die', 'XPU compute + on-die SRAM', 'left'),
    px(2,  385, 380,  399, 553, 'UCIe PHY (die-edge cutaway)', 'D2D adapter + PHY on the beachfront', 'left'),
    px(3,  560, 410,  658, 691, 'UCIe chiplet link', 'Parallel D2D lanes, up to 32 GT/s', 'left'),
    px(4,  470, 495,  530, 622, 'Package substrate', 'Routes UCIe lanes, power, C4 bumps', 'left'),
    px(5,  760, 530,  950, 676, 'Logic base die (NAND ctrl)', 'Flash controller, ECC, TSV I/O PHY'),
    px(6,  820, 607,  840, 733, 'Micro-bumps / Cu pillars', 'Base die ↔ package substrate'),
    px(7,  740, 300,  588, 104, '3D NAND dies (×16)', '16-Hi CBA NAND, up to 512 GB/stack'),
    px(8,  950, 340, 1032,  38, 'Through-silicon vias', 'Vertical buses through 16 dies'),
    px(9,  832, 290,  660,  38, 'NAND cell arrays', 'Charge-trap strings, 200+ layers')
  ]);

  /* ---- 16 · NVMe enterprise SSD ------------------------------------- */
  set('nvme-essd-onfi', [
    px(1,  320, 468,  380, 591, 'PCIe / NVMe edge connector', 'U.2 / E3.S, PCIe 5.0 ×4 to the host', 'left'),
    px(2,  435, 415,  500, 660, 'NVMe controller SoC (FTL)', 'Queues, FTL, wear-leveling, LDPC ECC', 'left'),
    px(3,  510, 381,  509, 115, 'Crypto engine (TCG Opal, AES-XTS)', 'SoC die: inline AES-256 at line rate', 'left'),
    px(4,  630, 300,  633,  46, 'DRAM cache (L2P map)', '~1 GB per TB: logical→physical table', 'left'),
    px(5,  450, 282,  392, 184, 'PLP capacitors', 'Power-loss protection: flush on cut', 'left'),
    px(6,  765, 320, 1046, 115, 'ONFI channels (×8)', 'Toggle / ONFI NAND buses, 3.6 GT/s'),
    px(7, 1060, 365, 1046, 184, 'NAND flash packages', 'TLC / QLC 3D NAND, 4–16 dies each', 'right'),
    px(8,  700, 568,  900, 660, 'NAND package cutaway', 'Stacked dies wire-bonded in one BGA'),
    px(9,  850, 140, 1046,  46, 'Aluminium enclosure / heatsink', 'Finned shell, sliced open to show PCB')
  ]);

  /* ---- 17 · OS kernel (concept) ------------------------------------- */
  set('os-kernel', [
    px(1,  555, 55,   400,  40, 'User-space processes (Ring 3)', 'Isolated apps in their own address space'),
    px(2,  690, 150, 1000,  60, 'System-call interface', 'Ring 3 → Ring 0 gate (syscall / sysret)'),
    px(3,  500, 440,  330, 470, 'CPU scheduler (EEVDF)', 'Picks which thread runs on each core'),
    px(4,  460, 400,  330, 380, 'Process & thread contexts', 'task_struct, run-queues per CPU'),
    px(5,  670, 310,  375, 290, 'Virtual memory manager (VMM)', 'Maps virtual pages to physical frames'),
    px(6,  940, 390, 1050, 170, 'VFS / page cache', 'Files, inodes, cached file pages'),
    px(7,  700, 480, 1050, 260, 'io_uring & NVMe queues', 'Shared SQ/CQ rings, zero-copy I/O'),
    px(8,  860, 560, 1070, 470, 'Drivers / VFIO / IOMMU DMA', 'Device DMA through IOMMU-mapped pages'),
    px(9,  560, 640,  420, 690, 'Hardware buses', 'PCIe, memory and interconnect fabric')
  ]);
})();
