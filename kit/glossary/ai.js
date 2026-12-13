/* ==========================================================================
   Suite Glossary — AI Ecosystem, Training, Serving, Retrieval & Benchmarking
   Domain: 'ai' · Pillar: 'ai-stack' · 25 Full-Depth Entries
   Classic browser/Node IIFE · Zero ES modules · Zero raw markdown bold
   ========================================================================== */
(function (global) {
  'use strict';

  var G = global.SUITE_GLOSSARY_REG || (global.SUITE_GLOSSARY_REG = []);
  function add(entry) { G.push(entry); }

  /* ------------------------------------------------------------------------
     1. CUDA — Compute Unified Device Architecture
     ------------------------------------------------------------------------ */
  add({
    id: 'cuda',
    term: 'CUDA',
    fullName: 'Compute Unified Device Architecture',
    aliases: ['CUDA'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'NVIDIA’s Layer 2 parallel execution runtime, driver stack, and kernel programming model exposing GPU Streaming Multiprocessors, Tensor Cores, and HBM to AI frameworks.',
    bigPicture: 'In the 7-layer AI stack, `CUDA` anchors Layer 2 between Layer 1 silicon (`Hopper`, `Blackwell`, `Rubin`) and Layer 5–6 frameworks (`PyTorch`, `vLLM`). Rather than programming raw GPU hardware directly, AI workloads dispatch math through `CUDA` libraries (`cuBLAS`, `cuDNN`, `CUTLASS`, `Transformer Engine`) and custom kernels into thousands of warps executing in SIMT lockstep across Streaming Multiprocessors (`SM`s). Understanding `CUDA` execution—occupancy, shared SRAM tiling, warp divergence, and asynchronous `CUDA` streams—explains why identical model math can run 5× faster once fused and overlapped.',
    howItWorks: [
      'Host CPU submits asynchronous kernel launch descriptors and memory copies into one or more ordered `CUDA` streams (or replays a captured `CUDA Graph` to amortize CPU launch overhead).',
      'The GPU GigaThread engine schedules thread blocks (cooperative thread arrays) onto available `SM`s, grouping every 32 threads into a warp that issues instructions in lockstep.',
      'Kernels stage input tiles from high-latency `HBM` into on-chip L1/shared `SRAM` via asynchronous Tensor Memory Accelerator (`TMA`) engines, feeding `FP16`/`BF16`/`FP8`/`FP4` Tensor Core MMA pipelines.',
      'Hardware warp schedulers hide memory latency by instantaneously context-switching among dozens of resident warps per `SM` while independent streams overlap compute with `NCCL` and `DMA` transfers.'
    ],
    formula: 'Attainable TFLOPS = min(Peak Tensor TFLOPS, Arithmetic Intensity × Effective HBM BW); Ridge Point = Peak TFLOPS ÷ HBM BW',
    example: 'On a Blackwell-class GPU (`8.0 TB/s` HBM3E, `~2.2 PFLOPS` sustained FP8 Tensor Core throughput, ridge point `~275 FLOP/B`), launching a `4096 × 4096 × 4096` FP8 GEMM (`137.4 GFLOPs`) via `cuBLAS`/`CUTLASS` tiled in shared `SRAM` achieves `~680 FLOP/B` arithmetic intensity and finishes in `~62 µs`. By contrast, running six unfused elementwise kernels on a `64 MB` tensor incurs `6 × 5 µs = 30 µs` of host launch gaps plus `~768 MB` of redundant `HBM` traffic (`~96 µs`), burning over `2×` the wall time of a single fused `CUDA` kernel.',
    whyItMatters: 'Raw GPU datasheet FLOPS are unreachable unless kernels stay above the hardware Roofline ridge point and avoid CPU launch bubbles. Kernel fusion, `CUDA Graphs`, and Tensor Core precision recipes (`FP8`/`NVFP4`) routinely determine whether a frontier cluster achieves 55% or 22% Model FLOPs Utilization (`MFU`).',
    levers: [
      'Capture static decode and micro-batch loops with `CUDA Graphs` to eliminate `5–10 µs` per-kernel CPU launch latency.',
      'Use `Transformer Engine` (`FP8`/`NVFP4`/`MXFP4`) and `CUTLASS` epilogue fusion to double Tensor Core throughput while halving `HBM` traffic.',
      'Overlap `NCCL` collectives and `GPUDirect` I/O on dedicated non-blocking `CUDA` streams with priority scheduling.',
      'Profile warp stall reasons, shared-memory bank conflicts, and Tensor Core utilization with `Nsight Compute` and `Nsight Systems`.'
    ],
    related: ['triton', 'flash-attention', 'nccl', 'pytorch', 'hbm', 'sram']
  });

  /* ------------------------------------------------------------------------
     2. Triton — OpenAI Triton GPU Kernel Compiler
     ------------------------------------------------------------------------ */
  add({
    id: 'triton',
    term: 'Triton',
    fullName: 'OpenAI Triton GPU Kernel Compiler',
    aliases: ['OpenAI Triton', 'Triton'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'A Python-authored, block-level GPU kernel DSL and MLIR compiler that automates SRAM tiling, memory coalescing, and operator fusion without hand-writing CUDA C++ or PTX.',
    bigPicture: 'Writing peak-efficiency `CUDA` C++ kernels requires manually managing thread-level register allocation, shared-memory swizzling, and warp synchronization across every GPU generation. `OpenAI Triton` lifts kernel authoring to tile/block granularity—making it the primary code-generation backend for `torch.compile` (`TorchInductor`) and custom Layer 2 attention, normalization, and quantization kernels across both `CUDA` and `ROCm` accelerators.',
    howItWorks: [
      'Engineers write a `@triton.jit` kernel describing operations on 2D power-of-two blocks (`tl.load`, `tl.dot`, `tl.store`) rather than individual threads.',
      'The `Triton` compiler lowers Python AST to `Triton-IR` and `TritonGPU-IR` (`MLIR`), automatically computing coalesced `HBM` access patterns, shared `SRAM` layouts to avoid bank conflicts, and software-pipelined async loads (`num_stages`).',
      'The backend emits target-specific `PTX`/`CUBIN` (NVIDIA) or `AMDGCN` (AMD) machine code tuned for warp counts (`num_warps`) and Tensor Core MMA instructions.',
      'Autotuning decorators benchmark candidate block sizes `(BLOCK_M, BLOCK_N, BLOCK_K)` at first invocation and cache the fastest binary for each tensor shape.'
    ],
    formula: 'Memory-Bound Speedup ≈ HBM_Bytes_Unfused ÷ HBM_Bytes_Fused = (2 · K_ops · Size) ÷ (2 · Size) ≈ K_ops (ignoring launch gaps)',
    example: 'Fusing `RMSNorm + RoPE + SwiGLU` on a `[4096, 8192]` BF16 activation tensor (`67.1 MB`) via `torch.compile` and `Triton` eliminates three intermediate `HBM` read/write round-trips, cutting `HBM` traffic by `41%` (from `~671 MB` to `~396 MB`, matching AIStack A03). On an `8.0 TB/s` HBM3E GPU, execution time drops from `~99 µs` (including three `5 µs` kernel launch gaps) to `~50 µs`—nearly a `2×` kernel speedup from ~60 lines of portable Python.',
    whyItMatters: 'Modern transformers spend 25–45% of step time in memory-bandwidth-bound non-GEMM ops (norms, activations, quantization, KV-cache scatter/gather). `Triton` unlocks near-`CUTLASS` fusion speed in days instead of months and keeps `PyTorch` compiler graphs portable across GPU architectures.',
    levers: [
      'Tune `BLOCK_SIZE`, `num_warps`, and `num_stages` with `@triton.autotune` to balance register pressure against `HBM` latency hiding.',
      'Fuse elementwise epilogues (bias, dropout, `FP8` scaling, `SwiGLU`) directly into producer/consumer tiles so intermediates stay in registers and `SRAM`.',
      'Align tensor inner dimensions to 16-byte (`128-bit`) boundaries so `tl.load` compiles to vectorized coalesced `LDG.128` transactions.',
      'Use persistent kernels with L2-cache swizzled program IDs (`GROUP_SIZE_M`) to maximize L2 hit rates on large GEMMs.'
    ],
    related: ['cuda', 'pytorch', 'flash-attention', 'sram', 'hbm']
  });

  /* ------------------------------------------------------------------------
     3. FlashAttention — IO-Aware Fused Exact Attention
     ------------------------------------------------------------------------ */
  add({
    id: 'flash-attention',
    term: 'FlashAttention',
    fullName: 'IO-Aware Fused Exact Attention',
    aliases: ['FlashAttention', 'FlashInfer'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'An IO-aware fused GPU attention algorithm that tiles Q, K, and V in on-chip SRAM with online softmax, eliminating quadratic N² HBM materialization while preserving exact math.',
    bigPicture: 'Standard transformer self-attention computes `S = QKᵀ`, applies `softmax(S)`, and multiplies by `V` as separate kernels—writing an `O(N²)` attention matrix to `HBM` and reading it back twice. For long contexts (`32K–1M` tokens), `HBM` capacity and bandwidth collapse long before Tensor Cores saturate. `FlashAttention` (for dense pre-training and `Prefill`) and `FlashInfer` (specialized for ragged, block-paged `Decode` batches) fuse the entire sequence into a single SRAM-resident pass, turning attention from memory-bound to compute-bound.',
    howItWorks: [
      'Partition `Q`, `K`, and `V` along the sequence dimension into small tiles (`Br × d`, `Bc × d`) sized to fit completely inside each SM’s fast on-chip shared `SRAM` (`~164–228 KB`).',
      'Stream `K` and `V` tiles from `HBM` into `SRAM` using asynchronous `TMA` loads while keeping the current `Q` tile and output accumulator pinned in registers/SRAM.',
      'Compute partial `QKᵀ` scores on Tensor Cores and update exact `softmax` running row maxima (`m_i`) and normalization sums (`l_i`) online without ever writing `S` or `P` to `HBM`.',
      'Write only the final `O` tile (and compact `O(N)` log-sum-exp statistics for backward recomputation) back to `HBM`; `FlashInfer` adds indirection tables to gather non-contiguous `PagedAttention` KV blocks.'
    ],
    formula: 'Standard HBM IO = Θ(N·d + N²); FlashAttention HBM IO = Θ(N²·d² ÷ M_SRAM) with O(N) Peak Attention Memory',
    example: 'For a `32,768`-token prompt (`N = 32,768`), `32` attention heads, and head dimension `d = 128` in `BF16` (`2 B`), standard attention materializes a `32 × 32,768 × 32,768 × 2 B = 68.7 GB` score matrix in `HBM`—causing an instant OOM on a single GPU. `FlashAttention` tiles `128 × 128` blocks inside `~228 KB` per-SM `SRAM`, keeping only `268 MB` of `Q/K/V/O` in `HBM` (`>250×` less attention memory) and running `3–6×` faster by keeping `FP8`/`BF16` Tensor Cores saturated.',
    whyItMatters: 'Without `FlashAttention` and `FlashInfer`, `128K–1M` context windows, agentic coding prompts, and multi-document `RAG` would be physically impossible in GPU `HBM`. It is the foundational Layer 2 kernel behind both frontier pre-training (`PyTorch`) and low-latency serving (`vLLM`, `SGLang`).',
    levers: [
      'Enable causal masking block skipping so upper-triangular tiles are never loaded or multiplied (cutting FLOPs and IO by `~50%`).',
      'Use `FP8` attention (`FlashAttention-3`) with warp-group specialization and asynchronous `TMA` overlap on Hopper/Blackwell GPUs.',
      'Adopt `FlashInfer` with Split-K (`FlashDecoding`) during memory-bound `Decode` to parallelize single-query long-context KV scans across all `SM`s.',
      'Pair with Grouped-Query Attention (`GQA`) or Multi-Head Latent Attention (`MLA`) to shrink `K/V` tile loads per query head.'
    ],
    related: ['cuda', 'triton', 'paged-attention', 'kv-cache', 'sram', 'hbm']
  });

  /* ------------------------------------------------------------------------
     4. NCCL — NVIDIA Collective Communications Library
     ------------------------------------------------------------------------ */
  add({
    id: 'nccl',
    term: 'NCCL',
    fullName: 'NVIDIA Collective Communications Library',
    aliases: ['NCCL', 'RCCL', 'All-Reduce'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'Topology-aware multi-GPU collective communications library executing All-Reduce, ReduceScatter, AllGather, and AllToAll across NVLink scale-up and RDMA scale-out fabrics.',
    bigPicture: 'Distributed AI training and multi-GPU inference live or die by collective communication efficiency. `NCCL` (and AMD’s `RCCL` equivalent) discovers the exact PCIe, `NVLink`/`NVSwitch`, and `InfiniBand`/`RoCEv2` topology at startup, maps optimal ring, tree, or NVLS (`SHARP` in-network reduction) paths, and streams tensors directly between remote GPU `HBM` stacks via `GPUDirect RDMA` without touching host CPUs.',
    howItWorks: [
      'At communicator init, `NCCL` probes PCIe switches, `NVLink`/`NVSwitch` domains, and `RDMA` NIC affinity to build rail-aligned graphs matching each GPU to its nearest NIC.',
      'For each collective (`All-Reduce`, `AllGather`, `ReduceScatter`, `AllToAll`), `NCCL` chooses Ring (bandwidth-optimal for huge tensors), Double-Binary Tree (latency-optimal for small tensors across thousands of GPUs), or `NVSwitch` SHARP in-fabric reduction.',
      'Lightweight GPU proxy kernels copy chunks into FIFO channel buffers in `HBM` while `GPUDirect RDMA` NICs DMA packets straight out of GPU memory across 400G/800G fabrics.',
      'Collectives run on dedicated `CUDA` streams so `FSDP2`/`Megatron` overlaps communication with ongoing Tensor Core GEMMs.'
    ],
    formula: 'Ring All-Reduce Time = 2 · ((N − 1) ÷ N) · (Bytes ÷ Link_BW) + 2 · (N − 1) · Latency_hop; ReduceScatter/AllGather = ½ × All-Reduce',
    example: 'Running a `TP=8` `All-Reduce` on a `128 MB` BF16 activation tensor inside an `NVSwitch` rack (`1.8 TB/s` bidirectional = `900 GB/s` unidirectional per GPU, `<2 µs` latency) transfers `2 × (7/8) × 128 MB = 224 MB` effective volume per rank and finishes in `<180 µs` per layer (AIStack A07). Across racks over `800G` (`100 GB/s`) `RoCEv2` `RDMA`, an `FSDP` `1 GB` gradient `ReduceScatter` takes `~11 ms`—so misconfigured `RoCEv2` ECN thresholds can immediately inject a `9%` stall and drop cluster `MFU` from `54%` to `47%` (AIStack A06).',
    whyItMatters: 'At 1,000–32,000 GPU scale, a single straggler NIC, congested switch rail, or non-overlapped `All-Reduce` freezes every participating GPU simultaneously. `NCCL` efficiency directly governs scaling linearity, `MFU`, and multi-GPU `TPOT`.',
    levers: [
      'Align `TP` and `EP` groups strictly inside `NVLink`/`NVSwitch` scale-up domains while keeping `PP` and `FSDP` on scale-out `RDMA` rails.',
      'Enable `NVSwitch` SHARP (`NVLS`) and `InfiniBand` SHARP in-network reductions to halve fabric traffic on `All-Reduce`.',
      'Configure rail-optimized leaf-spine topologies with `Adaptive Routing` and properly tuned `RoCEv2` `ECN`/`PFC` thresholds to prevent incast tail stalls.',
      'Bucket small gradients (`25–100 MB` buckets) and use `CUDA` stream priorities so `NCCL` kernels never wait behind long GEMMs.'
    ],
    related: ['nvlink', 'rdma', 'fsdp', 'tensor-parallelism', 'moe', 'smartnic-dpu']
  });

  /* ------------------------------------------------------------------------
     5. PyTorch — Deep Learning Framework & Compiler
     ------------------------------------------------------------------------ */
  add({
    id: 'pytorch',
    term: 'PyTorch',
    fullName: 'PyTorch Deep Learning Framework & Compiler',
    aliases: ['PyTorch', 'torch.compile'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'The dominant Layer 5 AI authoring, autograd, and distributed training framework, pairing eager C++ (`libtorch`/`ATen`) ergonomics with `torch.compile` graph fusion and `FSDP2`/`DTensor` sharding.',
    bigPicture: '`PyTorch` bridges research iteration and petascale production across Layer 5 of the AI stack (and remains embedded under the hood of Layer 6 serving engines like `vLLM` and `SGLang` for model definitions and weight loaders). Historically constrained by Python interpreter dispatch overhead in eager mode, modern `PyTorch` (`2.x` + `TorchTitan`) uses `torch.compile` (`TorchDynamo` + `TorchInductor`) to trace Python bytecode into fused `Triton`/`CUDA` kernels and composable `DTensor` 4D parallelism without rewriting model code.',
    howItWorks: [
      'In eager mode, Python tensor operations dispatch through `ATen`/`libtorch` C++ bindings to Layer 2 `CUDA`/`cuBLAS`/`FlashAttention` kernels while `Autograd` builds a dynamic reverse-mode differentiation tape.',
      'When wrapped in `torch.compile`, `TorchDynamo` intercepts CPython bytecode frames to extract clean `FX` graphs without graph breaks, inserting fast guards for dynamic shapes.',
      '`AOTAutograd` traces both forward and backward graphs ahead of time and applies activation checkpointing and memory-planning passes.',
      '`TorchInductor` lowers fused operator subgraphs into custom `Triton` GPU kernels and optional `CUDA Graphs`, while `DTensor`/`FSDP2` injects `NCCL` collectives automatically.'
    ],
    formula: 'Step Wall Time = max(T_Python_CPU_dispatch, T_GPU_compute + T_exposed_comms); MFU = Model_FLOPs ÷ (Peak_HW_FLOPs × Step_Time)',
    example: 'Running an eager-mode `70B` `FSDP2` training step that dispatches `2,048` fine-grained Python `ATen` ops incurs `~8 µs/op = 16.4 ms` of host CPU dispatch overhead and leaves microsecond bubbles between kernels. Enabling `torch.compile` fuses `RMSNorm`, `RoPE`, and `SwiGLU` into `Triton` kernels while routing GEMMs to `Transformer Engine` `FP8` and attention to `FlashAttention` (AIStack A03), cutting `HBM` traffic by `41%`, collapsing CPU launch overhead below `1.5 ms`, and boosting sustained throughput `1.3–1.6×`.',
    whyItMatters: '`PyTorch` sets the velocity of model engineering while `torch.compile` closes the gap to hand-tuned C++ runtimes. Mismanaged graph breaks, host-device syncs (`.item()`), or naive dataloader staging can waste 20–40% of a multi-million-dollar GPU cluster.',
    levers: [
      'Eliminate `torch.compile` graph breaks and avoid synchronous CPU-GPU barriers (`.item()`, `.cpu()`, dynamic scalar prints) inside training loops.',
      'Compose `FSDP2` (`DTensor`), `Tensor Parallelism`, and selective activation checkpointing (`SAC`) via `TorchTitan` recipes.',
      'Enable pinned-memory `DataLoader` prefetching (`pin_memory=True`, `persistent_workers=True`) or `Ray Data` / `GDS` streaming to prevent input starvation.',
      'Export inference graphs cleanly via `AOTInductor` or optimizer-free `safetensors` for Layer 6 `vLLM`/`SGLang` serving.'
    ],
    related: ['cuda', 'triton', 'fsdp', 'dcp', 'vllm', 'lora']
  });

  /* ------------------------------------------------------------------------
     6. FSDP — Fully Sharded Data Parallel
     ------------------------------------------------------------------------ */
  add({
    id: 'fsdp',
    term: 'FSDP',
    fullName: 'Fully Sharded Data Parallel',
    aliases: ['FSDP', 'FSDP2', 'Fully Sharded Data Parallel'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'PyTorch’s ZeRO-3-equivalent data-parallel sharding engine that partitions model parameters, gradients, and optimizer states across all ranks and materializes layers just-in-time.',
    bigPicture: 'Standard Distributed Data Parallel (`DDP`) replicates the entire model and optimizer on every GPU—impossible when a `1.2T`-parameter model needs `~19.2 TB` of training state while each GPU holds only `192–288 GB` of `HBM3E`. `FSDP` (and per-parameter `DTensor`-based `FSDP2`) shards parameters, gradients, and `FP32` AdamW states evenly across data-parallel ranks, streaming layers in via `AllGather` right before compute and retiring gradients via `ReduceScatter` right after backward.',
    howItWorks: [
      'At initialization, `FSDP2` shards every weight tensor along dimension 0 (`DTensor`) across `N` ranks so each GPU permanently stores only `1/N` of parameters, gradients, and `FP32` AdamW moments.',
      'Before each transformer block’s forward pass, `FSDP` issues an asynchronous `NCCL` `AllGather` on a communication stream to materialize full `BF16`/`FP8` weights for that layer only, freeing them immediately after compute.',
      'During the backward pass, `FSDP` re-gathers weights (prefetching layer `L-1` while computing layer `L`), computes local gradients, and runs `ReduceScatter` so each rank receives the averaged gradient for its owned `1/N` shard.',
      'Each rank executes its local `FP32` AdamW step on its `1/N` slice in parallel—requiring zero extra weight broadcast before the next iteration.'
    ],
    formula: 'Per-GPU Static Memory ≈ (16 to 18 B × Params) ÷ N_FSDP + 2 × Largest_Layer_Bytes; Comm Volume/Step = 3 × Params × dtype_bytes',
    example: 'Pre-training a `1.2T`-parameter model (`~16 B/param = 19.2 TB` total static state) across `8,192` Blackwell GPUs with `TP=8 × PP=8 × FSDP=128` (AIStack A07) shrinks per-GPU sharded static state to `19.2 TB ÷ 8,192 ≈ 2.34 GB` inside `192–288 GB` `HBM3E`, leaving ample headroom for `16M`-token batch activations. Across racks, eight `800GbE` `RoCEv2` NICs per tray overlap `FSDP` `ReduceScatter` at `720 Gbps` per GPU via `GPUDirect RDMA` behind dense `FP8` Tensor Core GEMMs to sustain `45–58%` `MFU`.',
    whyItMatters: '`FSDP2` decouples model scale from single-GPU `HBM` capacity while keeping standard `PyTorch` code clean and composable with `TP`, `PP`, `torch.compile`, and `PyTorch DCP` reshardable checkpoints.',
    levers: [
      'Use `Hybrid Sharding` (`HSDP`) to shard within a node/pod and replicate across distant pods when inter-pod `RDMA` bandwidth is constrained.',
      'Enable backward prefetching (`BACKWARD_PRE`) and `FP8` all-gather casting so `AllGather`/`ReduceScatter` hide cleanly behind GEMMs.',
      'Keep `reshard_after_forward=True` (`ZeRO-3`) for memory-bound huge models, or `False` (`ZeRO-2` style) when `HBM` headroom allows cutting `1/3` of collective traffic.',
      'Tune micro-batch size and gradient accumulation so compute duration per layer exceeds the `RDMA` `AllGather + ReduceScatter` time.'
    ],
    related: ['pytorch', 'nccl', 'tensor-parallelism', 'pipeline-parallelism', 'dcp', 'rdma']
  });

  /* ------------------------------------------------------------------------
     7. Tensor Parallelism — Intra-Layer Matrix-Partitioned Parallelism
     ------------------------------------------------------------------------ */
  add({
    id: 'tensor-parallelism',
    term: 'Tensor Parallelism',
    fullName: 'Intra-Layer Matrix-Partitioned Parallelism',
    aliases: ['Tensor Parallelism', 'tensor parallelism', 'tensor-parallel'],
    exactOnly: true,
    caseSensitive: false,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'Intra-layer parallelism that slices individual attention heads and MLP weight matrices across GPUs within a high-bandwidth scale-up domain, synchronizing activations every layer.',
    bigPicture: 'When a single transformer layer’s weights or activations exceed one GPU’s `HBM`—or when low-latency serving requires cutting `TTFT`/`TPOT` by aggregating `HBM` bandwidth across 4–8 GPUs—`Tensor Parallelism` (`Megatron-LM` column/row linear partitioning) splits the matrix multiply itself across GPUs. Because every single transformer block requires blocking `All-Reduce` (or `ReduceScatter`/`AllGather`) synchronization along the critical path, `Tensor Parallelism` is tightly bound to `NVLink`/`NVSwitch`/`UALink` scale-up fabrics.',
    howItWorks: [
      'Partition attention projection heads (`Q, K, V`) and the first MLP linear layer column-wise across `TP` GPUs so each rank computes independent head/channel slices with zero communication.',
      'Partition the attention output projection (`W_O`) and second MLP projection row-wise so each rank computes a partial sum of the full hidden vector.',
      'Execute a synchronous `NCCL` `All-Reduce` (or `ReduceScatter` + `AllGather` when paired with Sequence Parallelism) across the `TP` group after both attention and MLP sub-blocks.',
      'During backward propagation, conjugate collectives run in reverse—overlapping with weight-gradient GEMMs where asynchronous `CUDA` streams allow.'
    ],
    formula: 'Per-Layer TP Comm Volume (Fwd + Bwd) ≈ 4 × (B · S · H · dtype_bytes) × 2 · ((TP − 1) ÷ TP); Latency Sensitive to Interconnect Hop Time',
    example: 'Sharding a transformer layer (`H = 16,384`, `B×S = 8,192` tokens, `BF16 = 2 B`, activation tensor `= 268 MB`) across `TP=8` inside a `1.8 TB/s` `NVLink 5` `NVSwitch` rack completes each collective in `<180 µs` (AIStack A07). Attempting `TP=8` across `800G` (`100 GB/s`) inter-node Ethernet instead would stretch every layer’s sync by `~9×` (`~1.6 ms` × 2 ops/layer), stalling Tensor Cores and collapsing both training `MFU` and serving `TPOT`.',
    whyItMatters: '`Tensor Parallelism` is the only parallelism dimension that reduces single-request inference latency (`TTFT` and `TPOT`) by pooling `HBM` bandwidth across GPUs, and in training it shrinks per-GPU activation memory inside each `NVLink` domain.',
    levers: [
      'Constrain `TP` degree strictly within a single `NVLink`/`NVSwitch`/`UALink` scale-up domain (`TP=2, 4, 8`; up to `16` only on `NVLink72` racks).',
      'Enable Sequence Parallelism (`SP`) to shard LayerNorm/RMSNorm and Dropout activations across `TP` ranks and replace `All-Reduce` with `ReduceScatter + AllGather`.',
      'Use `FP8` communication or fused `GEMM + ReduceScatter` (`cuBLAS`/`Triton` async TP) to overlap collective latency inside the matrix multiply.',
      'Prefer `Expert Parallelism` (`EP`) over high `TP` for sparse `MoE` layers to avoid replicating routing overhead.'
    ],
    related: ['nvlink', 'nccl', 'pipeline-parallelism', 'fsdp', 'hbm', 'prefill']
  });

  /* ------------------------------------------------------------------------
     8. Pipeline Parallelism — Inter-Layer Micro-Batch Stage Parallelism
     ------------------------------------------------------------------------ */
  add({
    id: 'pipeline-parallelism',
    term: 'Pipeline Parallelism',
    fullName: 'Inter-Layer Micro-Batch Stage Parallelism',
    aliases: ['Pipeline Parallelism', 'pipeline parallelism', 'pipeline-parallel'],
    exactOnly: true,
    caseSensitive: false,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'Inter-layer parallelism that assigns contiguous transformer layer stages to different GPU groups and streams micro-batches through them with tiny point-to-point activation transfers.',
    bigPicture: 'Once `Tensor Parallelism` fills a single `NVLink` domain (`TP=8`), scaling a `1T+` model across racks requires partitioning layers without paying `All-Reduce` costs on every block. `Pipeline Parallelism` splits a model’s depth (e.g., 128 layers across `PP=8` stages of 16 layers each) so adjacent stages exchange only boundary activation tensors point-to-point over `RDMA`—trading ultra-low network bandwidth for pipeline fill/drain idle bubbles that advanced schedules (`1F1B`, Interleaved, `DualPipe`) work aggressively to hide.',
    howItWorks: [
      'Partition the model’s `L` transformer layers into `PP` stages (or `v × PP` smaller virtual stages under interleaved scheduling) mapped across separate GPU trays or racks.',
      'Split each global training batch into `M` smaller micro-batches (`M ≫ PP`) and inject them sequentially into Stage 0.',
      'In `1F1B` (One-Forward-One-Backward) steady state, each stage alternates one forward pass and one backward pass, freeing activation memory early instead of buffering all `M` micro-batches.',
      'Boundary stages exchange compact activation and gradient tensors via asynchronous `NCCL` `Send`/`Recv` over `400G`/`800G` `RDMA`, while bidirectional `DualPipe` overlaps forward/backward waves from both ends simultaneously.'
    ],
    formula: '1F1B Bubble Fraction = (PP − 1) ÷ (M + PP − 1); Interleaved (`v` virtual stages) Bubble ≈ (PP − 1) ÷ (v · M + PP − 1)',
    example: 'On an `8,192`-GPU cluster running `TP=8 × PP=8 × FSDP=128` for a `128`-layer `1.2T` model (AIStack A07), each `PP` stage owns `16` layers and sends only a `~32–64 MB` activation boundary across `800G` (`100 GB/s`) `RoCEv2` `RDMA` (`~0.5 ms` transfer). With `M = 64` micro-batches under standard `1F1B`, the pipeline bubble is `7 ÷ (64 + 7) = 9.9%`; adopting `v = 4` interleaved virtual stages or `DualPipe` compresses the bubble below `2.7%` while keeping inter-rack communication bandwidth orders of magnitude lower than `Tensor Parallelism`.',
    whyItMatters: '`Pipeline Parallelism` lets frontier clusters scale across hundreds of racks over cost-effective `RDMA` networks while slashing per-GPU model memory linearly with `PP`—provided micro-batch depth and stage layer balance eliminate straggler bubbles.',
    levers: [
      'Keep micro-batch count `M ≥ 4 × PP` and enable interleaved `1F1B` or bidirectional `DualPipe` scheduling to push bubbles under `3%`.',
      'Balance embedding, output-vocabulary (`LM head`), and loss computation layers carefully so Stage 0 and Stage `PP-1` never become memory or time bottlenecks.',
      'Use `ZeroBubble` scheduling to separate weight-gradient (`W`) GEMMs from activation-gradient (`B`) GEMMs and backfill idle pipeline slots.',
      'Avoid `Pipeline Parallelism` for latency-sensitive single-request serving unless memory capacity strictly forces multi-node sharding, as `PP` increases `TTFT` and `TPOT`.'
    ],
    related: ['tensor-parallelism', 'fsdp', 'nccl', 'rdma', 'pytorch', 'hbm']
  });

  /* ------------------------------------------------------------------------
     9. MoE — Mixture of Experts
     ------------------------------------------------------------------------ */
  add({
    id: 'moe',
    term: 'MoE',
    fullName: 'Mixture of Experts Sparse Transformer Architecture',
    aliases: ['MoE', 'Mixture of Experts'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'A sparse neural architecture that replaces each dense MLP with dozens to hundreds of specialized expert sub-networks, activating only Top-K experts per token to decouple model capacity from FLOPs.',
    bigPicture: 'Dense transformers scale compute and memory bandwidth linearly with total parameter count, making trillion-parameter serving prohibitively slow and expensive. `Mixture of Experts` (`MoE`) decouples knowledge capacity (`total parameters`, e.g., `671B`) from per-token compute (`active parameters`, e.g., `37B`) using a learned router per layer—shifting the primary hardware pressure from Tensor Core FLOPs to massive weight capacity (`HBM3E` / `3D HBF`), high-radix `AllToAll` token dispatch (`NVLink`), and load-balanced expert placement.',
    howItWorks: [
      'For every incoming token representation, a lightweight gating network computes routing logits across all `E` experts and selects the `Top-K` (typically `K = 2` to `8`) highest-scoring experts plus optional always-on shared experts.',
      'In multi-GPU Expert Parallelism (`EP`), an `NCCL`/`NVSHMEM` `AllToAll` dispatch collective routes each token’s hidden vector to the GPU owning its chosen expert weights.',
      'Each GPU executes grouped `FP8`/`FP4` GEMMs (`CUTLASS` / `Triton` Grouped GEMM) across its local experts on the batch of routed tokens.',
      'A second `AllToAll` combine collective returns expert outputs to each token’s originating GPU and sums them weighted by router probabilities.'
    ],
    formula: 'Active FLOPs/Token ≈ 2 × Params_active; Weight Capacity = Params_total × dtype_bytes; Expert Load Imbalance Factor = Max_Tokens_per_Expert ÷ Avg_Tokens',
    example: 'Serving a `671B`-parameter `FP8` `MoE` reasoning model (`37B` active parameters per token, `671 GB` total weights) on a `16`-GPU `EP=16` Decode pool at batch size `128` (AIStack A08) streams only `~42 GB` of active experts + `PagedAttention` KV blocks per GPU across `8.0 TB/s` `HBM3E` in `5.8 ms`, plus `1.4 ms` of `NVLink` `AllToAll` dispatch—sustaining `138 tok/s` per user (`7.2 ms TPOT`) at ~1/18th the compute cost of an equally large dense model, while cold experts can tier onto on-package `3D HBF`.',
    whyItMatters: '`MoE` powers nearly every modern frontier model because it multiplies parameter knowledge per FLOP by 5–18×, but it exposes sharp hardware trade-offs: massive memory footprint per node, bursty `AllToAll` communication, and straggler slowdowns when hot experts receive skewed traffic.',
    levers: [
      'Place `Expert Parallelism` (`EP`) groups inside high-bandwidth `NVLink`/`NVSwitch` domains (`NVLink72`) or use `DeepEP`/`NVSHMEM` fused kernels to keep `AllToAll` below `1.5 ms`.',
      'Use auxiliary-loss-free router bias updates during training and redundant hot-expert replication during serving to eliminate expert stragglers.',
      'Increase decode continuous batch size so every local expert receives enough tokens per step to convert memory-bound `GEMV` into Tensor-Core-efficient Grouped `GEMM`.',
      'Offload read-mostly cold `MoE` expert weights to on-package `3D HBF` (`1.6+ TB/s`) or `FP4`/`NVFP4` quantization to shrink GPU count per replica.'
    ],
    related: ['nccl', 'nvlink', 'hbm', 'hbf', 'decode', 'vllm']
  });

  /* ------------------------------------------------------------------------
     10. DCP — PyTorch Distributed Checkpoint
     ------------------------------------------------------------------------ */
  add({
    id: 'dcp',
    term: 'DCP',
    fullName: 'PyTorch Distributed Checkpoint',
    aliases: ['PyTorch DCP', 'Distributed Checkpoint', 'DCP', 'Orbax'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'Sharded, reshardable asynchronous checkpointing engines (`PyTorch DCP`, Google `Orbax`) that snapshot multi-terabyte distributed training state from HBM to pinned host DRAM in ~0.5–1.5 s.',
    bigPicture: 'On a `10,000–32,000` GPU cluster, a GPU, `HBM` stack, or optical transceiver fails every `3–6 hours`. Without frequent checkpoints, hours of multi-million-dollar compute vanish; yet naive synchronous checkpointing halts all GPUs for minutes while draining `16–24 TB` of weights and `FP32` AdamW optimizer states to parallel storage. `PyTorch DCP` and `Google Orbax` anchor Layer 4 persistence (AIStack A04, A12) by splitting saves into a sub-second `HBM`-to-pinned-`DRAM` barrier followed by asynchronous `NVMe`/`RDMA` background drain—and automatically resharding tensors if the job restarts on a different GPU topology.',
    howItWorks: [
      'Every rank snapshots its unique `FSDP2`/`Megatron` tensor shards via asynchronous `DMA` from GPU `HBM` into pinned host `DRAM` (Stage 1), pausing cluster training for just `~0.5–1.5 seconds`.',
      'GPUs immediately resume `CUDA` + `NCCL` training steps while background CPU/I/O threads serialize per-rank sharded files to local `NVMe` burst SSDs and parallel storage (`Lustre`, `WEKA`, `VAST`, `GPFS`, `S3`/`GCS`).',
      'A compact global metadata manifest maps logical tensor coordinates to physical shard offsets, ensuring atomic commit only after every rank completes persistence.',
      'On fault recovery or elasticity scaling (e.g., resuming a `4,096`-GPU job on `3,840` healthy GPUs), `DCP`/`Orbax` plans a distributed read schedule that re-shards tensors on load without offline conversion.'
    ],
    formula: 'GPU Stall_async = Per-Node_Shard_Bytes ÷ Host_PCIe_C2C_BW; Checkpoint Goodput Overhead = GPU_Stall_async ÷ Checkpoint_Interval',
    example: 'On a `16,384`-GPU multimodal run (`4.2 h` cluster `MTBF`, AIStack A12), `PyTorch DCP` checkpoints `24 TB` of unique sharded state every `15 minutes` (`192 GB` per 8-GPU node). Stage 1 DMAs across eight `PCIe Gen6 x16` links (`~420 GB/s/node`) in `460 ms` (`~1.4 s` on Gen5 for `16 TB` across `4,096` GPUs in AIStack A04), while Stage 2 drains asynchronously through local `FDP`-enabled `NVMe` E3.S burst drives to `NVMe-oF` storage over `19–22 s`—slashing checkpoint waste from `14%` of wall time down to `0.05%`.',
    whyItMatters: 'Checkpointing is the #1 bridge between compute clusters and enterprise storage. Poorly tuned storage turns 15-minute snapshots into synchronized terabyte write storms that trigger SSD garbage-collection cliffs and destroy training goodput.',
    levers: [
      'Always enable two-stage asynchronous staging (`async_save`) into pinned host `DRAM` (and optional peer-node RAM replicas) to keep GPU pauses under `1.5 s`.',
      'Route burst checkpoint writes onto dedicated `NVMe` `FDP` Reclaim Unit Handles (`RUH`) on `PLP`-protected drives so write amplification stays near `1.0`.',
      'Use `GPUDirect Storage` (`GDS`) or local `NVMe` burst buffers for fast rank-level restore after node replacement.',
      'Validate parallel filesystem write ceilings ahead of training using `MLPerf Storage v3.0` checkpoint workloads.'
    ],
    related: ['fsdp', 'safetensors', 'dram', 'fdp', 'nvme-of', 'plp']
  });

  /* ------------------------------------------------------------------------
     11. safetensors — Zero-Copy Safe Weight Format
     ------------------------------------------------------------------------ */
  add({
    id: 'safetensors',
    term: 'safetensors',
    fullName: 'Zero-Copy Safe Tensor Serialization Format',
    aliases: ['safetensors'],
    caseSensitive: false,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'A minimalist, header-indexed binary tensor format enabling zero-copy `mmap` / `GDS` loading and eliminating Python `pickle` arbitrary-code-execution risks when shipping serving weights.',
    bigPicture: 'Training checkpoints (`PyTorch DCP`/`Orbax`) carry `4–6×` extra weight in `FP32` master parameters and AdamW optimizer moments, while legacy `.pt`/`.bin` files rely on Python `pickle`, which executes arbitrary code on load and forces slow full-file CPU deserialization copies. In Phase 4 of the AI lifecycle (AIStack A02, A04), teams strip optimizer states, quantize weights to `FP8`/`NVFP4`/`INT4`, and publish immutable `safetensors` shards to `HF Hub` or `MLflow` as the standard serving handoff artifact for `vLLM`, `SGLang`, and `TensorRT-LLM`.',
    howItWorks: [
      'Each `.safetensors` file begins with an 8-byte unsigned length prefix followed by a strictly validated UTF-8 JSON header listing every tensor’s name, `dtype`, shape, and exact `[start, end]` byte offsets.',
      'Immediately after the header sit raw, contiguous, page-aligned binary tensor buffers with zero embedded executable code or nested object graphs.',
      'Serving engines open shards with `mmap` (or `O_DIRECT` + `GPUDirect Storage`), letting the OS/DMA engine page only the specific tensor slices assigned to each `TP`/`PP` rank directly into `HBM` without duplicating the full file in host `DRAM`.',
      'Large models split cleanly into multi-gigabyte shards (`model-00001-of-000xx.safetensors`) accompanied by a JSON index for parallel multi-threaded `NVMe` reads.'
    ],
    formula: 'Serving Artifact Size = Params × Quant_Bytes (e.g., 1 B for FP8, 0.5 B for FP4) — 4× to 32× smaller than 16 B/param training checkpoints',
    example: 'Exporting a `700B` model from Phase 2/3 training drops `~10.5 TB` of `FP32` master copies and AdamW optimizer states, quantizes to `FP8` (`1 B/param`), and writes `700 GB` of sharded `safetensors` to `MLflow`/`HF Hub` (AIStack A04). On pod autoscaling, an 8-GPU `vLLM` node reads `87.5 GB/GPU` directly from local `60 GB/s` `NVMe` RAID-0 via zero-copy `mmap`/`GDS` in `~12 seconds`—preventing host `DRAM` OOM spikes and cutting cold-start autoscaling time by `3–5×` versus `pickle` loading.',
    whyItMatters: 'Fast, secure, lazy-slicable weight loading directly controls inference pod cold-start latency during autoscaling and protects enterprise clusters from supply-chain code execution when pulling third-party checkpoints.',
    levers: [
      'Pre-shard and align `safetensors` across `NVMe` / `NVMe-oF` high-throughput tiers so all `TP` ranks read their exact weight slices in parallel.',
      'Combine `safetensors` with `GPUDirect Storage` (`cuFile`) or `fastsafetensors` (`O_DIRECT` + pinned DMA) to bypass Linux page-cache thrashing during container startup.',
      'Strip all optimizer states and quantize to `FP8`/`NVFP4`/`AWQ` before registry publication to cut storage egress and `HBM` load time by `2–4×`.',
      'Verify SHA-256 shard manifests in `MLflow`/`HF Hub` as part of automated Phase 4 release gates.'
    ],
    related: ['dcp', 'vllm', 'gds', 'o-direct', 'nvme-of', 'pytorch']
  });

  /* ------------------------------------------------------------------------
     12. vLLM — High-Throughput LLM Inference Engine
     ------------------------------------------------------------------------ */
  add({
    id: 'vllm',
    term: 'vLLM',
    fullName: 'High-Throughput LLM Inference & Serving Engine',
    aliases: ['vLLM', 'Continuous Batching', 'continuous batching'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    diagram: 'paged-attn',
    oneLine: 'The flagship Layer 6 open-source LLM serving engine combining iteration-level `Continuous Batching`, `PagedAttention` virtualized KV-cache memory, and fused `FlashAttention`/`FlashInfer` kernels.',
    bigPicture: 'Running a `PyTorch` model directly in production collapses throughput because static request batches stall on the longest sequence and pre-reserved KV buffers waste 60–80% of GPU `HBM`. `vLLM` anchors Layer 6 serving (AIStack A01, A05) alongside `SGLang`, `TensorRT-LLM`, and distributed routers (`NVIDIA Dynamo`, `llm-d`), turning scarce `HBM` into a high-utilization token factory for both production apps and Phase 3 `RLHF`/`GRPO` rollout pools.',
    howItWorks: [
      'An iteration-level `Continuous Batching` scheduler inspects active and waiting queues at every single decode step, immediately retiring finished sequences and slotting in new prompts with zero padding waste.',
      'Chunked Prefill slices long incoming prompts into fixed token budgets interleaved with active decode tokens so new arrivals do not cause severe `TPOT` spikes.',
      'The `PagedAttention` block manager maps each request’s growing `KV-Cache` onto non-contiguous physical `HBM` blocks and reuses shared system/document prefixes via Automatic Prefix Caching (`APC`) and external tiers (`LMCache`/`NIXL`).',
      'A `CUDA Graph`-captured model runner executes `FP8`/`NVFP4` GEMMs and `FlashAttention`/`FlashInfer` kernels, streaming generated token IDs back via Server-Sent Events (`SSE`).'
    ],
    formula: 'Aggregate Serving Throughput (tok/s) = Effective Batch Size ÷ TPOT; Concurrency Gain ≈ (1 − Static_Waste) ÷ (1 − Paged_Waste)',
    example: 'In AIStack A05, an enterprise coding assistant submits a `48K`-token prompt via `Envoy AI Gateway` and `NVIDIA Dynamo`/`llm-d` to a warm `vLLM` pool with an `88%` cached repository prefix in `LMCache`/`NIXL`. `vLLM` injects the prompt mid-iteration via `Continuous Batching`, hydrates cached KV pages into `PagedAttention` `HBM` blocks in `28 ms`, and streams tokens at `140 tok/s` per user with `90 ms` `TTFT`—scaling to `18,400 tok/s` aggregate under `MLPerf Inference` Server SLAs (`150 ms TTFT` / `25 ms TPOT`, AIStack A06).',
    whyItMatters: '`vLLM` typically delivers `4–10×` higher concurrent throughput per dollar of GPU capex than naive serving loops, directly setting production cost-per-million-tokens and interactive latency SLAs.',
    levers: [
      'Enable Automatic Prefix Caching (`--enable-prefix-caching`) and pair with prefix-aware routers (`NVIDIA Dynamo`, `llm-d`) for multi-turn agents and `RAG`.',
      'Tune `--max-num-batched-tokens` and Chunked Prefill (or full Prefill/Decode disaggregation) to isolate `TPOT` from long-prompt `Prefill` bursts.',
      'Quantize both weights (`FP8`/`NVFP4`/`AWQ`) and `KV-Cache` (`FP8 KV`) to double effective `HBM` capacity and memory bandwidth.',
      'Connect `LMCache` / `NIXL` to spill warm prefix blocks into host `DRAM`, `CXL`, and `NVMe` tiers instead of evicting and recomputing them.'
    ],
    related: ['paged-attention', 'kv-cache', 'prefill', 'decode', 'flash-attention', 'safetensors']
  });

  /* ------------------------------------------------------------------------
     13. PagedAttention — Virtualized KV-Cache Memory
     ------------------------------------------------------------------------ */
  add({
    id: 'paged-attention',
    term: 'PagedAttention',
    fullName: 'Virtualized Block-Paged KV-Cache Attention',
    aliases: ['PagedAttention', 'RadixAttention'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    diagram: 'paged-attn',
    oneLine: 'An OS-inspired virtual memory paging scheme for LLM KV-caches that stores fixed-size token blocks in non-contiguous HBM frames, slashing fragmentation from 60–80% to under 4%.',
    bigPicture: 'Because an LLM output length is unknown before generation finishes, legacy engines pre-allocated a contiguous `max_seq_len` `HBM` buffer per request—wasting 60–80% of scarce GPU memory on unused reservations and external fragmentation. `PagedAttention` (pioneered in `vLLM`, with `SGLang`’s `RadixAttention` organizing shared blocks in an LRU radix tree) borrows virtual-to-physical page tables from CPU `MMU` design, unlocking 4–10× higher batch sizes and zero-copy prefix sharing across requests.',
    howItWorks: [
      'Divide each sequence’s logical `KV-Cache` into fixed-size blocks (commonly `16` or `32` tokens per block) rather than one contiguous memory slab.',
      'Maintain a lightweight logical-to-physical Block Table per sequence that maps logical KV blocks to arbitrary free physical block frames in GPU `HBM` (and offloaded host `DRAM`/`CXL`/`NVMe` tiers).',
      'Allocate physical blocks lazily one block at a time as tokens decode, confining internal fragmentation exclusively to the single partially filled tail block.',
      'Share identical prompt prefixes (system instructions, tool definitions, `RAG` documents, beam-search branches) across concurrent users via reference-counted Copy-on-Write (`CoW`) block pointers (`RadixAttention` radix tree).'
    ],
    formula: 'KV Block Bytes = 2 × L × n_kv_heads × d_head × B_tokens × dtype_bytes; Max Internal Fragmentation = (B_tokens − 1) tokens/request',
    example: 'For a `70B` GQA model (`80` layers, `8` KV heads, `d_head = 128`, `FP8 = 1 B`) with block size `B = 16` tokens, each physical block is `2 × 80 × 8 × 128 × 16 × 1 B = 2.62 MB`. Static contiguous allocation for `128K` max context would reserve `21.0 GB` per user—fitting only `5` sequences inside `110 GB` of free `HBM` even when actual sessions average `16K` tokens. `PagedAttention` allocates only the `1,000` blocks (`2.62 GB`) actually used per session with `<2.6 MB` tail waste, raising concurrency from `5` to `41` active sequences (`>8×` capacity) before even counting prefix sharing.',
    whyItMatters: 'During memory-bound `Decode`, achievable cluster throughput scales almost linearly with batch size until `HBM` fills up. Eliminating KV-cache fragmentation via `PagedAttention` and `RadixAttention` is the highest-leverage software multiplier on GPU serving ROI.',
    levers: [
      'Choose block sizes (`16` or `32` tokens) that maximize `FlashInfer`/`FlashAttention` vectorized `HBM` burst efficiency while keeping tail waste below `4%`.',
      'Structure prompts with immutable prefixes first (system prompt → tool schemas → static docs → user turn) to maximize `RadixAttention`/prefix block-hash hit rates.',
      'Enable `FP8` KV-cache block storage to halve per-block byte footprint and double resident `HBM` block count.',
      'Integrate tiered block eviction (`LMCache`, `Mooncake`, `NIXL`) so evicted `HBM` blocks demote cleanly to `CXL`/`DRAM`/`NVMe` rather than being discarded.'
    ],
    related: ['vllm', 'kv-cache', 'flash-attention', 'mmu', 'hbm', 'cxl']
  });

  /* ------------------------------------------------------------------------
     14. KV-Cache — Attention Key-Value Cache
     ------------------------------------------------------------------------ */
  add({
    id: 'kv-cache',
    term: 'KV-Cache',
    fullName: 'Autoregressive Attention Key-Value Cache',
    aliases: ['KV-Cache', 'KV cache', 'KV caches', 'KV-cache'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    diagram: 'kv-tiering',
    oneLine: 'The per-sequence memory buffer storing projected attention Key and Value tensors for every past token so autoregressive generation scales linearly rather than quadratically per step.',
    bigPicture: 'Without a `KV-Cache`, generating token `t` would require recomputing `K` and `V` projections for all `t - 1` previous tokens on every single step—turning generation into an `O(N³)` compute catastrophe. Caching `K` and `V` reduces per-token work to `O(N)`, but shifts the serving bottleneck squarely onto memory capacity and memory bandwidth across a multi-tier hierarchy: hot active blocks in GPU `HBM3E`, warm multi-turn prefixes in `CXL 3.1` DRAM or on-package `3D HBF`, and cold historical session blocks on `NVMe` SSDs via `LMCache`/`Mooncake`/`NIXL` (AIStack A05, A08).',
    howItWorks: [
      'During `Prefill`, the model projects all `N` prompt tokens through `W_K` and `W_V` at every layer and writes the resulting `K` and `V` tensors into allocated `PagedAttention` blocks.',
      'On each `Decode` step, the new token’s `q_t` vector attends over all cached `K_{1..t}` and `V_{1..t}` blocks streamed from `HBM`, then appends its own `(k_t, v_t)` pair to the cache.',
      'When GPU `HBM` approaches capacity or a multi-turn session pauses, a tiered KV manager (`LMCache`, `Mooncake`, `NIXL`) evicts or replicates cold KV blocks across `PCIe`/`CXL`/`RDMA` into host `DRAM`, `3D HBF`, or `NVMe` flash.',
      'When a subsequent prompt shares a prefix (agent loops, `RAG` passages, codebases), the serving router directs the request to the warm tier and DMAs cached KV blocks straight into `HBM`, bypassing redundant `Prefill` compute.'
    ],
    formula: 'KV Bytes/Token = 2 × L × n_kv_heads × d_head × dtype_bytes; Total Active KV Footprint = Batch × Avg_SeqLen × KV Bytes/Token',
    example: 'For a `70B` GQA model (`80` layers, `8` KV heads, `d_head = 128`, `FP16 = 2 B`), one token’s `KV-Cache` occupies `2 × 80 × 8 × 128 × 2 B = 327.7 KB`, so a single `128K`-token context consumes `41.9 GB` (`21.0 GB` in `FP8`). Serving `128` active sessions demands `2.68 TB` of KV state—far beyond one GPU’s `192 GB` `HBM3E`. Offloading warm prefixes to a `2 TB` `CXL`/`HBF` tier lets a `32K`-token prompt with an `85%` prefix hit stream `8.4 GB` of KV blocks in `42 ms` instead of burning `1.1 s` of `Prefill` compute (AIStack A08).',
    whyItMatters: '`KV-Cache` size grows with both context length and concurrent users, making it the primary driver of GPU memory exhaustion, `Decode` `HBM` bandwidth saturation, and the rise of `CXL`, `3D HBF`, and `NVMe` KV-tiering storage architectures.',
    levers: [
      'Use architectural KV compression (`GQA`, Multi-Head Latent Attention `MLA`, sliding-window hybrid layers) to shrink `KV Bytes/Token` by `4–16×`.',
      'Quantize `KV-Cache` tensors from `BF16` to `FP8` (or `INT4` with per-head scaling) to double effective capacity and halve attention bandwidth reads.',
      'Deploy tiered prefix caching (`LMCache`/`Mooncake`/`NIXL` over `HBM → DRAM/CXL → NVMe GDS`) paired with `MLPerf Storage v3.0` KV I/O benchmarking.',
      'Route repeat sessions with KV-aware schedulers (`NVIDIA Dynamo`, `llm-d`) so warm cached prefixes stay hit-local.'
    ],
    related: ['paged-attention', 'vllm', 'decode', 'hbm', 'cxl', 'hbf']
  });

  /* ------------------------------------------------------------------------
     15. Prefill — Compute-Bound Prompt Processing
     ------------------------------------------------------------------------ */
  add({
    id: 'prefill',
    term: 'Prefill',
    fullName: 'Compute-Bound Prompt Processing Phase',
    aliases: ['Prefill', 'prefill phase'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    diagram: 'prefill-decode',
    oneLine: 'The initial parallel inference phase that processes all prompt tokens simultaneously via high-arithmetic-intensity GEMMs to populate the initial KV-Cache and emit the first output token.',
    bigPicture: 'LLM inference splits into two opposite hardware regimes on the Roofline curve (AIStack A08). `Prefill` processes the entire input prompt (`N` tokens) in one parallel forward pass, turning linear projections into dense `matrix × matrix` (`GEMM`) operations with arithmetic intensity `>250 FLOP/B` that fully saturate GPU Tensor Cores. Because a single long `Prefill` burst can monopolize a GPU for hundreds of milliseconds and spike latency for co-located decoding users, modern clusters (`NVIDIA Dynamo`, `llm-d`, `vLLM`) separate `Prefill` onto dedicated compute-optimized GPU pools.',
    howItWorks: [
      'Tokenize the incoming prompt (system prompt, `RAG` context, tool schemas, conversation history) into an `[N]` token sequence and check prefix-cache hashes for already-computed KV blocks.',
      'Execute parallel layer-by-layer dense `GEMM` projections (`Q, K, V, O` and MLP/MoE layers) across all uncached prompt tokens simultaneously, saturating `FP8`/`BF16` Tensor Cores.',
      'Compute exact causal self-attention inside on-chip `SRAM` via `FlashAttention` and persist each layer’s generated `(K, V)` tensors into `PagedAttention` blocks.',
      'Sample the first output token (completing `TTFT`) and, in disaggregated serving, stream the populated `KV-Cache` blocks layer-by-layer over `RDMA`/`NVLink` (`NIXL`/`Mooncake`) directly into a Decode worker’s `HBM`.'
    ],
    formula: 'Prefill FLOPs ≈ 2 × Params_active × N_uncached + 2 × L × n_heads × d_head × N_uncached²; Prefill Time ≈ Prefill FLOPs ÷ Sustained Tensor FLOPS',
    example: 'On a `671B` `FP8` `MoE` model (`37B` active params) running on a `TP=4` Prefill pool (`~2.2 PFLOPS` sustained per GPU, AIStack A08), a cold `32,768`-token prompt executes `~2 × 37×10⁹ × 32,768 ≈ 2.42 × 10¹⁵` dense GEMM FLOPs plus quadratic attention FLOPs, taking `~1.1 seconds`. When `85%` of that prompt matches a warm `CXL`/`HBF` prefix `KV-Cache`, only `4,915` suffix tokens need `Prefill` compute (`~42 ms` KV hydrate + `~53 ms` suffix prefill), slashing `TTFT` from `1.1 s` to `95 ms`.',
    whyItMatters: '`Prefill` governs `TTFT` for long-context agents, document analysis, and `RAG`, and causes severe head-of-line interference for `Decode` users unless isolated via Chunked Prefill or disaggregated Prefill/Decode pools.',
    levers: [
      'Disaggregate `Prefill` onto dedicated high-TFLOPS `TP` GPU pools communicating KV blocks to `Decode` pools over `RDMA`/`NVLink` (`NIXL`/`Mooncake`).',
      'Use Chunked Prefill (`512–4096` token slices) on co-located deployments so long prompts do not stall active decode batches.',
      'Maximize Prefix `KV-Cache` reuse across system prompts, repositories, and `RAG` chunks to skip `60–88%` of `Prefill` FLOPs.',
      'Apply `FP8`/`NVFP4` Tensor Core execution and `FlashAttention-3` to push sustained `Prefill` utilization past `65%`.'
    ],
    related: ['decode', 'ttft', 'flash-attention', 'kv-cache', 'vllm', 'tensor-parallelism']
  });

  /* ------------------------------------------------------------------------
     16. Decode Phase — Memory-Bound Token Generation
     ------------------------------------------------------------------------ */
  add({
    id: 'decode',
    term: 'Decode Phase',
    fullName: 'Memory-Bandwidth-Bound Token Generation Phase',
    aliases: ['Prefill/Decode', 'Prefill and Decode', 'Decode phase', 'decode phase', 'Memory-Bound Decode', 'memory-bound decode'],
    exactOnly: true,
    caseSensitive: false,
    domain: 'ai',
    pillar: 'ai-stack',
    diagram: 'prefill-decode',
    oneLine: 'The autoregressive token-by-token generation phase where each step streams active weights and the entire active KV-Cache out of HBM, leaving Tensor Cores mostly idle and bottlenecking on HBM bandwidth.',
    bigPicture: 'Once `Prefill` emits the first token, autoregressive `Decode` generates one token per sequence per iteration because token `t+1` depends strictly on token `t`. Each step reduces weight multiplies to skinny `matrix × vector` (`GEMV`) ops at `~1–32 FLOP/B` arithmetic intensity—an order of magnitude below GPU Roofline ridge points (`~275 FLOP/B`). Consequently, `Decode` leaves Tensor Cores `>85%` idle while saturating `HBM3E`/`HBM4` read bandwidth, making memory bandwidth, continuous batch size, quantization, and `KV-Cache` footprint the true ceilings on `TPOT` and serving cost (AIStack A08).',
    howItWorks: [
      'On each decode iteration, the engine batches `B` active sequences (each contributing just 1 new token) into a `[B, H]` activation matrix.',
      'Every transformer layer streams the full active weight matrix (`W_active`) out of `HBM` once (amortized across the `B` batched requests) and streams each sequence’s unique `PagedAttention` `KV-Cache` blocks via `FlashInfer`/`FlashDecoding`.',
      'Fused `CUDA` kernels compute attention and MLP/MoE updates, sample the next token ID per sequence (optionally applying `Outlines`/`xGrammar` constrained logit masks), and append new `(k_t, v_t)` vectors into `HBM` blocks.',
      'The loop repeats until each sequence emits an end-of-sequence token or hits its token budget, streaming tokens incrementally over `SSE`.'
    ],
    formula: 'Decode Step Time (TPOT) ≥ (Active_Weight_Bytes + B × Active_KV_Bytes_per_Seq) ÷ Effective_HBM_BW + Collective_Overhead',
    example: 'Decoding a `671B` `FP8` `MoE` model (`37B` active params) across a `16`-GPU `EP=16` Decode pool at batch size `128` (AIStack A08) requires each GPU to read `~42 GB` of active expert weights plus `PagedAttention` KV blocks per step across its `8.0 TB/s` `HBM3E` bus (`~7.2 TB/s` effective = `5.8 ms`) plus `1.4 ms` of `NVLink` `AllToAll` expert dispatch, yielding `7.2 ms TPOT` (`138 tok/s` per user) with Tensor Cores well below compute saturation.',
    whyItMatters: 'Because `Decode` dominates total serving GPU-hours for reasoning chains, code generation, and chat, optimizing `HBM` bandwidth efficiency (via batching, `FP8`/`FP4` weights, `KV-Cache` compression, and speculative decoding) directly drives inference unit economics.',
    levers: [
      'Scale `Continuous Batching` concurrency (`B`) using `PagedAttention` so weight reads amortize over dozens to hundreds of simultaneous tokens.',
      'Quantize weights and `KV-Cache` to `FP8`/`NVFP4`/`INT4` (`AWQ`/`GPTQ`) to cut per-step `HBM` bytes moved by `2–4×`.',
      'Enable Speculative Decoding (draft model, `Medusa`, or `MTP` multi-token prediction) to verify `3–5` draft tokens in one parallel forward pass, multiplying effective tokens/s by `1.5–2.2×`.',
      'Disaggregate `Decode` onto `HBM`-bandwidth-rich pools (`EP` or high-bandwidth `HBM3E`/`HBM4` SKUs) shielded from `Prefill` spikes.'
    ],
    related: ['prefill', 'tpot', 'kv-cache', 'hbm', 'moe', 'vllm']
  });

  /* ------------------------------------------------------------------------
     17. TTFT — Time to First Token
     ------------------------------------------------------------------------ */
  add({
    id: 'ttft',
    term: 'TTFT',
    fullName: 'Time to First Token',
    aliases: ['TTFT', 'Time to First Token'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    diagram: 'prefill-decode',
    oneLine: 'The end-to-end latency from submitting a user prompt until the serving stack streams back the very first generated token, dominated by queueing, retrieval, KV hydration, and Prefill compute.',
    bigPicture: '`TTFT` measures perceived responsiveness in interactive chat, coding copilots, voice agents, and `RAG` applications. Unlike `TPOT` (governed by `Decode` `HBM` bandwidth), `TTFT` exposes the full vertical latency of Layers 1 through 7: `DPU` ingress, gateway auth/guardrails, `RAG` embedding + `BM25`/`ANN` retrieval + reranking, scheduler queue wait, tiered `KV-Cache` hydration, and compute-bound `Prefill` FLOPs (AIStack A05, A06, A08, A09).',
    howItWorks: [
      'Request enters through Layer 7 gateways (`Envoy AI Gateway`/`LiteLLM`) and `DPU` TLS termination, incurring network and admission-queue delay.',
      'In `RAG` or agentic pipelines, parallel `BM25` + `HNSW`/`DiskANN` retrieval and GPU cross-encoder reranking assemble grounded context chunks before the LLM even starts.',
      'The distributed router (`NVIDIA Dynamo`/`llm-d`) dispatches the prompt to a warm `Prefill` worker, which hydrates any matching prefix blocks from `DRAM`/`CXL`/`NVMe` into `HBM`.',
      'Compute-bound `Prefill` runs `FlashAttention` + dense `FP8` GEMMs over all uncached tokens and emits token #1, stopping the `TTFT` clock.'
    ],
    formula: 'TTFT = T_queue + T_RAG_pipeline + T_KV_hydrate + (Prefill_FLOPs_uncached ÷ Sustained_TFLOPS)',
    example: 'In AIStack A09’s enterprise financial `RAG` flow (`2.4B` chunks), `TTFT` budgets `0.4 ms` `DPU` mTLS + `1.8 ms` GPU query embedding + `7.9 ms` parallel `BM25`/`DiskANN` retrieval + `0.3 ms` RRF + `11.5 ms` FP8 cross-encoder reranking (`21.9 ms` retrieval subtotal) plus `~62 ms` `70B` `Prefill` accelerated by `9/12` warm prefix-cached chunks = `84 ms` end-to-end `TTFT`. Without prefix caching on a `32K`-token prompt, cold `Prefill` pushes `TTFT` to `1,100 ms`—breaching a `150 ms` `MLPerf Inference` Server SLA.',
    whyItMatters: 'Users notice `TTFT` immediately, and multi-turn agent loops multiply `TTFT` across every tool call (5 tool calls × `800 ms` = `4 seconds` of dead air). Keeping p99 `TTFT` tight under bursty traffic is a primary `MLPerf Inference` Server SLA criterion.',
    levers: [
      'Maximize prefix-cache hit rates via `RadixAttention`, `LMCache`/`NIXL`, and prefix-aware routing (`Dynamo`/`llm-d`) to turn `1 s` cold prefills into `<100 ms` KV hydrations.',
      'Scale `Prefill` worker pools independently from `Decode` pools and apply `Tensor Parallelism` (`TP=4..8`) to parallelize long-prompt FLOPs.',
      'Use `FP8`/`NVFP4` Tensor Cores and `FlashAttention-3` to cut raw uncached `Prefill` compute latency in half.',
      'Optimize `RAG` tail latency (`io_uring` `IOPOLL`, `CXL` `HNSW`, `FP8` rerankers) so retrieval stays inside `15–35 ms`.'
    ],
    related: ['prefill', 'tpot', 'rag', 'kv-cache', 'mlperf', 'tail-latency']
  });

  /* ------------------------------------------------------------------------
     18. TPOT — Time Per Output Token
     ------------------------------------------------------------------------ */
  add({
    id: 'tpot',
    term: 'TPOT',
    fullName: 'Time Per Output Token',
    aliases: ['TPOT', 'Time Per Output Token'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    diagram: 'prefill-decode',
    oneLine: 'The average time required to generate each subsequent output token after the first token (`1,000 ÷ TPOT_ms` = per-user tokens/s), governed by Decode HBM bandwidth and batch contention.',
    bigPicture: 'While `TTFT` captures how fast an LLM starts replying, `TPOT` (closely tracked alongside per-step Inter-Token Latency `ITL` tail percentiles) captures how smoothly it streams and how fast long chain-of-thought reasoning or code completions finish. Because `Decode` is memory-bandwidth-bound, `TPOT` creates a fundamental Pareto trade-off against cluster throughput: adding more concurrent users raises total `tokens/s/GPU` while gradually increasing `TPOT` as active `KV-Cache` reads grow (AIStack A06, A08).',
    howItWorks: [
      'After token #1 is emitted (ending `TTFT`), the serving engine records the wall-clock duration across all remaining `N_out - 1` autoregressive decode iterations.',
      'Each step’s latency reflects streaming active weights plus all batched `PagedAttention` KV blocks from `HBM`, plus any intra-node `NVLink` `TP`/`EP` collectives.',
      'Dividing total decode time by `N_out - 1` yields mean `TPOT`, while monitoring p99 `ITL` exposes jitter spikes caused by co-located `Prefill` preemption or `KV-Cache` eviction.',
      'Autoscalers and `MLPerf Inference` Server harnesses dial incoming QPS right up to the target `TPOT` SLA (e.g., `25 ms` = `40 tok/s`) to maximize GPU efficiency.'
    ],
    formula: 'TPOT = (T_total − TTFT) ÷ (N_out − 1); Per-User Speed (tok/s) = 1,000 ÷ TPOT_ms; Batch Throughput ≈ Batch_Size × (1,000 ÷ TPOT_ms)',
    example: 'On an `8.0 TB/s` `HBM3E` Decode pool serving a `671B` `FP8` `MoE` model (`37B` active params) at batch size `128`, each GPU reads `~42 GB` of active weights and KV blocks in `5.8 ms` plus `1.4 ms` `NVLink` `AllToAll` = `7.2 ms TPOT` (`138 tok/s` per user, AIStack A08). Under a `25 ms TPOT` (`40 tok/s`) `MLPerf Inference` Server SLA (AIStack A06), operators can run deeper continuous batches or longer contexts to push aggregate throughput to `18,400 tok/s` before hitting the latency guardrail.',
    whyItMatters: 'Reasoning models (`GRPO`/`o1`-style) generate `8,000–32,000` thinking tokens per prompt: cutting `TPOT` from `25 ms` to `7 ms` shrinks a `10,000`-token reasoning trace from `4.2 minutes` to `70 seconds`, directly governing usability and Phase 3 RL rollout speed.',
    levers: [
      'Disaggregate `Prefill` and `Decode` pools (or enforce small Chunked Prefill slices) so long prompts never inject `200+ ms` `ITL` pauses into active decoding.',
      'Quantize model weights and `KV-Cache` (`FP8`/`NVFP4`/`INT4`) to halve or quarter `HBM` bytes read per token step.',
      'Apply Speculative Decoding or Multi-Token Prediction (`MTP`) to amortize one weight read across `2–4` accepted output tokens, slashing effective `TPOT` by `1.5–2.2×`.',
      'Deploy on higher `HBM` bandwidth GPUs (`HBM3E`/`HBM4`) or widen intra-rack `TP`/`EP` across `NVLink` to aggregate memory bandwidth per request.'
    ],
    related: ['decode', 'ttft', 'hbm', 'kv-cache', 'vllm', 'tail-latency']
  });

  /* ------------------------------------------------------------------------
     19. RAG — Retrieval-Augmented Generation
     ------------------------------------------------------------------------ */
  add({
    id: 'rag',
    term: 'RAG',
    fullName: 'Retrieval-Augmented Generation',
    aliases: ['RAG', 'Retrieval-Augmented Generation'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'A heterogeneous real-time grounding pipeline that retrieves relevant lexical and semantic passages from external corpora and injects them into an LLM prompt before generation.',
    bigPicture: 'Retraining foundation weights every time enterprise documents, codebases, or compliance filings change is slow and invites hallucinations. Production `RAG` (AIStack A09) keeps knowledge external and live—but turns inference into a multi-hop distributed microservice DAG exercising every datacenter tier (`SmartNIC/DPU` ingress, GPU dense embedders, CPU `DDR5` `BM25` inverted indexes, `CXL`/`NVMe` `HNSW`/`DiskANN` vector stores, GPU cross-encoder rerankers, and prefix-cached LLM serving) inside a tight `80–400 ms` `TTFT` budget.',
    howItWorks: [
      'A `SmartNIC`/`DPU` terminates mTLS/gRPC and routes the user query to CPU tokenizers and a lightweight bi-encoder GPU to compute a dense `1,024–4,096`-dim query vector.',
      'The orchestrator fans out parallel Hybrid Retrieval across CPU `DDR5` lexical `BM25` inverted lists (exact IDs, SKUs, statutes) and billion-scale `HNSW`/`DiskANN` semantic vector indexes.',
      'Reciprocal Rank Fusion (`RRF`) merges the top `100–200` sparse + dense candidates, enforces tenant ACL filters, and fetches raw document chunks from `NVMe` or object storage.',
      'A high-precision GPU Cross-Encoder (`ColBERT`/reranker) scores `(query, chunk)` pairs to select the top `8–12` passages, assembling a citation-enforced prompt that reuses precomputed chunk `Prefix KV-Caches` on the LLM serving pool.'
    ],
    formula: 'RAG Retrieval Latency = T_DPU + T_embed + max(T_BM25, T_ANN) + T_RRF_fetch + T_rerank; End-to-End TTFT = T_retrieval + T_LLM_prefill',
    example: 'On a `2.4B`-chunk financial compliance corpus (AIStack A09), an OCP NIC 3.0 `DPU` terminates mTLS in `0.4 ms`, a `BGE-M3` embedder GPU encodes the query in `1.8 ms`, CPU `BM25` (`4.2 ms`) runs in parallel with a `DiskANN`/`CXL` shard (`7.9 ms`, `180` random 4 KB `io_uring` NVMe reads), `RRF` merges in `0.3 ms`, and an `FP8` Cross-Encoder reranks `150 × 512`-token pairs in `11.5 ms` (`21.9 ms` retrieval). Nine of the top 12 passages (`6,144 tokens`) hit warm `Prefix KV-Cache` blocks in `CXL`/`HBF`, yielding `84 ms` end-to-end `TTFT`.',
    whyItMatters: '`RAG` grounds LLMs in proprietary, auditable, up-to-the-second data without weight retraining—making tail-latency engineering across CPU, `CXL`, `NVMe`, and GPU subsystems just as decisive as LLM model size.',
    levers: [
      'Combine sparse `BM25` + dense `ANN` via `RRF` and a fast `FP8` Cross-Encoder reranker to maximize recall@10 without bloating LLM prompt length.',
      'Precompute and cache chunk-level `Prefix KV-Caches` in `CXL`/`HBF`/`NVMe` (`LMCache`) to cut `RAG` `Prefill` FLOPs by `60–85%`.',
      'Push metadata and tenant ACL filtering inline into vector graph traversal (Roaring Bitmaps) to prevent post-filtering recall collapse.',
      'Run `BM25` and `ANN` lookups concurrently with strict hedged tail timeouts so slow storage shards never blow the `TTFT` SLA.'
    ],
    related: ['hnsw', 'diskann', 'ttft', 'kv-cache', 'smartnic-dpu', 'io-uring']
  });

  /* ------------------------------------------------------------------------
     20. HNSW — Hierarchical Navigable Small World
     ------------------------------------------------------------------------ */
  add({
    id: 'hnsw',
    term: 'HNSW',
    fullName: 'Hierarchical Navigable Small World Graph',
    aliases: ['HNSW'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'An in-memory multi-layer proximity graph index for fast Approximate Nearest Neighbor (ANN) vector search that trades logarithmic hop counts for pointer-chasing DRAM and TLB pressure.',
    bigPicture: 'Brute-force vector search over a billion `1,536`-dim embeddings would scan `3.07 TB` per query. `HNSW` solves this by organizing vectors into a multi-layer skip-list proximity graph (`Milvus`, `Qdrant`, `FAISS`, `pgvector`) where top sparse layers make long-range jumps across embedding space and the dense base layer refines exact nearest neighbors in milliseconds. Architecturally, `HNSW` is one of the harshest memory-hierarchy workloads in AI: random data-dependent pointer hops defeat CPU prefetchers, miss L3 caches `>90%` of the time, and thrash CPU `TLB`s unless backed by `1 GB HugePages` and `CXL` memory pools (AIStack A10).',
    howItWorks: [
      'During index build, each vector is probabilistically assigned a maximum layer (exponentially fewer nodes on upper layers) and linked to up to `M` diverse neighbors per layer.',
      'A query enters at a fixed entry point on the highest sparse layer and greedily hops to whichever neighbor minimizes cosine/L2 distance until reaching a local minimum.',
      'Search descends layer by layer down to Layer 0, where it runs a bounded priority-queue beam search of width `efSearch` across full adjacency lists using `AVX-512`/`AMX` SIMD distance kernels.',
      'Returning the top-`K` nearest vector IDs completes search in `O(log N)` distance evaluations—often just `1,000–3,000` hops out of a billion vectors.'
    ],
    formula: 'Search Complexity = O(log N × efSearch × M); Index RAM ≈ N × (d × dtype_bytes + M × 2 × 4 B + Layer_Overhead)',
    example: 'Indexing `1 billion` `1,536`-dim `FP16` embeddings (`3.07 TB` raw vectors + `~350 GB` `M=32` edges = `~3.4 TB` total, AIStack A10) in pure in-memory `HNSW` requires either eight `512 GB` `DDR5` servers or one dual-socket server attached to a `4 TB` `CXL 3.1` coherent memory pool (`~190–240 ns` random access). Pinning the graph in `1 GB HugePages` eliminates multi-level `MMU` page-table walks, cutting `TLB` overhead by `38%` and delivering `2.8 ms` p99 latency at `18,000 QPS`.',
    whyItMatters: '`HNSW` delivers the gold standard for sub-3 ms high-recall (`>95%`) semantic search, yet its multi-terabyte `DRAM` footprint and `TLB`/cache-miss profile drive both `CXL` memory pooling adoption and `DiskANN` SSD-native alternatives.',
    levers: [
      'Allocate `HNSW` arenas inside `2 MB` or `1 GB HugePages` (`hugetlbfs`) to collapse `dTLB`/`STLB` page-table walk stalls by `30–40%`.',
      'Issue explicit software prefetch instructions (`_mm_prefetch`) for upcoming candidate neighbor vectors while SIMD units compute distances on the current candidate.',
      'Consolidate `2–8 TB` `HNSW` graphs into `CXL 3.1` pooled memory or apply `FP8`/`INT8`/binary quantization (`SQ8`/`RaBitQ`) to cut `DRAM` footprint `2–32×`.',
      'Tune `M` (`16–64`), `efConstruction`, and query-time `efSearch` to balance recall@10 against p99 latency and graph RAM overhead.'
    ],
    related: ['diskann', 'product-quantization', 'rag', 'tlb', 'dram', 'cxl']
  });

  /* ------------------------------------------------------------------------
     21. DiskANN — SSD-Native Graph Vector Index
     ------------------------------------------------------------------------ */
  add({
    id: 'diskann',
    term: 'DiskANN',
    fullName: 'SSD-Native Vamana Graph Vector Index',
    aliases: ['DiskANN', 'Vamana'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'An SSD-native single-layer Vamana proximity graph index that keeps compact Product Quantization codes in DRAM while fetching co-located full vectors and edges from NVMe SSDs in parallel 4 KB reads.',
    bigPicture: 'Pure in-memory `HNSW` demands `~3.4 TB` of expensive `DDR5` per billion vectors. `DiskANN` (`Vamana` graph) slashes server `DRAM` costs by `~10×` by rethinking the index layout around `NVMe` flash physics (AIStack A10): instead of storing multi-layer pointers across terabytes of RAM, `DiskANN` builds a low-diameter single-layer graph with long-range shortcut edges, packs each vertex’s full-precision vector together with its neighbor ID list into a single `4 KB` flash sector, and drives millions of parallel `io_uring`/`SPDK` reads across enterprise PCIe Gen5 SSDs.',
    howItWorks: [
      'Build a single-layer `Vamana` graph using RobustPrune (`α > 1`) so every node combines short local edges with long-range navigable shortcuts, keeping graph diameter to just `5–8` SSD hops.',
      'Compress all `N` vectors into tiny `Product Quantization` (`PQ`, `64–128 B/vector`) codes kept permanently in host `DRAM`, while storing full-precision vectors + adjacency lists sequentially packed inside `4 KB` aligned sectors on `NVMe` SSDs.',
      'At query time, greedy beam search dispatches `W` (`4–16`) asynchronous `4 KB` random `NVMe` reads in parallel per hop via `io_uring` (`IOPOLL`) or `SPDK`, hiding `~60–100 µs` NAND read latency behind high queue depth.',
      'Upon each hop’s completion, CPU SIMD units score newly discovered neighbor IDs instantly against the in-RAM `PQ` table to select the next beam batch, then rerank final candidates using the exact vectors already fetched from SSD.'
    ],
    formula: 'Query Latency ≈ Hops_beam × T_NVMe_4KB_read; Required SSD IOPS = QPS × Hops_beam × BeamWidth_W; Host RAM ≈ N × PQ_bytes',
    example: 'Serving `1 billion` `1,536`-dim embeddings (`3.07 TB` raw, AIStack A10) with `DiskANN` shrinks host `DRAM` from `3.4 TB` down to just `96 GB` of `96`-byte `PQ` codes while storing `3.8 TB` of `4 KB` vertex+edge sectors across four `15.36 TB` PCIe Gen5 `E3.S` `FDP`-enabled `NVMe` SSDs. Each query executes `5` beam hops × `8` parallel `io_uring` `IOPOLL` reads (`40` SSD reads/query), achieving `95% recall@10` in `3.4 ms` p99 at `28,000 QPS`—driving `1.12M` random 4 KB `IOPS` on a single 1U node at `<15%` of all-DRAM cost.',
    whyItMatters: '`DiskANN` transforms high-IOPS enterprise `NVMe` SSDs into a cost-effective billion-scale AI memory tier, making `4 KB` random read tail latency, `io_uring`/`SPDK` efficiency, and `FDP` write-isolation first-class AI infrastructure KPIs.',
    levers: [
      'Use `io_uring` with `IORING_SETUP_IOPOLL` + `O_DIRECT` (or user-space `SPDK`) to eliminate kernel interrupt and page-cache overhead at `>1M IOPS`.',
      'Cache the top `1–5%` hottest hub vertices around the Vamana medoid in `DRAM` to shave `1–2` SSD round-trip hops off every query.',
      'Isolate dynamic graph index merges/compactions onto separate `NVMe` `FDP` Reclaim Unit Handles so background writes never cause read tail-latency spikes.',
      'Tune beam width `W` (`4–16`) and `Vamana` max degree `R` (`64–128`) so each vertex + adjacency list fits cleanly inside one `4 KB` NAND sector.'
    ],
    related: ['hnsw', 'product-quantization', 'io-uring', 'spdk', 'fdp', 'iops']
  });

  /* ------------------------------------------------------------------------
     22. Product Quantization — Subspace Codebook Compression
     ------------------------------------------------------------------------ */
  add({
    id: 'product-quantization',
    term: 'Product Quantization',
    fullName: 'Subspace Codebook Vector Compression',
    aliases: ['Product Quantization', 'product quantization'],
    exactOnly: true,
    caseSensitive: false,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'A lossy vector compression method that splits high-dimensional embeddings into `m` independent subspaces and encodes each with a 1-byte codebook centroid ID, compressing vectors 16–48×.',
    bigPicture: 'At billion-vector scale, raw `FP32`/`FP16` embeddings demand `3–6 TB` of memory and saturate memory bandwidth during distance scans. `Product Quantization` (`PQ`, along with optimized `OPQ`, `ScaNN` anisotropic quantization, and `RaBitQ`) compresses each multi-kilobyte vector down to `32–128 bytes`—allowing `DiskANN` and `IVF-PQ` engines to keep the entire billion-scale navigation index resident in host `DDR5` while scanning millions of approximate distances per second inside CPU L1/L2 caches via SIMD table lookups (AIStack A10).',
    howItWorks: [
      'Split each `d`-dimensional vector evenly into `m` orthogonal sub-vectors of dimension `d / m` (e.g., `1,536` dims → `96` subspaces of `16` dims each).',
      'Run k-means clustering independently inside each subspace to learn `K` centroids (typically `K = 256` = 1 byte, or `K = 16` = 4 bits for `SIMD` `Lut16` fast-scan).',
      'Replace every vector with its concatenated `m` centroid IDs (`m` bytes for `K = 256`), shrinking storage by `16–48×`.',
      'At query time, precompute one tiny `m × K` Asymmetric Distance Computation (`ADC`) lookup table between the full-precision query and all subspace centroids, then approximate any candidate’s distance via `m` cache-resident SIMD table lookups (`vpshufb`) and additions.'
    ],
    formula: 'Compression Ratio = (d × b_orig) ÷ (m × log₂ K); ADC Distance(q, x) ≈ Σ_{j=1..m} LUT_j[code_j(x)]',
    example: 'Encoding `1 billion` `1,536`-dim `FP16` vectors (`3,072 B/vector = 3.07 TB`) using `m = 96` subspaces × `K = 256` centroids (`1 B` per code) produces `96-byte` `PQ` codes (`32×` compression), collapsing total in-RAM footprint to `96 GB` (AIStack A10). For each incoming query, the CPU builds a `96 × 256 × 4 B = 98 KB` lookup table inside L2 cache and scans candidate `PQ` codes at `>100 GB/s` with `AVX-512` shuffle instructions before reranking top candidates against exact vectors read from `DiskANN` `NVMe` sectors.',
    whyItMatters: '`Product Quantization` is the mathematical enabler that turns multi-node `3+ TB` vector clusters into single-server `96 GB` RAM + `NVMe` appliances while accelerating CPU distance throughput by an order of magnitude.',
    levers: [
      'Apply Optimized Product Quantization (`OPQ` orthogonal rotation) prior to subspace splitting to balance variance across subspaces and boost recall.',
      'Use 4-bit (`K = 16`) `PQ` fast-scan layouts (`FAISS`/`ScaNN` `Lut16`) so 16-entry tables fit directly inside `AVX-512`/`NEON` SIMD registers (`vpshufb`).',
      'Always pair `PQ` coarse search with an oversampled exact-vector reranking step (e.g., fetch `3–5×` top-K full vectors from `DiskANN` SSD or `CXL`) to recover `>95% recall@10`.',
      'Periodically retrain codebooks when corpus embedding distributions drift significantly over time.'
    ],
    related: ['diskann', 'hnsw', 'rag', 'dram', 'sram', 'cxl']
  });

  /* ------------------------------------------------------------------------
     23. LoRA — Low-Rank Adaptation
     ------------------------------------------------------------------------ */
  add({
    id: 'lora',
    term: 'LoRA',
    fullName: 'Low-Rank Adaptation (and 4-Bit QLoRA)',
    aliases: ['LoRA', 'QLoRA', 'PEFT'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'A parameter-efficient fine-tuning (`PEFT`) technique that freezes base model weights and trains tiny low-rank adapter matrices (`<1%` of parameters), slashing post-training memory and enabling multi-tenant adapter serving.',
    bigPicture: 'Full-parameter fine-tuning of a `70B` model requires `~1.12 TB` of `HBM` for weights, gradients, and `FP32` AdamW states—forcing multi-node training for every domain or customer customization. `LoRA` exploits the empirical finding that task adaptation updates have low intrinsic rank, injecting small trainable `B · A` branches in parallel with frozen base projections. `QLoRA` goes further by quantizing the frozen base to `4-bit NormalFloat` (`NF4`) and paging AdamW optimizer spikes into host `DDR5`/`CXL`, bringing `70B` fine-tuning onto a single GPU (AIStack A11).',
    howItWorks: [
      'Freeze the pre-trained base weight matrix `W_0 ∈ R^(d×k)` (stored in `BF16`, `FP8`, or double-quantized `4-bit NF4` for `QLoRA`) so zero gradients or optimizer moments are allocated for `99%+` of parameters.',
      'Attach two small trainable low-rank matrices `A ∈ R^(r×k)` (Gaussian init) and `B ∈ R^(d×r)` (zero init) with rank `r = 8..64 ≪ d`, ensuring initial adapter output is identically zero.',
      'During `QLoRA` forward/backward passes, fused `CUDA`/`Triton` kernels dequantize `NF4` base tiles on-the-fly in `SRAM` while updating only `A`, `B`, and their tiny `FP32` AdamW states (with `Paged Optimizers` offloading spikes to host `DDR5`).',
      'For deployment, either merge `W = W_0 + (α/r) · B·A` for zero inference overhead, or keep adapters unmerged so `vLLM` hot-swaps hundreds of tenant-specific adapters dynamically on top of one shared base model in `HBM`.'
    ],
    formula: 'W_eff = W_frozen + (α ÷ r) · (B · A); Trainable Param Fraction = r · (d + k) ÷ (d · k) ≈ 2r ÷ d (typically 0.2%–1.0%)',
    example: 'Fine-tuning a `70B` model on a single `80 GB` GPU with `QLoRA` (AIStack A11) compresses frozen base weights from `140 GB` (`BF16`) down to `36.5 GB` (`4-bit NF4` ≈ `0.52 B/param`), allocates just `1.6 GB` for `r = 64` `BF16` LoRA adapters + gradients (`<1%` trainable params), and pages `3.2 GB` of `FP32` AdamW states transparently to host `DDR5` over `PCIe Gen5` at `54 GB/s` during `64K`-context activation bursts—eliminating multi-node requirements while leaving room for frozen bases to reside in `3D HBF`.',
    whyItMatters: '`LoRA` and `QLoRA` cut fine-tuning compute and storage costs by `10–30×` (each saved adapter checkpoint is `50–500 MB` instead of `140 GB`) and enable serving hundreds of specialized enterprise models from a single base GPU replica.',
    levers: [
      'Apply `LoRA` across all linear layers (`Q, K, V, O` plus MLP gate/up/down projections) rather than attention-only to match full fine-tuning quality.',
      'Use `QLoRA` (`NF4` double quantization + `Paged AdamW` + gradient checkpointing) to fit `70B+` SFT jobs on single-GPU or single-node budgets.',
      'Enable multi-LoRA batched serving (`Punica`/`S-LoRA` kernels inside `vLLM`) to share one base `HBM` weight replica across hundreds of tenant adapters.',
      'Scale `lora_alpha` (`α ≈ 2 × r`) and use `rsLoRA` (`α / √r`) when increasing rank `r ≥ 64` for complex reasoning or domain adaptation.'
    ],
    related: ['pytorch', 'rlhf-grpo', 'hbm', 'hbf', 'dram', 'pcie']
  });

  /* ------------------------------------------------------------------------
     24. RLHF / GRPO — Alignment & Reasoning RL
     ------------------------------------------------------------------------ */
  add({
    id: 'rlhf-grpo',
    term: 'RLHF / GRPO',
    fullName: 'Reinforcement Learning from Human Feedback & Group Relative Policy Optimization',
    aliases: ['RLHF', 'GRPO', 'DPO'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'Post-training alignment and reasoning reinforcement-learning methods that steer models toward human preferences (`RLHF`/`DPO`) or verifiable math/code correctness (`GRPO`) via hybrid rollout-and-learner loops.',
    bigPicture: 'Phase 3 post-training (AIStack A02, A11) forms the defining architectural bridge between Layer 6 serving engines and Layer 5 training frameworks. While offline Direct Preference Optimization (`DPO`) avoids online sampling by optimizing chosen-vs-rejected pairs directly, online `RLHF` (`PPO`) and reasoning-focused `GRPO` (Group Relative Policy Optimization / RL with Verifiable Rewards) run high-throughput `vLLM`/`SGLang` rollout pools side-by-side with sandboxed CPU code/math verifiers and `FSDP`/`Megatron` policy learners (`VeRL`, `OpenRLHF`, `TRL`) synchronized by fast `RDMA` weight broadcasts.',
    howItWorks: [
      'The Rollout Inference Pool (`vLLM`/`SGLang` in `FP8`) samples `G` (`8–64`) independent chain-of-thought completions per prompt using `Continuous Batching`.',
      'Completed trajectories dispatch either to a neural Reward Model (`RLHF`) or to a sandboxed CPU container/microVM Verifier fleet (`GRPO`/`RLVR`) executing compilers, unit tests, and symbolic math checkers to assign objective scalar rewards `r_1..r_G`.',
      '`GRPO` normalizes rewards strictly within each prompt’s sampled group (`A_i = (r_i − mean) ÷ std`), completely eliminating `PPO`’s separate Critic value network and cutting training memory by `~30–40%`.',
      'The `FSDP`/`Megatron` Policy + Reference Learner computes clipped policy-gradient and `KL`-divergence updates, then broadcasts updated weight deltas back to all Rollout GPUs over `GPUDirect RDMA` in ~1 second for the next iteration.'
    ],
    formula: 'GRPO Group Advantage A_i = (r_i − mean(r_1..G)) ÷ (std(r_1..G) + ε); Loss = −E[min(ρ·A, clip(ρ, 1−ε, 1+ε)·A) − β·KL(π_θ ‖ π_ref)]',
    example: 'A `512`-GPU `GRPO` coding-reasoning run (AIStack A11) dedicates `384` GPUs to continuous-batched `FP8` `vLLM` rollouts generating `G = 16` trajectories (up to `32K` tokens each) per prompt, scores generated code across a `4,096`-core sandboxed CPU Verifier fleet in `<400 ms`, computes Reference `KL` + clipped policy gradients on `128` `FSDP` Learner GPUs, and broadcasts updated weights via `GPUDirect RDMA` back to all `384` Rollout GPUs in `1.1 seconds`—exposing long-tail rollout length skew as the dominant cluster bottleneck.',
    whyItMatters: 'Online reasoning RL (`GRPO`/`RLVR`) unlocked test-time chain-of-thought scaling across math, coding, and agentic planning, creating a brand-new distributed systems workload that stresses `Decode` `TPOT`, sandboxed CPU fleets, and `RDMA` weight-sync bandwidth simultaneously.',
    levers: [
      'Use `GRPO` over `PPO` whenever verifiable unit tests or deterministic graders exist to eliminate Critic model `HBM` overhead and reward hacking.',
      'Mitigate long-tail rollout stragglers (one `32K`-token completion stalling a `384`-GPU batch) using asynchronous/off-policy pipelined rollouts (`VeRL`/`OpenRLHF`) and dynamic length bucketing.',
      'Stream Policy→Rollout weight refits via `NCCL`/`GPUDirect RDMA` broadcast directly in `HBM` rather than bouncing checkpoints through disk.',
      'Use `DPO` for fast, stable stylistic alignment when offline preference datasets suffice and online RL orchestration overhead is unnecessary.'
    ],
    related: ['vllm', 'fsdp', 'lora', 'rdma', 'pytorch', 'nccl']
  });

  /* ------------------------------------------------------------------------
     25. MLPerf — MLCommons AI Benchmarks
     ------------------------------------------------------------------------ */
  add({
    id: 'mlperf',
    term: 'MLPerf',
    fullName: 'MLCommons Standardized AI System Benchmarks',
    aliases: ['MLPerf', 'MLPerf Storage', 'MLCommons'],
    caseSensitive: true,
    domain: 'ai',
    pillar: 'ai-stack',
    oneLine: 'The industry-standard, peer-audited benchmarking consortium (`MLCommons`) verifying full-stack AI system throughput across Training v6.1, Inference (Offline/Server), and Storage v3.0.',
    bigPicture: 'Hardware datasheets advertise peak theoretical FLOPS and sequential storage numbers that vanish once real software stacks, `NCCL` fabrics, `vLLM` schedulers, and `NVMe` tail latencies interact. Sitting on the cross-cutting Verification & Telemetry Rail of the 7-layer stack (AIStack A01, A06), `MLPerf` provides reproducible, audited ground truth across three distinct suites—complementing model-quality/safety harnesses (`lm-eval-harness`, `SWE-bench`, `AILuminate`) and profilers (`Nsight`, `DCGM`, `OpenTelemetry`).',
    howItWorks: [
      '`MLPerf Training` (`v6.1`) measures end-to-end wall-clock time-to-train canonical foundation models to a strict target convergence quality across Closed (standardized math/hyperparameters) and Open (architecture/algorithm innovation) divisions.',
      '`MLPerf Inference` drives standardized query arrival distributions in `Offline` (peak batch throughput) and `Server` (sustained QPS under strict p99 `TTFT` and `TPOT`/`ITL` latency SLAs) scenarios across datacenter and edge tiers.',
      '`MLPerf Storage` (`v3.0`) replaces live GPUs with calibrated synthetic accelerator-timing clients that hammer `POSIX`/`S3`/`NVMe-oF` storage with dataloader reads, terabyte checkpoint bursts, and LLM `KV-Cache` `NVMe` I/O, measuring how many simulated GPUs storage can sustain at `≥90%` Accelerator Utilization (`AU`).',
      'Peer review by `MLCommons` committees audits accuracy compliance, power telemetry, and software reproducibility before publishing official results.'
    ],
    formula: 'MLPerf Storage AU% = T_sim_compute ÷ (T_sim_compute + T_storage_wait) ≥ 90%; Server Score = Max QPS s.t. p99(TTFT) ≤ SLA_TTFT & p99(TPOT) ≤ SLA_TPOT',
    example: 'Commissioning a `512`-GPU liquid-cooled cluster runs all three suites (AIStack A06): `MLPerf Storage v3.0` immediately exposes default `POSIX` mounts capping simulated checkpoint bursts at `48 GB/s` vs the `95 GB/s` target—triggering `GDS` + `FDP` tuning that doubles storage utilization. `MLPerf Training v6.1` plus `Nsight Systems` catches a `9%` `NCCL` `AllGather` stall from misconfigured `RoCEv2` ECN thresholds (lifting `MFU` from `47%` to `54%`), while `MLPerf Inference` certifies `vLLM` `FP8` serving at `18,400 tok/s` inside `150 ms TTFT` / `25 ms TPOT` Server SLAs.',
    whyItMatters: '`MLPerf` prevents silent system bottlenecks before multi-million-dollar clusters enter production, giving compute, networking, and enterprise SSD engineers a shared, objective yardstick linking hardware design to real AI goodput.',
    levers: [
      'Run `MLPerf Storage v3.0` (training dataloader, checkpoint burst, and `KV-Cache` offload profiles) during storage qualification before GPUs even arrive on-site.',
      'Pair `MLPerf Training` and `Inference` runs with `Nsight Systems` and `DCGM` telemetry to separate kernel bubbles from network congestion and storage tail spikes.',
      'Track Closed-division scores for apples-to-apples hardware/kernel comparisons and Open-division scores to quantify algorithmic wins (`FP4`, speculative decoding).',
      'Combine `MLPerf` infrastructure audits with automated `lm-eval-harness`, `SWE-bench`, and `AILuminate` gates so quantization speedups never mask silent accuracy loss.'
    ],
    related: ['ttft', 'tpot', 'dcp', 'gds', 'fdp', 'telemetry']
  });

})(typeof window !== 'undefined' ? window : globalThis);
