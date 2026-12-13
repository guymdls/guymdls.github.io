/* =====================================================================
   Suite Glossary — NVMe Protocol & I/O Path Domain (26 Full-Depth Entries)
   Classic IIFE script (file:// & HTTPS safe, zero ES modules).
   Registers into global.SUITE_GLOSSARY_REG.
   Spec baseline: NVMe Base 2.4 · NVM Cmd Set 1.3 · PCIe Transport 1.4 ·
                  ZNS 1.2 · NVMe KV 1.1 · NVMe-MI 2.2 · OCP DSSD 2.7.
   ===================================================================== */
(function (global) {
  'use strict';

  var G = global.SUITE_GLOSSARY_REG || (global.SUITE_GLOSSARY_REG = []);
  function add(entry) { G.push(entry); }

  /* -------------------------------------------------------------------
     1. SQ/CQ — Submission & Completion Queues
     ------------------------------------------------------------------- */
  add({
    id: 'sq-cq',
    term: 'SQ/CQ',
    fullName: 'Submission & Completion Queues',
    aliases: ['SQ/CQ', 'Submission Queue', 'Completion Queue', 'SQ', 'CQ'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'io-path',
    diagram: 'sq-cq',
    oneLine: 'Paired lock-free circular ring buffers in host DRAM that let each CPU core submit 64-byte NVMe commands and reap 16-byte completions without cross-core contention.',
    bigPicture: 'Legacy SATA AHCI serialized every CPU core behind a single 32-slot command list protected by a global lock, starving multi-core servers and fast flash. NVMe Base 2.4 (§3.3) replaces that bottleneck with up to 65,535 independent I/O Submission Queues (`SQ`) and Completion Queues (`CQ`), alongside one Admin Queue Pair (`SQ0`/`CQ0`) configured through `AQA`/`ASQ`/`ACQ`. On PCIe, multiple I/O SQs may share one CQ (`N:1`), whereas NVMe-oF mandates a strict `1:1` queue pair. Assigning one queue pair per CPU core eliminates spinlocks across the entire host-to-SSD execution path.',
    howItWorks: [
      'Host driver reserves contiguous (or PRP-scattered) ring buffers in host DRAM and creates I/O pairs via Admin `Create I/O CQ (05h)` and `Create I/O SQ (01h)` after setting up `SQ0`/`CQ0`.',
      'Producer CPU writes one or more 64-byte SQEs at `SQ[Tail]`, issues a write memory barrier, and writes the new Tail index to the controller `SQyTDBL` MMIO doorbell.',
      'Controller arbitration (Round Robin or Weighted Round Robin with Urgent Priority Class) selects an SQ, fetches SQEs via PCIe `MRd` DMA, advances its internal `SQHD`, and executes commands out of order.',
      'Upon completion, the controller DMAs a 16-byte CQE into `CQ[Tail]` with the current `Phase Tag (P)` bit, raises MSI-X, and waits for the host to reap CQEs and update `CQyHDBL`.'
    ],
    formula: 'Empty: Head == Tail | Full: (Tail + 1) mod Depth == Head | Usable slots = Depth - 1 (Depth <= CAP.MQES + 1 <= 65,536)',
    example: 'On an OCP DSSD 2.7 drive (`NVMe-CFG-5` mandates queue depth >= 1,024), `SQ1` (1,024 x 64 B = 64 KiB at `IOVA 0xFFF8_0000`) and `CQ1` (1,024 x 16 B = 16 KiB at `IOVA 0xFFF7_0000`) serve CPU 6 without locking. Writing a 16 KiB checkpoint shard places an SQE into `SQ1` slot 3, rings `SQ1TDBL = 4`, and reaps `CQ1` slot 3 (`P = 1`, `SQHD = 4`) via `CQ1HDBL = 4` in ~14 us end to end.',
    whyItMatters: 'Per-core `SQ/CQ` isolation is the foundational reason NVMe scales past 3M IOPS on a single PCIe Gen5 SSD without choking multi-socket CPUs. Paired with WRR priority classes (`Admin > Urgent > High/Medium/Low`), queues also enforce hardware QoS between latency-critical metadata reads and bulk background compaction.',
    levers: [
      'Allocate one I/O `SQ/CQ` pair per physical CPU core (or NUMA-local core group) via `Set Features FID 07h` (Number of Queues) to eliminate cross-core locking.',
      'Size queue depth to at least 1,024 entries (`CAP.MQES`) for high-throughput workloads, remembering one ring slot is always reserved to distinguish full from empty.',
      'Split dedicated `poll` queues (interrupts disabled) from `default` MSI-X queues in `nvme.ko` (`poll_queues` module param) to power `io_uring` `IOPOLL`.',
      'Enable Weighted Round Robin (`CC.AMS = 001b`, `Set Features FID 01h`) to isolate Urgent/High latency queues from Low-priority background writers.'
    ],
    related: ['sqe', 'cqe', 'doorbell', 'blk-mq', 'queue-depth', 'msix']
  });

  /* -------------------------------------------------------------------
     2. SQE — Submission Queue Entry
     ------------------------------------------------------------------- */
  add({
    id: 'sqe',
    term: 'SQE',
    fullName: 'Submission Queue Entry',
    aliases: ['Submission Queue Entry', 'SQEs'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'sq-cq',
    oneLine: 'A fixed 64-byte, CPU-cache-line-aligned NVMe command descriptor encoding the opcode, namespace, DMA data pointers, and command-specific parameters.',
    bigPicture: 'Every Admin, Fabrics, and I/O command in NVMe Base 2.4 (§4.1, Fig. 92–93) fits inside an identical 64-byte (`16 DW`, `CC.IOSQES = 6`) Submission Queue Entry. Aligning the descriptor to a single 64-byte x86/ARM cache line lets the CPU commit the entire command in one burst write and lets the SSD pull it in one 16-DW PCIe Memory Read TLP. A common 40-byte header (`CDW0–CDW9`) standardizes opcode direction, `PRP`/`SGL` addressing, and correlation IDs across every NVMe command set, leaving 24 bytes (`CDW10–CDW15`) for command-specific fields.',
    howItWorks: [
      '`CDW0` (bytes `03:00`) packs `OPC[7:0]` (whose lowest two bits `DTD[1:0]` encode transfer direction: `00b` none, `01b` H2C, `10b` C2H, `11b` bidirectional), `FUSE[9:8]`, `PSDT[15:14]` (`00b` PRP, `01b`/`10b` SGL), and 16-bit `CID[31:16]` (`FFFFh` reserved).',
      '`CDW1` (bytes `07:04`) carries target `NSID` (`0h` unused, `FFFFFFFFh` broadcast), except on Fabrics commands (`OPC = 7Fh`) where byte `04` holds `FCTYPE`; `CDW2–3` are reserved in NVM commands or hold inline key bytes `0..7` in NVMe KV.',
      '`CDW4–5` (`MPTR`, bytes `23:16`) point to an optional separate metadata buffer on PCIe, while `CDW6–9` (`DPTR`, bytes `39:24`) store either `PRP1` + `PRP2` or an inline 16-byte `SGL1` descriptor.',
      '`CDW10–15` (bytes `63:40`) supply command-specific arguments such as 64-bit `SLBA`, 0-based `NLB`, `FUA`, FDP `DTYPE`/`DSPEC`, or `LID`/`FID`.'
    ],
    formula: 'SQE Size = 2^(CC.IOSQES) = 64 B (16 Dwords) | Slot Addr = SQ_Base + (Index * 64) | Max In-Flight CIDs / SQ = 65,535',
    example: 'In a 16 KiB Write at `SQ1` slot 3 (`IOVA 0xFFF8_00C0`), `nvme.ko` writes `CDW0 = 0x3027_0001` (`CID = 3027h`, `PSDT = 00b`, `OPC = 01h` Write), `NSID = 0x0000_0001`, `PRP1 = 0xFFE0_0000`, `PRP2 = 0xFFF6_4000` (3-entry PRP List), `CDW10–11` `SLBA = 0x0040_2000`, and `CDW12 = 0x0000_0003` (`NLB = 3` -> 4 x 4 KiB blocks). The SSD fetches all 64 bytes in a single 16-DW `MRd` TLP.',
    whyItMatters: 'Fixed-width 64-byte commands eliminate variable-length SCSI CDB parsing in hardware, allowing SSD ASICs to decode and dispatch millions of commands per second with deterministic sub-microsecond pipeline stages and trivial host-driver tagging.',
    levers: [
      'Encode a `blk-mq` tag plus a 4-bit generation counter into `CDW0.CID[15:0]` to detect stale completions in O(1) without extra lookups.',
      'Set `CDW12.DTYPE = 02h` and `CDW13.DSPEC = PID` on standard `Write (01h)` SQEs to enable FDP stream segregation without changing LBA semantics.',
      'Select `CDW0.PSDT = 01b` (SGL) instead of `00b` (PRP) when hardware supports SGLs and buffers are physically contiguous hugepages or non-page-aligned extents.',
      'Use `IORING_OP_URING_CMD` with 128-byte `io_uring` SQEs to pass arbitrary 64-byte NVMe SQEs (ZNS, KV, Admin) directly to `/dev/ngXnY`.'
    ],
    related: ['sq-cq', 'cqe', 'doorbell', 'prp', 'sgl', 'tlp']
  });

  /* -------------------------------------------------------------------
     3. CQE — Completion Queue Entry
     ------------------------------------------------------------------- */
  add({
    id: 'cqe',
    term: 'CQE',
    fullName: 'Completion Queue Entry',
    aliases: ['Completion Queue Entry', 'CQEs'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'sq-cq',
    oneLine: 'A 16-byte completion record DMA-written by the SSD to report command status, advance Submission Queue credits, and publish a Phase Tag flip.',
    bigPicture: 'Whenever an NVMe command finishes — whether succeeding normally or failing with media/protocol errors — the controller posts one 16-byte (`4 DW`, `CC.IOCQES = 4`) Completion Queue Entry into the paired CQ (NVMe Base 2.4 §4.2, Fig. 97–101). Instead of requiring the host to read an expensive MMIO status register over PCIe, the controller writes `DW3` last and inverts the `Phase Tag (P)` bit on every wrap around the ring, letting the CPU detect new completions purely in local cacheable DRAM.',
    howItWorks: [
      '`DW0` and `DW1` (bytes `07:00`) carry command-specific return values, such as the controller-assigned 64-bit `ALBA` for ZNS `Zone Append (7Dh)` or exact value byte length for NVMe KV `Retrieve (02h)`.',
      '`DW2` (bytes `11:08`) reports `SQHD[15:0]` (updated Submission Queue Head Pointer releasing consumed SQ slots) and `SQID[31:16]` (identifying the originating SQ when multiple SQs share a CQ; reserved on Fabrics).',
      '`DW3` (bytes `15:12`) combines `CID[15:0]`, the 1-bit `Phase Tag (P)` at bit `16`, and the 15-bit `STATUS[31:17]` field (`SC[24:17]`, `SCT[27:25]`, `CRD[29:28]`, `M[30]` More, `DNR[31]` Do Not Retry).',
      'Controller guarantees PCIe write ordering so payload DMA completes before the CQE `MWr` becomes visible, and the host stops reaping as soon as `CQE.DW3[16]` no longer equals its expected phase.'
    ],
    formula: 'CQE Size = 2^(CC.IOCQES) = 16 B (4 Dwords) | Slot Addr = CQ_Base + (Index * 16) | Expected Phase flips (0 <-> 1) on every CQ Head wrap',
    example: 'After staging a 16 KiB checkpoint write in PLP DRAM, the SSD issues one 16-byte posted `MWr` to `CQ1` slot 3 (`IOVA 0xFFF7_0030`) with `DW0/DW1 = 0`, `DW2 = 0x0001_0004` (`SQID = 1`, `SQHD = 4`), and `DW3 = 0x0001_3027` (`Status = 0`, `P = 1`, `CID = 3027h`). By contrast, an uncorrectable NAND read posts `DW3 = 0xC402_01A4`: `SCT = 2h` (Media Error), `SC = 81h` (Unrecovered Read Error), `M = 1` (details in `LID 01h`), and `DNR = 1` (Do Not Retry).',
    whyItMatters: 'The `Phase Tag` protocol eliminates host MMIO reads on the completion hot path and makes zero-interrupt polling (`SPDK`, `io_uring` `IOPOLL`) cheap, because the CPU spins on a single L1-cached dword until the SSD DMA updates it.',
    levers: [
      'Enable `Interrupt Coalescing` (`Set Features FID 08h`, `THR` + `TIME`) to amortize one MSI-X interrupt across multiple posted CQEs under heavy IOPS.',
      'Reap all consecutive CQEs whose `Phase Tag` matches expected phase before writing `CQyHDBL` once, cutting MMIO writes per batch.',
      'Honor `DW3.CRD` (Command Retry Delay) and `DW3.DNR` in multipath and retry logic to avoid retry storms during `ANA` state transitions.',
      'Inspect `DW0–DW1` directly via `io_uring_cqe` `big_cqe` for zero-overhead ZNS `ALBA` and NVMe KV byte-length results.'
    ],
    related: ['sq-cq', 'sqe', 'doorbell', 'msix', 'dma', 'tlp']
  });

  /* -------------------------------------------------------------------
     4. Doorbell — MMIO Queue Doorbells
     ------------------------------------------------------------------- */
  add({
    id: 'doorbell',
    term: 'Doorbell',
    fullName: 'MMIO Queue Doorbells',
    aliases: ['Doorbell', 'doorbell', 'Tail Doorbell', 'Head Doorbell', 'SQ1TDBL', 'CQ1HDBL'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'io-path',
    diagram: 'sq-cq',
    oneLine: 'Write-only 32-bit BAR0 MMIO registers that notify the NVMe controller of new Submission Queue entries and release reaped Completion Queue slots.',
    bigPicture: 'On memory-based PCIe transports (NVMe PCIe Transport 1.4 §3.1.2), host CPUs and the SSD coordinate circular ring ownership without polling across PCIe by ringing per-queue 32-bit Doorbell registers mapped at `BAR0 + 1000h`. Every queue pair `y` owns two registers spaced by a stride defined in `CAP.DSTRD`: `SQyTDBL` (Submission Queue Tail Doorbell) wakes the controller fetch engine, while `CQyHDBL` (Completion Queue Head Doorbell) returns completed CQ slots and re-arms MSI-X coalescing. Message-based NVMe-oF transports do not use hardware doorbells because Capsules carry arrival implicitly.',
    howItWorks: [
      'Host driver populates one or more 64-byte SQEs in host DRAM and executes a write memory barrier (`wmb()`) so DRAM stores become globally visible before the MMIO write.',
      'CPU issues a 1-DW (4-byte) posted PCIe Memory Write (`MWr`) storing the new 16-bit Tail index into `BAR0 + 1000h + (2y) * (4 << CAP.DSTRD)` (`SQyTDBL`).',
      'Controller doorbell logic detects `NewTail != OldTail`, marks `SQy` active in the arbiter, and issues PCIe `MRd` TLPs to fetch all newly queued SQEs.',
      'After reaping CQEs from `CQy`, the host writes the updated 16-bit Head index to `BAR0 + 1000h + (2y + 1) * (4 << CAP.DSTRD)` (`CQyHDBL`), freeing slots and re-enabling interrupts.'
    ],
    formula: 'SQyTDBL = BAR0 + 1000h + 2y * (4 << CAP.DSTRD) | CQyHDBL = BAR0 + 1000h + (2y + 1) * (4 << CAP.DSTRD)',
    example: 'With `BAR0 = 0xFB40_0000` and `CAP.DSTRD = 0` (4-byte stride, mandated by OCP DSSD 2.7 `NVMe-CFG-9`), Admin `SQ0TDBL`/`CQ0HDBL` sit at `1000h`/`1004h`, and I/O `SQ1TDBL`/`CQ1HDBL` sit at `1008h`/`100Ch` (`0xFB40_1008` and `0xFB40_100C`). Submitting 3 batched FDP writes into `SQ1` slots 1–3 requires just one 4-byte `MWr` (`SQ1TDBL <- 4`), amortizing the MMIO latency across all 3 commands.',
    whyItMatters: 'Uncached MMIO writes over PCIe cost hundreds of CPU cycles and trigger expensive VM-exits inside virtual machines. Batching SQE submissions and enabling Shadow Doorbells dramatically reduces CPU utilization per IOPS on high-queue-depth workloads.',
    levers: [
      'Batch multiple SQEs before issuing a single `SQyTDBL` write (`blk-mq` `bd->last` flag or `io_uring` batch submission) to amortize MMIO cost.',
      'Enable `Doorbell Buffer Config (Admin OPC 7Ch)` with Annex B.5 `Shadow Doorbell` and `EventIdx` host-RAM pages in virtualized/emulated NVMe controllers to suppress unnecessary VM-exits.',
      'Avoid reading doorbell registers — they are write-only in the specification and MMIO reads stall the CPU pipeline for a full PCIe round trip.',
      'Map `BAR0` directly into userspace via `vfio-pci` (`SPDK`) so doorbell writes execute without kernel transitions.'
    ],
    related: ['sq-cq', 'sqe', 'cqe', 'bar0', 'pcie', 'sriov']
  });

  /* -------------------------------------------------------------------
     5. PRP — Physical Region Page
     ------------------------------------------------------------------- */
  add({
    id: 'prp',
    term: 'PRP',
    fullName: 'Physical Region Page',
    aliases: ['Physical Region Page', 'PRP List', 'PRPs'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'io-path',
    diagram: 'prp-sgl',
    oneLine: 'Fixed-size host memory page pointers (`PRP1`, `PRP2`, and chained `PRP Lists`) used by PCIe NVMe SSDs to execute parallel out-of-order DMA transfers.',
    bigPicture: 'Physical Region Pages (NVMe Base 2.4 §4.3.1, Fig. 110–113) are the native DMA addressing format of NVMe over PCIe (`CDW0.PSDT = 00b`), mandatory for all PCIe Admin commands and standard for block I/O. Every PRP entry is an 8-byte physical (or IOVA) pointer referencing a controller-configured fixed page size (`2^(12 + CC.MPS)` bytes, typically `4 KiB`). Because every page after the first starts strictly at offset `0h` and spans an identical page size, SSD hardware DMA engines know the exact byte offset of every page immediately without walking variable segment lengths.',
    howItWorks: [
      'Host driver DMA-maps the I/O buffer (obtaining `IOVA`s when `IOMMU` is active) and writes the first page address — optionally with a dword-aligned byte offset — into `SQE.DPTR.PRP1`.',
      'If the transfer stays within one page, `PRP2` is unused; if it spans exactly two pages, `PRP2` holds the direct address of page 2 (offset `0h`).',
      'If the transfer crosses more than one page boundary (3+ pages), `PRP2` points to a qword-aligned `PRP List` in host DRAM containing 8-byte page addresses (all offset `0h`).',
      'When a transfer needs more entries than fit in one `PRP List` page (512 entries per 4 KiB page), the final 8-byte slot chains to the next `PRP List` page.'
    ],
    formula: 'PageSize = 2^(12 + CC.MPS) (4 KiB..128 MiB) | Max Direct PRP1+PRP2 = 2 * PageSize - Offset | Entries / 4 KiB List Page = 512',
    example: 'For a 16 KiB checkpoint write at offset `0x000` with `CC.MPS = 0` (`4 KiB` pages), `PRP1 = 0xFFE0_0000` covers page 0 and `PRP2 = 0xFFF6_4000` points to a 3-entry `PRP List` (`0xFFE0_1000`, `0xFFE0_2000`, `0xFFE0_3000`), which the SSD pulls in a single 24 B (6-DW) `MRd` TLP. For a 128 KiB Read starting at offset `0x200` (3,584 B left in page 0), 32 additional pages are required, so `PRP2` points to a 256-byte `PRP List`.',
    whyItMatters: 'Fixed-page PRPs simplify SSD DMA silicon and enable massive out-of-order PCIe read/write splitting across 4 KiB chunks. However, `PRP Lists` require an extra DMA round-trip and `IOTLB` lookup for every I/O above 8 KiB, and PRPs cannot represent arbitrary sub-page scatter-gather fragments or run over NVMe-oF.',
    levers: [
      'Align `O_DIRECT` user buffers to 4 KiB (`CC.MPS = 0`) page boundaries so a 4 KiB or 8 KiB I/O fits in `PRP1`/`PRP2` without allocating a `PRP List` page.',
      'Back application buffers with 2 MiB hugepages so all pages inside a `PRP List` share a single 2 MiB `IOTLB` entry after the first translation.',
      'Switch to `SGL` (`PSDT = 01b`) when issuing large physically contiguous hugepage transfers on SGL-capable PCIe SSDs to eliminate the extra `PRP List` DMA fetch.',
      'Pre-allocate per-CPU `dma_pool` slabs for `PRP List` pages in drivers to avoid hot-path allocation overhead and keep list pages warm in the `IOTLB`.'
    ],
    related: ['sgl', 'sqe', 'dma', 'iommu', 'iova', 'mdts']
  });

  /* -------------------------------------------------------------------
     6. SGL — Scatter-Gather List
     ------------------------------------------------------------------- */
  add({
    id: 'sgl',
    term: 'SGL',
    fullName: 'Scatter-Gather List',
    aliases: ['Scatter-Gather List', 'SGLs'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'prp-sgl',
    oneLine: 'Byte-granular 16-byte DMA descriptor chains supporting arbitrary buffer lengths, Bit Buckets, and RDMA keys — optional on PCIe and mandatory on NVMe-oF.',
    bigPicture: 'Scatter-Gather Lists (NVMe Base 2.4 §4.3.2, Fig. 115–124) overcome the fixed-page rigidity of PRPs by describing host or fabric memory with 16-byte typed descriptors selected via `CDW0.PSDT = 01b` or `10b`. While optional for PCIe I/O commands (advertised in Identify Controller `SGLS`), SGLs are mandatory for all Admin, Fabrics, and I/O commands on message-based NVMe-oF transports. Because a single descriptor can span up to 4 GiB of contiguous memory — or carry an RDMA `R_Key` — SGLs cut descriptor-fetch traffic and allow zero-copy networking and database projection.',
    howItWorks: [
      'Byte `15` of every 16-byte descriptor encodes `SGLID = SGLDT[7:4] | SGLDST[3:0]`, selecting among six defined types (`0h`–`5h`).',
      '`SGLDT 0h` (`Data Block`) describes an arbitrary byte-granular address and 32-bit length; `1h` (`Bit Bucket`) instructs the controller to discard `LEN` read bytes without writing host RAM.',
      '`SGLDT 2h` (`Segment`) and `3h` (`Last Segment`) chain arrays of additional 16-byte descriptors in host DRAM whenever a transfer needs more than one inline descriptor.',
      '`SGLDT 4h` (`Keyed SGL Data Block`) carries a 24-bit length (up to `16 MiB - 1`) plus a 32-bit RDMA `R_Key` for NVMe/RDMA, while `5h` (`Transport SGL`) delegates transfer framing to NVMe/TCP or FC.'
    ],
    formula: 'Descriptor Size = 16 B | SGLDT 0h Max = 4 GiB - 1 | SGLDT 4h (Keyed RDMA) Max = 16 MiB - 1 (24-bit LEN) + 32-bit R_Key',
    example: 'Reading 128 KiB into a contiguous registered hugepage buffer over RoCEv2 (`R_Key = 0x9A4F1102`) packs one 16-byte `Keyed SGL Data Block` (`SGLDT = 4h`, `SGLDST = 0h`, `LEN = 0x020000`) directly into `SQE.DPTR` (`SGL1`), needing zero secondary descriptor fetches — compared to a 31-entry (`248 B`) `PRP List` fetch for the same 128 KiB transfer under 4 KiB PRPs.',
    whyItMatters: 'SGLs unify local PCIe DMA and disaggregated NVMe-oF transfers under one addressing model, eliminate page-alignment copies for network packets or unaligned object payloads, and save PCIe read round-trips on large contiguous I/Os.',
    levers: [
      'Tune `nvme.sgl_threshold` in Linux `nvme.ko` (default 32 KiB) so large contiguous hugepage I/Os prefer a single inline `SGL1` descriptor over multi-entry `PRP Lists`.',
      'Check Identify Controller `SGLS` (`Keyed SGL`, `Bit Bucket`, `MPTR SGL`, `SGL Threshold` `MSDBD`) before enabling PCIe SGLs in userspace drivers.',
      'Use `SGLDT 1h` (`Bit Bucket`) on columnar/database reads to skip unneeded blocks inside a larger sequential media read without allocating dummy host buffers.',
      'Pack small NVMe-oF writes as in-capsule data (`SGLDST = 1h` Offset) to eliminate an entire RDMA Read or TCP R2T round trip.'
    ],
    related: ['prp', 'sqe', 'nvme-of', 'rdma', 'dma', 'mdts']
  });

  /* -------------------------------------------------------------------
     7. FDP — Flexible Data Placement
     ------------------------------------------------------------------- */
  add({
    id: 'fdp',
    term: 'FDP',
    fullName: 'Flexible Data Placement',
    aliases: ['Flexible Data Placement'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'fdp',
    oneLine: 'NVMe 2.4 host-guided write placement that tags standard LBA writes with Placement Identifiers to isolate data lifetimes onto separate NAND Reclaim Units and slash WAF toward 1.0x.',
    bigPicture: 'On conventional SSDs, unrelated host streams — rolling AI checkpoints, short-lived WALs, and cold archive shards — land mixed inside the same NAND erase blocks, forcing background garbage collection (`GC`) to read and rewrite surviving cold pages and inflating `WAF` to `2.5x–4x`. Flexible Data Placement (NVMe Base 2.4 §8.1.12, TP4146) solves this without breaking POSIX or requiring ZNS sequential-write rewrites: hosts keep issuing ordinary random LBA `Write (01h)` commands, simply adding a directive hint that steers matching-lifetime writes into isolated physical `Reclaim Units`.',
    howItWorks: [
      'Host enables FDP per Endurance Group (`Set Features FID 1Dh`) and queries `Get Log Page` `LID 20h` (FDP Configurations) and `LID 21h` (Reclaim Unit Handle Usage) to discover `NRG`, `RGIF`, and available Placement Handles (`PHNDL`).',
      'For each `Write (OPC 01h)` SQE, host sets `CDW12.DTYPE = 02h` (bits `23:20`, Data Placement Directive) and places a 16-bit `Placement Identifier` (`PID` = `RGID` + `PHNDL`) into `CDW13.DSPEC` (bits `31:16`).',
      'SSD FDP engine maps `PID` through the namespace Placement Handle table onto a `Reclaim Unit Handle` (`RUH`), programming the payload into that handle’s dedicated open NAND `Reclaim Unit` (`RU`).',
      'Invalid or out-of-range PIDs never fail a write — the controller falls back to a default RUH and logs an FDP Event in `LID 23h`, while `LID 22h` continuously tracks `HBMW`, `MBMW`, and `MBE` for real-time WAF monitoring.'
    ],
    formula: 'FDP WAF = LID_22h.MBMW / LID_22h.HBMW | SQE Tag: CDW12.DTYPE[23:20] = 02h & CDW13.DSPEC[31:16] = PID (RGID | PHNDL)',
    example: 'On an OCP Single Reclaim Group SSD (`NRG = 1`, `RGIF = 0`, `NRUH = 8`), an AI node tags 16 KiB rolling checkpoints with `CDW12.DTYPE = 02h`, `CDW13.DSPEC = 0000h` (`PHNDL 0 -> RUH 0`), KV spills with `0001h` (`RUH 1`), and cold logs with `0002h` (`RUH 2`). When checkpoint N-1 expires and is deallocated (`09h`), all 32 pages (128 KiB) of `RU 0.0` invalidate simultaneously: GC relocates 0 B and `LID 22h` confirms `WAF = 1.00` vs `2.50` without FDP.',
    whyItMatters: 'Driving `WAF` from `3.0x` down to `~1.04x` triples flash endurance (or unlocks denser QLC media), eliminates GC-induced p99 tail-latency spikes by up to 65%, and sustains high write bandwidth — all while remaining backward-compatible with standard LBA namespaces and filesystems.',
    levers: [
      'Group application writers strictly by expected invalidation/deletion time (e.g., WAL, L0–L2 SSTables, cold L4/archives) onto distinct `PHNDL`s.',
      'Pair FDP stream writes with timely `Dataset Management Deallocate (09h)` when a generation or SSTable expires so whole RUs empty with zero GC copy.',
      'Monitor `LID 22h` (`HBMW`, `MBMW`, `MBE`) and `LID 23h` (Invalid PID / Reclaim Unit reallocation events) to catch mistagged host streams.',
      'Use `Persistently Isolated` RUHs for long-lived cold data so controller GC cannot merge cold extents back into hot RUs.'
    ],
    related: ['ruh', 'waf', 'gc', 'endurance-group', 'zns', 'trim-deallocate']
  });

  /* -------------------------------------------------------------------
     8. RUH — Reclaim Unit Handle
     ------------------------------------------------------------------- */
  add({
    id: 'ruh',
    term: 'RUH',
    fullName: 'Reclaim Unit Handle',
    aliases: ['Reclaim Unit Handle', 'Reclaim Unit', 'Reclaim Group', 'RUHs'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'fdp',
    oneLine: 'The FDP write-steering handle that maps a namespace Placement Handle onto an active erase-aligned NAND Reclaim Unit inside a Reclaim Group.',
    bigPicture: 'NVMe Base 2.4 (§3.2.4, §8.1.12) structures FDP media into three nested abstractions inside an Endurance Group: `Reclaim Groups` (`RGs`, physical media/die subsets for fault or channel isolation), `Reclaim Units` (`RUs`, erase-aligned NAND superblocks reclaimed atomically), and `Reclaim Unit Handles` (`RUHs`, logical write pointers exposed to namespaces). A host never addresses physical NAND blocks directly; instead, each `Placement Handle` (`PHNDL`) in a write’s `PID` indexes an `RUH`, which transparently rotates to a fresh erased `RU` whenever the active `RU` fills.',
    howItWorks: [
      'Host inspects `LID 20h` (FDP Configurations) to read `NRG` (number of Reclaim Groups), `RGIF` (bits of 16-bit `PID` allocated to `RGID`), and `NRUH` (total RUHs), plus `LID 21h` to inspect `RUH` ownership and `Initially` vs `Persistently Isolated` attributes.',
      'Each namespace maintains a Placement Handle list mapping `PHNDL` indices (`0..n-1`) onto Endurance Group `RUH`s, isolating namespaces or sharing handles intentionally across namespaces.',
      'As tagged writes arrive, the `RUH` appends data to its current active `RU` in the selected `RG` and decrements `RUAMW` (Reclaim Unit Available Media Writes, queryable via `I/O Management Receive 12h`).',
      'When `RUAMW` reaches zero — or when the host explicitly issues `I/O Management Send (1Dh, MO = 01h Reclaim Unit Handle Update)` — the `RUH` closes the full `RU` and attaches a freshly erased `RU`.'
    ],
    formula: 'PID (16-bit in CDW13.DSPEC) = (RGID << (16 - RGIF)) | PHNDL | RU Capacity = N_dies * Planes * EraseBlockSize',
    example: 'On a 61.44 TB SSD configured with `NRG = 4` (`RGIF = 2` upper bits for `RG 0..3`) and `8 RUHs` per group mapped to 32 GiB NAND superblocks, `PID = 0x4002` routes a write to `RGID = 1` (`01b`) and `PHNDL = 2 -> RUH 2` (`Persistently Isolated`). On an OCP Single Reclaim Group drive (`NRG = 1`, `RGIF = 0`), `PID = 0x0002` maps directly to `PHNDL 2 -> RUH 2`, filling `RU 0.4` without touching `RUH 0` or `RUH 1`.',
    whyItMatters: '`RUH` abstraction gives hosts deterministic physical erase isolation while shielding software from NAND bad-block remapping, die geometry changes, and open-block limits — delivering near-ZNS efficiency with zero host write-pointer management.',
    levers: [
      'Choose `Persistently Isolated` RUHs (visible in `LID 21h`) for cold/long-lived tiers so controller GC is forbidden from merging different handles into the same RU.',
      'Query `I/O Management Receive (12h)` (`RUAMW`) to align large SSTable or checkpoint file sizes with remaining `RU` capacity before rotation.',
      'Issue `I/O Management Send (1Dh)` (`RUH Update`) only at major generation boundaries to avoid prematurely closing half-empty RUs and wasting over-provisioning.',
      'Use `RGIF > 0` multi-Reclaim-Group layouts when host software wants deterministic channel/die-set fault isolation across shards.'
    ],
    related: ['fdp', 'endurance-group', 'erase-block', 'waf', 'gc', 'namespace']
  });

  /* -------------------------------------------------------------------
     8B. PID — Placement Identifier / Placement Handle / RUAMW
     ------------------------------------------------------------------- */
  add({
    id: 'placement-id',
    term: 'PID',
    fullName: 'Placement Identifier & Placement Handle',
    aliases: ['Placement Identifier', 'Placement Handle', 'PHNDL', 'RUAMW', 'RGIF', 'RGID'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'fdp',
    oneLine: 'The 16-bit FDP write-steering tag in CDW13.DSPEC splitting into Reclaim Group ID (RGID) and namespace Placement Handle (PHNDL) while RUAMW tracks remaining superblock writes.',
    bigPicture: 'To steer host writes onto physical flash without altering LBA block semantics, NVMe Base 2.4 (`§5.2.13.1.29` Fig. 296–297, `§8.1.12`) pairs two identifiers across every FDP write. Each namespace declares a `Placement Handle` (`PHNDL`) list at `create-ns` time mapping stream numbers `0..NPH-1` onto Endurance Group `Reclaim Unit Handles` (`RUH`). Every `Write (01h)` carries `CDW12.DTYPE = 02h` and a 16-bit `Placement Identifier` (`PID`) in `CDW13.DSPEC[31:16]`. `RGIF` bits split `PID` into upper `RGID` bits and lower `PHNDL` bits, while `I/O Management Receive (12h)` reports remaining `RUAMW` logical blocks.',
    howItWorks: [
      'When `RGIF = 0h` (single Reclaim Group, `NRG = 1`), all 16 bits `PID[15:00]` encode `PHNDL`; when `RGIF > 0h`, upper bits `PID[15:(16-RGIF)]` select `RGID` and lower bits `PID[(15-RGIF):00]` select `PHNDL`.',
      'Controller translates `PHNDL` via the namespace Placement Handle List onto an `RUH`, programming the payload into that handle’s active `RU` inside `RGID` and decrementing `RUAMW` by `NLB + 1`.',
      'If a host sends an out-of-range `PID` (`RGID >= NRG` or `PHNDL >= NPH`), the write is NEVER aborted — the controller absorbs it via an accessible fallback RUH and emits Host Event `03h` (`Invalid Placement Identifier`).',
      'Hosts poll `RUAMW` and `EARUTR` via `I/O Management Receive (12h, MO = 01h)` (`nvme fdp status`) or advance handles cleanly via `I/O Management Send (1Dh, MO = 01h)` (`nvme fdp update`).'
    ],
    formula: 'PID = (RGID << (16 - RGIF)) | PHNDL | Remaining RU Capacity = RUAMW * LBA_Size',
    example: 'In SPDK `fdp` test output (Samsung FDP v4 §10, `NRG = 2`, `RGIF = 2`), `Placement Identifier 0x0001` targets `RG 0`, `PH 1 -> RUH 2` (`RUAMW = 0x6000` blocks), while `0x4001` targets `RG 1`, `PH 1 -> RUH 2`. Sending `PID = 0x00FF` logs Host Event `03h` without dropping the write.',
    whyItMatters: '16-bit `PID` tagging requires zero protocol round-trips per write, gracefully falls back on host misconfiguration without failing production I/O, and gives alignment-aware apps (`CacheLib`, RocksDB, checkpoint writers) exact `RUAMW` superblock visibility.',
    levers: [
      'Verify `LID 20h` `RGIF` before packing `RGID` into upper bits of `CDW13.DSPEC` (`0` on OCP Single RG drives).',
      'Enable Host Event `03h` (`Invalid Placement Identifier`) via `FID 1Eh` during bring-up so mistagged streams surface immediately in `LID 23h`.',
      'Align large object/SSTable allocation boundaries to `RUAMW` (e.g. via `nvme fdp status`) to avoid spanning two RUs unnecessarily.',
      'Use `io_uring_cmd` (`fio --fdp=1 --fdp_pli=...`) or `lblk write-dir` on `/dev/ngXnY` when bypassing kernel write-hint mappings.'
    ],
    related: ['fdp', 'ruh', 'sqe', 'waf', 'gc', 'endurance-group']
  });

  /* -------------------------------------------------------------------
     9. ZNS — Zoned Namespaces
     ------------------------------------------------------------------- */
  add({
    id: 'zns',
    term: 'ZNS',
    fullName: 'Zoned Namespaces',
    aliases: ['Zoned Namespaces', 'Zone Append', 'Zoned Namespace'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'zns',
    oneLine: 'An NVMe Command Set (`CSI = 02h`) that exposes erase-aligned sequential-write zones directly to the host, eliminating device-side garbage collection and giant 4 KiB L2P tables.',
    bigPicture: 'Traditional block SSDs hide flash erase physics behind an expensive FTL requiring ~1 GB of controller DRAM per TB for 4 KiB `L2P` tables and 7–28% hidden over-provisioning (`OP`) for background `GC`. The NVMe Zoned Namespace Command Set (`CSI = 02h`, ZNS 1.2) hands placement and reclamation directly to log-structured host software (RocksDB ZenFS, Ceph, checkpoint log engines): the LBA space is partitioned into fixed-size zones aligned to NAND erase-block stripes that must be written sequentially from a Write Pointer (`WP`) and explicitly reset as a whole before reuse.',
    howItWorks: [
      'Each zone tracks a state machine (`Empty ZSE`, `Implicitly Open ZSIO`, `Explicitly Open ZSEO`, `Closed ZSC`, `Full ZSF`, `Read Only`, `Offline`), bounded by controller `MAR` (Max Active) and `MOR` (Max Open) zone limits.',
      'Standard `Write (01h)` must land strictly at the zone’s current `WP` (limiting `QD` to 1 per zone unless serialized), whereas `Zone Append (OPC 7Dh)` supplies only the zone base `ZSLBA` in `CDW10–11` so multiple threads append concurrently without a host lock.',
      'For `Zone Append (7Dh)`, the controller serializes writes internally, advances `WP`, and returns the 64-bit Assigned LBA (`ALBA`) in `CQE DW0–1` so host indexes learn where each record landed.',
      'When all data in a full zone expires, the host sends `Zone Management Send (OPC 79h, CDW13.ZSA = 04h Reset Zone)` to erase the backing NAND superblock directly with zero GC data relocation.'
    ],
    formula: 'ZNS CSI = 02h | Zone Append = OPC 7Dh (Input: ZSLBA -> Output: CQE DW0-1 ALBA) | Reset Zone = OPC 79h, CDW13.ZSA = 04h',
    example: 'On ZNS `NSID 2` (`CSI = 02h`), parallel WAL workers submit a 16 KiB `Zone Append (OPC 7Dh)` targeting Zone 1 (`ZSLBA = 0x0001_0000`, `NLB = 3`). The SSD stripes data across `D0–3·B1·P6`, bumps `WP` from `0x0001_0018` to `0x0001_001C`, and returns `ALBA = 0x0001_0018` in `CQE DW0–1`. Expiring Zone 0 via `Zone Management Send (79h, ZSA = 04h)` erases all 4 dies of block 0 directly (`WAF = 1.00`, 0 B GC copy) while shrinking SSD DRAM from 1 GB/TB to a tiny zone-to-block map.',
    whyItMatters: 'ZNS achieves strict `WAF = 1.00`, deterministic latency free of background GC interference, dramatically smaller SSD DRAM BOM on 64–128 TB drives, and higher usable capacity by eliminating hidden drive-side over-provisioning — at the cost of requiring zone-aware host software.',
    levers: [
      'Use `Zone Append (OPC 7Dh)` (bounded by `ZASL` Maximum Zone Append Size) instead of serialized `Write (01h)` to unlock high queue depth per open zone.',
      'Respect `MAR` and `MOR` limits by explicitly closing (`ZSA = 01h`) or finishing (`ZSA = 02h`) idle zones before opening new ones.',
      'Align host LSM SSTable or checkpoint segment sizes to `ZCAP` (Zone Capacity, which may be slightly smaller than `ZSZE` Zone Size due to power-of-2 LBA alignment).',
      'Compare ZNS against `FDP`: pick ZNS when you own the entire log-structured stack and want minimal SSD DRAM/OP, or pick FDP when you need standard random-write LBA compatibility.'
    ],
    related: ['fdp', 'waf', 'ftl', 'l2p', 'erase-block', 'over-provisioning']
  });

  /* -------------------------------------------------------------------
     10. NVMe KV — Key-Value Command Set
     ------------------------------------------------------------------- */
  add({
    id: 'nvme-kv',
    term: 'NVMe KV',
    fullName: 'Key-Value Command Set',
    aliases: ['NVMe KV', 'Key-Value Command Set', 'KV Command Set', 'NVMe Key-Value'],
    exactOnly: false,
    caseSensitive: false,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'An NVMe Command Set (`CSI = 01h`) that stores and retrieves variable-length objects directly by key inside the SSD, eliminating LBA block allocation, filesystems, and host LSM compaction.',
    bigPicture: 'Running a key-value store (RocksDB, feature stores, object metadata) atop a POSIX filesystem and conventional LBA SSD stacks three independent log-structured layers — WAL/LSM compaction, filesystem extent trees, and SSD FTL — inflating write amplification `5x–15x`. The NVMe Key-Value Command Set (`CSI = 01h`, NVMe KV 1.1) collapses those layers into the SSD controller itself, exposing byte-granular `Store`, `Retrieve`, `Delete`, `List`, and `Exist` commands directly over NVMe queues. Note that `NVMe KV` is a persistent storage protocol and is completely distinct from LLM transformer attention `KV-Cache` in GPU HBM.',
    howItWorks: [
      'Application bypasses VFS and `blk-mq` via Linux `/dev/ngXnY` and `io_uring` (`IORING_OP_URING_CMD`), targeting a namespace formatted with `CSI = 01h`.',
      'For keys up to 16 bytes, `Store (OPC 01h)` and `Retrieve (OPC 02h)` pack the entire key inline inside the 64-byte SQE (`CDW2–3` bytes `0..7` and `CDW14–15` bytes `8..15`), setting byte-granular value size in `CDW10` and Key Length (`KL`) in `CDW11[7:0]`.',
      'SSD KV-FTL hashes the key into its controller DRAM index (`KeyHash -> PPA + offset + length`) and programs a self-describing `[key header | value | LDPC parity]` frame directly to NAND with zero 4 KiB padding waste.',
      'On `Retrieve (02h)`, the controller probes the DRAM hash index in O(1), reads and verifies the exact on-media key header, DMAs exact value bytes to host RAM, and returns total value size in `CQE DW0` (or completes immediately with Status `87h Key Does Not Exist` and 0 NAND reads on miss).'
    ],
    formula: 'NVMe KV CSI = 01h | Opcodes: Store 01h, Retrieve 02h, List 06h, Delete 10h, Exist 14h | Inline Key <= 16 B (CDW2-3 + CDW14-15)',
    example: 'An AI metadata service stores a 4,096 B tensor manifest under the 16-byte ASCII key `"ckpt:step_048200"` using `Store (OPC 01h, CDW10 = 0x1000, KL = 16)` on `NSID 3` (`CSI = 01h`). One 64 B SQE delivers both command and key; the SSD hashes it (`0x9F4A_2C18_77E1_0B3D -> D0·B0·P4`) and writes 4 KiB once (`WAF = 1.00`). A subsequent `Retrieve (OPC 02h)` returns the exact 4,096 B value and reports `0x0000_1000` in `CQE DW0`.',
    whyItMatters: 'Native key-value storage eliminates multi-layer write amplification, slashes host CPU cycles spent on LSM compaction and B-tree traversal, and serves sub-4 KiB variable-length objects at exact byte granularity without block alignment waste.',
    levers: [
      'Keep keys <= 16 bytes (e.g., fixed-length hashes or compact prefix IDs) so every key travels inline inside the 64-byte SQE with zero extra DMA fetch.',
      'Use conditional `Store (01h)` option flags (`CDW11`: store-only-if-exists / store-only-if-not-exists) for atomic metadata updates without read-modify-write races.',
      'Use lightweight `Exist (OPC 14h)` probes to test membership directly against controller DRAM with zero NAND reads.',
      'Submit batches over `/dev/ngXnY` using `IORING_OP_URING_CMD` or `SPDK` to bypass kernel block-layer assumptions tied to fixed LBA sizes.'
    ],
    related: ['sqe', 'cqe', 'io-uring', 'namespace', 'waf', 'ftl']
  });

  /* -------------------------------------------------------------------
     11. Namespace — NVMe Namespace
     ------------------------------------------------------------------- */
  add({
    id: 'namespace',
    term: 'Namespace',
    fullName: 'NVMe Namespace',
    aliases: ['Namespace', 'Namespaces', 'NSID'],
    caseSensitive: false,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'A formatted, independently addressable logical storage volume inside an NVM Subsystem identified per controller by a 32-bit `NSID` and globally by `NGUID`/`UUID`.',
    bigPicture: 'In NVMe Base 2.4 (§3.2.1), a single physical SSD or NVMe-oF subsystem does not have to appear as one monolithic disk. Capacity inside an `Endurance Group` can be carved dynamically into multiple `Namespaces`, each formatted with its own Command Set (`NVM` `CSI = 00h`, `NVMe KV` `CSI = 01h`, or `ZNS` `CSI = 02h`), LBA size (`512 B` or `4 KiB`), optional end-to-end metadata (`DIF/DIX`), and access scope — either private to one controller/VF or shared across multiple controllers with NVMe Reservations. NVMe 2.4 (§8.1.10) further introduces `Dispersed Namespaces` spanning multiple participating NVM subsystems.',
    howItWorks: [
      'Administrator allocates a namespace from unallocated `Endurance Group` capacity via `Namespace Management (Admin OPC 0Dh, SEL = 0h Create)` specifying size (`NSZE`), capacity (`NCAP`), LBA Format (`FLBAS`), and `CSI`.',
      'Administrator binds the namespace to one or more controllers via `Namespace Attachment (Admin OPC 15h, SEL = 0h Attach)`, exposing it under a controller-scoped 32-bit `NSID` (`1..FFFFFFFEh`; `FFFFFFFFh` broadcast).',
      'Host discovers namespace geometry via `Identify (06h)` (`CNS 00h` NVM NS, `CNS 03h` Descriptor List returning global `NGUID`/`EUI-64`/`UUID`, `CNS 05h` I/O Cmd Set specific).',
      'Every I/O SQE routes to the target volume via `SQE.CDW1 (NSID)`; shared namespaces coordinate multi-host fencing through Reservations (`0Dh`/`0Eh`/`11h`/`15h`) and `ANA` groups.'
    ],
    formula: 'NSID Range = 1..FFFFFFFEh (0h = unused, FFFFFFFFh = broadcast) | Capacity = NSZE * 2^(LBAF.LBADS)',
    example: 'On a 61.44 TB dual-port enterprise SSD, `Endurance Group 1` allocates `NSID 1` (16 TB, `LBADS = 12` -> 4 KiB blocks, `CSI = 00h`) and `NSID 2` (14 TB, 4 KiB + 64 B extended `DIX` metadata) and attaches both to `Controller 0` and `Controller 1` with distinct `NGUID`s. In Linux, shared namespaces present a single `/dev/nvme0n1` multipath block device managed by `ANA`.',
    whyItMatters: 'Namespaces turn a single high-capacity 64–128 TB SSD into a multi-tenant composable storage pool, letting cloud hypervisors isolate tenants across `SR-IOV` VFs, mix LBA/ZNS/KV workloads, and format distinct LBA + protection-information profiles on the same hardware.',
    levers: [
      'Format namespaces with 4 KiB native sectors (`LBADS = 12`) rather than 512 B emulation to match FTL mapping units and eliminate sub-4K read-modify-write.',
      'Always identify volumes by immutable `NGUID`/`UUID` (`Identify CNS 03h`) rather than `NSID`, since `NSID`s are controller-local and can differ across controllers.',
      'Attach private tenant namespaces 1:1 to `SR-IOV` Virtual Functions for hardware-enforced cloud multi-tenancy and NVMe 2.4 live migration.',
      'Enable NVMe Reservations (`CRKEY`/`PRKEY`) on shared dual-port or NVMe-oF namespaces to prevent split-brain corruption across clustered hosts.'
    ],
    related: ['endurance-group', 'ana', 'sriov', 'lba', 'zns', 'dif-dix']
  });

  /* -------------------------------------------------------------------
     12. Endurance Group — NVMe Endurance Group
     ------------------------------------------------------------------- */
  add({
    id: 'endurance-group',
    term: 'Endurance Group',
    fullName: 'NVMe Endurance Group',
    aliases: ['Endurance Group', 'Endurance Groups'],
    caseSensitive: false,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'A wear-leveling, capacity-accounting, and FDP-enablement pool grouping physical NAND Media Units under an independent 16-bit `ENDGID` inside an NVM Subsystem Domain.',
    bigPicture: 'As enterprise SSDs scale past 64–128 TB and serve multiple tenants or mixed write intensities, treating the entire drive as one opaque health counter masks which workload is burning P/E cycles. NVMe Base 2.4 (§3.2.3, §3.8) defines `Endurance Groups` inside a `Domain` to pool physical NAND `Media Units` for shared wear leveling, capacity allocation (`TNVMCAP`/`UNVMCAP`), and per-group health telemetry (`LID 09h`). Crucially, NVMe 2.4 schedules legacy `NVM Sets` (§3.2.2) for obsolescence in August 2027 in favor of `Endurance Groups` paired with `Flexible Data Placement (FDP)`.',
    howItWorks: [
      'Physical NAND dies/channels (`Media Units`) inside a `Domain` are assigned to one or more `Endurance Groups` (`ENDGID`), configured statically at manufacturing or dynamically via `Capacity Management (20h)`.',
      'The controller enforces wear leveling and tracks `Available Spare`, `Percentage Used`, `Endurance Estimate`, and `Media Errors` independently for each `ENDGID`.',
      'Host reads per-pool wear health via `Get Log Page (02h, LID 09h Endurance Group Information)` with `LSI = ENDGID`, and enables `FDP` at the Endurance Group level via `Set Features (FID 1Dh)`.',
      'Namespaces created within an Endurance Group draw capacity from its pool (`UNVMCAP`) and inherit its `FDP` Reclaim Group/Handle configuration.'
    ],
    formula: 'EG Remaining Capacity = UNVMCAP <= TNVMCAP | Health Log = Get Log Page LID 09h (LSI = ENDGID)',
    example: 'A 61.44 TB dual-port SSD splits its 32 NAND channels into two 30.72 TB `Domains`. `Domain 0` contains `Endurance Group 1` (`ENDGID = 1`, 16 NAND channels, FDP enabled with 4 `Reclaim Groups` and 8 `RUH`s). Two tenant namespaces (`NSID 1` = 16 TB, `NSID 2` = 14 TB) share `ENDGID 1` wear leveling across all 16 channels while remaining physically erase-isolated via separate `RUH`s and reporting independent `LID 09h` wear metrics.',
    whyItMatters: 'Endurance Groups provide the clean modern boundary for wear accounting, capacity provisioning, and `FDP` enablement — allowing hyperscalers to isolate noisy-neighbor wear and retire legacy `NVM Sets` cleanly.',
    levers: [
      'Poll `LID 09h` (`Percentage Used`, `Available Spare`, `Endurance Estimate`) per `ENDGID` alongside global `LID 02h` SMART to monitor multi-domain or partitioned SSDs.',
      'Enable `FDP` (`Set Features FID 1Dh`) at the Endurance Group boundary before creating namespaces so all allocated volumes can tag write lifetimes.',
      'Migrate designs off deprecated `NVM Sets` (`NVMSETID`) onto `Endurance Groups` + `FDP` `Reclaim Groups` ahead of the August 2027 NVMe deprecation.',
      'Configure Endurance Group Event alerts (`Set Features FID 18h`) to receive `AEN`s when a specific pool crosses its spare threshold.'
    ],
    related: ['namespace', 'fdp', 'ruh', 'wear-leveling', 'dwpd', 'tbw']
  });

  /* -------------------------------------------------------------------
     13. MDTS — Maximum Data Transfer Size
     ------------------------------------------------------------------- */
  add({
    id: 'mdts',
    term: 'MDTS',
    fullName: 'Maximum Data Transfer Size',
    aliases: ['Maximum Data Transfer Size'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'The Identify Controller field specifying the largest payload a host may transfer in a single NVMe Read or Write command, encoded as a power-of-two multiple of `CAP.MPSMIN`.',
    bigPicture: 'SSD controllers size internal DMA buffers, SRAM PRP/SGL caches, and error-recovery pipelines around a bounded maximum single-command transfer. Byte `77` of `Identify Controller (CNS 01h)` publishes `MDTS` so host block layers (`blk-mq`, `nvme.ko`, `SPDK`) automatically split oversized application requests into compliant NVMe commands rather than triggering `Invalid Field in Command (02h)`. A value of `0h` indicates no controller limit, while OCP DSSD 2.7 (`NVMe-CFG-2`) requires `MDTS` to allow at least `256 KiB` transfers.',
    howItWorks: [
      'During controller initialization, the host reads `CAP.MPSMIN` (`BAR0 + 00h`, bits `51:48`) to determine minimum memory page size (`2^(12 + CAP.MPSMIN)`, typically `4 KiB`).',
      'Host issues `Identify Controller (OPC 06h, CNS 01h)` and reads byte `77` (`MDTS`); if non-zero, maximum command payload is `2^MDTS * MinPageSize`.',
      'Linux `nvme.ko` propagates this byte limit into the `blk-mq` queue limit `max_hw_sectors_kb`, automatically splitting larger `bio`s before `nvme_queue_rq()`.',
      'On every incoming Read/Write SQE, SSD firmware verifies `(NLB + 1) * LBA_Size <= MDTS_bytes` (note that metadata-free commands like `Write Zeroes` use separate limits such as `WZSL`).'
    ],
    formula: 'MDTS_bytes = 2^MDTS * 2^(12 + CAP.MPSMIN) (for MDTS > 0; MDTS == 0 means unlimited)',
    example: 'On an OCP-compliant SSD with `CAP.MPSMIN = 0` (`4 KiB`) and `MDTS = 7`, `MDTS_bytes = 2^7 * 4 KiB = 512 KiB` (`NLB <= 127` on 4 KiB blocks). When PyTorch DCP writes a `2 MiB` checkpoint tensor with `O_DIRECT`, `blk-mq` splits it into `4 x 512 KiB` Write SQEs — whereas an `MDTS = 5` (`128 KiB`) drive forces `16` SQEs, quadrupling doorbell, `PRP List`, and CQE overhead.',
    whyItMatters: 'Too small an `MDTS` multiplies command count, `PRP List` fetches, and CPU overhead during sequential AI checkpointing and model loading; an OCP-grade `MDTS` of 256 KiB–1 MiB keeps PCIe Gen5 sequential bandwidth saturated with minimal CPU cost.',
    levers: [
      'Verify `/sys/block/nvmeXnY/queue/max_sectors_kb` aligns with hardware `MDTS` (at least `256 KiB` per OCP `NVMe-CFG-2`, ideally `512 KiB–1 MiB` for AI sequential streaming).',
      'Align application sequential I/O chunk sizes (e.g., checkpoint shards, `safetensors` reads) to exact multiples or divisors of `MDTS` to avoid runt tail commands.',
      'Check `Identify CNS 06h` (`WZSL`, `VSL`, `DMRL`) separately when tuning bulk `Write Zeroes` or `Dataset Management` deallocation sizes.',
      'Ensure controller `PRP List` / `SGL` descriptor pools in userspace drivers (`SPDK`) are pre-sized to accommodate `MDTS / 4 KiB` entries.'
    ],
    related: ['prp', 'sgl', 'blk-mq', 'sqe', 'ocp-dssd', 'queue-depth']
  });

  /* -------------------------------------------------------------------
     14. SR-IOV — Single Root I/O Virtualization
     ------------------------------------------------------------------- */
  add({
    id: 'sriov',
    term: 'SR-IOV',
    fullName: 'Single Root I/O Virtualization',
    aliases: ['Single Root I/O Virtualization'],
    caseSensitive: false,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'PCIe hardware virtualization that slices one physical NVMe SSD (`PF`) into dozens of isolated Virtual Function (`VF`) controllers assigned directly to guest VMs.',
    bigPicture: 'In multi-tenant clouds, emulating NVMe or routing every guest VM I/O through hypervisor software (`virtio-blk`) burns host CPU cores and adds tens of microseconds of tail latency. `SR-IOV` solves this in silicon: a single NVMe SSD exposes one privileged `Physical Function` (`PF`, Primary Controller) plus up to 64–128 lightweight `Virtual Functions` (`VFs`, Secondary Controllers), each owning dedicated BAR0 doorbells, SQ/CQ rings, MSI-X vectors, and private tenant namespaces. NVMe Base 2.4 (§8.1.14) closes the historical cloud gap of SR-IOV by standardizing `Host Managed Live Migration` directly inside the protocol.',
    howItWorks: [
      'Hypervisor enables VFs in the PCIe SR-IOV Extended Capability on the `PF`, enumerating independent PCIe Bus/Device/Function (`BDF`) endpoints for each `VF`.',
      'Hypervisor invokes `Virtualization Management (Admin OPC 1Ch)` on the `PF` to assign flexible queue (`VQ`) and interrupt (`VI`) resources to each Secondary Controller and brings VFs online, then attaches private tenant namespaces (`OPC 15h`).',
      'Hypervisor binds each `VF` to `vfio-pci` and passes it straight into a guest VM; `IOMMU` translates guest physical addresses so the VM writes `VF` doorbells directly at bare-metal latency.',
      'For NVMe 2.4 live migration, a `Migration Management Controller` (`MMC`) uses `Track Send/Receive (3Dh/3Eh)` + `Controller Data Queue (45h)` to log dirty DMA pages, then `Migration Send/Receive (41h/42h)` to suspend, export, restore, and resume VF state on the destination host.'
    ],
    formula: 'Total Assigned VQ <= Primary Flexible VQ Pool | Live Migration Ops: Track 3Dh/3Eh + CDQ 45h + Migrate 41h/42h',
    example: 'A 61.44 TB E3.S cloud SSD exposes `1 PF` and `64 VFs`, assigning each tenant VM `4 I/O SQ/CQ pairs`, `5 MSI-X vectors`, and a private 1 TB namespace. During host maintenance under NVMe 2.4, `MMHS` logs dirty DMA pages via `CDQ (45h)` while the VM runs 120K IOPS, suspends the VF (`41h`), transfers 64 KiB of controller state (`42h`), and resumes on the target host in <15 ms without dropping guest handles.',
    whyItMatters: 'SR-IOV delivers near-bare-metal storage latency and multi-million IOPS isolation to virtualized tenants while freeing host CPUs from hypervisor I/O emulation — and NVMe 2.4 live migration removes the old trade-off between passthrough performance and fleet mobility.',
    levers: [
      'Provision balanced `VQ` (queue) and `VI` (interrupt) quotas via `Virtualization Management (1Ch)` so no single tenant starves controller hardware resources.',
      'Pair SR-IOV VFs with per-VF `Namespaces` and `FDP` `RUH`s (or `Key Per I/O`) to enforce both physical wear isolation and cryptographic separation across tenants.',
      'Enable NVMe 2.4 `Controller Data Queue (45h)` dirty-page tracking (`3Dh/3Eh`) to keep VM live-migration blackout times under 15 ms.',
      'Ensure PCIe `ACS` (Access Control Services) and `IOMMU` isolation are enabled on switches so peer VFs cannot DMA into another tenant’s memory.'
    ],
    related: ['vfio', 'iommu', 'namespace', 'doorbell', 'msix', 'pcie']
  });

  /* -------------------------------------------------------------------
     15. VFIO — Virtual Function I/O
     ------------------------------------------------------------------- */
  add({
    id: 'vfio',
    term: 'VFIO',
    fullName: 'Virtual Function I/O',
    aliases: ['vfio-pci'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'io-path',
    oneLine: 'The Linux kernel framework (`vfio-pci`) that safely grants userspace drivers (`SPDK`) or guest VMs direct BAR0 MMIO and IOMMU-protected DMA access to PCIe NVMe devices.',
    bigPicture: 'Userspace storage engines like `SPDK` and passthrough hypervisors (QEMU/KVM) need direct access to an NVMe controller’s `BAR0` doorbells and host-memory DMA without routing through `nvme.ko`. Legacy `uio_pci_generic` exposed PCIe hardware without memory protection, letting any DMA bug corrupt arbitrary kernel memory. `VFIO` (`vfio-pci`, now evolving onto `iommufd`) enforces hardware `IOMMU` (`Intel VT-d` / `AMD-Vi` / `ARM SMMU`) isolation so an unprivileged process or guest VM can drive NVMe hardware at wire speed while DMA remains strictly confined to explicitly mapped memory.',
    howItWorks: [
      'Administrator unbinds the NVMe PCIe function (PF or SR-IOV VF) from `nvme.ko` and binds it to the `vfio-pci` kernel driver, placing it inside an isolated IOMMU group.',
      'Userspace process opens the VFIO container/device (or `/dev/iommu`) and issues `VFIO_IOMMU_MAP_DMA` ioctls to pin 2 MiB/1 GiB hugepages and program `IOVA -> PA` mappings in the hardware `IOMMU`.',
      'Process `mmap()`s `BAR0` into its virtual address space, gaining direct load/store access to `CAP`, `CC`, `CSTS`, `SQyTDBL`, and `CQyHDBL` with zero syscalls on the I/O path.',
      'Optional MSI-X interrupts are routed through `eventfd` file descriptors, though poll-mode userspace drivers (`SPDK`) typically leave interrupts masked and spin on CQ `Phase Tags`.'
    ],
    formula: 'Userspace Fast Path = 0 syscalls + 0 kernel copies | DMA Isolation = Hardware IOMMU (IOVA -> PA pinned pages)',
    example: 'Binding NVMe drive `0000:41:00.0` to `vfio-pci` lets an SPDK reactor pin 2 GiB of 2 MiB hugepages via `VFIO_IOMMU_MAP_DMA`, map `BAR0 (0xFB40_0000)`, and ring `SQ1TDBL` (`0xFB40_1008`) directly from userspace in ~150 ns — keeping DMA hardware-sandboxed while bypassing the entire Linux VFS and `blk-mq` stack.',
    whyItMatters: '`VFIO` is the security and performance bridge behind both cloud `SR-IOV` VM storage passthrough and bare-metal `SPDK` storage appliances, proving you can achieve full kernel-bypass speed without sacrificing hardware memory protection.',
    levers: [
      'Enable `intel_iommu=on` / `amd_iommu=on` and verify clean per-device IOMMU groups (enable PCIe `ACS` on switches if multiple SSDs collapse into one group).',
      'Back `VFIO_IOMMU_MAP_DMA` allocations with 2 MiB or 1 GiB hugepages to minimize `IOTLB` misses and page-table walk latency during high-IOPS DMA.',
      'Use `iommufd` on modern Linux kernels to support multi-device shared page tables and NVMe 2.4 hardware dirty-page tracking during live migration.',
      'Keep administrative `PF` functions bound to trusted host tooling while passing only isolated `SR-IOV` `VF`s via `vfio-pci` to untrusted guest VMs.'
    ],
    related: ['spdk', 'sriov', 'iommu', 'iova', 'bar0', 'dma']
  });

  /* -------------------------------------------------------------------
     16. ANA — Asymmetric Namespace Access
     ------------------------------------------------------------------- */
  add({
    id: 'ana',
    term: 'ANA',
    fullName: 'Asymmetric Namespace Access',
    aliases: ['Asymmetric Namespace Access', 'Dual-Port'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'The native NVMe multipathing protocol (`LID 0Ch`) that advertises per-controller path optimality and drives fast active-active failover across dual-port SSDs and NVMe-oF arrays.',
    bigPicture: 'High-availability storage arrays and dual-port enterprise SSDs connect every namespace through two or more controllers so a failed cable, switch, or controller never takes data offline. However, not all paths have equal latency: one controller may sit directly on the media domain while another traverses an inter-controller bridge. Asymmetric Namespace Access (NVMe Base 2.4 §8.1.1, mandatory for multi-domain subsystems) replaces legacy SCSI ALUA by grouping namespaces with shared path properties under an `ANAGRPID` and reporting live path states so host multipath drivers route I/O optimally.',
    howItWorks: [
      'Each namespace reports its 32-bit `ANAGRPID` in `Identify Namespace (CNS 00h)`, and each controller publishes its view of every group in `ANA Log Page (LID 0Ch)`.',
      'Every `ANAGRPID` reports one of five states: `01h Optimized` (direct lowest-latency path), `02h Non-Optimized` (functional backup path over inter-controller link), `03h Inaccessible`, `04h Persistent Loss`, or `0Fh Change` (transient failover).',
      'Host multipath (`nvme_core.multipath=Y` in Linux) sends I/O exclusively across `01h Optimized` paths (round-robin or NUMA-nearest), holding `02h Non-Optimized` paths warm as hot standbys.',
      'On topology or link failure, the controller increments Change Count (`CHGC`), pushes an `ANA Change Notice` `AEN`, and hosts re-read `LID 0Ch` to fail over I/O cleanly within milliseconds.'
    ],
    formula: 'ANA Log = LID 0Ch | States: 01h Optimized · 02h Non-Optimized · 03h Inaccessible · 04h Persistent Loss · 0Fh Change',
    example: 'In a dual-controller NVMe/TCP array, `Controller A` reports `ANAGRPID 1 = 01h (Optimized)` and `ANAGRPID 2 = 02h (Non-Optimized)`, while `Controller B` reports the reverse for active-active load balance. When `Controller A` loses back-end media access, it fires an `ANA Change Notice` `AEN` and transitions `ANAGRPID 1` to `03h (Inaccessible)`; hosts read `LID 0Ch` and shift all `NSID 1` queues onto `Controller B` (`01h`) with zero application errors.',
    whyItMatters: '`ANA` delivers hitless active-active high availability and lowest-latency fabric routing natively inside the NVMe protocol, avoiding cross-controller cache-mirror bottlenecks during normal operation while automating rapid failover under faults.',
    levers: [
      'Enable native kernel NVMe multipathing (`nvme_core.multipath=Y`) and select `iopolicy=numa` or `queue-depth` to steer I/O onto the lowest-latency `01h Optimized` path.',
      'Keep pre-posted `AER` commands armed on every controller so `ANA Change Notice` transitions trigger immediate failover rather than waiting for I/O timeouts.',
      'Respect `ANATT` (ANA Transition Time) and `CQE.CRD` retry delays when a group reports `0Fh Change` state to prevent premature path-down declarations.',
      'Balance namespaces across `ANAGRPID`s owned by Controller A and Controller B so both controllers run active-active at full aggregate bandwidth.'
    ],
    related: ['namespace', 'nvme-of', 'aen', 'endurance-group', 'tail-latency', 'qos']
  });

  /* -------------------------------------------------------------------
     17. NVMe-oF — NVMe over Fabrics
     ------------------------------------------------------------------- */
  add({
    id: 'nvme-of',
    term: 'NVMe-oF',
    fullName: 'NVMe over Fabrics',
    aliases: ['NVMe over Fabrics'],
    caseSensitive: false,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'The message-based NVMe transport architecture extending native NVMe commands across RDMA, TCP, and Fibre Channel networks for disaggregated flash pools.',
    bigPicture: 'Direct-attached PCIe SSDs strand flash capacity inside individual servers, forcing over-provisioning when GPU nodes need petabytes of shared training corpora or checkpoint storage. NVMe over Fabrics (NVMe Base 2.4 §2.2) keeps the identical NVMe Admin and I/O command sets while replacing host-RAM rings and BAR0 doorbells with network-framed `Command Capsules` and `Response Capsules` over `RDMA` (RoCEv2/InfiniBand/iWARP), `TCP` (`NVMe/TCP`), or `Fibre Channel` (`FC-NVMe`). A unified `Discovery Controller` (`CNTRLTYPE = 2h`) automates fabric topology lookup across scale-out storage clusters.',
    howItWorks: [
      'Host initiator connects to a `Discovery Controller` (`LID 70h`) to learn subsystem `NQN`s, network ports, and transport parameters, then establishes Admin and I/O associations using Fabrics `Connect (OPC 7Fh, FCTYPE = 01h)` and optional `DH-HMAC-CHAP` / `TLS 1.3` authentication (`05h`/`06h`).',
      'Controller properties (`CAP`, `CC`, `CSTS`) are read and written via Fabrics `Property Get (04h)` / `Property Set (00h)` rather than PCIe BAR0 MMIO; every I/O queue enforces a strict `1:1` SQ-to-CQ pairing.',
      'Host sends a `Command Capsule` containing the 64-byte SQE (with mandatory `SGL` data pointer — PRPs and separate `MPTR` are prohibited) plus optional in-capsule write data (`ICDOFF`/`IOCCSZ`).',
      'Payload moves via RDMA Read/Write (`Keyed SGL 4h`) or TCP `H2CData`/`C2HData` PDUs (`Transport SGL 5h`), and the target completes the operation with a 16-byte `Response Capsule` (`SQID` and `Phase Tag` reserved `0h`).'
    ],
    formula: 'Fabrics OPC = 7Fh (FCTYPE in byte 04: 00h PropSet, 01h Connect, 04h PropGet, 05h/06h Auth, 08h Disconn) | Queue Map = Strict 1:1 | Data Ptr = SGL Only',
    example: 'Over 100 GbE `NVMe/TCP`, a 4 KiB Read sends an `H2C` Command Capsule (`OPC 02h`, `PSDT = 01b`) with a 16-byte `Transport SGL Data Block` (`SGLDT = 5h`), receives a `C2HData` PDU carrying the 4 KiB payload, and finishes with a 16 B Response Capsule in ~50 us. Over 400 GbE `NVMe/RDMA` (RoCEv2), the same Read uses a `Keyed SGL` (`SGLDT = 4h`) for zero-copy RDMA Write delivery in ~20 us — within ~10 us of a local PCIe SSD.',
    whyItMatters: 'NVMe-oF decouples flash capacity from server slots so AI GPU clusters and cloud compute fleets can pool, share, and scale multi-petabyte NVMe tiers independently while keeping local-SSD protocol simplicity and near-local latency.',
    levers: [
      'Choose `NVMe/RDMA` (RoCEv2) for lowest microsecond latency and minimal host CPU via NIC offload, or `NVMe/TCP` for ubiquitous routable Ethernet deployment without lossless PFC tuning.',
      'Enable in-capsule data (`IOCCSZ` >= 4–16 KiB) so small writes piggyback inside the `Command Capsule` and avoid an extra R2T / RDMA-Read round trip.',
      'Deploy `TLS 1.3` (`NVMe/TCP`) and `DH-HMAC-CHAP` in-band authentication (`OPC 7Fh`, `FCTYPE 05h/06h`) for zero-trust multi-tenant fabrics.',
      'Combine `NVMe-oF` with `ANA` active-active multipathing across dual-TOR Ethernet switches and `SmartNIC/DPU` hardware offloads.'
    ],
    related: ['sgl', 'rdma', 'ana', 'sqe', 'smartnic-dpu', 'namespace']
  });

  /* -------------------------------------------------------------------
     18. CMB — Controller Memory Buffer
     ------------------------------------------------------------------- */
  add({
    id: 'cmb',
    term: 'CMB',
    fullName: 'Controller Memory Buffer',
    aliases: ['Controller Memory Buffer'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'An optional volatile PCIe BAR memory window on the NVMe SSD that hosts Submission Queues, PRP/SGL lists, or peer-to-peer DMA data buffers directly on the drive.',
    bigPicture: 'Normally, NVMe queues and I/O buffers reside in host DRAM, meaning every command takes an extra PCIe round-trip fetch and every SSD-to-NIC or SSD-to-GPU transfer bounces twice through host memory channels. The Controller Memory Buffer (NVMe Base 2.4 §8.1.5) exposes a slice of the SSD’s internal SRAM or DRAM through a PCIe BAR (`CMBLOC 38h`, `CMBSZ 3Ch`, `CMBMSC 50h`, `CMBSTS 54h`). Placing SQs in `CMB` pushes commands in a single posted write, while placing data buffers in `CMB` unlocks direct PCIe peer-to-peer (`P2P`) DMA across switches without touching host RAM.',
    howItWorks: [
      'Host inspects `CMBSZ (3Ch)` and `CMBLOC (38h)` in `BAR0` to learn window size, capability flags (`SQS`, `CQS`, `LISTS`, `RDS`, `WDS`), and which PCIe BAR (`BIR`) exposes the aperture.',
      'Host sets `CMBMSC.CRE = 1` and `CMBMSC.CMSE = 1` (`BAR0 + 50h`) to enable the memory-space aperture and verifies `CMBSTS.CBAI` status.',
      'For SQ-in-CMB (`SQS = 1`), the CPU writes 64-byte SQEs directly over PCIe into the SSD’s memory window and rings `SQyTDBL`, eliminating the controller’s PCIe `MRd` SQE fetch.',
      'For P2P data staging (`RDS = 1` / `WDS = 1`), Linux `pci_p2pdma` allocates buffer addresses inside the SSD’s `CMB` BAR so a peer NIC or GPU transfers payload directly across the PCIe switch.'
    ],
    formula: 'CMB Window Size = CMBSZ.SZ * (4 KiB << (4 * CMBSZ.SZU)) | Base = BAR[CMBLOC.BIR] + (CMBLOC.OFST * SZU_Unit)',
    example: 'In a JBOF storage server streaming 128 KiB reads from a Gen5 SSD to a 400 GbE RDMA NIC on the same PCIe switch, enabling a 64 MiB `CMB` (`WDS = 1`, `RDS = 1`) lets the SSD stage each 128 KiB payload inside its BAR2 window and the NIC pull it via P2P DMA — saving 256 KiB of host DRAM traffic (128 KiB write + 128 KiB read) per I/O and preventing CPU Root Complex bottlenecks.',
    whyItMatters: 'PCIe P2P via `CMB` lets storage nodes saturate 400–800 GbE fabrics without exhausting CPU DRAM bandwidth, while SQ-in-CMB shaves an entire PCIe read round trip off sub-10 us ultra-low-latency storage.',
    levers: [
      'Enable Linux `CONFIG_PCI_P2PDMA` and place SSDs and RDMA NICs beneath the same PCIe switch (with `ACS` redirect disabled between peer ports) to unlock full-rate `CMB` P2P.',
      'Use `Write-Combining` (`WC`) CPU memory mapping for SQ-in-CMB so all 64 bytes of an SQE coalesce into one posted PCIe `MWr` burst.',
      'Never rely on `CMB` for crash durability — `CMB` is explicitly volatile and loses its contents on power fail or controller reset (use `PMR` for persistent byte-addressable writes).',
      'Check `CMBSZ` capability bits (`SQS`/`RDS`/`WDS`) before allocating, as many drives expose small SRAM CMBs suitable for SQs only rather than bulk P2P data.'
    ],
    related: ['pmr', 'bar0', 'dma', 'pcie', 'sq-cq', 'gds']
  });

  /* -------------------------------------------------------------------
     19. PMR — Persistent Memory Region
     ------------------------------------------------------------------- */
  add({
    id: 'pmr',
    term: 'PMR',
    fullName: 'Persistent Memory Region',
    aliases: ['Persistent Memory Region'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'An optional byte-addressable, power-loss-protected PCIe BAR window on an NVMe SSD enabling sub-microsecond persistent CPU loads/stores without block SQE overhead.',
    bigPicture: 'Write-Ahead Logs (`WAL`), distributed consensus metadata, and filesystem intent journals write tiny 64 B–512 B commit records that pay disproportionate overhead when padded into 4 KiB NVMe block writes. The Persistent Memory Region (NVMe Base 2.4 §8.1.18, BAR0 registers `PMRCAP E00h`–`PMRMSCU E1Ch`) exposes a byte-addressable slice of the SSD’s power-loss-protected (`PLP`) DRAM or storage-class memory over a PCIe BAR. Unlike volatile `CMB`, bytes written to `PMR` survive abrupt power loss and controller resets, acting as PCIe-attached NVDIMM space inside a standard EDSFF drive.',
    howItWorks: [
      'Host inspects `PMRCAP (E00h)` to check read/write support (`RDS`/`WDS`), controller memory-space support (`CMSS`), timeout (`PMRTO`), and PCIe BAR indicator (`BIR`), then reads `PMREBS` and `PMRSWTP` for sustained throughput.',
      'Host enables the region via `PMRCTL.EN = 1 (E04h)`, programs the base address in `PMRMSCL`/`PMRMSCU (E18h/E1Ch)` if required, and polls `PMRSTS.NRDY == 0 (E08h)`.',
      'Host software maps the PCIe BAR aperture and writes tiny log records directly via CPU stores or DMA; a PCIe read-back (or `PMR` persistence fence) guarantees writes have reached the SSD’s power-fail-safe domain.',
      'On sudden power loss, the SSD’s `PLP` hold-up capacitor bank flushes dirty `PMR` contents to reserved flash (if DRAM-backed) and restores the exact byte image on next boot before clearing `PMRSTS.NRDY`.'
    ],
    formula: 'PMR Regs = BAR0 + E00h..E1Ch (PMRCAP, PMRCTL, PMRSTS, PMREBS, PMRSWTP, PMRMSCL/U) | Persistence = PLP-backed across power fail',
    example: 'A database maps a 16 MiB `PMR` aperture (`PMRCAP @ BAR0 + E00h`) backed by the SSD’s hold-up capacitors to append 256-byte `WAL` commit records via direct PCIe `MWr` TLPs. Each transaction becomes power-fail durable in ~1.2 us instead of ~14 us for a 4 KiB NVMe Write + `Flush`, while eliminating 16x block-padding amplification.',
    whyItMatters: '`PMR` collapses small synchronous journal latency by an order of magnitude without requiring specialized DIMM-slot persistent memory, though `CXL.mem` Type 3 devices are increasingly complementing or superseding PCIe BAR `PMR` for larger cache-coherent pools.',
    levers: [
      'Verify `PMRSTS.HSTS` (`0h Normal` vs `1h Restore Error` / `2h Read Only` / `3h Unreliable`) on every boot before trusting recovered `PMR` journal contents.',
      'Issue a PCIe MMIO read flush (or hardware persistence barrier) after posted `MWr` writes to confirm records have left Root Complex buffers and reached the drive’s PLP domain.',
      'Keep `PMR` strictly for tiny hot commit journals and metadata rings, streaming bulk table/checkpoint data through normal NVMe `SQ/CQ` DMA.',
      'Evaluate `PMR` vs `CXL` persistent memory: `PMR` runs on standard PCIe Gen4/5 slots without CPU cache-coherency, while `CXL.mem` adds hardware cacheability at larger capacities.'
    ],
    related: ['cmb', 'bar0', 'plp', 'pcie', 'dma', 'cxl']
  });

  /* -------------------------------------------------------------------
     20. NVMe-MI — NVMe Management Interface
     ------------------------------------------------------------------- */
  add({
    id: 'nvme-mi',
    term: 'NVMe-MI',
    fullName: 'NVMe Management Interface',
    aliases: ['NVMe Management Interface'],
    caseSensitive: false,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'oob-mi',
    oneLine: 'The out-of-band and in-band management protocol (NVMe-MI 2.x) allowing a rack BMC to monitor health, read telemetry logs, and manage SSDs independently of the host CPU or PCIe link.',
    bigPicture: 'In hyperscale AI and cloud racks, an SSD must remain discoverable, thermally monitored, and recoverable even when the host OS panics, the PCIe link drops, or the server is in standby power. The NVMe Management Interface (NVMe-MI 2.2) exposes a dedicated Management Endpoint on the SSD communicating with the Baseboard Management Controller (`BMC`, e.g. OCP DC-SCM) over 2-wire `SMBus`/`I2C`/`I3C` sideband or PCIe VDMs, encapsulated inside `MCTP` (`Message Type 04h`). It lets fleet managers read health flags, pull OCP telemetry, update firmware, and sanitize drives with zero host CPU or PCIe bandwidth.',
    howItWorks: [
      'BMC sends an `MCTP` message (`Message Type 04h`, `IC = 1` with 32-bit CRC-32C `1EDC6F41h` integrity check) to the SSD Management Endpoint over `SMBus`/`I3C` or PCIe VDM.',
      'The 4-byte NVMe-MI header sets `NMIMT`: `01b` invokes native NVMe-MI Commands (`OPC 00h` Read MI Data Structure, `01h` Subsystem Health Poll, `02h` Controller Health Poll, `03h`/`04h` Config Set/Get, `05h` VPD Read/Write).',
      'Setting `NMIMT = 02b` tunnels standard NVMe Admin Commands (`Identify 06h`, `Get Log Page 02h` for `LID 02h`/`07h`/`08h`/`C0h`/`C3h`, Firmware Commit, Sanitize) straight through the Management Endpoint.',
      'The SSD responds with Composite Controller Status Flags (`CCSF`), composite temperature, spare %, or segmented log payloads (64 B baseline MCTP chunks), which the BMC surfaces via Redfish.'
    ],
    formula: 'Encapsulation = SMBus/I3C/PCIe-VDM -> MCTP (Msg Type 04h, IC=1, CRC-32C 1EDC6F41h) -> NVMe-MI (NMIMT 01b MI Cmd | 02b Admin Tunnel)',
    example: 'During a 112 ms read latency spike, while the host OS investigates an `AEN`, the rack `BMC` independently sends `NVM Subsystem Health Status Poll (MI OPC 01h)` and a tunneled `Get Log Page (NMIMT = 02b, OPC 02h)` for `LID C0h` and `LID C3h` over `SMBus`, retrieving `CCSF`, temperature, `SMART-7 Soft ECC = 1`, and `Read Bucket 3 = 1` with zero PCIe traffic.',
    whyItMatters: 'Out-of-band `NVMe-MI` decouples fleet thermal control, predictive failure detection, and crash-dump extraction from untrusted tenant OSes — keeping fan curves and Redfish alerts live even when a server kernel crashes.',
    levers: [
      'Poll lightweight `MI OPC 01h/02h` Health Status at 1–5 s intervals for fan control and thermal throttling protection instead of heavy full-log reads.',
      'Upgrade chassis sideband links from 400 kHz `SMBus` (~30 KB/s) to `I3C` (up to 12.5 MHz) or `PCIe VDM` so multi-megabyte `LID 08h` telemetry dumps finish in seconds rather than minutes.',
      'Pair `NVMe-MI` with `SPDM` (`MCTP Type 05h`) hardware attestation to verify drive firmware signatures before trusting management data.',
      'Read `VPD` (`MI OPC 05h`) at power-on to inventory E1.S/E3.S part numbers, power envelopes, and serial numbers before host BIOS enumeration.'
    ],
    related: ['mctp', 'bmc', 'smbus-i3c', 'dc-scm', 'telemetry', 'vpd']
  });

  /* -------------------------------------------------------------------
     21. MCTP — Management Component Transport Protocol
     ------------------------------------------------------------------- */
  add({
    id: 'mctp',
    term: 'MCTP',
    fullName: 'Management Component Transport Protocol',
    aliases: ['Management Component Transport Protocol'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    diagram: 'oob-mi',
    oneLine: 'The DMTF transport-independent packet framing and routing protocol (`DSP0236`) that carries `NVMe-MI`, `SPDM`, and `PLDM` management messages over SMBus, I3C, and PCIe VDM.',
    bigPicture: 'Modern servers manage SSDs, NICs, GPUs, and Hardware Roots of Trust across diverse physical sidebands — legacy 2-wire `SMBus/I2C`, high-speed `I3C`, and in-band `PCIe Vendor-Defined Messages` (`VDM`). Rather than reinventing addressing, segmentation, and routing per physical wire, DMTF `MCTP` (`DSP0236`) provides a uniform Layer-3/4 packet fabric between a `BMC` bus owner and endpoint devices, multiplexing upper protocols (`NVMe-MI`, `SPDM` security attestation, `PLDM` firmware/sensors) via a single 7-bit Message Type byte.',
    howItWorks: [
      'A Bus Owner (typically the `BMC`) assigns unique 8-bit Endpoint IDs (`EID`) to every SSD Management Endpoint using `MCTP Control (Msg Type 00h)` `Set Endpoint ID`.',
      'Each MCTP packet wraps a 4-byte transport header carrying `Dest EID`, `Src EID`, `SOM`/`EOM` (Start/End of Message), 2-bit `PktSeq` counter, and `TO`/`MsgTag` to correlate request/response transactions.',
      'The first payload byte of a message declares `IC` (Integrity Check bit) and `Message Type`: `00h` Control, `01h` PLDM, `04h` `NVMe-MI`, `05h` `SPDM`, or `06h` Secured Messages.',
      'Messages exceeding the negotiated Transmission Unit (`64 B` baseline) are transparently segmented across consecutive MCTP packets (`SOM = 1` first, `PktSeq` incrementing mod 4, `EOM = 1` last) and verified end-to-end by NVMe-MI’s 32-bit CRC-32C (`1EDC6F41h`) MIC.'
    ],
    formula: 'Baseline MTU = 64 B | Msg Types: 00h Control · 01h PLDM · 04h NVMe-MI (IC=1, CRC-32C 1EDC6F41h) · 05h SPDM · 06h Secured',
    example: 'When a BMC fetches a `512 B` OCP Latency Monitor log (`LID C3h`) from an E1.S SSD over `400 kHz SMBus` using baseline `64 B` MCTP packets (`Msg Type 04h`, `IC = 1`), the SSD segments `512 B` payload + `4 B` NVMe-MI header + `4 B` CRC-32C MIC (`520 B` total) across `9` MCTP packets (`SOM = 1` on pkt 0, `EOM = 1` on pkt 8), reassembled seamlessly by the BMC.',
    whyItMatters: '`MCTP` is the common nervous system of OCP Datacenter servers: one BMC protocol stack simultaneously runs `NVMe-MI` drive health, `SPDM` zero-trust cryptographic attestation, and `PLDM` thermal telemetry across every EDSFF bay.',
    levers: [
      'Negotiate larger MCTP Transmission Units (`> 64 B`) over `I3C` (`DSP0233`) or `PCIe VDM` (`DSP0238`) to cut packet framing overhead during bulk telemetry pulls.',
      'Verify `IC = 1` CRC-32C (`1EDC6F41h`) integrity checks on every NVMe-MI message to catch noisy backplane `SMBus` bit flips before acting on telemetry.',
      'Use `MCTP` bridge routing in PCIe switches and midplanes so one `BMC` manages 24–36 E1.S/E3.S drives without SMBus address collisions.',
      'Enable `MCTP Type 06h` (`Secured Messages` via `SPDM` session keys) when sending sensitive management commands like Sanitize or Firmware Update over shared buses.'
    ],
    related: ['nvme-mi', 'bmc', 'smbus-i3c', 'spdm', 'dc-scm', 'telemetry']
  });

  /* -------------------------------------------------------------------
     22. io_uring — Linux Asynchronous I/O Ring
     ------------------------------------------------------------------- */
  add({
    id: 'io-uring',
    term: 'io_uring',
    fullName: 'Linux Asynchronous I/O Ring',
    aliases: ['io_uring', 'IORING_OP_URING_CMD', 'SQPOLL'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'io-path',
    oneLine: 'Linux’s shared-memory Submission/Completion Ring interface that batches async I/O with near-zero syscalls and supports direct NVMe command passthrough (`IORING_OP_URING_CMD`).',
    bigPicture: 'Legacy POSIX `pread`/`pwrite` pays a syscall per I/O, while Linux `libaio` had fragile blocking edge cases and could not issue modern NVMe commands like FDP, ZNS `Zone Append`, or NVMe KV. Modeled directly on NVMe’s own `SQ/CQ` architecture, `io_uring` maps a pair of lock-free ring buffers between userspace and kernel memory so applications submit and reap hundreds of operations per wakeup — or zero syscalls via `SQPOLL` — and even bypass VFS/`blk-mq` entirely via `IORING_OP_URING_CMD` on `/dev/ngXnY`.',
    howItWorks: [
      'Application initializes shared SQ and CQ rings via `io_uring_setup()` (optionally pre-registering fixed buffers and file descriptors to eliminate per-I/O page pinning and fd reference counting).',
      'Userspace populates `io_uring_sqe` entries (`IORING_OP_READ`/`WRITE` with `O_DIRECT`, or 128-byte `IORING_OP_URING_CMD` carrying a raw 64-byte NVMe SQE) and advances the shared SQ tail.',
      'One `io_uring_enter()` syscall submits the entire batch — or a dedicated kernel `SQPOLL` thread notices the tail move with zero syscalls — dispatching `bio`s through `blk-mq` or straight to `nvme.ko` for `/dev/ngXnY` passthrough.',
      'As NVMe CQEs complete (via MSI-X or `IORING_SETUP_IOPOLL` busy-polling), the kernel posts `io_uring_cqe` records (`res` + `user_data` + optional `big_cqe` DW0–1) into the shared CQ for lockless userspace reaping.'
    ],
    formula: 'Syscalls / I/O = 1 / BatchSize (or 0 with SQPOLL) | Passthrough = IORING_OP_URING_CMD + IORING_SETUP_SQE128 on /dev/ngXnY',
    example: 'In IOPath’s 16 KiB checkpoint write, PyTorch DCP submits `IORING_OP_WRITE` (`O_DIRECT`) and reaps `res = 16384` in ~14 us. For a high-IOPS feature store using `/dev/ng0n3` with `IORING_OP_URING_CMD` + `IOPOLL` + `SQPOLL` + fixed buffers, a single CPU core exceeds 1.5M 4 KiB IOPS — approaching `SPDK` speed while keeping kernel multi-process isolation and standard filesystems.',
    whyItMatters: '`io_uring` closes the performance gap between kernel storage and userspace `SPDK`, and its `URING_CMD` passthrough is the primary Linux interface for next-generation NVMe capabilities (`FDP`, `ZNS`, and `NVMe KV`).',
    levers: [
      'Pre-register DMA buffers (`IORING_REGISTER_BUFFERS`) and files (`IORING_REGISTER_FILES`) to eliminate per-I/O `get_user_pages()` and `fget()` overhead.',
      'Enable `IORING_SETUP_IOPOLL` on dedicated `nvme.ko` `poll_queues` to cut interrupt latency on sub-20 us drives.',
      'Use `IORING_SETUP_SQPOLL` when a dedicated core budget is available to remove `io_uring_enter()` syscalls completely under sustained high IOPS.',
      'Adopt `IORING_OP_URING_CMD` (`SQE128` + `CQE32`) targeting `/dev/ngXnY` to bypass VFS/`blk-mq` and capture 64-bit `CQE DW0–1` results (ZNS `ALBA`, KV lengths).'
    ],
    related: ['blk-mq', 'spdk', 'o-direct', 'sq-cq', 'nvme-kv', 'fdp']
  });

  /* -------------------------------------------------------------------
     23. SPDK — Storage Performance Development Kit
     ------------------------------------------------------------------- */
  add({
    id: 'spdk',
    term: 'SPDK',
    fullName: 'Storage Performance Development Kit',
    aliases: ['Storage Performance Development Kit'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'io-path',
    oneLine: 'A userspace, lockless, poll-mode NVMe driver and storage framework that bypasses the OS kernel, interrupts, and context switches to drive millions of IOPS per CPU core.',
    bigPicture: 'When a single PCIe Gen5 NVMe SSD delivers 3M+ IOPS and sub-15 us write latency, traditional OS kernel overhead — syscalls, VFS, `blk-mq`, context switches, and MSI-X interrupt handlers — consumes more CPU time than the storage protocol itself. `SPDK` moves the entire NVMe driver into userspace atop `VFIO`, dedicating one lockless reactor thread per CPU core with its own `SQ/CQ` pair and polling completion `Phase Tags` continuously so every core operates at peak hardware efficiency.',
    howItWorks: [
      'NVMe devices are unbound from `nvme.ko` and bound to `vfio-pci`, exposing `BAR0` doorbells and IOMMU-protected DMA directly to the userspace `SPDK` process.',
      'DMA buffers and SQ/CQ rings are allocated from pinned 2 MiB or 1 GiB hugepages, eliminating page faults and shrinking `IOTLB` misses to near zero.',
      'Each pinned CPU core runs a single-threaded event loop (reactor) owning a dedicated NVMe `SQ/CQ` pair — zero mutexes, zero cross-core cache-line bouncing, and zero kernel transitions.',
      'Instead of enabling MSI-X interrupts and sleeping, the reactor polls `CQ[Head].DW3[16]` (`Phase Tag`) in L1 cache and dispatches application callbacks immediately upon completion.'
    ],
    formula: 'Kernel Overhead = 0 syscalls + 0 MSI-X IRQs + 0 locks | Single-Core Throughput ~= 1.8M–2.5M+ 4 KiB IOPS',
    example: 'Saturating a 3.0M IOPS PCIe Gen5 x4 SSD with interrupt-driven kernel `libaio` consumes ~6–8 CPU cores and adds ~6–8 us of scheduler/IRQ tail latency. Running `SPDK` over `vfio-pci` drives 2.0M+ IOPS from a single pinned core and cuts host software stack latency under 1 us.',
    whyItMatters: '`SPDK` is the gold standard for dedicated NVMe-oF storage appliances, JBOF targets, and ultra-low-latency databases — though it trades idle CPU power (continuous polling) and POSIX filesystem compatibility for maximum IOPS/core.',
    levers: [
      'Pin SPDK reactor cores to the exact `NUMA` socket hosting each NVMe SSD’s PCIe Root Complex to avoid cross-socket UPI/Infinity Fabric DMA hops.',
      'Allocate 1 GiB hugepages (`--huge-dir`) when scaling to multi-terabyte buffer pools to keep `IOMMU` `IOTLB` hit rates near 100%.',
      'Use SPDK’s `interrupt mode` (hybrid `eventfd` sleep when queues go idle) in cloud deployments to save CPU power during low-traffic windows while retaining poll speed under load.',
      'Compare `SPDK` against `io_uring` (`URING_CMD` + `IOPOLL`): use `SPDK` for dedicated storage targets/appliances and `io_uring` when sharing drives with standard Linux applications.'
    ],
    related: ['vfio', 'io-uring', 'sq-cq', 'doorbell', 'iops', 'tail-latency']
  });

  /* -------------------------------------------------------------------
     24. blk-mq — Linux Multi-Queue Block Layer
     ------------------------------------------------------------------- */
  add({
    id: 'blk-mq',
    term: 'blk-mq',
    fullName: 'Linux Multi-Queue Block Layer',
    aliases: ['blk-mq'],
    caseSensitive: false,
    domain: 'nvme',
    pillar: 'io-path',
    oneLine: 'Linux’s two-level block I/O queuing engine that maps per-CPU software queues locklessly onto NVMe hardware `SQ/CQ` pairs via pre-allocated driver tags.',
    bigPicture: 'Before `blk-mq`, the Linux block layer funneled every CPU core through a single global request queue protected by one spinlock — an instant scalability wall once NVMe introduced per-core hardware queues. `blk-mq` splits block queuing into per-CPU Software Staging Queues (`ctx`) and Hardware Dispatch Contexts (`hctx`) mapped 1:1 to NVMe `SQ/CQ` pairs, eliminating cross-core lock contention, preserving `NUMA` locality, and enabling O(1) completion lookup through pre-allocated tag bitmaps.',
    howItWorks: [
      'Filesystem (`iomap` `O_DIRECT`) or raw block caller submits a `bio` addressed in 512-byte sectors to the local CPU’s Software Queue (`ctx`), where optional request merging and I/O scheduling occur.',
      '`blk-mq` maps that CPU’s `ctx` to its assigned Hardware Context (`hctx`, e.g. `CPU 6 -> hctx 1 -> SQ1/CQ1`) across three queue sets (`default`, `read`, and `poll`).',
      'A lockless `sbitmap` allocator claims a pre-allocated `request` and driver tag (`0..depth-1`), which `nvme.ko` packs into `SQE.CDW0.CID` (adding a 4-bit generation counter in bits `15:12` to catch stale completions).',
      'After `nvme_queue_rq()` submits the SQE and rings the doorbell, completion in `nvme_irq()` extracts the tag directly from `CQE.DW3.CID` and finishes the request in O(1) via `blk_mq_complete_request()`.'
    ],
    formula: 'CPU Core -> Per-CPU ctx -> Mapped hctx (1:1 NVMe SQ/CQ) | CID[15:0] = (Gen[3:0] << 12) | Tag[11:0]',
    example: 'In IOPath’s 16 KiB checkpoint write, `iomap` converts LBA `0x40_2000` (4 KiB blocks) into sector `0x0201_0000` (512 B units), CPU 6 allocates tag `0x027` on `hctx 1` (`NVMe CID = 0x3027`, gen 3), and `nvme_queue_rq()` writes `SQ1` slot 3 with zero cross-CPU locking.',
    whyItMatters: '`blk-mq` lets standard Linux filesystems, databases, and PyTorch dataloaders exploit multi-queue NVMe parallelism transparently without rewriting applications for userspace drivers.',
    levers: [
      'Set the block I/O scheduler to `none` (`/sys/block/nvmeXnY/queue/scheduler`) on fast NVMe SSDs to skip software queue sorting and minimize CPU overhead.',
      'Keep `rq_affinity = 2` so completions always execute on the exact submitting CPU core, preserving L1/L2 cache warmth and `NUMA` locality.',
      'Size `nr_requests` and `nvme.ko` `poll_queues` to balance peak queue depth against per-core tag memory and `io_uring` `IOPOLL` needs.',
      'Disable `add_random` and `iostats` overhead when squeezing maximum IOPS out of extreme-throughput NVMe arrays.'
    ],
    related: ['sq-cq', 'io-uring', 'queue-depth', 'mdts', 'o-direct', 'numa']
  });

  /* -------------------------------------------------------------------
     25. Queue Depth — Queue Depth (QD)
     ------------------------------------------------------------------- */
  add({
    id: 'queue-depth',
    term: 'Queue Depth',
    fullName: 'Queue Depth (QD)',
    aliases: ['Queue Depth', 'queue depth', 'QD'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'io-path',
    oneLine: 'The number of concurrent NVMe I/O commands simultaneously in flight, governing the fundamental engineering trade-off between single-I/O latency and peak parallel IOPS/bandwidth.',
    bigPicture: 'A modern enterprise SSD is a massively parallel computer containing 8–16 NAND channels, 64–128 flash dies, and 2–4 planes per die — yet a single NAND page read (`tR`) still takes ~40–60 us. At `QD = 1`, only one die works at a time, yielding minimum latency but leaving >98% of the drive idle. Increasing `Queue Depth` fills all channels and dies concurrently so IOPS scale linearly until hardware saturates; pushing `QD` past saturation adds zero throughput while inflating queuing delay and p99.9 `tail-latency`.',
    howItWorks: [
      'Host software controls offered concurrency (`QD`) by maintaining `N` outstanding async commands across one or more `SQ/CQ` pairs (capped per SQ at `Depth - 1`, up to 65,535 via `CAP.MQES`).',
      'At low `QD` (1 to `N_dies * N_planes`), each additional in-flight command activates another idle NAND die or plane, multiplying aggregate IOPS while per-I/O latency stays nearly flat.',
      'At the saturation knee (`QD* = Peak_IOPS * Service_Latency`), every PCIe lane, controller core, or NAND channel reaches 100% utilization.',
      'Above `QD*`, newly submitted commands sit waiting inside controller queues (`SQ` / channel queues), driving mean and p99 latency upward proportionally to `QD / Peak_IOPS`.'
    ],
    formula: 'Little’s Law: IOPS = QD / Latency_s | Bandwidth = IOPS * IO_Size | Knee QD* = Peak_IOPS * Base_Latency',
    example: 'On a 16-channel, 64-die TLC Gen5 SSD with ~75 us end-to-end 4 KiB read latency, `QD = 1` achieves `1 / 75 us = 13.3K IOPS`. Scaling to `QD = 128` across 8 queues keeps 64 dies x 2 planes active (~1.7M IOPS at ~75 us). Pushing further to `QD = 1,024` hits a 2.5M IOPS ceiling while stretching mean latency to `1,024 / 2.5M = 410 us` and driving p99 tail latency past 2 ms.',
    whyItMatters: 'Understanding the `QD` knee prevents both under-utilization (single-threaded dataloaders starving a 15 GB/s Gen5 SSD at `QD = 1`) and self-inflicted tail-latency collapses (unbounded checkpoint writers flooding `QD = 1,024` and blowing inference SLOs).',
    levers: [
      'Tune async `io_uring` / `fio` `iodepth` near the drive’s parallel die-plane count (often `QD 32–128` for 4 KiB random reads, `QD 8–32` for 128 KiB–1 MiB sequential streams).',
      'Cap background compaction or checkpoint `QD` (via cgroups `io.max`, `blk-mq` throttling, or WRR Low-priority SQs) to protect foreground inference `p99` read latency.',
      'Distribute aggregate `QD` across multiple per-CPU `SQ/CQ` pairs rather than piling all concurrency onto one queue so submission and completion scale across cores.',
      'Measure latency-vs-IOPS hockey-stick curves across `QD = 1, 4, 16, 64, 256` to locate your exact SLO operating point (`p99` / `p99.9` budget).'
    ],
    related: ['sq-cq', 'iops', 'tail-latency', 'qos', 'nand-die', 'blk-mq']
  });

  /* -------------------------------------------------------------------
     26. AEN — Asynchronous Event Notification
     ------------------------------------------------------------------- */
  add({
    id: 'aen',
    term: 'AEN',
    fullName: 'Asynchronous Event Notification',
    aliases: ['Asynchronous Event Notification', 'Asynchronous Event Request', 'AER'],
    caseSensitive: true,
    domain: 'nvme',
    pillar: 'specs',
    oneLine: 'NVMe’s push-based event mechanism where pre-posted Admin `AER (0Ch)` commands complete immediately upon critical health, `ANA` path, namespace, or telemetry events.',
    bigPicture: 'Polling Admin log pages every few milliseconds across hundreds of drives wastes host CPU and PCIe bandwidth, yet waiting minutes to notice a thermal trip, failing path, or OCP latency-trigger snapshot causes outages. NVMe Base 2.4 (§5.2.2, Fig. 150–151) uses an inverted request pattern: at initialization, the host pre-posts one or more timeout-free `Asynchronous Event Request` (`AER`, Admin `OPC 0Ch`) commands on `SQ0`. Whenever an enabled condition fires, the controller completes one waiting `AER` — delivering an `AEN` CQE plus Admin `MSI-X` vector 0 with zero host polling.',
    howItWorks: [
      'At driver init, the host enables desired event classes via `Set Features (FID 0Bh Asynchronous Event Configuration)` and pre-posts up to `AERL + 1` (Identify Controller) `AER (OPC 0Ch)` SQEs on Admin `SQ0`.',
      'The controller parks these `AER` commands indefinitely (no command timeout applies) until an unmasked event occurs — e.g., SMART critical warning, `ANA` Change Notice, Namespace change, Firmware Activation, or Telemetry Log Notice.',
      'Controller posts the `AEN` 16-byte CQE on `CQ0` packing `Event Type [2:0]`, `Event Info [15:8]`, and `Log Page ID [23:16]` into `CQE DW0`, and masks duplicate notices of that type until cleared.',
      'Host handler reads `DW0`, issues `Get Log Page (02h)` for the named `LID` with `RAE = 0` (`Retain Asynchronous Event = 0`) to inspect and re-arm that event class, and submits a fresh `AER (0Ch)` back onto `SQ0`.'
    ],
    formula: 'Submit: Admin OPC 0Ch (AER, no timeout, count <= AERL+1) | CQE DW0: [2:0] Type, [15:8] Info, [23:16] LID | Re-arm: Get Log Page (RAE=0)',
    example: 'In IOPath’s latency-spike scenario, a 112 ms read crosses OCP `FID C5h` Threshold C (100 ms) and freezes a `LID 08h` Controller-Initiated Telemetry snapshot. The SSD immediately completes a parked `AER` on `CQ0` with `DW0` encoding `Event Type = 2h (Notice)`, `Event Info = 02h (Telemetry Log Notice)`, and `LID = 08h`; the host fetches `LID 08h` with `RAE = 0` and re-posts a fresh `AER`.',
    whyItMatters: '`AEN` enables sub-millisecond `ANA` multipath failover, instant thermal/SMART failure reaction, and zero-overhead OCP debug log capture across massive hyperscale fleets without continuous Admin polling.',
    levers: [
      'Configure `Set Features FID 0Bh` at boot to explicitly opt into `ANA` Change, SMART/Health Critical, Namespace Attribute, and Telemetry Log Notices.',
      'Always clear `RAE = 0` on the follow-up `Get Log Page (02h)` once the event is handled — leaving `RAE = 1` suppresses future notifications of that event type.',
      'Replenish each completed `AER` immediately with a new `OPC 0Ch` submission so the controller never runs out of parked request slots during burst failures.',
      'Pair in-band `AEN` handling with out-of-band `NVMe-MI` BMC alerts so health events remain visible even if the host OS freezes.'
    ],
    related: ['cqe', 'ana', 'telemetry', 'latency-monitor', 'smart', 'msix']
  });

})(typeof window !== 'undefined' ? window : globalThis);
