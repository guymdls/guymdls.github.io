/* =====================================================================
   HARDWARE DIAGRAMS — "how it works" block diagrams & dataflow figures
   for the 10 physical hardware entities in the Computing Architecture Atlas.
   Schema: CONTRACTS.md §3. Rendered by js/diagram-engine.js.
   Design grid 1000 × 560; y >= 46 and y + h <= 548 preserves title band.
   Classic script (no ES modules) — works over file:// and http://.
   ===================================================================== */
(function () {
  'use strict';
  var D = window.ATLAS_DIAGRAMS = window.ATLAS_DIAGRAMS || {};

  var BLUE   = '#2563EB',
      INDIGO = '#4F46E5',
      VIOLET = '#7C3AED',
      TEAL   = '#0D9488',
      CYAN   = '#0284C7',
      GREEN  = '#059669',
      AMBER  = '#D97706',
      ORANGE = '#EA580C',
      RED    = '#DC2626',
      SLATE  = '#475569';

  /* ------------------------------------------------------------------
     1. ocp-rack — Open Rack v3 power, cooling, fabric & OOB flows
     ------------------------------------------------------------------ */
  D['ocp-rack'] = {
    title: 'Open Rack v3 (ORv3) — Power, Liquid, Fabric & Control Flows',
    subtitle: '21-inch OpenU chassis · 48V busbar · blind-mate UQD cooling · 51.2T ToR',
    groups: [
      { id: 'pwr',  label: 'Power',   labelSide: 'left', x: 20, y: 48,  w: 960, h: 112, color: AMBER },
      { id: 'cool', label: 'Cooling', labelSide: 'left', x: 20, y: 176, w: 960, h: 112, color: CYAN },
      { id: 'data', label: 'Fabric',  labelSide: 'left', x: 20, y: 304, w: 960, h: 112, color: BLUE },
      { id: 'ctrl', label: 'Control', labelSide: 'left', x: 20, y: 432, w: 960, h: 112, color: VIOLET }
    ],
    nodes: [
      { id: 'ac',        label: '3-Phase AC Grid',      sub: '415–480V AC facility feed',      x: 56,  y: 68,  w: 164, h: 72, color: SLATE },
      { id: 'shelf',     label: 'Power Shelf + 48V BBU',sub: '33 kW rectifiers · 97.5% eff',   x: 288, y: 68,  w: 204, h: 72, color: AMBER },
      { id: 'busbar',    label: '48V Rear Busbar',      sub: '50V DC copper · 2,400 A',        x: 564, y: 68,  w: 176, h: 72, color: AMBER },
      { id: 'vrm',       label: 'Sled Hot-Swap VRMs',   sub: 'Blind-mate clip → 0.85V',        x: 804, y: 68,  w: 156, h: 72, color: AMBER },

      { id: 'cdu',       label: 'Facility CDU',         sub: 'Pumps + heat exchanger',         x: 56,  y: 196, w: 164, h: 72, color: CYAN },
      { id: 'supply',    label: 'Blue Supply Manifold', sub: '32–35°C chilled coolant',        x: 288, y: 196, w: 196, h: 72, color: CYAN },
      { id: 'coldplate', label: 'UQD Cold Plates',      sub: 'Blind-mate GPU/CPU loops',       x: 552, y: 196, w: 196, h: 72, color: TEAL },
      { id: 'ret',       label: 'Red Return Manifold',  sub: '~45–55°C warm return',           x: 808, y: 196, w: 152, h: 72, color: RED },

      { id: 'spine',     label: 'Cluster Spine',        sub: '800G optical leaf-spine',        x: 56,  y: 324, w: 164, h: 72, color: SLATE },
      { id: 'tor',       label: '51.2T ToR Switch',     sub: '64× 800G RoCEv2 / IB',           x: 288, y: 324, w: 196, h: 72, color: BLUE },
      { id: 'nic',       label: 'OCP NIC 3.0 Sleds',    sub: 'Front 400G/800G scale-out',      x: 556, y: 324, w: 184, h: 72, color: BLUE },
      { id: 'nvlink',    label: 'NVLink Backplane',     sub: '1.8 TB/s rack scale-up',         x: 800, y: 324, w: 160, h: 72, color: INDIGO },

      { id: 'rm',        label: 'ORv3 Rack Manager',    sub: 'OOB switch · power & therm cap', x: 140, y: 452, w: 260, h: 72, color: VIOLET },
      { id: 'dcscm',     label: 'DC-SCM 2.0 (OpenBMC)', sub: 'Redfish API + RoT per sled',     x: 540, y: 452, w: 280, h: 72, color: VIOLET }
    ],
    edges: [
      { id: 'e-ac-sh',   from: 'ac',        to: 'shelf',     label: 'AC',      color: AMBER },
      { id: 'e-sh-bus',  from: 'shelf',     to: 'busbar',    label: '50V DC',  color: AMBER },
      { id: 'e-bus-vrm', from: 'busbar',    to: 'vrm',       label: '48V',     color: AMBER },

      { id: 'e-cdu-sup', from: 'cdu',       to: 'supply',    label: '35°C',    color: CYAN },
      { id: 'e-sup-cp',  from: 'supply',    to: 'coldplate', label: 'UQD',     color: CYAN },
      { id: 'e-cp-ret',  from: 'coldplate', to: 'ret',       label: '~50°C',   color: RED },
      { id: 'e-ret-cdu', from: 'ret',       to: 'cdu',       label: 'closed coolant loop', color: RED, style: 'dashed',
        fromSide: 'bottom', toSide: 'bottom', via: [[884, 282], [138, 282]] },

      { id: 'e-sp-tor',  from: 'spine',     to: 'tor',       label: '800G',    color: BLUE,   bidir: true },
      { id: 'e-tor-nic', from: 'tor',       to: 'nic',       label: 'RoCEv2',  color: BLUE,   bidir: true },
      { id: 'e-nic-nvl', from: 'nic',       to: 'nvlink',    label: 'Sleds',   color: INDIGO, bidir: true },

      { id: 'e-rm-scm',  from: 'rm',        to: 'dcscm',     label: 'Redfish HTTPS', color: VIOLET, bidir: true },
      { id: 'e-scm-vrm', from: 'dcscm',     to: 'vrm',       color: VIOLET, style: 'dashed',
        fromSide: 'right', toSide: 'right', via: [[972, 488], [972, 104]] }
    ],
    steps: [
      { title: 'Overview',
        text: 'Open Rack v3 disaggregates power, liquid cooling, high-radix networking, and out-of-band management into four standardized rack-scale planes so compute sleds slide in from the cold aisle with zero rear cable clutter.',
        nodes: [], edges: [] },
      { title: '48V DC power delivery & BBU ride-through',
        text: 'Shared Power Shelves rectify 3-phase 480V AC to 50V DC at 97.5% efficiency, backed by 48V Li-ion BBU trays. Rear vertical copper busbars feed blind-mate clips on every sled VRM up to 132 kW+ per rack.',
        nodes: ['ac', 'shelf', 'busbar', 'vrm'], edges: ['e-ac-sh', 'e-sh-bus', 'e-bus-vrm'] },
      { title: 'Blind-mate direct liquid cooling loop',
        text: 'A Coolant Distribution Unit (CDU) pumps 32–35°C fluid up the blue supply manifold through drip-free Universal Quick Disconnects (UQDs) into CPU/GPU cold plates, returning ~50°C fluid down the red manifold.',
        nodes: ['cdu', 'supply', 'coldplate', 'ret'], edges: ['e-cdu-sup', 'e-sup-cp', 'e-cp-ret', 'e-ret-cdu'] },
      { title: 'Scale-out Ethernet/IB & scale-up NVLink fabrics',
        text: 'Front-serviceable OCP NIC 3.0 ports wire 400G/800G RoCEv2 or InfiniBand up to the 51.2 Tbps Top-of-Rack switch and cluster spine, while rear blind-mate cartridges link GPUs across a 1.8 TB/s NVLink backplane.',
        nodes: ['spine', 'tor', 'nic', 'nvlink'], edges: ['e-sp-tor', 'e-tor-nic', 'e-nic-nvl'] },
      { title: 'Out-of-band Redfish control & telemetry',
        text: 'The ORv3 Rack Manager polls every sled’s DC-SCM 2.0 OpenBMC card and power shelf over a dedicated management network via DMTF Redfish, enforcing rack-level power caps and leak/thermal protection.',
        nodes: ['rm', 'dcscm', 'vrm'], edges: ['e-rm-scm', 'e-scm-vrm'] },
      { title: 'Tool-less cold-aisle hot-swap serviceability',
        text: 'When a technician pulls a faulted GPU sled from the front, its 48V busbar clip, UQD liquid valves, and backplane cartridges disengage cleanly while neighboring sleds continue distributed training uninterrupted.',
        nodes: ['busbar', 'vrm', 'coldplate', 'nic', 'dcscm'], edges: ['e-bus-vrm', 'e-sup-cp', 'e-tor-nic'] }
    ]
  };

  /* ------------------------------------------------------------------
     2. server-motherboard — Dual-socket DC-MHS HPM system topology
     ------------------------------------------------------------------ */
  D['server-motherboard'] = {
    title: 'Dual-Socket Server Motherboard (DC-MHS HPM) Topology',
    subtitle: 'UPI / xGMI coherent sockets · 24-ch DDR5 · PCIe 6.0 / CXL 3.1 · DC-SCM 2.0',
    groups: [
      { id: 'hpm', label: 'DC-MHS Host Processor Mainboard (HPM)', x: 20,  y: 50,  w: 744, h: 326, color: BLUE },
      { id: 'oob', label: 'Power & Modular Control',              x: 780, y: 50,  w: 200, h: 326, color: VIOLET },
      { id: 'io',  label: 'Expansion', labelSide: 'left',         x: 20,  y: 414, w: 960, h: 124, color: ORANGE }
    ],
    nodes: [
      { id: 'dimm0',  label: '12× DDR5 RDIMMs',       sub: 'Socket 0 · 6,400 MT/s',          x: 36,  y: 88,  w: 128, h: 94,  color: TEAL,   shape: 'stack' },
      { id: 'cpu0',   label: 'CPU Socket 0',          sub: '12-ch IMC · 80L PCIe 6/CXL',     x: 198, y: 88,  w: 152, h: 102, color: BLUE,   shape: 'chip' },
      { id: 'cpu1',   label: 'CPU Socket 1',          sub: '12-ch IMC · 80L PCIe 6/CXL',     x: 442, y: 88,  w: 152, h: 102, color: BLUE,   shape: 'chip' },
      { id: 'dimm1',  label: '12× DDR5 RDIMMs',       sub: 'Socket 1 · 6,400 MT/s',          x: 620, y: 88,  w: 128, h: 94,  color: TEAL,   shape: 'stack' },

      { id: 'sw',     label: 'PCIe 6.0 / CXL Fabric', sub: 'Retimers + crossbar + MCIO',     x: 120, y: 260, w: 340, h: 92,  color: ORANGE,
        fields: ['OAM x16', 'MCIO NVMe', 'NIC x16', 'CXL 3.1'] },
      { id: 'pch',    label: 'Host CPLD & BIOS SPI',  sub: 'Power seq · eSPI · POST mux',    x: 520, y: 266, w: 224, h: 84,  color: VIOLET },

      { id: 'vrm',    label: 'Multi-Phase VRMs',      sub: '48V → 1.8V / 0.85V @ 600A',      x: 796, y: 88,  w: 168, h: 102, color: AMBER },
      { id: 'dcscm',  label: 'DC-SCM 2.0 Card',       sub: 'AST2600 BMC + PFR RoT',          x: 796, y: 262, w: 168, h: 92,  color: VIOLET },

      { id: 'gpu',    label: '8-GPU OAM / SXM Tray',  sub: 'UBB baseboard · PCIe Gen6 x16',  x: 52,  y: 438, w: 204, h: 84,  color: CYAN },
      { id: 'nvme',   label: 'E3.S NVMe Backplane',   sub: '16× hot-swap PCIe x4 bays',      x: 280, y: 438, w: 208, h: 84,  color: RED },
      { id: 'ocpnic', label: 'OCP NIC 3.0 Mezzanine', sub: '400G/800G SmartNIC / DPU',       x: 512, y: 438, w: 208, h: 84,  color: BLUE },
      { id: 'cxl',    label: 'CXL 3.1 Memory Pool',   sub: 'Type-3 coherent DDR5 pool',      x: 744, y: 438, w: 220, h: 84,  color: TEAL }
    ],
    edges: [
      { id: 'e-d0',     from: 'dimm0', to: 'cpu0',   color: TEAL,   bidir: true },
      { id: 'e-d1',     from: 'cpu1',  to: 'dimm1',  color: TEAL,   bidir: true },
      { id: 'e-upi',    from: 'cpu0',  to: 'cpu1',    label: 'UPI/xGMI',    color: BLUE,   bidir: true },

      { id: 'e-c0-sw',  from: 'cpu0',  to: 'sw',     label: 'PCIe 6 / CXL',color: ORANGE, bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.5, toAt: 0.453 },
      { id: 'e-c1-sw',  from: 'cpu1',  to: 'sw',     label: 'Root Ports',  color: ORANGE, bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.25, toAt: 0.9, via: [[480, 225], [426, 225]] },
      { id: 'e-c1-pch', from: 'cpu1',  to: 'pch',    label: 'eSPI',        color: VIOLET, bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.78, toAt: 0.2, via: [[561, 228], [565, 228]] },

      { id: 'e-vrm-c1', from: 'vrm',   to: 'cpu1',   label: '0.85V Core Rail', color: AMBER, style: 'dashed',
        fromSide: 'left', toSide: 'top', fromAt: 0.2, via: [[772, 108], [772, 64], [518, 64]] },
      { id: 'e-pmbus',  from: 'dcscm', to: 'vrm',    label: 'PMBus',       color: VIOLET, style: 'dashed',
        fromSide: 'top', toSide: 'bottom' },
      { id: 'e-ltpi',   from: 'pch',   to: 'dcscm',  label: 'LTPI',        color: VIOLET, bidir: true },

      { id: 'e-sw-gpu', from: 'sw',    to: 'gpu',    color: CYAN,   bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.15, toAt: 0.5, via: [[171, 386], [154, 386]] },
      { id: 'e-sw-nvm', from: 'sw',    to: 'nvme',   color: RED,    bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.45, toAt: 0.5, via: [[273, 398], [384, 398]] },
      { id: 'e-sw-nic', from: 'sw',    to: 'ocpnic', color: BLUE,   bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.7,  toAt: 0.5, via: [[358, 392], [616, 392]] },
      { id: 'e-sw-cxl', from: 'sw',    to: 'cxl',    label: 'CXL.mem',     color: TEAL,   bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.9,  toAt: 0.5, via: [[426, 386], [854, 386]] }
    ],
    steps: [
      { title: 'Overview',
        text: 'A DC-MHS Host Processor Mainboard ties dual coherent CPU sockets, 24 DDR5 memory channels, 160+ PCIe 6.0 / CXL 3.1 lanes, multi-phase VRMs, and a modular DC-SCM management card onto one low-loss PCB.',
        nodes: [], edges: [] },
      { title: 'Dual-socket NUMA coherence & 24-channel DDR5',
        text: 'CPU 0 and CPU 1 maintain hardware cache coherence across 3–4 x16 UPI 2.0 or xGMI3 links (32–36 GT/s), while each socket drives 12 independent DDR5 RDIMM channels for >1.2 TB/s of aggregate memory bandwidth.',
        nodes: ['dimm0', 'cpu0', 'cpu1', 'dimm1'], edges: ['e-d0', 'e-upi', 'e-d1'] },
      { title: 'PCIe 6.0 & CXL 3.1 Root Complex fan-out',
        text: 'High-speed PAM4 Root Ports traverse low-loss Megtron traces, PAM4 retimers, and MCIO cables into a non-blocking PCIe 6.0 / CXL 3.1 switch fabric exposing peer-to-peer DMA and coherent memory expansion.',
        nodes: ['cpu0', 'cpu1', 'sw'], edges: ['e-c0-sw', 'e-c1-sw'] },
      { title: 'Accelerators, E3.S NVMe, OCP NIC & CXL pools',
        text: 'Downstream switch ports feed an 8-GPU OAM/SXM Universal Baseboard, a 16-drive E3.S NVMe backplane, front-panel 400G/800G OCP NIC 3.0 cages, and Type-3 CXL.mem DDR5 expanders.',
        nodes: ['sw', 'gpu', 'nvme', 'ocpnic', 'cxl'], edges: ['e-sw-gpu', 'e-sw-nvm', 'e-sw-nic', 'e-sw-cxl'] },
      { title: '48V multi-phase VRMs & high-current power rails',
        text: 'Digital multi-phase DrMOS voltage regulators step 48V/12V input down to tightly regulated 1.8V and ~0.85V rails delivering >600 A per socket with microsecond load-line transient response.',
        nodes: ['vrm', 'cpu1', 'dcscm'], edges: ['e-vrm-c1', 'e-pmbus'] },
      { title: 'eSPI & LTPI out-of-band control via DC-SCM 2.0',
        text: 'Platform sideband signals (eSPI, UART, I2C, GPIOs) funnel into the Host CPLD and serialize over LVDS Tunneling Protocol (LTPI) across the 168-pin DC-SCI connector to the pluggable DC-SCM 2.0 card.',
        nodes: ['cpu1', 'pch', 'dcscm'], edges: ['e-c1-pch', 'e-ltpi'] }
    ]
  };

  /* ------------------------------------------------------------------
     3. bmc-ocp-dcscm — Out-of-band management & PFR RoT flow
     ------------------------------------------------------------------ */
  D['bmc-ocp-dcscm'] = {
    title: 'OCP DC-SCM 2.0 & OpenBMC Out-of-Band Control Flow',
    subtitle: 'Redfish REST → AST2600 OpenBMC → LTPI / DC-SCI → Host CPLD + PFR RoT',
    groups: [
      { id: 'scm', label: 'OCP DC-SCM 2.0 Card (Standby AUX Rail)', x: 212, y: 52, w: 404, h: 488, color: VIOLET },
      { id: 'hpm', label: 'Host Mainboard (HPM)',                   x: 656, y: 52, w: 324, h: 488, color: BLUE }
    ],
    nodes: [
      { id: 'orch',     label: 'Fleet Orchestrator',    sub: 'Automated OOB fleet CLI',        x: 28,  y: 68,  w: 160, h: 74,  color: SLATE },
      { id: 'rj45',     label: 'Dedicated 1GbE RJ45',   sub: 'Mgmt VLAN · mTLS / HTTPS',       x: 28,  y: 204, w: 160, h: 74,  color: BLUE },

      { id: 'bmcweb',   label: 'OpenBMC (bmcweb)',      sub: 'Redfish JSON + KVM HTML5',       x: 228, y: 84,  w: 184, h: 84,  color: VIOLET },
      { id: 'dbus',     label: 'AST2600 BMC SoC',       sub: 'ARM Linux · D-Bus · MCTP',       x: 228, y: 198, w: 184, h: 96,  color: VIOLET, shape: 'chip',
        fields: ['D-Bus', 'PID', 'PLDM'] },
      { id: 'ltpi',     label: 'SCM CPLD (LTPI)',       sub: 'LVDS tunnel serializer',         x: 440, y: 188, w: 160, h: 112, color: INDIGO,
        fieldsDir: 'col', fields: ['GPIO / I2C', 'UART / eSPI'] },
      { id: 'rot',      label: 'Hardware RoT (PFR)',    sub: 'NIST 800-193 SPI filter',        x: 228, y: 342, w: 184, h: 82,  color: GREEN,  shape: 'chip' },
      { id: 'flash',    label: 'BMC & UEFI SPI NOR',    sub: 'Signed dual-image flash',        x: 440, y: 342, w: 152, h: 74,  color: TEAL,   shape: 'stack' },

      { id: 'hcpld',    label: 'Host CPLD',             sub: 'LTPI de-serializer',             x: 676, y: 198, w: 120, h: 96,  color: INDIGO },
      { id: 'pwrseq',   label: 'Power Sequence',        sub: 'VR_EN · PSON · CPU_RST#',        x: 820, y: 84,  w: 144, h: 76,  color: AMBER },
      { id: 'fans',     label: 'Fan PWM & Tach',        sub: 'Thermal PID loop',               x: 820, y: 184, w: 144, h: 76,  color: CYAN },
      { id: 'pmbus',    label: 'VRM & Temp I3C',        sub: 'PMBus current & diodes',         x: 820, y: 284, w: 144, h: 76,  color: TEAL },
      { id: 'kvm',      label: 'Host UART / KVM',       sub: 'SOL · POST · eSPI host',         x: 820, y: 384, w: 144, h: 82,  color: BLUE }
    ],
    edges: [
      { id: 'e-or-rj',  from: 'orch',   to: 'rj45',   label: 'HTTPS',   color: BLUE,   bidir: true },
      { id: 'e-rj-web', from: 'rj45',   to: 'bmcweb', color: VIOLET,    bidir: true,
        fromSide: 'right', toSide: 'left', via: [[202, 241], [202, 126]] },
      { id: 'e-web-db', from: 'bmcweb', to: 'dbus',   color: VIOLET,    bidir: true },
      { id: 'e-db-lt',  from: 'dbus',   to: 'ltpi',   color: INDIGO,    bidir: true },
      { id: 'e-db-rot', from: 'dbus',   to: 'rot',    label: 'attest',  color: GREEN,  bidir: true },
      { id: 'e-rot-fl', from: 'rot',    to: 'flash',  color: GREEN,     bidir: true },

      { id: 'e-dcsci',  from: 'ltpi',   to: 'hcpld',  label: 'DC-SCI',  color: INDIGO, bidir: true },
      { id: 'e-hc-pwr', from: 'hcpld',  to: 'pwrseq', color: AMBER,
        fromSide: 'top', toSide: 'left', via: [[736, 122], [820, 122]] },
      { id: 'e-hc-fan', from: 'hcpld',  to: 'fans',   color: CYAN,      bidir: true },
      { id: 'e-hc-pm',  from: 'hcpld',  to: 'pmbus',  color: TEAL,      bidir: true,
        fromSide: 'bottom', toSide: 'left', via: [[760, 322], [820, 322]] },
      { id: 'e-hc-kvm', from: 'hcpld',  to: 'kvm',    color: BLUE,      bidir: true,
        fromSide: 'bottom', toSide: 'left', via: [[716, 425], [820, 425]] },

      { id: 'e-pfr-uefi', from: 'rot',  to: 'kvm',    label: 'Verified UEFI SPI', color: GREEN, style: 'dashed',
        fromSide: 'bottom', toSide: 'bottom', via: [[320, 504], [892, 504]] }
    ],
    notes: [
      { x: 24, y: 316, w: 168, text: 'Runs on always-on standby rails: full telemetry & recovery even if host CPUs hang or power off.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'OCP DC-SCM 2.0 isolates the BMC SoC, OpenBMC software stack, and Hardware Root of Trust onto a reusable module that manages any compliant server motherboard across a standardized 168-pin DC-SCI interface.',
        nodes: [], edges: [] },
      { title: 'Hardware RoT PFR flash verification before boot',
        text: 'At standby power-on, the NIST 800-193 Platform Firmware Resilience (PFR) Root of Trust intercepts SPI flash, cryptographically verifying both OpenBMC and host UEFI images before releasing reset.',
        nodes: ['rot', 'flash', 'dbus', 'kvm'], edges: ['e-rot-fl', 'e-db-rot', 'e-pfr-uefi'] },
      { title: 'Authenticated DMTF Redfish API request',
        text: 'Fleet automation connects over the isolated 1GbE management VLAN via mTLS/HTTPS to OpenBMC’s bmcweb daemon (/redfish/v1/Systems, /Chassis, /TelemetryService).',
        nodes: ['orch', 'rj45', 'bmcweb'], edges: ['e-or-rj', 'e-rj-web'], notes: [0] },
      { title: 'OpenBMC D-Bus microservices on AST2600',
        text: 'Inside the ARM BMC SoC, bmcweb translates Redfish calls into Linux D-Bus transactions handled by phosphor-state-manager, phosphor-pid-control, and MCTP/PLDM telemetry daemons.',
        nodes: ['bmcweb', 'dbus'], edges: ['e-web-db'] },
      { title: 'LTPI serialized tunnel across DC-SCI',
        text: 'Rather than routing hundreds of slow wires across the connector, the SCM CPLD time-multiplexes GPIOs, I2C/SMBus, UART, and eSPI onto high-speed LVDS pairs (LTPI) into the Host CPLD.',
        nodes: ['dbus', 'ltpi', 'hcpld'], edges: ['e-db-lt', 'e-dcsci'] },
      { title: 'Board power sequencing, PID cooling & KVM',
        text: 'The Host CPLD fans sideband channels out to sequence VRM rails and CPU_RESET#, drive closed-loop fan PWM from PMBus/I3C thermal sensors, and stream BIOS POST / Serial-over-LAN KVM consoles.',
        nodes: ['hcpld', 'pwrseq', 'fans', 'pmbus', 'kvm'], edges: ['e-hc-pwr', 'e-hc-fan', 'e-hc-pm', 'e-hc-kvm'] }
    ]
  };

  /* ------------------------------------------------------------------
     4. nic-dpu-fabric — Scale-up NVLink vs scale-out DPU & GPUDirect
     ------------------------------------------------------------------ */
  D['nic-dpu-fabric'] = {
    title: 'Dual AI Fabric — Scale-Up NVLink vs Scale-Out DPU',
    subtitle: '1.8 TB/s coherent domain · 800G RoCEv2 / IB · zero-copy GPUDirect RDMA',
    groups: [
      { id: 'scaleup', label: 'Scale-Up Domain (1.8 TB/s)',              x: 20,  y: 52,  w: 308, h: 254, color: CYAN },
      { id: 'host',    label: 'Host Complex (Bypassed on RDMA)',         x: 20,  y: 328, w: 308, h: 212, color: SLATE, dashed: true },
      { id: 'dpu',     label: 'SmartNIC / DPU (OCP NIC 3.0)',            x: 572, y: 162, w: 216, h: 378, color: BLUE }
    ],
    nodes: [
      { id: 'nvsw',   label: 'NVLink 5 / UALink Switch', sub: 'All-to-all crossbar · 1.8 TB/s', x: 36,  y: 82,  w: 276, h: 72,  color: CYAN },
      { id: 'gpus',   label: '8× AI GPUs',               sub: 'Tensor Cores + NVLink PHY',      x: 36,  y: 202, w: 140, h: 82,  color: CYAN,   shape: 'stack' },
      { id: 'hbm',    label: 'GPU HBM3E',                sub: 'PCIe BAR1 mapped',               x: 204, y: 202, w: 108, h: 82,  color: TEAL,   shape: 'cyl' },

      { id: 'cpu',    label: 'Host CPU Complex',         sub: '0% data-path copy load',         x: 36,  y: 358, w: 148, h: 74,  color: SLATE,  shape: 'chip' },
      { id: 'ddr',    label: 'Host DDR5 DRAM',           sub: 'No bounce-buffer copy',          x: 36,  y: 456, w: 148, h: 66,  color: SLATE },

      { id: 'pciesw', label: 'PCIe 6.0 Switch',          sub: 'P2P BAR routing · x16',          x: 388, y: 200, w: 120, h: 86,  color: ORANGE },

      { id: 'rdma',   label: 'RDMA DMA Engine',          sub: 'RoCEv2 / UEC zero-copy',         x: 592, y: 200, w: 176, h: 86,  color: GREEN },
      { id: 'crypto', label: 'Inline Crypto & MAC',      sub: 'Line-rate IPsec/TLS/MACsec',     x: 592, y: 310, w: 176, h: 80,  color: VIOLET },
      { id: 'arm',    label: 'DPU ARM & OVS Offload',    sub: 'SDN switch, NVMe-oF, VirtIO',    x: 592, y: 414, w: 176, h: 108, color: BLUE,
        fields: ['ARMv9', 'OVS', 'VirtIO'] },

      { id: 'tor',    label: '800G RoCEv2 ToR',          sub: 'IB / Ethernet · PFC & ECN',      x: 828, y: 296, w: 148, h: 88,  color: BLUE },
      { id: 'remote', label: 'Remote GPU Pods',          sub: '100K+ XPU spine fabric',         x: 828, y: 432, w: 140, h: 82,  color: CYAN,   shape: 'stack' }
    ],
    edges: [
      { id: 'e-up',     from: 'gpus',   to: 'nvsw',   label: '1.8 TB/s',   color: CYAN,   bidir: true,
        fromSide: 'top', toSide: 'bottom', fromAt: 0.5, toAt: 0.25 },
      { id: 'e-ghbm',   from: 'gpus',   to: 'hbm',    color: TEAL,         bidir: true },

      { id: 'e-p2p1',   from: 'hbm',    to: 'pciesw', label: 'P2P DMA',    color: GREEN,  bidir: true, width: 2.3 },
      { id: 'e-p2p2',   from: 'pciesw', to: 'rdma',   label: 'GPUDirect',  color: GREEN,  bidir: true, width: 2.3 },

      { id: 'e-rd-cr',  from: 'rdma',   to: 'crypto', color: GREEN,        bidir: true },
      { id: 'e-arm-cr', from: 'arm',    to: 'crypto', color: BLUE,         style: 'dashed' },
      { id: 'e-cr-tor', from: 'crypto', to: 'tor',    label: '800G',       color: BLUE,   bidir: true },
      { id: 'e-tor-rm', from: 'tor',    to: 'remote', label: 'RoCEv2 / IB',color: BLUE,   bidir: true },

      { id: 'e-cpu-sw', from: 'cpu',    to: 'pciesw', label: 'doorbells only', color: SLATE, style: 'dashed',
        fromSide: 'right', toSide: 'bottom', via: [[448, 395]] },
      { id: 'e-cpu-dd', from: 'cpu',    to: 'ddr',    color: SLATE,        style: 'dashed', bidir: true },
      { id: 'e-sw-arm', from: 'pciesw', to: 'arm',    label: 'VirtIO',     color: BLUE,   style: 'dashed',
        fromSide: 'bottom', toSide: 'left', via: [[484, 468], [592, 468]] }
    ],
    notes: [
      { x: 356, y: 66, w: 396, text: 'GPUDirect RDMA streams gradient buckets straight between GPU HBM3E and the 800G DPU over PCIe P2P, completely bypassing Host CPU and DDR5 RAM.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'AI infrastructure pairs a coherent intra-rack Scale-Up fabric (NVLink/UALink) for tensor-parallel collectives with an 800G Scale-Out RDMA fabric driven by offload DPUs for cluster-wide synchronization.',
        nodes: [], edges: [] },
      { title: 'Scale-Up domain: 1.8 TB/s NVLink / UALink',
        text: 'Within a node or 72-GPU rack, GPUs access each other’s HBM3E directly via load/store semantics across NVLink 5 or UALink switches at 1.8 TB/s per GPU and ~1.4 µs latency.',
        nodes: ['gpus', 'hbm', 'nvsw'], edges: ['e-up', 'e-ghbm'] },
      { title: 'Zero-copy GPUDirect RDMA bypasses Host CPU & DDR5',
        text: 'For cross-rack gradients, the DPU RDMA engine DMAs directly from GPU HBM3E BAR1 across the PCIe 6.0 switch—eliminating host DDR5 bounce buffers and leaving the Host CPU at 0% copy overhead.',
        nodes: ['hbm', 'pciesw', 'rdma', 'cpu', 'ddr'], edges: ['e-p2p1', 'e-p2p2', 'e-cpu-sw'], notes: [0] },
      { title: 'Inline DPU crypto, OVS & infrastructure offload',
        text: 'Embedded ARMv9 cores and hardware pipelines on the SmartNIC/DPU offload Open vSwitch (OVS) SDN tables, VirtIO/NVMe-oF storage emulation, and line-rate AES-GCM IPsec/TLS/MACsec encryption.',
        nodes: ['rdma', 'crypto', 'arm', 'pciesw'], edges: ['e-rd-cr', 'e-arm-cr', 'e-sw-arm'] },
      { title: '800G RoCEv2 / InfiniBand scale-out transport',
        text: 'Encrypted RDMA_WRITE frames traverse 400G/800G optical transceivers into the Top-of-Rack and leaf-spine fabric, using ECN/PFC or Ultra Ethernet congestion control across 100,000+ GPUs.',
        nodes: ['rdma', 'crypto', 'tor', 'remote'], edges: ['e-rd-cr', 'e-cr-tor', 'e-tor-rm'] },
      { title: 'Concurrent All-Reduce + All-to-All overlap',
        text: 'During distributed training, intra-node Tensor Parallelism saturates NVLink switches while Data/Pipeline Parallelism overlaps simultaneously over GPUDirect RDMA and 800G ToR links.',
        nodes: ['gpus', 'nvsw', 'hbm', 'pciesw', 'rdma', 'tor'], edges: ['e-up', 'e-ghbm', 'e-p2p1', 'e-p2p2', 'e-cr-tor'] }
    ]
  };

  /* ------------------------------------------------------------------
     5. cpu-internals — Out-of-order core & disaggregated chiplet path
     ------------------------------------------------------------------ */
  D['cpu-internals'] = {
    title: 'CPU Internals — Superscalar Out-of-Order Core & Chiplet Mesh',
    subtitle: '2–3 nm CCD pipeline (Fetch → ROB → AVX-512/AMX) + UCIe Central I/O Die',
    groups: [
      { id: 'core', label: 'Superscalar Out-of-Order Core (2–3 nm CCD)', x: 20,  y: 52,  w: 696, h: 332, color: BLUE },
      { id: 'ccd',  label: 'Cache Hierarchy & Coherent Mesh', labelSide: 'right', x: 20, y: 404, w: 696, h: 136, color: TEAL },
      { id: 'iod',  label: 'Central I/O Die (IOD)',                      x: 740, y: 52,  w: 240, h: 488, color: ORANGE }
    ],
    nodes: [
      { id: 'bpu',    label: 'Branch Predictor',          sub: 'TAGE + BTB PC steer',            x: 38,  y: 84,  w: 144, h: 76,  color: BLUE },
      { id: 'icache', label: 'L1-I & µop Cache',          sub: '32–64 KB + µop stream',          x: 206, y: 84,  w: 152, h: 76,  color: BLUE },
      { id: 'decode', label: '6–8-Wide Decode',           sub: 'ISA bytes → fused µops',         x: 382, y: 84,  w: 136, h: 76,  color: BLUE },
      { id: 'rob',    label: 'Rename & ROB',              sub: 'RAT + 576-entry ROB',            x: 542, y: 84,  w: 156, h: 76,  color: INDIGO },

      { id: 'sched',  label: 'Out-of-Order Schedulers',   sub: 'Dynamic operand-ready wakeup',   x: 220, y: 186, w: 478, h: 66,  color: INDIGO },

      { id: 'l1d',    label: 'L1-D Cache',                sub: '48 KB · 4 cyc + dTLB',           x: 38,  y: 282, w: 144, h: 84,  color: TEAL },
      { id: 'lsu',    label: 'AGU / Load-Store',          sub: 'LDQ/STQ · 32 LFBs',              x: 206, y: 282, w: 148, h: 84,  color: BLUE },
      { id: 'alu',    label: 'Integer ALUs',              sub: '4–6× scalar + branch',           x: 378, y: 282, w: 144, h: 84,  color: BLUE },
      { id: 'vec',    label: 'AVX-512 & AMX',             sub: '512b FMA + BF16/INT8',           x: 546, y: 282, w: 152, h: 84,  color: GREEN },

      { id: 'l2',     label: 'Private L2 Cache',          sub: '1–2 MB SRAM · ~12–14 cyc',       x: 38,  y: 436, w: 184, h: 84,  color: TEAL },
      { id: 'l3',     label: 'Shared CCD L3 Slice',       sub: '32–64 MB/CCD LLC slice',         x: 268, y: 436, w: 196, h: 84,  color: TEAL },
      { id: 'mesh',   label: 'Coherent Mesh / IF',        sub: 'MOESI / MESIF directory',        x: 510, y: 436, w: 188, h: 84,  color: TEAL },

      { id: 'imc',    label: 'I/O Die: DDR5 IMC',         sub: '12-ch memory controllers',       x: 760, y: 148, w: 200, h: 124, color: ORANGE, shape: 'chip',
        fields: ['Ch 0–5', 'Ch 6–11', 'ECC'] },
      { id: 'io',     label: 'I/O Die: PCIe & CXL',       sub: 'UCIe D2D + Root Complex',        x: 760, y: 376, w: 200, h: 144, color: ORANGE, shape: 'chip',
        fieldsDir: 'col', fields: [{ label: 'PCIe 6.0', note: '128L' }, { label: 'CXL 3.1', note: '.mem' }] }
    ],
    edges: [
      { id: 'e-bp-ic', from: 'bpu',    to: 'icache', color: BLUE },
      { id: 'e-ic-dc', from: 'icache', to: 'decode', color: BLUE },
      { id: 'e-dc-rb', from: 'decode', to: 'rob',    color: INDIGO },
      { id: 'e-rb-sc', from: 'rob',    to: 'sched',  color: INDIGO },

      { id: 'e-sc-ls', from: 'sched',  to: 'lsu',    color: BLUE },
      { id: 'e-sc-al', from: 'sched',  to: 'alu',    color: BLUE },
      { id: 'e-sc-vc', from: 'sched',  to: 'vec',    color: GREEN },

      { id: 'e-ls-l1', from: 'lsu',    to: 'l1d',    color: TEAL,   bidir: true },
      { id: 'e-l1-l2', from: 'l1d',    to: 'l2',     label: 'miss / fill', color: TEAL, bidir: true },
      { id: 'e-l2-l3', from: 'l2',     to: 'l3',     color: TEAL,   bidir: true },
      { id: 'e-l3-ms', from: 'l3',     to: 'mesh',   color: TEAL,   bidir: true },

      { id: 'e-ms-io', from: 'mesh',   to: 'io',     label: 'UCIe',  color: ORANGE, bidir: true },
      { id: 'e-io-mc', from: 'io',     to: 'imc',    label: 'IOD fabric', color: ORANGE, bidir: true }
    ],
    notes: [
      { x: 38, y: 186, w: 162, text: '500+ in-flight µops hide ~80 ns DRAM misses via speculative OoO execution.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'Server CPUs pair deeply speculative 2–3 nm Out-of-Order Core Complex Dies (CCDs) with a central I/O Die over dense die-to-die fabrics, scaling to 192+ coherent cores without reticle-limit yield loss.',
        nodes: [], edges: [] },
      { title: 'Speculative front-end: predict, fetch & decode',
        text: 'The TAGE Branch Predictor steers instruction fetch ahead of branches. Hot loops stream straight from the decoded µop cache (>80% hit rate), while cold paths cross the 6–8-wide instruction decoders.',
        nodes: ['bpu', 'icache', 'decode'], edges: ['e-bp-ic', 'e-ic-dc'] },
      { title: 'Register rename, ROB allocation & scheduling',
        text: 'The Register Alias Table eliminates false WAR/WAW register hazards onto physical registers, allocating 576+ µops in the Reorder Buffer (ROB) for out-of-order dispatch as soon as operands are ready.',
        nodes: ['decode', 'rob', 'sched'], edges: ['e-dc-rb', 'e-rb-sc'], notes: [0] },
      { title: 'Parallel scalar, AGU/LSU & AVX-512 / AMX ports',
        text: 'Distributed schedulers fire up to 8–12 µops per cycle across integer ALUs, 512-bit AVX-512/SVE2 vector FMAs, BF16/INT8 AMX matrix tile engines, and dual/triple Load-Store Address Generation Units.',
        nodes: ['sched', 'lsu', 'alu', 'vec'], edges: ['e-sc-ls', 'e-sc-al', 'e-sc-vc'] },
      { title: 'L1-D → L2 → shared L3 slice & coherent mesh',
        text: 'Loads translate via L1 dTLB in parallel with 4-cycle L1-D lookup; misses cascade through private 1–2 MB L2 and shared CCD L3 slices wired across a MOESI/MESIF coherent directory mesh.',
        nodes: ['lsu', 'l1d', 'l2', 'l3', 'mesh'], edges: ['e-ls-l1', 'e-l1-l2', 'e-l2-l3', 'e-l3-ms'] },
      { title: 'Disaggregated Central I/O Die (DDR5 & PCIe/CXL)',
        text: 'LLC misses and I/O transactions cross low-energy UCIe / Infinity Fabric links into the Central I/O Die, which houses 12-channel DDR5 memory controllers and 128+ PCIe 6.0 / CXL 3.1 lanes.',
        nodes: ['mesh', 'io', 'imc'], edges: ['e-ms-io', 'e-io-mc'] }
    ]
  };

  /* ------------------------------------------------------------------
     6. gpu-internals — SIMT + Tensor hierarchy & CoWoS memory spine
     ------------------------------------------------------------------ */
  D['gpu-internals'] = {
    title: 'GPU Internals — SIMT SMs, Tensor Cores & HBM3E',
    subtitle: 'GigaThread → GPCs → SMs (Warp, Tensor, TMA) → L2 spine → CoWoS HBM3E',
    groups: [
      { id: 'front', label: 'Host & Chip Dispatch',                                x: 20,  y: 52,  w: 224, h: 312, color: BLUE },
      { id: 'sm',    label: 'Streaming Multiprocessor (SM) · ×132–192 per GPU',   x: 268, y: 52,  w: 468, h: 312, color: CYAN },
      { id: 'io',    label: 'Scale-Up & DMA Edge',                                 x: 760, y: 52,  w: 220, h: 312, color: INDIGO },
      { id: 'mem',   label: '2.5D CoWoS Interposer · L2 Spine & HBM3E', labelSide: 'right', x: 20, y: 388, w: 960, h: 152, color: TEAL }
    ],
    nodes: [
      { id: 'pcie',   label: 'PCIe 6.0 Host I/F',       sub: 'User doorbells & queue rings',   x: 36,  y: 80,  w: 192, h: 68,  color: SLATE },
      { id: 'cp',     label: 'GigaThread Engine',       sub: 'Hardware Command Processor',     x: 36,  y: 172, w: 192, h: 68,  color: BLUE },
      { id: 'gpc',    label: '8–12× GPC Clusters',      sub: 'Thread-block work distributor',  x: 36,  y: 264, w: 184, h: 74,  color: BLUE,   shape: 'stack' },

      { id: 'warp',   label: '4× Warp Schedulers',      sub: '32-thread SIMT · 0-cyc swap',    x: 288, y: 86,  w: 200, h: 76,  color: CYAN },
      { id: 'rf',     label: '256 KB Register File',    sub: '65,536× 32-bit SRAM regs',       x: 516, y: 86,  w: 200, h: 76,  color: TEAL },
      { id: 'cuda',   label: 'CUDA / SIMT Cores',       sub: 'FP32 · INT32 · SFU pipelines',   x: 288, y: 186, w: 200, h: 70,  color: CYAN },
      { id: 'tensor', label: 'FP8/BF16 Tensor Cores',   sub: 'Systolic MMA matrix tiles',      x: 516, y: 186, w: 200, h: 70,  color: GREEN },
      { id: 'smem',   label: 'Shared Mem / L1 + TMA',   sub: '228 KB SRAM + async tensor DMA', x: 288, y: 278, w: 428, h: 68,  color: TEAL },

      { id: 'nvlink', label: '18× NVLink 5 Ports',      sub: '1.8 TB/s coherent scale-up',     x: 780, y: 86,  w: 180, h: 112, color: INDIGO,
        fieldsDir: 'col', fields: [{ label: 'TX/RX', note: '900 GB/s' }, { label: 'P2P', note: 'Load/Store' }] },
      { id: 'ce',     label: 'Async Copy Engines',      sub: 'HBM ↔ NVLink / PCIe DMA',        x: 780, y: 234, w: 180, h: 104, color: INDIGO },

      { id: 'l2',     label: 'Shared L2 Cache Spine',   sub: '64–128 MB crossbar · atomics',   x: 220, y: 432, w: 312, h: 88,  color: TEAL },
      { id: 'mc',     label: 'HBM3E Controllers',       sub: '8,192-bit CoWoS PHY',            x: 570, y: 432, w: 180, h: 88,  color: TEAL,   shape: 'chip' },
      { id: 'hbm',    label: '6–8× HBM3E Stacks',       sub: '192–288 GB · 8–10 TB/s',         x: 788, y: 432, w: 168, h: 80,  color: GREEN,  shape: 'stack' }
    ],
    edges: [
      { id: 'e-pc-cp', from: 'pcie',   to: 'cp',     color: SLATE },
      { id: 'e-cp-gp', from: 'cp',     to: 'gpc',    color: BLUE },
      { id: 'e-gp-wp', from: 'gpc',    to: 'warp',   color: CYAN,
        fromSide: 'right', toSide: 'left', via: [[256, 305], [256, 124]] },

      { id: 'e-wp-rf', from: 'warp',   to: 'rf',     color: CYAN,   bidir: true },
      { id: 'e-wp-cu', from: 'warp',   to: 'cuda',   color: CYAN },
      { id: 'e-rf-tn', from: 'rf',     to: 'tensor', color: GREEN },
      { id: 'e-cu-sm', from: 'cuda',   to: 'smem',   color: TEAL,   bidir: true },
      { id: 'e-tn-sm', from: 'tensor', to: 'smem',   color: GREEN,  bidir: true },

      { id: 'e-sm-l2', from: 'smem',   to: 'l2',     label: 'TMA bulk tiles', color: TEAL, bidir: true },
      { id: 'e-nv-ce', from: 'nvlink', to: 'ce',     color: INDIGO, bidir: true },
      { id: 'e-ce-l2', from: 'ce',     to: 'l2',     color: INDIGO, bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.5, toAt: 0.88, via: [[870, 374], [495, 374]] },

      { id: 'e-l2-mc', from: 'l2',     to: 'mc',     color: TEAL,   bidir: true },
      { id: 'e-mc-hb', from: 'mc',     to: 'hbm',    color: GREEN,  bidir: true }
    ],
    notes: [
      { x: 36, y: 432, w: 164, text: 'Zero-cycle warp switching + TMA prefetch hide ~100 ns HBM latency across >200K threads.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'An AI GPU trades single-thread branch speculation for 132–192+ Streaming Multiprocessors (SMs), multi-petaFLOPS Tensor Cores, and an 8,192-bit HBM3E CoWoS memory spine.',
        nodes: [], edges: [] },
      { title: 'Kernel doorbell & GigaThread work distribution',
        text: 'User-space CUDA/ROCm runtimes ring a PCIe 6.0 MMIO doorbell; the GigaThread Command Processor slices the grid into Cooperative Thread Arrays (CTAs) across 8–12 Graphics/Compute Processing Clusters (GPCs).',
        nodes: ['pcie', 'cp', 'gpc'], edges: ['e-pc-cp', 'e-cp-gp'] },
      { title: 'SIMT Warp Schedulers & 256 KB Register File',
        text: 'Inside each SM, four Warp Schedulers manage up to 64 resident 32-thread warps inside a 256 KB SRAM Register File, swapping stalled warps in zero clock cycles to keep pipelines busy.',
        nodes: ['gpc', 'warp', 'rf'], edges: ['e-gp-wp', 'e-wp-rf'], notes: [0] },
      { title: 'CUDA SIMT lanes & FP8 / BF16 Tensor Cores',
        text: 'Scalar/vector warps execute on FP32/INT32 CUDA cores while AI matrix warps issue warp-group MMA instructions into systolic FP4/FP8/BF16 Tensor Cores delivering 2–5+ PFLOPS per chip.',
        nodes: ['warp', 'rf', 'cuda', 'tensor'], edges: ['e-wp-cu', 'e-rf-tn'] },
      { title: 'Shared Memory scratchpad & TMA async copy',
        text: 'The hardware Tensor Memory Accelerator (TMA) asynchronously prefetches multi-dimensional Q/K/V or weight tiles into 228 KB of Shared Memory so Tensor Cores reuse operands on-chip.',
        nodes: ['cuda', 'tensor', 'smem', 'l2'], edges: ['e-cu-sm', 'e-tn-sm', 'e-sm-l2'] },
      { title: 'Shared L2 spine, HBM3E stacks & NVLink 5',
        text: 'A 64–128 MB partitioned L2 crossbar coalesces traffic across 8,192 interposer wires to 6–8 HBM3E stacks (8–10 TB/s) while Async Copy Engines stream peer tensors over 1.8 TB/s NVLink 5.',
        nodes: ['l2', 'mc', 'hbm', 'ce', 'nvlink'], edges: ['e-l2-mc', 'e-mc-hb', 'e-ce-l2', 'e-nv-ce'] }
    ]
  };

  /* ------------------------------------------------------------------
     7. hbm-stack — 3D-stacked DRAM, TSVs, Base Die & CoWoS interposer
     ------------------------------------------------------------------ */
  D['hbm-stack'] = {
    title: 'HBM3E / HBM4 — 3D-Stacked DRAM, TSVs & 2.5D Interposer',
    subtitle: '1024b / 2048b CoWoS bus · Logic Base Die · 16 channels / 32 pseudo-channels',
    groups: [
      { id: 'gpu',  label: 'Accelerator Compute Die',            x: 24,  y: 180, w: 244, h: 216, color: BLUE },
      { id: 'cube', label: '3D HBM Stack (8-Hi to 16-Hi)',       x: 304, y: 52,  w: 312, h: 344, color: TEAL },
      { id: 'arch', label: 'Internal Channel & Bank Parallelism',x: 648, y: 52,  w: 332, h: 488, color: GREEN }
    ],
    nodes: [
      { id: 'gpusoc', label: 'GPU L2 & Tensor Cores',      sub: 'Memory-bandwidth bound math',    x: 40,  y: 212, w: 212, h: 72,  color: BLUE },
      { id: 'gpumc',  label: 'GPU HBM Controller',         sub: 'DFI + wide CoWoS PHY',           x: 40,  y: 308, w: 212, h: 76,  color: BLUE,   shape: 'chip' },

      { id: 'interp', label: '2.5D Silicon Interposer',    sub: 'CoWoS RDL · 1024b / 2048b wires',x: 40,  y: 432, w: 560, h: 92,  color: CYAN,
        fields: ['Sub-µm Cu RDL', '~3.5 pJ/bit', 'Micro-Bumps'] },

      { id: 'base',   label: 'Custom Logic Base Die',      sub: 'PHY · BIST · TSV routing',       x: 324, y: 304, w: 272, h: 80,  color: TEAL,   shape: 'chip' },
      { id: 'tsv',    label: 'Copper TSVs & µBumps',       sub: 'Thousands of vertical pillars',  x: 324, y: 196, w: 272, h: 78,  color: AMBER },
      { id: 'dies',   label: '12–16× DRAM Core Dies',      sub: '~30 µm thinned · 36–64 GB',      x: 324, y: 84,  w: 264, h: 80,  color: TEAL,   shape: 'stack' },

      { id: 'ch',     label: '16 Independent Channels',    sub: '64b/ch HBM3E · 32 ch HBM4',      x: 672, y: 84,  w: 284, h: 84,  color: GREEN },
      { id: 'pc',     label: '32 Pseudo-Channels (PC)',    sub: '32-bit semi-independent buses',  x: 672, y: 196, w: 284, h: 88,  color: GREEN,
        fields: ['PC0 32b', 'PC1 32b', 'BL8 = 32B'] },
      { id: 'banks',  label: 'Bank Groups & 1T1C Arrays',  sub: '16–32 banks/PC · per-bank REF',  x: 672, y: 312, w: 284, h: 88,  color: TEAL },
      { id: 'ecc',    label: 'On-Die ECC & Burst Read',    sub: '1.2–2.0 TB/s/stack @ 9.6 Gbps',  x: 672, y: 428, w: 284, h: 88,  color: GREEN }
    ],
    edges: [
      { id: 'e-gs-mc', from: 'gpusoc', to: 'gpumc',  color: BLUE,   bidir: true },
      { id: 'e-mc-in', from: 'gpumc',  to: 'interp', label: '1024–2048b', color: CYAN, bidir: true,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.5, toAt: 0.189 },
      { id: 'e-in-bs', from: 'interp', to: 'base',   label: 'µBumps',     color: CYAN, bidir: true,
        fromSide: 'top', toSide: 'bottom', fromAt: 0.75, toAt: 0.5 },

      { id: 'e-bs-ts', from: 'base',   to: 'tsv',    color: AMBER,  bidir: true },
      { id: 'e-ts-di', from: 'tsv',    to: 'dies',   color: TEAL,   bidir: true },

      { id: 'e-di-ch', from: 'dies',   to: 'ch',     label: 'slice', color: GREEN, bidir: true },
      { id: 'e-ch-pc', from: 'ch',     to: 'pc',     color: GREEN },
      { id: 'e-pc-bk', from: 'pc',     to: 'banks',  color: TEAL,   bidir: true },
      { id: 'e-bk-ec', from: 'banks',  to: 'ecc',    color: GREEN },
      { id: 'e-ec-bs', from: 'ecc',    to: 'base',   color: GREEN,
        fromSide: 'left', toSide: 'right', via: [[624, 472], [624, 344]] }
    ],
    notes: [
      { x: 24, y: 58, w: 244, text: '8 stacks × 1.2–2.0 TB/s = 9.6–16 TB/s package bandwidth at ~1/3 the pJ/bit of GDDR.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'HBM achieves massive memory bandwidth at low power by replacing long PCB traces with a 2.5D silicon interposer and stacking 8–16 thinned DRAM dies vertically via Through-Silicon Vias (TSVs).',
        nodes: [], edges: [] },
      { title: 'GPU Memory Controller → 2.5D Silicon Interposer',
        text: 'The GPU’s HBM controller drives 1,024 ultra-short sub-micron redistribution wires per HBM3E stack (2,048 in HBM4) across a passive CoWoS silicon interposer just millimeters to the stack edge.',
        nodes: ['gpusoc', 'gpumc', 'interp'], edges: ['e-gs-mc', 'e-mc-in'], notes: [0] },
      { title: 'Custom foundry Logic Base Die',
        text: 'Micro-bumps enter the bottom Logic Base Die (built on a fast CMOS logic node), which terminates the wide interposer PHY, runs Built-In Self-Test (BIST), remaps spare TSVs, and schedules refresh.',
        nodes: ['interp', 'base'], edges: ['e-in-bs'] },
      { title: 'Vertical Copper TSVs & ~30 µm DRAM Core Dies',
        text: 'Thousands of microscopic copper Through-Silicon Vias and micro-bumps (or direct hybrid Cu-Cu bonds) carry command, address, and data signals straight up through 12 to 16 thinned DRAM core dies.',
        nodes: ['base', 'tsv', 'dies'], edges: ['e-bs-ts', 'e-ts-di'] },
      { title: '16 Independent Channels & 32 Pseudo-Channels',
        text: 'Rather than acting as one monolithic bus, the stack is sliced into 16 independent 64-bit channels (32 channels in HBM4), each split into two 32-bit Pseudo-Channels executing independent 32-byte bursts.',
        nodes: ['dies', 'ch', 'pc'], edges: ['e-di-ch', 'e-ch-pc'] },
      { title: 'Bank parallelism & 1.2–2.0 TB/s burst return',
        text: 'Deep bank groups with fine-grained single-bank refresh feed On-Die ECC and return 256-bit prefetches down the TSVs through the Base Die and interposer at 1.2–2.0+ TB/s per stack.',
        nodes: ['pc', 'banks', 'ecc', 'base', 'interp', 'gpumc'], edges: ['e-pc-bk', 'e-bk-ec', 'e-ec-bs', 'e-in-bs', 'e-mc-in'] }
    ]
  };

  /* ------------------------------------------------------------------
     8. dram-dimm — DDR5 RDIMM architecture & 1T1C access cycle
     ------------------------------------------------------------------ */
  D['dram-dimm'] = {
    title: 'DDR5 RDIMM & 1T1C Bank Access Cycle (ACT → READ → PRE)',
    subtitle: 'Dual 32b+ECC sub-channels · RCD + PMIC · destructive 1T1C sense & restore',
    groups: [
      { id: 'dimm', label: 'DDR5 RDIMM Module (288-Pin)',            x: 212, y: 52, w: 248, h: 488, color: TEAL },
      { id: 'bank', label: 'Inside One DRAM Bank · 1T1C Cycle',      x: 508, y: 52, w: 472, h: 488, color: BLUE }
    ],
    nodes: [
      { id: 'imc',    label: 'CPU DDR5 IMC',            sub: 'Channel scheduler + ECC',        x: 24,  y: 174, w: 156, h: 92,  color: BLUE,   shape: 'chip' },

      { id: 'pmic',   label: 'On-DIMM PMIC',            sub: '12V → regulated 1.1V VDD',       x: 228, y: 84,  w: 212, h: 74,  color: AMBER },
      { id: 'rcd',    label: 'RCD Clock/Cmd Buffer',    sub: 'Re-drives CA & CK to ranks',     x: 228, y: 184, w: 212, h: 76,  color: INDIGO },
      { id: 'subch',  label: 'Dual 32b+ECC Channels',   sub: '2× independent 40-bit buses',    x: 228, y: 286, w: 212, h: 94,  color: TEAL,
        fields: ['Sub-Ch A 40b', 'Sub-Ch B 40b'] },
      { id: 'die',    label: 'DDR5 DRAM Dies',          sub: '32 banks (8 BG) + On-Die ECC',   x: 228, y: 412, w: 204, h: 96,  color: TEAL,   shape: 'stack' },

      { id: 'bg',     label: 'Bank Group Mux',          sub: 'Selects 1 of 8 BG (4 banks)',    x: 528, y: 88,  w: 192, h: 78,  color: BLUE },
      { id: 'rowdec', label: 'Row Decoder (ACT)',       sub: 'Drives wordline · tRCD ~14ns',   x: 760, y: 88,  w: 196, h: 78,  color: AMBER },
      { id: 'array',  label: '1T1C Cell Matrix',        sub: 'Access FET + ~15 fF capacitor',  x: 760, y: 218, w: 196, h: 96,  color: TEAL,
        fields: ['WL → FET', 'Bitline ΔV'] },
      { id: 'sense',  label: 'Sense Amps (Row Buf)',    sub: 'Latches 1 KB row + restores Q',  x: 760, y: 366, w: 196, h: 86,  color: GREEN },
      { id: 'colmux', label: 'Column Mux & I/O',        sub: 'READ tCL ~14ns · BL16 = 64B',    x: 528, y: 366, w: 192, h: 86,  color: GREEN },
      { id: 'pre',    label: 'Precharge & REFsb',       sub: 'Bitlines VDD/2 (tRP) · 32ms',    x: 528, y: 218, w: 192, h: 96,  color: VIOLET }
    ],
    edges: [
      { id: 'e-mc-rc', from: 'imc',    to: 'rcd',    label: 'CA',               color: INDIGO },
      { id: 'e-mc-sc', from: 'imc',    to: 'subch',  label: 'DQ 64b+ECC',       color: TEAL,   bidir: true,
        fromSide: 'bottom', toSide: 'left', via: [[102, 333], [228, 333]] },
      { id: 'e-pm-rc', from: 'pmic',   to: 'rcd',    color: AMBER, style: 'dashed' },
      { id: 'e-sc-di', from: 'subch',  to: 'die',    color: TEAL,  bidir: true },

      { id: 'e-rc-bg', from: 'rcd',    to: 'bg',     color: INDIGO,
        fromSide: 'right', toSide: 'left', via: [[484, 210], [484, 127]] },
      { id: 'e-bg-rw', from: 'bg',     to: 'rowdec', color: AMBER },
      { id: 'e-rw-ar', from: 'rowdec', to: 'array',  label: 'ACT (tRCD)',       color: AMBER },
      { id: 'e-ar-sa', from: 'array',  to: 'sense',  label: 'charge / restore', color: GREEN,  bidir: true },
      { id: 'e-sa-cm', from: 'sense',  to: 'colmux', color: GREEN },
      { id: 'e-cm-di', from: 'colmux', to: 'die',    label: 'BL16',             color: GREEN,  bidir: true },

      { id: 'e-cm-pr', from: 'colmux', to: 'pre',    label: 'close row',        color: VIOLET, style: 'dashed' },
      { id: 'e-pr-ar', from: 'pre',    to: 'array',  color: VIOLET, style: 'dashed' }
    ],
    notes: [
      { x: 24, y: 392, w: 168, text: 'Reading a 1T1C cell drains its ~15 fF capacitor; Sense Amps immediately drive full VDD/0V back to restore the bit.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'A DDR5 RDIMM splits the classical 64-bit DIMM into two independent 32-bit (+8-bit ECC) sub-channels with on-module power regulation, feeding 32 internal 1T1C capacitor banks per rank.',
        nodes: [], edges: [] },
      { title: 'Sub-channel split, RCD command buffer & PMIC',
        text: 'The CPU Integrated Memory Controller sends commands to the Registering Clock Driver (RCD) while an on-DIMM PMIC converts 12V to clean 1.1V VDD locally, cutting motherboard voltage droop.',
        nodes: ['imc', 'pmic', 'rcd', 'subch', 'die'], edges: ['e-mc-rc', 'e-pm-rc', 'e-mc-sc', 'e-sc-di'] },
      { title: 'ACTIVATE (tRCD): open wordline in target bank',
        text: 'An ACTIVATE command selects one of 8 Bank Groups and raises a single Row Decoder wordline, turning on ~8,192 access transistors across that 1 KB row of 1T1C cells.',
        nodes: ['rcd', 'bg', 'rowdec', 'array'], edges: ['e-rc-bg', 'e-bg-rw', 'e-rw-ar'] },
      { title: 'Destructive charge-sharing & Sense Amplification',
        text: 'Each tiny ~15 fF cell capacitor dumps its charge onto its bitline, creating a few-millivolt swing. Cross-coupled Sense Amplifiers latch the full 1 KB Row Buffer in tRCD (~14 ns) and restore cell charge.',
        nodes: ['array', 'sense'], edges: ['e-ar-sa'], notes: [0] },
      { title: 'READ (tCL): Column Mux & BL16 64-byte burst',
        text: 'A READ command indexes the open Row Buffer via the Column Mux (CAS Latency ~14 ns); On-Die ECC scrubs single-bit errors and clocks a 16-beat × 32-bit = 64-byte cache line over Sub-Channel A or B.',
        nodes: ['sense', 'colmux', 'die', 'subch', 'imc'], edges: ['e-sa-cm', 'e-cm-di', 'e-sc-di', 'e-mc-sc'] },
      { title: 'PRECHARGE (tRP) & Same-Bank Refresh (REFsb)',
        text: 'Before opening another row in that bank, PRECHARGE equalizes bitlines back to VDD/2 (tRP ~14 ns). Every 32 ms, Same-Bank Refresh (REFsb) refreshes one bank per group while the other banks keep serving reads.',
        nodes: ['colmux', 'pre', 'array'], edges: ['e-cm-pr', 'e-pr-ar'] }
    ]
  };

  /* ------------------------------------------------------------------
     9. hbf-stack — High Bandwidth Flash tier between HBM & NVMe eSSD
     ------------------------------------------------------------------ */
  D['hbf-stack'] = {
    title: 'HBF (High Bandwidth Flash) — 3D-Stacked NAND AI Memory Tier',
    subtitle: 'HBM3E hot tier ↔ UCIe ↔ HBF Base Die + TSVs + 16-Hi CBA NAND ↔ NVMe eSSD',
    groups: [
      { id: 'xpu', label: 'AI Accelerator Package (Hot Tier)',                   x: 20,  y: 52, w: 280, h: 488, color: BLUE },
      { id: 'hbf', label: '3D HBF Stack · Warm Non-Volatile AI Capacity Tier',   x: 340, y: 52, w: 424, h: 488, color: ORANGE },
      { id: 'ssd', label: 'Cold Block Storage',                                  x: 800, y: 52, w: 180, h: 488, color: RED, dashed: true }
    ],
    nodes: [
      { id: 'gpu',      label: 'AI Accelerator (GPU/XPU)',  sub: 'Tensor Cores + MoE router',      x: 40,  y: 92,  w: 240, h: 92,  color: BLUE,   shape: 'chip' },
      { id: 'hbm',      label: 'HBM3E (Hot Tier)',          sub: 'Activations & active KV-cache',  x: 40,  y: 236, w: 232, h: 96,  color: TEAL,   shape: 'stack' },
      { id: 'uciehost', label: 'Host UCIe / CXL Port',      sub: 'Die-to-die chiplet bridge',      x: 40,  y: 396, w: 240, h: 88,  color: INDIGO },

      { id: 'nand',     label: '16-Hi 3D CBA NAND Dies',    sub: 'Up to 512 GB/stack · 8–16× HBM', x: 364, y: 88,  w: 204, h: 92,  color: ORANGE, shape: 'stack' },
      { id: 'weights',  label: 'AI Read Payloads',          sub: 'Frozen & sparse tensors',        x: 596, y: 88,  w: 148, h: 132, color: AMBER,
        fieldsDir: 'col', fields: ['LLM Weights', 'MoE Experts', 'Cold KV'] },
      { id: 'tsv',      label: 'Vertical Copper TSVs',      sub: '128+ parallel NAND planes',      x: 364, y: 214, w: 204, h: 74,  color: AMBER },
      { id: 'seq',      label: 'Base Die Sequencer',        sub: 'Multi-plane read + wear mgmt',   x: 364, y: 312, w: 204, h: 66,  color: ORANGE },
      { id: 'ldpc',     label: 'LDPC ECC + SRAM',           sub: 'Page-sense staging buffer',      x: 596, y: 312, w: 148, h: 66,  color: TEAL },
      { id: 'uciehbf',  label: 'HBF Logic Base Die (UCIe)', sub: '0.4–3.0 TB/s burst read PHY',    x: 364, y: 406, w: 380, h: 84,  color: INDIGO, shape: 'chip' },

      { id: 'ckpt',     label: 'Model Checkpoints',         sub: 'Petabyte training corpus',       x: 814, y: 92,  w: 152, h: 92,  color: SLATE },
      { id: 'essd',     label: 'NVMe Gen5/6 SSD',           sub: '15–122 TB block flash',          x: 814, y: 240, w: 152, h: 104, color: RED,    shape: 'cyl' }
    ],
    edges: [
      { id: 'e-gp-hb', from: 'gpu',      to: 'hbm',      label: '8+ TB/s',       color: TEAL,   bidir: true },
      { id: 'e-hb-uh', from: 'hbm',      to: 'uciehost', label: 'expert stream', color: INDIGO, bidir: true },
      { id: 'e-ucie',  from: 'uciehost', to: 'uciehbf',  label: 'UCIe D2D',      color: INDIGO, bidir: true },

      { id: 'e-wt-nd', from: 'weights',  to: 'nand',     color: AMBER,  style: 'dashed' },
      { id: 'e-nd-ts', from: 'nand',     to: 'tsv',      color: ORANGE, bidir: true },
      { id: 'e-ts-sq', from: 'tsv',      to: 'seq',      color: ORANGE, bidir: true },
      { id: 'e-sq-ld', from: 'seq',      to: 'ldpc',     color: TEAL },
      { id: 'e-ld-ub', from: 'ldpc',     to: 'uciehbf',  color: TEAL,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.5, toAt: 0.805 },
      { id: 'e-ub-sq', from: 'uciehbf',  to: 'seq',      color: INDIGO, style: 'dashed',
        fromSide: 'top', toSide: 'bottom', fromAt: 0.268, toAt: 0.5 },

      { id: 'e-ck-sd', from: 'ckpt',     to: 'essd',     label: 'datasets',      color: RED,    bidir: true },
      { id: 'e-sd-hb', from: 'essd',     to: 'uciehbf',  label: 'PCIe preload',  color: RED,    style: 'dashed',
        fromSide: 'bottom', toSide: 'right', via: [[890, 448], [744, 448]] }
    ],
    steps: [
      { title: 'Overview',
        text: 'High Bandwidth Flash (HBF) inserts a co-packaged, TSV-stacked 3D NAND tier between volatile HBM3E and external NVMe SSDs—delivering 8×–16× HBM capacity at multi-TB/s read bandwidth.',
        nodes: [], edges: [] },
      { title: 'Hot vs Warm vs Cold AI memory partitioning',
        text: 'Write-heavy activations and recent KV-cache tokens stay in fast HBM3E (~100 ns), read-mostly trillion-parameter weights and MoE experts live in HBF (up to 512 GB/stack), and checkpoints reside on NVMe eSSD.',
        nodes: ['gpu', 'hbm', 'nand', 'weights', 'essd', 'ckpt'], edges: ['e-gp-hb', 'e-wt-nd', 'e-ck-sd'] },
      { title: '16-Hi 3D CBA NAND dies & vertical copper TSVs',
        text: 'Each HBF cube stacks up to 16 CMOS-Directly-Bonded-to-Array (CBA) 3D NAND dies pierced by thousands of copper TSVs, exposing 128+ independent flash planes simultaneously.',
        nodes: ['nand', 'weights', 'tsv'], edges: ['e-wt-nd', 'e-nd-ts'] },
      { title: 'HBF Logic Base Die sequencer, LDPC & SRAM buffer',
        text: 'When the MoE router requests cold experts, the HBF Base Die triggers massive parallel page reads (~20 µs sense), corrects errors in inline LDPC engines, and stages bursts in on-die SRAM.',
        nodes: ['uciehbf', 'seq', 'tsv', 'ldpc'], edges: ['e-ub-sq', 'e-ts-sq', 'e-sq-ld', 'e-ld-ub'] },
      { title: 'UCIe chiplet streaming into HBM3E & Tensor Cores',
        text: 'Staged weight tiles stream across the low-power UCIe die-to-die chiplet link at 0.4–3.0 TB/s directly into HBM3E and GPU Tensor Cores without bottlenecking host PCIe lanes.',
        nodes: ['ldpc', 'uciehbf', 'uciehost', 'hbm', 'gpu'], edges: ['e-ld-ub', 'e-ucie', 'e-hb-uh', 'e-gp-hb'] },
      { title: 'Bulk model preload from NVMe eSSD',
        text: 'Model deployments and infrequent weight updates preload sequentially from high-capacity NVMe Gen5/6 eSSDs into HBF, respecting flash write endurance while serving millions of fast inference reads.',
        nodes: ['ckpt', 'essd', 'uciehbf', 'seq', 'nand'], edges: ['e-ck-sd', 'e-sd-hb', 'e-ub-sq', 'e-ts-sq', 'e-nd-ts'] }
    ]
  };

  /* ------------------------------------------------------------------
     10. nvme-essd-onfi — Enterprise SSD & ONFI 5.2/6.0 I/O pipeline
     ------------------------------------------------------------------ */
  D['nvme-essd-onfi'] = {
    title: 'NVMe Enterprise SSD & ONFI 5.2 / 6.0 Internal I/O Pipeline',
    subtitle: 'PCIe Gen5/6 SQ/CQ → ARM FTL + DRAM L2P → Opal Crypto + LDPC + PLP → ONFI NAND',
    groups: [
      { id: 'host', label: 'Host CPU & RAM',                        x: 20,  y: 52, w: 184, h: 488, color: SLATE },
      { id: 'ctrl', label: 'Enterprise SSD Controller SoC & Board', x: 236, y: 52, w: 484, h: 488, color: RED },
      { id: 'nand', label: 'ONFI Bus & 3D NAND',                    x: 752, y: 52, w: 228, h: 488, color: ORANGE }
    ],
    nodes: [
      { id: 'sq',      label: 'Host SQ Rings',            sub: '64K lockless queue pairs',       x: 36,  y: 92,  w: 152, h: 92,  color: SLATE },
      { id: 'hostbuf', label: 'Host PRP / SGL RAM',       sub: '4 KB+ pinned DMA pages',         x: 36,  y: 244, w: 152, h: 84,  color: BLUE },
      { id: 'cq',      label: 'Host CQ & MSI-X',          sub: '16B CQE + per-core IRQ',         x: 36,  y: 392, w: 152, h: 92,  color: GREEN },

      { id: 'fe',      label: 'NVMe 2.1 Frontend',        sub: 'PCIe Gen5/6 x4 · SQE fetch',     x: 256, y: 92,  w: 196, h: 92,  color: RED },
      { id: 'ftl',     label: 'Multi-Core ARM + FTL',     sub: 'Wear-level · GC · ZNS/FDP',      x: 256, y: 236, w: 196, h: 96,  color: RED,    shape: 'chip' },
      { id: 'dma',     label: 'DMA Completion Engine',    sub: 'Payload DMA + CQE + MSI-X',      x: 256, y: 392, w: 196, h: 92,  color: GREEN },

      { id: 'l2p',     label: 'DRAM L2P Table',           sub: '1 GB/TB LBA → PPA lookup',       x: 496, y: 88,  w: 204, h: 78,  color: TEAL,   shape: 'cyl' },
      { id: 'plp',     label: 'PLP Write Buffer',         sub: 'Tantalum holdup capacitors',     x: 496, y: 192, w: 204, h: 78,  color: AMBER },
      { id: 'crypto',  label: 'TCG Opal AES-256-XTS',     sub: 'Inline SED media crypto',        x: 496, y: 296, w: 204, h: 78,  color: VIOLET },
      { id: 'ldpc',    label: 'Soft-Decision LDPC ECC',   sub: '4 KB codeword error engine',     x: 496, y: 400, w: 204, h: 84,  color: TEAL },

      { id: 'onfi',    label: '8–16× ONFI 5.2 / 6.0',     sub: '3600–4800 MT/s · also OFNI',     x: 772, y: 184, w: 188, h: 112, color: ORANGE,
        fields: ['NV-LPDDR4', 'SCA'] },
      { id: 'nand',    label: '3D TLC / QLC NAND',        sub: '200+ layers · multi-plane',      x: 772, y: 364, w: 180, h: 112, color: ORANGE, shape: 'stack' }
    ],
    edges: [
      { id: 'e-sq-fe', from: 'sq',     to: 'fe',      label: 'Doorbell', color: RED },
      { id: 'e-fe-ft', from: 'fe',     to: 'ftl',     label: '64B SQE',  color: RED },

      { id: 'e-ft-l2', from: 'ftl',    to: 'l2p',     color: TEAL,   bidir: true,
        fromSide: 'right', toSide: 'left', fromAt: 0.08, toAt: 0.6, via: [[474, 244], [474, 135]] },
      { id: 'e-ft-pl', from: 'ftl',    to: 'plp',     color: AMBER },
      { id: 'e-pl-cr', from: 'plp',    to: 'crypto',  color: VIOLET },
      { id: 'e-cr-ld', from: 'crypto', to: 'ldpc',    color: TEAL,   bidir: true },

      { id: 'e-ld-on', from: 'ldpc',   to: 'onfi',    label: '16ch',     color: ORANGE, bidir: true,
        fromSide: 'right', toSide: 'left', via: [[736, 442], [736, 240]] },
      { id: 'e-on-nd', from: 'onfi',   to: 'nand',    label: 'tR ~40 µs',color: ORANGE, bidir: true },

      { id: 'e-ld-dm', from: 'ldpc',   to: 'dma',     color: GREEN },
      { id: 'e-dm-hb', from: 'dma',    to: 'hostbuf', color: BLUE,   bidir: true,
        fromSide: 'left', toSide: 'right', fromAt: 0.25, toAt: 0.5, via: [[222, 415], [222, 286]] },
      { id: 'e-dm-cq', from: 'dma',    to: 'cq',      label: 'MSI-X',    color: GREEN }
    ],
    notes: [
      { x: 768, y: 82, w: 196, text: 'ONFI (Open NAND Flash Interface — occasionally transposed as OFNI) drives high-speed SCA & DFE channels.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'An NVMe Enterprise SSD bridges lockless PCIe Gen5/6 host queues to dozens of 3D NAND dies across an ARM Flash Translation Layer, DRAM L2P map, PLP write buffer, and 8–16 ONFI 5.2/6.0 channels.',
        nodes: [], edges: [] },
      { title: 'Host SQ doorbell & NVMe 2.1 command fetch',
        text: 'A CPU core writes a 64-byte Submission Queue Entry (SQE) in host RAM and rings the controller’s MMIO doorbell; the NVMe 2.1 Frontend DMAs the SQE over PCIe Gen5/6 x4 without locks.',
        nodes: ['sq', 'fe'], edges: ['e-sq-fe'] },
      { title: 'Multi-core FTL & DRAM L2P table translation',
        text: 'Embedded ARM cores run the Flash Translation Layer (FTL), consulting a gigabyte-scale DRAM Logical-to-Physical (L2P) table (~100 ns) to map the host LBA to an exact NAND Channel, Die, Plane, and Page.',
        nodes: ['fe', 'ftl', 'l2p'], edges: ['e-fe-ft', 'e-ft-l2'] },
      { title: 'PLP write buffer, TCG Opal crypto & LDPC ECC',
        text: 'Writes stage in a tantalum Power-Loss-Protected (PLP) buffer while hardware pipelines apply line-rate TCG Opal AES-256-XTS encryption/decryption and soft-decision LDPC error-correcting codes.',
        nodes: ['ftl', 'plp', 'crypto', 'ldpc'], edges: ['e-ft-pl', 'e-pl-cr', 'e-cr-ld'] },
      { title: '8–16 parallel ONFI 5.2 / 6.0 channels & 3D NAND',
        text: 'Commands and 4–16 KB pages stripe across 8–16 ONFI 5.2/6.0 channels (3,600–4,800 MT/s NV-LPDDR4 + SCA; also noted as OFNI) into 200+ layer 3D TLC/QLC NAND multi-plane arrays.',
        nodes: ['ldpc', 'onfi', 'nand'], edges: ['e-ld-on', 'e-on-nd'], notes: [0] },
      { title: 'Host PRP/SGL DMA & MSI-X completion',
        text: 'Once LDPC-decoded and decrypted, the DMA engine streams the 4 KB payload into host PRP/SGL memory, posts a 16-byte Completion Queue Entry (CQE), and fires a per-core MSI-X interrupt in ~50 µs.',
        nodes: ['ldpc', 'dma', 'hostbuf', 'cq'], edges: ['e-ld-dm', 'e-dm-hb', 'e-dm-cq'] }
    ]
  };

})();
