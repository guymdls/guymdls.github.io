/* =====================================================================
 * SuiteKit Glossary — System Domain (26 Full-Depth Entries)
 * Classic Computer Architecture (15) + Accelerated Data-Center Hardware (11)
 * Classic IIFE browser script (zero ES modules; HTTP & file:// safe).
 * Registers entries onto window.SUITE_GLOSSARY_REG.
 * ===================================================================== */
(function (global) {
  'use strict';

  var G = global.SUITE_GLOSSARY_REG || (global.SUITE_GLOSSARY_REG = []);
  function add(entry) { G.push(entry); }

  /* -------------------------------------------------------------------
   * 1. PCIe — PCI Express (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'pcie',
    term: 'PCIe',
    fullName: 'PCI Express',
    aliases: ['PCI Express', 'PCIe Gen5', 'PCIe Gen6', 'PCIe 6.0'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'pcie-flit',
    oneLine: 'Point-to-point full-duplex serial interconnect fabric linking host CPUs to GPUs, NVMe SSDs, SmartNICs, and CXL expanders.',
    bigPicture: 'PCIe replaced legacy shared parallel buses with dedicated, high-speed differential serial lanes aggregated into x1, x4, x8, or x16 links radiating from the CPU Root Complex. Every link runs a layered packet protocol (Transaction, Data Link, and Physical layers) with credit-based flow control, automatic CRC/FEC error recovery, and memory-mapped addressing so storage, networking, and AI accelerators share one unified fabric. In PCIe 6.0, signaling transitions from 32 GT/s NRZ (Gen5) to 64 GT/s PAM4 with fixed 256-byte FLIT framing, doubling raw x16 bandwidth to 128 GB/s unidirectional (256 GB/s bidirectional) while also serving as the electrical PHY underneath CXL 3.1.',
    howItWorks: [
      'At link-up, the Physical Layer LTSSM (Link Training and Status State Machine) negotiates lane width, speed (Gen3–Gen6), TX/RX equalization (FFE/DFE), and polarities across differential pairs, optionally traversing active Retimers (<12 ns) or high-radix PCIe Switches.',
      'Software and endpoints exchange memory reads, memory writes, configuration accesses, and completions encapsulated as TLPs (Transaction Layer Packets) governed by per-virtual-channel flow-control credits so transmitters never overflow receiver buffers.',
      'The Data Link Layer guards every frame with sequence numbers, LCRC (Gen3–Gen5) or 3-way interleaved FEC plus 64-bit CRC inside 256B FLITs (Gen6), triggering hardware ACK/NAK replay automatically when a bit error survives FEC.',
      'At the host Root Complex, incoming endpoint bus-mastering DMA transactions pass through the IOMMU for IOVA-to-physical translation and optional DDIO (Direct Data I/O) injection directly into CPU L3 cache.'
    ],
    formula: 'Unidirectional BW = Lanes × (GT/s ÷ 8) × Encoding_Eff  |  Gen5 x4 (32 GT/s, 128b/130b) = 15.75 GB/s; Gen6 x4 (64 GT/s PAM4, 256B FLIT) = 32.0 GB/s raw (29.5 GB/s TLP space); Gen6 x16 = 128.0 GB/s raw (256 GB/s bi)',
    example: 'On an E3.S PCIe Gen5 x4 NVMe SSD (`15.75 GB/s` wire ceiling), 128 KiB sequential reads achieve `~14.8 GB/s` net payload after TLP header and credit overhead. Stepping up to an 800 GbE SmartNIC on PCIe 6.0 x16 (`128 GB/s` per direction), a 4 KiB DMA write streams across 16 PAM4 differential pairs through a `9 ns` retimer and switch, passes 3-way FEC + 64-bit CRC without replay, translates at the IOMMU, and lands in CPU L3 via DDIO in `~680 ns`.',
    whyItMatters: 'PCIe lane count, generation, and switch topology cap peak SSD throughput, GPU checkpoint restore rates, and inter-device peer-to-peer DMA. Misconfigured link widths, excessive switch oversubscription, or high FEC/NAK replay rates from marginal signal integrity silently slash sustained bandwidth and inflate p99.9 I/O latency.',
    levers: [
      'Lane bifurcation (x16 → 4×x4 direct vs switch JBOF fan-out)',
      'Active PAM4 retimers (<12 ns) for long server backplanes',
      'MPS / MRRS alignment (256–512 B payload vs header tax)',
      'L0p dynamic width scaling vs ASPM latency penalty',
      'PCIe ACS P2P Redirect off for direct switch SSD-to-GPU DMA'
    ],
    related: ['tlp', 'flit', 'bar0', 'dma', 'iommu', 'cxl']
  });

  /* -------------------------------------------------------------------
   * 2. TLP — Transaction Layer Packet (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'tlp',
    term: 'TLP',
    fullName: 'Transaction Layer Packet',
    aliases: ['Transaction Layer Packet', 'TLPs'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'pcie-flit',
    oneLine: 'The fundamental PCIe packet carrying memory reads, memory writes, completions, configuration ops, and interrupts across the bus.',
    bigPicture: 'PCIe does not have dedicated hardware wires for read strobes, write strobes, or interrupt lines; every bus operation is serialized into a Transaction Layer Packet. A TLP pairs a 3-DW (12 B, 32-bit address) or 4-DW (16 B, 64-bit address) header specifying packet type, requester ID, tag, length, and target address with an optional data payload capped by the link Max Payload Size (`MPS`). Writes (`MWr`) are posted (fire-and-forget as soon as credits allow), whereas reads (`MRd`) are split transactions requiring one or more Completion with Data (`CplD`) TLPs returned asynchronously by the responder.',
    howItWorks: [
      'A requester (CPU Root Complex or bus-mastering endpoint such as an NVMe SSD) constructs a TLP header carrying `Fmt`/`Type` (`MWr`, `MRd`, `CplD`), Requester ID (`BDF`), transaction `Tag`, byte enables, and 64-bit destination address.',
      'Before transmitting, the sender verifies posted (`P`), non-posted (`NP`), or completion (`CPL`) flow-control credits advertised by the link partner, preventing receiver buffer overrun without halting other virtual channels.',
      'Large transfers split automatically at `MPS` boundaries for writes (commonly `256 B` or `512 B`) and `MRRS` (Max Read Request Size, up to `4 KiB`) for reads, while responders return `CplD` chunks aligned to the Read Completion Boundary (`RCB`, `64 B` or `128 B`).',
      'In PCIe Gen3–Gen5, each TLP receives its own 2 B Sequence Number, 4 B LCRC, and 4 B framing; in PCIe 6.0 FLIT mode, multiple TLPs pack tightly back-to-back inside fixed 256-byte FLITs.'
    ],
    formula: 'Non-FLIT TLP Efficiency = Payload_B ÷ (Payload_B + 16 B 4DW_Hdr + 10 B DLL/Frame)  |  256 B MPS: 256 ÷ 282 = 90.8%; 512 B MPS: 512 ÷ 538 = 95.2%; 64 B SQE: 64 ÷ 90 = 71.1%; 4 B doorbell: 4 ÷ 30 = 13.3%',
    example: 'Tracing a 16 KiB NVMe checkpoint write (IOPath `std-write`) over PCIe Gen5 with `MPS = 256 B` and `MRRS = 512 B`: the host emits 1 posted 4 B `MWr` doorbell to `BAR0 + 0x1008`, the SSD issues 1 `MRd` (`64 B` SQE) + 1 `MRd` (`24 B` PRP List) + `32` payload `MRd` TLPs (`512 B` each = `16,384 B`, returning `64 × 256 B` `CplD` TLPs), then posts 1 `16 B` CQE `MWr` and 1 `4 B` MSI-X `MWr`, finished by 1 host CQ doorbell `MWr`. On a 4 KiB NVMe read, the SSD pushes `16 × 256 B` `MWr` TLPs followed by an ordered `16 B` CQE `MWr`.',
    whyItMatters: 'TLP sizing directly dictates achievable PCIe goodput: capping `MPS` at `128 B` instead of `256 B` or `512 B` wastes 8%–17% of link bandwidth on repeated headers, while tiny 4 B unbatched doorbells suffer <15% wire efficiency. Strict producer-consumer PCIe ordering rules (posted writes cannot pass earlier posted writes) are also what guarantee NVMe read payload `MWr` TLPs become visible in host RAM before the trailing CQE `MWr` arrives.',
    levers: [
      'Match `MPS` across Root Complex, switches, and SSDs (`256 B`–`512 B`)',
      'Raise `MRRS` (`512 B`–`4 KiB`) to cut `MRd` tag pressure',
      'Amortize 4 B `MWr` doorbells by batching multiple SQEs per ring',
      'Enable `Extended Tags` (256–768 tags) to hide deep `MRd` RTT',
      'Set `Relaxed Ordering` (`RO`) on bulk payload TLPs where safe'
    ],
    related: ['pcie', 'flit', 'bar0', 'dma', 'sqe', 'doorbell']
  });

  /* -------------------------------------------------------------------
   * 3. FLIT — Flow Control Unit (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'flit',
    term: 'FLIT',
    fullName: 'Flow Control Unit',
    aliases: ['Flow Control Unit', '256B FLIT'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'pcie-flit',
    oneLine: 'Fixed 256-byte framing unit introduced in PCIe 6.0 and CXL 3.x that replaces variable-length framing with uniform low-latency FEC and CRC protection.',
    bigPicture: 'Moving from 32 GT/s NRZ to 64 GT/s PAM4 doubles raw bit rate per lane but raises raw bit error rates from 10⁻¹² to roughly 10⁻⁶, making traditional per-TLP replay completely unworkable. PCIe 6.0 solves this with FLIT Mode: every link transfer is quantized into fixed 256-byte Flow Control Units containing a shared 6-byte lightweight 3-way interleaved Forward Error Correction (`FEC`) trailer and an 8-byte 64-bit CRC. Eliminating per-TLP LCRC, sequence numbers, and 128b/130b sync headers simplifies switch parsing, cuts small-packet overhead, and allows CXL 3.1 to multiplex `CXL.io`, `CXL.cache`, and `CXL.mem` natively across identical 256B slots.',
    howItWorks: [
      'The Transaction Layer packs one or more variable-size TLPs (or spans a large TLP seamlessly across consecutive slots) into the `236 B` TLP payload region of each `256 B` FLIT, inserting compact 4-byte Orthogonal Header Content (`OHC`) only when needed.',
      'The Data Link Layer appends `6 B` of Data Link Payload (`DLP`) carrying link sequence numbers, ACK/NAK status, and flow-control credits directly inside the same fixed slot, eliminating separate DLLP framing.',
      'The Physical Layer computes a `64-bit CRC` (`8 B`) over the `242 B` body and generates `6 B` of 3-way interleaved Reed-Solomon `FEC` parity, correcting burst PAM4 symbol errors in roughly one clock cycle (<2 ns) without invoking link replay.',
      'If a severe noise burst exceeds FEC correction capacity, the 64-bit CRC detects the corruption with near-zero undetected error probability (`FIT < 10⁻¹⁰`) and triggers a deterministic FLIT-level NAK replay.'
    ],
    formula: '256 B FLIT = 236 B TLP Space + 6 B DLP + 8 B CRC + 6 B FEC (92.19% TLP space)  |  FLIT Serialization Time = 256 B ÷ (Lanes × 8 GB/s)  →  2.0 ns on Gen6 x16 (128 GB/s); 8.0 ns on Gen6 x4 (32 GB/s)',
    example: 'Transmitting a `4 KiB` (`4,096 B`) NVMe read payload over PCIe 6.0 x4 (`32 GB/s` raw) with `MPS = 256 B` packs `16` TLPs (`16 × [256 B + 16 B hdr] = 4,352 B`) seamlessly across `ceil(4,352 ÷ 236) = 19` FLITs, taking `19 × 8.0 ns = 152 ns` on the wire (just `38 ns` on a Gen6 x16 GPU/NIC link). Increasing `MPS` to `512 B` trims header bytes to `4,224 B` (`18` FLITs), achieving `88.9%` net payload efficiency even after both TLP headers and FEC/CRC.',
    whyItMatters: 'FLIT Mode is the architectural inflection point that lets PCIe 6.0, PCIe 7.0, and CXL 3.1 scale to 64–128 GT/s PAM4 without blowing up tail latency on multi-microsecond replay loops or losing half the link on tiny 64-byte cache-line CXL transactions. Hardware switches also route fixed 256B cells far faster than variable-length byte-delimited frames.',
    levers: [
      'Monitor `Flit Error Log` & replay counters to spot noisy PAM4 lanes early',
      'Keep `MPS` ≥ `256 B` so multiple TLPs pack cleanly with minimal NOP padding',
      'Use `256B Standard Flit` vs `Latency-Optimized (LO) 256B Flit` in CXL 3.1',
      'Tune receiver DFE/FFE equalization to keep pre-FEC BER well below `10⁻⁶`'
    ],
    related: ['pcie', 'tlp', 'cxl', 'dma', 'mdts', 'ucie']
  });

  /* -------------------------------------------------------------------
   * 4. BAR0 — Base Address Register 0 (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'bar0',
    term: 'BAR0',
    fullName: 'Base Address Register 0',
    aliases: ['Base Address Register'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    oneLine: 'Primary PCIe configuration register mapping a device’s control, status, and doorbell registers into the host CPU physical MMIO address space.',
    bigPicture: 'Every PCIe endpoint exposes up to six 32-bit (or three 64-bit) Base Address Registers in its PCI configuration header so BIOS/UEFI and the OS kernel can assign non-overlapping physical memory apertures at boot. For an NVMe SSD, `BAR0` (paired with `BAR1` as a 64-bit register `MLBAR`/`MUBAR`) is the entire control plane: offsets `0x0000–0x0FFF` expose controller properties (`CAP`, `VS`, `CC`, `CSTS`, `AQA`, `ASQ`, `ACQ`), while offsets starting at `0x1000` expose the Submission Queue Tail and Completion Queue Head doorbells. Larger prefetchable BARs—such as a GPU’s resizable `BAR1` covering all HBM3E or an SSD’s `BAR2/4` exposing a Controller Memory Buffer (`CMB`)—map multi-gigabyte device memory directly onto the PCIe bus.',
    howItWorks: [
      'During PCI enumeration, firmware writes all-1s (`0xFFFF_FFFF`) to `BAR0` and reads back the size mask (e.g., `16 KiB` or `64 KiB` for an NVMe controller with thousands of queues) before programming a conflict-free 64-bit host physical base address.',
      'The host OS driver calls `ioremap()` (mapped Uncacheable `UC` or Write-Combining `WC` for prefetchable memory BARs) to bind a kernel virtual pointer to `BAR0` so normal CPU store/load instructions turn into PCIe `MWr`/`MRd` MMIO TLPs.',
      'At initialization, the NVMe driver reads `CAP` (`BAR0 + 0x0000`) to discover `CAP.MQES` and doorbell stride `CAP.DSTRD`, writes Admin Queue bases (`ASQ`/`ACQ`), and sets `CC.EN = 1` (`BAR0 + 0x0014`) until `CSTS.RDY = 1` (`BAR0 + 0x001C`).',
      'On the fast I/O path, each CPU core rings its per-queue Submission Tail Doorbell (`SQyTDBL`) via a single posted 4-byte MMIO write into `BAR0 + 0x1000 + ...`, triggering the SSD fetch engine without stalling the CPU.'
    ],
    formula: 'NVMe Doorbell Offset = 0x1000 + (2y + isCQ) × (4 << CAP.DSTRD)  |  With BAR0 = 0xFB40_0000 & CAP.DSTRD = 0 (OCP NVMe-CFG-9, 4 B stride): SQ0TDBL = 0xFB40_1000, CQ0HDBL = 0xFB40_1004, SQ1TDBL = 0xFB40_1008, CQ1HDBL = 0xFB40_100C',
    example: 'In IOPath (`std-write`), an NVMe SSD is enumerated at `BAR0 = 0xFB40_0000` with `CAP.DSTRD = 0`. After writing a 64 B Write SQE into `SQ1` slot 3 in host DRAM and issuing a write memory barrier, `nvme.ko` executes one 32-bit posted `MWr` of `0x0000_0004` to `0xFB40_1008` (`SQ1TDBL`). By contrast, in GPUDirect Storage, the GPU exposes a 64-bit prefetchable `BAR1` aperture at `0x0000_0280_0000_0000` so peer NVMe SSDs can DMA 4 KiB blocks straight into HBM.',
    whyItMatters: 'MMIO reads to `BAR0` are non-posted round-trips across PCIe (~500–1,000 ns) that stall an out-of-order CPU pipeline, so NVMe’s fast path uses exclusively posted MMIO writes (doorbells) and reads completions from cacheable host DRAM instead. Under virtualization, trapping `BAR0` writes causes costly VM-exits unless mitigated by SR-IOV per-VF BAR0 mapping or NVMe Shadow Doorbell buffers.',
    levers: [
      'Enable Above-4G Decoding & Resizable BAR (ReBAR) in BIOS for full GPU HBM `BAR1` P2P',
      'Use `CAP.DSTRD = 0` (4 B stride, OCP NVMe-CFG-9) or page-aligned stride for VF isolation',
      'Enable NVMe Shadow Doorbell + `EventIdx` (`Admin 7Ch`) to suppress VM-exit MMIO traps',
      'Batch multiple SQEs before a single `SQyTDBL` MMIO write at high queue depth'
    ],
    related: ['pcie', 'tlp', 'doorbell', 'sq-cq', 'gds', 'cmb']
  });

  /* -------------------------------------------------------------------
   * 5. DMA — Direct Memory Access (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'dma',
    term: 'DMA',
    fullName: 'Direct Memory Access',
    aliases: ['Direct Memory Access', 'P2P DMA'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'dma-iommu',
    oneLine: 'Hardware mechanism letting PCIe endpoints read and write host RAM or peer device memory directly without CPU data-copy cycles.',
    bigPicture: 'If a CPU core had to copy every 4 KiB storage block or network packet byte-by-byte through registers (Programmed I/O), a single 15 GB/s PCIe Gen5 SSD would saturate an entire core just moving data. Bus-mastering DMA inverts control: the host CPU simply prepares small memory descriptors (NVMe `PRP` or `SGL` lists) in DRAM and rings a 4-byte `BAR0` doorbell, after which the peripheral’s dedicated DMA engine pulls or pushes multi-kilobyte payloads directly across PCIe into target memory. Peer-to-Peer (`P2P`) DMA extends this one step further, routing TLPs directly across a PCIe switch between an NVMe SSD and a GPU `BAR1` or SmartNIC without ever touching host DRAM.',
    howItWorks: [
      'The driver pins target user or kernel buffers in physical memory (preventing swap-out or page migration) and invokes `dma_map_sg()` to obtain bus-visible `IOVA` (or physical) addresses.',
      'The driver writes those addresses into device descriptor structures—such as `PRP1`/`PRP2` in a 64-byte NVMe `SQE`—and notifies the peripheral with a posted `BAR0` doorbell write.',
      'The endpoint’s DMA engine autonomously splits the transfer into PCIe `MRd` (host-to-device write) or `MWr` (device-to-host read) TLPs, passing through the IOMMU for address translation and permission checking.',
      'After the final data TLP is ordered onto the fabric, the device DMAs a small completion record (`16 B` CQE) and fires an `MSI-X` write (or sets a polled flag), signaling the CPU that the buffer is ready to unmap and consume.'
    ],
    formula: 'DMA Wire Time = t_Setup + (Payload_B ÷ Effective_Bus_BW)  |  16 KiB NVMe write over Gen5 x4 (14.8 GB/s eff) = 1.11 µs wire time; 128 KiB = 8.65 µs with ~0% CPU data-copy cycles',
    example: 'In IOPath (`std-write`), saving a `16 KiB` PyTorch checkpoint shard pins a `2 MiB` user hugepage at `IOVA 0xFFE0_0000`, builds a 3-entry `PRP List` at `0xFFF6_4000`, and rings `SQ1TDBL`. The SSD DMA engine pulls the 64 B SQE, reads the 24 B PRP List, and fires `32` `MRd` TLPs (`512 B` each) to stream all `16,384 B` straight into its power-loss-protected write buffer in `~1.1 µs` of wire time while the host CPU executes unrelated training ops.',
    whyItMatters: 'DMA is the foundation of high-throughput storage, networking, and AI data pipelines—without it, multi-terabyte checkpointing and 400G/800G networking would collapse host CPUs. Equally critical, unconstrained bus-mastering DMA is a severe security hazard, which is why modern servers pair DMA with an IOMMU to restrict every device to its explicitly mapped memory windows.',
    levers: [
      'Use `2 MiB` hugepages to shrink scatter-gather lists and IOTLB misses',
      'Enable PCIe `P2P DMA` (GDS / GPUDirect RDMA) to eliminate host DDR5 bounce copies',
      'Ensure cache-line (`64 B`) and `4 KiB` alignment to avoid unaligned DMA splits',
      'Enable DDIO / Cache Stashing so small hot descriptors land directly in L3 cache'
    ],
    related: ['iommu', 'iova', 'pcie', 'prp', 'sgl', 'gds']
  });

  /* -------------------------------------------------------------------
   * 6. IOMMU — Input-Output Memory Management Unit (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'iommu',
    term: 'IOMMU',
    fullName: 'Input-Output Memory Management Unit',
    aliases: ['I/O Memory Management Unit'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'dma-iommu',
    oneLine: 'Hardware address-translation and isolation firewall inside the PCIe Root Complex that maps device DMA IOVAs to authorized physical memory frames.',
    bigPicture: 'Just as the CPU MMU isolates processes from one another in virtual memory, the IOMMU (`Intel VT-d`, `AMD-Vi`, or `ARM SMMUv3`) sits in front of the PCIe Root Complex to isolate every bus-mastering peripheral—and every SR-IOV Virtual Function—into its own private address domain. By translating device-issued I/O Virtual Addresses (`IOVA`) to Host Physical Addresses (`PA`) through per-device radix page tables, the IOMMU blocks rogue or buggy firmware from overwriting kernel memory or snooping another tenant’s VM, lets physically fragmented RAM appear contiguous to DMA engines, and validates MSI-X interrupts via Interrupt Remapping.',
    howItWorks: [
      'When a driver calls `dma_map_sg()`, the OS IOMMU subsystem allocates an `IOVA` range in that device’s domain (keyed by PCIe Bus/Device/Function `BDF` and optional `PASID`) and writes leaf entries mapping `IOVA → PA` with Read/Write permission bits.',
      'As the NVMe SSD or NIC emits an `MRd` or `MWr` TLP carrying an `IOVA`, the Root Complex IOMMU looks up `(BDF, IOVA)` in its high-speed hardware `IOTLB`.',
      'On an `IOTLB` miss, the IOMMU’s hardware page-table walker traverses the 4-level I/O page table in DRAM (~150–300 ns), caches the translation, and checks read/write rights; any unmapped or unauthorized access is aborted with a DMA fault.',
      'For cloud VM pass-through (`VFIO`), the IOMMU performs 2-stage translation (`GVA/GIOVA → GPA → HPA`) and remaps `MSI-X` writes directly into guest vCPUs via Posted Interrupts without triggering hypervisor VM-exits.'
    ],
    formula: 'Avg Translation Latency = Hit_Rate × t_IOTLB (~15 ns) + (1 − Hit_Rate) × t_IO_PTW (~220 ns)  |  95% hit rate: 25.3 ns; 50% thrashing (4 KiB random scatter): 117.5 ns per TLP',
    example: 'In IOPath (`std-write`), `dma_map_sg()` installs one `2 MiB` superpage IOMMU entry mapping `IOVA 0xFFE0_0000 → PA 0x0000_0012_4C00_0000` for the user checkpoint buffer, while `SQ1` maps `IOVA 0xFFF8_0000 → PA 0x1_2F40_0000`. When the SSD fetches `SQ1` slot 3, a cold IOTLB miss triggers a hardware page-table walk, caching the ring page so later fetches hit; when completion arrives via `MSI-X` (`MWr 0xFEE0_2000 ← 0x45`), VT-d Interrupt Remapping validates the source `BDF` before delivering vector `0x45` to CPU 6.',
    whyItMatters: 'In multi-tenant cloud servers and VFIO/SR-IOV virtualization, the IOMMU is a non-negotiable security boundary—without it, any guest VM owning a passed-through SSD or GPU could DMA-read the hypervisor’s memory. However, poorly tuned dynamic `dma_map`/`dma_unmap` at millions of 4 KiB IOPS causes lock contention in the kernel IOVA allocator and expensive cross-socket IOTLB invalidations, stealing 10%–25% of peak IOPS.',
    levers: [
      'Use `2 MiB` / `1 GiB` hugepages (SPDK / pinned buffers) to slash I/O page-table walks',
      'Set `iommu.strict=0` (lazy deferred flush) vs `iommu.strict=1` (tighter security, lower IOPS)',
      'Enable PCIe `ATS` (Address Translation Services) so endpoints cache translations locally',
      'Use `iommu=pt` (identity passthrough) only on trusted bare-metal hosts needing zero map tax',
      'Pre-register fixed `io_uring` buffers (`IORING_REGISTER_BUFFERS`) to avoid per-I/O `dma_map`'
    ],
    related: ['iova', 'iotlb', 'dma', 'mmu', 'vfio', 'sriov']
  });

  /* -------------------------------------------------------------------
   * 7. IOVA — I/O Virtual Address (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'iova',
    term: 'IOVA',
    fullName: 'I/O Virtual Address',
    aliases: ['I/O Virtual Address', 'IOVAs'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'dma-iommu',
    oneLine: 'Device-scoped virtual bus address programmed into DMA descriptors and translated by the IOMMU into host physical memory addresses.',
    bigPicture: 'When an IOMMU is active, PCIe peripherals never see raw host physical RAM addresses (`PA`) or process user virtual addresses (`VA`); instead, every DMA descriptor—such as an NVMe `SQE` `PRP1`/`PRP2` pointer or `SGL` address—holds an I/O Virtual Address (`IOVA`). Each IOMMU protection domain maintains its own private IOVA address space, letting the OS expose only the exact pages authorized for an active I/O and stitch scattered physical frames into a single contiguous IOVA range. Even if a compromised endpoint tries to probe outside its mapped IOVA window, the IOMMU blocks the TLP before it touches DRAM.',
    howItWorks: [
      'When preparing a DMA buffer, the kernel IOVA allocator carves an aligned range from the device’s per-domain red-black tree or per-CPU magazine cache (`dma_map_sg()` or `VFIO_IOMMU_MAP_DMA`).',
      'The IOMMU driver populates I/O page-table entries binding that IOVA range to the underlying physical frames (`PA`) with explicit read-only or read-write permissions.',
      'The device driver places the resulting IOVA—not the CPU virtual or physical address—into queue base registers (`ASQ`/`ACQ`), `PRP` entries, or `SGL` descriptors.',
      'Upon I/O completion, `dma_unmap_sg()` tears down the mapping and queues an IOTLB invalidation before returning the IOVA range to the free magazine cache (or keeps it permanently mapped for static rings and SPDK/VFIO hugepage pools).'
    ],
    formula: 'IOVA Span = Mapped_Pages × Page_Size  |  1 × 2 MiB hugepage IOVA covers 512 × 4 KiB PRP pages with 1 IOMMU leaf entry vs 512 separate 4 KiB IOVA mappings and 512 unmap invalidations',
    example: 'In IOPath (`std-write`), `SQ1` lives at `IOVA 0xFFF8_0000` (`→ PA 0x1_2F40_0000`), `CQ1` at `IOVA 0xFFF7_0000` (`→ PA 0x1_2F3F_0000`), the `PRP List` page at `IOVA 0xFFF6_4000`, and the `2 MiB` user write buffer at `IOVA 0xFFE0_0000` (`→ PA 0x12_4C00_0000`). The NVMe driver writes `0xFFE0_0000` into `PRP1` and `0xFFE0_1000`, `0xFFE0_2000`, `0xFFE0_3000` into the PRP List—every address the SSD places on PCIe is an IOVA.',
    whyItMatters: 'At 3M+ IOPS per NVMe drive, dynamically allocating and freeing tiny 4 KiB IOVAs per command turns the kernel’s global IOVA lock and per-unmap IOTLB flush into a top CPU bottleneck. Pre-mapping large contiguous IOVA pools (via hugepages, `VFIO`, or `io_uring` fixed buffers) eliminates both allocation overhead and scatter-gather fragmentation.',
    levers: [
      'Pre-map long-lived hugepage IOVA pools (`VFIO` / SPDK / `io_uring` registered buffers)',
      'Coalesce scatter-gather segments into one contiguous IOVA via IOMMU `dma_map_sg()`',
      'Keep per-CPU IOVA magazine caches warm to avoid global rbtree lock contention',
      'Enforce strict `DMA_TO_DEVICE` / `DMA_FROM_DEVICE` direction bits on every IOVA mapping'
    ],
    related: ['iommu', 'iotlb', 'dma', 'prp', 'sgl', 'vfio']
  });

  /* -------------------------------------------------------------------
   * 8. IOTLB — I/O Translation Lookaside Buffer (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'iotlb',
    term: 'IOTLB',
    fullName: 'I/O Translation Lookaside Buffer',
    aliases: ['I/O TLB'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'dma-iommu',
    oneLine: 'High-speed hardware cache inside the IOMMU (and ATS-capable endpoints) storing recent IOVA-to-physical DMA translations.',
    bigPicture: 'Every PCIe DMA TLP entering an IOMMU-protected Root Complex must be translated from `(BDF, IOVA)` to a physical DRAM address; walking a 4-level I/O page table in main memory on every 256-byte TLP would multiply latency by 10× and choke memory channels. The IOTLB solves this identically to a CPU TLB, caching hot translations in fast associative SRAM/CAM right inside the Root Complex. Because a single Root Complex often serves dozens of SSDs, NICs, and GPUs concurrently, its finite IOTLB (typically 64–512 entries per unit) thrashes far more easily than a per-core CPU TLB unless hugepages or PCIe Address Translation Services (`ATS`) are employed.',
    howItWorks: [
      'When an endpoint emits an untranslated `MRd` or `MWr` TLP, the IOMMU probes its associative IOTLB using the device Requester ID (`BDF`), optional `PASID`, and upper IOVA page bits.',
      'On a hit (~10–20 ns), the physical frame address and read/write permissions are forwarded immediately to the memory controller with zero DRAM page-table traffic.',
      'On a miss, the IOMMU Page Table Walker issues up to 4 sequential DRAM reads (~150–300 ns), refills the IOTLB, and resumes the TLP—causing head-of-line delay if many streams miss simultaneously.',
      'With PCIe `ATS` enabled, an endpoint’s own Address Translation Cache (`ATC`) caches thousands of pre-translated physical addresses locally and marks TLPs as already translated (`AT = 10b`), bypassing Root Complex IOTLB pressure until an invalidation command arrives.'
    ],
    formula: 'IOTLB Reach = Entries × Page_Size  |  128 entries × 4 KiB = 512 KiB reach vs 128 entries × 2 MiB = 256 MiB reach (512× expansion); 128 × 1 GiB = 128 GiB',
    example: 'In IOPath (`std-write`), the SSD’s first fetch from `SQ1` (`IOVA 0xFFF8_0000`) suffers a cold IOTLB miss, triggering a page-table walk to cache `0xFFF8_0000 → PA 0x1_2F40_0000`; the very next read command (`std-read`) hits warm in the IOTLB. Meanwhile, the one-off `4 KiB` PRP List page (`0xFFF6_4000`) incurs a separate miss, whereas the `2 MiB` user hugepage (`0xFFE0_0000`) covers all `512` 4 KiB pages inside it with just one IOTLB slot.',
    whyItMatters: 'Under heavy random 4 KiB storage or 400 GbE networking workloads backed by scattered 4 KiB buffers, a 512 KiB IOTLB reach thrashes continuously, injecting 150–300 ns stalls per TLP and burning extra DDR5 bandwidth on page walks. Worse, synchronous IOTLB invalidation (`QI` queued invalidation) on every `dma_unmap()` stalls CPU cores and destroys multi-million-IOPS scaling.',
    levers: [
      'Back DMA pools with `2 MiB` / `1 GiB` hugepages to multiply IOTLB reach by 512×–262,144×',
      'Enable PCIe `ATS` so high-queue-depth NICs, DPUs, and GPUs maintain large device-side `ATC`s',
      'Use batched/deferred IOTLB invalidation (`iommu.strict=0`) when security policy permits',
      'Keep NVMe `SQ`/`CQ` rings and PRP pools compact to prevent ring-page evictions'
    ],
    related: ['iommu', 'iova', 'tlb', 'dma', 'pcie', 'tail-latency']
  });

  /* -------------------------------------------------------------------
   * 9. MSI-X — Message Signaled Interrupts-Extended (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'msix',
    term: 'MSI-X',
    fullName: 'Message Signaled Interrupts-Extended',
    aliases: ['MSI-X', 'Message Signaled Interrupts'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    oneLine: 'PCIe in-band interrupt mechanism delivering up to 2,048 per-queue interrupt vectors as posted 4-byte Memory Write TLPs to specific CPU cores.',
    bigPicture: 'Legacy PCI wired shared physical interrupt pins (`INTx`), forcing OS kernels to poll multiple devices on one CPU and serialize interrupts with spinlocks; original MSI improved this to 32 contiguous vectors, which still falls far short of modern 128-core servers and 64K-queue NVMe SSDs. MSI-X replaces shared pins and contiguous limits with a device BAR-mapped table of up to 2,048 completely independent entries, each specifying its own target CPU Local APIC address and interrupt vector number. Because an MSI-X signal is just a regular posted PCIe Memory Write (`MWr`), PCIe ordering guarantees that all preceding DMA payload and `CQE` writes reach memory before the interrupt fires.',
    howItWorks: [
      'During driver probe, `nvme.ko` creates one I/O `SQ`/`CQ` pair per CPU core (matching `blk-mq` hardware contexts) and programs each queue’s assigned entry in the SSD’s BAR-mapped MSI-X table with that core’s Local APIC address (`0xFEE0_xxxx`) and vector ID (`Create I/O CQ CDW11[31:16]`).',
      'After DMA-writing read data into host DRAM and posting the 16-byte `CQE` (with flipped `Phase Tag`) to `CQy`, the controller reads MSI-X table entry `y` and issues a 4-byte posted `MWr` TLP to that address.',
      'At the Root Complex, IOMMU Interrupt Remapping validates the device’s source `BDF`, translates the interrupt handle, and delivers the vector straight to the target CPU core’s Local APIC (or directly into a guest VM vCPU via Posted Interrupts).',
      'The target core invokes `nvme_irq()`, reaps all ready CQEs in a single loop, updates `CQyHDBL`, and returns—using optional NVMe Interrupt Coalescing (`Set Features 08h`, `THR`/`TIME`) to merge bursts into fewer interrupts.'
    ],
    formula: 'IRQ CPU Burn = (IOPS ÷ Coalesce_Batch) × t_ISR  |  At 1M IOPS & 1.2 µs ISR: batch = 1 burns 1.20 CPU cores; coalescing 16 CQEs per MSI-X drops burn to 0.075 cores (16× reduction)',
    example: 'In IOPath (`std-write` and `std-read`), `CQ1` is bound to `MSI-X vector 1`. After posting the 16 B CQE to `CQ1`, the SSD sends `MWr 0xFEE0_2000 ← 0x45`, waking CPU 6 with zero cross-core cache bouncing; Admin `CQ0` uses dedicated `MSI-X vector 0` for `AEN` telemetry notices. When three FDP writes finish together, interrupt coalescing folds all three CQEs behind a single `MSI-X vector 1` message.',
    whyItMatters: 'Per-core MSI-X affinity eliminates interrupt-routing spinlocks and cross-NUMA cache-line ping-pong, unlocking millions of IOPS across multi-socket hosts. Yet above ~500K–1M IOPS per core, even per-core interrupts consume excessive context-switch cycles—motivating NVMe Interrupt Coalescing, `io_uring` `IOPOLL`, or user-space `SPDK` polling.',
    levers: [
      'Pin 1:1 `CQ` → `MSI-X` vector → local NUMA CPU core (`smp_affinity` / managed IRQs)',
      'Tune NVMe Interrupt Coalescing (`FID 08h`: aggregation threshold + time) for throughput vs tail latency',
      'Switch ultra-low-latency paths to `io_uring` `IORING_SETUP_IOPOLL` or `SPDK` to bypass IRQs entirely',
      'Enable VT-d / AMD-Vi Posted Interrupts for zero-VMEXIT SR-IOV guest completions'
    ],
    related: ['sq-cq', 'cqe', 'bar0', 'blk-mq', 'io-uring', 'spdk']
  });

  /* -------------------------------------------------------------------
   * 10. MMU — Memory Management Unit (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'mmu',
    term: 'MMU',
    fullName: 'Memory Management Unit',
    aliases: ['Memory Management Unit'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    oneLine: 'Per-core CPU hardware translating every virtual memory address into a physical frame while enforcing privilege and read/write/execute protection.',
    bigPicture: 'Modern operating systems give every process the illusion of a private, flat, contiguous 48- or 57-bit virtual address space while safely multiplexing hundreds of isolated processes onto shared physical DRAM. The Memory Management Unit inside every CPU core enforces this contract in silicon on every instruction fetch and load/store: it consults the on-core TLB, walks OS-managed multi-level radix page tables in memory on a TLB miss, validates Ring 0/3 privilege and `RWX`/`NX` permissions, updates Accessed/Dirty bits, and raises a synchronous `#PF` (Page Fault) exception whenever software tries to touch an unmapped or forbidden page.',
    howItWorks: [
      'A core’s Load-Store or Fetch unit splits a 64-bit Virtual Address into multi-level radix indices (for 4-level x86-64: four 9-bit indices `PML4`, `PDPT`, `PD`, `PT` plus a 12-bit `4 KiB` page offset) and probes the L1 `iTLB`/`dTLB` in parallel with L1 cache set indexing.',
      'On an L1/L2 TLB miss, the MMU’s Hardware Page Table Walker (`PTW`) starts from the per-process root pointer (`CR3` on x86-64, `TTBR0/TTBR1` on ARM64) and performs up to 4 (or 5) dependent lookups—accelerated by internal paging-structure caches—to fetch the leaf Page Table Entry (`PTE`).',
      'The MMU checks permission bits (User/Supervisor, Read/Write, No-Execute `NX`/`XD`, `SMEP`/`SMAP`) against the current privilege level and operation type, atomically setting Accessed (`A`) and Dirty (`D`) flags.',
      'If the `PTE` is marked not-present or fails protection checks, the MMU traps into the OS kernel `#PF` handler for demand paging, copy-on-write, swap-in, or segmentation fault termination.'
    ],
    formula: 'EMAT = t_TLB + t_Data + Miss_Rate × (Walk_Levels × t_PTE)  |  4-level x86-64 (4×9 + 12 = 48-bit VA) addresses 256 TiB; 5-level (5×9 + 12 = 57-bit VA) addresses 128 PiB; nested VM EPT multiplies worst-case walk to (4+1)×(4+1)−1 = 24 accesses',
    example: 'On x86-64 (ArchStack `11-mmu-tlb`), loading VA `0x00007F9A_1234_5678` slices into `PML4 = 255`, `PDPT = 104`, `PD = 145`, `PT = 325`, and offset `0x678`. An L1 dTLB hit resolves physical frame `0x00000004_8A10_2000 + 0x678` in `1 cycle (~0.25 ns)`; a cold L2 STLB miss over DRAM costs `~140–240 ns` across 4 sequential lookups. Promoting the heap to `1 GiB` hugepages terminates the walk at `PDPT` (2 levels instead of 4), cutting translation stalls dramatically.',
    whyItMatters: 'The MMU makes virtual memory, demand paging, shared libraries, memory-mapped files (`mmap`), and container/VM isolation zero-effort for applications—but under terabyte-scale AI/graph heaps or nested virtualization (2D Extended Page Tables), page-walk latency and `#PF` storms can consume 15%–30% of total CPU cycles.',
    levers: [
      'Adopt `2 MiB` Transparent Huge Pages (`THP`) or explicit `1 GiB` `hugetlbfs` to shorten PTW depth',
      'Pre-fault (`MAP_POPULATE` / `mlock`) latency-critical buffers to avoid runtime `#PF` spikes',
      'Enable 5-level paging (`LA57`) only when workloads exceed 128 TiB user VA space',
      'Use `PCID` / `ASID` and hardware `EPT`/`NPT` hugepages to cut VM context-switch overhead'
    ],
    related: ['tlb', 'iommu', 'dram', 'sram', 'numa', 'o-direct']
  });

  /* -------------------------------------------------------------------
   * 11. TLB — Translation Lookaside Buffer (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'tlb',
    term: 'TLB',
    fullName: 'Translation Lookaside Buffer',
    aliases: ['Translation Lookaside Buffer'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    oneLine: 'Ultra-fast associative hardware cache inside each CPU core that memoizes recent virtual-to-physical page translations from the MMU.',
    bigPicture: 'Walking a 4- or 5-level radix page table in DRAM on every instruction fetch and data load would make every memory reference 5× slower. The Translation Lookaside Buffer prevents this catastrophe by placing small, single-cycle Content-Addressable Memory (`CAM`) arrays—split L1 Instruction TLB (`iTLB`) and Data TLB (`dTLB`) backed by a larger unified L2 Shared TLB (`STLB`)—directly inside the core pipeline. Because TLB entry count grows slowly while server memory has exploded to terabytes, `TLB Reach` (`Entries × Page Size`) is one of the sharpest scaling bottlenecks in modern databases, KV caches, and AI data loaders.',
    howItWorks: [
      'Every load, store, or fetch presents its Virtual Page Number (`VPN`) and active context tag (`PCID` on x86-64, `ASID` on ARM64) to the L1 `dTLB`/`iTLB` (typically 64–128 entries), resolving the Physical Frame Number (`PFN`) in 1 cycle (`~0.25 ns`) in parallel with L1 cache indexing.',
      'An L1 TLB miss probes the unified L2 `STLB` (typically 2,048–4,096 entries, ~7 cycles), which holds mixed `4 KiB`, `2 MiB`, and `1 GiB` page entries tagged across multiple processes so context switches avoid flushing hot translations.',
      'If the L2 `STLB` misses, the Hardware Page Table Walker traverses the OS radix tables in cache/DRAM (~140–240 ns on DDR5 miss) and installs the resulting `VPN → PFN` entry into both L2 and L1 TLBs.',
      'Whenever the OS unmaps, migrates, or alters permissions on a shared page (`munmap`, `mprotect`, compaction), it broadcasts Inter-Processor Interrupts (`TLB Shootdowns`) to invalidate stale entries across every CPU core running that address space.'
    ],
    formula: 'TLB Reach = STLB_Entries × Page_Size  |  2,048-entry L2 STLB: 4 KiB pages = 8 MiB reach; 2 MiB hugepages = 4 GiB reach; 1 GiB hugepages = 2 TiB reach (262,144× expansion)',
    example: 'In ArchStack (`11-mmu-tlb`), a 4,096-entry L2 STLB using standard `4 KiB` pages covers only `16 MiB` of memory at once. Traversing a `512 GB` sparse graph or embedding table randomly thrashes the STLB, spending `19%` of execution cycles stalled in 4-level page walks; remapping the arena with `1 GiB` hugepages expands coverage to `2 TiB` (for 2,048 entries) and collapses walks to 2 levels, slashing TLB-miss stalls from `19%` to `<1%`.',
    whyItMatters: 'Working sets in AI inference, vector search (HNSW/DiskANN), and in-memory databases routinely span hundreds of gigabytes—thousands of times larger than 4 KiB TLB reach. Unchecked TLB misses and cross-core TLB shootdown storms quietly degrade throughput and cause multi-microsecond tail-latency spikes even when data fits completely in RAM.',
    levers: [
      'Map large model weights, KV arenas, and index heaps with `2 MiB` or `1 GiB` hugepages',
      'Keep `PCID`/`ASID` active so container and syscall switches do not flush the entire TLB',
      'Batch `munmap` / page-reclaim operations to reduce multi-core TLB shootdown IPI storms',
      'Inspect `dTLB-load-misses` and `dtlb_load_misses.walk_active` in Linux `perf stat`'
    ],
    related: ['mmu', 'iotlb', 'sram', 'dram', 'numa', 'iommu']
  });

  /* -------------------------------------------------------------------
   * 12. SRAM — Static Random-Access Memory (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'sram',
    term: 'SRAM',
    fullName: 'Static Random-Access Memory',
    aliases: ['Static RAM', 'L1/L2/L3 cache'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'mem-pyramid',
    oneLine: 'Fast, low-latency 6-transistor on-die memory powering CPU L1/L2/L3 caches, GPU register files, shared-memory scratchpads, and controller buffers.',
    bigPicture: 'SRAM sits at the very apex of the memory hierarchy right beside compute ALUs and Tensor Cores. Because each bit is held by a bistable cross-coupled 6-transistor (`6T`) CMOS inverter latch rather than a leaky capacitor, SRAM requires zero refresh, supports non-destructive single-cycle reads, and integrates directly onto the logic die in the same FinFET/GAA process. The trade-off is extreme silicon area and leakage power—a 6T SRAM bit takes ~60×–100× more area than 1T1C DRAM and has hit a severe density scaling slowdown below 3 nm—capping on-chip SRAM to tens or hundreds of megabytes and making every byte precious.',
    howItWorks: [
      'Each `6T` SRAM cell stores a bit and its complement across two cross-coupled inverters gated by two access transistors wired to a wordline and differential bitlines (`BL` / `BL#`).',
      'On a read, asserting the wordline creates a tiny differential voltage swing across precharged bitlines that a fast latch sense amplifier resolves in sub-nanosecond time without destroying the stored state.',
      'In CPUs, hardware-managed SRAM hierarchies cascade from private L1 (`48–64 KiB`, ~1 ns) and L2 (`1–2 MiB`, ~4 ns) to a shared coherent L3 mesh (`256–512 MiB`, ~12–15 ns) using MESIF/MOESI directory protocols.',
      'In GPUs and storage base dies, software-managed SRAM—per-SM Register Files (`256 KiB/SM`), Shared Memory scratchpads (`228 KiB/SM`), SSD write-coalescing caches, and HBF Base Die Write Assembly Buffers (`WAB`)—lets kernels tile data explicitly for multi-terabyte-per-second reuse.'
    ],
    formula: 'GPU On-Chip SRAM = SMs × (RegFile + SharedMem) + L2  |  160 SMs × (256 KiB + 228 KiB) + 64 MiB L2 ≈ 140 MiB on-die SRAM delivering >25 TB/s aggregate bandwidth at ~1–5 ns',
    example: 'Running a `FlashAttention-3` forward kernel on a 160-SM AI GPU (ArchStack `12-gpu-internals`), hardware TMA copy engines stream `128×128` BF16 Query/Key/Value tiles from `8 TB/s` HBM3E into each SM’s `228 KiB` Shared Memory SRAM (`~25 TB/s` chip-wide) and `40 MiB` register file (`160 × 256 KiB`). Computing fused softmax entirely in on-die SRAM avoids materializing the quadratic `N × N` attention matrix in HBM, pushing arithmetic intensity above `260 FLOPs/byte`.',
    whyItMatters: 'Every generation of AI accelerators and CPUs scales compute FLOPS far faster than off-chip HBM or DDR5 bandwidth—meaning performance hinges on keeping hot operands resident in on-die SRAM. Because SRAM cell area barely shrinks at 3 nm and 2 nm, architects increasingly rely on 3D V-Cache stacking, kernel fusion (`FlashAttention`/`Triton`), and hardware cache stashing (`DDIO`).',
    levers: [
      'Fuse memory-bound operators (`FlashAttention`, `Triton` kernels) to keep tiles in GPU Shared Memory SRAM',
      'Size data structures and working sets to fit L2/L3 cache slices and align hot structs to `64 B` cache lines',
      'Use 3D-stacked L3 SRAM (`V-Cache`) for cache-sensitive latency workloads',
      'Avoid false sharing across cores modifying adjacent bytes in the same `64 B` SRAM line'
    ],
    related: ['dram', 'hbm', 'hbf', 'flash-attention', 'tlb', 'cmb']
  });

  /* -------------------------------------------------------------------
   * 13. DRAM — Dynamic Random-Access Memory (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'dram',
    term: 'DRAM',
    fullName: 'Dynamic Random-Access Memory',
    aliases: ['DDR5', 'DDR5 DRAM'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    diagram: 'mem-pyramid',
    oneLine: 'High-density byte-addressable volatile main memory storing each bit as charge in a 1-transistor-1-capacitor (1T1C) cell matrix.',
    bigPicture: 'DRAM forms the multi-terabyte byte-addressable backbone of servers and embedded storage controllers, bridging tiny sub-nanosecond on-chip SRAM and multi-microsecond non-volatile NAND flash. By shrinking each bit to a single access transistor and microscopic stacked capacitor (`1T1C`, ~15 femtofarads), DDR5 RDIMMs and multiplexed MRDIMMs deliver hundreds of gigabytes per module at roughly 1/20th the cost per bit of SRAM. In exchange, reads are destructive (requiring row sense-amp recharge), charge leaks away within `32 ms` (requiring periodic refresh), and off-package board traces limit per-channel bandwidth compared to 3D-stacked HBM.',
    howItWorks: [
      'Each DDR5 DIMM splits its 64-bit bus into two independent 32-bit (+8-bit sideband ECC) sub-channels with an on-DIMM `1.1 V` PMIC, Registering Clock Driver (`RCD`), and `On-Die ECC` inside every chip.',
      'On a closed-bank CPU L3 miss, the Integrated Memory Controller issues an `ACTIVATE` command to open an entire `1 KiB` row of `1T1C` cells, destructively charge-sharing them into the bank’s Sense Amplifiers (Row Buffer) over `tRCD` (`~14.3 ns`).',
      'A subsequent `READ` command selects the target column (`tCL ~14.3 ns`) and transfers a `64 B` cache line in one Burst-Length-16 (`BL16`) transaction across the 32-bit sub-channel, while the sense amps restore charge back into the cells before `PRECHARGE`.',
      'To counteract capacitor leakage every `32 ms` without stalling entire ranks, DDR5 uses Same-Bank Refresh (`REFsb`) across 8 Bank Groups (32 banks) so traffic continues uninterrupted on peer banks.'
    ],
    formula: 'Socket DDR5 Peak BW = Channels × (Data_Rate_MT/s × 8 B)  |  12-ch DDR5-6400 = 12 × 51.2 GB/s = 614.4 GB/s; 12-ch MRDIMM-8800 = 12 × 70.4 GB/s = 844.8 GB/s; SSD L2P DRAM ≈ 1 GiB per 1 TB raw flash',
    example: 'On a dual-rank `128 GB` DDR5-6400 RDIMM (`51.2 GB/s` per channel, ArchStack `14-dram-dimm`), an L3 miss hitting a closed bank incurs `tRCD = 14.3 ns` + `tCL = 14.3 ns` (`~45 ns` device time, `~78 ns` core load-to-use) to return a `64 B` `BL16` line on Sub-Channel A while Bank Group 4 executes `REFsb` concurrently. Inside an enterprise `15.36 TB` NVMe SSD, `16 GB` of embedded DRAM caches the full 4 KiB `L2P` mapping table so LBA lookups resolve in `~110 ns` before firing an ONFI NAND read.',
    whyItMatters: 'Host DRAM accounts for 30%–50% of modern server BOM cost and is frequently stranded when compute and memory ratios diverge across workloads—driving CXL 3.1 memory pooling. Inside NVMe SSDs, the 1:1,000 DRAM-to-NAND ratio for 4 KiB L2P tables makes `61–122 TB` drives require 64–128 GB of onboard DRAM unless coarser indirection units (IU) or HMB/CXL tiering are adopted.',
    levers: [
      'Populate all 12 memory channels symmetrically per socket to unlock full `614+ GB/s` bandwidth',
      'Upgrade to `MRDIMM-8800+` (`70.4 GB/s/ch`) for bandwidth-starved CPU inference and HPC',
      'Exploit row-buffer locality and bank-group interleaving to maximize open-page hits',
      'Offload cold capacity to `CXL.mem` pools or `O_DIRECT` flash to prevent page-cache bloat'
    ],
    related: ['sram', 'hbm', 'cxl', 'numa', 'l2p', 'hbf']
  });

  /* -------------------------------------------------------------------
   * 14. NUMA — Non-Uniform Memory Access (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'numa',
    term: 'NUMA',
    fullName: 'Non-Uniform Memory Access',
    aliases: ['Non-Uniform Memory Access'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    oneLine: 'Multi-socket and chiplet memory architecture where access latency and bandwidth depend on which processor node owns the target DRAM or PCIe device.',
    bigPicture: 'Scaling past a single CPU socket—or even across multiple chiplet quadrants inside one 192-core processor (`SNC` / `NPS4`)—makes uniform-latency shared memory physically impossible. Instead, each NUMA node owns its own local DDR5 channels and PCIe Root Complex lanes while maintaining hardware cache coherence with peer sockets across high-speed inter-socket links (`Intel UPI` / `AMD xGMI`). In 2026 data centers, CXL 3.1 Type-3 memory expanders extend this further by appearing to Linux as zero-CPU ("memory-only") NUMA nodes with distinct latency tiers.',
    howItWorks: [
      'At boot, ACPI `SRAT` (System Resource Affinity Table) and `SLIT` / `HMAT` tables inform the OS kernel which CPU cores, DRAM ranges, CXL expanders, and PCIe devices belong to each NUMA node and their relative hop distances.',
      'A thread accessing memory allocated on its local node traverses only the local die mesh and Integrated Memory Controller (~78–85 ns) at full local channel bandwidth.',
      'If a thread reads remote-socket DRAM—or submits NVMe I/O to an SSD physically wired to Socket 0 while running on Socket 1—every cache-line fetch and DMA TLP must cross the coherent `UPI`/`xGMI` interconnect, adding ~50–70 ns and burning inter-socket link capacity.',
      'Linux’s `EEVDF` scheduler, `blk-mq` queue affinity, and `NUMA balancing` (`AutoNUMA`) attempt to co-locate threads, memory pages, interrupts, and NVMe queues on the same node, while memory tiering demotes cold pages down to CXL NUMA nodes.'
    ],
    formula: 'Remote Penalty = t_Remote − t_Local  |  Local DDR5 ≈ 78–85 ns (1.0×); 1-hop UPI/xGMI Remote Socket ≈ 135–160 ns (~1.8×); CXL.mem Memory-Only NUMA Node ≈ 180–250 ns (~2.7×)',
    example: 'On a dual-socket server with 8 PCIe Gen5 x4 NVMe SSDs wired to Socket 0 (`118.4 GB/s` aggregate) and 8 wired to Socket 1, running a storage benchmark whose worker threads float across both sockets routes 50% of all `DMA` payload traffic and `MSI-X` interrupts across the inter-socket `xGMI` fabric—saturating coherent links and cutting aggregate IOPS by `~30%` while adding `+18 µs` to p99 read latency. Pinning each thread, its hugepage DMA pool, and its NVMe queues to the local PCIe Root Complex node via `numactl` restores full `118.4 GB/s` per socket.',
    whyItMatters: 'Ignoring NUMA topology is one of the most common causes of unexplained throughput plateaus and erratic p99 latency on multi-socket storage, database, and AI data-loader nodes. Worse, cross-socket PCIe P2P DMA (such as an SSD on Socket 0 talking to a GPU on Socket 1) often collapses to a fraction of switch-local GDS bandwidth.',
    levers: [
      'Pin worker threads, buffers, and `MSI-X` queues to the SSD/NIC’s local PCIe NUMA node (`numactl`)',
      'Tune BIOS Sub-NUMA Clustering (`NPS1` vs `NPS4` / `SNC`) for latency vs uniform bandwidth',
      'Use `interleave=all` for huge shared read-only tables exceeding one socket’s bandwidth',
      'Configure Linux memory tiering (`demotion_enabled`) to spill cold pages onto CXL NUMA nodes'
    ],
    related: ['dram', 'cxl', 'pcie', 'blk-mq', 'dma', 'tail-latency']
  });

  /* -------------------------------------------------------------------
   * 15. CXL — Compute Express Link (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'cxl',
    term: 'CXL',
    fullName: 'Compute Express Link',
    aliases: ['Compute Express Link', 'CXL 3.1', 'CXL.mem'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    diagram: 'cxl-pool',
    oneLine: 'Open cache-coherent interconnect over the PCIe physical layer unifying host CPUs, accelerators, and rack-pooled disaggregated memory.',
    bigPicture: 'Hyperscale servers chronically strand 25%–40% of installed DDR5 DRAM because memory slots are statically bolted to CPU sockets regardless of workload demand. Compute Express Link breaks that coupling by multiplexing three sub-protocols over PCIe 5.0/6.0 electrical lanes: `CXL.io` (PCIe-compatible discovery and DMA), `CXL.cache` (coherent device caching of host memory), and `CXL.mem` (direct CPU cache-line load/store access to remote device memory). CXL 3.1 rides the 64 GT/s PCIe 6.0 `256B FLIT` PHY and adds Port-Based Routing (`PBR`) switching, `Back-Invalidation` peer coherence, and Dynamic Capacity Devices (`DCD`) so racks share elastic multi-terabyte memory pools on demand.',
    howItWorks: [
      'The CXL `ARB/MUX` arbitrates `CXL.io`, `CXL.cache`, and `CXL.mem` transactions into shared `256B FLITs` over standard PCIe 6.0 PAM4 lanes, preserving low-latency `<250 ns` load-to-use paths.',
      'Devices classify into `Type 1` (SmartNICs/accelerators using `CXL.io` + `CXL.cache` without local memory), `Type 2` (GPUs/XPUs using all three protocols for coherent device HBM/DRAM sharing), and `Type 3` (Memory Expanders/Pools using `CXL.io` + `CXL.mem`).',
      'For `Type 3` expanders, the host CPU maps remote DDR5 (or flash-backed) capacity into the Host-Managed Device Memory (`HDM`) physical address range, exposing it as a zero-core NUMA node accessed with ordinary CPU `LOAD`/`STORE` instructions.',
      'Under CXL 3.1, a Fabric Manager communicates with a `PBR` switch and `DCD` controller to hot-add or reclaim fine-grained memory extents (e.g., `256 MiB` chunks) across multiple hosts while `Back-Invalidation` maintains cache coherence across shared read-mostly regions.'
    ],
    formula: 'CXL.mem Raw BW (PCIe 6.0 PHY) = Lanes × 8 GB/s (x8 = 64 GB/s, x16 = 128 GB/s)  |  Cluster DRAM Reclaimed = (Σ Host_Peak_RAM − Aggregate_Peak_RAM) ÷ Σ Host_Peak_RAM ≈ 25%–40%',
    example: 'In ArchStack (`05-cxl-pooling`), a 16-host cloud analytics cluster attaches to an `8 TB` CXL 3.1 Type-3 Memory Pool through a low-latency `PBR` CXL switch. When an in-memory graph database or warm KV-cache store on Host 4 surges from `512 GB` to `1.5 TB`, the Fabric Manager assigns `1 TB` of `DCD` extents in `<15 ms` without rebooting; Host 4 issues ordinary cache-line loads across `CXL.mem x8` (`64 GB/s`) at `~215 ns` unloaded latency while `Back-Invalidation` keeps shared feature tables coherent across peer nodes.',
    whyItMatters: 'CXL decouples memory capacity and bandwidth from CPU socket count—slashing fleet DRAM TCO by 25%–40%, expanding host memory per core for multi-terabyte RAG indices and warm LLM KV-cache spilling, and enabling coherent CPU-accelerator data sharing without explicit PCIe `cudaMemcpy` bounces.',
    levers: [
      'Expose CXL Type-3 pools as lower-tier NUMA nodes with Linux `AutoNUMA` page promotion/demotion',
      'Use `Weighted Interleave` (e.g., 75% local DDR5 / 25% CXL.mem) to combine aggregate bandwidth',
      'Deploy CXL 3.1 `DCD` extents (`256 MiB` granularity) to dynamically rebalance fleet memory',
      'Select Latency-Optimized `256B FLITs` on PCIe 6.0 links to shave ~15–20 ns off CXL.mem RTT'
    ],
    related: ['pcie', 'flit', 'dram', 'numa', 'hbf', 'kv-cache']
  });

  /* -------------------------------------------------------------------
   * 16. HBM — High Bandwidth Memory (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'hbm',
    term: 'HBM',
    fullName: 'High Bandwidth Memory',
    aliases: ['High Bandwidth Memory', 'HBM3E', 'HBM4'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    diagram: 'mem-pyramid',
    oneLine: '3D-stacked DRAM co-packaged beside AI accelerators on a 2.5D silicon interposer delivering multi-terabyte-per-second bandwidth over ultra-wide 1024- to 2048-bit buses.',
    bigPicture: 'AI GPUs and XPUs execute thousands of teraFLOPS of matrix math, immediately starving behind conventional 64-bit DDR5 channels. High Bandwidth Memory shatters that memory-bandwidth wall by thinning 8 to 16 DRAM core dies (~30 µm each), stacking them vertically with thousands of copper Through-Silicon Vias (`TSVs`) atop a custom Logic Base Die, and placing the stack millimeters from the compute silicon on a 2.5D silicon interposer (`CoWoS-S/L`). Instead of chasing extreme pin clocks across long PCB traces, HBM widens each stack to `1,024 bits` (`HBM3E`, 16 independent 64-bit pseudo-channels) or `2,048 bits` (`HBM4`, 32 channels), achieving `1.2–2.0+ TB/s` per stack at roughly one-third the energy per bit (`~3.5 pJ/bit`) of GDDR/DDR—at the cost of limited capacity (`36–64 GB/stack`) and steep packaging expense.',
    howItWorks: [
      'Inside the stack, 8-Hi, 12-Hi, or 16-Hi thinned `1T1C` DRAM dies are partitioned into `16` (`HBM3E`) or `32` (`HBM4`) independent pseudo-channels so dozens of bank accesses execute concurrently without contention.',
      'Vertical copper `TSV` pillars and fine-pitch micro-bumps (or direct Cu-Cu hybrid bonds) carry data, clocks, and power straight down through every die into the bottom custom foundry Logic Base Die.',
      'The Logic Base Die houses wide low-swing PHY drivers, on-die ECC, thermal sensors, spare TSV repair lanes, and—in `HBM4`—custom logic-process interfaces (4–12 nm) tightly matched to the host xPU.',
      'Microscopic sub-micron redistribution wires inside the 2.5D silicon interposer bridge `8,192` to `16,384` parallel traces across `<5 mm` directly into the GPU’s L2 cache partitions and memory controllers.'
    ],
    formula: 'Aggregate HBM BW = Stacks × (Bus_Width_bits ÷ 8) × Pin_Rate_Gbps  |  HBM3E (1,024b @ 9.6 Gbps) = 1.229 TB/s/stack (8 stacks = 9.83 TB/s); HBM4 (2,048b @ 8.0 Gbps) = 2.048 TB/s/stack',
    example: 'An 8-stack `12-Hi` HBM3E AI GPU (ArchStack `13-hbm-stack`) packages `288 GB` (`36 GB/stack`) over an `8,192-bit` interposer running at `9.6 Gbps/pin` for `9.83 TB/s` peak bandwidth at `~3.5 pJ/bit`. During single-stream autoregressive decode of a `70B` FP8 LLM (`70 GB` of weights read per token), compute is strictly memory-bandwidth bound: streaming `70 GB` across `128` pseudo-channels at ~85% efficiency (`~8.35 TB/s`) takes `~8.4 ms/token` (`~119 tok/s`).',
    whyItMatters: 'HBM bandwidth directly sets LLM token-generation speed (`TPOT`), while HBM capacity limits maximum batch size, context-window `KV-cache` length, and how many GPUs are required just to hold a trillion-parameter model. Because HBM costs >10× more per GB than flash and is shoreline-limited to ~6–8 stacks per package, heterogeneous pairing with `HBF` and `CXL` has become essential.',
    levers: [
      'Quantize weights and KV cache (`FP8` / `FP4` / `INT4`) to halve HBM reads per decoded token',
      'Increase inference batch size so weight reads amortize across many sequences (compute-bound regime)',
      'Use `PagedAttention` to eliminate HBM KV-cache fragmentation waste',
      'Tier frozen MoE weights and warm KV prefixes onto `HBF` or `CXL` while pinning hot decode state in HBM'
    ],
    related: ['hbf', 'tsv', 'dram', 'sram', 'kv-cache', 'decode']
  });

  /* -------------------------------------------------------------------
   * 17. HBF — High Bandwidth Flash (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'hbf',
    term: 'HBF',
    fullName: 'High Bandwidth Flash',
    aliases: ['High Bandwidth Flash', 'OCP HBF'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    diagram: 'mem-pyramid',
    oneLine: 'Near-compute 3D-stacked NAND memory tier (OCP HBF v0.7.0) delivering HBM-class multi-TB/s read bandwidth with 8×–16× HBM capacity for AI inference.',
    bigPicture: 'Frontier AI inference (trillion-parameter Mixture-of-Experts models, million-token KV caches, and massive RAG tables) hits a brutal Memory Wall: `HBM3E`/`HBM4` supplies 1.2–2.0 TB/s per stack but caps at 36–64 GB, while PCIe NVMe eSSDs deliver tens of terabytes at just 14–28 GB/s behind a block-storage stack. The `OCP HBF Architecture Specification v0.7.0` (SanDisk & SK hynix) creates a dedicated co-packaged middle tier by stacking 8-Hi or 16-Hi `CBA` (CMOS-Directly-Bonded-to-Array) 3D NAND dies via copper `TSVs` atop a custom CMOS `UCIe`/`AXI` Logic Base Die. Offering up to `512 GiB` (`550 GB` decimal) per stack—`8×–16×` HBM capacity in a matching footprint—and `0.4–3.07 TB/s` aggregate read bandwidth across `16` independent host channels, HBF embraces read-optimized flash physics (`~20–40 µs` `tR`, structured append writes) to store immutable model weights and warm KV prefixes right beside volatile HBM.',
    howItWorks: [
      'Up to `16-Hi` thinned `256 Gb` `CBA` 3D NAND core dies (bonded face-to-face onto fast peripheral sense-amp CMOS) connect via vertical `TSV` conduits down to the active Logic Base Die, exposing `64–128` parallel NAND planes (`Die → Plane → Block → 4 KiB Page`) with multi-plane Cache Read pipelining.',
      'The Logic Base Die links to the host xPU over open `UCIe` (3 OCP bandwidth grades, `0.4–3.07 TB/s`) using non-coherent `AXI-over-UCIe` across `16` independent host channels (`32 GiB/channel`) with configurable address interleaving; reads return completely out-of-order tagged by `AXI ARID/RID`, while writes coalesce inside Base Die SRAM Write Assembly Buffers (`WAB`) into flash-safe sequential zones.',
      'Eliminating a heavy SSD FTL, the Base Die runs an inline `LDPC ECC` pipeline returning explicit per-command status codes (`0x0` OK, `0x5` `CECC` warning, `0x4` `UECC` uncorrectable), tracks wear via `MAXPEC`/`AVGPEC` MMIO CSRs and per-block read-disturb counters, supports `Zone Remapping (0x08)`, and publishes a 1024-bit `REDCAP (0x0A)` failure bitmap at `MMIO 0x14C` (`0x14C–0x1CB`).',
      'To protect 3D NAND retention millimeters from a 1,000 W+ GPU, on-die thermal diodes drive a deterministic 4-stage Thermal Protection Ladder: `RTT` (recommended full speed) → `LTT` (Light Throttling pacing) → `STT` (Severe Throttling + pause `WAB` writes) → `CATTRIP` (assert hardware `CATTRIP` pin, deassert `AXI Ready`, and return command status `0x9`).'
    ],
    formula: 'Concurrency Required (Little’s Law) = Target_BW × tR  |  1.64 TB/s (16 ch × 102.4 GB/s) × 25 µs = 40.96 MB in flight = 10,000 × 4 KiB pages (625/ch); 16-Hi × 256 Gb CBA = 512 GiB/stack (8×–16× HBM capacity)',
    example: 'Serving a `1-trillion-parameter` FP8 MoE LLM (`1.0 TB` weights, SpecLab HBF v0.7.0 `H01`/`H04`/`H07`/`H08`) on one xPU co-packaging `4× HBM4` (`256 GB` for hot activations/decode KV) + `4× 16-Hi HBF` (`2.0 TB`, `6.0+ TB/s` aggregate) avoids buying 8 GPUs solely for HBM capacity. Each HBF channel retires a `4 KiB` page every `40 ns` (`102.4 GB/s/ch`). When a popular system-prompt zone trips `CECC` (`Status 0x5`) on Channel 6 (`AVGPEC = 412`, `MAXPEC = 1,280`), the host triggers `Zone Remapping (0x08)` before `UECC (0x4)` occurs, while permanent defects set bits in `MMIO 0x14C REDCAP`. Under thermal crosstalk, crossing `82 °C` (`LTT`) trims issue concurrency 25% (`1.6 → 1.2 TB/s`); hitting `92 °C` (`STT`) pauses `WAB` flushes; hitting `98 °C` (`CATTRIP`) asserts the `CATTRIP` pin, drops `AXI Ready`, and returns `Status 0x9`.',
    whyItMatters: 'HBF reshapes AI inference economics by separating high-capacity, read-dominant memory (model weights, sparse MoE experts, long-context KV prefix caches) from volatile high-churn scratchpads (HBM). Keeping 2–4 TB of multi-TB/s memory inside a single accelerator package cuts GPU count, power, and $/GB by up to 10× while delivering >50× the bandwidth of PCIe Gen5 NVMe SSDs.',
    levers: [
      'Pin immutable LLM weights, cold MoE experts, and warm KV prefixes in HBF; keep hot decode KV & activations in HBM',
      'Stripe weight tensors across all `16` independent AXI channels with deep prefetch queues (`>600` pages/ch) to hide `25 µs` `tR`',
      'Poll `CECC (0x5)`, per-block read counts, `MAXPEC`/`AVGPEC`, and `MMIO 0x14C REDCAP` for proactive `Zone Remapping (0x08)`',
      'Size cold-plate cooling to keep HBF inside `RTT`/`LTT` and prevent `STT`/`CATTRIP` (`Status 0x9`) retention hazards',
      'Batch KV evictions sequentially through Base Die `WAB` SRAM buffers to minimize P/E wear'
    ],
    related: ['hbm', 'ucie', 'tsv', 'nand-flash', 'moe', 'kv-cache']
  });

  /* -------------------------------------------------------------------
   * 18. UCIe — Universal Chiplet Interconnect Express (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'ucie',
    term: 'UCIe',
    fullName: 'Universal Chiplet Interconnect Express',
    aliases: ['Universal Chiplet Interconnect Express'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    oneLine: 'Open die-to-die (D2D) chiplet interconnect standard linking compute dies, I/O dies, and HBF stacks inside a single System-in-Package.',
    bigPicture: 'Monolithic silicon dies have hit the ~858 mm² photolithography reticle limit, making giant single-die CPUs and AI accelerators prohibitively low-yield and expensive. Universal Chiplet Interconnect Express solves this by creating an open, multi-vendor die-to-die fabric inside a System-in-Package (`SiP`)—letting architects mix leading-edge 2–3 nm compute chiplets, mature-node I/O dies, and 16-Hi `HBF` Logic Base Dies from different foundries on one package. Running over short millimeter-scale traces without long-reach SerDes equalization, UCIe achieves over 1 TB/s per millimeter of die edge at `<0.5 pJ/bit` and `<2 ns` transit latency.',
    howItWorks: [
      'The Physical Layer supports two package profiles: `Standard Package` (organic substrates, 100–130 µm bump pitch, 16-lane modules up to `25 mm` reach) and `Advanced Package` (2.5D silicon interposers/bridges like CoWoS/EMIB, 25–55 µm pitch, 64-lane modules `<2 mm` reach).',
      'The Die-to-Die (`D2D`) Adapter performs link training, parameter negotiation over a dedicated 800 MHz sideband bus, `CRC` error detection, and hardware flit-level retry to guarantee bit-error-free delivery.',
      'The Protocol Layer natively maps `PCIe`, `CXL` (`CXL.io`/`cache`/`mem`), or raw `Streaming` protocols—such as `AXI-over-UCIe` carrying 16 non-coherent memory channels and mirrored `MMIO` telemetry in `OCP HBF v0.7.0`.',
      'Dedicated power-delivery bump grids isolate noisy high-current memory rails from clean high-speed D2D signaling lanes while sideband signals propagate resets and hardware `CATTRIP` thermal alerts.'
    ],
    formula: 'Shoreline BW Density = (Lanes_per_mm × Rate_GT/s) ÷ 8  |  UCIe Advanced Pkg (32 GT/s, 64-lane modules, <2 mm): up to 1,317 GB/s per mm of die shoreline at <0.5 pJ/bit and <2 ns D2D latency (Standard organic: up to 224 GB/s/mm)',
    example: 'In SpecLab HBF v0.7.0 (`H03`), an AI inference SiP flanks 2 central compute chiplets with 4× HBM4 stacks on the north/south edges and 4× 16-Hi HBF stacks on the east/west edges across a silicon bridge. Each HBF Base Die attaches via UCIe Advanced-Package 64-lane modules at `32 GT/s`, delivering `1.5–3.07 TB/s` duplex shoreline bandwidth at `<0.45 pJ/bit` and `<2 ns` transit latency—leaving the `20–40 µs` 3D NAND array sense (`tR`) as the sole latency component.',
    whyItMatters: 'UCIe turns bespoke, vendor-locked multi-chip packaging into a composable ecosystem—decoupling compute scaling from I/O and memory process nodes. It directly enables high-core-count chiplet CPUs (CCDs + central I/O Die) and standardized xPU-to-HBF accelerator integration without custom SerDes silicon.',
    levers: [
      'Choose `Standard` organic packaging (`0.4–0.8 TB/s`, lower cost) vs `Advanced` 2.5D bridge (`1.5–3.07 TB/s`, max shoreline density)',
      'Map `Streaming AXI` for minimum-latency memory chiplets (`HBF`) vs `CXL` for coherent accelerator fabrics',
      'Route thermal `CATTRIP` and link-training telemetry on the dedicated UCIe Sideband channel',
      'Budget die perimeter ("beachfront") carefully across HBM, HBF, PCIe, and NVLink edges'
    ],
    related: ['hbf', 'tsv', 'pcie', 'cxl', 'hbm', 'flit']
  });

  /* -------------------------------------------------------------------
   * 19. TSV — Through-Silicon Via (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'tsv',
    term: 'TSV',
    fullName: 'Through-Silicon Via',
    aliases: ['Through-Silicon Via', 'Through-Silicon Vias', 'TSVs'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    oneLine: 'Microscopic vertical copper interconnect etched straight through thinned silicon dies to stack 3D HBM, HBF, and logic chiplets.',
    bigPicture: 'Traditional multi-die memory packages stack dies in a staircase and run millimeter-long gold wire bonds from the die perimeter down to the substrate—limiting I/O count to tens of pins and burning excessive capacitive energy at multi-gigabit speeds. Through-Silicon Vias eliminate perimeter bottlenecks by drilling thousands of vertical copper pillars (typically ~5 µm wide, 30–50 µm tall) directly through the silicon wafer bulk. Paired with fine-pitch micro-bumps or direct Cu-Cu hybrid bonding, TSVs turn 8-Hi to 16-Hi stacks of DRAM (`HBM`) or `CBA` 3D NAND (`HBF`) into compact 3D cubes with thousands of ultra-short, ultra-low-capacitance vertical data and power channels.',
    howItWorks: [
      'Deep reactive-ion etching (`DRIE`) carves microscopic vertical holes into each memory wafer, lines them with an insulating oxide barrier (`SiO₂`) and diffusion liner, and electroplates solid copper pillars inside.',
      'Backside wafer grinding thins each core die down to `~30–50 µm` to expose the copper TSV tips on the reverse face while keeping a 16-Hi stack within a ~720–775 µm package Z-height envelope.',
      'Dies are aligned with sub-micron precision and bonded vertically—either with solder micro-bumps plus non-conductive film (`TC-NCF`/`MR-MUF`) or bumpless direct copper-to-copper hybrid bonding—forming continuous vertical buses into the Logic Base Die.',
      'Because a single open or shorted TSV among thousands would ruin an entire 16-Hi stack, Base Die test logic includes redundant spare TSV repair lanes remapped via eFuses during post-bond test.'
    ],
    formula: 'Vertical Stack BW = Active_Data_TSVs × Per_TSV_Rate ÷ 8  |  HBM4: 2,048 data TSVs × 8.0 Gbps = 2.05 TB/s; 16-Hi HBF: 16 parallel vertical channel buses across ~50 µm die pitch at <1.0 pJ/bit',
    example: 'In a 16-Hi `512 GiB` OCP HBF stack (`16 × 256 Gb` CBA 3D NAND dies, SpecLab `H02`), vertical copper TSV columns route `16` independent internal channel buses, clocks, and isolated power rails straight down into the Logic Base Die across `~50 µm` per die instead of millimeter-long wire bonds—exposing `64–128` concurrently active NAND planes at `<1.0 pJ/bit` and `0.4–3.07 TB/s` across the three OCP bandwidth grades.',
    whyItMatters: 'TSVs are the physical enabler of the entire 3D memory revolution (HBM3E/HBM4, 3D HBF, and 3D V-Cache). However, stacking 12–16 active dies tightly creates fierce vertical thermal resistance and known-good-die (`KGD`) compound yield risk—making hybrid bonding, low-thermal-resistance underfill, and spare TSV repair critical to volume manufacturability.',
    levers: [
      'Transition from micro-bumps to direct Cu-Cu hybrid bonding for finer pitch and lower thermal resistance',
      'Allocate spare redundant TSV repair columns to protect 12-Hi / 16-Hi compound stack yield',
      'Partition dedicated thermal/power TSV arrays to spread heat from upper dies toward the cold plate',
      'Minimize TSV keep-out zones (`KOZ`) to manage mechanical copper-vs-silicon thermal stress'
    ],
    related: ['hbm', 'hbf', 'ucie', 'nand-die', 'thermal-throttling', 'ecc']
  });

  /* -------------------------------------------------------------------
   * 20. RDMA — Remote Direct Memory Access (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'rdma',
    term: 'RDMA',
    fullName: 'Remote Direct Memory Access',
    aliases: ['Remote Direct Memory Access', 'RoCEv2', 'InfiniBand'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    oneLine: 'Zero-copy, kernel-bypass networking mechanism letting an NIC read or write a remote server’s RAM or GPU HBM directly over the fabric.',
    bigPicture: 'Conventional TCP/IP sockets copy every packet across kernel sk_buff rings, execute heavy protocol state machines on host CPUs, and wake the remote OS scheduler—burning dozens of CPU cores and tens of microseconds at 400–800 GbE speeds. Remote Direct Memory Access offloads the entire reliable transport protocol into hardware NIC (`RNIC` / `HCA`) silicon. Once two peers exchange registered Memory Region keys (`rkey`), one-sided `RDMA WRITE` and `RDMA READ` operations stream gigabytes directly between local and remote memory—or directly between remote GPU HBM stacks via `GPUDirect RDMA`—with microsecond latency and near-zero host CPU overhead.',
    howItWorks: [
      'Applications register pinned memory buffers (`ibv_reg_mr`) with the RNIC, which installs `IOVA` page translations inside NIC hardware tables and returns local (`lkey`) and remote (`rkey`) protection keys.',
      'User-space code bypasses the OS kernel entirely by writing Work Queue Elements (`WQEs`) directly into mapped Queue Pairs (`SQ`/`RQ`) and ringing a PCIe `BAR` doorbell on the RNIC.',
      'The RNIC hardware segments data into network frames over either native lossless `InfiniBand` or UDP-encapsulated Ethernet (`RoCEv2` with `PFC` + `ECN`/`DCQCN` or `UEC` congestion control), handles hardware ACK/retransmit, and DMAs payloads directly into the target host’s registered address.',
      'For `GPUDirect RDMA`, the RNIC uses PCIe P2P DMA straight to/from GPU `BAR1` HBM pages, enabling `NCCL` All-Reduce gradients and `NVMe/RDMA` storage blocks to cross cluster fabrics with zero host DDR5 copies.'
    ],
    formula: 'One-Sided Transfer Time = t_Fabric_RTT (~2–3 µs) + (Payload_B ÷ Effective_BW)  |  256 MB gradient across 8 × 400 GbE RoCEv2 (400 GB/s wire, ~360 GB/s eff): 256 MB ÷ 360 GB/s ≈ 711 µs (~720 µs total) at 0% CPU copy',
    example: 'In ArchStack (`09-nic-dpu-fabric` & `21-nvme-of`), an 8-GPU training node uses eight `400 GbE` `RoCEv2` ports (`3.2 Tbps` scale-out) to fire GPUDirect `RDMA WRITE` operations moving `256 MB` gradient buckets directly from local HBM3E to remote HBM3E across spine switches in `~720 µs` with `0%` CPU copy overhead. Over `NVMe/RDMA` storage, a `128 KiB` remote read spends `1.8 µs` on the Command Capsule `SEND`, `52 µs` on target SSD P2P fetch, and `3.1 µs` on a `48 GB/s` one-sided `RDMA WRITE` (`~58 µs` end-to-end).',
    whyItMatters: 'RDMA is the lifeblood of scale-out AI training clusters (10,000–100,000+ GPUs running `NCCL`) and disaggregated `NVMe-oF` flash pools. On Ethernet (`RoCEv2`), however, misconfigured `ECN` marking thresholds or `PFC` pause-frame storms can cause catastrophic head-of-line congestion collapse across an entire spine fabric.',
    levers: [
      'Tune `ECN`/`DCQCN` thresholds carefully so congestion slows senders before `PFC` pause frames trigger',
      'Enable `GPUDirect RDMA` (same PCIe switch per GPU-NIC pair) to keep gradients out of host DDR5',
      'Adopt packet spraying / Adaptive Routing (`InfiniBand` / `UEC`) to avoid ECMP hash polarization',
      'Pre-register persistent Memory Regions (`MR`) to eliminate per-transfer registration latency'
    ],
    related: ['nvme-of', 'smartnic-dpu', 'nvlink', 'nccl', 'dma', 'sgl']
  });

  /* -------------------------------------------------------------------
   * 21. NVLink — Scale-Up GPU Fabric (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'nvlink',
    term: 'NVLink',
    fullName: 'NVLink (Scale-Up GPU Fabric)',
    aliases: ['NVSwitch', 'UALink', 'NVLink 5'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    oneLine: 'Ultra-high-bandwidth, low-latency coherent scale-up fabric fusing dozens of GPUs into one shared load/store memory domain inside a rack.',
    bigPicture: 'Frontier LLM training and MoE inference split individual matrix multiplications (`Tensor Parallelism`) and expert routing (`All-to-All`) across multiple GPUs on every transformer layer—requiring terabytes per second of sub-2-microsecond communication that PCIe and scale-out Ethernet cannot deliver. Scale-up fabrics—led by proprietary `NVLink 5` + `NVSwitch` backplanes and the open industry `UALink` standard—wire every GPU in a node or rack to a high-radix non-blocking crossbar so GPU Streaming Multiprocessors can execute direct `LOAD`/`STORE` and atomic instructions against peer GPUs’ HBM at `1.8 TB/s` bidirectional per GPU (~14× PCIe Gen5 x16).',
    howItWorks: [
      'Each GPU integrates high-density differential SerDes ports (18 bidirectional `100 GB/s` links in `NVLink 5`, totaling `1.8 TB/s` per GPU) wired over blind-mate copper cartridge backplanes directly into dedicated `NVSwitch` ASICs.',
      'The `NVSwitch` fabric provides full non-blocking any-to-any bisection bandwidth across 8-GPU trays up to 72-GPU liquid-cooled rack domains, routing cache-line-granularity load/store transactions in `<1.4 µs`.',
      'Hardware in-network collective engines (`SHARP` / multicast reduction) aggregate `All-Reduce` tensor sums directly inside switch silicon, halving wire traffic and freeing GPU Tensor Cores from reduction math.',
      'Across rack boundaries, scale-up `NVLink`/`UALink` hands off cleanly to scale-out `400G/800G` `RDMA` (`InfiniBand`/`RoCEv2`) networks orchestrated transparently by `NCCL` collective topologies.'
    ],
    formula: 'Scale-Up Domain Aggregate BW = GPUs × Per_GPU_Bi_BW  |  NVLink 5: 18 × 100 GB/s = 1.8 TB/s per GPU (900 GB/s uni) → 72-GPU NVSwitch rack = 129.6 TB/s (~14.3× PCIe Gen5 x16)',
    example: 'In ArchStack (`09-nic-dpu-fabric`), during 1,024-GPU LLM training, intra-rack `Tensor Parallelism` and `MoE` expert dispatch run over an `NVLink 5` / `NVSwitch` domain at `1.8 TB/s` bidirectional per GPU (`<1.4 µs` hop) using direct load/store and hardware multicast reductions—completing a `64 MB` layer All-Reduce in `~75 µs`, whereas pushing the same collective across PCIe Gen5 x16 (`63 GB/s` uni) would stall compute for `>1.1 ms`.',
    whyItMatters: 'The size of a coherent scale-up fabric domain dictates the maximum practical `Tensor Parallel` degree (`TP8` to `TP72`) and real-time MoE expert-parallel serving latency. Expanding scale-up reach from 8 GPUs on a board to 72+ GPUs across a rack is the primary driver behind liquid-cooled ORv3 copper backplanes and co-packaged optics.',
    levers: [
      'Confine latency-sensitive `Tensor Parallelism` and `MoE All-to-All` strictly inside the NVLink/UALink domain',
      'Place coarser `Data Parallelism` (`FSDP`) and `Pipeline Parallelism` across scale-out RDMA links',
      'Enable `NVLS` (`NVLink SHARP`) in `NCCL` to offload All-Reduce summation into switch silicon',
      'Size scale-up rack domain carefully against copper reach, power density (`120+ kW`), and blast radius'
    ],
    related: ['rdma', 'hbm', 'nccl', 'tensor-parallelism', 'moe', 'pcie']
  });

  /* -------------------------------------------------------------------
   * 22. GDS — GPUDirect Storage (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'gds',
    term: 'GDS',
    fullName: 'GPUDirect Storage',
    aliases: ['GPUDirect Storage', 'GPUDirect', 'cuFile'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    diagram: 'gds',
    oneLine: 'Direct PCIe peer-to-peer DMA data path moving storage blocks straight between NVMe SSDs (or NVMe-oF NICs) and GPU HBM without host DRAM bounce buffers.',
    bigPicture: 'Under traditional POSIX storage I/O, loading AI checkpoints or training datasets into a GPU forces a wasteful double copy: the NVMe SSD DMAs blocks into a host OS DDR5 bounce buffer, interrupts a CPU core, and triggers a second CUDA `host-to-device` copy back across PCIe—choking host DDR5 channels and burning dozens of CPU cores. GPUDirect Storage (`cuFile` + `nvidia-fs` / Linux `dma-buf` `P2PDMA`) removes host memory from the data plane completely. The GPU exposes its physical HBM frames through a resizable 64-bit PCIe `BAR1` window, and the NVMe driver programs those `BAR1` addresses straight into ordinary `PRP`/`SGL` descriptors so payload TLPs travel directly across the local PCIe switch from SSD to GPU.',
    howItWorks: [
      'An application calls `cuFileBufRegister()` and `cuFileRead()`/`cuFileWrite()`; the kernel shim (`nvidia-fs.ko`) invokes `nvidia_p2p_get_pages()` to pin target GPU HBM pages inside the GPU’s 64-bit prefetchable PCIe `BAR1` aperture so they cannot migrate mid-DMA.',
      'The PCIe P2P DMA layer verifies that the NVMe SSD and GPU sit under a common PCIe switch fabric (with PCIe `ACS` P2P Request Redirect disabled so packets do not detour up through the CPU Root Complex) and hands the GPU `BAR1` bus addresses to `nvme.ko`.',
      'Because PCIe unifies host RAM and device BARs in one 64-bit address space, `nvme.ko` builds a completely standard NVMe `Read (OPC 02h)` or `Write (OPC 01h)` SQE whose `PRP1`/`PRP List` point at GPU `BAR1`—no special NVMe opcode is needed.',
      'Tiny control traffic (~100 B: doorbell, SQE fetch, CQE, MSI-X) stays on the host CPU and DRAM, while multi-megabyte data TLPs flow directly SSD ↔ PCIe Switch ↔ GPU `BAR1` HBM at full switch line rate.'
    ],
    formula: 'Traditional BW = min(SSD_Agg, Host_DDR5_Copy_BW, RC_BW) vs GDS P2P BW = min(N_SSDs × BW_SSD, GPU_PCIe_BW)  |  8-GPU sled (32 SSDs): 392 GB/s GDS vs 78 GB/s bounce (5.0× speedup; 1.6 TB checkpoint: 20.5 s → 4.1 s)',
    example: 'In IOPath (`gds-read`) and ArchStack (`22-nvme-gpudirect-p2p`), `cuFileRead()` pins GPU `BAR1` range `0x0000_0280_4400_0000..3FFF` and places those four 4 KiB addresses into `PRP1` and a 3-entry `PRP List` of an ordinary `OPC 02h` NVMe Read. Scaled across an 8-GPU sled with 4 E3.S SSDs sharing each GPU’s local 144-lane PCIe switch, restoring a `1.6 TB` FP8 checkpoint jumps from `78 GB/s` (`20.5 s`, 48 CPU cores at 90%) to `392 GB/s` (`4.1 s`, `49 GB/s` per GPU, host CPU `<6%`).',
    whyItMatters: 'During large-scale LLM pretraining, checkpoint save/restore stalls burn tens of thousands of GPU-hours whenever a node fails, and multi-terabyte RAG/kv-offload pipelines bottleneck rapidly on host DDR5 channels. GDS restores near-wire-speed storage-to-HBM bandwidth while freeing host CPUs for preprocessing and orchestration.',
    levers: [
      'Co-locate each GPU with its local NVMe SSDs and NIC under the same PCIe Gen5/6 switch (balanced sled topology)',
      'Disable PCIe `ACS` P2P Request Redirect on switch downstream ports (on trusted bare-metal/dedicated AI sleds)',
      'Enable BIOS `Above-4G Decoding` & `Resizable BAR` so the entire GPU HBM is reachable via `BAR1`',
      'Use `O_DIRECT` + `cuFileBufRegister()` (or `KvikIO` / `Safetensors` GDS loaders) with ≥`128 KiB` aligned transfers'
    ],
    related: ['dma', 'bar0', 'pcie', 'hbm', 'prp', 'dcp']
  });

  /* -------------------------------------------------------------------
   * 23. SmartNIC / DPU — SmartNIC / Data Processing Unit (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'smartnic-dpu',
    term: 'SmartNIC / DPU',
    fullName: 'SmartNIC / Data Processing Unit',
    aliases: ['SmartNIC', 'DPU', 'Data Processing Unit'],
    exactOnly: true,
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    oneLine: 'Programmable PCIe network-and-storage offload card combining 400G/800G hardware accelerators with an isolated embedded ARM SoC.',
    bigPicture: 'Running software-defined networking (`OVS`), stateful firewalls, `IPsec`/`TLS 1.3` encryption, and disaggregated `NVMe-oF` storage virtualization on host x86 CPUs consumes up to 25%–35% of billable server cores ("the data center tax") and blurs the security boundary between cloud operator and bare-metal tenant. A Data Processing Unit (`DPU`, also called `IPU` or `SmartNIC`) moves the entire infrastructure plane onto a dedicated PCIe card combining 400G/800G PAM4 MAC/SerDes, hardware RDMA/crypto/switch pipelines, and an autonomous ARM Neoverse SoC—freeing host CPUs exclusively for tenant workloads while enforcing zero-trust hardware isolation.',
    howItWorks: [
      'Line-rate hardware pipelines execute packet classification, `VXLAN`/`GENEVE` encapsulation, `OVS` flow switching, `RoCEv2` RDMA transport, and inline `AES-GCM` `IPsec`/`MACsec`/`TLS 1.3` encryption at `400–800 Gbps` without touching host cores.',
      'The embedded ARM SoC runs the cloud provider’s trusted control plane (isolated from the host OS and tenant hypervisor), managing routing tables, telemetry, flow-rule programming, and security policies.',
      'For disaggregated storage (`SNAP` / `VirtIO-blk` / NVMe PCIe emulation), the DPU presents physical NVMe PCIe Functions (PFs/VFs) across the PCIe bus to an unmodified bare-metal host while translating every SQE on the fly into remote `NVMe/RDMA` or `NVMe/TCP` fabric operations.',
      'On AI clusters, the DPU pairs with local GPUs over PCIe P2P (`GPUDirect RDMA`) to stream multi-hundred-gigabit gradient exchanges and remote checkpoint reads straight to/from GPU HBM.'
    ],
    formula: 'Host Cores Reclaimed = Line_Rate_Gbps ÷ SW_Stack_Gbps_per_Core  |  Offloading 400 GbE OVS + IPsec/TLS + NVMe-oF storage emulation reclaims ~16–24 host CPU cores per server',
    example: 'In ArchStack (`09-nic-dpu-fabric` & `21-nvme-of`), a bare-metal cloud node connects via a dual-port `400 GbE` OCP NIC 3.0 DPU to a 4.6 PB disaggregated flash JBOF. The DPU’s NVMe emulation engine exposes remote `NVMe/RDMA` namespaces as standard local PCIe NVMe SSDs—so the tenant OS boots with stock `nvme.ko` drivers and sees `~58 µs` storage latency at `48 GB/s` per port while line-rate `MACsec`/`IPsec` and `OVS` switching run completely outside tenant visibility.',
    whyItMatters: 'DPUs enable true bare-metal cloud tenancy (zero provider agents running on the customer’s x86 CPU), slash infrastructure CPU tax by 20%+, and provide a unified silicon offload engine for 400G/800G AI networking, encryption, and disaggregated NVMe-oF storage.',
    levers: [
      'Offload `OVS` fast-path flows (`tc-flower` / hardware eSwitch) so exception packets rarely hit DPU ARM cores',
      'Enable hardware inline `IPsec`/`TLS`/`MACsec` and `CRC32C` to achieve encrypted 400G/800G line rate',
      'Use DPU hardware NVMe emulation (`SNAP` / `VirtIO`) for zero-driver bare-metal disaggregated boot',
      'Right-size DPU ARM memory and PCIe Gen5/6 x16 lane allocation to avoid becoming the new bottleneck'
    ],
    related: ['rdma', 'nvme-of', 'pcie', 'sriov', 'dma', 'bmc']
  });

  /* -------------------------------------------------------------------
   * 24. BMC — Baseboard Management Controller (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'bmc',
    term: 'BMC',
    fullName: 'Baseboard Management Controller',
    aliases: ['Baseboard Management Controller', 'OpenBMC'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    diagram: 'oob-mi',
    oneLine: 'Always-on out-of-band embedded ARM SoC that monitors, provisions, attests, and recovers a server independently of the host CPU and OS.',
    bigPicture: 'In hyperscale fleets of hundreds of thousands of nodes, operators cannot walk to a rack when a kernel panics, a GPU hangs PCIe, or a server refuses to boot. The Baseboard Management Controller—an autonomous embedded ARM SoC (such as Aspeed AST2600/AST2700) powered by standby voltage rails—runs an independent Linux stack (`OpenBMC`) connected to a dedicated management VLAN and exposes secure `DMTF Redfish` REST APIs. Standardized onto a modular plug-in card under `OCP DC-SCM 2.0`, the BMC continuously polls CPU/GPU temperatures, 48V VRM currents, and NVMe SSD health completely out-of-band over 2-wire `SMBus`/`I3C` sideband buses—even when host CPUs are powered off or hung.',
    howItWorks: [
      'Powered by standby rails before main host power rises, the BMC boots verified `OpenBMC` firmware (attested by the co-located `DC-SCM` Hardware Root of Trust), brings up its isolated 1 GbE management interface, and serves `HTTPS/JSON` `DMTF Redfish` endpoints.',
      'Through the 168-pin `DC-SCI` connector and `LTPI` LVDS tunnel, the BMC controls power-sequencer GPIOs, SPI flash muxes, fan/pump thermal PID loops, HTML5 `KVM-over-IP`, and Serial-over-LAN (`SOL`) console capture.',
      'For storage fleet health, the BMC talks directly to every SSD’s Management Endpoint over `SMBus`/`I3C` using `MCTP` (`Message Type 04h`, `CRC-32C` MIC) carrying `NVMe-MI 2.2` commands—pulling health status (`OPC 01h/02h`) and tunneled Admin logs (`LID C0h`/`C3h`) with zero PCIe TLPs.',
      'On a fatal host crash or thermal excursion, fleet orchestration sends a single authenticated Redfish POST to capture crash telemetry, power-cycle the sled, or update BIOS/SSD/NIC firmware without host OS cooperation.'
    ],
    formula: 'OOB Telemetry Link Budget: SMBus (400 kHz–1 MHz) ≈ 40–100 KB/s vs I3C (12.5 MHz) ≈ 1.2 MB/s in 64 B MCTP MTUs  |  Polling 512 B OCP LID C3h over 1 MHz SMBus takes ~8–12 ms with 0 PCIe TLPs & 0 host CPU cycles',
    example: 'In IOPath (`t10–t12`) and ArchStack (`07-bmc-ocp-dcscm`), while a host investigates a `112 ms` tail-latency outlier in-band, the `DC-SCM` BMC independently sends an `MCTP` `NVMe-MI 2.2` Health Poll (`OPC 01h`) and tunneled Admin `Get Log Page` (`NMIMT = 02b`, `64 B` MTU) over 2-wire `SMBus` to retrieve `LID C0h` (`Soft ECC = 1`) and `LID C3h` (`Read Bucket 3 = 1`) with zero PCIe traffic, publishing a Redfish alert. If a GPU PCIe fatal error hangs SSH completely, fleet automation posts `ComputerSystem.Reset` (`ForceRestart`) over Redfish and recovers the node in `48 s`.',
    whyItMatters: 'The BMC is the operational lifeline of lights-out data centers: without resilient out-of-band telemetry, power cycling, and zero-touch firmware recovery, fleet MTTR explodes and silent SSD/thermal failures turn into rack-wide outages. Because the BMC holds supreme physical authority over host power and flash buses, securing it with `DC-SCM` Root of Trust and zero-trust Redfish auth is paramount.',
    levers: [
      'Migrate OOB sideband from legacy `400 kHz SMBus` to `12.5 MHz I3C` for 10×+ faster telemetry & SPDM attestation',
      'Replace insecure legacy `IPMI` with mutual-TLS `DMTF Redfish` + `OpenBMC` on an isolated management VLAN',
      'Decouple BMC + RoT + TPM onto `OCP DC-SCM 2.0` cards to standardize security across server generations',
      'Avoid aggressive sub-second OOB polling intervals that saturate shared `SMBus` muxes across 24+ SSDs'
    ],
    related: ['dc-scm', 'nvme-mi', 'mctp', 'smbus-i3c', 'tpm', 'telemetry']
  });

  /* -------------------------------------------------------------------
   * 25. TPM — Trusted Platform Module (ai-hw)
   * ------------------------------------------------------------------- */
  add({
    id: 'tpm',
    term: 'TPM',
    fullName: 'Trusted Platform Module',
    aliases: ['TPM 2.0', 'Trusted Platform Module'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'ai-hw',
    oneLine: 'Tamper-resistant cryptographic co-processor that records immutable boot measurements in hardware PCRs to seal secrets and prove platform integrity.',
    bigPicture: 'Software alone cannot verify whether its own firmware, bootloader, or kernel was tampered with before startup—a compromised OS can simply lie about its own checksums. A discrete `TPM 2.0` chip (specified by the Trusted Computing Group and commonly mounted on the `OCP DC-SCM 2.0` card alongside a Hardware Root of Trust) anchors trust in isolated silicon. Holding an immutable factory-provisioned Endorsement Key (`EK`), a hardware True Random Number Generator (`TRNG`), and 24 append-only Platform Configuration Registers (`PCRs`), the TPM creates an unforgeable cryptographic ledger of every byte executed during boot and refuses to unseal disk or AI model-weight encryption keys if even one bit changes.',
    howItWorks: [
      'During `Measured Boot`, each stage (immutable boot ROM → UEFI firmware → option ROMs → GRUB bootloader → OS kernel & initramfs) hashes the next stage before executing it and sends a `TPM2_PCR_Extend` command over SPI/LPC/I2C.',
      'Hardware enforces a strictly one-way extend formula—`PCR_new = SHA-256(PCR_old || Digest)`—so no software (not even Ring 0 rootkit code) can overwrite or forge a PCR value without resetting the entire machine.',
      'For `Key Sealing`, secrets (such as LUKS disk unlock keys or TLS private keys) are encrypted inside the TPM tied to a specific PCR policy; the TPM releases the plaintext key only when live PCR values match the authorized golden state.',
      'For cloud `Remote Attestation`, an external Key Management Service (`KMS`) sends a fresh nonce and receives a `TPM2_Quote`—a bundle of PCR values signed inside the TPM with its Attestation Key—verifying the exact software stack before releasing sensitive workloads.'
    ],
    formula: 'One-Way PCR Extend: PCR[i]_new = SHA-256(PCR[i]_old || H(Component))  |  24 hardware PCRs (SHA-256/384): flipping 1 bit in UEFI, kernel, or command-line args changes the final PCR digest with probability 1 − 2⁻²⁵⁶',
    example: 'On an OCP bare-metal AI server (ArchStack `08-tcg-security`), the `DC-SCM` Hardware Root of Trust first verifies `64 MB` UEFI and `128 MB` OpenBMC SPI flash images against ECDSA-P384 keys in `190 ms` before releasing `CPU_RESET#`. UEFI and GRUB then extend firmware, kernel, and initramfs digests into `TPM 2.0` `PCRs 0–9`, while `SPDM 1.3` measures 8 GPUs and `TCG Opal 2.0` SSDs; only after the KMS validates the signed `TPM2_Quote` and Confidential Computing report does it release the decryption key for proprietary FP8 model weights.',
    whyItMatters: 'TPM 2.0 defeats persistent supply-chain firmware implants, evil-maid disk theft, and unauthorized kernel tampering across cloud fleets and edge servers. Combined with Hardware Root of Trust (`PFR`), `SPDM` device attestation, and `TCG Opal` self-encrypting drives, it forms the foundation of zero-trust infrastructure.',
    levers: [
      'Use `SHA-256` or `SHA-384` PCR banks (disable legacy `SHA-1`) for Measured Boot and remote quotes',
      'Bind `LUKS` / KMS key release to stable PCR policies (or signed PCR policies `TPM2_PolicyAuthorize` to survive benign kernel upgrades)',
      'Pair discrete `TPM 2.0` with `PFR` Hardware RoT (pre-boot SPI recovery) and `SPDM 1.3` (peripheral attestation)',
      'Protect the physical SPI/I2C TPM bus with parameter encryption (`TPM2` session encryption) against interposer sniffing'
    ],
    related: ['hardware-rot', 'spdm', 'tcg-opal', 'bmc', 'dc-scm', 'nvme-mi']
  });

  /* -------------------------------------------------------------------
   * 26. O_DIRECT — Direct I/O (classic)
   * ------------------------------------------------------------------- */
  add({
    id: 'o-direct',
    term: 'O_DIRECT',
    fullName: 'Direct I/O (Page-Cache Bypass Flag)',
    aliases: ['O_DIRECT', 'Direct I/O'],
    caseSensitive: true,
    domain: 'system',
    pillar: 'classic',
    oneLine: 'POSIX file-open flag bypassing the OS kernel page cache so storage DMA transfers bytes straight between user-space buffers and the NVMe SSD.',
    bigPicture: 'By default, Linux buffers every `read()` and `write()` through the kernel DRAM Page Cache, which accelerates repeated small file accesses but wreaks havoc on high-throughput databases, AI checkpoint writers, and shuffled multi-terabyte dataloaders: every byte is copied twice in DRAM (`SSD ↔ Page Cache ↔ User Buffer`), streaming datasets evict genuinely hot OS memory, and unpredictable background write-back flushes cause multi-millisecond latency cliffs. Opening a file with `O_DIRECT` cuts the page cache out of the path so the filesystem (`iomap`) maps file extents directly to LBAs and DMAs straight to/from pinned user-space buffers.',
    howItWorks: [
      'The application opens the target file with `O_DIRECT` and allocates buffers whose start address, file offset, and byte length are strictly aligned to the block device’s logical block size (typically `4 KiB`, or `512 B` if formatted 512e).',
      'On an `io_uring` `IORING_OP_READ`/`WRITE` or `pread()`/`pwrite()`, the VFS skips Page Cache lookup and hands the request to the filesystem’s direct-I/O path (`iomap`), which resolves the file extent to physical LBA sectors.',
      'The kernel pins the user-space virtual pages in RAM (`pin_user_pages`), builds a `bio` referencing those exact user pages, and submits it through `blk-mq` to `nvme.ko` for zero-copy `DMA` directly between the user buffer and the SSD.',
      'Once the NVMe completion (`CQE`) arrives—guaranteeing data reached the SSD’s power-loss-protected write buffer (or user RAM on read)—the kernel unpins the pages and posts completion without any CPU `memcpy`.'
    ],
    formula: 'Buffered DRAM Traffic = 2 × Payload (DMA + CPU memcpy) vs O_DIRECT = 1 × Payload (0 CPU copies)  |  Alignment Contract: (Buf_Addr % LBA_B == 0) ∧ (Offset % LBA_B == 0) ∧ (Len % LBA_B == 0), else EINVAL',
    example: 'In IOPath (`std-write` & `std-read`), PyTorch Distributed Checkpoint (`DCP`) opens shard files with `O_WRONLY | O_DIRECT` and submits `16 KiB` (`4 × 4 KiB`) writes via `io_uring` from a `4 KiB`-aligned, pinned `2 MiB` user hugepage (`VA 0x7F3A_2C40_0000`). The kernel skips the page cache completely, maps file offset `0x2_0040_0000` to namespace `LBA 0x40_2000`, and DMAs straight out of the user buffer—keeping `100+ GB` checkpoints from thrashing host DRAM or triggering unpredictable dirty-page writeback stalls.',
    whyItMatters: 'Databases (RocksDB, PostgreSQL/InnoDB), AI checkpoint engines (`DCP`), vector indices (`DiskANN`), and storage benchmarks (`fio`) rely on `O_DIRECT` to eliminate double buffering, avoid CPU copy burn at 15–100+ GB/s, and maintain deterministic p99 latency under their own application-level caches.',
    levers: [
      'Combine `O_DIRECT` with `io_uring` (high queue depth) since bypassing the page cache disables kernel read-ahead and write-behind',
      'Align buffer addresses (`posix_memalign`), offsets, and sizes strictly to `4 KiB` (`STATX_DIOALIGN`) to avoid `EINVAL`',
      'Pair with `2 MiB` hugepages and `IORING_REGISTER_BUFFERS` to avoid per-I/O `pin_user_pages` and `dma_map` overhead',
      'Keep buffered I/O (no `O_DIRECT`) for small, frequently re-read metadata files that benefit from DRAM caching'
    ],
    related: ['io-uring', 'blk-mq', 'dma', 'dram', 'dcp', 'tail-latency']
  });

})(typeof window !== 'undefined' ? window : globalThis);
