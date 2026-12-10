/* ============================================================================
 * Enterprise Server Platform — Host <-> NVMe eSSD & Out-of-Band NVMe-MI
 * 12 Individually Inspectable 3D Hardware Platform Assemblies
 * ========================================================================== */
(function (global) {
  'use strict';

  var SYSTEM_3D_COMPONENTS = [
    {
      num: 1,
      id: 'motherboard-pcb',
      shortName: 'Server Motherboard',
      name: 'Server Motherboard & Multi-Plane Signal PCB',
      category: 'Platform Interconnect',
      interface: '16-Layer Megtron-7 · OCP DC-MHS',
      domain: 'platform',
      domainLabel: '16-Layer Server PCB',
      specs: [
        { label: 'Stackup / Spec', value: '16-Layer HDI · OCP DC-MHS' },
        { label: 'Dielectric', value: 'Ultra-Low Loss Megtron-7' },
        { label: 'Impedance', value: '85Ω PCIe · 40Ω DDR5 · SMBus' },
        { label: 'Plane Isolation', value: 'Split 12V Main & 3.3Vaux' }
      ],
      role: 'Provides the physical and electrical backbone partitioning the server into strictly isolated high-speed In-Band PCIe/DDR5 planes, Out-of-Band NVMe-MI SMBus/I3C management traces, PCIe sideband control corridors, and physically separate 12V Main vs. 3.3Vaux Standby power pours.',
      validationNotes: [
        'TDR & VNA S-parameter channel budgets verify total root-to-drive insertion loss stays within PCIe Gen5 (<36 dB @ 16 GHz) and Gen6 (<32 dB @ 16 GHz PAM4) across motherboard + riser transitions.',
        'Strict ground-plane stitching and power-island separation prevent 12V VRM switching transients from coupling into high-speed PCIe lanes or 3.3Vaux SMBus/I3C management signals.',
        'Back-drilled differential vias and orthogonal layer routing isolate 6400 MT/s DDR5 channels from adjacent PCIe Gen5/6 SerDes pairs.'
      ],
      cameraFocus: { pos: [0.2, 20.5, 2.2], target: [0.0, 0.4, 0.0] }
    },
    {
      num: 2,
      id: 'host-cpu',
      shortName: 'Host CPU & PCIe RC',
      name: 'Host CPU Socket, PCIe Root Complex & IOMMU',
      category: 'Host Compute & Root I/O',
      interface: 'PCIe Gen5/6 RC · IOMMU · DDR5 IMC',
      domain: 'inband',
      domainLabel: 'In-Band Host Domain',
      specs: [
        { label: 'Root Complex', value: 'PCIe Gen5/6 · BAR0 MMIO' },
        { label: 'DMA Security', value: 'IOMMU / VT-d / AMD-Vi' },
        { label: 'Interrupts', value: 'APIC · MSI-X Per-Core Vecs' },
        { label: 'Memory Ctrl', value: '8-Ch DDR5-6400 Coherent IMC' }
      ],
      role: 'Executes the OS/hypervisor NVMe host driver—posting 64-byte Submission Queue Entries (SQEs) into host DDR5, ringing the eSSD BAR0 Doorbell register over PCIe MMIO, translating DMA virtual addresses via the IOMMU, and servicing lock-free per-core MSI-X completion interrupts.',
      validationNotes: [
        'Profiles PCIe posted MMIO doorbell write latency and MSI-X interrupt coalescing vs. io_uring / SPDK user-space polling to eliminate tail-latency spikes at 3M+ 4KB IOPS.',
        'Verifies IOMMU / DMA remapping page-table walks (ATS / PRI) and strict PCIe ACS isolation across SR-IOV NVMe Virtual Functions.',
        'Monitors PCIe Root Port AER (Advanced Error Reporting), DPC (Downstream Port Containment), and hot-plug surprise-removal recovery flows.'
      ],
      cameraFocus: { pos: [-7.4, 7.6, 4.4], target: [-3.75, 1.15, -1.65] }
    },
    {
      num: 3,
      id: 'ddr5-memory',
      shortName: 'DDR5 SQ/CQ & DMA',
      name: 'Host DDR5 DRAM DIMM Bank (SQ/CQ & DMA Buffers)',
      category: 'Host Coherent Memory',
      interface: '4× DDR5-6400 RDIMM · On-Die ECC',
      domain: 'inband',
      domainLabel: 'Host DMA & Queues',
      specs: [
        { label: 'NVMe Queues', value: 'Admin + I/O SQ / CQ Rings' },
        { label: 'Address Lists', value: '4KB PRP & SGL Descriptors' },
        { label: 'Data Buffers', value: 'DMA Read/Write I/O Pages' },
        { label: 'Bandwidth', value: 'DDR5-6400 · Dual 40b Sub-Ch' }
      ],
      role: 'Hosts the lock-free circular NVMe Submission Queue (SQ) and Completion Queue (CQ) rings, scatter-gather PRP/SGL descriptor pointers, and 4KB host data buffers that the eSSD bus-masters directly via PCIe DMA without CPU data copies.',
      validationNotes: [
        'NUMA locality validation ensures NVMe I/O queues and DMA buffers reside on the same CPU socket and DDR5 controller hosting the PCIe Root Port to avoid cross-socket UPI/xGMI hops.',
        'Verifies cache-line alignment (64B SQE / 16B CQE) and DDIO (Direct Data I/O) L3 cache injection behavior under heavy multi-queue 4KB random read saturation.',
        'Tests memory pressure and scatter-gather SGL/PRP page boundary crossing across 4KB, 16KB, and 128KB NVMe block transfers.'
      ],
      cameraFocus: { pos: [-6.8, 5.8, 8.6], target: [-3.75, 1.35, 2.05] }
    },
    {
      num: 4,
      id: 'pcie-switch-bus',
      shortName: 'PCIe Gen5/6 Switch',
      name: 'PCIe Gen5/6 Retimer / Switch & x4 Data Bus',
      category: 'In-Band Data Plane',
      interface: 'PCIe Gen5 32 GT/s · Gen6 64 GT/s PAM4',
      domain: 'inband',
      domainLabel: 'In-Band PCIe Plane',
      specs: [
        { label: 'Link Rate', value: '32 GT/s NRZ · 64 GT/s PAM4' },
        { label: 'Traffic Types', value: 'BAR0 MMIO · DMA TLP · MSI-X' },
        { label: 'Signal Integrity', value: 'Protocol-Aware Retimer / EQ' },
        { label: 'Coupling', value: '220 nF Inline AC-Cap Array' }
      ],
      role: 'Conditions, equalizes, and routes the high-speed x4 PCIe differential data bus between the CPU Root Complex and the U.2/EDSFF backplane—carrying BAR0 doorbell writes, SQE fetches, full-duplex DMA read/write Memory TLPs, and MSI-X interrupts at up to 28 GB/s.',
      validationNotes: [
        'Executes automated PCIe Lane Margining at the Receiver (LMR) across voltage and timing eyes on every Gen5/Gen6 lane before and after thermal soak.',
        'Validates PCIe LTSSM link equalization (Phase 0–3, Presets P0–P10) and Gen6 FLIT-mode FEC error counters across retimer + backplane hops.',
        'Captures PCIe protocol analyzer traces verifying strict TLP ordering rules between 4KB DMA payload writes and subsequent CQ completion writes + MSI-X.'
      ],
      cameraFocus: { pos: [0.65, 6.4, 5.8], target: [0.65, 0.95, -1.55] }
    },
    {
      num: 5,
      id: 'backplane-riser',
      shortName: 'U.2 / EDSFF Backplane',
      name: 'U.2 / EDSFF Riser & Dual-Interface Backplane Connector',
      category: 'Mechanical & Pin Isolation',
      interface: 'SFF-8639 (U.2) / SFF-TA-1002 (E3.S)',
      domain: 'platform',
      domainLabel: '3-Zone Mating Bay',
      specs: [
        { label: 'High-Speed Zone', value: 'PCIe x4 / 2×2 Diff Pins' },
        { label: 'Power Zone', value: '12V Main + 3.3Vaux + PRSNT#' },
        { label: 'OOB Zone', value: 'SMCLK · SMDAT · I3C · ALERT#' },
        { label: 'Hot-Plug', value: 'Staggered Pre-Charge Pins' }
      ],
      role: 'Vertical enterprise drive bay backplane that physically partitions the eSSD edge interface into three distinct electrical domains: high-speed PCIe data lanes, split 12V/3.3Vaux hot-plug power pins, and dedicated Out-of-Band NVMe-MI SMBus/I3C & sideband control pins.',
      validationNotes: [
        'Verifies staggered blind-mate pin sequence (GND first → 3.3Vaux/Pre-Charge → 12V Main → PRSNT# → High-Speed PCIe) during live server hot-insertion and surprise removal.',
        'Audits UBM (Universal Backplane Management) / SFF-TA-1005 bifurcation control (x4 single-port vs. 2×2 dual-port HA) and backplane activity/fault LED steering.',
        'Validates connector differential crosstalk and impedance discontinuity (<±5Ω TDR bump) through the 90° vertical riser transition.'
      ],
      cameraFocus: { pos: [6.8, 5.8, 6.2], target: [3.65, 1.65, -0.35] }
    },
    {
      num: 6,
      id: 'nvme-essd-module',
      shortName: 'Enterprise NVMe eSSD',
      name: 'Enterprise NVMe eSSD Module (Installed in Bay)',
      category: 'Storage & Dual Endpoints',
      interface: 'NVMe 2.1 In-Band + NVMe-MI 1.2 OOB',
      domain: 'inband',
      domainLabel: 'Dual-Plane Endpoint',
      specs: [
        { label: 'Form Factor', value: 'E3.S 2T / U.2 15mm · 15.36 TB' },
        { label: 'In-Band Engine', value: 'Gen5/6 x4 · 3.3M 4KB IOPS' },
        { label: 'OOB Endpoint', value: 'NVMe-MI 1.2 MCTP Responder' },
        { label: 'Power Domains', value: '12V Active (25W) · 3.3Vaux ME' }
      ],
      role: 'Dual-interface enterprise NVMe solid-state drive plugged into the server bay. Houses both the high-speed PCIe NVMe Controller for host I/O (12V domain) and an autonomous Management Endpoint (ME) powered by 3.3Vaux for continuous out-of-band BMC telemetry and health monitoring.',
      validationNotes: [
        'Simultaneously stresses full 14.5 GB/s In-Band PCIe I/O while hammering the OOB NVMe-MI MCTP endpoint from the BMC to verify zero command interference or latency jitter.',
        'Validates concurrent firmware download / commit status visibility across both Host NVMe Admin commands and BMC Redfish/NVMe-MI telemetry.',
        'Use the "1. eSSD Device Cutaway" layout switcher in the header to inspect the full internal 12-part cutaway of this drive!'
      ],
      cameraFocus: { pos: [10.6, 5.4, 5.6], target: [5.55, 1.50, -0.20] }
    },
    {
      num: 7,
      id: 'bmc-dcscm',
      shortName: 'BMC (OCP DC-SCM)',
      name: 'BMC (OCP DC-SCM 2.0) Management Controller',
      category: 'Out-of-Band Management',
      interface: 'AST2600 · OpenBMC · Redfish · MCTP',
      domain: 'oob',
      domainLabel: 'OOB BMC Domain',
      specs: [
        { label: 'Module Spec', value: 'OCP DC-SCM 2.0 (HPM Modular)' },
        { label: 'Management SoC', value: 'Dual ARM Cortex-A7 · RoT' },
        { label: 'Power Supply', value: '3.3Vaux Always-On Standby' },
        { label: 'Storage Mgmt', value: 'NVMe-MI 1.2 MCTP Master' }
      ],
      role: 'Autonomous server Baseboard Management Controller running OpenBMC on the 3.3Vaux standby rail. Continuously discovers, inventories, monitors temperatures/SMART wear, controls fan curves, and manages NVMe eSSDs completely independent of the Host CPU, OS, or PCIe link state.',
      validationNotes: [
        'Validates MCTP EID (Endpoint ID) enumeration and NVMe-MI Subsystem Health Status Polling across up to 24 bays via I2C/SMBus muxes without bus lockups.',
        'Verifies Hardware Root-of-Trust (PFR / Caliptra CPLD) attestation of BMC firmware and SPDM security measurements over MCTP.',
        'Tests closed-loop chassis fan PWM response when an NVMe eSSD reports rising Composite Temperature (>68°C) over NVMe-MI while the host OS is hung or powered off.'
      ],
      cameraFocus: { pos: [0.55, 5.6, 9.2], target: [0.55, 1.15, 2.75] }
    },
    {
      num: 8,
      id: 'nvme-mi-oob-bus',
      shortName: 'NVMe-MI OOB Bus',
      name: 'NVMe-MI Out-of-Band Bus (MCTP over SMBus / I2C / I3C)',
      category: 'OOB Sideband Fabric',
      interface: 'MCTP · SMBus 100k–1MHz · MIPI I3C',
      domain: 'oob',
      domainLabel: 'NVMe-MI OOB Bus',
      specs: [
        { label: 'Protocol Stack', value: 'NVMe-MI 1.2 → MCTP → SMBus/I3C' },
        { label: 'Phys Signals', value: 'SMCLK · SMDAT · SMBALERT#' },
        { label: 'Bus Topology', value: 'PCA9548 / I3C Switch Mux' },
        { label: 'Host Isolation', value: '100% Independent of CPU/PCIe' }
      ],
      role: 'Dedicated emerald-coded out-of-band management link carrying packetized MCTP (Management Component Transport Protocol) messages directly between the BMC and the eSSD Management Endpoint—enabling SMART/Health polling, thermal telemetry, VPD reads, and drive sanitize even with PCIe down.',
      validationNotes: [
        'Scoping SMBus/I2C rise-time, clock-stretching, and PEC (Packet Error Checking) CRC-8 frames across worst-case backplane bus capacitance (≤400 pF).',
        'Verifies clean SMBus stuck-bus recovery (9-clock pulse sequence + mux reset) if a drive is surprise-removed mid-MCTP packet.',
        'Validates MIPI I3C Basic (12.5 MHz SDR + In-Band Interrupts) upgrade path for high-frequency telemetry and rapid OOB firmware updates.'
      ],
      cameraFocus: { pos: [4.2, 5.2, 7.2], target: [2.55, 0.95, 1.95] }
    },
    {
      num: 9,
      id: 'vpd-fru-thermal',
      shortName: 'VPD / FRU & Thermal',
      name: 'Platform VPD / FRU EEPROM & Thermal Sensor Rail',
      category: 'Inventory & Thermal Sensing',
      interface: 'I2C 0x53 FRU · TMP75 · SMBALERT#',
      domain: 'oob',
      domainLabel: 'OOB VPD & Thermal',
      specs: [
        { label: 'VPD Storage', value: 'NVMe-MI FRU EEPROM (0x53)' },
        { label: 'Data Format', value: 'IPMI FRU / Serial / Model / PN' },
        { label: 'Thermal IC', value: '±0.5°C Local/Remote Sensor' },
        { label: 'Alert Pin', value: 'Open-Drain SMBALERT# IRQ' }
      ],
      role: 'Provides low-level non-volatile Vital Product Data (VPD) asset inventory (part number, serial, power class, PCIe capability) and precision backplane inlet thermal sensing tapped onto the 3.3Vaux SMBus rail—instantly readable by the BMC before server power-on.',
      validationNotes: [
        'Validates FRU EEPROM checksum integrity, write-protect strapping, and address isolation behind backplane I2C muxes so identical drives never collide at address 0x53.',
        'Verifies NVMe-MI Basic Management Command (6-byte status read at 0x6A) returns valid Composite Temp and Drive Status Flags within <50 ms of 3.3Vaux assertion.',
        'Tests hardware SMBALERT# interrupt assertion and ARA (Alert Response Address) resolution upon backplane over-temperature thresholds.'
      ],
      cameraFocus: { pos: [4.6, 4.6, 4.8], target: [2.65, 0.85, 0.50] }
    },
    {
      num: 10,
      id: 'pcie-sideband-ctrl',
      shortName: 'PCIe Sideband Ctrl',
      name: 'PCIe Sideband Control Bus (PERST#, CLKREQ#, REFCLK, PWRDIS)',
      category: 'Reset, Clock & Power Control',
      interface: '100 MHz HCSL · PERST# · PWRDIS',
      domain: 'ctrl',
      domainLabel: 'Sideband Control',
      specs: [
        { label: 'Ref Clock', value: '100 MHz Diff HCSL (SRNS/SRIS)' },
        { label: 'Reset Signal', value: 'PERST# Fundamental Reset' },
        { label: 'Power Control', value: 'PWRDIS Hard Power-Disable' },
        { label: 'Clock Mgmt', value: 'CLKREQ# L1.2 Substate Req' }
      ],
      role: 'Orchestrates deterministic PCIe link bring-up, low-power L1.2 clock gating, and remote drive recovery via dedicated hardware sideband wires—supplying ultra-low-jitter 100 MHz reference clocks, clean PERST# reset sequencing, and BMC-controllable PWRDIS hard power cycling.',
      validationNotes: [
        'Measures 100 MHz REFCLK phase jitter (<150 fs RMS for Gen5 / <100 fs RMS for Gen6) at the U.2/EDSFF connector pins under full VRM load.',
        'Verifies strict PCIe CEM power-up timing: 12V rail stable (T_PVPERL ≥ 100 ms) and REFCLK stable (≥ 100 µs) before PERST# de-assertion.',
        'Validates remote BMC assertion of PWRDIS to force a stuck or hung NVMe drive into clean power-down and recovery without rolling a datacenter technician.'
      ],
      cameraFocus: { pos: [0.85, 5.6, 2.2], target: [0.65, 0.90, -3.45] }
    },
    {
      num: 11,
      id: 'power-rails',
      shortName: '12V Main vs 3.3Vaux',
      name: 'Dual Power Rails (12V Main Host vs. 3.3Vaux Standby)',
      category: 'Platform Power Architecture',
      interface: '12V Main (Active) · 3.3Vaux (Always-On)',
      domain: 'aux',
      domainLabel: 'Split Power Domains',
      specs: [
        { label: '12V Main Rail', value: 'Host CPU, DDR5, PCIe, eSSD I/O' },
        { label: '3.3Vaux Rail', value: 'Always-On BMC, VPD & eSSD ME' },
        { label: 'Isolation', value: 'Dedicated eFuse & OR-ing FETs' },
        { label: 'Standby Budget', value: '≤1.2W per Bay in Host-Off S5' }
      ],
      role: 'Physically separates the server into two independent power realms: the high-current 12V Main Host rail (amber) powering active CPU/DDR5/PCIe/NAND operations, and the always-on 3.3Vaux Standby rail (cyan) keeping the BMC, VPD EEPROM, and eSSD Management Endpoint alive in Host-Off S5 state.',
      validationNotes: [
        'Validates zero back-powering leakage between the powered 3.3Vaux OOB domain and powered-off 12V Main domain during S5 Host-Off standby testing.',
        'Scopes hot-plug eFuse inrush current limiting (<3A ramp) and 12V droop (<±5%) when inserting a 25W Gen5/6 eSSD into an active multi-drive bay.',
        'Click "3.3Vaux Standby" in the Sim bar below to power down the 12V Host domain and observe live cyan 3.3Vaux + emerald NVMe-MI OOB operation!'
      ],
      cameraFocus: { pos: [-10.2, 6.2, 5.4], target: [-6.15, 1.05, -0.45] }
    },
    {
      num: 12,
      id: 'oob-mgmt-eth',
      shortName: 'Redfish / NC-SI LAN',
      name: 'Out-of-Band Redfish / NC-SI Management Ethernet Port',
      category: 'Datacenter Control Plane',
      interface: '1GbE RJ45 · NC-SI · Redfish / IPMI',
      domain: 'oob',
      domainLabel: 'OOB Network Port',
      specs: [
        { label: 'Physical Port', value: 'Shielded 1GbE RJ45 + Magnetics' },
        { label: 'Host Fabric', value: 'RGMII / Shared NIC NC-SI' },
        { label: 'Fleet APIs', value: 'DMTF Redfish REST · IPMI · SSH' },
        { label: 'Power Domain', value: '3.3Vaux Always-On Mgmt VLAN' }
      ],
      role: 'Dedicated air-gapped datacenter management network port bridging the server BMC to fleet orchestration tools via DMTF Redfish HTTPS APIs—exposing NVMe drive inventory, SMART wear telemetry, thermal alarms, and remote firmware updates even when the host OS is unbootable.',
      validationNotes: [
        'Validates Redfish Storage/Drives schema endpoints (/redfish/v1/Systems/1/Storage/NVMe/Drives) reflecting live NVMe-MI SMART percentage-used and media error updates.',
        'Tests TLS 1.3 mutual authentication, management VLAN isolation, and NC-SI failover between dedicated RJ45 and OCP 3.0 NIC sideband.',
        'Verifies zero-touch pre-boot drive inventory and secure erase orchestration over Redfish while the server host remains powered off on 3.3Vaux.'
      ],
      cameraFocus: { pos: [2.8, 4.4, 9.8], target: [0.55, 1.0, 4.35] }
    }
  ];

  var SYSTEM_CAMERA_PRESETS = {
    iso: {
      label: 'Iso System',
      pos: [13.2, 13.0, 18.8],
      target: [0.05, 0.90, 0.10]
    },
    cpu: {
      label: 'CPU & DDR5',
      pos: [-7.8, 8.6, 9.2],
      target: [-3.75, 1.15, 0.15]
    },
    pcie: {
      label: 'PCIe & eSSD',
      pos: [8.2, 7.2, 10.0],
      target: [3.15, 1.25, -0.65]
    },
    bmc: {
      label: 'BMC & NVMe-MI',
      pos: [4.6, 6.8, 11.8],
      target: [1.95, 1.05, 2.25]
    },
    power: {
      label: 'Power & Sideband',
      pos: [-9.8, 8.8, 9.4],
      target: [-2.85, 0.95, -1.25]
    },
    top: {
      label: 'Top Board',
      pos: [0.10, 24.5, 1.5],
      target: [0.10, 0.55, 0.05]
    }
  };

  var SYSTEM_SIM_BANNERS = {
    inspect: '',
    inband: 'In-Band NVMe I/O · CPU Writes SQE → DDR5 SQ Ring → BAR0 Doorbell (PCIe Gen5/6) → eSSD Fetches SQE → 4KB Read DMA via Retimer/RC into DDR5 → CQE + MSI-X',
    nvmemi: 'OOB NVMe-MI Management · BMC (DC-SCM) ↔ Emerald MCTP over SMBus/I2C/I3C ↔ eSSD Management Endpoint (Health, Temp, SMART, VPD) + Redfish LAN — Host CPU & PCIe Idle',
    standby: '3.3Vaux Standby Mode (Host OFF · 12V Main Down) · Cyan 3.3Vaux Rail Powers BMC + VPD + eSSD ME · Live Emerald NVMe-MI Polling & Pre-Boot Redfish Inventory'
  };

  global.SYSTEM_3D_COMPONENTS = SYSTEM_3D_COMPONENTS;
  global.SYSTEM_3D_COMPONENTS_BY_ID = {};
  for (var i = 0; i < SYSTEM_3D_COMPONENTS.length; i++) {
    global.SYSTEM_3D_COMPONENTS_BY_ID[SYSTEM_3D_COMPONENTS[i].id] = SYSTEM_3D_COMPONENTS[i];
  }
  global.SYSTEM_CAMERA_PRESETS = SYSTEM_CAMERA_PRESETS;
  global.SYSTEM_SIM_BANNERS = SYSTEM_SIM_BANNERS;
})(window);
