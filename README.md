# Guy Medalsi (`@guymdls`) — Personal Engineering Hub & Interactive Labs

**Live Site:** [https://guymdls.github.io/](https://guymdls.github.io/)

Personal engineering profile and modular interactive hardware/systems platform for **Guy Medalsi** — Staff SW Engineer, SSD Flash Product at SanDisk (Beer Yaakov, Israel).

## 4-Module Engineering Suite

- **[ArchStack](https://guymdls.github.io/archstack/)** — Interactive 23-plate computer architecture and NVMe topology explorer (L1–L4) covering compute, PCIe/CXL interconnects, host OS I/O, and enterprise NVMe deployments. ([Source Repo](https://github.com/guymdls/computing-architecture-atlas))
- **[SpecLab](https://guymdls.github.io/speclab/)** — Dedicated industry specification 3D cutaway explorer with 16 interactive hardware models spanning NVM Express Base Specification Rev. 2.4 and OCP HBF Architecture Specification v0.7.0. ([Source Repo](https://github.com/guymdls/speclab))
- **[AIStack](https://guymdls.github.io/aistack/)** — 6 standalone interactive architecture plates detailing AI workload data paths: Pre-Training, LLM Prefill/Decode & KV-Cache, RAG, Vector DB / DiskANN, SFT/LoRA/RLHF, and Ingestion & Checkpointing. ([Source Repo](https://github.com/guymdls/aistack))
- **[NVMe 3D Hardware Lab](https://guymdls.github.io/ssd-3d/)** — Dual-layout Three.js WebGL 3D hardware lab featuring:
  - **Layout 1 (Device):** [`./ssd-3d/index.html`](./ssd-3d/index.html) — Exploded Enterprise NVMe eSSD device cutaway, raycast component inspection, 4KB Read / ONFI / PLP power-fail flush animations, and thermal heatmap.
  - **Layout 2 (System):** [`./ssd-3d/system.html`](./ssd-3d/system.html) — Full System Host ↔ eSSD & NVMe-MI Out-of-Band (OOB) management topology view.

## Updating Content & Adding Modules

All profile data, LinkedIn career timeline, education, skills, certifications, and the unified project/lab registry live in [`js/profile-data.js`](./js/profile-data.js). Add a new module by appending an entry to `GUY_PROFILE.projects`.
