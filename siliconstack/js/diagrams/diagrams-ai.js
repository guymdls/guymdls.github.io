/* =====================================================================
   AI WORKLOAD ARCHITECTURE DIAGRAMS — Atlas v2
   Schema: CONTRACTS.md §3. Rendered by js/diagram-engine.js.
   Design grid 1000 × 560; y >= 46 and y + h <= 548 preserves title band.
   Classic script (no ES modules); works over file:// and http://.
   ===================================================================== */
(function () {
  'use strict';
  var D = window.ATLAS_DIAGRAMS = window.ATLAS_DIAGRAMS || {};

  var BLUE   = '#2563EB'; // GPU Tensor Cores / Compute SMs
  var PURPLE = '#7C3AED'; // HBM3E & NVLink Scale-Up
  var INDIGO = '#4F46E5'; // 3D HBF (High-Bandwidth Flash over UCIe)
  var TEAL   = '#0D9488'; // SmartNIC / DPU / 800G RoCEv2 & InfiniBand RDMA
  var AMBER  = '#D97706'; // Host DDR5 / CXL 3.1 Pool / CPU / MMU / TLB
  var GREEN  = '#059669'; // Enterprise NVMe eSSD / PLP / ZNS-FDP / Output
  var ROSE   = '#DC2626'; // Verifier / Reward Gate
  var SLATE  = '#475569'; // Token / Query Ingress & Orchestration

  /* ------------------------------------------------------------------
     1. ai-pretraining-3d — Frontier Distributed Pre-Training
     ------------------------------------------------------------------ */
  D['ai-pretraining-3d'] = {
    title: 'Frontier Distributed Pre-Training (TP + PP + FSDP)',
    subtitle: 'NVLink 5 scale-up · 800G RDMA collectives · async NVMe-oF checkpointing',
    groups: [
      { id: 'g-store', label: 'Data Storage Tier', x: 20, y: 50, w: 204, h: 324, color: GREEN },
      { id: 'g-intra', label: 'Intra-Node Scale-Up · 8× GPU Node', x: 256, y: 50, w: 352, h: 324, color: PURPLE },
      { id: 'g-inter', label: 'Inter-Node Scale-Out Fabric', x: 640, y: 50, w: 340, h: 324, color: TEAL },
      { id: 'g-ckpt',  label: 'Async Fault-Tolerant Checkpoint Engine', labelSide: 'right', x: 256, y: 404, w: 724, h: 138, color: AMBER }
    ],
    nodes: [
      { id: 'nvme_shards', label: 'NVMe-oF Data Shards', sub: 'Tokenized Parquet on enterprise eSSD',
        x: 34, y: 84, w: 176, h: 92, color: GREEN, shape: 'cyl' },
      { id: 'gds_dma', label: 'GPUDirect Storage', sub: 'PCIe P2P DMA · zero CPU bounce',
        x: 34, y: 228, w: 176, h: 88, color: TEAL, shape: 'chip',
        fields: ['SPDK', 'PCIe 6', 'P2P'] },

      { id: 'hbm_act', label: 'GPU HBM3E Stacks', sub: '8× 192 GB · >4.8 TB/s per GPU',
        x: 272, y: 84, w: 144, h: 92, color: PURPLE, shape: 'stack',
        fields: ['BF16 W', 'Activ', 'Grad'] },
      { id: 'tensor_tp', label: 'GPU Tensor Cores', sub: 'FP8 / BF16 TP shard GEMMs',
        x: 458, y: 84, w: 136, h: 96, color: BLUE, shape: 'chip',
        bars: [{ label: 'TC', value: 0.94, text: '94%' }] },
      { id: 'adam_opt', label: 'FSDP AdamW Step', sub: 'Sharded FP32 master + m, v',
        x: 272, y: 228, w: 152, h: 88, color: BLUE, shape: 'rect',
        fields: ['FP32 W', 'm, v'] },
      { id: 'nvlink_sw', label: 'NVLink 5 Switch', sub: '1.8 TB/s/GPU · TP AllReduce',
        x: 458, y: 228, w: 136, h: 88, color: PURPLE, shape: 'rect',
        fields: ['SHARP', 'AllReduce'] },

      { id: 'dpu_rdma', label: '8× 800G RDMA DPUs', sub: 'RoCEv2 / IB · rail-optimized PFC/ECN',
        x: 656, y: 84, w: 308, h: 88, color: TEAL, shape: 'chip',
        fields: ['800G ×8', 'GPUDirect RDMA', 'DCQCN'] },
      { id: 'pp_stage', label: 'Pipeline Par (PP)', sub: '1F1B micro-batch P2P send/recv',
        x: 656, y: 224, w: 142, h: 92, color: BLUE, shape: 'rect' },
      { id: 'fsdp_coll', label: 'FSDP / ZeRO-3', sub: 'AllGather W · ReduceScatter dW',
        x: 822, y: 224, w: 142, h: 92, color: TEAL, shape: 'rect' },

      { id: 'host_ddr5', label: 'Pinned Host DDR5', sub: 'CPU MMU mlock() · ~1.5s snapshot',
        x: 272, y: 436, w: 200, h: 88, color: AMBER, shape: 'rect',
        fields: ['PCIe 6 x16', '12ch DDR5'] },
      { id: 'ckpt_dpu', label: 'DPU NVMe-oF Drain', sub: 'Background async RDMA write',
        x: 538, y: 436, w: 178, h: 88, color: TEAL, shape: 'chip' },
      { id: 'plp_ssd', label: 'PLP NVMe eSSDs', sub: 'Capacitor-backed durable state',
        x: 784, y: 436, w: 180, h: 88, color: GREEN, shape: 'cyl' }
    ],
    edges: [
      { id: 'e-shard-gds', from: 'nvme_shards', to: 'gds_dma', label: 'NVMe-oF', color: GREEN,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-gds-hbm', from: 'gds_dma', to: 'hbm_act', label: 'P2P batch', color: TEAL,
        fromSide: 'right', toSide: 'left', via: [[238, 272], [238, 134]], labelAt: 0.5 },
      { id: 'e-hbm-tp', from: 'hbm_act', to: 'tensor_tp', bidir: true, color: PURPLE,
        fromSide: 'right', toSide: 'left', fromAt: 0.5, toAt: 0.5625 },
      { id: 'e-tp-nvlink', from: 'tensor_tp', to: 'nvlink_sw', bidir: true, label: '1.8 TB/s TP', color: PURPLE,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-tp-dpu', from: 'tensor_tp', to: 'dpu_rdma', bidir: true, label: 'RDMA', color: TEAL,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-dpu-pp', from: 'dpu_rdma', to: 'pp_stage', bidir: true, label: 'P2P activ', color: BLUE,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.23 },
      { id: 'e-dpu-fsdp', from: 'dpu_rdma', to: 'fsdp_coll', bidir: true, label: 'AG / RS', color: TEAL,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.77 },
      { id: 'e-fsdp-adam', from: 'fsdp_coll', to: 'adam_opt', label: 'sharded FP16/BF16 grads', color: TEAL,
        fromSide: 'bottom', toSide: 'bottom', toAt: 0.72, via: [[893, 350], [381, 350]], labelAt: 0.5 },
      { id: 'e-adam-hbm', from: 'adam_opt', to: 'hbm_act', label: 'BF16 W', color: BLUE,
        fromSide: 'top', toSide: 'bottom', fromAt: 0.5, toAt: 0.4722 },
      { id: 'e-opt-ddr5', from: 'adam_opt', to: 'host_ddr5', label: '~1.5s PCIe copy', color: AMBER,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.34, toAt: 0.26, labelAt: 0.64 },
      { id: 'e-ddr5-ckdpu', from: 'host_ddr5', to: 'ckpt_dpu', label: 'async', color: AMBER, style: 'dashed',
        fromSide: 'right', toSide: 'left' },
      { id: 'e-ckdpu-plp', from: 'ckpt_dpu', to: 'plp_ssd', label: 'NVMe-oF', color: GREEN, style: 'dashed',
        fromSide: 'right', toSide: 'left' }
    ],
    notes: [
      { x: 20, y: 408, w: 218, text: '3D Parallelism: 8-way TP stays inside 1.8 TB/s NVLink; PP & FSDP overlap over 800G RDMA rails.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'Frontier LLM pre-training maps 3D parallelism onto heterogeneous interconnects: NVLink handles latency-critical Tensor Parallelism, while 800G RDMA carries Pipeline and FSDP collectives.',
        nodes: [], edges: [] },
      { title: 'GDS Tokenized Batch Stream',
        text: 'GPUDirect Storage streams tokenized Parquet shards from NVMe-oF eSSDs over PCIe P2P DMA straight into GPU HBM3E, bypassing host CPU copies and page-cache bounce buffers.',
        nodes: ['nvme_shards', 'gds_dma', 'hbm_act'], edges: ['e-shard-gds', 'e-gds-hbm'] },
      { title: 'Forward Pass: TP on NVLink + PP on RDMA',
        text: 'GPU Tensor Cores execute FP8 GEMMs while 1.8 TB/s NVLink 5 switches run per-layer TP AllReduce inside the node; boundary activations cross racks via 800G RDMA Pipeline P2P.',
        nodes: ['hbm_act', 'tensor_tp', 'nvlink_sw', 'dpu_rdma', 'pp_stage'],
        edges: ['e-hbm-tp', 'e-tp-nvlink', 'e-tp-dpu', 'e-dpu-pp'], notes: [0] },
      { title: 'Backward Pass & FSDP Collectives',
        text: 'During backprop, FSDP / ZeRO-3 overlaps next-layer weight AllGather with gradient ReduceScatter across 800G RoCEv2 / InfiniBand DPUs, delivering each GPU its local gradient shard.',
        nodes: ['tensor_tp', 'dpu_rdma', 'fsdp_coll', 'adam_opt'],
        edges: ['e-tp-dpu', 'e-dpu-fsdp', 'e-fsdp-adam'] },
      { title: 'Sharded FP32 Optimizer Step',
        text: 'AdamW updates sharded FP32 master weights and momentum/variance states in local memory, then casts fresh BF16/FP8 model shards back into HBM3E for the next micro-batch.',
        nodes: ['adam_opt', 'hbm_act'], edges: ['e-adam-hbm'] },
      { title: 'Two-Stage Async NVMe-oF Checkpoint',
        text: 'Model and optimizer shards burst over PCIe 6.0 into mlock-pinned host DDR5 in ~1.5 s so GPUs resume immediately while DPUs flush snapshots asynchronously to PLP NVMe eSSDs.',
        nodes: ['adam_opt', 'host_ddr5', 'ckpt_dpu', 'plp_ssd'],
        edges: ['e-opt-ddr5', 'e-ddr5-ckdpu', 'e-ckdpu-plp'] }
    ]
  };

  /* ------------------------------------------------------------------
     2. ai-inference-prefill-decode — Disaggregated LLM Serving & HBF
     ------------------------------------------------------------------ */
  D['ai-inference-prefill-decode'] = {
    title: 'LLM Serving: Prefill vs Decode, KV-Cache & 3D HBF',
    subtitle: 'Compute-bound FP8 prefill · RDMA KV bridge · HBM3E + 3D HBF decode',
    groups: [
      { id: 'g-prefill', label: 'Prefill Cluster · Compute-Bound', x: 20, y: 50, w: 280, h: 492, color: BLUE },
      { id: 'g-bridge',  label: 'KV Transfer Bridge', x: 322, y: 50, w: 190, h: 492, color: TEAL },
      { id: 'g-decode',  label: 'Decode Cluster · Memory-Bandwidth-Bound', labelSide: 'right', x: 534, y: 50, w: 446, h: 492, color: PURPLE }
    ],
    nodes: [
      { id: 'prompt_in', label: 'Prompt Token Batch', sub: '4K–128K context tokens in parallel',
        x: 38, y: 84, w: 244, h: 74, color: SLATE, shape: 'pill' },
      { id: 'prefill_tc', label: 'Prefill Tensor Cores', sub: 'Parallel FP8 GEMM + FlashAttention-3',
        x: 38, y: 204, w: 244, h: 112, color: BLUE, shape: 'chip',
        bars: [{ label: 'TC', value: 0.95, text: 'Compute-bound' }, { label: 'OI', value: 0.88, text: '>300 FLOP/B' }] },
      { id: 'prefill_kv', label: 'Initial KV-Cache', sub: 'FP8 K,V blocks per layer & head',
        x: 38, y: 364, w: 236, h: 92, color: PURPLE, shape: 'stack',
        fields: ['Layers 0..L', 'Paged 16-tok'] },

      { id: 'kv_bridge', label: 'RDMA / NVLink Bridge', sub: '800G DPU zero-copy KV transfer',
        x: 336, y: 196, w: 162, h: 102, color: TEAL, shape: 'chip',
        fields: ['RoCEv2', 'NVLink', 'CXL'] },
      { id: 'prefix_cxl', label: 'CXL / DDR5 + NVMe', sub: 'Shared prefix KV pool & cold eSSD',
        x: 336, y: 368, w: 162, h: 142, color: AMBER, shape: 'cyl',
        fieldsDir: 'col', fields: ['CXL 3.1 DRAM Pool', 'NVMe Cold KV Tier'] },

      { id: 'decode_gpu', label: 'Decode Tensor / SMs', sub: '1 token/step · ~1–2 FLOP/byte',
        x: 572, y: 108, w: 164, h: 104, color: BLUE, shape: 'chip',
        bars: [{ label: 'TC', value: 0.14, text: '14% util' }, { label: 'BW', value: 0.96, text: 'BW-bound' }] },
      { id: 'moe_router', label: 'MoE Top-k Router', sub: 'Activates 2–8 of 256 sparse experts',
        x: 572, y: 256, w: 164, h: 88, color: INDIGO, shape: 'rect',
        fields: ['Gate Softmax', 'Top-k IDs'] },
      { id: 'token_loop', label: 'Token Decode Loop', sub: 'Sample + append KV',
        x: 572, y: 388, w: 164, h: 76, color: GREEN, shape: 'pill' },

      { id: 'hbm_decode', label: 'HBM3E Hot Tier', sub: 'Active W + PagedAttention KV',
        x: 806, y: 112, w: 152, h: 96, color: PURPLE, shape: 'stack',
        bars: [{ label: 'BW', value: 0.96, text: '>4.8 TB/s' }] },
      { id: 'hbf_decode', label: '3D HBF Stack (UCIe)', sub: '512 GB MoE experts + warm KV',
        x: 806, y: 254, w: 152, h: 92, color: INDIGO, shape: 'stack',
        fields: ['8–16× HBM', 'UCIe Link'] },
      { id: 'sse_out', label: 'Token Stream Out', sub: 'Low-TPOT SSE response',
        x: 806, y: 390, w: 160, h: 72, color: GREEN, shape: 'pill' }
    ],
    edges: [
      { id: 'e-pr-tc', from: 'prompt_in', to: 'prefill_tc', label: 'prompt', color: SLATE,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-tc-pkv', from: 'prefill_tc', to: 'prefill_kv', label: 'write K,V', color: PURPLE,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.4836, toAt: 0.5 },
      { id: 'e-pkv-br', from: 'prefill_kv', to: 'kv_bridge', label: 'ship KV', color: TEAL,
        fromSide: 'right', toSide: 'left', via: [[308, 418], [308, 247]], labelAt: 0.46 },
      { id: 'e-br-hbm', from: 'kv_bridge', to: 'hbm_decode', label: 'RDMA KV seed', color: TEAL,
        fromSide: 'top', toSide: 'top', via: [[417, 84], [882, 84]], labelAt: 0.36 },
      { id: 'e-cxl-br', from: 'prefix_cxl', to: 'kv_bridge', bidir: true, label: 'tier / hit', color: AMBER,
        fromSide: 'top', toSide: 'bottom' },
      { id: 'e-hbm-dec', from: 'hbm_decode', to: 'decode_gpu', bidir: true, label: 'KV+W', color: PURPLE,
        fromSide: 'left', toSide: 'right', fromAt: 0.5, toAt: 0.5 },
      { id: 'e-dec-moe', from: 'decode_gpu', to: 'moe_router', label: 'hidden', color: BLUE,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-moe-hbf', from: 'moe_router', to: 'hbf_decode', bidir: true, label: 'UCIe', color: INDIGO,
        fromSide: 'right', toSide: 'left', fromAt: 0.5, toAt: 0.5 },
      { id: 'e-hbf-hbm', from: 'hbf_decode', to: 'hbm_decode', label: 'expert W', color: INDIGO,
        fromSide: 'top', toSide: 'bottom', fromAt: 0.5, toAt: 0.4474 },
      { id: 'e-moe-loop', from: 'moe_router', to: 'token_loop', label: 'logits', color: GREEN,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-loop-dec', from: 'token_loop', to: 'decode_gpu', label: 'next tok', color: GREEN, style: 'dashed',
        fromSide: 'left', toSide: 'left', via: [[548, 426], [548, 160]], labelAt: 0.69 },
      { id: 'e-loop-out', from: 'token_loop', to: 'sse_out', label: 'SSE', color: GREEN,
        fromSide: 'right', toSide: 'left', fromAt: 0.5, toAt: 0.5 }
    ],
    notes: [
      { x: 36, y: 478, w: 248, text: 'Prefill processes N tokens at once (high arithmetic intensity), saturating Tensor Core TFLOP/s.' },
      { x: 564, y: 482, w: 402, text: 'Decode re-reads weights + KV-cache per token (>4.8 TB/s HBM3E), while 3D HBF holds 512 GB sparse MoE weights.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'Production LLM serving disaggregates compute-bound Prefill from memory-bandwidth-bound Decode, pairing >4.8 TB/s HBM3E with high-capacity 3D HBF and CXL prefix pools.',
        nodes: [], edges: [] },
      { title: 'Compute-Bound Prompt Prefill',
        text: 'Long prompts execute as large dense FP8 matrix-matrix multiplies and FlashAttention-3 passes, achieving >300 FLOP/byte to saturate GPU Tensor Cores while materializing initial K,V blocks.',
        nodes: ['prompt_in', 'prefill_tc', 'prefill_kv'], edges: ['e-pr-tc', 'e-tc-pkv'], notes: [0] },
      { title: 'Zero-Copy KV-Cache Transfer',
        text: 'Instead of stalling decode batches on prefill compute, 800G RDMA DPUs or NVLink bridges stream the newly generated paged KV-cache blocks directly into a Decode node’s HBM3E.',
        nodes: ['prefill_kv', 'kv_bridge', 'hbm_decode'], edges: ['e-pkv-br', 'e-br-hbm'] },
      { title: 'Bandwidth-Bound HBM3E Decode Loop',
        text: 'Autoregressive generation emits one token per step (~1–2 FLOP/byte), reading active weights and hot PagedAttention KV blocks from HBM3E at >4.8 TB/s on every single token.',
        nodes: ['hbm_decode', 'decode_gpu', 'moe_router', 'token_loop', 'sse_out'],
        edges: ['e-hbm-dec', 'e-dec-moe', 'e-moe-loop', 'e-loop-dec', 'e-loop-out'], notes: [1] },
      { title: 'MoE Sparse Expert Fetch from 3D HBF',
        text: 'When the MoE gate selects cold routed experts or warm long-context KV pages, high-density on-package 3D HBF (512 GB) streams pages over die-to-die UCIe into HBM3E.',
        nodes: ['moe_router', 'hbf_decode', 'hbm_decode'], edges: ['e-moe-hbf', 'e-hbf-hbm'] },
      { title: 'Multi-Tier Prefix KV-Cache Offload',
        text: 'Shared system prompts and multi-turn KV blocks evict cleanly across CXL 3.1 pooled DDR5 DRAM and enterprise NVMe eSSDs, restoring on cache hits to skip redundant prefill.',
        nodes: ['kv_bridge', 'prefix_cxl', 'hbm_decode'], edges: ['e-cxl-br', 'e-br-hbm'] }
    ]
  };

  /* ------------------------------------------------------------------
     3. ai-rag-pipeline — End-to-End Heterogeneous RAG Pipeline
     ------------------------------------------------------------------ */
  D['ai-rag-pipeline'] = {
    title: 'Retrieval-Augmented Generation (RAG) Heterogeneous Pipeline',
    subtitle: 'DPU TLS · DDR5 BM25 + CXL/NVMe ANN · GPU rerank · HBM3E/HBF prefix KV',
    groups: [
      { id: 'g-ing',  label: 'Query & Embed', x: 20, y: 50, w: 196, h: 490, color: SLATE },
      { id: 'g-ret',  label: 'Parallel Hybrid Retrieval', x: 248, y: 50, w: 260, h: 490, color: AMBER },
      { id: 'g-rank', label: 'Rerank & Prefix Cache', x: 540, y: 50, w: 214, h: 490, color: BLUE },
      { id: 'g-gen',  label: 'LLM Generation', x: 782, y: 50, w: 198, h: 490, color: PURPLE }
    ],
    nodes: [
      { id: 'dpu_tls', label: 'SmartNIC / DPU TLS', sub: 'HTTP/3 + kTLS inline decrypt',
        x: 34, y: 92, w: 168, h: 86, color: TEAL, shape: 'chip' },
      { id: 'embed_enc', label: 'Embedding Encoder', sub: 'GPU / CPU AMX → FP16 vector',
        x: 34, y: 236, w: 168, h: 98, color: BLUE, shape: 'chip',
        fields: ['d = 1024–4096', 'FP16'] },

      { id: 'bm25_ddr5', label: 'Lexical BM25 Index', sub: 'CPU SIMD + DDR5 posting lists',
        x: 264, y: 92, w: 228, h: 92, color: AMBER, shape: 'rect',
        fields: ['Inverted Index', 'WAND Top-50'] },
      { id: 'ann_cxl', label: 'Dense ANN (CXL DRAM)', sub: 'HNSW / IVF-PQ graph in CXL 3.1',
        x: 264, y: 236, w: 228, h: 98, color: PURPLE, shape: 'rect',
        fields: ['CXL 3.1 Pool', 'ANN Top-50'] },
      { id: 'diskann_ssd', label: 'NVMe eSSD DiskANN', sub: '4KB random reads · doc chunks',
        x: 264, y: 388, w: 228, h: 96, color: GREEN, shape: 'cyl' },

      { id: 'reranker', label: 'Cross-Encoder GPU', sub: 'Scores 100 → Top-8 chunks',
        x: 556, y: 92, w: 180, h: 98, color: BLUE, shape: 'chip',
        bars: [{ label: 'FP8', value: 0.85, text: '100→8' }] },
      { id: 'prompt_asm', label: 'Prompt Assembler', sub: 'System + cited chunks + query',
        x: 556, y: 242, w: 180, h: 92, color: SLATE, shape: 'rect' },
      { id: 'prefix_kv', label: 'Prefix KV-Cache', sub: 'Radix tree in HBM3E & 3D HBF',
        x: 556, y: 388, w: 176, h: 100, color: INDIGO, shape: 'stack',
        fields: ['HBM3E Hot', '3D HBF Warm'] },

      { id: 'llm_gen', label: 'LLM Generator GPU', sub: 'Tensor Cores + HBM3E decode',
        x: 798, y: 196, w: 166, h: 116, color: PURPLE, shape: 'chip',
        fieldsDir: 'col', fields: ['Delta Prefill', 'Grounded Decode'] },
      { id: 'rag_stream', label: 'Cited Token Stream', sub: 'Grounded SSE via DPU',
        x: 798, y: 398, w: 166, h: 82, color: GREEN, shape: 'pill' }
    ],
    edges: [
      { id: 'e-tls-emb', from: 'dpu_tls', to: 'embed_enc', label: 'query', color: SLATE,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-tls-bm25', from: 'dpu_tls', to: 'bm25_ddr5', label: 'terms', color: AMBER,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-emb-ann', from: 'embed_enc', to: 'ann_cxl', label: 'FP16', color: PURPLE,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-ann-ssd', from: 'ann_cxl', to: 'diskann_ssd', bidir: true, label: '4KB IOPS', color: GREEN,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-bm25-rr', from: 'bm25_ddr5', to: 'reranker', label: 'BM25-50', color: AMBER,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-ann-rr', from: 'ann_cxl', to: 'reranker', label: 'ANN-50', color: PURPLE,
        fromSide: 'right', toSide: 'left', toAt: 0.78, via: [[524, 285], [524, 168]], labelAt: 0.57 },
      { id: 'e-rr-asm', from: 'reranker', to: 'prompt_asm', label: 'top-8 chunks', color: BLUE,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-asm-kv', from: 'prompt_asm', to: 'prefix_kv', bidir: true, label: 'radix hash', color: INDIGO,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.5, toAt: 0.5114 },
      { id: 'e-asm-llm', from: 'prompt_asm', to: 'llm_gen', label: 'context', color: SLATE,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-kv-llm', from: 'prefix_kv', to: 'llm_gen', label: 'KV hit', color: INDIGO,
        fromSide: 'right', toSide: 'bottom', fromAt: 0.14, toAt: 0.28,
        via: [[768, 402], [768, 350], [844, 350]], labelAt: 0.66 },
      { id: 'e-llm-out', from: 'llm_gen', to: 'rag_stream', label: 'SSE', color: GREEN,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.72, toAt: 0.72 }
    ],
    notes: [
      { x: 32, y: 372, w: 172, text: 'Hybrid retrieval pairs exact BM25 keyword hits (SKUs, identifiers) with dense semantic recall.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'End-to-end RAG spans every datacenter tier: DPU TLS offload, CPU/GPU query embedding, parallel DDR5 + CXL + NVMe retrieval, GPU cross-encoder reranking, and KV-cached LLM generation.',
        nodes: [], edges: [] },
      { title: 'Query Ingress & Dense Embedding',
        text: 'A SmartNIC/DPU terminates TLS at line rate and forwards the query both to lexical tokenization and to a GPU or CPU-AMX encoder that produces a normalized FP16 embedding vector.',
        nodes: ['dpu_tls', 'embed_enc'], edges: ['e-tls-emb'] },
      { title: 'Parallel Hybrid BM25 + Tiered ANN Search',
        text: 'CPU cores scan DDR5 BM25 posting lists in parallel with dense ANN graph traversal over CXL 3.1 pooled DRAM and high-IOPS DiskANN 4 KiB reads from enterprise NVMe eSSDs.',
        nodes: ['dpu_tls', 'embed_enc', 'bm25_ddr5', 'ann_cxl', 'diskann_ssd'],
        edges: ['e-tls-bm25', 'e-emb-ann', 'e-ann-ssd'], notes: [0] },
      { title: 'Cross-Encoder GPU Reranking',
        text: 'Reciprocal-rank-fused top-100 candidates are scored jointly with the query by an FP8 Cross-Encoder on GPU Tensor Cores, filtering noisy passages down to the top-8 chunks.',
        nodes: ['bm25_ddr5', 'ann_cxl', 'reranker', 'prompt_asm'],
        edges: ['e-bm25-rr', 'e-ann-rr', 'e-rr-asm'] },
      { title: 'Prompt Assembly & Prefix KV-Cache Hit',
        text: 'The Prompt Assembler hashes shared system instructions and hot document chunks against a radix KV-cache across HBM3E and 3D HBF, reusing precomputed K,V blocks.',
        nodes: ['prompt_asm', 'prefix_kv', 'llm_gen'],
        edges: ['e-asm-kv', 'e-kv-llm', 'e-asm-llm'] },
      { title: 'Grounded LLM Decode Stream',
        text: 'Computing prefill only on uncached delta tokens, the LLM Generator decodes grounded tokens with inline source citations from HBM3E and streams them back via SSE.',
        nodes: ['llm_gen', 'rag_stream'], edges: ['e-llm-out'] }
    ]
  };

  /* ------------------------------------------------------------------
     4. ai-vector-db — Billion-Scale Vector DB & Tiered ANN Search
     ------------------------------------------------------------------ */
  D['ai-vector-db'] = {
    title: 'Vector Database & Billion-Scale ANN Search Architecture',
    subtitle: '1 GiB HugePage TLBs · DDR5/CXL HNSW & PQ · io_uring NVMe DiskANN · GPU CAGRA',
    groups: [
      { id: 'g-mem',  label: 'In-Memory Tier · DDR5 + CXL 3.1', x: 244, y: 50, w: 256, h: 290, color: AMBER },
      { id: 'g-nvme', label: 'High-IOPS NVMe Tier', x: 532, y: 50, w: 224, h: 290, color: GREEN },
      { id: 'g-gpu',  label: 'Exact Re-Scoring', x: 788, y: 50, w: 192, h: 290, color: BLUE },
      { id: 'g-comp', label: 'Background Index Build & ZNS/FDP Compaction', x: 244, y: 394, w: 736, h: 146, color: GREEN }
    ],
    nodes: [
      { id: 'q_vec', label: 'Query Vector (FP16)', sub: '1536-dim normalized query',
        x: 24, y: 88, w: 176, h: 88, color: SLATE, shape: 'pill' },
      { id: 'mmu_huge', label: 'CPU MMU + 1GB TLB', sub: 'HugePages stop 4KB TLB thrash',
        x: 24, y: 212, w: 176, h: 108, color: AMBER, shape: 'chip',
        fields: ['1 GiB PDPT', 'dTLB Hit'] },

      { id: 'hnsw_cxl', label: 'HNSW Graph (DDR5+CXL)', sub: 'Random pointer hops across layers',
        x: 260, y: 84, w: 224, h: 96, color: AMBER, shape: 'rect',
        fields: ['Upper HNSW', 'CXL 3.1 Pool'] },
      { id: 'pq_codes', label: 'PQ Compressed Codes', sub: '64–128B LUT scan in DRAM',
        x: 260, y: 228, w: 224, h: 92, color: PURPLE, shape: 'rect',
        fields: ['8-bit LUT', 'Cand IDs'] },

      { id: 'iouring_spdk', label: 'io_uring / SPDK Poll', sub: 'Async QD≥128 · zero-syscall',
        x: 548, y: 84, w: 192, h: 92, color: TEAL, shape: 'chip',
        fields: ['SQ/CQ Poll', '>3M IOPS'] },
      { id: 'diskann_nvme', label: 'DiskANN NVMe eSSDs', sub: '4KB reads: FP16 vec + metadata',
        x: 548, y: 224, w: 192, h: 96, color: GREEN, shape: 'cyl' },

      { id: 'cagra_gpu', label: 'SIMD / GPU CAGRA', sub: 'AVX-512 & HBM3E exact L2/cos',
        x: 804, y: 84, w: 160, h: 106, color: BLUE, shape: 'chip',
        fields: ['FP16 Exact', 'HBM3E'] },
      { id: 'topk_out', label: 'Exact Top-K Results', sub: 'Ranked IDs + JSON payload',
        x: 804, y: 240, w: 160, h: 80, color: GREEN, shape: 'pill' },

      { id: 'delta_mem', label: 'Fresh Vector MemTable', sub: 'Streaming inserts in DDR5',
        x: 264, y: 430, w: 196, h: 88, color: SLATE, shape: 'rect' },
      { id: 'graph_merge', label: 'Vamana / HNSW Merger', sub: 'GPU/CPU graph prune & PQ fit',
        x: 524, y: 430, w: 196, h: 88, color: BLUE, shape: 'chip' },
      { id: 'zns_fdp', label: 'ZNS / FDP NVMe eSSD', sub: 'Sequential zones · WAF ≈ 1.0',
        x: 784, y: 430, w: 176, h: 88, color: GREEN, shape: 'cyl' }
    ],
    edges: [
      { id: 'e-q-hnsw', from: 'q_vec', to: 'hnsw_cxl', label: 'query', color: SLATE,
        fromSide: 'right', toSide: 'left', fromAt: 0.5, toAt: 0.5 },
      { id: 'e-mmu-hnsw', from: 'mmu_huge', to: 'hnsw_cxl', label: '1GB PA', color: AMBER,
        fromSide: 'right', toSide: 'bottom', toAt: 0.25,
        via: [[228, 258], [228, 204], [316, 204]], labelAt: 0.76 },
      { id: 'e-hnsw-pq', from: 'hnsw_cxl', to: 'pq_codes', label: 'hop list', color: PURPLE,
        fromSide: 'bottom', toSide: 'top', fromAt: 0.74, toAt: 0.74 },
      { id: 'e-pq-io', from: 'pq_codes', to: 'iouring_spdk', label: 'cand IDs', color: TEAL,
        fromSide: 'right', toSide: 'left', via: [[516, 274], [516, 130]], labelAt: 0.5 },
      { id: 'e-io-nvme', from: 'iouring_spdk', to: 'diskann_nvme', bidir: true, label: '4KB NVMe', color: GREEN,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-nvme-cagra', from: 'diskann_nvme', to: 'cagra_gpu', label: 'FP16 vecs', color: BLUE,
        fromSide: 'right', toSide: 'left', via: [[772, 272], [772, 137]], labelAt: 0.48 },
      { id: 'e-cagra-topk', from: 'cagra_gpu', to: 'topk_out', label: 'exact L2', color: GREEN,
        fromSide: 'bottom', toSide: 'top' },
      { id: 'e-mem-merge', from: 'delta_mem', to: 'graph_merge', label: 'batch', color: SLATE, style: 'dashed',
        fromSide: 'right', toSide: 'left' },
      { id: 'e-merge-zns', from: 'graph_merge', to: 'zns_fdp', label: 'ZNS seq', color: GREEN, style: 'dashed',
        fromSide: 'right', toSide: 'left' },
      { id: 'e-zns-diskann', from: 'zns_fdp', to: 'diskann_nvme', label: 'swap shard', color: GREEN, style: 'dashed',
        fromSide: 'top', toSide: 'bottom', via: [[872, 366], [644, 366]], labelAt: 0.5 }
    ],
    notes: [
      { x: 24, y: 348, w: 196, text: 'Random HNSW hops span 100s of GiB: 1 GiB HugePages map 512 GiB in 512 TLB entries, eliminating page-walk stalls.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'Billion-scale vector databases combine 1 GiB HugePage-backed DDR5/CXL memory for compressed graph navigation with >3M IOPS NVMe DiskANN fetches and GPU/SIMD exact re-scoring.',
        nodes: [], edges: [] },
      { title: 'HNSW Pointer Hops & 1 GiB HugePage TLBs',
        text: 'Greedy HNSW graph traversal dereferences random pointers across hundreds of GiB in DDR5 and CXL 3.1 RAM; 1 GiB HugePages prevent CPU LLC and 4 KiB STLB page-walk thrashing.',
        nodes: ['q_vec', 'mmu_huge', 'hnsw_cxl'], edges: ['e-q-hnsw', 'e-mmu-hnsw'], notes: [0] },
      { title: 'Product Quantization (PQ) DRAM Scan',
        text: 'Asymmetric lookup-table scans evaluate 64–128 byte PQ codes entirely in DRAM bandwidth, pruning millions of neighbors down to a few hundred candidate vector IDs.',
        nodes: ['hnsw_cxl', 'pq_codes'], edges: ['e-hnsw-pq'] },
      { title: 'High-IOPS NVMe DiskANN Fetch',
        text: 'Linux io_uring or user-space SPDK poll queues issue parallel 4 KiB random reads (>3M IOPS) to enterprise NVMe eSSDs, fetching full FP16 vectors and filter metadata in one hop.',
        nodes: ['pq_codes', 'iouring_spdk', 'diskann_nvme'], edges: ['e-pq-io', 'e-io-nvme'] },
      { title: 'Exact AVX-512 / GPU CAGRA Re-Scoring',
        text: 'Full-precision candidate vectors stream into CPU AVX-512 units or GPU HBM3E (CAGRA Tensor Cores) to compute exact cosine/L2 distances and emit the final Top-K results.',
        nodes: ['diskann_nvme', 'cagra_gpu', 'topk_out'], edges: ['e-nvme-cagra', 'e-cagra-topk'] },
      { title: 'Background Merge to ZNS / FDP NVMe',
        text: 'Streaming vector inserts buffer in a DDR5 MemTable before GPU/CPU Vamana mergers write compacted graph segments sequentially to ZNS or FDP NVMe zones with WAF near 1.0.',
        nodes: ['delta_mem', 'graph_merge', 'zns_fdp', 'diskann_nvme'],
        edges: ['e-mem-merge', 'e-merge-zns', 'e-zns-diskann'] }
    ]
  };

  /* ------------------------------------------------------------------
     5. ai-finetuning-rlhf — QLoRA & RLHF / GRPO Reasoning Loops
     ------------------------------------------------------------------ */
  D['ai-finetuning-rlhf'] = {
    title: 'Post-Training: QLoRA & RLHF / GRPO Reasoning Loops',
    subtitle: '4-bit NF4 + paged DDR5/CXL AdamW · vLLM rollouts · CPU/GPU verifiers · 800G sync',
    groups: [
      { id: 'g-qlora', label: 'Top Plane · Parameter-Efficient QLoRA Adaptation', x: 20, y: 50, w: 960, h: 158, color: PURPLE },
      { id: 'g-grpo',  label: 'Bottom Plane · RLHF / GRPO Rollout, Verification & Policy Loop', x: 20, y: 274, w: 960, h: 270, color: TEAL }
    ],
    nodes: [
      { id: 'nf4_base', label: 'Frozen 4-bit NF4 Base', sub: 'HBM3E / 3D HBF · double-quant',
        x: 36, y: 84, w: 196, h: 94, color: INDIGO, shape: 'stack',
        fields: ['NF4 Weights', 'HBM3E / HBF'] },
      { id: 'lora_tc', label: 'Dequant + LoRA A×B', sub: 'BF16 Tensor Cores · rank r=16..64',
        x: 304, y: 88, w: 204, h: 102, color: BLUE, shape: 'chip',
        fields: ['NF4→BF16', '+ ΔW = B·A'] },
      { id: 'paged_opt', label: 'Paged AdamW State', sub: 'm, v for ~0.5% LoRA params',
        x: 572, y: 88, w: 172, h: 102, color: PURPLE, shape: 'rect',
        fields: ['HBM3E Pages', 'UVM Evict'] },
      { id: 'host_cxl_ram', label: 'Host DDR5 / CXL', sub: 'PCIe / CXL optimizer overflow',
        x: 808, y: 88, w: 156, h: 102, color: AMBER, shape: 'cyl' },

      { id: 'rollout_vllm', label: 'Rollout vLLM Actors', sub: 'GPU Tensor Cores + HBM3E KV',
        x: 36, y: 316, w: 204, h: 112, color: PURPLE, shape: 'chip',
        fields: ['G=16 CoT', 'FP8 Decode'] },
      { id: 'cpu_sandbox', label: 'CPU Verifier Sandbox', sub: 'x86/ARM + DDR5 code/math tests',
        x: 304, y: 304, w: 204, h: 78, color: AMBER, shape: 'rect' },
      { id: 'gpu_rm', label: 'Reward & Ref GPU', sub: 'PRM score + frozen KL logprob',
        x: 304, y: 408, w: 204, h: 78, color: ROSE, shape: 'chip' },
      { id: 'grpo_adv', label: 'GRPO Advantage + KL', sub: 'Group z-score − β·D_KL',
        x: 572, y: 316, w: 172, h: 112, color: BLUE, shape: 'rect',
        fieldsDir: 'col', fields: ['Â_i = (r−μ)/σ', 'Clip Objective'] },
      { id: 'policy_rdma', label: '800G Policy Trainer', sub: 'FSDP AllReduce + NCCL sync',
        x: 808, y: 316, w: 156, h: 112, color: TEAL, shape: 'chip',
        fields: ['RoCEv2 / IB', 'Weight Bcast'] }
    ],
    edges: [
      { id: 'e-nf4-lora', from: 'nf4_base', to: 'lora_tc', label: 'NF4', color: INDIGO,
        fromSide: 'right', toSide: 'left', fromAt: 0.5, toAt: 0.5 },
      { id: 'e-lora-opt', from: 'lora_tc', to: 'paged_opt', bidir: true, label: 'dW / ΔW', color: PURPLE,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-opt-ddr', from: 'paged_opt', to: 'host_cxl_ram', bidir: true, label: 'PCIe/CXL', color: AMBER, style: 'dashed',
        fromSide: 'right', toSide: 'left' },

      { id: 'e-roll-cpu', from: 'rollout_vllm', to: 'cpu_sandbox', label: 'traces', color: AMBER,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-roll-rm', from: 'rollout_vllm', to: 'gpu_rm', label: 'tokens', color: ROSE,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-cpu-adv', from: 'cpu_sandbox', to: 'grpo_adv', label: 'r_verif', color: AMBER,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-rm-adv', from: 'gpu_rm', to: 'grpo_adv', label: 'KL+PRM', color: ROSE,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-adv-pol', from: 'grpo_adv', to: 'policy_rdma', label: 'dL/dθ', color: BLUE,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-pol-opt', from: 'policy_rdma', to: 'paged_opt', label: 'KL-reg policy grads', color: TEAL,
        fromSide: 'top', toSide: 'bottom', via: [[886, 240], [658, 240]], labelAt: 0.5 },
      { id: 'e-sync-roll', from: 'policy_rdma', to: 'rollout_vllm', label: '800G RDMA weight broadcast to vLLM actors', color: TEAL,
        fromSide: 'bottom', toSide: 'bottom', via: [[886, 518], [138, 518]], labelAt: 0.5 }
    ],
    notes: [
      { x: 36, y: 218, w: 472, text: '70B QLoRA fits in ~42 GB (35 GB NF4 base + LoRA + KV), while GRPO decouples inference rollout GPUs from FSDP policy trainers.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'Post-training combines memory-frugal QLoRA adapters with heterogeneous RLHF / GRPO loops that cycle between high-throughput vLLM rollout actors, CPU/GPU verifiers, and RDMA policy trainers.',
        nodes: [], edges: [] },
      { title: 'On-the-Fly NF4 Dequantization & LoRA',
        text: 'Frozen 4-bit NF4 base weights reside in HBM3E or 3D HBF and dequantize to BF16 inside GPU registers during GEMMs, while gradients update only low-rank FP16/BF16 LoRA matrices A×B.',
        nodes: ['nf4_base', 'lora_tc'], edges: ['e-nf4-lora'], notes: [0] },
      { title: 'Paged AdamW Overflow to Host DDR5 / CXL',
        text: 'When long reasoning sequences spike activation memory in HBM3E, CUDA Unified Memory transparently evicts paged AdamW optimizer states over PCIe/CXL into host DDR5 DRAM.',
        nodes: ['lora_tc', 'paged_opt', 'host_cxl_ram'], edges: ['e-lora-opt', 'e-opt-ddr'] },
      { title: 'GRPO Candidate Reasoning Rollouts',
        text: 'Disaggregated vLLM actor GPUs sample groups of G=16–64 long chain-of-thought completions per prompt, heavily stressing HBM3E KV-cache capacity and decode bandwidth.',
        nodes: ['rollout_vllm'], edges: [] },
      { title: 'Heterogeneous CPU Sandbox & GPU Reward Scoring',
        text: 'CPU + DDR5 sandboxes execute deterministic code tests and math verifiers in parallel with GPU Process Reward and frozen reference logprob models to form group-normalized advantages.',
        nodes: ['rollout_vllm', 'cpu_sandbox', 'gpu_rm', 'grpo_adv'],
        edges: ['e-roll-cpu', 'e-roll-rm', 'e-cpu-adv', 'e-rm-adv'] },
      { title: 'Policy Gradient Update & 800G Weight Sync',
        text: 'Policy Trainer GPUs aggregate KL-regularized gradients via 800G RDMA to step policy/LoRA weights, then broadcast fresh weights over NCCL/RDMA directly into rollout vLLM HBM3E.',
        nodes: ['grpo_adv', 'policy_rdma', 'paged_opt', 'lora_tc', 'rollout_vllm'],
        edges: ['e-adv-pol', 'e-pol-opt', 'e-lora-opt', 'e-sync-roll'] }
    ]
  };

  /* ------------------------------------------------------------------
     6. ai-data-checkpoint-pipeline — Multimodal Ingest & Checkpointing
     ------------------------------------------------------------------ */
  D['ai-data-checkpoint-pipeline'] = {
    title: 'Multimodal Data Ingest & Two-Stage Checkpointing',
    subtitle: 'DPU ingest · SIMD CPU prep · GDS PCIe P2P · DDR5 → PLP NVMe snapshots',
    groups: [
      { id: 'g-ingest', label: 'Top Lane · Multimodal Data Ingestion, Curation & GDS Streaming', x: 20, y: 50, w: 960, h: 164, color: BLUE },
      { id: 'g-ckpt2',  label: 'Bottom Lane · Two-Stage Fault-Tolerant Checkpointing (Zero GPU Stall)', labelSide: 'right', x: 20, y: 294, w: 960, h: 248, color: PURPLE }
    ],
    nodes: [
      { id: 'raw_lake', label: 'Raw Multimodal Lake', sub: 'Web, video, code · NVMe-oF',
        x: 32, y: 86, w: 142, h: 102, color: SLATE, shape: 'cyl' },
      { id: 'ingest_dpu', label: 'SmartNIC / DPU', sub: 'RDMA + line-rate TLS decrypt',
        x: 224, y: 86, w: 144, h: 102, color: TEAL, shape: 'chip',
        fields: ['400/800G', 'Crypto'] },
      { id: 'cpu_prep', label: 'CPU Cluster + DDR5', sub: 'MinHash dedup, filter, BPE, decode',
        x: 418, y: 86, w: 184, h: 102, color: AMBER, shape: 'rect',
        fields: ['Dedup', 'Qual', 'BPE'] },
      { id: 'shard_ssd', label: 'NVMe eSSD Shards', sub: 'Parquet / WebDataset tar',
        x: 652, y: 86, w: 144, h: 102, color: GREEN, shape: 'cyl' },
      { id: 'gds_p2p', label: 'GDS PCIe 6.0 P2P', sub: 'Zero-CPU DMA engine',
        x: 846, y: 86, w: 120, h: 102, color: BLUE, shape: 'chip',
        fields: ['SPDK P2P'] },

      { id: 'gpu_hbm', label: 'GPU HBM3E State', sub: 'Weights, AdamW & RNG state',
        x: 32, y: 332, w: 178, h: 96, color: PURPLE, shape: 'stack',
        fields: ['HBM3E', 'Tensor SMs'] },
      { id: 'pinned_ddr5', label: 'Pinned Host DDR5', sub: 'mlock() staging ring buffer',
        x: 308, y: 336, w: 196, h: 104, color: AMBER, shape: 'rect',
        fields: ['12ch DDR5', 'Page-Locked'] },
      { id: 'async_dpu', label: 'DPU NVMe-oF Engine', sub: 'Async RDMA flush + CRC32C',
        x: 580, y: 336, w: 168, h: 104, color: TEAL, shape: 'chip',
        fields: ['800G RDMA', 'Offload'] },
      { id: 'plp_essd', label: 'PLP NVMe eSSDs', sub: 'Capacitor-backed durable commit',
        x: 816, y: 336, w: 150, h: 104, color: GREEN, shape: 'cyl' }
    ],
    edges: [
      { id: 'e-lake-dpu', from: 'raw_lake', to: 'ingest_dpu', label: 'RDMA', color: TEAL,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-dpu-cpu', from: 'ingest_dpu', to: 'cpu_prep', label: 'raw', color: AMBER,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-cpu-ssd', from: 'cpu_prep', to: 'shard_ssd', label: 'shards', color: GREEN,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-ssd-gds', from: 'shard_ssd', to: 'gds_p2p', label: 'NVMe', color: BLUE,
        fromSide: 'right', toSide: 'left' },
      { id: 'e-gds-gpu', from: 'gds_p2p', to: 'gpu_hbm', label: 'GPUDirect Storage PCIe P2P DMA → GPU HBM3E', color: BLUE,
        fromSide: 'bottom', toSide: 'top', via: [[906, 252], [121, 252]], labelAt: 0.5 },

      { id: 'e-gpu-ddr', from: 'gpu_hbm', to: 'pinned_ddr5', label: '~1.5s PCIe', color: PURPLE,
        fromSide: 'right', toSide: 'left', fromAt: 0.5, toAt: 0.5 },
      { id: 'e-ddr-ack', from: 'pinned_ddr5', to: 'gpu_hbm', label: 'ACK → resume training immediately', color: GREEN, style: 'dashed',
        fromSide: 'bottom', toSide: 'bottom', via: [[406, 488], [125, 488]], labelAt: 0.5 },
      { id: 'e-ddr-dpu', from: 'pinned_ddr5', to: 'async_dpu', label: 'async drain', color: AMBER, style: 'dashed',
        fromSide: 'right', toSide: 'left' },
      { id: 'e-dpu-plp', from: 'async_dpu', to: 'plp_essd', label: 'NVMe-oF', color: GREEN, style: 'dashed',
        fromSide: 'right', toSide: 'left' }
    ],
    notes: [
      { x: 540, y: 462, w: 424, text: 'Stage-1 local PCIe 6.0 → DDR5 copy takes ~1.5 s; PLP tantalum capacitors guarantee SSD write-buffer flush on rack power loss.' }
    ],
    steps: [
      { title: 'Overview',
        text: 'Keeping frontier GPUs above 90% utilization requires a zero-copy multimodal ingest pipeline on the way in and a two-stage asynchronous checkpoint engine on the way out.',
        nodes: [], edges: [] },
      { title: 'Line-Rate DPU Multimodal Ingest',
        text: 'SmartNICs / DPUs pull raw web, code, audio, and video objects from NVMe-oF lakes over 400/800G RDMA, performing hardware TLS/IPsec decryption directly into host DDR5.',
        nodes: ['raw_lake', 'ingest_dpu', 'cpu_prep'], edges: ['e-lake-dpu', 'e-dpu-cpu'] },
      { title: 'CPU + DDR5 Dedup, Filtering & BPE',
        text: 'High-core-count CPUs run SIMD MinHash deduplication, quality classifiers, media decode, and BPE tokenization across high-bandwidth DDR5, writing shuffled Parquet/WebDataset shards to NVMe eSSDs.',
        nodes: ['cpu_prep', 'shard_ssd'], edges: ['e-cpu-ssd'] },
      { title: 'GPUDirect Storage P2P into HBM3E',
        text: 'During training, GPUDirect Storage transfers pre-tokenized shards from local or NVMe-oF eSSDs over PCIe 6.0 P2P directly into GPU HBM3E without touching host CPU caches.',
        nodes: ['shard_ssd', 'gds_p2p', 'gpu_hbm'], edges: ['e-ssd-gds', 'e-gds-gpu'] },
      { title: 'Stage-1 Fast Snapshot to Pinned DDR5 (~1.5 s)',
        text: 'On checkpoint intervals, GPU HBM3E model and AdamW shards burst over PCIe 6.0 into mlock-pinned host DDR5 RAM in ~1–2 seconds; once staged, training resumes immediately.',
        nodes: ['gpu_hbm', 'pinned_ddr5'], edges: ['e-gpu-ddr', 'e-ddr-ack'], notes: [0] },
      { title: 'Stage-2 Async Flush to PLP NVMe eSSDs',
        text: 'While GPUs compute the next steps, DPUs asynchronously drain pinned DDR5 buffers over NVMe-oF to enterprise eSSDs backed by Power-Loss Protection (PLP) capacitors.',
        nodes: ['pinned_ddr5', 'async_dpu', 'plp_essd'], edges: ['e-ddr-dpu', 'e-dpu-plp'], notes: [0] }
    ]
  };

})();
