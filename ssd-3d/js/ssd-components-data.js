/* ============================================================================
 * Enterprise NVMe eSSD (E3.S / U.2) — Component Engineering Bill of Materials
 * 12 Individually Inspectable 3D Hardware Assemblies
 * ========================================================================== */
(function (global) {
  'use strict';

  var SSD_COMPONENTS = [
    {
      num: 1,
      id: 'heatsink-top',
      shortName: 'CNC Heatsink Lid',
      name: 'CNC Finned Aluminum Top Enclosure & Heatsink',
      category: 'Thermal / Mechanical',
      interface: 'E3.S 2T / U.2 15mm · 25W TDP',
      tempC: 53,
      specs: [
        { label: 'Alloy / Finish', value: '6063-T5 Bead-Blasted Al' },
        { label: 'Fin Geometry', value: '14 Longitudinal Extruded' },
        { label: 'Thermal Budget', value: 'Up to 25W Active TDP' },
        { label: 'Fasteners', value: '4× Recessed M3 Torx' }
      ],
      role: 'Acts as both EMI/ESD mechanical armor and the primary convective heat spreader for the drive. Longitudinal fin channels align with front-to-back 1U/2U server chassis airflow (150–300 LFM) to keep the NVMe controller and NAND packages below thermal throttling thresholds.',
      validationNotes: [
        'Characterized across 100–400 LFM server airflow sweeps to verify NVMe SMART Composite Temp stays below WCTEMP (70°C) during sustained 25W Gen5 sequential writes.',
        'Validates mechanical z-height tolerances (15.0 mm U.2 / 16.8 mm E3.S 2T) and hot-plug latch engagement across enterprise OCP and JBOD backplanes.',
        'Evaluated for EMI/RFI shielding effectiveness around 32 GT/s (Gen5) and 64 GT/s PAM4 (Gen6) PCIe differential transitions.'
      ],
      cameraFocus: { pos: [8.8, 7.2, 8.6], target: [0.4, 1.1, -0.5] }
    },
    {
      num: 2,
      id: 'tim-pads',
      shortName: 'Silicone TIM Pads',
      name: 'Silicone Thermal Interface Pads (TIM)',
      category: 'Thermal Coupling',
      interface: '6.0 W/m·K Compliant Elastomer',
      tempC: 61,
      specs: [
        { label: 'Conductivity', value: '6.0 W/m·K (Gap-Fill)' },
        { label: 'Shore Hardness', value: '35 Shore 00 (Low-Stress)' },
        { label: 'Compression', value: '20–30% Nominal Deflection' },
        { label: 'Dielectric', value: '>10 kV/mm Electrically Isol.' }
      ],
      role: 'Bridges micro-air gaps and package height tolerances between the NVMe controller IHS, LPDDR5 DRAM, PMIC inductors, NAND array, and the aluminum heatsink lid—conducting concentrated die heat vertically into the fin stack without imparting mechanical shear onto BGA solder joints.',
      validationNotes: [
        'Thermal impedance (°C·cm²/W) audited before and after 1,000-cycle HAST/Thermal Shock (-40°C to +85°C) to screen out silicone oil bleed or pump-out degradation.',
        'Compression-force budget verified to stay below BGA ball fatigue limits on the central flip-chip controller package.',
        'Selective pad thickness zoning balances controller heat removal while avoiding excessive NAND over-cooling (which accelerates retention drift at cold temps).'
      ],
      cameraFocus: { pos: [7.5, 6.2, 7.6], target: [0.4, 1.0, 0.0] }
    },
    {
      num: 3,
      id: 'chassis-base',
      shortName: 'Aluminum Lower Shell',
      name: 'Anodized Aluminum Lower Shell & Standoffs',
      category: 'Mechanical / Grounding',
      interface: '6061-T6 · Multi-Point Chassis GND',
      tempC: 44,
      specs: [
        { label: 'Construction', value: 'Die-Cast + CNC Machined Al' },
        { label: 'Mounting', value: 'Side & Bottom M3 Bosses' },
        { label: 'PCB Support', value: '4× Plated EMI Standoffs' },
        { label: 'Backside Cooling', value: 'Bottom NAND Thermal Path' }
      ],
      role: 'Provides rigid structural flatness for the 12-layer server PCB, precision backplane blind-mate alignment, low-impedance chassis grounding via plated standoffs, and a secondary conductive heat path for underside 3D NAND packages.',
      validationNotes: [
        'Subjected to 1,500G / 0.5 ms non-operating shock and 2.17 Grms random vibration to guarantee zero PCB flex or BGA corner-ball cracking.',
        'Checks standoff-to-chassis ground continuity (<10 mΩ) for ESD contact discharge immunity (±8 kV IEC 61000-4-2).',
        'Validates bottom-side NAND thermal contact clearance on dual-sided 15.36 TB / 30.72 TB high-capacity assemblies.'
      ],
      cameraFocus: { pos: [8.8, -3.2, 8.8], target: [0.0, 0.1, 0.0] }
    },
    {
      num: 4,
      id: 'pcb-board',
      shortName: '12-Layer Server PCB',
      name: '12-Layer High-Speed Server PCB',
      category: 'High-Speed Interconnect',
      interface: 'Megtron-6 · 85Ω PCIe / 50Ω ONFI',
      tempC: 50,
      specs: [
        { label: 'Layer Stackup', value: '12-Layer HDI (1.4 mm)' },
        { label: 'Dielectric', value: 'Ultra-Low Loss Df ≤ 0.002' },
        { label: 'Impedance', value: '85Ω Diff PCIe · 50Ω SE' },
        { label: 'Ref Clock', value: '25 MHz TCXO + PCIe 100 MHz' }
      ],
      role: 'Backbone interconnect routing 32–64 GT/s PCIe differential lanes, 6400 MT/s LPDDR5 channels, 8 parallel high-speed ONFI flash buses, and low-inductance multi-phase power planes with solid copper ground stitching and back-drilled vias.',
      validationNotes: [
        'S-parameter insertion loss (SDD21) and return loss (SDD11) verified via VNA TDR sweeps against PCIe CEM Gen5/Gen6 channel budgets.',
        'Serpentine intra-pair skew matched within <5 mil to prevent differential-to-common-mode conversion and eye collapse.',
        '2 oz internal copper power/ground planes minimize IR voltage drop during simultaneous 8-channel NAND program bursts.'
      ],
      cameraFocus: { pos: [0.0, 12.6, 0.8], target: [0.0, 0.55, 0.0] }
    },
    {
      num: 5,
      id: 'pcie-connector',
      shortName: 'U.2 / E3.S PCIe Edge',
      name: 'U.2 (SFF-8639) / E3.S PCIe Gen5/6 Edge Connector',
      category: 'Host Interface',
      interface: 'PCIe Gen5/6 x4 · Dual-Port 2×2',
      tempC: 52,
      specs: [
        { label: 'Signaling Rate', value: '32 GT/s NRZ · 64 GT/s PAM4' },
        { label: 'Link Config', value: 'x4 Single or 2×2 Dual-Port' },
        { label: 'Power Delivery', value: '12V Main + 3.3V Aux + PRSNT#' },
        { label: 'Sideband', value: 'SMBus / I3C · REFCLK · PERST#' }
      ],
      role: 'Hot-pluggable enterprise backplane interface delivering up to ~14.5 GB/s (Gen5) or ~28 GB/s (Gen6) full-duplex host bandwidth alongside dual-port HA failover lanes, 12V main power rails, and out-of-band NVMe-MI sideband telemetry.',
      validationNotes: [
        'Validated for PCIe LTSSM link training robustness (L0, L1.2, FLR, hot-reset, surprise removal) across 10,000+ link-retrain cycles with zero uncorrectable AER errors.',
        'RX eye-margining and TX preset equalization (Presets P0–P10 / PAM4 FFE+DFE) swept across worst-case server riser + midplane channels.',
        'Dual-Port active-active failover verified under single-host reset without dropping in-flight I/O on the surviving PCIe port.'
      ],
      cameraFocus: { pos: [-9.2, 3.8, 5.2], target: [-4.7, 0.6, 0.0] }
    },
    {
      num: 6,
      id: 'nvme-controller',
      shortName: 'NVMe Controller ASIC',
      name: 'Multi-Core Enterprise NVMe Controller ASIC',
      category: 'Compute, FTL & Security',
      interface: '5nm FinFET · 16-Core ARM · Opal 2.0',
      tempC: 78,
      specs: [
        { label: 'Architecture', value: '16× ARM Cortex-R8/R52 FTL' },
        { label: 'ECC Engine', value: '4KB Soft-Decision LDPC + RAID' },
        { label: 'Security', value: 'Inline AES-256-XTS · TCG Opal 2' },
        { label: 'Throughput', value: '14.5 GB/s · 3.3M 4KB IOPS' }
      ],
      role: 'Central enterprise storage SoC executing NVMe 2.0/2.1 command arbitration, Flash Translation Layer (FTL) wear-leveling and garbage collection, inline hardware AES-256-XTS encryption, soft-decision LDPC error correction, and 8-channel parallel NAND scheduling.',
      validationNotes: [
        'Steady-state 4KB random QoS latency profiled at 99.99% (4-nines) and 99.999% tails under 70/30 mixed read-write workloads to catch garbage-collection stalls.',
        'Soft-decision LDPC RBER-to-UBER margining verified at end-of-life (EOL) P/E cycle counts to exceed enterprise UBER < 10⁻¹⁷ reliability targets.',
        'FIPS 140-3 / TCG Opal 2.0 cryptographic erase, secure boot RoT, and NVMe multi-namespace isolation audited across firmware builds.'
      ],
      cameraFocus: { pos: [2.8, 4.6, 4.8], target: [-0.65, 0.85, -0.15] }
    },
    {
      num: 7,
      id: 'dram-cache',
      shortName: 'LPDDR5 DRAM Cache',
      name: 'LPDDR5 / DDR4 DRAM Mapping Cache (L2P Table)',
      category: 'Volatile Mapping Memory',
      interface: '16 GB · Inline ECC · 6400 MT/s',
      tempC: 57,
      specs: [
        { label: 'Capacity Ratio', value: '16 GB (~1 GB per 1 TB NAND)' },
        { label: 'Primary Data', value: '4KB L2P FTL Table + Write Buf' },
        { label: 'Integrity', value: 'Inline SECDED ECC + Scrubbing' },
        { label: 'Package', value: 'FBGA-315 Solder-Ball Array' }
      ],
      role: 'Stores the entire active 4KB Logical-to-Physical (L2P) address indirection table (~16 GB for a 15.36 TB drive) plus coalesced host write buffers, delivering single-lookup deterministic sub-80 µs random read latency without extra flash metadata reads.',
      validationNotes: [
        'DRAM training shmoo plots (VrefDQ vs. read/write eye timing) swept across 0°C–85°C temperature corners and ±5% VDDQ voltage margining.',
        'Inline ECC single-bit error injection tests verify background scrubbing and zero silent data corruption (SDC) in L2P pointers.',
        'Dirty write-buffer occupancy tightly bounded to stay well within the PLP capacitor energy flush budget under worst-case EOL NAND program times.'
      ],
      cameraFocus: { pos: [2.6, 3.8, 6.8], target: [-0.70, 0.72, 1.98] }
    },
    {
      num: 8,
      id: 'plp-capacitors',
      shortName: 'PLP Holdup Caps',
      name: 'Power-Loss Protection (PLP) Tantalum / Polymer Bank',
      category: 'Power-Loss Protection',
      interface: '6× 470 µF · 16V · 85 ms Holdup',
      tempC: 41,
      specs: [
        { label: 'Holdup Array', value: '6× 470 µF Conductive Polymer' },
        { label: 'Holdup Window', value: '50–100 ms Sustained Flush' },
        { label: 'Health Telemetry', value: 'Periodic Cap ESR Self-Test' },
        { label: 'Thermal Placement', value: 'Cool Inlet Zone (~41°C)' }
      ],
      role: 'Provides guaranteed stored energy upon sudden host 12V removal—isolating the drive via an eFuse and sustaining controller, DRAM, and NAND rails long enough to flush all acknowledged in-flight write data and FTL journal updates safely to non-volatile flash.',
      validationNotes: [
        'Validated via automated 10,000+ asynchronous sudden power-off (SPO) cycles under full random-write load with bit-exact LBA data integrity verification.',
        'Periodic firmware capacitance & ESR health checks model 5-year Arrhenius capacitor aging to warn via NVMe SMART bit before holdup margin drops below spec.',
        'Oscilloscope capture verifies clean PFAIL# comparator trip (<100 µs), eFuse reverse-current blocking, and droop-free 3.3V/1.8V rail hold until flush-complete.'
      ],
      cameraFocus: { pos: [-5.8, 4.4, 7.6], target: [-3.15, 0.78, 2.05] }
    },
    {
      num: 9,
      id: 'pmic-vrm',
      shortName: 'Multi-Phase PMIC',
      name: 'Multi-Phase PMIC & Buck Power Delivery',
      category: 'Power Regulation',
      interface: '12V Input → 0.85V / 1.1V / 1.8V / 2.5V',
      tempC: 66,
      specs: [
        { label: 'Controller Rail', value: 'Multi-Phase 0.85V Core (AVS)' },
        { label: 'Memory Rails', value: '1.1V LPDDR5 · 1.2V/1.8V/2.5V' },
        { label: 'Inductors', value: '4× Shielded Ferrite (1R0/2R2)' },
        { label: 'Efficiency', value: '>91% Peak Sync-Buck Conv.' }
      ],
      role: 'Steps down the host 12V server supply (and PLP holdup bus during power-fail) through high-efficiency synchronous buck converters and shielded ferrite inductors into ultra-clean, sequenced core, SerDes, DRAM, and NAND voltage rails.',
      validationNotes: [
        'Transient load-step response (±10A/µs during all-channel NAND program burst) scoped to confirm rail ripple stays within ±3% of nominal VDD.',
        'Power-state transition validation covers NVMe Power States PS0 (25W) through PS4 (<5W) with strict hardware power-sequencing order.',
        'Inrush current limiting and over-current/over-voltage fault protection verified during live backplane hot-insertion.'
      ],
      cameraFocus: { pos: [-7.2, 4.5, 4.6], target: [-3.15, 0.78, -0.35] }
    },
    {
      num: 10,
      id: 'onfi-bus',
      shortName: '8-Ch ONFI 5.2 Bus',
      name: '8-Channel Parallel ONFI 5.2/6.0 Flash Trace Bus',
      category: 'NAND Flash Interconnect',
      interface: '8 Channels · 3600–4800 MT/s SCA',
      tempC: 54,
      specs: [
        { label: 'Parallelism', value: '8 Independent 8-bit Channels' },
        { label: 'Toggle Rate', value: '3600–4800 MT/s NV-LPDDR4' },
        { label: 'Protocol', value: 'Separate Cmd/Addr (SCA)' },
        { label: 'Aggregate BW', value: '>28 GB/s Internal Flash BW' }
      ],
      role: 'High-speed parallel copper trace fabric fanning from the controller ONFI PHY out to all 8 NAND flash packages, enabling simultaneous multi-die command/data interleaving so internal media bandwidth easily saturates the PCIe Gen5/6 host link.',
      validationNotes: [
        'ZQ impedance calibration and per-pin DQS/DQ read-write deskew training swept across all 8 channels and every stacked die target (CE#0–CE#7).',
        'Simultaneous Switching Output (SSO) crosstalk and Vref eye margins verified at 3600–4800 MT/s with ODT (On-Die Termination) tuning.',
        'Channel interleaving fairness audited to ensure even wear and zero bottlenecked channels under 4KB queue-depth QD256 workloads.'
      ],
      cameraFocus: { pos: [2.2, 5.8, 5.2], target: [1.1, 0.65, 0.0] }
    },
    {
      num: 11,
      id: 'nand-array',
      shortName: '3D NAND & 8-Die Stack',
      name: '8× 3D TLC/QLC NAND Flash Packages + 8-Die Cutaway',
      category: 'Non-Volatile Storage Media',
      interface: '232-Layer 3D TLC · 15.36 TB · BGA-154',
      tempC: 48,
      specs: [
        { label: 'Array Config', value: '8 Top + 4 Bottom BGA Pkgs' },
        { label: 'Die Stack', value: '8× Offset Dies + Gold Wirebond' },
        { label: 'User Capacity', value: '15.36 TB (+7–28% OP)' },
        { label: 'Endurance', value: '1–3 DWPD · 232L 3D TLC' }
      ],
      role: 'Stores all user data and redundant RAID parity stripes inside vertically stacked 232-layer 3D TLC charge-trap arrays. Inside each BGA package, 8 ultra-thin silicon dies are staircase-stacked and gold wire-bonded to maximize volumetric terabyte density.',
      validationNotes: [
        'Evaluates read-disturb, program-disturb, cross-temperature write/read threshold voltage (Vt) shifts, and high-temp data retention (HTDR) across P/E life.',
        'Validates die-level XOR RAID recovery when an entire NAND plane, block, or stacked die fails mid-operation.',
        'Monitors Write Amplification Factor (WAF) under sustained enterprise 4KB random writes and multi-stream / FDP (Flexible Data Placement) directives.'
      ],
      cameraFocus: { pos: [6.8, 3.6, 5.9], target: [3.45, 0.78, 1.95] }
    },
    {
      num: 12,
      id: 'nvme-mi-sensor',
      shortName: 'NVMe-MI & LEDs',
      name: 'NVMe-MI Telemetry, SPI Boot Flash & Status LEDs',
      category: 'Out-of-Band Management',
      interface: 'SMBus / I3C · MCTP · SPI NOR · LEDs',
      tempC: 45,
      specs: [
        { label: 'Boot Storage', value: '64 Mb Dual-Image SPI NOR' },
        { label: 'Thermal IC', value: '±0.5°C SMBus/I3C Sensor' },
        { label: 'OOB Protocol', value: 'NVMe-MI 1.2 over MCTP' },
        { label: 'Front Bezel', value: 'Green Activity · Amber Fault' }
      ],
      role: 'Provides dual-bank immutable firmware boot storage, independent board-level digital temperature telemetry readable by the server BMC even when PCIe is powered down, and front-bezel light-pipe status indicators for datacenter serviceability.',
      validationNotes: [
        'Validates NVMe-MI VPD (Vital Product Data) FRU EEPROM reads and MCTP health polling from a server BMC while host PCIe stays in PERST#.',
        'Tests A/B firmware slot atomic activation and corrupted-image fallback from the dual-copy SPI NOR boot flash.',
        'Verifies SFF-TA-1009 / UBM LED blink patterns for Drive Locate, Activity, Rebuild, and PLP/Thermal Fault states.'
      ],
      cameraFocus: { pos: [8.2, 3.2, 4.6], target: [4.75, 0.72, 1.75] }
    }
  ];

  var CAMERA_PRESETS = {
    iso: {
      label: 'Iso Hero',
      pos: [7.6, 8.6, 12.2],
      target: [-0.15, 0.62, 0.15]
    },
    top: {
      label: 'Top PCB',
      pos: [0.0, 15.2, 0.65],
      target: [0.0, 0.55, 0.0]
    },
    pcie: {
      label: 'PCIe Connector',
      pos: [-9.2, 3.8, 5.4],
      target: [-4.5, 0.62, 0.0]
    },
    nand: {
      label: 'NAND Die Stack',
      pos: [6.7, 3.4, 5.7],
      target: [3.48, 0.75, 2.08]
    },
    plp: {
      label: 'PLP & Power',
      pos: [-6.4, 4.8, 7.4],
      target: [-3.0, 0.72, 1.15]
    },
    side: {
      label: 'Exploded Side',
      pos: [3.2, 4.2, 16.5],
      target: [-0.1, 1.05, 0.0]
    }
  };

  var SIM_BANNERS = {
    inspect: '',
    read: '4KB Random Read Flow · Host PCIe Gen5/6 SQ → Controller FTL → LPDDR5 L2P Lookup → 8-Ch ONFI 5.2 Parallel Read → LDPC ECC + AES-XTS → PCIe DMA (~70 µs)',
    plp: 'PLP Sudden Power-Loss Flush · 12V Host Rail Lost → 6× Tantalum Holdup Bank Discharging (85 ms) → PMIC Sustain → DRAM Dirty Write Cache Flushing to NAND',
    thermal: 'Thermal Telemetry Map (25W Sustained Workload · 200 LFM) · Controller Tj 78°C · PMIC 66°C · TIM 61°C · DRAM 57°C · NAND 48°C · PLP Bank 41°C'
  };

  // Thermal color mapper (40°C blue -> 55°C teal/green -> 68°C amber -> 80°C crimson)
  function getThermalHex(tempC) {
    var t = Math.max(40, Math.min(80, tempC));
    var norm = (t - 40) / 40; // 0..1
    var stops = [
      { p: 0.00, r: 37,  g: 99,  b: 235 }, // 40°C Cobalt Blue
      { p: 0.35, r: 13,  g: 148, b: 136 }, // 54°C Teal-Green
      { p: 0.68, r: 245, g: 158, b: 11  }, // 67°C Amber
      { p: 1.00, r: 220, g: 38,  b: 38  }  // 80°C Crimson
    ];
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i], b = stops[i + 1];
      if (norm >= a.p && norm <= b.p) {
        var f = (norm - a.p) / (b.p - a.p);
        var r = Math.round(a.r + (b.r - a.r) * f);
        var g = Math.round(a.g + (b.g - a.g) * f);
        var bl = Math.round(a.b + (b.b - a.b) * f);
        return (r << 16) | (g << 8) | bl;
      }
    }
    return 0xdc2626;
  }

  global.SSD_COMPONENTS = SSD_COMPONENTS;
  global.SSD_COMPONENTS_BY_ID = {};
  for (var idx = 0; idx < SSD_COMPONENTS.length; idx++) {
    global.SSD_COMPONENTS_BY_ID[SSD_COMPONENTS[idx].id] = SSD_COMPONENTS[idx];
  }
  global.SSD_CAMERA_PRESETS = CAMERA_PRESETS;
  global.SSD_SIM_BANNERS = SIM_BANNERS;
  global.getThermalHex = getThermalHex;
})(window);
