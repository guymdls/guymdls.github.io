/* ============================================================================
 * Suite Glossary — Flash & 3D NAND Domain (24 Full-Depth Entries)
 * Classic IIFE registration into global.SUITE_GLOSSARY_REG (zero ES modules)
 * ========================================================================== */
(function (global) {
  'use strict';
  var G = global.SUITE_GLOSSARY_REG || (global.SUITE_GLOSSARY_REG = []);
  function add(entry) { G.push(entry); }

  add({
    id: 'waf',
    term: 'WAF',
    fullName: 'Write Amplification Factor',
    aliases: ['Write Amplification', 'Write Amplification Factor', 'write amplification'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'waf',
    oneLine: 'Ratio of physical NAND bytes programmed by the SSD controller to logical bytes written by the host.',
    bigPicture: 'NAND flash cannot overwrite pages in place: data is programmed in 16 KiB pages but space can only be reclaimed by erasing multi-megabyte superblocks. Whenever the FTL copies surviving valid pages during garbage collection, wear leveling, or read-disturb refresh, the drive writes more physical bytes to flash than the host sent. WAF captures that exact multiplier, linking application write patterns directly to SSD endurance, sustained bandwidth, and tail latency.',
    howItWorks: [
      'Incoming host writes (`LBA` ranges) land in the PLP-backed write buffer and are packed sequentially into open `NAND page` stripes across active superblocks.',
      'Overwrites and `TRIM` / `Deallocate` commands mark older physical copies stale without erasing them, leaving closed superblocks with mixed valid and invalid pages.',
      'When free blocks drop below the watermark, `GC` selects a victim superblock, reads its surviving valid pages, and re-programs them into a fresh block before erasing the victim—adding internal flash writes on top of host traffic.',
      'Firmware exposes cumulative host logical writes via NVMe `SMART` (`LID 02h`) and physical media writes via OCP Cloud SSD `SMART` (`LID C0h`), letting operators measure fleet `WAF` continuously.'
    ],
    formula: 'WAF = Physical NAND Bytes Written ÷ Host Logical Bytes Written  (ideal = 1.00×)',
    example: 'In the IOPath GC comparison, the unisolated `gc-std` workload commits `16 KiB` of host writes while `GC` relocates `24 KiB` of surviving neighbor pages, yielding `WAF = (16 + 24) ÷ 16 = 2.50×`; switching to `gc-fdp` isolates lifetimes by Reclaim Unit Handle (`RUH`) so `0 B` are relocated (`WAF = 1.00×`). In production enterprise SSDs, sequential `ZNS` holds `1.00×` and `FDP`-tagged mixed workloads run `1.02–1.12×`, whereas unisolated random writes commonly sustain `2.5–5.0×`.',
    whyItMatters: 'Every extra `1×` of `WAF` linearly divides effective `DWPD` and `TBW` endurance while stealing internal `ONFI` channel bandwidth from foreground host I/O. On `61.44 TB` `QLC` AI data-lake drives, cutting `WAF` from `3.4×` to `1.06×` more than triples drive lifetime and eliminates multi-millisecond `GC`-induced read tail-latency storms.',
    levers: [
      'Isolate hot, warm, and cold data lifecycles using NVMe `FDP` Reclaim Unit Handles (`RUH`) or `ZNS` sequential zones.',
      'Increase drive `over-provisioning` (e.g., `14.5%` to `37.4%` raw spare) so `GC` victims hold fewer valid pages per erase.',
      'Issue timely `TRIM` / `Deallocate` commands (`OPC 09h`) and align writes to `NAND page` or `16 KiB` Indirection Unit boundaries.',
      'Track live Device-Level Write Amplification via OCP `SMART` `LID C0h` Physical Media Units Written divided by Host Data Units Written.'
    ],
    related: ['gc', 'ftl', 'over-provisioning', 'fdp', 'zns', 'tbw']
  });

  add({
    id: 'ftl',
    term: 'FTL',
    fullName: 'Flash Translation Layer',
    aliases: ['Flash Translation Layer', 'flash translation layer'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'ftl',
    oneLine: 'Controller firmware layer that virtualizes append-only 3D NAND erase physics into a standard random-access NVMe block device.',
    bigPicture: 'Operating systems and databases expect overwriteable `4 KiB` sectors addressed by flat `LBA`s, whereas `3D NAND` must be written sequentially in `NAND page`s and erased in multi-megabyte superblocks with finite P/E endurance. Running on the SSD controller’s multi-core embedded CPUs, the `FTL` bridges that gap by translating `LBA`s to `PPA`s, striping data across channels and dies, and orchestrating `GC`, wear leveling, bad-block retirement, and power-loss recovery.',
    howItWorks: [
      'On NVMe Write (`OPC 01h`), the `FTL` stages data in PLP-protected `SRAM`/`DRAM` buffers and allocates sequential `PPA`s across an open superblock spanning all `ONFI` channels and `NAND die`s.',
      'Firmware atomically updates the `L2P` mapping table in `DRAM`, logs the delta to a flash-backed mapping journal, and clears the stale `PPA` bit in the old superblock’s valid-page bitmap.',
      'On NVMe Read (`OPC 02h`), a single `L2P` lookup resolves the target channel, die, plane, block, and page; if `LDPC` fails after soft retries, the `FTL` reconstructs the frame from die-level XOR RAID parity.',
      'Background tasks execute `GC`, dynamic/static `wear-leveling`, `read-disturb` patrol scrubs, and bad-block remapping while pacing media ops so foreground host reads keep deterministic `QoS`.'
    ],
    formula: 'Effective Host Write BW ≈ Aggregate NAND Program BW ÷ WAF  (DRAM L2P ≈ 1 GiB per 1 TB at 4 KiB IU)',
    example: 'On a `15.36 TB` Gen5 enterprise SSD with `8` `ONFI` channels, `64`–`128` `NAND die`s, and a `16 GiB` `LPDDR5` cache, the `FTL` maps `3.75 billion` `4 KiB` `LBA`s across striped superblocks. Random `4 KiB` reads resolve `LBA → PPA` in `<100 ns` via `DRAM`, keeping total device read latency near `65 µs` while coordinating 8-channel interleaving up to `14.5 GB/s`.',
    whyItMatters: 'Because every host I/O passes through the `FTL`, its indirection granularity, lock contention, and `GC` pacing govern steady-state `IOPS`, `p99.99` `tail-latency`, and `DRAM` BOM cost. Modern `FDP` and `ZNS` standards exist specifically to pass host data-lifetime intent into the `FTL` rather than forcing firmware heuristics to guess blindly.',
    levers: [
      'Choose Indirection Unit (`IU`) granularity (`4 KiB` vs. `16 KiB` on dense `QLC`) to trade `4×` smaller `DRAM` footprint against sub-IU read-modify-write penalties.',
      'Adopt `FDP` (`RUH` placement hints) or `ZNS` to remove data-temperature guessing from `FTL` block allocation.',
      'Size `PLP` holdup capacitance to flush both dirty write buffers and `L2P` journal deltas under worst-case end-of-life NAND program times.',
      'Enable read-priority scheduling and NAND program/erase suspend so urgent host reads preempt multi-millisecond `GC` erases.'
    ],
    related: ['l2p', 'gc', 'waf', 'wear-leveling', 'fdp', 'dram']
  });

  add({
    id: 'l2p',
    term: 'L2P',
    fullName: 'Logical-to-Physical Mapping Table',
    aliases: ['Logical-to-Physical', 'L2P table', 'logical-to-physical'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'ftl',
    oneLine: 'Indirection array maintained by the FTL that maps every host LBA indirection unit to its current physical NAND page address (PPA).',
    bigPicture: 'Because flash pages are written out-of-place and relocated whenever `GC` or wear leveling reclaims a superblock, a logical block’s physical address changes continually. The `L2P` table decouples the host’s fixed `LBA` address space from shifting physical `PPA` coordinates, allowing unmodified filesystems and databases to overwrite data seamlessly on append-only flash.',
    howItWorks: [
      'The `L2P` table is indexed directly by `LBA ÷ IU_sectors`; each 4-byte (or 5–8 byte on ultra-high-capacity drives) entry stores a bit-packed `PPA` encoding `{channel, die, plane, block, page, offset}` plus state flags.',
      'Enterprise datacenter SSDs hold the full active `L2P` table in inline-ECC `DRAM` so random reads translate `LBA → PPA` in one `~60–100 ns` lookup without extra flash metadata fetches.',
      'Each host write or `GC` move atomically updates the `DRAM` entry and records a mapping delta; reverse physical-to-logical (`P2L`) metadata inside each open superblock allows rapid `L2P` reconstruction after sudden power loss.',
      'High-capacity `QLC` drives shrink `DRAM` cost by widening the Indirection Unit (`IU`) from `4 KiB` to `16 KiB`, while `ZNS` offloads fine-grained mapping to the host and cuts controller `L2P` `DRAM` by roughly `75%`.'
    ],
    formula: 'L2P Size = (User Capacity ÷ Indirection Unit Size) × Entry Width  (≈ 1 GiB/TB at 4 KiB IU, 4 B/entry)',
    example: 'A `15.36 TB` enterprise `TLC` SSD with a `4 KiB` `IU` tracks `15.36 × 10¹² ÷ 4,096 = 3.75 × 10⁹` entries; at `4 bytes` per `PPA` pointer, the table consumes `15.0 GB` (`~13.97 GiB`), fitting inside a `16 GiB` `LPDDR5` cache. Scaling to a `61.44 TB` `QLC` drive at `4 KiB` `IU` would require `15.0 × 10⁹` entries × `5 bytes` = `75 GB` of `DRAM`, so controllers widen the `IU` to `16 KiB` (`3.75 × 10⁹` entries × `4 bytes` = `15.0 GB`), cutting `DRAM` requirements by `5×`.',
    whyItMatters: 'On high-IOPS databases and disk-backed AI vector indexes (`DiskANN`), an `L2P` cache miss forces a second flash read before data retrieval, nearly doubling `p99` read latency. At `61.44–122.88 TB` capacities, `L2P` `DRAM` is a major BOM cost and idle-power driver, making `IU` alignment and host-managed placement decisive architectural levers.',
    levers: [
      'Match application write sizes to the drive’s Indirection Unit (`16 KiB` on dense `QLC` drives) to avoid sub-IU read-modify-write overhead.',
      'Require inline `SECDED` `ECC` and background scrubbing on `DRAM` so single-bit memory flips never cause silent `L2P` pointer corruption.',
      'Adopt `ZNS` on sequential cold/warm tiers to slash controller `L2P` `DRAM` footprint and idle power.',
      'Keep active hot working sets inside the cached `L2P` slice when operating DRAM-less or Host Memory Buffer (`HMB`) boot drives.'
    ],
    related: ['ftl', 'lba', 'ppa', 'dram', 'zns', 'qlc']
  });

  add({
    id: 'gc',
    term: 'GC',
    fullName: 'Garbage Collection',
    aliases: ['Garbage Collection', 'garbage collection'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'waf',
    oneLine: 'Background FTL process that copies valid pages out of fragmented erase blocks so those blocks can be erased and reused for new writes.',
    bigPicture: 'Because `3D NAND` can only free storage by erasing an entire multi-megabyte `erase-block` or superblock, invalidated pages stay trapped alongside live data after overwrites and deletes. Garbage Collection continuously harvests partially stale superblocks to keep a pool of clean erased blocks ready for incoming host writes—at the cost of extra internal media writes (`WAF`) and `ONFI` channel contention.',
    howItWorks: [
      'When the free superblock pool falls below a firmware trigger watermark, `GC` ranks closed victim candidates using greedy (lowest valid-page ratio `v`) or cost-benefit (valid ratio weighted by block age) heuristics.',
      'The controller reads every surviving valid `NAND page` from the victim superblock, verifies it through `LDPC`, and writes those pages sequentially into a dedicated `GC` destination superblock.',
      'As each relocated page commits, the `FTL` atomically swaps its `L2P` entry to the new `PPA` while guarding against concurrent host overwrites to the same `LBA`.',
      'Once zero valid pages remain, firmware issues a multi-plane block erase (`tBERS ≈ 3–10 ms`) across all member dies, increments P/E counters, and returns the clean superblock to the free pool.'
    ],
    formula: 'Steady-State GC WAF = 1 ÷ (1 − v)   where v = Valid Page Fraction of Reclaimed Victim Block',
    example: 'In the IOPath `gc-std` trace, a fragmented victim block with `60%` valid pages (`v = 0.60`) forces `24 KiB` of `GC` copies to clear space for `16 KiB` of host writes (`WAF = 1 ÷ (1 − 0.60) = 2.50×`), colliding with foreground reads on shared dies. Under `gc-fdp`, hot and cold lifecycles land in separate Reclaim Unit Handles so victims expire completely (`v = 0.00`, `0 B` copied, `WAF = 1.00×`); production fleets typically see `2.5–5.0×` unisolated vs. `1.02–1.12×` with `FDP` and `1.00×` with `ZNS`.',
    whyItMatters: 'Unchecked `GC` is the leading driver of sustained write-throughput collapse and multi-millisecond `p99.9` read `tail-latency` spikes on enterprise SSDs under mixed read/write load. Keeping victim valid ratios near zero via `FDP`, `ZNS`, or `over-provisioning` directly protects both service `QoS` and 5-year flash endurance.',
    levers: [
      'Isolate write streams by expected lifetime with NVMe `FDP` (`RUH`) or `ZNS` so entire superblocks invalidate together (`v → 0`).',
      'Allocate higher `over-provisioning` (`14.5%` to `37.4%`) to lower the valid-page ratio of the best available `GC` victim.',
      'Use NAND Program/Erase Suspend and read-priority queues so urgent `4 KiB` host reads preempt `GC` erases.',
      'Send `TRIM` / `Deallocate` (`OPC 09h`) promptly after file deletions or LSM-tree compactions to keep valid-page bitmaps accurate.'
    ],
    related: ['waf', 'over-provisioning', 'erase-block', 'fdp', 'trim-deallocate', 'tail-latency']
  });

  add({
    id: 'over-provisioning',
    term: 'Over-Provisioning',
    fullName: 'Spare NAND Capacity (Over-Provisioning)',
    exactOnly: true,
    aliases: ['Over-Provisioning', 'Over-provisioning', 'over-provisioning'],
    caseSensitive: false,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Physical NAND flash capacity withheld from host-addressable LBA space to give the FTL breathing room for GC, wear leveling, and bad-block sparing.',
    bigPicture: 'Enterprise SSDs populate binary-gibibyte raw NAND arrays (e.g., `16 TiB`) while exposing smaller decimal-terabyte user capacities (such as `15.36 TB` or `12.80 TB`). That hidden capacity reserve—`Over-Provisioning`—gives the `FTL` extra clean superblocks to absorb burst writes, drives down victim valid-page ratios during `GC`, and supplies spare blocks to retire worn-out cells over a 5-year warranty.',
    howItWorks: [
      'A baseline `7.37%` spare margin exists automatically from the binary-to-decimal unit gap (`1 TiB = 1.0995 TB` vs. `1 TB = 10¹² B`), before any additional enterprise reserve is allocated.',
      'Vendors tune endurance tiers on identical NAND hardware by withholding more raw space: `15.36 TB` (`1 DWPD`) holds `14.5%` total `OP` over `16 TiB` raw, while `12.80 TB` (`3 DWPD`) dedicates `37.4%` `OP`.',
      'More spare blocks increase the probability that the `FTL`’s greedy `GC` picker finds heavily invalidated victim blocks, reducing steady-state random `WAF` non-linearly.',
      'Operators can add dynamic host-side `OP` at any time by formatting a smaller NVMe `namespace` or leaving unallocated, `TRIM`med space outside active partitions.'
    ],
    formula: 'OP (%) = ((Raw Physical NAND Bytes − Host User Bytes) ÷ Host User Bytes) × 100',
    example: 'A drive built with `16 TiB` (`17.592 TB`) of raw `3D TLC` formatted to `15.36 TB` (`1 DWPD`) provides `((17.592 − 15.36) ÷ 15.36) × 100 = 14.5%` `OP`, sustaining `4 KiB` random `WAF ≈ 3.5–4.0×`. Reformatting the exact same hardware to `12.80 TB` (`3 DWPD`) raises `OP` to `((17.592 − 12.80) ÷ 12.80) × 100 = 37.4%`, roughly halving steady-state random `WAF` (`~1.8–2.1×`) and doubling sustained random-write `IOPS`.',
    whyItMatters: 'Trading 15–20% usable capacity for higher `OP` can double sustained random-write `IOPS`, halve `WAF`, and tame `p99.9` read latency on transactional databases and write-heavy AI tiers. Conversely, adopting `FDP` or `ZNS` lets hyperscalers reclaim excess `OP` back into usable `$/TB` because stream isolation already keeps `WAF` near `1.0×`.',
    levers: [
      'Select factory capacity points (`15.36 TB` 1-DWPD vs. `12.80 TB` 3-DWPD on `16 TiB` raw NAND) aligned to actual daily write intensity.',
      'Create dynamic host-side `OP` via NVMe `namespace` sizing or `TRIM`med free partitions when mixed-workload tail latency spikes.',
      'Pair lower `OP` with `FDP` or `ZNS` on capacity tiers to maximize usable storage per rack without random-write `GC` penalties.',
      'Reserve a dedicated `2–4%` bad-block sparing pool so late-life block retirements never quietly cannibalize `GC` headroom.'
    ],
    related: ['waf', 'gc', 'dwpd', 'tbw', 'namespace', 'fdp']
  });

  add({
    id: 'trim-deallocate',
    term: 'TRIM / Deallocate',
    fullName: 'NVMe Dataset Management Deallocate (TRIM)',
    aliases: ['TRIM', 'Deallocate', 'Dataset Management'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Host hint telling the SSD FTL that specified LBA ranges no longer hold live data and do not need to be preserved during GC.',
    bigPicture: 'When a filesystem deletes a file or an LSM-tree discards a compacted SSTable, it normally updates only its own metadata, leaving the SSD unaware that those `LBA`s are dead. Without `TRIM`—implemented in NVMe as the Dataset Management command (`OPC 09h`) with the Attribute Deallocate (`AD`) bit set—the `FTL` wastes endurance and flash bandwidth repeatedly relocating deleted pages during `GC`.',
    howItWorks: [
      'The OS (`fstrim`, `mount -o discard=async`) or block driver packs up to `256` `{Context Attributes, Length, Starting LBA}` range descriptors into a host `DMA` buffer and submits NVMe Dataset Management (`OPC 09h`) with `CDW11` bit `2` (`AD = 1`).',
      'The `FTL` marks the targeted `L2P` entries as unmapped and clears their bits in each superblock’s valid-page bitmap—without executing an immediate high-latency NAND erase.',
      'Subsequent `GC` passes skip every deallocated page completely, shrinking victim valid-page ratios and enabling fully invalidated superblocks to erase with zero page copies.',
      'Reads to deallocated `LBA`s bypass NAND and return deterministic zeros (when advertised in the namespace `DLFEAT` field); NVMe Write Zeroes (`OPC 08h`, `DEAC = 1`) provides a similar metadata-only clear.'
    ],
    formula: 'Effective Spare Capacity = Static OP + Unmapped (Deallocated) Host LBA Capacity',
    example: 'On a `15.36 TB` SSD (`17.592 TB` raw) holding `11.52 TB` of live data (`75%` full) and `3.84 TB` of deleted extents, omitting `TRIM` forces the `FTL` to treat all `15.36 TB` as valid (`14.5%` effective `OP`, `WAF ≈ 3.6×`). Issuing `Dataset Management` (`OPC 09h`, `AD = 1`) across the `3.84 TB` deleted range raises effective spare margin to `((17.592 − 11.52) ÷ 11.52) = 52.7%`, cutting steady-state `WAF` below `1.6×`.',
    whyItMatters: 'Prompt deallocation acts as free dynamic `over-provisioning`, lowering `WAF`, sustaining write speeds, and smoothing `tail-latency` after large checkpoint deletions or table drops. Poorly paced synchronous discard on every tiny unlink, however, can contend with `L2P` locks and hurt `QoS`, which is why production Linux fleets favor `discard=async` or periodic `fstrim`.',
    levers: [
      'Use `mount -o discard=async` or scheduled `fstrim` instead of synchronous per-unlink discard to avoid `L2P` lock stalls.',
      'Verify namespace `DLFEAT` (Deallocate Logical Block Features) so databases know whether deallocated reads deterministically return `0x00`.',
      'Issue explicit deallocate ranges after deleting large AI training checkpoints (`dcp`) or completing LSM-tree compactions.',
      'Batch up to `256` LBA ranges per `OPC 09h` command to amortize submission-queue and `doorbell` overhead.'
    ],
    related: ['gc', 'waf', 'l2p', 'over-provisioning', 'lba', 'namespace']
  });

  add({
    id: 'wear-leveling',
    term: 'Wear Leveling',
    fullName: 'Flash Wear Leveling (Dynamic & Static)',
    aliases: ['Wear Leveling', 'wear-leveling', 'wear leveling'],
    caseSensitive: false,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'FTL algorithm that spreads program/erase (P/E) cycles evenly across all NAND erase blocks so no subset wears out prematurely.',
    bigPicture: 'Every high-voltage program and erase cycle permanently traps trace charge inside a flash cell’s tunnel dielectric, capping `3D TLC` blocks at roughly `1,500–3,000` P/E cycles and `QLC` at `~500–1,500` cycles. Without wear leveling, frequently overwritten logs or metadata would burn through a small fraction of blocks while static cold files sit at cycle 1, killing the entire SSD far ahead of its warranted `TBW`.',
    howItWorks: [
      'The `FTL` persists an erase-count table across all superblocks and continuously tracks wear spread `ΔPE = PE_max − PE_min` across the media pool.',
      'Dynamic wear leveling steers incoming host writes toward the lowest-erase-count free blocks, equalizing wear among actively modified data with zero extra `WAF`.',
      'Static wear leveling periodically identifies cold, rarely updated blocks whose erase count lags behind the drive average beyond a threshold (e.g., `ΔPE > 50–100`), migrates that cold data onto high-wear blocks, and releases the fresh low-wear blocks back to hot writes.',
      'Health counters report aggregate wear in NVMe `SMART` (`LID 02h` Percentage Used) and granular min/max/average erase counts in OCP `SMART` (`LID C0h`) and `telemetry` logs.'
    ],
    formula: 'Wear Spread ΔPE = PE_max − PE_min   (Healthy Fleet Target: ΔPE ≤ 5–10% of rated P/E)',
    example: 'On a `15.36 TB` `TLC` drive (`17.59 TB` raw, rated `3,000` P/E) where `80%` (`12.29 TB`) stores frozen AI model weights (`PE = 1`) and `20%` (`3.07 TB`) takes heavy churn, dynamic wear leveling alone confines all erases to the remaining `5.30 TB` of hot + `OP` flash, exhausting those blocks at `5.30 TB × 3,000 = 15.9 PB` of media writes. Static wear leveling rotates the frozen `12.29 TB` onto worn blocks so all `17.59 TB` share wear evenly up to `52.8 PB`—a `3.3×` endurance gain for `<3%` extra `WAF`.',
    whyItMatters: 'Even wear distribution keeps raw bit error rates tightly clustered within `LDPC` margins across every die and prevents premature bad-block pool exhaustion. Over-eager static swapping, however, adds background `WAF` and heat, so enterprise firmware carefully gates cold migrations behind wear-delta thresholds and low-load windows.',
    levers: [
      'Tune static wear-leveling `ΔPE` thresholds to unlock full-array endurance without triggering unnecessary cold-data churn.',
      'Inspect min/max/average erase-count histograms in OCP `SMART` (`LID C0h`) and `telemetry` during drive qualification.',
      'Separate write-heavy scratch workloads from cold archive volumes using distinct `Endurance Group`s when isolating wear domains.',
      'Verify static migration respects `FDP` Reclaim Unit boundaries so moved cold blocks never mix back into hot write streams.'
    ],
    related: ['ftl', 'erase-block', 'waf', 'tbw', 'dwpd', 'endurance-group']
  });

  add({
    id: 'read-disturb',
    term: 'Read Disturb',
    fullName: 'NAND Read Disturb Stress',
    aliases: ['Read Disturb', 'read disturb', 'read-disturb'],
    caseSensitive: false,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Cumulative threshold-voltage drift induced in unselected cells of a NAND erase block when neighboring pages are read repeatedly.',
    bigPicture: 'To sense a single target wordline inside a `3D NAND` vertical string, every unselected wordline in that same erase block must be biased with a high pass voltage (`V_pass ≈ 6–8 V`) so unselected cells conduct as pass transistors. Although far below program voltage (`~20 V`), hundreds of thousands of `V_pass` pulses gently tunnel stray electrons into unselected low-`V_t` cells, steadily elevating raw bit error rates until data must be relocated and refreshed.',
    howItWorks: [
      'Each page read biases the target wordline at `V_read` (`0–5 V`) while pulsing `V_pass` (`~6–8 V`) across all other wordlines sharing the same `erase-block`.',
      'Weak electric-field tunneling shifts the threshold voltage (`V_t`) of erased and low-state cells upward, shrinking the sensing gap between neighboring `TLC` (8-state) or `QLC` (16-state) levels.',
      'The `FTL` maintains per-block read counters and monitors live `LDPC` bit-error counts; crossing either a read-count limit (typically `~10⁵–10⁶` reads on `TLC`, tighter on `QLC` and near end-of-life) or an `RBER` threshold triggers read reclaim.',
      'Read reclaim copies all valid pages in the stressed block to a fresh erased block—restoring sharp `V_t` distributions—and erases the old block, adding a small increment of background `WAF`.'
    ],
    formula: 'Read Reclaim Trigger: Block Reads ≥ N_RD_thresh   OR   LDPC Corrected Bits ≥ RBER_scrub_thresh',
    example: 'Suppose an AI `RAG` / `DiskANN` service fires `500,000` random `4 KiB` reads/s at a hot `64 MiB` upper-graph layer residing on `2` superblocks (`250,000` reads/s per superblock). Without host-side caching, each superblock crosses a `500,000`-read `QLC` disturb threshold every `2.0 seconds`, triggering continuous read-reclaim rewrites and `p99.9` latency jitter on a `100%` read-only workload.',
    whyItMatters: 'Even purely read-only fleets—such as hot model-weight servers, feature stores, or boot images—can suffer hidden write amplification and `tail-latency` spikes from read-reclaim storms if tiny address ranges absorb relentless reads. Because `QLC` packs 16 tightly spaced `V_t` states per cell, its read-disturb budget is substantially tighter than `TLC` or `SLC`.',
    levers: [
      'Cache ultra-hot read structures (vector-index top layers, B-tree roots, hot KV blocks) in host `DRAM` or `CXL` memory to break tight NAND read loops.',
      'Monitor OCP `SMART` (`LID C0h`) physical media writes on read-only tiers to detect hidden read-reclaim activity early.',
      'Place high-read-density hot partitions on `TLC` rather than `QLC` where tiny blocks absorb millions of reads per hour.',
      'Use `RBER`-adaptive reclaim thresholds alongside static read counters so healthy early-life blocks avoid unnecessary relocations.'
    ],
    related: ['nand-flash', 'erase-block', 'ldpc', 'qlc', 'waf', 'ftl']
  });

  add({
    id: 'nand-flash',
    term: '3D NAND',
    fullName: '3D NAND Flash Memory',
    aliases: ['3D NAND', 'NAND Flash', 'NAND flash', 'NAND'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'nand-geo',
    oneLine: 'Non-volatile semiconductor memory that stores bits as trapped electric charge in vertically stacked arrays of charge-trap or floating-gate cells.',
    bigPicture: '`3D NAND` replaced planar 2D flash by etching vertical channel pillars through 200+ stacked oxide-conductor wordline layers, scaling volumetric density upward without shrinking cell dimensions into unmanageable electron-counting noise. Every architectural constraint of an enterprise SSD—from `FTL` indirection and `GC` to `LDPC` `ECC` and `PLP` capacitors—originates directly from `3D NAND`’s asymmetric read, program, and erase physics.',
    howItWorks: [
      'Vertical channel pillars pierce `176` to `300+` stacked wordline layers; each intersection acts as a charge-trap transistor whose stored charge shifts threshold voltage (`V_t`) into `2^b` discrete levels (`b = 1` `SLC`, `3` `TLC`, `4` `QLC`).',
      'Programming uses Incremental Step Pulse Programming (`ISPP`), stepping `~15–22 V` pulses with verify reads until cells settle inside target `V_t` windows (`tProg ≈ 300–600 µs` on `TLC`, `1–3 ms` on `QLC`).',
      'Reading biases the target wordline across reference voltages while holding unselected layers at `V_pass`, latching sensed bits into on-die page registers (`tR ≈ 35–60 µs` on `TLC`, `75–120 µs` on `QLC`).',
      'Erasing applies a reverse high-voltage pulse across an entire multi-megabyte `erase-block` (`tBERS ≈ 3–10 ms`), draining trapped charge simultaneously before any page in that block can be programmed again.'
    ],
    formula: 'Die Capacity = Planes × Blocks/Plane × Pages/Block × Page Size × Bits/Cell  (typically 1–2 Tb per 232L+ die)',
    example: 'A `15.36 TB` enterprise `E3.S` SSD built from `232`-layer `3D TLC` (`1 Tb = 128 GiB` per die) populates `128` thinned dies across `12` BGA packages (`16 TiB` raw) using CMOS-under-Array (`CuA`) periphery and `8` parallel `ONFI` channels to deliver `14.5 GB/s` sequential reads and `3.3M` `4 KiB` random `IOPS`.',
    whyItMatters: 'Vertical layer scaling (`232L → 300L+`) drives the `$/TB` and rack-density economics behind petabyte-scale AI data lakes and all-flash clusters, while multi-plane dies and High Bandwidth Flash (`HBF`) push concurrency higher. Mastering `3D NAND` physics (`tR`, `tProg`, `tBERS`, cross-temperature `V_t` drift, and retention wear) is essential for tuning enterprise `QoS` and reliability.',
    levers: [
      'Match cell density (`SLC`, `TLC`, `QLC`) to workload write rate (`DWPD`) and `p99.9` latency requirements.',
      'Control thermal delta between write and read temperatures (`~40–65°C` nominal): extreme write-hot / read-cold swings widen `V_t` drift and `RBER`.',
      'Scale channel count, die count, and 4-to-6-plane interleaving to hide `tR` and `tProg` behind high queue-depth concurrency.',
      'Pair `3D NAND` arrays with die-level XOR RAID parity so individual block, plane, or stacked-die failures recover transparently.'
    ],
    related: ['nand-die', 'nand-plane', 'erase-block', 'nand-page', 'tlc', 'qlc']
  });

  add({
    id: 'nand-die',
    term: 'NAND Die',
    fullName: 'NAND Flash Die (Logical Unit / LUN)',
    exactOnly: true,
    aliases: ['NAND die', 'NAND dies', 'flash die', 'NAND LUN'],
    caseSensitive: false,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'nand-geo',
    oneLine: 'Smallest independently schedulable NAND flash chip inside a BGA package, executing one command sequence at a time across its planes.',
    bigPicture: 'Multiple ultra-thin `NAND die`s (typically `4`, `8`, or `16`) are staircase-stacked inside each BGA flash package and wire-bonded to a shared `ONFI` channel. Each die (called a `LUN` in `ONFI`) owns an independent state machine, address decoder, and high-voltage charge pump, making die-level interleaving across channels the primary engine of SSD `IOPS` and bandwidth scaling.',
    howItWorks: [
      'An enterprise controller drives `8` or `16` parallel `ONFI` channels, with `4–16` stacked `NAND die`s sharing each channel via Chip Enable (`CE#`) pins and `LUN` addresses.',
      'While Die `0` on Channel `0` is internally busy sensing (`tR ≈ 45 µs`) or programming (`tProg ≈ 450 µs`), the controller immediately dispatches commands or transfers data to Die `1`, Die `2`, and Die `3` on the same channel.',
      'Because only one die per channel drives the 8-bit `DQ` bus at a time, short `DMA` bursts (`~1.3 µs` per `4 KiB` codeword at `3600 MT/s`) pipeline cleanly inside sibling dies’ array-busy windows.',
      'Firmware stripes superblocks horizontally across dies on distinct channels—dedicating one die to XOR RAID parity—so both throughput and fault isolation scale with total die count.'
    ],
    formula: 'Channel Interleaved Read IOPS ≈ min(1 ÷ t_DMA,  N_dies × N_planes ÷ (tR + t_DMA))',
    example: 'On an 8-channel SSD with `8` `1 Tb` `TLC` dies per channel (`64` dies = `8 TiB` raw) running `tR = 45 µs` and a `3600 MT/s` `ONFI 5.2` bus (`~1.3 µs` per `4 KiB` codeword), a single die tops out near `~21,600` single-plane `4 KiB` reads/s. Interleaving all `64` dies with 4-plane independent reads scales raw array capability past `3M+ IOPS`, moving the bottleneck to controller cores and the `PCIe` Gen5 host link.',
    whyItMatters: 'Lower-capacity SKUs in the same SSD family frequently exhibit much lower write throughput and higher read `tail-latency` because fewer `NAND die`s are populated per channel, starving die interleaving. Conversely, stacking 16+ dies on a single channel raises pin capacitance and can require `ONFI` frequency derating or flash buffer chips (`FBC`).',
    levers: [
      'Audit die population across SKU capacities (`3.84 TB` vs. `15.36 TB`)—fewer dies directly limit sustained write bandwidth and `QoS`.',
      'Watch die density transitions (`1 Tb` to `2 Tb` dies): doubling die capacity at fixed drive size halves die count and parallelism unless plane count doubles.',
      'Enable die-level Program/Erase Suspend so incoming host reads to a busy die preempt `450 µs` programs or `5 ms` erases.',
      'Stripe superblock XOR RAID parity across independent `NAND die`s and BGA packages to survive whole-die failures seamlessly.'
    ],
    related: ['nand-flash', 'nand-plane', 'onfi', 'iops', 'queue-depth', 'tail-latency']
  });

  add({
    id: 'nand-plane',
    term: 'NAND Plane',
    fullName: 'NAND Flash Plane (Multi-Plane Array)',
    exactOnly: true,
    aliases: ['NAND plane', 'NAND planes', 'multi-plane'],
    caseSensitive: false,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'nand-geo',
    oneLine: 'Semi-independent sub-array inside a NAND die with its own page register and cache buffer, allowing simultaneous multi-plane operations.',
    bigPicture: 'Each `NAND die` is partitioned internally into `2`, `4`, or `6` `NAND plane`s, each equipped with dedicated sense amplifiers and SRAM page/cache registers. Issuing concurrent multi-plane commands multiplies per-die write and erase bandwidth, while Independent Plane Read (`IPR`) on modern 4- and 6-plane dies lets a single die serve multiple unrelated `4 KiB` random reads simultaneously.',
    howItWorks: [
      'Every plane contains thousands of `erase-block`s along with its own `16 KiB+` data register and secondary cache register for overlapped bus transfers.',
      'In synchronized multi-plane program or erase, the controller targets aligned block/page offsets across all `4` planes at once, programming `4 × 16 KiB = 64 KiB` within a single `tProg` pulse window.',
      'Modern 4-plane and 6-plane `3D NAND` supports Independent Plane Read (`IPR` / Async Multi-Plane Read), allowing planes on one die to sense unrelated block and page addresses concurrently.',
      'Data still serializes out of the die over one shared 8-bit `ONFI` `DQ` bus, while each plane’s cache register overlaps `DQ` transfer of page `N` with array sensing of page `N + 1`.'
    ],
    formula: 'Die Program BW = (N_planes × Page Size) ÷ tProg   (e.g., 4 × 16 KiB ÷ 400 µs ≈ 164 MB/s per die)',
    example: 'On a 4-plane `3D TLC` die with `16 KiB` pages and `tProg = 400 µs`, single-plane writes deliver only `16,384 B ÷ 400 µs ≈ 41 MB/s`; 4-plane concurrent programming quadruples throughput to `~164 MB/s` per die (`~10.5 GB/s` across `64` dies). With Independent Plane Read enabled on 6-plane dies, random `4 KiB` reads targeting different planes on the same die overlap their `45 µs` `tR` sense windows instead of queuing serially, sharply cutting `p99.9` latency.',
    whyItMatters: 'Scaling from 2-plane to 4-plane and 6-plane dies allows ultra-dense `1 Tb` and `2 Tb` flash chips to preserve high random-read `IOPS` and sequential write speeds without shrinking die capacity. The trade-off is wider minimum write-stripe granularity, increasing controller write-buffer `SRAM` and `PLP` flush energy per open stream.',
    levers: [
      'Coalesce host writes into full multi-plane page stripes (`N_planes × 16 KiB`, e.g., `64 KiB`) before committing to flash for peak program efficiency.',
      'Exploit Independent Plane Read (`IPR`) in firmware scheduling so concurrent random `4 KiB` reads on one die do not serialize behind a single plane.',
      'Bound the count of simultaneously open `FDP` Reclaim Units / superblocks to keep multi-plane write-buffer `SRAM` and `PLP` flush budgets in spec.',
      'Stripe hot read datasets across planes via `FTL` placement to minimize intra-die read head-of-line blocking.'
    ],
    related: ['nand-die', 'nand-flash', 'erase-block', 'nand-page', 'iops', 'plp']
  });

  add({
    id: 'erase-block',
    term: 'Erase Block',
    fullName: 'NAND Erase Block / Superblock',
    exactOnly: true,
    aliases: ['erase block', 'erase blocks', 'erase-block', 'superblock', 'superblocks'],
    caseSensitive: false,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'nand-geo',
    oneLine: 'Smallest physical unit of NAND flash that can be erased (tens of MiB), grouped by the FTL across dies into multi-GiB superblocks.',
    bigPicture: 'Although `3D NAND` reads and programs in `16 KiB` pages, the electrical erase pulse clears an entire physical block of thousands of pages at once (`~16–96 MiB`). Enterprise `FTL`s gang one physical erase block from every plane across all channels and dies into a multi-gigabyte superblock (`~1–8 GiB`) for full-width striping and XOR RAID—which is why mixing short-lived and cold writes inside one superblock causes severe `GC` amplification.',
    howItWorks: [
      'A physical `erase-block` comprises hundreds of stacked wordline layers × multiple sub-block strings × `3` (`TLC`) or `4` (`QLC`) pages per wordline, totaling thousands of `16 KiB` pages.',
      'Pages inside an open block must be written strictly sequentially from low to high wordlines to control neighbor-cell interference; no page can be overwritten until the entire block is erased (`tBERS ≈ 3–10 ms`).',
      'The `FTL` combines aligned blocks across `N_channels × N_dies × N_planes` into a logical superblock—adding die-level XOR parity—and tracks erase counts, valid-page bitmaps, and `GC` victims at superblock scope.',
      'If a physical block fails a program/erase verify check or exceeds `ECC` failure limits, firmware retires it into the grown bad-block table and maps in a spare block from `over-provisioning`.'
    ],
    formula: 'Superblock Size = Physical Block Size × N_dies × N_planes   (typically 1 GiB – 8 GiB on enterprise SSDs)',
    example: 'On a `3D TLC` die where one physical `erase-block` holds `2,304` pages of `16 KiB` (`36 MiB`), ganging one block per plane across `4` planes × `32` dies forms a `4.5 GiB` superblock (`36 MiB × 128`). Writing `100 MiB` of cold metadata alongside `4.4 GiB` of short-lived WAL logs blocks that entire `4.5 GiB` superblock from erasing cleanly until `GC` copies out the surviving `100 MiB`.',
    whyItMatters: 'Superblock size defines the physical lifetime-isolation quantum of an enterprise SSD: `ZNS` zone sizes and `FDP` Reclaim Units (`RU`) map directly onto one or a small multiple of superblocks. As `3D NAND` scales past 232–300 layers, physical block sizes grow steadily larger, making `FDP`/`ZNS` placement isolation increasingly critical to prevent `WAF` blowups.',
    levers: [
      'Align `FDP` Reclaim Unit (`RU`) and `ZNS` zone boundaries to native superblock multiples so entire superblocks invalidate together.',
      'Limit concurrently open superblocks (`4–16` active) to bound open-block charge-retention drift and `PLP` flush duration.',
      'Monitor `Available Spare` in NVMe `SMART` (`LID 02h`) and grown bad-block counters in OCP `LID C0h` to catch failing dies early.',
      'Leverage sub-block / partial-block erase on next-generation `3D NAND` where available to shrink effective reclaim granularity.'
    ],
    related: ['nand-page', 'nand-plane', 'gc', 'wear-leveling', 'fdp', 'zns']
  });

  add({
    id: 'nand-page',
    term: 'NAND Page',
    fullName: 'NAND Flash Program / Read Page',
    exactOnly: true,
    aliases: ['NAND page', 'NAND pages', 'flash page', '4 KiB page'],
    caseSensitive: false,
    domain: 'flash',
    pillar: 'io-path',
    diagram: 'nand-geo',
    oneLine: 'Smallest physical unit of NAND flash that can be programmed or sensed at once, typically 16 KiB of user data plus ~2 KiB of spare ECC bytes.',
    bigPicture: 'While hosts address NVMe namespaces in `512 B` or `4 KiB` logical sectors, physical `3D NAND` wordlines sense and program `16 KiB` pages (four `4 KiB` `LDPC` codewords plus `~2 KiB` of spare parity and metadata). That `4 KiB`-to-`16 KiB` boundary explains why SSD controllers coalesce host writes in `SRAM`/`DRAM` buffers before programming flash while selectively clocking only the requested `4 KiB` codeword on random reads.',
    howItWorks: [
      'A `16 KiB` physical page is divided into four `4 KiB` `LDPC` codeword frames, each pairing `4,096 B` of user data with `~8–64 B` of `FTL`/`DIF-DIX` metadata and `~400–550 B` of `LDPC` parity in the spare area.',
      'On a `4 KiB` random read, the die senses the full `16 KiB` page into its on-die register (`tR`), then the controller issues a column-offset Random Data Output command to transfer only the single `4 KiB` codeword over `ONFI`—saving `75%` bus transfer time.',
      'On writes, the controller coalesces incoming `4 KiB` host writes until a full `16 KiB` page (or full `64 KiB` 4-plane stripe and multi-page `TLC`/`QLC` wordline batch) is ready, avoiding wasteful partial-page padding.',
      'In `TLC` (`3 bits/cell`) and `QLC` (`4 bits/cell`), one physical wordline hosts `3` or `4` logical pages (`Lower`, `Middle`, `Upper`, `Extra`) with slightly different threshold counts and `tR` profiles.'
    ],
    formula: 'Physical Page = User Data Area (16,384 B) + Spare Area (~1,800–2,300 B for LDPC Parity + Metadata)',
    example: 'A `3D TLC` `16 KiB` physical page stores `16,384 B` of user data (four `4 KiB` `LBA`s) plus `2,048 B` of spare area (`512 B` per `4 KiB` codeword = `12.5%` `LDPC` overhead). On a `4 KiB` random read over `3600 MT/s` `ONFI 5.2`, sensing the full page takes `tR = 45 µs`, while transferring just the `4,608 B` target codeword across the 8-bit bus takes only `1.28 µs` instead of `5.12 µs` for the entire page.',
    whyItMatters: 'Aligning host I/O to `4 KiB` (or `16 KiB` on `16 KiB-IU` `QLC` drives) prevents sub-page read-modify-write amplification and maximizes codeword efficiency. Meanwhile, the `~11–15%` spare area built into every `NAND page` supplies the `LDPC` parity margin required to sustain `UBER ≤ 10⁻¹⁷` through end of life.',
    levers: [
      'Format NVMe namespaces to `4 KiB` `LBA` (`LBAF`) instead of legacy `512 B` to align 1:1 with `4 KiB` `LDPC` codewords.',
      'Coalesce `O_DIRECT` database WAL and checkpoint writes to `16 KiB` or `64 KiB` multiples on dense `QLC` drives.',
      'Verify `PLP` holdup energy covers flushing partially coalesced page buffers (including multi-page `TLC`/`QLC` wordline folding) during sudden power loss.',
      'Store `DIF/DIX` protection metadata (`+8 B` or `+64 B` per sector) inside the page spare area for end-to-end integrity checks.'
    ],
    related: ['erase-block', 'nand-flash', 'ldpc', 'ecc', 'ppa', 'dif-dix']
  });

  add({
    id: 'ppa',
    term: 'PPA',
    fullName: 'Physical Page Address',
    aliases: ['Physical Page Address', 'physical page address'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Internal hardware tuple encoding the exact channel, die, plane, erase block, page, and codeword offset of data inside NAND flash.',
    bigPicture: 'On standard block NVMe namespaces, hosts never see physical flash geometry and reference data exclusively by flat `LBA`s. Inside the SSD controller, every `L2P` table lookup resolves an `LBA` into a bit-packed `PPA` that instructs the `ONFI` flash scheduler exactly which bus channel, stacked die, plane, wordline, and `4 KiB` frame to read or program.',
    howItWorks: [
      'A `PPA` bit-packs hierarchical flash coordinates into a 32-bit or 40-bit integer, typically placing `{Channel, Die/LUN, Plane}` in lower bits so sequential increments stripe automatically across hardware parallelism.',
      'On NVMe Read (`OPC 02h`), the `FTL` reads `PPA = L2P[LBA]`, decodes the channel and die fields, and dispatches an `ONFI` read descriptor to that channel’s hardware queue.',
      'On NVMe Write (`OPC 01h`), the allocator pops the next sequential `PPA` from an open superblock cursor, invalidates the previous `PPA` in its block bitmap, and updates `L2P[LBA]` atomically.',
      'Reserved sentinel `PPA` values represent unmapped/deallocated `LBA`s (after `TRIM`) or freshly written blocks still sitting in the controller’s volatile write buffer prior to NAND commit.'
    ],
    formula: 'PPA Bits = ⌈log₂(Channels)⌉ + ⌈log₂(Dies/Ch)⌉ + ⌈log₂(Planes)⌉ + ⌈log₂(Blocks)⌉ + ⌈log₂(Pages)⌉ + ⌈log₂(4K/Page)⌉',
    example: 'In a `16 TiB` raw SSD (`8` channels = 3 b, `16` dies/ch = 4 b, `4` planes = 2 b, `1,024` blocks/plane = 10 b, `2,048` pages/block = 11 b, `4` × `4 KiB`/page = 2 b), the full `PPA` fits in `3 + 4 + 2 + 10 + 11 + 2 = 32 bits` (`4 bytes`), addressing `2³² = 4,294,967,296` `4 KiB` physical units (`16 TiB` exact). Scaling to `32 TiB` raw pushes a `4 KiB` `PPA` to `33 bits`, crossing the 4-byte `L2P` entry boundary.',
    whyItMatters: 'Crossing the 32-bit `PPA` boundary on `30.72–122.88 TB` drives forces `FTL` architects to choose between wider `5–8 byte` `L2P` entries (inflating `DRAM` cost) or coarser `16 KiB` Indirection Units. Ordering `Channel` and `Die` in the low-order `PPA` bits ensures sequential allocation saturates every `ONFI` bus automatically.',
    levers: [
      'Place `Channel`, `Die`, and `Plane` in the least-significant `PPA` bits so sequential writes stripe evenly across all `ONFI` channels.',
      'Widen Indirection Unit (`IU`) to `16 KiB` on `≥30.72 TB` `QLC` drives to keep `PPA` pointers inside `32 bits` and shrink `DRAM` BOM cost.',
      'Record reverse `P2L` (`PPA → LBA`) maps inside each superblock footer for fast power-loss `L2P` journal recovery.',
      'Use sentinel `PPA` codes for `TRIM`med or zeroed extents so reads return zeros directly from `DRAM` without touching flash.'
    ],
    related: ['l2p', 'lba', 'ftl', 'nand-die', 'nand-page', 'dram']
  });

  add({
    id: 'lba',
    term: 'LBA',
    fullName: 'Logical Block Address',
    aliases: ['Logical Block Address', 'logical block address', 'LBAs'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Zero-based linear integer index used by the host OS and NVMe commands to address fixed-size logical data blocks on a namespace.',
    bigPicture: 'Every NVMe `namespace` exposes storage to the host as a flat, contiguous array of logical blocks numbered `0` through `NSZE − 1`, abstracting away `3D NAND` erases, channels, and bad-block remapping. Filesystems, `io_uring`, and `SPDK` address every read, write, and `TRIM` using a starting `LBA` (`SLBA`) and block count (`NLB`), which the `FTL` dynamically maps to physical `PPA`s.',
    howItWorks: [
      'Each NVMe `namespace` selects an `LBA` Format (`LBAF`) defining logical data size (`4,096 B` standard on enterprise SSDs, or legacy `512 B`) plus optional metadata (`0 B`, `8 B`, or `64 B` for `DIF/DIX`).',
      'In a 64-byte NVMe Read (`OPC 02h`) or Write (`OPC 01h`) `SQE`, `CDW10`–`CDW11` carry the 64-bit Starting `LBA` (`SLBA`), while `CDW12[15:0]` specifies the 0-based Number of Logical Blocks (`NLB`, bounded by `MDTS`).',
      'Logical adjacency implies no physical adjacency: after random overwrites, `LBA 100` and `LBA 101` often reside on different `NAND die`s and superblocks, tracked independently in `L2P`.',
      'On `ZNS` namespaces, the `LBA` range is partitioned into sequential zones where host writes must target each zone’s advancing Write Pointer (`WP`) until an explicit Zone Reset.'
    ],
    formula: 'Byte Offset = SLBA × LBA_Data_Size   |   Transfer Bytes = (NLB + 1) × LBA_Data_Size',
    example: 'A `15.36 TB` enterprise NVMe namespace formatted with `4 KiB` `LBA`s (`4,096 B`, `0 B` metadata) exposes `NSZE = 15,360,000,000,000 ÷ 4,096 = 3,750,000,000` blocks (`LBA 0` to `3,749,999,999`). A `128 KiB` `O_DIRECT` read starting at byte offset `1 GiB` populates the `SQE` with `SLBA = 262,144` (`0x00040000`) and `NLB = 31` (`32` blocks, 0-based).',
    whyItMatters: 'Formatting enterprise namespaces with `4 KiB` `LBA`s rather than legacy `512 B` aligns host transfers directly to `4 KiB` `L2P` slots and `LDPC` codewords, eliminating read-modify-write overhead and lowering `WAF`. Misaligned partitions or sub-4 KiB writes split single host requests across two indirection units, degrading both `IOPS` and endurance.',
    levers: [
      'Format enterprise namespaces to `4 KiB` `LBA` (`nvme format -l`) to avoid `512 B` emulation read-modify-write penalties.',
      'Select `4,096 + 64 B` extended `LBA` formatting with `DIF/DIX` Protection Information when end-to-end host-to-media CRC verification is required.',
      'Align partitions, filesystem stripes, and database pages to `4 KiB` (or `16 KiB` on `QLC` 16K-IU drives) to avoid split-IU accesses.',
      'Verify `NSZE` (Namespace Size) and `NCAP` (Namespace Capacity) via Identify Namespace when provisioning over-provisioned namespaces.'
    ],
    related: ['ppa', 'l2p', 'sqe', 'namespace', 'mdts', 'dif-dix']
  });

  add({
    id: 'slc',
    term: 'SLC',
    fullName: 'Single-Level Cell (1 Bit per Cell)',
    aliases: ['Single-Level Cell', 'SLC cache', 'SLC write cache'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'NAND operating mode storing 1 bit per cell (2 voltage states), delivering the lowest latency, highest program speed, and highest endurance.',
    bigPicture: 'Because an `SLC` cell distinguishes only two widely separated threshold-voltage lobes (erased `1` vs. programmed `0`), reads require a single reference threshold and programming finishes in minimal `ISPP` steps. Pure `SLC` is too costly per terabyte for bulk storage, so modern controllers instead run a small slice of `TLC` or `QLC` blocks in pseudo-`SLC` (`pSLC`) mode for ultra-fast `FTL` journals, `PLP` flushes, and bounded write-burst caching.',
    howItWorks: [
      'Storing `1` bit per cell (`2¹ = 2` states) creates a wide `V_t` noise margin that drives `tR` down to `~15–25 µs`, `tProg` to `~100–200 µs`, and raw bit error rates orders of magnitude lower than `TLC`/`QLC`.',
      'In pseudo-`SLC` (`pSLC`) mode, the controller issues a prefix command to program native `TLC` or `QLC` blocks at 1 bit per cell, trading `3×` (`TLC`) or `4×` (`QLC`) physical flash area per logical byte for `SLC` speed.',
      'Burst host writes and `L2P` journal updates absorb rapidly into `pSLC`; during idle intervals or once the cache fills, background folding copies data from `pSLC` down into dense `TLC` or `QLC` blocks.',
      'Native `SLC` sustains `~50,000–100,000` P/E cycles (and `pSLC` on `3D TLC` typically sustains `~20,000–60,000` cycles), making it ideal for heavy-churn metadata and write-intensive cache tiers.'
    ],
    formula: 'pSLC Raw Capacity Overhead = 3× Logical Bytes (on TLC)  |  4× Logical Bytes (on QLC)  (2¹ = 2 Vt states)',
    example: 'A `15.36 TB` enterprise `TLC` SSD reserving a static `128 GiB` `pSLC` buffer consumes `384 GiB` (`~2.3%`) of its `16 TiB` raw NAND to absorb burst writes at `12 GB/s` and `<200 µs` program time. On client drives with oversized dynamic `pSLC` caches, sustained writes hit a sharp "SLC cliff" once the cache fills because folding `pSLC → TLC/QLC` contends directly with incoming host writes—which is why datacenter SSDs prefer steady-state direct-to-TLC/QLC writes for deterministic `QoS`.',
    whyItMatters: '`pSLC` tiers protect critical `FTL` metadata and absorb short write bursts smoothly, yet relying on large dynamic `pSLC` caches on datacenter drives causes severe throughput cliffs and doubles `WAF` (writing data once to `pSLC`, then folding to `TLC`/`QLC`) during sustained AI checkpoint dumps. Enterprise qualification therefore always benchmarks well past any `pSLC` cache boundary.',
    levers: [
      'Precondition SSDs with `2×` full-drive writes before benchmarking so `pSLC` burst caching cannot disguise true steady-state throughput and `QoS`.',
      'Bypass dynamic `pSLC` folding on large sequential streams (such as AI `dcp` checkpoints) so writes commit directly to `TLC`/`QLC` at `WAF = 1.0×`.',
      'Dedicate static `pSLC` blocks to `FTL` `L2P` journals, `PLP` emergency flushes, and ultra-high-churn metadata logs.',
      'Account for dynamic `pSLC` contraction above `75%` drive fill, where shrinking free space causes write cliffs to arrive far earlier.'
    ],
    related: ['tlc', 'qlc', 'nand-flash', 'dwpd', 'waf', 'qos']
  });

  add({
    id: 'tlc',
    term: 'TLC',
    fullName: 'Triple-Level Cell (3 Bits per Cell)',
    aliases: ['Triple-Level Cell', '3D TLC'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Workhorse enterprise 3D NAND mode storing 3 bits per cell across 8 threshold-voltage states, balancing density, latency, and 1–3 DWPD endurance.',
    bigPicture: '`3D TLC` is the mainstream media tier for performance enterprise NVMe SSDs (`1.92 TB` to `30.72 TB`), tripling bit density over `SLC` while retaining brisk `~35–60 µs` sensing latency and `~1,500–3,000` P/E cycles of endurance. Paired with 232-layer+ stacking, 4-to-6-plane dies, and `LDPC` `ECC`, `TLC` strikes the production sweet spot of sustained write speed, tight `p99.9` `tail-latency`, and competitive `$/TB`.',
    howItWorks: [
      'Each `TLC` cell encodes `3` bits across `2³ = 8` distinct threshold-voltage (`V_t`) distributions (`L0` erased through `L7`), separated by `7` read-reference voltage thresholds.',
      'Wordline programming uses multi-step foggy-fine `ISPP` across Lower, Middle, and Upper logical pages to keep `V_t` distributions narrow and suppress neighbor-wordline interference.',
      'Gray-coded page mapping requires sensing only `1–3` thresholds per page read (e.g., `1-2-4` or `2-3-2` threshold splits), holding average `tR` around `40–55 µs`.',
      'Across `~1,500–3,000` P/E cycles, oxide wear gradually widens the 8 `V_t` lobes; firmware tracks optimal read voltages dynamically and escalates from Hard-`LDPC` to Soft-`LDPC` near end of life.'
    ],
    formula: 'States per Cell = 2³ = 8  (7 read thresholds)   |   Enterprise Endurance = 1–3 DWPD (5 yr) via 14–37% OP',
    example: 'A `15.36 TB` 232-layer `3D TLC` Gen5 `E3.S` SSD (`16 TiB` = `17.592 TB` raw, `14.5%` `OP`, rated `3,000` P/E cycles) warrants `1 DWPD` over 5 years (`28.03 PB` `TBW`), supporting up to `WAF = (17.592 TB × 3,000) ÷ 28,032 TB = 1.88×` across mixed traffic while holding `4 KiB` random reads near `65 µs` average and `<200 µs` at `p99.9`.',
    whyItMatters: '`3D TLC` anchors latency-critical OLTP databases, distributed AI checkpointing (`dcp`), and high-QPS `RAG`/`DiskANN` serving where `QLC`’s slower writes and narrower read margins would breach `QoS` SLAs. Combined with `FDP` keeping `WAF` near `1.05×`, `1 DWPD` `TLC` drives can safely carry mixed-use workloads that previously demanded costly `3 DWPD` SKUs.',
    levers: [
      'Pair `1 DWPD` `TLC` drives with `FDP` (`RUH` isolation) to run mixed-use write workloads without paying the `20%` capacity tax of `3 DWPD` SKUs.',
      'Assign `TLC` to write-heavy AI checkpoint scratch, WAL journals, and low-latency vector indexes while offloading cold/warm lakes to `QLC`.',
      'Track `LDPC` read-retry rates and `SMART` Percentage Used across thermal corners to verify `V_t` tracking health over time.',
      'Prefer 4-plane or 6-plane `3D TLC` dies with Independent Plane Read for maximum random-read `IOPS` per watt.'
    ],
    related: ['slc', 'qlc', 'nand-flash', 'dwpd', 'ldpc', 'waf']
  });

  add({
    id: 'qlc',
    term: 'QLC',
    fullName: 'Quad-Level Cell (4 Bits per Cell)',
    aliases: ['Quad-Level Cell', '3D QLC'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'High-density 3D NAND mode storing 4 bits per cell across 16 voltage states, delivering 33% more capacity per die at tighter endurance and write margins.',
    bigPicture: '`3D QLC` packs `4` bits into every charge-trap cell (`33%` higher raw bit density than `TLC` at the same layer count), enabling `61.44 TB` and `122.88 TB` `E3.S`/`U.2` enterprise SSDs that replace spinning HDDs in AI training data lakes and warm object tiers. Squeezing `16` voltage levels into the same physical window, however, cuts P/E endurance (`~500–1,500` cycles), slows native programming (`tProg ≈ 1–3 ms`), and makes `WAF` control and `16 KiB` write alignment essential.',
    howItWorks: [
      'Each `QLC` cell distinguishes `2⁴ = 16` threshold-voltage states (`L0`–`L15`), requiring `15` finely spaced read thresholds and tighter `ISPP` voltage increments during programming.',
      'Because adjacent `V_t` gaps are less than half as wide as `TLC`, `QLC` controllers rely on heavier `LDPC` parity overhead, frequent `V_t` calibration, and Soft-`LDPC` decoding as cells age.',
      'To keep `DRAM` `L2P` tables economical at `61.44–122.88 TB`, enterprise `QLC` drives widen the Indirection Unit (`IU`) from `4 KiB` to `16 KiB` (`4×` smaller `L2P`), meaning sub-`16 KiB` random overwrites trigger read-modify-write amplification.',
      'Native `QLC` reads run `~75–120 µs` (`tR`) and saturate `PCIe` Gen5 read links across many interleaved dies, while unisolated random writes degrade sharply unless stream-isolated via `FDP` or `ZNS`.'
    ],
    formula: 'States per Cell = 2⁴ = 16  (15 read thresholds)   |   Bit Density = 1.33× TLC   |   Endurance ≈ 0.2–0.6 DWPD (5 yr)',
    example: 'A `61.44 TB` `E3.S` `3D QLC` SSD rated at `0.3 DWPD` over 5 years (`33.6 PB` `TBW`) under unisolated random writes at `WAF = 3.4×` burns endurance rapidly and spikes `p99.99` read latency to `18.4 ms` during `GC` storms. Aligning writes to `16 KiB` and tagging streams with `FDP` Reclaim Unit Handles drops `WAF` from `3.4×` to `1.06×`, more than tripling usable logical lifetime and clamping `p99.99` reads near `145 µs`.',
    whyItMatters: 'For AI dataset ingestion, model registries, and `KV-cache` / `RAG` offload tiers, `61.44–122.88 TB` `QLC` SSDs deliver petabytes per `1U` server at a fraction of HDD power and rack space while sustaining multi-GB/s reads. Succeeding with `QLC` requires designing out small unaligned random overwrites so its tighter P/E budget goes into host data instead of `GC` churn.',
    levers: [
      'Align application writes to the drive’s `16 KiB` (or `64 KiB`) Indirection Unit (`IU`) to avoid sub-IU read-modify-write amplification.',
      'Enable `FDP` or `ZNS` to hold `QLC` `WAF` near `1.05×`, unlocking `~3×` longer service life and eliminating `GC` read stalls.',
      'Front `QLC` bulk capacity tiers with `TLC` or `DRAM` write-ahead log buffers in databases and AI storage platforms.',
      'Monitor `read-disturb` refresh counters and high-temperature retention telemetry closely on long-lived `QLC` archives.'
    ],
    related: ['tlc', 'slc', 'l2p', 'fdp', 'ldpc', 'dwpd']
  });

  add({
    id: 'ldpc',
    term: 'LDPC',
    fullName: 'Low-Density Parity-Check Error-Correcting Code',
    aliases: ['Soft-LDPC', 'soft-LDPC', 'Hard-LDPC', 'hard-LDPC'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Capacity-approaching iterative ECC used in all modern TLC and QLC SSDs to correct raw bit errors near the Shannon limit via hard and soft decoding.',
    bigPicture: 'Legacy algebraic `BCH` codes broke down when flash scaled to high-density `3D TLC` and `QLC`, where aged raw bit error rates (`RBER`) climb past `10⁻²`. `LDPC` replaces rigid algebraic syndromes with sparse parity-check graphs and iterative belief-propagation decoding, letting SSD controllers tolerate `~10×` noisier raw NAND while maintaining enterprise `UBER ≤ 10⁻¹⁷`.',
    howItWorks: [
      'On write, the hardware `LDPC` encoder appends `~400–550 B` of sparse parity bits to each `4 KiB` user frame (`code rate ≈ 0.88–0.90`) and writes the combined codeword into a `NAND page`.',
      'On read, the decoder first attempts Hard-`LDPC` from a single NAND sense (`1`-bit hard decisions), converging in `<1 µs` whenever `RBER` stays below roughly `1–3 × 10⁻³`.',
      'If Hard-`LDPC` fails to converge (due to high P/E wear, cross-temperature drift, or charge retention loss), firmware invokes shifted read-retries and Soft-`LDPC`: issuing `3–7` finely offset reads per threshold to compute per-bit Log-Likelihood Ratios (`LLR`s).',
      'Soft-`LDPC` message passing corrects codewords up to `RBER ≈ 1–2 × 10⁻²` at the cost of `3–7×` longer read latency (`200–500 µs` spikes); if even maximum Soft-`LDPC` fails, the controller falls back to die-level XOR RAID parity.'
    ],
    formula: 'Code Rate R = k ÷ n  (e.g., 4,096 B ÷ 4,608 B = 0.889)   |   Soft Input: LLR(b) = ln( P(b=0|Vt) ÷ P(b=1|Vt) )',
    example: 'In a `4 KiB` (`32,768`-bit) `LDPC` codeword carrying `512 B` (`4,096` bits) of parity (`R = 0.889`), a fresh `TLC` page at `RBER = 10⁻⁴` (`~3` bit flips) decodes in `<1 µs` via Hard-`LDPC` after one `45 µs` `tR` sense. At `2,800` P/E cycles after high-temperature retention, `RBER` climbs to `8 × 10⁻³` (`~262` bit flips); Hard-`LDPC` escalates to 5-level Soft-`LDPC` (`~240 µs` total sensing), recovers bit-exact data, and flags the block for background refresh.',
    whyItMatters: 'Soft-`LDPC` makes `3D TLC` and `QLC` economically viable over a 5-year enterprise warranty, extending usable P/E endurance by `3–5×` over hard-decision `BCH`. Because every Soft-`LDPC` escalation multiplies array sense time and creates visible `p99.9` / `p99.99` `tail-latency` outliers, proactive patrol scrubbing is vital on aging fleets.',
    levers: [
      'Use `4 KiB` `LDPC` codewords rather than shorter frames: larger block length pushes correction gain closer to the Shannon bound.',
      'Trigger background block refresh when Hard-`LDPC` corrected-bit counts cross an early watermark—before reads escalate to latency-spiking Soft-`LDPC`.',
      'Monitor Soft-`LDPC` and read-retry counts via OCP `telemetry` and `latency-monitor` logs to flag thermally stressed or aging drives early.',
      'Layer die-level XOR RAID outside `LDPC` so rare iterative error floors never turn into host-visible `UBER` read failures.'
    ],
    related: ['ecc', 'uber', 'nand-page', 'qlc', 'tlc', 'tail-latency']
  });

  add({
    id: 'ecc',
    term: 'ECC',
    fullName: 'Error-Correcting Code',
    aliases: ['Error-Correcting Code', 'error-correcting code'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Redundant parity bits added to stored or transmitted data so hardware can detect and mathematically repair bit errors before reaching the host.',
    bigPicture: 'Enterprise SSDs never depend on a single error code—they deploy an end-to-end `ECC` chain spanning `PCIe` link `LCRC`/`FEC`, controller `SRAM` parity, `DRAM` inline `SECDED`, `4 KiB` `LDPC` on `3D NAND`, and die-level XOR RAID stripes. Without multi-layer `ECC`, charge leakage, cosmic-ray upsets, and oxide wear across billions of nanometer cells would silently corrupt databases and AI checkpoints within minutes.',
    howItWorks: [
      'Host-to-SSD transfers are protected by `PCIe` `TLP` `LCRC` (or Gen6 `FLIT` 3-way interleaved `FEC`), plus optional `DIF/DIX` end-to-end `CRC` tags carried alongside every `LBA`.',
      'Inside the controller ASIC, internal `SRAM` buffers and the external `LPDDR5` `L2P` `DRAM` cache use `SECDED` (Single-Error Correction, Double-Error Detection) `ECC` with background scrubbing to stop silent pointer corruption.',
      'Before writing to flash, the media engine wraps each `4 KiB` frame with high-gain `LDPC` parity (`~11–15%` overhead) stored in the `NAND page` spare bytes to absorb raw bit errors from wear, `read-disturb`, and retention.',
      'Across `NAND die`s, an outer superblock XOR/Reed-Solomon RAID stripe reconstructs data if an entire page, wordline, or die exceeds `LDPC` correction capability.'
    ],
    formula: 'UBER = P(Uncorrectable Failure after LDPC + RAID) ÷ Bits per Codeword   (Enterprise Target ≤ 10⁻¹⁷)',
    example: 'When an enterprise `3D TLC` SSD serves `1 PB` (`8 × 10¹⁵` bits) of reads at mid-life `RBER = 10⁻³`, the raw flash media produces roughly `8 × 10¹²` raw bit flips. Inline `4 KiB` `LDPC` (`12.5%` parity) plus die-level XOR RAID reduces post-correction failures to `UBER ≤ 10⁻¹⁷` (fewer than `0.08` expected uncorrectable events per petabyte read), while `DRAM` `SECDED` prevents silent `L2P` pointer corruption.',
    whyItMatters: 'Each `ECC` layer closes a distinct failure class: `LDPC` corrects analog flash noise, `DRAM` `SECDED` stops silent `L2P` corruption, and `DIF/DIX` catches bus or firmware faults between host memory and media. Missing any link risks silent data corruption (`SDC`) that can poison weeks-long distributed AI training runs without raising an I/O error.',
    levers: [
      'Require full end-to-end data path protection (`SRAM` parity + `DRAM` inline `SECDED` + `DIF/DIX` PI) on datacenter SSDs.',
      'Combine `4 KiB` `LDPC` with die-level XOR RAID parity rather than relying on single-layer page `ECC` alone.',
      'Audit `Media and Data Integrity Errors` in NVMe `SMART` (`LID 02h`) and OCP `LID C0h` Soft/Hard `ECC` counters fleet-wide.',
      'Pair drive-level `ECC` with host filesystem or object-store checksums (`ZFS`, `btrfs`, `DIF/DIX`) to close host-DMA corruption windows.'
    ],
    related: ['ldpc', 'uber', 'dif-dix', 'dram', 'nand-page', 'smart']
  });

  add({
    id: 'onfi',
    term: 'ONFI',
    fullName: 'Open NAND Flash Interface',
    aliases: ['Open NAND Flash Interface', 'ONFI 5.2', 'ONFI 6.0'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Standardized parallel electrical and command bus protocol connecting the SSD controller PHY to its 3D NAND flash dies.',
    bigPicture: 'While `PCIe` connects the SSD externally to the host server, `ONFI` (alongside Toggle DDR, which shares matching physical signaling principles) is the internal high-speed flash fabric linking the controller ASIC to its `8` or `16` banks of stacked `3D NAND` packages. Scaling `ONFI` pin speeds from `1600 MT/s` to `3600–4800 MT/s` allows compact Gen5 and Gen6 SSDs to sustain `14.5–28 GB/s` internally without exploding PCB trace count.',
    howItWorks: [
      'Each `ONFI` channel routes an 8-bit bidirectional data bus (`DQ[7:0]`), differential data strobe (`DQS`/`DQS#`), read enable (`RE#`), and chip-enable (`CE#`) lines shared across `4–16` stacked `NAND die`s.',
      'In `NV-LPDDR4` (`ONFI 5.x`) and `NV-LPDDR5` (`ONFI 6.0`) modes, source-synchronous DDR signaling transfers `1 byte` per edge at `2400–4800 MT/s` (`2.4–4.8 GB/s` gross per channel) using On-Die Termination (`ODT`) and ZQ calibration.',
      'Separate Command/Address (`SCA`) introduced in `ONFI 5.1/5.2` moves command and address cycles onto dedicated pins so the `DQ` data lines stream continuously without command-turnaround bubbles.',
      'At power-on and across temperature drift, the controller PHY executes per-pin `DQ`/`DQS` read/write deskew training and `Vref` eye calibration across every die target to preserve signal integrity.'
    ],
    formula: 'Gross Internal Flash Bus BW = N_channels × Toggle_Rate (MT/s) × 1 Byte  (net user payload ≈ 75–85%)',
    example: 'An 8-channel enterprise Gen5 SSD running `ONFI 5.2` at `3600 MT/s` delivers `8 × 3.6 GB/s = 28.8 GB/s` gross internal flash bus bandwidth (`~22–24 GB/s` net user payload after `12.5%` `LDPC` parity and command overhead). That headroom saturates a `PCIe` Gen5 x4 host link (`~14.5 GB/s`) while leaving spare channel bandwidth for simultaneous `GC` and XOR RAID parity transfers.',
    whyItMatters: 'Internal `ONFI` bandwidth must exceed external `PCIe` host bandwidth by `1.5–2×` to absorb `LDPC` parity overhead, `GC` copies, and bus turnaround without throttling the host link. Stepping up to `ONFI 5.2/6.0` (`3600–4800 MT/s`) lets `PCIe` Gen5/Gen6 SSDs hit `14.5–28 GB/s` on compact 8-channel controllers rather than power-hungry 16-channel PCB layouts.',
    levers: [
      'Enable Separate Command/Address (`SCA`) on `ONFI 5.2+` to eliminate command/data bus stalls during heavy multi-die interleaving.',
      'Hold strict `50Ω` single-ended / `100Ω` differential `DQS` PCB trace impedance and per-die `ODT` tuning for clean `3600–4800 MT/s` eyes.',
      'Balance dies per channel against capacitive loading: stacking `16` dies per channel often requires Flash Buffer Chips (`FBC`) to maintain top `ONFI` toggle rates.',
      'Size aggregate net `ONFI` bandwidth above `PCIe` host bandwidth × `WAF` so background `GC` cannot starve foreground host reads.'
    ],
    related: ['nand-die', 'nand-flash', 'pcie', 'waf', 'ldpc', 'iops']
  });

  add({
    id: 'dwpd',
    term: 'DWPD',
    fullName: 'Drive Writes Per Day',
    aliases: ['Drive Writes Per Day', 'drive writes per day'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Endurance rating stating how many full user-capacity volumes can be written to an SSD every day across its warranty period (typically 5 years).',
    bigPicture: '`DWPD` normalizes SSD endurance across both drive capacity and service life, letting architects map workload write intensity straight onto standard enterprise tiers: Read-Intensive (`0.3–1 DWPD`), Mixed-Use (`3 DWPD`), and Write-Intensive (`10+ DWPD`). On identical NAND hardware, vendors create higher-`DWPD` SKUs primarily by dedicating larger `over-provisioning` reserves to cut random-write `WAF`.',
    howItWorks: [
      'Vendors qualify `DWPD` against a standard enterprise mixed random-write reference workload (typically JEDEC `JESD219`) over a `5-year` (`1,825-day`) life while still satisfying end-of-life `UBER` and retention specs.',
      'Rated `DWPD` converts directly to total warranted logical writes (`TBW = Capacity × DWPD × 365 × Years`), which ties back to physical flash wear via `TBW × WAF ≤ Raw_Capacity × P/E_max`.',
      'Because field `WAF` ranges from `1.00×` (`ZNS`/sequential) and `1.05×` (`FDP`) up to `3.5×`+ (unisolated random), a `1 DWPD` drive running `FDP` can safely sustain `~2–3×` its nominal daily write rate.',
      'Fleet managers track live wear consumption via NVMe `SMART` (`LID 02h` Percentage Used), checking whether burn-rate slope stays on track for the 5-year lifecycle.'
    ],
    formula: 'DWPD = TBW ÷ (User Capacity TB × 365 × Warranty Years)   |   Avg Write Rate = DWPD × Capacity ÷ 86,400 s',
    example: 'A `15.36 TB` Read-Intensive `1 DWPD` (5-year) SSD warrants `15.36 TB/day` of host writes (`178 MB/s` continuous 24×7 average, `28.03 PB` `TBW`). Its sibling `12.80 TB` Mixed-Use `3 DWPD` SKU on the same `16 TiB` NAND array warrants `38.4 TB/day` (`444 MB/s` continuous average, `70.08 PB` `TBW`) by raising `OP` to `37.4%` to slash steady-state `WAF`.',
    whyItMatters: 'Over-specifying `3 DWPD` drives where `1 DWPD` suffices sacrifices `~20%` of usable rack capacity and CapEx, whereas under-sizing `DWPD` on write-heavy AI checkpoint or database WAL tiers risks early wear-out and elevated `UBER`. Pairing `FDP` with `1 DWPD` `TLC` or `0.3 DWPD` `QLC` lets hyperscalers lower `$/TB` while retaining full 5-year endurance.',
    levers: [
      'Measure real workload `WAF` via OCP `SMART` (`LID C0h`) before sizing `DWPD`—sequential or `FDP` traffic yields `2–3×` higher effective `DWPD` than `JESD219` labels.',
      'Remember that larger capacities boost absolute `TB/day` write budget: a `61.44 TB` `0.3 DWPD` `QLC` drive (`18.4 TB/day`) out-writes a `7.68 TB` `1 DWPD` `TLC` drive (`7.68 TB/day`).',
      'Alert on NVMe `SMART` Percentage Used slope rather than waiting for drives to hit `100%` wear.',
      'Segregate high-churn scratch pools onto separate `Endurance Group`s or higher-`DWPD` tiers.'
    ],
    related: ['tbw', 'waf', 'over-provisioning', 'tlc', 'qlc', 'endurance-group']
  });

  add({
    id: 'tbw',
    term: 'TBW',
    fullName: 'Terabytes Written',
    aliases: ['Terabytes Written', 'terabytes written'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Cumulative logical host write volume (in TB or PB) an SSD is warranted to absorb before NAND P/E wear reaches its rated end-of-life limit.',
    bigPicture: 'While `DWPD` measures daily endurance normalized by capacity, `TBW` (often quoted in `PBW`, Petabytes Written, for enterprise drives) expresses the absolute cumulative host write budget across a drive’s warranty. `TBW` makes it straightforward to compare endurance across differing capacities and directly links physical flash endurance (`Raw NAND × P/E cycles`) to host-visible writes via `WAF`.',
    howItWorks: [
      'Physical NAND capacity times rated P/E endurance establishes the drive’s raw media write ceiling; dividing that ceiling by the reference workload’s `WAF` yields warranted host `TBW`.',
      'The controller counts cumulative host logical writes in NVMe `SMART / Health Information` (`LID 02h`, `Data Units Written`, reported in `512,000`-byte units).',
      'OCP Cloud SSDs additionally report `Physical Media Units Written` in `LID C0h`, exposing both logical `TBW` and actual physical wear (`TBW_phys = TBW_host × WAF`).',
      'Crossing rated `TBW` does not immediately brick a drive; rather, aged cells enter steeper Soft-`LDPC` and retention-loss regimes until exhausted spare blocks trigger read-only protection.'
    ],
    formula: 'TBW_host = (Raw NAND TB × Rated P/E Cycles) ÷ WAF   =   User Capacity TB × DWPD × 365 × Warranty Years',
    example: 'A `61.44 TB` `3D QLC` SSD (`64 TiB = 70.37 TB` raw, `~1,000` P/E cycles) has a physical write ceiling of `70.37 PB` of NAND writes. At a mixed `2.1×` `WAF`, it delivers `70.37 ÷ 2.1 = 33.5 PB` `TBW` (`~0.30 DWPD` over 5 years); under a `1.05×` `FDP` or sequential checkpoint workload, the exact same flash dies sustain `70.37 ÷ 1.05 = 67.0 PB` of logical host writes.',
    whyItMatters: '`TBW` lets infrastructure engineers budget drive lifespan straight from ingest telemetry—such as totaling petabytes of distributed training checkpoints (`dcp`) written across an AI cluster over 3 years. Because actual wear scales with `TBW × WAF`, lowering `WAF` or compressing writes is the highest-leverage way to multiply fleet endurance without buying pricier drives.',
    levers: [
      'Compare OCP `LID C0h` Physical Media Units Written against `SMART` `LID 02h` Host Data Units Written to see whether live `WAF` beats datasheet `TBW` assumptions.',
      'Apply fast host-side compression (LZ4/Zstd) on logs, checkpoints, and columnar stores to reduce host `TBW` linearly.',
      'Use NVMe `Endurance Group`s to track and enforce `TBW` budgets independently across multi-tenant namespaces.',
      'Schedule proactive drive replacement before `SMART` Percentage Used exceeds `85–90%` so end-of-life retention margins remain strong.'
    ],
    related: ['dwpd', 'waf', 'wear-leveling', 'smart', 'ocp-dssd', 'endurance-group']
  });

  add({
    id: 'uber',
    term: 'UBER',
    fullName: 'Uncorrectable Bit Error Rate',
    aliases: ['Uncorrectable Bit Error Rate', 'uncorrectable bit error rate'],
    caseSensitive: true,
    domain: 'flash',
    pillar: 'io-path',
    oneLine: 'Statistical rate of host-visible uncorrectable read errors per bit read after all LDPC ECC, read-retry, and die-level RAID recovery layers are exhausted.',
    bigPicture: 'Aged `3D NAND` raw bit error rates (`RBER`) commonly climb to `10⁻³–10⁻²`, yet datacenter workloads read exabytes expecting virtually zero failures. `UBER`—standardized under JEDEC `JESD218`—measures the residual probability of an unrecoverable sector error escaping every layer of `LDPC`, threshold calibration, and internal XOR RAID; enterprise SSDs target `UBER ≤ 10⁻¹⁷`, `100×` stricter than client drives (`10⁻¹⁵`).',
    howItWorks: [
      'Every flash read passes through Hard-`LDPC`, adaptive read-retry and multi-level Soft-`LDPC`, and finally superblock die-level XOR RAID reconstruction before an error is declared.',
      'Only when every internal recovery layer fails does the controller return an NVMe `Unrecovered Read Error` status to the host and increment `Media and Data Integrity Errors` in `SMART` (`LID 02h`).',
      'Enterprise `UBER` is qualified at worst-case end-of-life wear (after `100%` rated `TBW` plus JEDEC unpowered retention stress, such as `3 months` at `40°C`) when `V_t` margins are tightest.',
      '`UBER` counts detected uncorrectable read errors; silent data corruption (`SDC`) is mitigated separately through `LDPC` verification, `DIF/DIX` end-to-end checksums, and `DRAM` `SECDED`.'
    ],
    formula: 'UBER = Uncorrectable Sector Read Errors ÷ Total User Bits Read   (Enterprise ≤ 10⁻¹⁷; Client ≤ 10⁻¹⁵)',
    example: 'At an enterprise `UBER` of `10⁻¹⁷`, the expected host read volume per uncorrectable error is `10¹⁷ bits = 12.5 PB`—so a cluster reading `1 PB/day` across 100 enterprise SSDs expects fewer than one uncorrectable sector error every `12.5 days` even at worst-case end-of-life wear (and far rarer mid-life). A client-grade `10⁻¹⁵` `UBER` degrades reliability `100×`, hitting one expected unrecoverable error every `125 TB` read.',
    whyItMatters: 'On petabyte-scale AI training clusters and distributed databases streaming hundreds of terabytes per hour, client-grade `10⁻¹⁵` `UBER` turns unrecoverable read errors into a constant operational disruption. Meeting `≤ 10⁻¹⁷` `UBER` through end of life is a core reliability boundary separating OCP datacenter SSDs (with die-level XOR RAID and Soft-`LDPC`) from consumer drives.',
    levers: [
      'Mandate `UBER ≤ 10⁻¹⁷` (per `JESD218` and `OCP` Datacenter NVMe SSD specifications) across all production server and AI storage tiers.',
      'Keep powered-off or cold-shelf SSDs within rated ambient temperatures (`≤40°C`) so accelerated charge leakage does not erode `UBER` margins.',
      'Combine drive-level `UBER` protection with cluster erasure coding or replication to survive both isolated bad sectors and full-drive loss.',
      'Alert immediately on any non-zero `SMART` `Media and Data Integrity Errors` (`LID 02h`) counter and drain affected drives proactively.'
    ],
    related: ['ecc', 'ldpc', 'smart', 'ocp-dssd', 'dif-dix', 'tbw']
  });

})(typeof window !== 'undefined' ? window : globalThis);
