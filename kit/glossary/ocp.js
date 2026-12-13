/* ============================================================================
 * SuiteKit Glossary — OCP Domain (20 Full-Depth Entries)
 * Covers OCP Datacenter NVMe SSD v2.7, Reliability, Telemetry, Form Factors,
 * Out-of-Band Management, Zero-Trust Security & Storage Performance Metrics.
 * Classic IIFE script (zero ES modules; safe on file:// and HTTPS).
 * ============================================================================ */
(function (global) {
  'use strict';

  var G = global.SUITE_GLOSSARY_REG || (global.SUITE_GLOSSARY_REG = []);
  function add(entry) { G.push(entry); }

  /* ── 1. OCP DSSD ────────────────────────────────────────────────────────── */
  add({
    id: 'ocp-dssd',
    term: 'OCP DSSD',
    fullName: 'OCP Datacenter NVMe SSD Specification',
    aliases: ['OCP DSSD', 'OCP Datacenter NVMe SSD'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The hyperscale compliance overlay atop NVMe Base 2.2+ that standardizes fleet telemetry, latency monitoring, form factors, PLP, OOB management, and security across SSD vendors.',
    bigPicture: 'Base NVMe intentionally leaves debug telemetry schemas, outlier histograms, fault injection, capacitor power-loss rules, thermal ceilings, and cryptographic attestation optional or vendor-unique. At hyperscale — where fleets mix millions of drives from four to six NAND manufacturers — proprietary vendor tooling breaks automation. Co-authored by Meta, Microsoft, HPE, Dell Technologies, and Google, the `OCP Datacenter NVMe SSD Specification v2.7` layers five harmonized planes atop `NVMe Base 2.2+`, `NVM Command Set 1.1+`, and `PCIe 5.0/6.2+`: in-band controller profiles (`§4`, `§13`, `§18`), vendor-neutral log pages (`LID C0h–CAh`) and features (`FID C0h–CBh`), physical reliability and form factors (`§6–§10`), out-of-band `NVMe-MI 2.0+` management (`§11`), and Zero-Trust `SPDM`/`DICE`/`TCG` security (`§12`).',
    howItWorks: [
      'Unambiguous UUID binding: the drive advertises the big-endian DSSD UUID `C194D55B-E094-4794-A21D-29998F56BE6F` in `Identify UUID List (CNS 17h)` (`UUID Index 1`), preventing vendor-specific opcode collisions on `LID C0h–CAh` and `FID C0h–CBh`.',
      'Controller baseline contract: enforces `≥ 1,023` I/O queue pairs (`NVMe-CFG-6`), `QD ≥ 1,024` per SQ (`NVMe-CFG-5`), `MDTS ≥ 256 KiB` (`NVMe-CFG-2`), `CAP.DSTRD = 0h` (`NVMe-CFG-9`), zero Host Memory Buffer (`NVMe-CFG-19`), and `≤ 5 W` EU Lot 9 idle power (`PWR-6`).',
      'Unified observability and fault testing: replaces vendor tools with nine active DSSD logs (`C0h–CAh`, where `C2h` is obsolete and `C8h` is reserved), eleven active features (`C0h–CBh`), `Telemetry DA1/DA2` with `16 Event FIFOs`, and deterministic `Event Injection (FID C0h)` paired with `Error Recovery (LID C1h)`.',
      'Factory Device Profiles (`DP-CFG-1..13`, `§13`): lets hyperscalers order firmware-configured `Setting A` or `Setting B` presets (sector format, namespace count, Ready timers, `Lockdown`, and v2.7 `FID CBh` Max PCIe cap) without spawning custom hardware SKUs.'
    ],
    formula: 'OCP DSSD v2.7 = NVMe Base 2.2+ + PCIe 5.0/6.2+ + UUID (CNS 17h) + Logs (C0h–CAh) + Features (C0h–CBh) + OOB NVMe-MI + Zero-Trust Sec',
    example: 'When a hyperscale node boots with mixed-vendor Gen5 `E1.S` and `E3.S` SSDs, Linux `nvme-cli ≥ 2.10` verifies `CNS 17h` UUID `C194D55B…BE6F`, confirms `DP-CFG` Setting A (`4,096 B` LBAs, `16` namespaces, `≤ 1 s` Identify-ready / `≤ 10 s` I/O-ready), enables `Latency Monitor (FID C5h)`, and scrapes `LID C0h` (`512 B`, Version `0006h`) and `LID 08h` Telemetry using one parser across every vendor.',
    whyItMatters: 'Standardizing every operational boundary lets cloud operators qualify new NAND generations faster, run one fleet collector and one BMC firmware image across multi-vendor hardware, and eliminate vendor lock-in during supply shortages.',
    levers: [
      '`DP-CFG` Setting A vs Setting B factory presets',
      '`LID C5h` Unsupported Requirements compliance audit',
      '`FID C0h` single-event fault injection harness',
      '`FID C7h` watt-indexed DSSD Power State cap',
      '`nvme-cli ≥ 2.10` upstream OCP plugin validation'
    ],
    related: ['smart', 'latency-monitor', 'telemetry', 'plp', 'edsff', 'spdm']
  });

  /* ── 2. PLP ─────────────────────────────────────────────────────────────── */
  add({
    id: 'plp',
    term: 'PLP',
    fullName: 'Power-Loss Protection',
    aliases: ['PLP', 'Power-Loss Protection', 'Power Loss Protection', 'hold-up capacitors'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'io-path',
    diagram: 'plp',
    oneLine: 'On-board hold-up capacitors and PMIC supervisor circuitry that flush all acknowledged DRAM write-buffer data and dirty FTL metadata to NAND during an abrupt power drop.',
    bigPicture: 'Enterprise NVMe SSDs acknowledge host writes in `~10–20 µs` from volatile controller DRAM long before slow `~1.5 ms` TLC NAND programming completes. Without `Power-Loss Protection`, a rack 12V blackout would silently erase acknowledged checkpoint shards and corrupt the in-DRAM `L2P` mapping table. OCP DSSD `§7.8` mandates hardware hold-up capacitors protecting 100% of acknowledged user data and metadata (`PLP-1`), enabling `NVMe-IO-3` to forbid a Volatile Write Cache (`VWC = 0b`) and guarantee zero `FUA` or `Flush (00h)` latency penalty.',
    howItWorks: [
      'Rail collapse detection: when input `12V` falls below the undervoltage threshold (UVLO `~9.8–10.5 V`), debounced PMIC circuitry (`PLP-5`) trips a non-maskable `PWR_FAIL#` interrupt, opens the input isolation FET to block backfeed, and increments `LID C0h` `PLP Start Count` (`SMART-24`, bytes `175:160`).',
      'PCIe fence and power shedding: firmware halts SQ fetching and shuts down the PCIe SERDES PHY (`~2.5 W` saved) so all stored capacitor energy powers `DRAM`, `ECC`, and `NAND`; unfetched commands in host SQs are legally dropped because no `CQE` was posted.',
      'Emergency `pSLC` flush: the controller drains all acknowledged write-buffer pages plus dirty `L2P` delta journals and a clean-shutdown CRC footer into pre-erased emergency `pSLC` NAND blocks (`tPROG ≈ 250 µs` vs `~1.5 ms` TLC), then asserts hardware `WP#` before rail dropout.',
      'Continuous self-test and fail-safe policy: `PLP-3/7` measures true capacitor energy margin at power-on and every `15 min` (`FID C6h`, default `000Fh`) without degrading I/O, reporting `SMART-19` `Capacitor Health (%)`; on fault, the drive sets `LID 02h` Critical Warning Bit 4, fires an `AEN`, and enters the `FID C2h` policy (`01b` Read-Only default or `10b` Write-Through Mode).'
    ],
    formula: 'E_avail = ½ · C · (V_init² − V_min²)  ≥  E_flush(DRAM Write Buffer + Dirty L2P Journal + Shutdown CRC)',
    example: 'In the IOPath blackout scenario, `32 KiB` of acknowledged checkpoint writes (`8 × 4 KiB` in the write buffer) plus a `16 KiB` dirty `L2P` journal flush to reserved `pSLC` superblock `B5` in `~9.4 ms` against a `~45 ms` capacitor budget — stepping hold-up charge `100% → 78% → 52% → 28%` safe margin. On 12V restore, the drive passes `PLP-3` boot self-test, replays `B5` into DRAM in `420 ms` (`≤ 1 s` `TTR-1`), increments `PLP Start Count` (`3 → 4`), and keeps `SMART-15 Incomplete Shutdowns = 0`.',
    whyItMatters: 'Hardware PLP simultaneously delivers two things storage engineers normally have to trade off: sub-20 µs write-back completion latency and strict zero-data-loss durability on abrupt power pulls without paying a `Flush`/`FUA` penalty.',
    levers: [
      '`FID C6h` capacitor self-test interval (default `15 min`)',
      '`FID C2h` failure mode (`01b` Read-Only vs `10b` Write-Through)',
      '`LID C0h SMART-19` Capacitor Health `%` margin alerts',
      '`pSLC` emergency flush pool sizing vs DRAM buffer depth',
      'Polymer vs tantalum capacitor ESR aging at `70 °C`'
    ],
    related: ['ocp-dssd', 'smart', 'dram', 'ftl', 'l2p', 'slc']
  });

  /* ── 3. Latency Monitor ─────────────────────────────────────────────────── */
  add({
    id: 'latency-monitor',
    term: 'Latency Monitor',
    fullName: 'OCP Latency Monitor & Outlier Histograms',
    aliases: ['Latency Monitor', 'Active Buckets', 'Static Buckets', 'LID C3h', 'FID C5h'],
    caseSensitive: false,
    domain: 'ocp',
    pillar: 'specs',
    diagram: 'latency-mon',
    oneLine: 'A hardware-timed OCP SSD outlier detector (`FID C5h` / `LID C3h`) that bins slow Reads, Writes, and TRIMs across four thresholds, rolls snapshots into Static Buckets, and latches debug telemetry.',
    bigPicture: 'When a distributed database or LLM serving cluster suffers a `100 ms` `p9999` stall, operators must quickly prove whether the delay originated inside the SSD controller/NAND or inside the host OS, IOMMU, or fabric. OCP DSSD `Latency Monitor` (`§4.8.8–4.8.9`, `§4.15.11`, `§22`) solves this by timing every `Read (02h)`, `Write (01h)`, and `Deallocate/TRIM (09h, AD=1)` strictly from controller SQE fetch (`t0`) to CQE PCIe post (`t1`), isolating device-internal outliers into persistent buckets and automatically freezing debug telemetry (`LID 08h` and v2.7 `LID CAh`) on the first crossing.',
    howItWorks: [
      'Four ascending 5 ms thresholds: host configures `FID C5h` (`4,096 B` payload `LMDS-1..9`) with strictly ascending `A < B < C < D` (`00h = 5 ms` .. `FFh = 1,280 ms`; defaults `A = 05h` `30 ms`, `B = 13h` `100 ms`, `C = 1Eh` `155 ms`, `D = 2Eh` `235 ms`). Normal sub-threshold I/Os (`< A`) are ignored so the log tracks pure outliers.',
      'Active Bucket matrix (`LID C3h`, `4,096 B` in v2.7, Version `0005h`): sorts outliers into `Bucket 0 [A, B)`, `Bucket 1 [B, C)`, `Bucket 2 [C, D)`, and `Bucket 3 ≥ D` across Read, Write, and TRIM (12 saturating 32-bit counters), each atomically paired with a 1 ms-resolution `Measured Latency` and an 8-byte `Latency Stamp` latching either first (`0b`) or maximum (`1b`) outlier.',
      'Periodic Active-to-Static rollover: when `Active Bucket Timer` (5-minute ticks) reaches `Active Bucket Timer Threshold` (default `07E0h` = 7 days), the controller atomically copies all Active counters, latencies, and timestamps into `Static Buckets` (`bytes 240–425`) and clears Active within `≤ 3 s`; Static fields survive both safe and unsafe power cycles (`LMLOG-1`).',
      'One-shot debug telemetry trigger: enabling any of the 12 trigger mask bits latches the first violating command into v2.7 `Latency Monitor Debug Telemetry Log (LID CAh)` (Host-Initiated format, `Byte 00 = CAh`, `THS = 01h`) or `LID 08h`, cleared non-destructively via `FID C5h` `LMDS-9 Discard Debug Log = 02h` without wiping bucket counters.'
    ],
    formula: 'Threshold_ms = (Code_hex + 1) × 5 ms   (00h = 5 ms .. FFh = 1,280 ms;  Defaults: 05h=30, 13h=100, 1Eh=155, 2Eh=235 ms)',
    example: 'Configuring `FID C5h` with `Thresholds A/B/C/D = 03h/09h/13h/27h` (`20 / 50 / 100 / 200 ms`), `Active Latency Config = 0FFFh` (track max), `Debug Log Trigger Enable = 0240h` (Bucket 2 & 3 Reads), and 1-hour rollovers (`000Ch`): a 4 KiB Read delayed to `142 ms` by GC + soft-LDPC increments `Active Bucket 2 Read Counter`, latches `008Eh` (`142 ms`) + timestamp, and freezes `LID CAh` until the collector reads it and issues `LMDS-9 = 02h`.',
    whyItMatters: 'Latency Monitor turns intermittent tail-latency ghosts into deterministic, timestamped hardware proof, letting SREs separate host kernel/scheduler jitter from NAND erase contention or read-retry storms across millions of drives.',
    levers: [
      '`FID C5h` Thresholds A–D (`5 ms` to `1,280 ms` steps)',
      'First-outlier vs Maximum-outlier latch mode (12-bit mask)',
      'Active Bucket Timer rollover window (5-min ticks)',
      'Debug Log Trigger Enable → v2.7 `LID CAh` freeze',
      '`LMDS-9 = 02h` non-destructive debug log discard'
    ],
    related: ['tail-latency', 'telemetry', 'qos', 'ocp-dssd', 'aen', 'sq-cq']
  });

  /* ── 4. Telemetry ───────────────────────────────────────────────────────── */
  add({
    id: 'telemetry',
    term: 'Telemetry',
    fullName: 'OCP Host & Controller Telemetry Logs',
    aliases: ['Telemetry', 'Data Area 1', 'Data Area 2', 'Event FIFOs', 'LID 08h', 'LID CAh'],
    caseSensitive: false,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'Self-describing NVMe and OCP diagnostic log architecture (`LID 07h`, `08h`, `C9h`, `CAh`) splitting low-impact `Data Area 1` stats from deep `Data Area 2` `16 Event FIFOs`.',
    bigPicture: 'Historically, SSD crash dumps were opaque binary blobs that only the drive vendor could parse weeks after an outage. OCP DSSD `§4.9` standardizes a self-describing, vendor-agnostic structure inside both `Telemetry Host-Initiated (LID 07h)` and `Controller-Initiated (LID 08h)` logs (Subsystem scope, `TEL-22`), plus v2.7 `Latency Monitor Debug Telemetry (LID CAh)`. Partitioning telemetry into strict I/O-impact tiers (`DA1` through `DA4`) lets fleet daemons stream continuous health metrics in production while capturing microsecond-level firmware event rings on errors or latency spikes.',
    howItWorks: [
      '512-byte header and `128 B Reason Identifier` (`bytes 511:384`, `TELRI-1..6`): records power-cycle-persistent `Error ID`, source `File ID`, and `Line Number`, while `LID 08h` sets `Data Available = 01h`, increments `Generation Number`, and notifies the host via `Telemetry Log Changed AEN`.',
      '`Data Area 1 (DA1)` zero-impact tier: defaults to `32,768 B` (`Last Block 0040h`) with `< 1 ms` typical / `< 5 ms` max I/O impact (`≤ 10 min` refresh), opening with a `v3.1` Table of Contents (`GUID BA560A9C-3043-424C-BC73-719D87E64EFA`) that overlays `C0h`/`02h`/`09h` counters as 8B-header `Statistic Descriptors` and v2.7 `Context Statistic Descriptors` (`6Dh` NSID, `6Eh` Controller, `6Fh` Queue ID).',
      '`Data Area 2 (DA2)` and `16 Event FIFOs`: routes up to `16` independent chronological ring buffers across `DA1`/`DA2` capturing Classes `01h–0Bh` (PCIe, NVMe, Reset, Boot, FW Assert, Temp, Media, Wear, Snapshot) plus new v2.7 `0Ch` SMBUS/I2C/I3C Debug and `0Dh` MCTP Debug, while `DA3`/`DA4` hold optional vendor-unique or encrypted root-cause dumps.',
      'Dynamic profiles and string decoding: `Set Features (FID C8h)` switches between at least two Debug Profiles (`Profile 0` 32 KiB monitoring vs `Profile 1` max debug), and `Telemetry String Log (LID C9h)` (`GUID B13A8369-1A8F-408B-9EA4-95940057AA44`) maps vendor-unique IDs to human-readable ASCII for `nvme-cli ≥ 2.10`.'
    ],
    formula: 'Telemetry Log = 512 B Header (128 B Reason ID) + DA1 (32 KiB, < 1 ms typ) + DA2 (16 Event FIFOs) + DA3 / DA4',
    example: 'After an intermittent BMC out-of-band stall, an engineer switches `FID C8h` to `Profile 1` (`TPS = 01h`), reads `LID 07h` (`DA1 + DA2`) and `LID C9h`, locates `Event FIFO 12` in `DA2`, and decodes v2.7 `Event Class 0Dh (MCTP Debug)` `Event ID 0000h` (`Dropped Packet: Bad Integrity`, `Transport = 05h I3C`) alongside a `6Fh` Queue Context Statistic isolating timeouts on `CNTLID 1 / SQID 4`.',
    whyItMatters: 'Standardized self-describing telemetry cuts mean-time-to-root-cause from weeks of vendor RMA handoffs to minutes of automated fleet triage, both in-band over PCIe and out-of-band via `NVMe-MI` `PCIe VDM` (`≥ 50 MiB/s`).',
    levers: [
      '`FID C8h` Debug Profile selection (`Profile 0` vs `Profile 1+`)',
      '`DA1`-only periodic fleet polling (`< 1 ms` I/O impact)',
      '`LID 08h` AEN-driven snapshot capture + `RAE` re-arming',
      'v2.7 `LID CAh` latency-triggered Host-Initiated capture',
      '`LID C9h` ASCII string table decoding via `nvme-cli`'
    ],
    related: ['ocp-dssd', 'smart', 'latency-monitor', 'nvme-mi', 'aen', 'smbus-i3c']
  });

  /* ── 5. SMART ───────────────────────────────────────────────────────────── */
  add({
    id: 'smart',
    term: 'SMART',
    fullName: 'Extended SMART / Health Information Log',
    aliases: ['SMART', 'LID C0h', 'Physical Media Units Written'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The mandatory `512 B` OCP Extended SMART log (`LID C0h`, Version `0006h`) exposing true NAND write/read bytes, WAF, retired blocks, ECC escalations, thermal events, and PLP capacitor margin.',
    bigPicture: 'Base NVMe `LID 02h` SMART / Health Information reports host-level counters (`Data Units Written`, temperature, spare %, media errors) that deliberately hide internal SSD physics such as garbage-collection amplification, soft-LDPC retries, XOR recoveries, and hold-up capacitor health. OCP DSSD `§4.8.6` complements `LID 02h` with `LID C0h` (`SMART / Health Information Extended`, `512 B`, little-endian, Version `0006h`, GUID `AFD514C9-7C6F-4F9C-A4F2-BFEA2810AFC5`), where every counter is saturating (`SLOG-2`), power-cycle persistent (`SLOG-1`), non-blocking (`SLOG-6`), refreshed at least every 10 minutes (`SLOG-7`), and readable even during `Format NVM` or `Sanitize` (`GLP-ACC-1`).',
    howItWorks: [
      'True media accounting (`bytes 031:000`): `Physical Media Units Written` (`SMART-1`, `015:000`) and `Physical Media Units Read` (`SMART-2`, `031:016`) count every user and metadata byte programmed to or read from NAND, revealing exact device `WAF` when divided by `LID 02h` host writes.',
      'Defect and ECC escalation tracking (`bytes 079:032`): records retired user and system NAND blocks (`SMART-3/4`), `XOR Recovery Count` (`SMART-5`), `Uncorrectable Read Error Count` (`SMART-6`), `Soft ECC Error Count` (`SMART-7`, >L1 decode retries), and internal SRAM/DRAM `End-to-End Correction Counts` (`SMART-8`), plus v2.7 proactive die retirement (`135:134`) and in-use dies (`365:358`).',
      'Thermal, PCIe, PLP, and power telemetry (`bytes 096–269`): exposes thermal throttle event count and live status (`97:96`), `DSSD Spec Version` (`103:98` = `02h / 0007h` for v2.7), runtime `PCIe Correctable Error Count` (`111:104`, cleared via `FID C3h`), `Incomplete Shutdowns` (`115:112`), `% Free Blocks` (`120`), `Capacitor Health %` (`129:128`), `PLP Start Count` (`175:160`), firmware `SVN` (`151:144`), and v2.7 `Current Average Power (W)` and cumulative energy (`269:262`).',
      'Schema authentication (`bytes 511:494`): stamps `Log Page Version = 0006h` and the 16-byte `Log Page GUID` so fleet parsers strictly verify layout compatibility before ingesting metrics.'
    ],
    formula: 'Device WAF = Physical Media Units Written (LID C0h bytes 15:0) ÷ Host Data Units Written (LID 02h bytes 63:48)',
    example: 'A fleet daemon polls `nvme ocp smart-add-log /dev/nvme0n1` (`LID C0h`, `UUID Index 1`, `512 B`) every 5 minutes without stalling I/O (`SLOG-6`). Seeing `Physical Media Units Written = 48.0 TiB` versus `LID 02h` Host Written `32.0 TiB` yields exact `WAF = 1.50×`; in the IOPath GC comparison, `LID C0h` exposes `40 KiB / 16 KiB = 2.50×` WAF without FDP versus `16 KiB / 16 KiB = 1.00×` with FDP, while confirming `Capacitor Health = 114%`, `% Free Blocks = 82%`, and `18 W` average power.',
    whyItMatters: 'Without `LID C0h`, OS tools like `iostat` are blind to hidden GC write amplification, creeping soft-LDPC read retries, degrading PLP capacitors, and silent PCIe lane bit errors — all leading indicators of impending drive failure or tail-latency collapse.',
    levers: [
      'WAF anomaly alerting (`C0h SMART-1` vs `02h` host writes)',
      'Predictive RMA triggers on Soft ECC, XOR, and Bad Blocks',
      '`FID C3h` reset of runtime PCIe Correctable Error Count',
      '`SMART-17` `% Free Blocks` monitoring for GC pressure',
      'OOB `NVMe-MI` polling of `LID C0h` when host OS hangs'
    ],
    related: ['ocp-dssd', 'waf', 'telemetry', 'plp', 'uber', 'thermal-throttling']
  });

  /* ── 6. EDSFF ───────────────────────────────────────────────────────────── */
  add({
    id: 'edsff',
    term: 'EDSFF',
    fullName: 'Enterprise & Datacenter Standard Form Factor',
    aliases: ['EDSFF'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The SNIA SFF-TA-100x family of NVMe-native datacenter SSD form factors (`E1.S`, `E1.L`, `E3.S`, `E3.L`, and v2.7 `E2`) engineered for PCIe Gen5/6 signal integrity, airflow, and hot-plug density.',
    bigPicture: 'Legacy `2.5-inch U.2` enclosures inherited spinning-disk dimensions that block 1U airflow and strain `PCIe Gen5/6` differential signal budgets, while `M.2` gumsticks lack hot-plug serviceability and thermal headroom. `EDSFF` redesigns datacenter flash from scratch around a single unified `SFF-TA-1002` edge connector (`1C` x4, `2C` x8, `4C` x16) carrying `12 V` main power, `3.3Vaux` standby, `PWRDIS`, and `SMBus`/`I3C` sideband management. OCP DSSD v2.7 `§10` standardizes `E1.S` (`SFF-TA-1006`), `E1.L` (`SFF-TA-1007`), `E3` (`SFF-TA-1008`), and the brand-new ultra-high-capacity `E2` (`SFF-TA-1042`) alongside universal `≤ 5 W` EU Lot 9 idle power (`PWR-6`) and air or secondary cold-plate cooling.',
    howItWorks: [
      'Unified `SFF-TA-1002` card-edge connector: eliminates fragile cable/backplane transitions by offering scalable x4 (`1C`), x8 (`2C`), and x16 (`4C`) high-speed pinouts rated cleanly for `PCIe Gen5 (32 GT/s)` and `PCIe Gen6 (64 GT/s PAM4)`.',
      'Thermal-first mechanical geometry: aligns slim vertical "ruler" fins directly with front-to-back server fan airflow (avoiding 2.5-inch blockage), limits touch temperature to `≤ 80 °C`, and adds v2.7 secondary cold-plate liquid-cooling mounts (`FFE1S-16`, `FFE2-15`).',
      'Right-sized sub-families for rack roles: `E1.S` packs 1U compute/AI nodes, `E1.L` maximizes 1U all-flash petabyte density, `E3.S`/`E3.L` brings `20–70 W` TDP and x8/CXL expansion to 2U enterprise servers, and v2.7 `E2` scales massive warm-tier QLC capacity with block+plane+die fault protection (`FFE2-5..7`).',
      'Standardized power and management envelope: enforces `1 s` Maximum Average Power (`MAP`, `PCM-1`), `100 µs` peak power (`1.3×–1.5×` MAP), `PCI-SIG Slot Power Limit` compliance (`PWR-7`), `PWRDIS` pin power-cycle control, and front-panel amber/green status LEDs.'
    ],
    formula: 'Rack Storage Density = (Drives_per_U × Capacity_per_Drive) ÷ U;  Peak_100µs ≤ 1.3×..1.5× MAP_1s',
    example: 'Replacing a legacy `2U` chassis holding `24 × U.2` drives (max `25 W` each, Gen4/Gen5 signal ceiling) with `1U` `32 × E1.S (9.5 mm)` or `2U` `20 × E3.S 1T` unlocks `PCIe Gen5/6` links (`64 GT/s` `FFE3-6`), scales per-bay thermal power up to `40–70 W` on `E3.S 2T`/`E3.L`, and keeps every drive under `≤ 5 W` idle (`PWR-6`) with `12.5 MHz` I3C OOB telemetry.',
    whyItMatters: 'PCIe Gen5/6 SSDs dissipate 20–40 W per drive and feed multi-GPU AI nodes at 14–28 GB/s each; EDSFF is the mechanical, electrical, and thermal foundation that prevents high-speed storage from throttling or failing signal integrity.',
    levers: [
      'Connector lane scaling (`1C` x4 vs `2C` x8 vs `4C` x16)',
      '1U `E1.S`/`E1.L` vs 2U `E3.S`/`E3.L` vs high-cap `E2` selection',
      'Air-cooled finned enclosure vs v2.7 secondary cold plate',
      '`FID C7h` DSSD Power State TDP capping to chassis airflow',
      '`PWRDIS` + hot-plug LED fleet serviceability'
    ],
    related: ['e1s', 'e3s', 'u2', 'ocp-dssd', 'pcie', 'thermal-throttling']
  });

  /* ── 7. E1.S ────────────────────────────────────────────────────────────── */
  add({
    id: 'e1s',
    term: 'E1.S',
    fullName: 'Short 1U EDSFF Form Factor (E1.S / E1.L)',
    aliases: ['E1.S', 'E1.L'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The 1U-height vertical EDSFF ruler family (`E1.S` short `SFF-TA-1006` and `E1.L` long `SFF-TA-1007`) built for dense hyperscale compute nodes and petabyte all-flash storage servers.',
    bigPicture: 'In 1U hyperscale servers (like Open Rack v3 compute sleds and GPU head nodes), `2.5-inch U.2` drives are too tall to stand vertically and block chassis airflow when laid flat, whereas `M.2` cannot be hot-swapped from the front bezel. `E1.S` (`111.49 mm × 31.5 mm`, `SFF-TA-1006`, OCP `§10.5`) stands upright inside a 1U slot across standardized thicknesses (`9.5 mm`, `15 mm`, and `25 mm` in OCP) delivering front hot-plug serviceability and `12–25 W` cooling. Its long-ruler sibling `E1.L` (`318.75 mm × 38.4 mm`, `9.5 mm` or `18 mm`, `SFF-TA-1007`, OCP `§10.6`) triples PCB area for `61.44–122.88 TB+` QLC flash arrays up to `40 W` MAP.',
    howItWorks: [
      'Compact 1U vertical packaging: `E1.S` height (`31.5 mm`) fits cleanly under the `44.45 mm` (1U) envelope with unobstructed airflow channels between aluminum thermal cases (`9.5 mm` symmetrical, `15 mm` and `25 mm` asymmetrical heatsinks).',
      'Standardized `1C` PCIe edge interface: routes `PCIe ≥ Gen4/Gen5 x4`, `12 V` main power, `3.3Vaux` standby, `PWRDIS`, and `3.3 V` `SMBus 3.2` / `I3C` management directly into a vertical midplane.',
      'Air and liquid cooling readiness: OCP DSSD v2.7 enforces `≤ 80 °C` touch temperatures, amber/green status LEDs, and adds `FFE1S-16` defining a `9.5 mm` secondary cold-plate interface so liquid-cooled AI sleds conduct heat directly out of the drive casing.',
      '`E1.L` petabyte scaling: extends ruler length to `318.75 mm` so a single 1U JBOF chassis packs `32` drives (`2–4 PB` raw flash per rack unit) with mandatory block+plane fault protection and `≤ 5 W` idle power (`PWR-6`).'
    ],
    formula: '1U Capacity = (20..36 E1.S slots) × Cap_drive  |  E1.L 1U JBOF = 32 × 61.44 TB = 1.97 PB / 1U',
    example: 'A `1U` AI inference server equips `16 × E1.S 9.5 mm` PCIe Gen5 x4 drives (`20 W` MAP each, `320 W` storage thermal budget, `15.36 TB` TLC = `245.76 TB` per 1U) with v2.7 `FFE1S-16` cold-plate contact, delivering `~224 GB/s` aggregate sequential read bandwidth for model-weight and KV-cache staging while idling below `80 W` total (`≤ 5 W` per drive).',
    whyItMatters: 'E1.S is the dominant volume form factor for hyperscale cloud and AI compute sleds because it balances high PCIe Gen5 bandwidth, true front-panel hot-swap, and predictable 1U airflow without wasting rack height.',
    levers: [
      'Thickness selection (`9.5 mm` density vs `15/25 mm` finned cooling)',
      '`E1.S` compute tier vs `E1.L` ultra-high-capacity JBOF tier',
      'v2.7 `FFE1S-16` `9.5 mm` secondary cold-plate thermal path',
      '`FID C7h` active watt limit tuned to sled fan curve'
    ],
    related: ['edsff', 'e3s', 'ocp-dssd', 'pcie', 'thermal-throttling', 'vpd']
  });

  /* ── 8. E3.S ────────────────────────────────────────────────────────────── */
  add({
    id: 'e3s',
    term: 'E3.S',
    fullName: '2U Enterprise EDSFF Form Factor (E3.S / E3.L)',
    aliases: ['E3.S', 'E3.L'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The 2U-oriented enterprise EDSFF form factor (`SFF-TA-1008`) replacing legacy 2.5-inch `U.2` with higher power envelopes (`20–70 W`), `PCIe Gen5/6` x4–x8 links, and CXL/dual-port expansion.',
    bigPicture: 'Enterprise 2U servers and storage arrays need more power, PCB area, and PCIe lanes than `E1.S` provides, while `U.2 (SFF-8639)` hits a mechanical and signal-integrity wall at `PCIe Gen5/6`. `E3.S` (`112.75 mm × 76.0 mm`, `SFF-TA-1008`, OCP `§10.7`) comes in `1T` (`7.5 mm`, half-width) and `2T` (`16.8 mm`, full-width) enclosures — alongside longer `E3.L` (`142.2 mm × 76.0 mm`) — delivering clean `PCIe 5.0+` and `PCIe 6.2+` (`FFE3-6`) signal paths, `20–70 W` power budgets, dual-port HA support, and optional `CXL` memory-expander compatibility in the exact same 2U drive bay.',
    howItWorks: [
      '1T and 2T modular bay geometry: a 2U front plane fits up to `20 × E3.S 1T (7.5 mm)` drives or `10 × E3.S 2T (16.8 mm)` high-power drives (or mixed combinations) with direct front-to-back cooling across the `76.0 mm` vertical profile.',
      'PCIe Gen5/6 and multi-lane scaling: uses `SFF-TA-1002` `1C` (x4), `2C` (x8), or `4C` (x16) edge connectors; OCP `§10.7` mandates `PCIe 5.0+` (and `PCIe 6.2+` for Gen6 E3 via `FFE3-6`) plus mandatory `SRIS` (Separate Refclk Independent SSC) switching on power cycle or `PERST#` (`FFE3-3`).',
      'High-TDP and CXL headroom: `E3.S 1T` supports up to `25 W` MAP while `E3.S 2T` and `E3.L 2T` scale to `40–70 W` MAP, accommodating high-channel-count Gen6 controllers, large PLP capacitor banks, DRAM buffers, or `CXL Type 3` memory modules in identical chassis slots.',
      'Standardized enterprise diagnostics: integrates `12 V` main + `3.3Vaux` standby rails, `PWRDIS`, host-activity LED (`FFE3-5`), and `SMBus`/`I3C` `NVMe-MI` out-of-band management.'
    ],
    formula: '2U Front Bay = 20 × E3.S 1T (7.5 mm, ≤ 25 W)  or  10 × E3.S 2T (16.8 mm, ≤ 40–70 W);  Gen6 x4 = 28+ GB/s',
    example: 'A `2U` enterprise AI training node configured with `16 × E3.S 1T` PCIe Gen6 x4 SSDs (`25 W` MAP each, `SRIS` enabled per `FFE3-3`, `30.72 TB` per drive = `491.52 TB`) sustains `~440 GB/s` of aggregate checkpoint read bandwidth while reserving two `E3.S 2T` bays on the same `SFF-TA-1002` backplane for `CXL 3.0` memory expanders.',
    whyItMatters: 'E3.S is the direct enterprise successor to U.2, unifying high-bandwidth PCIe Gen5/6 NVMe storage, high-TDP flash controllers, and CXL memory pooling inside one future-proof 2U backplane.',
    levers: [
      '`1T` (`7.5 mm` density) vs `2T` (`16.8 mm` high-TDP / CXL) bay mix',
      'PCIe Gen5 x4 vs Gen6 x4 / x8 link cap (`FID CBh`)',
      '`SRIS` vs Common Clock backplane clocking (`FFE3-3`)',
      'Dual-port HA routing across redundant PCIe switches'
    ],
    related: ['edsff', 'e1s', 'u2', 'pcie', 'cxl', 'ocp-dssd']
  });

  /* ── 9. U.2 ─────────────────────────────────────────────────────────────── */
  add({
    id: 'u2',
    term: 'U.2',
    fullName: '2.5-inch NVMe Enterprise Form Factor (U.2 / U.3)',
    aliases: ['U.2', 'U.3'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The legacy 2.5-inch (`15.0 mm`) enterprise NVMe drive form factor (`SFF-8639` / tri-mode `U.3` `SFF-TA-1001`) that bridged SAS/SATA server bays into hot-plug PCIe storage.',
    bigPicture: 'Before `EDSFF`, enterprise servers standardized on `2.5-inch` (`100.45 mm × 69.85 mm × 15.0 mm`) front-accessible bays originally sized for SAS/SATA hard drives. `U.2` (`SFF-8639`) repurposed that mechanical envelope for 4-lane PCIe NVMe SSDs (`15–25 W` MAP, dual-port `x2 + x2` or single-port `x4`), while `U.3` (`SFF-TA-1001`) unified `NVMe`, `SAS`, and `SATA` onto a single tri-mode backplane pinout. OCP DSSD v2.7 `§10.8` still supports `U.2/U.3` (`SFF-8639 4.0+`, `SFF-TA-1001 1.1+`) for installed-base continuity, even as new `PCIe Gen5/6` designs migrate to `E3.S` and `E1.S` due to `SFF-8639` connector insertion loss and airflow blockage.',
    howItWorks: [
      'Hot-plug 2.5-inch bay integration: slides into standard 2U 24-bay server caddies with a robust blind-mate `SFF-8639` 68-pin connector delivering `12 V` main power, `3.3Vaux` standby, `PERST#`, `REFCLK`, and `SMBus` sideband.',
      'Dual-port and tri-mode operation: supports active-active dual-port PCIe (`2 × 2` lanes) for HA storage arrays, while `U.3` (`SFF-TA-1001`) remaps pins so one backplane slot accepts SAS, SATA, or NVMe drives via a tri-mode HBA/controller.',
      'OCP DSSD `§10.8` electrical rules: mandates switching cleanly between Common Clock and `SRIS` on power cycle or `PERST#`, plus Pin 11 active-low (`< 0.3 V`) `50 ms` on/off host-activity LED signaling (`FF8639-3/4`).',
      'Signal-integrity ceiling: the multi-part `SFF-8639` connector and thick `15.0 mm` metal shell restrict airflow in 1U chassis and exhibit higher crosstalk at `32–64 GT/s`, making `PCIe Gen5` the practical ceiling before `EDSFF` takes over.'
    ],
    formula: 'U.2 Box = 100.45 mm × 69.85 mm × 15.0 mm (SFF-8639);  2U 24-Bay Power = 24 × 25 W MAP = 600 W',
    example: 'A legacy `2U` storage server populated with `24 × U.2 15.36 TB` PCIe Gen4/Gen5 x4 SSDs provides `368.64 TB` at `25 W` MAP per drive (`600 W` bay power), uses `3.3Vaux` `SMBus` for pre-boot `VPD` EEPROM (`0x53`) and `NVMe-MI` health polling, and blinks Pin 11 active-low (`< 0.3 V`, `50 ms`) on host I/O activity (`FF8639-3`).',
    whyItMatters: 'Millions of deployed enterprise servers and storage arrays still rely on U.2/U.3 bays, so understanding its pinout, 25 W thermal ceiling, and Gen5 signal limits is essential for brownfield upgrades and EDSFF migration planning.',
    levers: [
      'Single-port `x4` vs dual-port `x2+x2` HA cabling',
      '`U.2` native NVMe vs `U.3` tri-mode backplane compatibility',
      '`SRIS` vs Common Clock backplane reference clocking',
      'Migration path from `U.2` `15 mm` to `E3.S 1T/2T` for Gen6'
    ],
    related: ['edsff', 'e3s', 'pcie', 'ocp-dssd', 'smbus-i3c', 'vpd']
  });

  /* ── 10. DC-SCM ─────────────────────────────────────────────────────────── */
  add({
    id: 'dc-scm',
    term: 'DC-SCM',
    fullName: 'OCP Datacenter Secure Control Module',
    aliases: ['DC-SCM', 'DC-SCM 2.0'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'An OCP modular mezzanine card (`DC-SCM 2.0`) that decouples the BMC, Platform Root of Trust, and Redfish security/management plane from the host server motherboard.',
    bigPicture: 'In traditional servers, the `BMC` and security CPLD were soldered onto every unique motherboard, forcing hyperscalers to re-verify management firmware and security silicon on every CPU generation. The `OCP Datacenter Secure Control Module` (`DC-SCM 2.0`) extracts the `BMC`, `Hardware Root of Trust` (`PFR` / `Caliptra` CPLD), `TPM`, and `Redfish` / `NC-SI` network port onto one standardized pluggable module connected to the Host Processor Motherboard (`HPM`) through the `DC-SCI` interface. Powered by the always-on `3.3Vaux` standby rail, `DC-SCM` owns the out-of-band `NVMe-MI` and `SPDM` trust plane to every SSD in the chassis — even when host CPUs are powered off or hung.',
    howItWorks: [
      'Modular HPM decoupling (`DC-SCM 2.0`): standardizes the mechanical card, `DC-SCI` connector, and `LTPI` (LVDS Tunneling Protocol & Interface) serialized link so one pre-validated BMC/security module drops across x86, Arm, and GPU server motherboards.',
      'Always-on `3.3Vaux` standby domain: remains fully operational in Host-Off (`S5`) state, powering the BMC, Platform RoT, and SSD Management Endpoints so racks can be attested, inventoried, and power-budgeted before main `12V` rails energize.',
      'Out-of-band SSD fleet control (`OCP DSSD §11`): routes `MCTP` over `SMBus`/`I2C`, `MIPI I3C`, and `PCIe VDM` to every NVMe drive to poll `LID C0h`/`C3h`, read `IPMI FRU VPD`, execute `SPDM 1.4` attestation, and issue OOB `Lockdown` (`NVMe-MI-14`) blocking untrusted in-band firmware changes.',
      'Redfish north-bound gateway: aggregates per-drive thermal telemetry, `TP6035a` OOB async alerts, and `LID 08h` crash dumps and exposes them to fleet orchestrators over isolated management Ethernet.'
    ],
    formula: 'OOB Management Plane = DC-SCM 2.0 (BMC + RoT on 3.3Vaux) ↔ MCTP (SMBus / I3C / VDM) ↔ eSSD ME  [0 Host Dependency]',
    example: 'Before OS boot on a liquid-cooled GPU node, the `OCP DC-SCM 2.0` module wakes on `3.3Vaux`, authenticates its own BMC firmware via its on-card RoT CPLD, enumerates `16 × E1.S` drives over `MIPI I3C` (`12.5 MHz`), reads each drive’s `IPMI FRU VPD` (`PCM-1` MAP) to verify rack power headroom, runs `SPDM 1.4` attestation (`≤ 2 s`), and publishes inventory via Redfish before releasing host `12V` power-on.',
    whyItMatters: 'DC-SCM turns server security and out-of-band storage management into a reusable, hardware-isolated trust anchor that survives host OS compromises, kernel panics, and PCIe link failures.',
    levers: [
      '`3.3Vaux` standby pre-boot attestation and VPD inventory',
      'OOB `NVMe-MI Lockdown` gating in-band Admin/FW updates',
      '`DC-SCI` / `LTPI` standardized BMC reuse across HPMs',
      'Redfish streaming of `TP6035a` OOB SSD alerts'
    ],
    related: ['bmc', 'smbus-i3c', 'nvme-mi', 'mctp', 'hardware-rot', 'spdm']
  });

  /* ── 11. SPDM ───────────────────────────────────────────────────────────── */
  add({
    id: 'spdm',
    term: 'SPDM',
    fullName: 'Security Protocol and Data Model',
    aliases: ['SPDM', 'DMTF SPDM'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The DMTF cryptographic protocol (`SPDM 1.4+`) used by hosts and BMCs to verify SSD hardware identity certificates, attest live firmware measurements, and establish encrypted management channels.',
    bigPicture: 'In a Zero-Trust datacenter, a server must never assume an SSD sitting in a hot-plug bay is genuine or running untampered firmware. `DMTF SPDM` (`Security Protocol and Data Model`, `OCP DSSD v2.7 §12.3`, `SPDM-1..21`) paired with `PCI-SIG CMA-SPDM` provides a standardized challenge-response attestation and session-encryption protocol across both in-band and out-of-band transports. Before mounting namespaces or releasing encryption keys, the platform RoT or BMC queries the SSD’s certificate chain, challenges its immutable private key with a fresh nonce, and checks live firmware hash measurements against signed `CoRIM` reference manifests.',
    howItWorks: [
      'Multi-transport reachability: OCP v2.7 mandates `SPDM 1.4+` readiness within `≤ 2 s` of main power (`SPDM-11`) across `MCTP/SMBus`, `MCTP/PCIe VDM`, `PCIe DOE 1.1` (Data Object Exchange), and new v2.7 `MCTP/I3C` (`SPDM-21`), with `≥ 4 KiB` transfer buffers.',
      'Dual-bank classical + post-quantum certificates (`SPDM-20`): v2.7 requires at least two certificate banks — classical `RSA`/`ECDSA` plus `CNSA 2.0` post-quantum `ML-DSA-87` — rooted in non-self-signed `DeviceCert`/`AliasCert` chains carrying DMTF Subject Alternative Name OIDs (`CERT-1..6`).',
      'Live signed measurements (`SFM-1..9`): on `GET_MEASUREMENTS (60h)` with a verifier nonce, the SSD hashes mutable firmware (`index 01h`), configuration, and its `Measurement Manifest (04h)`, signing the digest with its `DICE` hardware-derived `AliasCert` key so the verifier validates against COSE-signed IETF `CoRIM` manifests.',
      'Secured Messages (`SPDM-7/8`, `NVMe-MI-22`): negotiates ephemeral AEAD session keys over `MCTP` or `DOE` to encrypt and authenticate sensitive `NVMe-MI` management traffic, firmware updates, and `Lockdown` commands.'
    ],
    formula: 'Attestation = Verify(CertChain_Bank[0..1], AliasCert) ∧ Verify(Sig_Alias(Nonce ∥ Meas_60h), CoRIM_Manifest)',
    example: 'Within `1.1 s` of power-on (`≤ 2 s` `SPDM-11`), a host verifier connects over `PCIe DOE 1.1`, inspects SPDM Certificate Bank 1 (`ML-DSA-87` CNSA 2.0 chain), requests `GET_MEASUREMENTS (60h)` with a 32-byte random nonce, verifies the signed mutable-FW (`01h`) and manifest (`04h`) hashes against the vendor’s COSE-signed `CoRIM`, and opens an `SPDM Secured Message` session before unlocking `TCG Opal` namespaces.',
    whyItMatters: 'SPDM closes the hardware supply-chain and evil-maid gap by cryptographically proving every SSD’s silicon provenance and exact running firmware before a single byte of tenant or AI model data touches the drive.',
    levers: [
      'Dual certificate banks (Classical `ECDSA` + `CNSA 2.0 ML-DSA-87`)',
      'Transport selection (`PCIe DOE` in-band vs `MCTP/I3C/VDM` OOB)',
      'COSE-signed `CoRIM` golden reference manifest verification',
      '`SPDM Secured Messages` protecting OOB `NVMe-MI` sessions',
      '`≤ 2 s` SPDM boot-readiness budget (`SPDM-11`)'
    ],
    related: ['hardware-rot', 'dc-scm', 'mctp', 'smbus-i3c', 'tcg-opal', 'ocp-dssd']
  });

  /* ── 12. TCG Opal ───────────────────────────────────────────────────────── */
  add({
    id: 'tcg-opal',
    term: 'TCG Opal',
    fullName: 'TCG Opal Self-Encrypting Drive Standard',
    aliases: ['TCG Opal', 'Opal 2.02', 'TCG'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'The Trusted Computing Group storage security specification (`Opal 2.02`) managing hardware line-rate `AES-256` media encryption, per-namespace locking ranges, cryptographic erase, and audit logs.',
    bigPicture: 'Encrypting petabytes of datacenter flash in host CPU software burns cores and leaks keys into host RAM. Self-Encrypting Drives (`SEDs`) implement inline hardware `AES-256-GCM` (preferred in OCP v2.7) or `XTS-AES-256` engines directly inside the SSD controller (`FIPS 140-3 Level 2` capable, `SEC-52/53`) with zero throughput or latency penalty. `TCG Opal 2.02 (0203h)` (`OCP DSSD v2.7 §12.5`) standardizes the NVMe `Security Send (81h)` / `Security Receive (82h)` protocol that provisions authorities, locks and unlocks multi-tenant namespace ranges, rotates media encryption keys for instant crypto-erase, and audits every security state change.',
    howItWorks: [
      'Two-tier key hierarchy: the hardware crypto engine encrypts every NAND page at line rate using an unreadable internal Data Encryption Key (`K_AES_256` / `DEK`) that never leaves silicon; `TCG Opal` wraps each range’s `DEK` under host-supplied authentication credentials (`Admin`/`User` PINs).',
      'Multi-tenant Locking Ranges and Single User Mode: OCP `§12.5` mandates `≥ 4` Admins, `≥ 8` Users and Namespace Locking Ranges, `≥ 10 MiB` secure DataStore, `Single User Mode`, and `Shadow MBR` disabled by default so cloud hypervisors isolate tenants at the media-encryption boundary.',
      'Instant crypto-erase and `PSID` recovery: rotating a range’s `DEK` via `GenKey` (or running `NVMe Sanitize Crypto Erase`) renders terabytes of flash mathematically unrecoverable in `< 1 s`; if credentials are lost, only the drive’s 32-character (`≥ 160-bit` entropy) `PSID` printed on the physical label can execute a destructive `Revert` (`§12.5.8`), and firmware is forbidden from reconstructing it.',
      'Tamper-evident auditing (`LID C7h` and `LID 0Dh`): OCP v2.7 records `≥ 100` deduplicated `TCG Activity Events (Type DEh)` in the Persistent Event Log (`LID 0Dh`) and expands the `512 B` `TCG Configuration Log (LID C7h, Version 0003h)` tracking activation/revert counts, object counts, lock state, and `TCGL-19` error counters.'
    ],
    formula: 'Ciphertext = AES-256-GCM/XTS(DEK_range, LBA, Plaintext);  Crypto-Erase Time = GenKey(DEK_range) < 1 s',
    example: 'After `SPDM` attestation passes, a cloud KMS sends `NVMe Security Send (81h)` to activate `TCG Opal 2.02` across `8` tenant namespaces (`8` isolated `DEK` locking ranges). When Tenant 4 decommissions a `4 TB` AI dataset namespace, issuing `GenKey` + `Sanitize Crypto Erase` destroys Range 4’s `DEK` in `< 500 ms` (verified zero-read via Media Verification), logs `Event Type DEh` in `LID 0Dh`, and confirms `TCGL-19 TCG Error Count = 0` in `LID C7h` (`Ver 0003h`).',
    whyItMatters: 'TCG Opal enables zero-CPU-overhead encryption at 14–28 GB/s, cryptographic tenant isolation across shared drives, and sub-second compliance-grade sanitization before drive RMA or cloud tenant reallocation.',
    levers: [
      '`AES-256-GCM` vs `XTS-AES-256` `FIPS 140-3 Level 2` validation',
      'Per-namespace Locking Ranges (`≥ 8`) + Single User Mode',
      '`LID C7h` (`Ver 0003h`) + `LID 0Dh` Type `DEh` auditing',
      'Physical 160-bit `PSID` revert lifecycle management',
      '`Sanitize` Crypto Erase + Media Verification before RMA'
    ],
    related: ['hardware-rot', 'spdm', 'namespace', 'ocp-dssd', 'nvme-mi', 'tpm']
  });

  /* ── 13. Hardware RoT ───────────────────────────────────────────────────── */
  add({
    id: 'hardware-rot',
    term: 'Hardware RoT',
    fullName: 'Hardware Root of Trust & Dual-PQC Secure Boot',
    aliases: ['Hardware RoT', 'Root of Trust', 'DICE', 'Secure Boot'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'An immutable on-die silicon trust anchor (`TCG DICE`) that enforces dual classical + post-quantum `Secure Boot`, monotonic `SVN` anti-rollback, and hardware-derived attestation keys.',
    bigPicture: 'Every higher security layer — `SPDM`, `TCG Opal`, `Lockdown`, and telemetry integrity — collapses if an attacker can flash unsigned or downgraded controller firmware. `Hardware Root of Trust` (`OCP DSSD v2.7 §12.1–12.2`) anchors trust inside unmodifiable mask ROM and one-time-programmable (`OTP`) fuses baked into the SSD ASIC. On every reset and `Firmware Commit`, immutable ROM code cryptographically validates the entire firmware chain using both classical and quantum-resistant signatures before releasing a single controller core to execute mutable code.',
    howItWorks: [
      'Immutable ROM + OTP fuse anchor: stores root public-key hashes, unique device secrets (`UDS`), and monotonic Security Version Number (`SVN`) fuses inside read-protected silicon, with JTAG/SWD debug ports permanently disabled at factory (`SEC-18`).',
      'Dual Classical + Post-Quantum `Secure Boot` (`SEC-1/3/9`, `SBT-1..6`): every power-on and `Firmware Commit` verifies both a classical `FIPS 186-5` signature (`RSA`/`ECDSA`) and a `CNSA 2.0` post-quantum signature (`ML-DSA-87` / LMS), signed inside a `FIPS 140-3 Level 3` HSM (`SEC-16`).',
      'Anti-rollback and key revocation: rejects any firmware image whose `SVN` is lower than the fused minimum (exposed in `LID C0h` `SMART-22`, bytes `151:144`) and supports `≥ 4` independent key revocations across `≥ 5` key slots in case a signing key is compromised.',
      '`TCG DICE` identity derivation and boot failure reporting: hashes the verified firmware image together with the hardware `UDS` to derive the Compound Device Identifier (`CDI`) and `SPDM` `AliasCert` key pair; if verification fails, the drive halts execution and exposes diagnostic failure codes via `SMBus Appendix A Cmd 242` (`Bytes 243–244`).'
    ],
    formula: 'Boot_OK = Verify_ROM(Sig_Classic ∧ Sig_ML-DSA-87) ∧ (FW_SVN ≥ OTP_SVN) ∧ (!Revoked)  →  CDI = KDF(UDS, Hash(FW))',
    example: 'At power-on, an OCP v2.7 SSD’s mask ROM checks the active firmware slot against OTP root key slot 2 (slots 0–1 previously revoked), verifies both `ECDSA-P384` and `ML-DSA-87` signatures, confirms `FW_SVN = 4 ≥ OTP_SVN = 4` (`SMART-22`), derives its `DICE` `AliasCert` for `SPDM 1.4` attestation, and enters normal operation. If a tampered image with `SVN = 3` is injected, ROM refuses boot and reports the fault code on OOB `SMBus Byte 243`.',
    whyItMatters: 'Immutable Hardware RoT with dual post-quantum signing prevents persistent firmware rootkits, downgrade attacks, and future quantum-enabled signature forgery across a drive’s 5–7 year datacenter lifespan.',
    levers: [
      'Dual Classical (`FIPS 186-5`) + PQC (`CNSA 2.0 ML-DSA-87`) signing',
      'Monotonic `SVN` anti-rollback fuses via `LID C0h SMART-22`',
      'Key revocation slot budget (`≥ 4` revocations / `≥ 5` keys)',
      '`TCG DICE` `CDI` / `AliasCert` binding to `SPDM` attestation',
      '`OCP SAFE` independent firmware security audit compliance'
    ],
    related: ['spdm', 'dc-scm', 'tpm', 'tcg-opal', 'bmc', 'ocp-dssd']
  });

  /* ── 14. DIF/DIX ────────────────────────────────────────────────────────── */
  add({
    id: 'dif-dix',
    term: 'DIF/DIX',
    fullName: 'End-to-End Data Protection (DIF / DIX)',
    aliases: ['DIF/DIX', 'DIF', 'DIX', 'Protection Information'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'NVMe End-to-End `Protection Information` (`PI`) attaching per-sector CRC Guard, Application, and LBA Reference tags from host memory all the way to NAND — interleaved (`DIF`) or separate (`DIX`).',
    bigPicture: 'Internal NAND `LDPC ECC` and PCIe link CRCs only protect individual hops; a cosmic-ray flip in host RAM, a buggy DMA engine, or a misdirected `FTL` pointer that writes valid data to the wrong `LBA` would silently pass every hop check and corrupt a database or AI training checkpoint. `DIF` (Data Integrity Field) and `DIX` (Data Integrity Extensions) extend cryptographic/CRC `Protection Information` end to end across the entire I/O stack (`OCP DSSD v2.7 §6.2–6.3`), pairing with mandatory `100%` controller DRAM `SECDED` (`E2E-3`) to keep silent data corruption effectively zero and hold `UBER < 10^-18`.',
    howItWorks: [
      'Three-part `Protection Information` tuple: every logical block carries an 8-byte (16-bit T10 CRC Guard + 16-bit App Tag + 32-bit Ref Tag) or 16-byte (64-bit CRC Guard for NVMe 2.x extended PI) trailer binding payload contents directly to the expected target `LBA`.',
      '`DIX` separate metadata (`OCP DIX-1`, `§6.2`): formats logical blocks as `4,096 B + 64 B` (`4K+64`) with `MSET = 0b` (separate metadata buffer addressed by the SQE’s 64-bit `MPTR` pointer) and `Type 3` Protection Information (`Guard Check = 1`), keeping user buffers page-aligned for `O_DIRECT` and DMA.',
      '`DIF` interleaved metadata (new in OCP v2.7 `DIF-1`, `§6.3`): formats blocks as `512 B + 8 B` (`512+8`) with `MSET = 1b` (metadata appended contiguously after each sector in the main `PRP`/`SGL` data buffer) and `Type 2` PI (`LBAFEE = 0b`) with selectable Guard, Application, and Reference Tag checks.',
      'Controller verification at every boundary: on Write, the SSD checks host-computed `PI` before accepting data into the PLP write buffer; on Read, it re-verifies `PI` after NAND `LDPC` decode and fails immediately with `End-to-End Guard/App/Ref Check Error` (`SCT = 2h`) rather than returning silently corrupted bytes.'
    ],
    formula: 'Wire Block Size = LBA_Size + Meta_Size   (DIX-1: 4,096 B + 64 B via MPTR, MSET=0b;  DIF-1: 512 B + 8 B inline, MSET=1b)',
    example: 'A hyperscale storage engine formats an OCP v2.7 namespace in `DIX-1` (`4K+64`, `MSET = 0b`, `PI Type 3`). For a `16 KiB` (`4`-LBA) Write, `PRP1/PRP2` point to `16,384 B` of aligned checkpoint bytes while `MPTR` points to `256 B` (`4 × 64 B`) of metadata containing each block’s Guard CRC. If an internal controller SRAM glitch flips 1 bit before NAND programming, the controller’s E2E checker catches the Guard mismatch, increments `LID C0h SMART-8`, and aborts the write instead of committing bad data.',
    whyItMatters: 'At exabyte datacenter scale, even a 1-in-10^16 undetected bit error causes daily silent corruptions in databases and multi-week LLM training checkpoints; DIF/DIX catches misdirected writes and in-flight bit flips across every bus and buffer.',
    levers: [
      '`DIX-1` (`4K+64` separate `MPTR`) vs v2.7 `DIF-1` (`512+8` inline)',
      '16-bit T10 CRC vs 64-bit extended CRC Guard strength',
      '`PRINFO` bitmask enabling Guard, App, and Ref Tag checks',
      'Controller DRAM `SECDED` + LBA tag verification (`E2E-1..7`)',
      '`LID C0h SMART-8` End-to-End Correction error monitoring'
    ],
    related: ['ecc', 'ldpc', 'uber', 'lba', 'dram', 'ocp-dssd']
  });

  /* ── 15. Thermal Throttling ─────────────────────────────────────────────── */
  add({
    id: 'thermal-throttling',
    term: 'Thermal Throttling',
    fullName: 'Multi-Stage Thermal Protection Ladder',
    aliases: ['Thermal Throttling', 'thermal throttling', 'CATTRIP'],
    caseSensitive: false,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'Closed-loop hardware/firmware pacing across rising temperature thresholds (`77 °C` throttle → `85 °C` safe shutdown in OCP DSSD; `RTT/LTT/STT/CATTRIP` in HBF) to protect silicon and NAND data retention.',
    bigPicture: 'High-speed PCIe Gen5/6 SSD controllers and 3D NAND arrays generate 20–40 W in cramped server bays, while co-packaged `OCP HBF` stacks sit millimeters from 1,000 W+ GPUs. Elevated junction temperature does not merely risk ASIC damage — it exponentially accelerates charge-trap electron leakage in 3D NAND, driving up bit errors and destroying data retention. Both OCP DSSD v2.7 (`§9`) and OCP HBF (`Module 3`) mandate deterministic multi-stage thermal ladders that smoothly pace I/O before asserting hard thermal shutdown (`85 °C` `CCTEMP` or hardware `CATTRIP`) to guarantee zero data loss.',
    howItWorks: [
      'High-frequency composite sensing (`OCP §9.2–9.3`): aggregates calibrated `±1 °C` thermal diodes across controller ASIC, DRAM, PMIC, and NAND dies at `≥ 1 Hz` into NVMe `Composite Temperature` (`LID 02h` and OOB `NVMe-MI`).',
      'Active throttling (`WCTEMP = 77 °C`, `015Eh`): upon crossing `77 °C`, firmware smoothly reduces flash channel concurrency and host command rate to hold power within chassis cooling capacity without entering Read-Only Mode (`TTHROTTLE-1..14`), exiting hysteresis below `75 °C` and logging events in `LID C0h bytes 97:96` (`SMART-12`).',
      'Data-preserving thermal shutdown (`CCTEMP = 85 °C`, `0166h`): if cooling fails and temperature hits `85 °C`, the drive completes an orderly flush of buffered writes and metadata, posts an `AEN`/OOB alert (`TP6035a 06h`), and shuts down cleanly (`THRMS-1..3`), clearing only after a full power or `PWRDIS` cycle.',
      '4-stage `CATTRIP` hardware ladder (co-packaged memory/HBF): advances through `RTT` (Recommended) → `LTT` (Light Throttling) → `STT` (Severe Throttling, pausing write flushes) → `CATTRIP`, which asserts the hardware `CATTRIP` alarm pin, deasserts `AXI Ready` (`ARREADY/AWREADY = 0`), and returns error status `0x9` to halt host traffic immediately.'
    ],
    formula: 'OCP DSSD: Nominal (< 75 °C) → Throttle ≥ 77 °C (WCTEMP 015Eh) → Safe Shutdown ≥ 85 °C (CCTEMP 0166h)  |  HBF: RTT → LTT → STT → CATTRIP',
    example: 'During a rack fan failure at `35 °C` ambient (`6,000 ft` altitude, zero derating per `THERM-1`), an `E1.S` Gen5 SSD’s Composite Temperature climbs from `68 °C` to `78 °C`. Crossing `WCTEMP (77 °C)` increments `LID C0h byte 96` (`Thermal Throttle Count`), sets `byte 97 = 01h` (Tier 1 active), and trims sustained writes from `12 GB/s` to `6.5 GB/s` (`25 W → 14 W`). If airflow drops completely and temperature hits `85 °C` (`CCTEMP`), firmware flushes dirty buffers cleanly and parks the drive until `PWRDIS` cycles.',
    whyItMatters: 'Smooth thermal throttling turns a cooling anomaly into a survivable performance dip rather than silent NAND retention corruption, sudden drive drops, or cascading RAID rebuild storms.',
    levers: [
      'Chassis CFM airflow and `E1.S`/`E3.S`/`E2` cold-plate cooling',
      '`FID C7h` DSSD Power State TDP ceiling below thermal knee',
      'Composite sensor polling via OOB `NVMe-MI` BMC fan loops',
      '`LID C0h SMART-12` thermal throttle event fleet tracking',
      'Hardware `CATTRIP` / `CCTEMP` emergency shutdown interlocks'
    ],
    related: ['smart', 'ocp-dssd', 'edsff', 'hbf', 'tail-latency', 'qos']
  });

  /* ── 16. Tail Latency ───────────────────────────────────────────────────── */
  add({
    id: 'tail-latency',
    term: 'Tail Latency',
    fullName: 'High-Percentile Latency Outliers (p99 / p999 / p9999)',
    aliases: ['Tail Latency', 'tail latency', 'tail-latency', 'p999', 'p9999'],
    caseSensitive: false,
    domain: 'ocp',
    pillar: 'io-path',
    diagram: 'latency-mon',
    oneLine: 'The slowest extreme-percentile completions (`p99`, `p999`, `p9999`) that dominate distributed AI, database, and microservice response times far more than average latency.',
    bigPicture: 'A modern NVMe SSD completes median (`p50`) 4 KiB random reads in `~60–85 µs` (dominated by TLC NAND `tR`), yet a single read colliding with a `3.5 ms` block erase, a `1.5 ms` program, a garbage-collection relocation burst, or five shifted-`Vref` soft-LDPC retries can spike past `10–100+ ms`. In distributed systems that fan out every user query or training batch across dozens of storage shards, the slowest single I/O sets end-to-end completion time — turning a rare `0.1%` (`p999`) drive outlier into a frequent application stall.',
    howItWorks: [
      'Flash physics asymmetry: NAND `tR` (`~60 µs`) is `~25×` faster than TLC `tPROG` (`~1.5 ms`) and `~60×` faster than `tBERS` block erase (`~3.5 ms`); without program/erase suspend, a read queued behind an erase on the same die suffers an instant 50× latency jump.',
      'Background FTL interference: mixed-lifetime writes without `FDP` or `ZNS` trigger greedy garbage collection (`ssd_gc`) that steals ONFI channel and die bandwidth to read, LDPC-decode, and relocate valid pages while host reads wait.',
      'Error-recovery and thermal escalations: worn or retention-drifted wordlines fail hard-decision `LDPC`, escalating through multiple `Vref` read-retry tables, soft-decision `LDPC` (`LID C0h SMART-7`), and die-level `XOR` reconstruction (`SMART-5`), while `≥ 77 °C` thermal throttling stalls command issue.',
      'Hardware outlier isolation: OCP `Latency Monitor` (`FID C5h` / `LID C3h`) times every command strictly from controller SQE fetch to CQE write so operators separate true SSD tail spikes from host `blk-mq`, `IOMMU`, or network jitter.'
    ],
    formula: 'P(≥ 1 tail hit across N parallel I/Os) = 1 − p^N   (at p999 = 0.999 and N = 100 shards → 9.52% hit rate)',
    example: 'In the IOPath telemetry scenario, a normal 4 KiB KV-cache read finishes in `85 µs`, well below `Latency Monitor` default `Threshold A (30 ms)`. When Die 3 simultaneously stalls on an erase/calibration cycle and wordline `P6` escalates through `5× Vref` retries plus soft-decision `LDPC` (`SMART-7: 0 → 1`), the read completes at `112 ms` (`≥ 100 ms` Threshold), incrementing `LID C3h` Read Bucket 3 and freezing `LID 08h` / `LID CAh` telemetry for root-cause triage.',
    whyItMatters: 'Average latency hides catastrophic user-facing stalls; controlling `p999` and `p9999` tail latency is what keeps LLM inference time-to-first-token (`TTFT`), RAG vector lookups, and synchronous GPU training steps hitting strict SLOs.',
    levers: [
      'OCP `FDP` / `ZNS` stream isolation eliminating GC storms',
      'Higher over-provisioning reducing steady-state GC frequency',
      'NAND program/erase suspend prioritizing host reads',
      '`io_uring IOPOLL` / `SPDK` polling eliminating IRQ jitter',
      'OCP `Latency Monitor` (`C3h`/`C5h`) automated outlier capture'
    ],
    related: ['latency-monitor', 'qos', 'gc', 'fdp', 'ldpc', 'iops']
  });

  /* ── 17. QoS ────────────────────────────────────────────────────────────── */
  add({
    id: 'qos',
    term: 'QoS',
    fullName: 'Storage Quality of Service',
    aliases: ['QoS', 'Quality of Service'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'io-path',
    oneLine: 'The predictability guarantee that an SSD meets strict high-percentile latency ceilings (`p99`, `p9999`, `p99999`) under sustained, steady-state mixed read/write and multi-tenant load.',
    bigPicture: 'Fresh-out-of-the-box SSD benchmarks always look fast because every NAND block is erased and garbage collection is idle. Real datacenter workloads run continuously in preconditioned steady state — mixing random reads, overwrites, background compaction, and multiple noisy-neighbor tenants. Storage `QoS` measures how tightly a drive bounds tail latency (`p9999` / `p99999`) and throughput variance under that worst-case steady state (such as 70/30 random 4 KiB mixed R/W at QD32–128) rather than cherry-picked peak hero numbers.',
    howItWorks: [
      'Steady-state preconditioning: drives are written to `2×` full capacity with random workloads before measuring `QoS` so `FTL` garbage collection, wear-leveling, and channel contention run at realistic datacenter equilibrium.',
      'Controller arbitration (`NVMe WRR + Urgent`): NVMe `Weighted Round Robin` (`Set Features 01h`) schedules `Admin > Urgent > High / Medium / Low` Submission Queues with configurable credit weights (`HPW`/`MPW`/`LPW`) so latency-critical reads preempt bulk background writes.',
      'Physical media and tenant isolation: `FDP` (`DTYPE = 02h`) segregates short- and long-lived streams into separate `Reclaim Units`, while `Endurance Groups`, `SR-IOV` Virtual Functions, and `NVM` namespace bandwidth/IOPS limits prevent one noisy tenant from starving peers.',
      'Continuous fleet verification: OCP `Latency Monitor (LID C3h)` audits production `QoS` compliance continuously in hardware, triggering `LID CAh` / `LID 08h` debug snapshots whenever a command breaches an SLA threshold.'
    ],
    formula: 'QoS Consistency = Latency_p99 ÷ Latency_p9999  (closer to 1.0 = tighter bound);  SLI = P(t_IO ≤ T_SLO) ≥ 99.99%',
    example: 'Under steady-state 70/30 random 4 KiB R/W on a preconditioned `15.36 TB` enterprise SSD at `QD = 64`: a drive with `7%` over-provisioning and mixed streams shows `p50 = 110 µs` but `p9999 = 8.4 ms` (`76×` tail ratio) due to GC stalls; adding `28%` over-provisioning plus `FDP` isolation (`WAF 2.50 → 1.04`) and `WRR` (`HPW = 64`, `LPW = 4`) tightens `p9999` read latency to `480 µs` (`< 0.5 ms` SLA).',
    whyItMatters: 'Cloud providers and AI serving platforms sell latency SLOs, not raw peak IOPS; predictable `QoS` lets operators run drives at higher utilization without over-provisioning extra servers to absorb latency spikes.',
    levers: [
      'NVMe `WRR` + Urgent priority queue arbitration (`FID 01h`)',
      '`FDP` Reclaim Unit Handle stream isolation (`WAF → 1.0×`)',
      'Over-provisioning ratio (`7%` vs `28%` steady-state headroom)',
      '`SR-IOV` VF and `Endurance Group` multi-tenant isolation',
      'Thermal headroom avoiding `≥ 77 °C` throttling knees'
    ],
    related: ['tail-latency', 'iops', 'fdp', 'over-provisioning', 'latency-monitor', 'sriov']
  });

  /* ── 18. IOPS ───────────────────────────────────────────────────────────── */
  add({
    id: 'iops',
    term: 'IOPS',
    fullName: 'Input/Output Operations Per Second',
    aliases: ['IOPS'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'io-path',
    oneLine: 'The rate of discrete storage read or write commands completed per second, governed by Little’s Law (`Queue Depth ÷ Average Latency`) and bounded by NAND die parallelism and host submission overhead.',
    bigPicture: 'While large sequential transfers (like LLM checkpoint saves) are limited by raw PCIe bandwidth (`GB/s`), small-block random workloads (4 KiB training dataloader samples, RAG vector index walks, OLTP databases) are limited by `IOPS` — how many independent commands the host stack, PCIe doorbells, controller cores, and parallel NAND dies can turn over every second. Enterprise PCIe Gen5 NVMe SSDs reach `3.0–3.5M` 4 KiB random read IOPS, demanding lockless per-core queues (`blk-mq`, `io_uring`, `SPDK`) and deep `Queue Depth` to keep every flash die busy.',
    howItWorks: [
      'Little’s Law scaling: a single 4 KiB random read takes `~80 µs`, capping `QD = 1` at `1 / 0.00008 s = 12,500 IOPS`. Issuing concurrent requests across per-CPU queues (`OCP NVMe-CFG-5/6`: `≥ 1,023` queue pairs, `QD ≥ 1,024`) overlaps NAND `tR` across dozens of channels, dies, and planes.',
      'Physical NAND parallelism ceiling: peak random read IOPS is bounded by `(Channels × Dies_per_Channel × Planes_per_Die) ÷ tR`, whereas sustained random write IOPS is bounded by effective flash program bandwidth divided by `WAF`.',
      'Host CPU and interrupt bottleneck: at `3M IOPS`, legacy per-command interrupts and kernel syscalls saturate CPU cores; `MSI-X` interrupt coalescing, `io_uring` (`SQPOLL` + `IOPOLL`), and user-space `SPDK` polling eliminate context switches and amortize BAR0 doorbell MMIO writes.',
      'Throughput-vs-latency knee: increasing `Queue Depth` raises `IOPS` linearly until every NAND die or controller core saturates; pushing `QD` past saturation leaves `IOPS` flat while `Average Latency` and `Tail Latency` grow linearly with queue wait time.'
    ],
    formula: 'IOPS = Queue_Depth ÷ Latency_avg  (Little’s Law);   Bandwidth = IOPS × Transfer_Size;   Read_IOPS_max ≤ (Dies × Planes) ÷ tR',
    example: 'On a `16-channel × 4-die × 4-plane` (`256` independent planes) Gen5 x4 SSD with TLC `tR = 60 µs`: raw flash parallelism supports up to `256 / 60 µs = 4.27M` theoretical 4 KiB read IOPS, and PCIe Gen5 x4 (`~14.5 GB/s` usable) bounds 4 KiB throughput to `14.5 GB/s / 4,096 B = 3.54M IOPS`. Reaching `3.3M IOPS` at `100 µs` average latency requires `QD = 3,300,000 × 0.0001 = 330` in-flight commands spread across `8–16` CPU cores.',
    whyItMatters: 'Understanding how `IOPS` couples queue depth, latency, NAND die parallelism, and CPU polling efficiency lets architects size SSD counts and host driver stacks so GPUs never starve waiting on small random training or RAG reads.',
    levers: [
      'Queue depth tuning near saturation knee (Little’s Law)',
      '`io_uring IOPOLL` / `SPDK` polled queues vs `MSI-X` IRQs',
      'Doorbell batching amortizing PCIe `BAR0` MMIO writes',
      'Block size selection (`4 KiB` random IOPS vs `128 KiB` BW)',
      '`FDP` / over-provisioning cutting `WAF` for write IOPS'
    ],
    related: ['queue-depth', 'qos', 'tail-latency', 'nand-die', 'io-uring', 'spdk']
  });

  /* ── 19. SMBus / I3C ────────────────────────────────────────────────────── */
  add({
    id: 'smbus-i3c',
    term: 'SMBus / I3C',
    fullName: 'SMBus & MIPI I3C Out-of-Band Management Buses',
    aliases: ['SMBus', 'I3C'],
    exactOnly: true,
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    diagram: 'oob-mi',
    oneLine: 'Two-wire out-of-band sideband buses (`SMBus 100/400 kHz` and v2.7 `MIPI I3C 12.5 MHz`) connecting the BMC to each SSD’s Management Endpoint and VPD EEPROM independent of PCIe.',
    bigPicture: 'Datacenter BMCs must monitor drive temperatures, read `VPD` asset tags, verify `SPDM` identity, and pull crash logs even when the host CPU has crashed, the OS is locked up, or the PCIe link is held in `PERST#`. `SMBus` (System Management Bus, built atop `I2C`) and its high-speed successor `MIPI I3C Basic v1.1.1` (newly standardized in `OCP DSSD v2.7 §11.3`) provide a dedicated, low-pin-count, `3.3Vaux`-powered sideband path carrying `Appendix A Basic Management`, `VPD EEPROM` reads, and `MCTP`-framed `NVMe-MI 2.0+` / `SPDM 1.4` messages directly between the `DC-SCM` BMC and every drive bay.',
    howItWorks: [
      'SMBus/I2C baseline (`100 / 400 kHz`, `NVMe-MI-2/17/18/24`): frames `MCTP` (`Message Type 04h` = NVMe-MI with `IC = 1` CRC-32C `1EDC6F41h` MIC, up to `250 B` MTU) and PEC-protected `Appendix A Basic Management` registers (`00h–07h` status/temp, `Cmd 91` FW Lock, `Cmd 154` Error ID, `Cmd 243` Secure Boot failure), with mandatory `SMBus 3.3.1` `tTIMEOUT,MIN` hung-clock hardware reset.',
      'v2.7 `MIPI I3C Basic v1.1.1` (`12.5 MHz` SDR & HDR-DDR, `NVMe-MI-27/30..32`): replaces slow open-drain pull-ups with push-pull signaling, boosting 2-wire OOB bandwidth `~30–50×`, adding In-Band Interrupts (`IBI`) for push alerts (`TP6035a`), dynamic address assignment, multi-endpoint `TP6034a` MCTP bridging, and automatic fallback to SMBus on hung-clock recovery.',
      'High-speed `MCTP/PCIe VDM` companion (`NVMe-MI-3/19/20`): while `SMBus`/`I3C` excel at pre-boot polling, thermal loops, and `VPD` reads, multi-megabyte `LID 08h` telemetry dumps and OOB firmware downloads use `MCTP` over `PCIe Vendor-Defined Messages` sustaining `≥ 50 MiB/s`.',
      'v2.7 self-debugging (`Telemetry Event Classes 0Ch & 0Dh`): records sideband timeouts, PEC errors, arbitration losses, NACKs, and dropped `MCTP` packets with their 32-bit headers directly into `DA2` Event FIFOs so engineers can debug flaky backplanes.'
    ],
    formula: 'OOB Throughput: SMBus 400 kHz (~35–40 KiB/s, 250 B MTU)  ≪  I3C 12.5 MHz SDR/HDR-DDR (~1.2–2.5 MiB/s)  ≪  PCIe VDM (≥ 50 MiB/s)',
    example: 'In the IOPath OOB triage step, while the host CPU services inference traffic, the `DC-SCM` BMC sends an `MCTP` (`Type 04h`, `IC = 1` CRC-32C) `NVMe-MI` `Subsystem Health Status Poll (OPC 01h)` and tunneled `Admin Get Log Page` (`NMIMT = 02b`, `64 B` MTU) over `SMBus`/`I3C` to retrieve `Temp = 44 °C`, `LID C0h` (`SMART-7 Soft ECC = 1`), and `LID C3h` (`Read Bucket 3 = 1`) with zero PCIe TLPs and zero host CPU interrupts.',
    whyItMatters: 'A resilient, fast sideband bus is the nervous system of lights-out datacenter automation — enabling pre-boot `SPDM` attestation, closed-loop BMC fan control, and post-crash telemetry recovery when in-band PCIe is dead.',
    levers: [
      '`MIPI I3C` `12.5 MHz` SDR/HDR-DDR upgrade over `400 kHz` SMBus',
      'Hung-clock `tTIMEOUT,MIN` HW reset & I3C-to-SMBus fallback',
      '`MCTP` MTU sizing (`64 B` baseline vs `250 B` SMBus / `VDM`)',
      'v2.7 Telemetry Classes `0Ch` (SMBus/I3C) & `0Dh` (MCTP) FIFOs'
    ],
    related: ['nvme-mi', 'mctp', 'bmc', 'dc-scm', 'vpd', 'telemetry']
  });

  /* ── 20. VPD ────────────────────────────────────────────────────────────── */
  add({
    id: 'vpd',
    term: 'VPD',
    fullName: 'Vital Product Data (IPMI FRU EEPROM)',
    aliases: ['VPD', 'Vital Product Data'],
    caseSensitive: true,
    domain: 'ocp',
    pillar: 'specs',
    oneLine: 'Non-volatile hardware identity and capability metadata stored in an SSD’s `3.3Vaux` SMBus `IPMI FRU` EEPROM (`≥ 512 B`), readable by the BMC before host power-on.',
    bigPicture: 'Before a hyperscale server energizes main `12V` rails or boots an operating system, the `DC-SCM` BMC must know exactly what drive sits in every slot — its manufacturer, serial number, part number, PCIe lane/speed capability, and `PCM-1` Maximum Average Power budget — so it never overloads a chassis power supply or mismatches cooling curves. `OCP DSSD v2.7 §11.4` (`FRU-1..6`) mandates an on-drive `IPMI Platform Management FRU` `VPD` EEPROM (`≥ 512 B`, typically SMBus address `0x53`) powered on `3.3Vaux` standby so asset discovery works identically whether the host is running, crashed, or powered off.',
    howItWorks: [
      'Standby `3.3Vaux` hardware access: resides directly on the SSD’s sideband `SMBus`/`I2C` bus (address `0x53` by convention) alongside the `NVMe-MI` Management Endpoint, responding immediately in Host-Off (`S5`) state with zero main `12V` power or controller firmware boot required.',
      'Standardized `IPMI FRU` + NVMe MultiRecord layout (`FRU-1..6`): stores Common Header, Product Info (model, serial, part number, FRU file ID), and three mandatory NVMe-MI MultiRecords: `0Bh` NVMe (`20h` = 32 B, carrying SSD class and power limits), `0Ch` PCIe Port (`8h` = 8 B, max link speed/width), and `0Dh` Topology (`2h`/`7h`/`8h`, upstream connector and port wiring).',
      'Pre-boot power and thermal budgeting: the BMC parses `MultiRecord 0Bh`/`0Dh` and `PCM-1` MAP values across all populated bays to configure chassis fan tables and verify PSU capacity before releasing host power-on.',
      'Dual access paths: readable directly over raw `SMBus`/`I2C` EEPROM reads during standby or via `NVMe-MI` `VPD Read` (`OPC 05h`) / `VPD Write` (`OPC 06h`) commands over `MCTP`, enforcing write-protection on immutable factory identity areas.'
    ],
    formula: 'OCP VPD EEPROM ≥ 512 B (3.3Vaux @ 0x53) = IPMI FRU Header + Product Info + MultiRecords [0Bh (32 B) | 0Ch (8 B) | 0Dh (Topo)]',
    example: 'On a `1U` server sled in `S5` standby (`12V` main off, `3.3Vaux` active), the `DC-SCM` BMC scans SMBus `0x53` across `16` `E1.S` bays, reads each `512 B` `IPMI FRU VPD` (`MultiRecord 0Bh` = `20 W` MAP, `0Ch` = `PCIe Gen5 x4`, `0Dh` = `1C` upstream connector), confirms total storage power (`320 W`) fits the `350 W` sled budget, and publishes full asset serials to Redfish before host boot.',
    whyItMatters: 'Hardware-readable VPD eliminates blind rack bring-up, prevents power-supply trips from mis-slotted high-TDP drives, and guarantees accurate fleet asset tracking even for dead or unbootable SSDs.',
    levers: [
      '`IPMI FRU` MultiRecords `0Bh` (NVMe), `0Ch` (PCIe), `0Dh` (Topo)',
      '`3.3Vaux` S5 standby readability before `12V` main power-on',
      '`PCM-1` MAP power-budget validation by BMC at bring-up',
      '`NVMe-MI` `VPD Read/Write` (`05h`/`06h`) over `MCTP` vs SMBus'
    ],
    related: ['smbus-i3c', 'bmc', 'dc-scm', 'nvme-mi', 'edsff', 'ocp-dssd']
  });

})(typeof window !== 'undefined' ? window : globalThis);
