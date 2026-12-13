/* ============================================================================
 * Enterprise Server Platform — Host <-> NVMe eSSD & Out-of-Band NVMe-MI
 * Interactive 3D WebGL CAD Engine (Three.js r147 Classic Global)
 * 12 Clickable, Explodable Platform Assemblies + 4 Protocol Simulations
 * ========================================================================== */
(function () {
  'use strict';

  var COMPONENTS = window.SYSTEM_3D_COMPONENTS || [];
  var COMP_BY_ID = window.SYSTEM_3D_COMPONENTS_BY_ID || {};
  var CAMERA_PRESETS = window.SYSTEM_CAMERA_PRESETS || {};
  var SIM_BANNERS = window.SYSTEM_SIM_BANNERS || {};

  // ---------- Application State ----------
  var state = {
    selectedId: 'nvme-mi-oob-bus',
    hoveredId: null,
    viewMode: 'standard',  // standard | xray | traces
    simMode: 'inspect',    // inspect | inband | nvmemi | standby
    targetExplode: 0,
    currentExplode: 0,
    showLabels: true,
    autoRotate: false,
    activePreset: 'iso'
  };

  // ---------- Scene Globals ----------
  var container, renderer, scene, camera, controls;
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2(-99, -99);
  var pointerDownPos = { x: 0, y: 0 };
  var clock = new THREE.Clock();

  var rootGroup = new THREE.Group();
  var assemblies = {};                  // id -> { group, basePos, explodeVec, anchorLocal }
  var pickableMeshes = [];
  var componentMeshes = {};             // id -> Mesh[]
  var originalMatProps = new WeakMap(); // Material -> snapshot
  var explodeGuidesGroup = new THREE.Group();

  // Special animated & view-mode sub-groups
  var cpuIhsGroup = null;
  var ddr5SticksGroup = null;
  var xrayShellMeshes = [];
  var xrayWireLines = [];
  var traceGroups = {
    pcie: [],
    ddr5: [],
    oob: [],
    ctrl: [],
    v12: [],
    v33aux: []
  };
  var structuralMeshes = [];
  var power12vMeshes = [];
  var power33auxMeshes = [];

  // Live Status LED Meshes
  var leds = {
    essdAct: null,
    essdOob: null,
    bmcHeartbeat: null,
    ethLink: null,
    ethAct: null,
    v12Led: null,
    v33Led: null
  };

  // Live 3D Signal Pulse System
  var simPulseGroup = new THREE.Group();
  var activePulses = [];

  // Smooth Camera Glide State
  var camAnim = {
    active: false,
    progress: 0,
    duration: 0.72,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endTarget: new THREE.Vector3()
  };

  // UI DOM References
  var dom = {};
  var calloutPins = {};

  // ============================================================================
  // 1. PROCEDURAL HIGH-RES CANVAS TEXTURES
  // ============================================================================
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function finishTexture(canvas, isColor, repeatX, repeatY) {
    var tex = new THREE.CanvasTexture(canvas);
    if (isColor) {
      if ('colorSpace' in tex && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else if ('encoding' in tex && THREE.sRGBEncoding) {
        tex.encoding = THREE.sRGBEncoding;
      }
    }
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    if (renderer) {
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    tex.needsUpdate = true;
    return tex;
  }

  function createBrushedMetalTextures() {
    var c = makeCanvas(512, 512);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#d3dbe4';
    ctx.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 1600; i++) {
      var y = Math.random() * 512;
      var x = Math.random() * 512;
      var len = 36 + Math.random() * 180;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(100,116,139,0.11)';
      ctx.fillRect(x, y, len, 1 + Math.random());
    }
    var map = finishTexture(c, true, 2, 2);

    var rc = makeCanvas(512, 512);
    var rctx = rc.getContext('2d');
    rctx.fillStyle = '#5c5c5c';
    rctx.fillRect(0, 0, 512, 512);
    for (var j = 0; j < 1200; j++) {
      var v = 74 + Math.floor(Math.random() * 44);
      rctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      rctx.fillRect(Math.random() * 512, Math.random() * 512, 30 + Math.random() * 150, 1.2);
    }
    var rough = finishTexture(rc, false, 2, 2);
    return { map: map, roughnessMap: rough };
  }

  function createMotherboardTopTexture() {
    var W = 2048, H = 1384;
    var c = makeCanvas(W, H);
    var ctx = c.getContext('2d');

    // Deep enterprise server slate-teal PCB solder mask
    ctx.fillStyle = '#12292d';
    ctx.fillRect(0, 0, W, H);

    // Subtle fiberglass weave grid
    ctx.strokeStyle = 'rgba(255,255,255,0.024)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 16) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = 0; gy < H; gy += 16) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // World X [-7.4..+7.4] -> [0..W], World Z [-5.0..+5.0] -> [0..H]
    function px(wx) { return ((wx + 7.4) / 14.8) * W; }
    function pz(wz) { return ((wz + 5.0) / 10.0) * H; }

    // Internal ground plane copper sheen
    ctx.fillStyle = '#18373d';
    ctx.fillRect(px(-7.15), pz(-4.72), px(7.15) - px(-7.15), pz(4.72) - pz(-4.72));

    // Perimeter keep-out dark frame
    ctx.strokeStyle = '#0c1c1f';
    ctx.lineWidth = 22;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // Subtle under-mask domain zone tints (super refined!)
    // Host In-Band Zone (upper left/center)
    ctx.fillStyle = 'rgba(14, 165, 233, 0.055)';
    ctx.fillRect(px(-5.55), pz(-3.95), px(3.15) - px(-5.55), pz(3.50) - pz(-3.95));

    // OOB NVMe-MI Management Zone (front center-right)
    ctx.fillStyle = 'rgba(16, 185, 129, 0.085)';
    ctx.fillRect(px(-1.15), pz(1.25), px(3.25) - px(-1.15), pz(4.55) - pz(1.25));

    // Under-mask subtle etched copper traces: CPU <-> DDR5
    ctx.strokeStyle = '#1f566e';
    ctx.lineWidth = 3.2;
    for (var m = 0; m < 28; m++) {
      var mx = px(-5.15 + m * 0.105);
      ctx.beginPath();
      ctx.moveTo(mx, pz(-0.15));
      ctx.lineTo(mx + (m % 2 === 0 ? 8 : -8), pz(0.45));
      ctx.lineTo(mx, pz(1.05));
      ctx.stroke();
    }

    // Under-mask subtle PCIe serpentine lanes: CPU -> Retimer -> Backplane
    ctx.strokeStyle = '#1e5b78';
    ctx.lineWidth = 3.6;
    for (var l = 0; l < 12; l++) {
      var lz = -2.10 + l * 0.10;
      ctx.beginPath();
      ctx.moveTo(px(-2.15), pz(lz));
      ctx.lineTo(px(-1.20), pz(lz));
      ctx.lineTo(px(-0.95), pz(lz + 0.04));
      ctx.lineTo(px(-0.70), pz(lz - 0.04));
      ctx.lineTo(px(-0.45), pz(lz));
      ctx.lineTo(px(3.30), pz(lz));
      ctx.stroke();
    }

    // Under-mask emerald NVMe-MI OOB management silkscreen corridor
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(px(-1.05), pz(1.38), px(3.22) - px(-1.05), pz(4.15) - pz(1.38));
    ctx.setLineDash([]);

    // Gleaming ENIG gold stitching vias around board perimeter & planes
    function drawVia(vx, vy, rad) {
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(vx, vy, rad, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0c1c1f';
      ctx.beginPath(); ctx.arc(vx, vy, rad * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    for (var vx = -6.9; vx <= 6.9; vx += 0.48) {
      drawVia(px(vx), pz(-4.72), 4.8);
      drawVia(px(vx), pz(4.72), 4.8);
    }
    for (var vz = -4.2; vz <= 4.2; vz += 0.48) {
      drawVia(px(-7.12), pz(vz), 4.8);
      drawVia(px(7.12), pz(vz), 4.8);
    }

    // 6 Plated Mounting Holes matching chassis standoffs
    var holes = [[-6.85, -4.45], [0.0, -4.45], [6.85, -4.45], [-6.85, 4.45], [3.0, 4.45], [6.85, 4.45]];
    holes.forEach(function (h) {
      var hx = px(h[0]), hy = pz(h[1]);
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(hx, hy, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#081214';
      ctx.beginPath(); ctx.arc(hx, hy, 16, 0, Math.PI * 2); ctx.fill();
    });

    // Crisp White Engineering Silkscreen Outlines & Zone Designators
    ctx.strokeStyle = 'rgba(226, 240, 248, 0.72)';
    ctx.fillStyle = 'rgba(235, 247, 255, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.font = 'bold 21px ui-monospace, Menlo, monospace';

    function silkBox(x1, z1, x2, z2, label, colorOverride) {
      var bx1 = px(x1), by1 = pz(z1), bw = px(x2) - bx1, bh = pz(z2) - by1;
      ctx.strokeStyle = colorOverride || 'rgba(226, 240, 248, 0.72)';
      ctx.strokeRect(bx1, by1, bw, bh);
      if (label) {
        ctx.fillStyle = colorOverride || 'rgba(235, 247, 255, 0.90)';
        ctx.fillText(label, bx1 + 8, by1 - 9);
      }
    }

    silkBox(-5.38, -3.28, -2.12, -0.02, 'U1 HOST CPU · PCIe RC + IOMMU');
    silkBox(-5.55, 0.76, -1.95, 3.32, 'DIMM A0-D0 · DDR5 SQ/CQ & DMA');
    silkBox(-0.45, -2.55, 1.75, -0.55, 'U4 PCIe GEN5/6 RETIMER');
    silkBox(-1.02, 1.50, 2.02, 4.02, 'J_DCSCM · OCP DC-SCM 2.0 BMC', 'rgba(110, 231, 183, 0.92)');
    silkBox(2.12, -0.08, 3.06, 1.04, 'U9 VPD/TMP', 'rgba(110, 231, 183, 0.90)');
    silkBox(-1.45, -3.92, 2.85, -3.02, 'CLK / PERST# / PWRDIS', 'rgba(196, 181, 253, 0.90)');
    silkBox(-7.05, -3.72, -5.65, 0.55, '12V MAIN VRM', 'rgba(252, 211, 77, 0.90)');
    silkBox(-7.05, 0.95, -5.65, 2.65, '3.3VAUX STBY', 'rgba(103, 232, 249, 0.92)');
    silkBox(3.18, -3.38, 7.22, 2.55, 'BAY 0 · U.2 / E3.S NVMe eSSD');

    // Board Engineering Silkscreen Legend
    ctx.font = 'bold 24px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
    ctx.fillText('GM-SRV-NVME-SYS · 16-LAYER MEGTRON-7 · OCP DC-MHS · IN-BAND PCIe + OOB NVMe-MI', px(-5.25), pz(-4.46));

    ctx.font = 'bold 19px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(110, 231, 183, 0.95)';
    ctx.fillText('NVMe-MI OOB · MCTP / SMBus / I3C', px(0.92), pz(4.42));
    ctx.fillStyle = 'rgba(103, 232, 249, 0.95)';
    ctx.fillText('3.3VAUX ALWAYS-ON STANDBY RAIL', px(-5.55), pz(4.44));

    return finishTexture(c, true);
  }

  function createMotherboardEdgeTexture() {
    var c = makeCanvas(256, 64);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#153438';
    ctx.fillRect(0, 0, 256, 64);
    for (var layer = 0; layer < 16; layer++) {
      var y = 3 + layer * 3.7;
      ctx.fillStyle = (layer % 2 === 0) ? '#cf9246' : '#265359';
      ctx.fillRect(0, y, 256, (layer === 3 || layer === 7 || layer === 11 || layer === 14) ? 2.2 : 1.3);
    }
    return finishTexture(c, true, 16, 1);
  }

  function createCpuDieTexture() {
    var S = 1024;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#101a30');
    bg.addColorStop(0.5, '#192a4a');
    bg.addColorStop(1, '#112438');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
    ctx.lineWidth = 1;
    for (var i = 0; i < S; i += 16) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
    }

    function block(x, y, w, h, fill, border, title, sub, cx, cy) {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);
      if (cx && cy) {
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        var pad = 10;
        var cw = (w - pad * 2) / cx;
        var ch = (h - pad * 2) / cy;
        for (var ix = 0; ix < cx; ix++) {
          for (var iy = 0; iy < cy; iy++) {
            ctx.fillRect(x + pad + ix * cw + 2, y + pad + iy * ch + 2, cw - 4, ch - 4);
          }
        }
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
      ctx.fillText(title, x + 16, y + 40);
      if (sub) {
        ctx.fillStyle = '#bae6fd';
        ctx.font = '600 19px ui-monospace, Menlo, monospace';
        ctx.fillText(sub, x + 16, y + 68);
      }
    }

    // Top-Left: Host CPU Compute Core Complex
    block(24, 24, 620, 440, '#2a2356', '#a78bfa', 'HOST CPU CORE COMPLEX', 'NVMe Driver · SQ Submission · MSI-X', 8, 5);
    // Center: L3 Cache / DDIO + APIC Interrupt Controller
    block(24, 486, 620, 210, '#1e3a5f', '#60a5fa', 'SHARED L3 / DDIO + APIC', 'Direct Data I/O · Lock-Free Queues', 8, 2);
    // Bottom (+Z facing DDR5 DIMMs): Integrated Memory Controller
    block(24, 718, 620, 282, '#163c5e', '#38bdf8', 'DDR5-6400 IMC', 'SQ / CQ Rings · PRP / SGL · DMA Pages', 8, 3);
    // Right (+X facing PCIe Retimer): PCIe Gen5/6 Root Complex + IOMMU
    block(666, 24, 334, 976, '#134e4a', '#2dd4bf', 'PCIe GEN5/6', 'ROOT COMPLEX', 3, 14);
    ctx.fillStyle = '#99f6e4';
    ctx.font = 'bold 22px ui-monospace, Menlo, monospace';
    ctx.fillText('IOMMU / VT-d', 682, 126);
    ctx.fillText('BAR0 MMIO', 682, 162);
    ctx.fillText('DMA ENGINE', 682, 198);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, S - 16, S - 16);
    return finishTexture(c, true);
  }

  function createCpuIhsTexture() {
    var S = 512;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#cfd7e0');
    grad.addColorStop(0.5, '#e2e8f0');
    grad.addColorStop(1, '#bcc6d3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    for (var i = 0; i < 800; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(71,85,105,0.08)';
      ctx.fillRect(Math.random() * S, Math.random() * S, 50 + Math.random() * 140, 1.2);
    }
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, S - 40, S - 40);

    // Pin 1 corner
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(36, 36); ctx.lineTo(80, 36); ctx.lineTo(36, 80); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 40px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('SERVER HOST CPU', 48, 165);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 28px ui-monospace, Menlo, monospace';
    ctx.fillText('PCIe GEN5/6 ROOT COMPLEX', 48, 224);
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px ui-monospace, Menlo, monospace';
    ctx.fillText('IOMMU · 8-CH DDR5 IMC', 48, 274);
    ctx.fillText('BAR0 DOORBELL · MSI-X', 48, 310);

    return finishTexture(c, true);
  }

  function createDimmLabelTexture(title, sub, accentHex) {
    var W = 1024, H = 256;
    var c = makeCanvas(W, H);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#16202e');
    g.addColorStop(0.5, '#1e2c3e');
    g.addColorStop(1, '#131c28');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Top color-coded architectural stripe
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, W, 22);

    // Subtle IC package silhouette bars along bottom
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (var i = 0; i < 8; i++) {
      ctx.fillRect(28 + i * 122, 164, 96, 68);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 48px ui-monospace, Menlo, monospace';
    ctx.fillText(title, 34, 96);

    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 30px ui-monospace, Menlo, monospace';
    ctx.fillText(sub, 34, 146);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    return finishTexture(c, true);
  }

  function createRetimerLidTexture() {
    var S = 512;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#263242');
    g.addColorStop(0.5, '#334155');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, S, 24);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, S - 28, S - 28);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px ui-monospace, Menlo, monospace';
    ctx.fillText('PCIe GEN5/6', 44, 152);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 40px ui-monospace, Menlo, monospace';
    ctx.fillText('RETIMER / SW', 44, 212);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 24px ui-monospace, Menlo, monospace';
    ctx.fillText('32/64 GT/s · PAM4 EQ', 44, 286);
    ctx.fillText('BAR0 · DMA TLP · MSI-X', 44, 326);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('IN-BAND DATA PLANE', 44, 396);
    return finishTexture(c, true);
  }

  function createEssdBadgeTexture() {
    var c = makeCanvas(1024, 300);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 1024, 300);
    g.addColorStop(0, '#16202e');
    g.addColorStop(0.5, '#1e293b');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 300);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 1004, 280);

    // Split Blue (In-Band) & Emerald (OOB) Accent Strip
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(28, 30, 12, 115);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(28, 152, 12, 115);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('NVMe Gen5/6 eSSD', 62, 88);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 42px ui-monospace, Menlo, monospace';
    ctx.fillText('15.36 TB', 610, 88);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 25px ui-monospace, Menlo, monospace';
    ctx.fillText('IN-BAND: PCIe x4 · NVMe 2.1 · 12V MAIN', 62, 148);
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('OOB ME:  NVMe-MI 2.x · MCTP / SMBus · 3.3Vaux', 62, 198);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px ui-monospace, Menlo, monospace';
    ctx.fillText('U.2 / E3.S DUAL-ENDPOINT · PLP 85ms · OPAL 2.0', 62, 250);
    return finishTexture(c, true);
  }

  function createBmcSocTexture() {
    var S = 512;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#0f2922');
    g.addColorStop(0.5, '#13352c');
    g.addColorStop(1, '#0b1f1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 0, S, 24);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, S - 28, S - 28);

    ctx.fillStyle = '#ecfdf5';
    ctx.font = 'bold 48px ui-monospace, Menlo, monospace';
    ctx.fillText('BMC SoC', 42, 134);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 34px ui-monospace, Menlo, monospace';
    ctx.fillText('OCP DC-SCM 2.0', 42, 188);

    ctx.fillStyle = '#d1fae5';
    ctx.font = '600 24px ui-monospace, Menlo, monospace';
    ctx.fillText('AST2600 · OpenBMC', 42, 258);
    ctx.fillText('NVMe-MI MCTP MASTER', 42, 298);
    ctx.fillText('REDFISH · 3.3VAUX', 42, 338);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
    ctx.fillText('100% HOST-INDEPENDENT', 42, 412);
    return finishTexture(c, true);
  }

  function createSmallChipTexture(line1, line2, accentHex) {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#1b222c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = accentHex || '#38bdf8';
    ctx.fillRect(0, 0, 256, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(line1, 128, 112);
    if (line2) {
      ctx.fillStyle = accentHex || '#94a3b8';
      ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
      ctx.fillText(line2, 128, 168);
    }
    return finishTexture(c, true);
  }

  function createRiserTexture() {
    var W = 1024, H = 440;
    var c = makeCanvas(W, H);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#153630';
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical signal vias/traces
    ctx.strokeStyle = '#245c52';
    ctx.lineWidth = 3;
    for (var x = 36; x < W - 36; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, H - 24); ctx.stroke();
    }

    // Top-border engineering title
    ctx.fillStyle = 'rgba(226, 240, 248, 0.90)';
    ctx.font = 'bold 28px ui-monospace, Menlo, monospace';
    ctx.fillText('U.2 (SFF-8639) / E3.S BACKPLANE RISER', 36, 62);

    // 3 Color-Coded Connector Domain Callout Bands (matching -Z..+Z physical pin zones)
    function zoneBadge(x, w, bg, fg, l1, l2) {
      ctx.fillStyle = bg;
      ctx.fillRect(x, 128, w, 175);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, 128, w, 175);
      ctx.fillStyle = fg;
      ctx.font = 'bold 28px ui-monospace, Menlo, monospace';
      ctx.fillText(l1, x + 16, 200);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 22px ui-monospace, Menlo, monospace';
      ctx.fillText(l2, x + 16, 246);
    }

    zoneBadge(36, 336, 'rgba(2, 132, 199, 0.25)', '#38bdf8', 'PCIe Gen5/6 x4', 'DATA PLANE PINS');
    zoneBadge(394, 280, 'rgba(217, 119, 6, 0.24)', '#fbbf24', '12V + 3.3Vaux', 'DUAL POWER PINS');
    zoneBadge(696, 292, 'rgba(16, 185, 129, 0.28)', '#34d399', 'NVMe-MI OOB', 'MCTP / SMBus / I3C');

    ctx.strokeStyle = 'rgba(226, 240, 248, 0.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    return finishTexture(c, true);
  }

  function createFloorGridTexture() {
    var S = 1024;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    var center = S / 2;
    for (var x = 0; x <= S; x += 24) {
      var maj = (Math.abs(x - center) % 120) < 1;
      ctx.strokeStyle = maj ? 'rgba(100, 116, 139, 0.22)' : 'rgba(148, 163, 184, 0.13)';
      ctx.lineWidth = maj ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke();
    }
    for (var y = 0; y <= S; y += 24) {
      var majY = (Math.abs(y - center) % 120) < 1;
      ctx.strokeStyle = majY ? 'rgba(100, 116, 139, 0.22)' : 'rgba(148, 163, 184, 0.13)';
      ctx.lineWidth = majY ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'destination-in';
    var rad = ctx.createRadialGradient(center, center, S * 0.12, center, center, S * 0.49);
    rad.addColorStop(0, 'rgba(0,0,0,1)');
    rad.addColorStop(0.68, 'rgba(0,0,0,0.62)');
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'source-over';
    return finishTexture(c, true);
  }

  function createContactShadowTexture() {
    var c = makeCanvas(512, 384);
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 384);
    var g = ctx.createRadialGradient(256, 192, 54, 256, 192, 238);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.30)');
    g.addColorStop(0.60, 'rgba(15, 23, 42, 0.14)');
    g.addColorStop(0.88, 'rgba(15, 23, 42, 0.03)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 384);
    return finishTexture(c, true);
  }

  // ============================================================================
  // 2. PROCEDURAL STUDIO ENVIRONMENT MAP (PMREM Softbox Reflections)
  // ============================================================================
  function buildStudioEnvironment(threeRenderer) {
    var pmrem = new THREE.PMREMGenerator(threeRenderer);
    pmrem.compileEquirectangularShader();
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xe6edf5);

    var topBox = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    topBox.position.set(0, 12, 0);
    topBox.rotation.x = Math.PI / 2;
    envScene.add(topBox);

    var keyStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 7),
      new THREE.MeshBasicMaterial({ color: 0xfff8eb, side: THREE.DoubleSide })
    );
    keyStrip.position.set(14, 7, 10);
    keyStrip.lookAt(0, 0, 0);
    envScene.add(keyStrip);

    var fillStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 7),
      new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.DoubleSide })
    );
    fillStrip.position.set(-14, 6, -6);
    fillStrip.lookAt(0, 0, 0);
    envScene.add(fillStrip);

    var floorCard = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 28),
      new THREE.MeshBasicMaterial({ color: 0x8b99ab, side: THREE.DoubleSide })
    );
    floorCard.position.set(0, -8, 0);
    floorCard.rotation.x = -Math.PI / 2;
    envScene.add(floorCard);

    var envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  }

  // ============================================================================
  // 3. HELPER FUNCTIONS (Registration, Material Snapshots, Trace Builders)
  // ============================================================================
  function snapshotMaterial(mat) {
    if (!mat || originalMatProps.has(mat)) return;
    originalMatProps.set(mat, {
      color: mat.color ? mat.color.clone() : null,
      emissive: mat.emissive ? mat.emissive.clone() : null,
      emissiveIntensity: typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 0,
      opacity: typeof mat.opacity === 'number' ? mat.opacity : 1,
      transparent: !!mat.transparent,
      depthWrite: mat.depthWrite !== false,
      roughness: typeof mat.roughness === 'number' ? mat.roughness : 0.5,
      metalness: typeof mat.metalness === 'number' ? mat.metalness : 0.0
    });
  }

  function tagComponent(obj, compId, pickable) {
    if (!componentMeshes[compId]) componentMeshes[compId] = [];
    obj.traverse(function (child) {
      if (child.isMesh) {
        child.userData.componentId = compId;
        if (Array.isArray(child.material)) {
          child.material = child.material.map(function (m) {
            var cl = m.clone();
            snapshotMaterial(cl);
            return cl;
          });
        } else if (child.material) {
          child.material = child.material.clone();
          snapshotMaterial(child.material);
        }
        componentMeshes[compId].push(child);
        if (pickable !== false) {
          pickableMeshes.push(child);
        }
      }
    });
  }

  function registerAssembly(id, group, explodeVec, anchorLocal) {
    assemblies[id] = {
      id: id,
      group: group,
      basePos: group.position.clone(),
      explodeVec: new THREE.Vector3(explodeVec[0], explodeVec[1], explodeVec[2]),
      anchorLocal: new THREE.Vector3(anchorLocal[0], anchorLocal[1], anchorLocal[2])
    };
    rootGroup.add(group);
  }

  // Adds a wireframe blueprint overlay for X-Ray mode to an enclosing shell mesh
  function markXrayShell(mesh) {
    mesh.userData.isXrayShell = true;
    xrayShellMeshes.push(mesh);
    var edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.45 })
    );
    edges.visible = false;
    mesh.add(edges);
    xrayWireLines.push(edges);
  }

  // Builds a crisp 3D raised trace segment between two [x, y, z] points
  function buildTraceSegment(p0, p1, width, height, mat) {
    var dx = p1[0] - p0[0];
    var dy = p1[1] - p0[1];
    var dz = p1[2] - p0[2];
    var len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (len < 0.001) return null;
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(len + width * 0.45, height, width), mat);
    mesh.position.set((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5);
    var angleY = Math.atan2(-dz, dx);
    mesh.rotation.y = angleY;
    return mesh;
  }

  function addPolylineTrace(parent, pts, width, height, mat, traceList) {
    for (var i = 0; i < pts.length - 1; i++) {
      var seg = buildTraceSegment(pts[i], pts[i + 1], width, height, mat);
      if (seg) {
        seg.userData.isTrace = true;
        parent.add(seg);
        if (traceList) traceList.push(seg);
      }
    }
  }

  // ============================================================================
  // 4. BUILD ALL 12 DETAILED SERVER PLATFORM 3D ASSEMBLIES
  // ============================================================================
  function buildPlatformAssemblies() {
    var metalTex = createBrushedMetalTextures();

    // Shared Prototype Materials (cloned per mesh in tagComponent!)
    var matAluLight = new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      map: metalTex.map,
      roughnessMap: metalTex.roughnessMap,
      metalness: 0.84,
      roughness: 0.28
    });
    var matAluDark = new THREE.MeshStandardMaterial({
      color: 0x526073,
      map: metalTex.map,
      roughnessMap: metalTex.roughnessMap,
      metalness: 0.80,
      roughness: 0.34
    });
    var matSteel = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.20
    });
    var matGold = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.94,
      roughness: 0.18
    });
    var matDarkPolymer = new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      metalness: 0.08,
      roughness: 0.55
    });
    var matChipEpoxy = new THREE.MeshStandardMaterial({
      color: 0x1b212b,
      metalness: 0.12,
      roughness: 0.48
    });
    var matSubstrateGreen = new THREE.MeshStandardMaterial({
      color: 0x144536,
      metalness: 0.12,
      roughness: 0.50
    });
    var matWhiteLatch = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.06,
      roughness: 0.45
    });

    // Signal Fabric Materials
    var matTracePcie = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0284c7,
      emissiveIntensity: 0.16,
      metalness: 0.65,
      roughness: 0.25
    });
    var matTraceDdr5 = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x2563eb,
      emissiveIntensity: 0.14,
      metalness: 0.62,
      roughness: 0.26
    });
    var matTraceOob = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.30,
      metalness: 0.48,
      roughness: 0.24
    });
    var matTraceCtrl = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.18,
      metalness: 0.52,
      roughness: 0.28
    });
    var matRail12v = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xb45309,
      emissiveIntensity: 0.14,
      metalness: 0.72,
      roughness: 0.26
    });
    var matRail33aux = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.26,
      metalness: 0.55,
      roughness: 0.24
    });

    // ------------------------------------------------------------------------
    // #1: SERVER MOTHERBOARD & MULTI-PLANE SIGNAL PCB
    // ------------------------------------------------------------------------
    (function buildMotherboard() {
      var g = new THREE.Group();
      var topTex = createMotherboardTopTexture();
      var edgeTex = createMotherboardEdgeTexture();

      var matTop = new THREE.MeshStandardMaterial({
        map: topTex,
        metalness: 0.15,
        roughness: 0.52
      });
      var matEdge = new THREE.MeshStandardMaterial({
        map: edgeTex,
        metalness: 0.35,
        roughness: 0.45
      });
      var matBot = new THREE.MeshStandardMaterial({
        color: 0x112529,
        metalness: 0.15,
        roughness: 0.62
      });

      var board = new THREE.Mesh(
        new THREE.BoxGeometry(14.80, 0.24, 10.00),
        [matEdge, matEdge, matTop, matBot, matEdge, matEdge]
      );
      board.position.set(0, 0.40, 0);
      board.castShadow = true;
      board.receiveShadow = true;
      board.userData.isStructural = true;
      structuralMeshes.push(board);
      g.add(board);

      // 6 Machined Stainless Server Tray Standoffs (y = 0.04..0.28)
      var standoffs = [[-6.85, -4.45], [0.0, -4.45], [6.85, -4.45], [-6.85, 4.45], [3.0, 4.45], [6.85, 4.45]];
      standoffs.forEach(function (s) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.24, 16), matSteel);
        post.position.set(s[0], 0.16, s[1]);
        post.castShadow = true;
        g.add(post);
        var screw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), matSteel);
        screw.position.set(s[0], 0.55, s[1]);
        g.add(screw);
      });

      // Subtle anodized lower chassis tray frame rails beneath PCB
      var railBack = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.08, 0.24), matAluDark);
      railBack.position.set(0, 0.08, -4.45);
      g.add(railBack);
      var railFront = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.08, 0.24), matAluDark);
      railFront.position.set(0, 0.08, 4.45);
      g.add(railFront);

      tagComponent(g, 'motherboard-pcb');
      registerAssembly('motherboard-pcb', g, [0, -0.55, 0], [-6.55, 0.58, 4.35]);
    })();

    // ------------------------------------------------------------------------
    // #2: HOST CPU SOCKET, PCIe ROOT COMPLEX & IOMMU
    // ------------------------------------------------------------------------
    (function buildHostCpu() {
      var g = new THREE.Group();
      var cx = -3.75, cz = -1.65;

      // LGA Server Socket Bolster Frame & Base
      var bolster = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.14, 3.26), matSteel);
      bolster.position.set(cx, 0.59, cz);
      bolster.castShadow = true;
      bolster.receiveShadow = true;
      g.add(bolster);

      var socketCavity = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.16, 2.96), matDarkPolymer);
      socketCavity.position.set(cx, 0.62, cz);
      g.add(socketCavity);

      // Dual Stainless Retention Lever Arms along left/right edges
      [-1.78, 1.78].forEach(function (dx) {
        var lever = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.85, 10), matSteel);
        lever.rotation.x = Math.PI / 2;
        lever.position.set(cx + dx, 0.72, cz);
        g.add(lever);
      });

      // Multi-Layer Organic CPU Package Substrate
      var substrate = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.12, 2.82), matSubstrateGreen);
      substrate.position.set(cx, 0.74, cz);
      substrate.castShadow = true;
      g.add(substrate);

      // Perimeter decoupling MLCC SMD bank on substrate
      for (var sm = 0; sm < 10; sm++) {
        var cap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.14), matGold);
        cap.position.set(cx - 1.15 + sm * 0.25, 0.82, cz - 1.28);
        g.add(cap);
      }

      // Exposed Multi-Chiplet Silicon Die Floorplan (Core Complex + IMC + PCIe RC/IOMMU)
      var dieTex = createCpuDieTexture();
      var dieTopMat = new THREE.MeshStandardMaterial({
        map: dieTex,
        metalness: 0.45,
        roughness: 0.22
      });
      var dieSideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
      var dieMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 0.10, 2.26),
        [dieSideMat, dieSideMat, dieTopMat, dieSideMat, dieSideMat, dieSideMat]
      );
      dieMesh.position.set(cx, 0.85, cz);
      dieMesh.castShadow = true;
      g.add(dieMesh);

      // Cutaway Liftable Brushed-Nickel IHS Lid + Finned Heatsink Shroud (Lifts on Explode!)
      cpuIhsGroup = new THREE.Group();
      var ihsTex = createCpuIhsTexture();
      var ihsTopMat = new THREE.MeshStandardMaterial({
        map: ihsTex,
        metalness: 0.82,
        roughness: 0.26
      });
      // Left-half cutaway IHS lid so right-side PCIe Root Complex & front IMC chiplets peek out!
      var ihsPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.14, 2.48),
        [matAluLight, matAluLight, ihsTopMat, matAluLight, matAluLight, matAluLight]
      );
      ihsPlate.position.set(cx - 0.56, 0.99, cz);
      ihsPlate.castShadow = true;
      markXrayShell(ihsPlate);
      cpuIhsGroup.add(ihsPlate);

      // Low-profile cutaway brushed aluminum fin stack riding on rear-left quadrant of IHS
      for (var f = 0; f < 8; f++) {
        var fin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 0.08), matAluLight);
        fin.position.set(cx - 0.56, 1.30, cz - 1.05 + f * 0.22);
        fin.castShadow = true;
        markXrayShell(fin);
        cpuIhsGroup.add(fin);
      }

      // Translucent architectural guide rim outlining full CPU footprint
      var rimGeo = new THREE.BoxGeometry(2.74, 0.12, 2.52);
      var rimMesh = new THREE.Mesh(
        rimGeo,
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.16,
          roughness: 0.3,
          metalness: 0.6,
          depthWrite: false
        })
      );
      rimMesh.position.set(cx, 0.99, cz);
      cpuIhsGroup.add(rimMesh);

      g.add(cpuIhsGroup);

      tagComponent(g, 'host-cpu');
      registerAssembly('host-cpu', g, [0, 1.15, 0], [cx, 1.56, cz - 0.95]);
    })();

    // ------------------------------------------------------------------------
    // #3: HOST DDR5 DRAM DIMM BANK (SQ/CQ RINGS, PRP/SGL & DMA BUFFERS)
    // ------------------------------------------------------------------------
    (function buildDdr5Bank() {
      var g = new THREE.Group();
      var cx = -3.75;
      var dimmZs = [1.05, 1.70, 2.35, 3.00];
      var dimmSpecs = [
        { title: 'NVMe SQ / CQ RINGS', sub: 'DDR5-6400 RDIMM · CH A · Admin & I/O Queues', hex: '#0ea5e9' },
        { title: 'PRP / SGL DESCRIPTORS', sub: 'DDR5-6400 RDIMM · CH B · 4KB Scatter-Gather', hex: '#6366f1' },
        { title: '4KB DMA I/O BUFFERS', sub: 'DDR5-6400 RDIMM · CH C · Zero-Copy Payloads', hex: '#0284c7' },
        { title: '4KB DMA I/O BUFFERS', sub: 'DDR5-6400 RDIMM · CH D · Coherent Host Pages', hex: '#0891b2' }
      ];

      // Cobalt-Blue Raised Memory Channel Bus Traces (CPU IMC -> DDR5 Sockets)
      for (var c = 0; c < 6; c++) {
        var tx = cx - 1.30 + c * 0.52;
        addPolylineTrace(g, [
          [tx, 0.545, -0.22],
          [tx, 0.545, 1.05]
        ], 0.085, 0.03, matTraceDdr5, traceGroups.ddr5);
      }

      // 4 Slotted DIMM Connectors seated on Motherboard
      dimmZs.forEach(function (dz) {
        var slot = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.24, 0.22), matDarkPolymer);
        slot.position.set(cx, 0.64, dz);
        slot.castShadow = true;
        slot.receiveShadow = true;
        slot.userData.isStructural = true;
        structuralMeshes.push(slot);
        g.add(slot);

        // White/silver ejector latches at both ends
        [-1.90, 1.90].forEach(function (lx) {
          var latch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.24), matWhiteLatch);
          latch.position.set(cx + lx, 0.70, dz);
          g.add(latch);
        });
      });

      // 4 Vertical DDR5 RDIMM Modules (Lift straight up out of sockets on Explode!)
      ddr5SticksGroup = new THREE.Group();
      dimmZs.forEach(function (dz, idx) {
        var stickPcbMat = new THREE.MeshStandardMaterial({
          color: 0x12382c,
          metalness: 0.16,
          roughness: 0.46
        });
        var labelTex = createDimmLabelTexture(dimmSpecs[idx].title, dimmSpecs[idx].sub, dimmSpecs[idx].hex);
        var frontFaceMat = new THREE.MeshStandardMaterial({
          map: labelTex,
          metalness: 0.35,
          roughness: 0.34
        });
        var stickBody = new THREE.Mesh(
          new THREE.BoxGeometry(3.48, 1.38, 0.10),
          [stickPcbMat, stickPcbMat, matAluDark, matGold, frontFaceMat, stickPcbMat]
        );
        stickBody.position.set(cx, 1.40, dz);
        stickBody.castShadow = true;
        stickBody.receiveShadow = true;
        ddr5SticksGroup.add(stickBody);

        // Gleaming Gold Edge Connector Finger Strip along bottom of each DIMM
        var fingers = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.16, 0.115), matGold);
        fingers.position.set(cx, 0.72, dz);
        ddr5SticksGroup.add(fingers);

        // 8 Individual Dark FBGA DRAM Chips on the rear face + Central RCD Register Clock Driver
        for (var ic = 0; ic < 8; ic++) {
          var ix = cx - 1.40 + ic * 0.40;
          var dramIc = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.045), matChipEpoxy);
          dramIc.position.set(ix, 1.34, dz - 0.065);
          ddr5SticksGroup.add(dramIc);
        }
        var rcd = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.055), matSteel);
        rcd.position.set(cx, 1.32, dz - 0.075);
        ddr5SticksGroup.add(rcd);

        // Top brushed metallic accent bar
        var topCap = new THREE.Mesh(new THREE.BoxGeometry(3.50, 0.06, 0.13), matAluLight);
        topCap.position.set(cx, 2.10, dz);
        ddr5SticksGroup.add(topCap);
      });
      g.add(ddr5SticksGroup);

      tagComponent(g, 'ddr5-memory');
      registerAssembly('ddr5-memory', g, [0, 0.35, 0.25], [cx, 2.26, 3.00]);
    })();

    // ------------------------------------------------------------------------
    // #4: PCIe GEN5/6 RETIMER / SWITCH & HIGH-SPEED x4 DIFFERENTIAL BUS
    // ------------------------------------------------------------------------
    (function buildPcieSwitchBus() {
      var g = new THREE.Group();
      var rx = 0.65, rz = -1.55;

      // Retimer Organic BGA Substrate
      var sub = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.10, 1.82), matSubstrateGreen);
      sub.position.set(rx, 0.57, rz);
      sub.castShadow = true;
      g.add(sub);

      // Metallic Retimer Lid with Laser-Etched Branding
      var lidTex = createRetimerLidTexture();
      var lidTopMat = new THREE.MeshStandardMaterial({
        map: lidTex,
        metalness: 0.55,
        roughness: 0.28
      });
      var lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.66, 0.18, 1.56),
        [matAluDark, matAluDark, lidTopMat, matAluDark, matAluDark, matAluDark]
      );
      lid.position.set(rx, 0.71, rz);
      lid.castShadow = true;
      g.add(lid);

      // Low-profile cutaway anodized heatsink fins along rear half of Retimer
      for (var f = 0; f < 5; f++) {
        var fin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 0.07), matAluDark);
        fin.position.set(rx, 0.94, rz - 0.62 + f * 0.16);
        fin.castShadow = true;
        markXrayShell(fin);
        g.add(fin);
      }

      // 4 High-Speed PCIe Gen5/6 x4 Differential Bus Pairs (CPU RC -> Retimer -> Backplane)
      var laneZs = [-2.05, -1.72, -1.38, -1.05];
      laneZs.forEach(function (lz) {
        // CPU Root Complex (-2.18) -> Retimer (-0.30)
        addPolylineTrace(g, [
          [-2.18, 0.55, lz],
          [-0.28, 0.55, lz]
        ], 0.11, 0.042, matTracePcie, traceGroups.pcie);

        // Retimer (+1.60) -> Backplane PCIe High-Speed Pin Bank (+3.35)
        addPolylineTrace(g, [
          [1.58, 0.55, lz],
          [3.35, 0.55, lz]
        ], 0.11, 0.042, matTracePcie, traceGroups.pcie);

        // Inline AC-Coupling 0201 Capacitor Pairs (between Retimer & Backplane)
        var capA = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.06), matGold);
        capA.position.set(2.35, 0.58, lz);
        g.add(capA);
      });

      tagComponent(g, 'pcie-switch-bus');
      registerAssembly('pcie-switch-bus', g, [0, 1.05, 0], [rx, 1.32, rz - 0.50]);
    })();

    // ------------------------------------------------------------------------
    // #5: U.2 / EDSFF RISER & DUAL-INTERFACE BACKPLANE CONNECTOR
    // ------------------------------------------------------------------------
    (function buildBackplaneRiser() {
      var g = new THREE.Group();
      var bx = 3.45;

      // Board-to-Board Golden Mezzanine Socket on Motherboard
      var baseSlot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.30, 5.95), matDarkPolymer);
      baseSlot.position.set(bx, 0.67, -0.35);
      baseSlot.castShadow = true;
      baseSlot.userData.isStructural = true;
      structuralMeshes.push(baseSlot);
      g.add(baseSlot);

      // Vertical Backplane Riser PCB
      var riserTex = createRiserTexture();
      var riserFaceMat = new THREE.MeshStandardMaterial({
        map: riserTex,
        metalness: 0.16,
        roughness: 0.48
      });
      var riserSideMat = new THREE.MeshStandardMaterial({ color: 0x163d36, metalness: 0.2, roughness: 0.5 });
      var riserPcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.38, 5.75),
        [riserFaceMat, riserFaceMat, riserSideMat, riserSideMat, riserSideMat, riserSideMat]
      );
      riserPcb.position.set(bx, 1.88, -0.35);
      riserPcb.castShadow = true;
      riserPcb.receiveShadow = true;
      riserPcb.userData.isStructural = true;
      structuralMeshes.push(riserPcb);
      g.add(riserPcb);

      // 3 Visibly Partitioned Mating Connector Zones on the +X face of Riser
      var connHousing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.54, 4.18), matDarkPolymer);
      connHousing.position.set(bx + 0.18, 1.48, -0.15);
      connHousing.castShadow = true;
      g.add(connHousing);

      // Zone 1 (-Z): Blue/Gold PCIe High-Speed Differential Pin Block
      var zonePcie = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.56), matTracePcie);
      zonePcie.position.set(bx + 0.20, 1.48, -1.36);
      zonePcie.userData.isTrace = true;
      traceGroups.pcie.push(zonePcie);
      g.add(zonePcie);
      for (var p = 0; p < 10; p++) {
        var pinP = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.10, 0.05), matGold);
        pinP.position.set(bx + 0.21, 1.48, -2.02 + p * 0.145);
        g.add(pinP);
      }

      // Zone 2 (Center): Split Amber 12V Main + Cyan 3.3Vaux Power Pin Blocks
      var zone12v = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.62), matRail12v);
      zone12v.position.set(bx + 0.20, 1.48, -0.15);
      zone12v.userData.isTrace = true;
      traceGroups.v12.push(zone12v);
      power12vMeshes.push(zone12v);
      g.add(zone12v);

      var zone33 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.54), matRail33aux);
      zone33.position.set(bx + 0.20, 1.48, 0.58);
      zone33.userData.isTrace = true;
      traceGroups.v33aux.push(zone33);
      power33auxMeshes.push(zone33);
      g.add(zone33);

      // Zone 3 (+Z): Emerald NVMe-MI Out-of-Band Sideband Pin Block
      var zoneOob = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.84), matTraceOob);
      zoneOob.position.set(bx + 0.20, 1.48, 1.42);
      zoneOob.userData.isTrace = true;
      traceGroups.oob.push(zoneOob);
      g.add(zoneOob);
      for (var q = 0; q < 5; q++) {
        var pinO = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.10, 0.055), matGold);
        pinO.position.set(bx + 0.21, 1.48, 1.12 + q * 0.15);
        g.add(pinO);
      }

      // Open-Frame Stainless Enterprise Drive Bay Guide Rails (extending +X)
      [-2.28, 1.92].forEach(function (rz) {
        var guideRail = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.16, 0.14), matSteel);
        guideRail.position.set(bx + 1.92, 1.02, rz);
        guideRail.castShadow = true;
        guideRail.userData.isStructural = true;
        structuralMeshes.push(guideRail);
        g.add(guideRail);

        var verticalBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 0.14), matSteel);
        verticalBracket.position.set(bx + 0.16, 1.50, rz);
        g.add(verticalBracket);
      });

      tagComponent(g, 'backplane-riser');
      registerAssembly('backplane-riser', g, [0.45, 0.65, 0], [bx, 3.12, -2.45]);
    })();

    // ------------------------------------------------------------------------
    // #6: ENTERPRISE NVMe eSSD MODULE (INSTALLED IN BACKPLANE BAY)
    // ------------------------------------------------------------------------
    (function buildNvmeEssdModule() {
      var g = new THREE.Group();
      // Mated edge at x = 3.72, front bezel at x = 7.48, center x = 5.60, z = -0.20
      var ex = 5.60, ez = -0.20;

      // 3-Zone Gold Edge Connector Tongue protruding into Backplane (-X edge)
      var edgeBoard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 3.68), matSubstrateGreen);
      edgeBoard.position.set(3.84, 1.48, ez);
      g.add(edgeBoard);

      // Gold contact fingers grouped into PCIe, Power, and Emerald OOB pins
      for (var k = 0; k < 22; k++) {
        var fz = -1.94 + k * 0.165;
        var finger = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.125, 0.08), matGold);
        finger.position.set(3.82, 1.48, fz);
        g.add(finger);
      }

      // Lower Anodized Aluminum Chassis Tray
      var lowerTray = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.24, 3.92), matAluDark);
      lowerTray.position.set(ex + 0.12, 1.20, ez);
      lowerTray.castShadow = true;
      lowerTray.receiveShadow = true;
      lowerTray.userData.isStructural = true;
      structuralMeshes.push(lowerTray);
      g.add(lowerTray);

      // Internal Miniature eSSD Architecture (Visible in X-Ray mode & cutaway lip!)
      var innerPcb = new THREE.Mesh(new THREE.BoxGeometry(3.40, 0.08, 3.64), matSubstrateGreen);
      innerPcb.position.set(ex + 0.10, 1.38, ez);
      g.add(innerPcb);

      // Internal NVMe PCIe Controller ASIC (12V In-Band Domain)
      var innerCtrl = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.88), matAluLight);
      innerCtrl.position.set(ex - 0.55, 1.50, ez - 0.65);
      g.add(innerCtrl);

      // Internal 4× 3D NAND Packages
      for (var n = 0; n < 4; n++) {
        var nand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.72), matChipEpoxy);
        nand.position.set(ex + 0.72 + (n % 2) * 0.86 - 0.42, 1.48, ez - 0.95 + Math.floor(n / 2) * 0.95);
        g.add(nand);
      }

      // Internal Autonomous NVMe-MI Management Endpoint (ME) Silicon (3.3Vaux Emerald Domain!)
      var innerMe = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.18, 0.68),
        new THREE.MeshStandardMaterial({
          color: 0x059669,
          emissive: 0x10b981,
          emissiveIntensity: 0.45,
          metalness: 0.35,
          roughness: 0.30
        })
      );
      innerMe.position.set(ex - 0.48, 1.50, ez + 1.18);
      innerMe.userData.isOobEndpoint = true;
      g.add(innerMe);

      // Internal Emerald Trace connecting OOB Connector Pins -> eSSD Management Endpoint
      addPolylineTrace(g, [
        [3.88, 1.44, 1.42],
        [ex - 0.48, 1.44, 1.42],
        [ex - 0.48, 1.44, ez + 1.18]
      ], 0.09, 0.04, matTraceOob, traceGroups.oob);

      // CNC Finned Aluminum Top Enclosure & Heatsink (Turns X-Ray Ghost in X-Ray mode!)
      var topDeck = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.30, 3.94), matAluLight);
      topDeck.position.set(ex + 0.12, 1.62, ez);
      topDeck.castShadow = true;
      topDeck.receiveShadow = true;
      markXrayShell(topDeck);
      g.add(topDeck);

      // 8 Longitudinal Extruded Cooling Fins on Top Deck
      for (var fn = 0; fn < 8; fn++) {
        var fz2 = ez - 1.72 + fn * 0.49;
        var finBar = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.22, 0.14), matAluLight);
        finBar.position.set(ex + 0.12, 1.88, fz2);
        finBar.castShadow = true;
        markXrayShell(finBar);
        g.add(finBar);
      }

      // Crisp Dark Slate Enterprise Spec Badge Plate on Top of eSSD
      var badgeTex = createEssdBadgeTexture();
      var badgeMat = new THREE.MeshStandardMaterial({
        map: badgeTex,
        metalness: 0.35,
        roughness: 0.35
      });
      var badgePlate = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.04, 1.52), badgeMat);
      badgePlate.position.set(ex + 0.12, 2.00, ez);
      markXrayShell(badgePlate);
      g.add(badgePlate);

      // Front Hot-Swap Bezel Latch & Dual Status LEDs (+X Face)
      var bezel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 3.94), matDarkPolymer);
      bezel.position.set(7.52, 1.46, ez);
      bezel.castShadow = true;
      g.add(bezel);

      // Front Latch Release Handle Accent
      var handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 1.65), matTracePcie);
      handle.position.set(7.60, 1.46, ez - 0.65);
      g.add(handle);

      // Green PCIe In-Band Activity LED + Emerald NVMe-MI OOB Heartbeat LED
      var ledAct = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.14, 0.28),
        new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: 0x22c55e,
          emissiveIntensity: 1.4,
          roughness: 0.2
        })
      );
      ledAct.position.set(7.60, 1.62, ez + 1.10);
      ledAct.userData.isLed = true;
      leds.essdAct = ledAct;
      g.add(ledAct);

      var ledOob = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.14, 0.28),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 1.2,
          roughness: 0.2
        })
      );
      ledOob.position.set(7.60, 1.32, ez + 1.10);
      ledOob.userData.isLed = true;
      leds.essdOob = ledOob;
      g.add(ledOob);

      tagComponent(g, 'nvme-essd-module');
      // Slides cleanly OUTWARD along +X mating axis when exploded!
      registerAssembly('nvme-essd-module', g, [2.70, 0.35, 0], [ex + 0.15, 2.24, ez]);
    })();

    // ------------------------------------------------------------------------
    // #7: BMC (OCP DC-SCM 2.0) MANAGEMENT CONTROLLER
    // ------------------------------------------------------------------------
    (function buildBmcDcscm() {
      var g = new THREE.Group();
      var bx = 0.50, bz = 2.75;

      // Board-to-Board OCP DC-SCM 4C+ Mezzanine Connector
      var mezz = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.34, 0.34), matDarkPolymer);
      mezz.position.set(bx, 0.69, bz - 0.92);
      g.add(mezz);

      // 4 Stainless Standoffs supporting DC-SCM Card
      [[-1.25, -0.98], [1.25, -0.98], [-1.25, 0.98], [1.25, 0.98]].forEach(function (st) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.38, 12), matSteel);
        post.position.set(bx + st[0], 0.71, bz + st[1]);
        g.add(post);
      });

      // Modular OCP DC-SCM 2.0 Daughter-Card PCB (Emerald-Trimmed)
      var dcsPcbMat = new THREE.MeshStandardMaterial({
        color: 0x0f3b31,
        metalness: 0.16,
        roughness: 0.45
      });
      var dcsCard = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.14, 2.38), dcsPcbMat);
      dcsCard.position.set(bx, 0.96, bz);
      dcsCard.castShadow = true;
      dcsCard.receiveShadow = true;
      g.add(dcsCard);

      // Vibrant Emerald Perimeter Management Trim Bar along card edge
      var trimFront = new THREE.Mesh(new THREE.BoxGeometry(2.90, 0.06, 0.08), matTraceOob);
      trimFront.position.set(bx, 1.05, bz + 1.16);
      g.add(trimFront);

      // AST2600 / OpenBMC Management SoC Package
      var bmcTex = createBmcSocTexture();
      var bmcTopMat = new THREE.MeshStandardMaterial({
        map: bmcTex,
        metalness: 0.38,
        roughness: 0.32
      });
      var bmcSoc = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.18, 1.22),
        [matChipEpoxy, matChipEpoxy, bmcTopMat, matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      bmcSoc.position.set(bx - 0.25, 1.12, bz - 0.05);
      bmcSoc.castShadow = true;
      g.add(bmcSoc);

      // Dedicated BMC LPDDR4 IC
      var bmcRam = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.12, 0.48),
        [matChipEpoxy, matChipEpoxy, new THREE.MeshStandardMaterial({ map: createSmallChipTexture('BMC DDR4', '1 GB', '#34d399') }), matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      bmcRam.position.set(bx + 0.88, 1.09, bz - 0.48);
      g.add(bmcRam);

      // Hardware Root-of-Trust (PFR / CPLD) + Dual SPI Flash
      var rotChip = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.12, 0.56),
        [matChipEpoxy, matChipEpoxy, new THREE.MeshStandardMaterial({ map: createSmallChipTexture('RoT CPLD', 'SPDM / PFR', '#10b981') }), matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      rotChip.position.set(bx + 0.88, 1.09, bz + 0.35);
      g.add(rotChip);

      // Pulsing Emerald BMC Heartbeat LED
      var bmcLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.10, 0.16),
        new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x10b981,
          emissiveIntensity: 1.6,
          roughness: 0.2
        })
      );
      bmcLed.position.set(bx - 1.15, 1.08, bz + 0.85);
      bmcLed.userData.isLed = true;
      leds.bmcHeartbeat = bmcLed;
      g.add(bmcLed);

      tagComponent(g, 'bmc-dcscm');
      registerAssembly('bmc-dcscm', g, [0, 1.85, 0.45], [bx - 0.25, 1.56, bz]);
    })();

    // ------------------------------------------------------------------------
    // #8: NVMe-MI OUT-OF-BAND BUS (MCTP OVER SMBus / I2C / I3C)
    // ------------------------------------------------------------------------
    (function buildNvmeMiOobBus() {
      var g = new THREE.Group();

      // Inline SMBus / I3C Switch Mux IC (PCA9548 / I3C Hub)
      var muxTex = createSmallChipTexture('SMBus / I3C', 'MUX 0x70', '#34d399');
      var mux = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.14, 0.62),
        [matChipEpoxy, matChipEpoxy, new THREE.MeshStandardMaterial({ map: muxTex }), matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      mux.position.set(2.58, 0.59, 2.25);
      mux.castShadow = true;
      g.add(mux);

      // Raised Glowing Emerald Conduit Deck underneath the 4 SMBus/I3C wires
      var conduitMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.38,
        roughness: 0.22
      });
      var cSeg1 = buildTraceSegment([1.92, 0.54, 2.25], [2.58, 0.54, 2.25], 0.42, 0.03, conduitMat);
      var cSeg2 = buildTraceSegment([2.58, 0.54, 2.25], [2.85, 0.54, 1.42], 0.42, 0.03, conduitMat);
      var cSeg3 = buildTraceSegment([2.85, 0.54, 1.42], [3.42, 0.54, 1.42], 0.42, 0.03, conduitMat);
      [cSeg1, cSeg2, cSeg3].forEach(function (cs) {
        if (cs) {
          cs.userData.isTrace = true;
          traceGroups.oob.push(cs);
          g.add(cs);
        }
      });

      // 4 Gleaming Emerald Parallel Sideband Lines: SMCLK, SMDAT, I3C, SMBALERT#
      [-0.12, -0.04, 0.04, 0.12].forEach(function (off) {
        addPolylineTrace(g, [
          [1.90, 0.57, 2.25 + off],
          [2.58, 0.57, 2.25 + off],
          [2.85, 0.57, 1.42 + off],
          [3.42, 0.57, 1.42 + off]
        ], 0.042, 0.048, matTraceOob, traceGroups.oob);
      });

      // Vertical emerald bridge post connecting BMC card edge (y=0.96) down to SMBus board conduit
      var dropPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.38), matTraceOob);
      dropPost.position.set(1.94, 0.74, 2.25);
      dropPost.userData.isTrace = true;
      traceGroups.oob.push(dropPost);
      g.add(dropPost);

      tagComponent(g, 'nvme-mi-oob-bus');
      registerAssembly('nvme-mi-oob-bus', g, [0, 0.85, 0.30], [2.58, 1.02, 2.25]);
    })();

    // ------------------------------------------------------------------------
    // #9: PLATFORM VPD / FRU EEPROM & THERMAL SENSOR RAIL
    // ------------------------------------------------------------------------
    (function buildVpdFruThermal() {
      var g = new THREE.Group();

      // VPD / FRU EEPROM IC (Address 0x53)
      var vpdTex = createSmallChipTexture('VPD / FRU', 'EEPROM 0x53', '#6ee7b7');
      var vpd = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.14, 0.46),
        [matChipEpoxy, matChipEpoxy, new THREE.MeshStandardMaterial({ map: vpdTex }), matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      vpd.position.set(2.58, 0.59, 0.25);
      vpd.castShadow = true;
      g.add(vpd);

      // Gull-wing metallic pins on EEPROM
      for (var p = 0; p < 4; p++) {
        var px2 = 2.34 + p * 0.16;
        var pinA = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.58), matSteel);
        pinA.position.set(px2, 0.55, 0.25);
        g.add(pinA);
      }

      // Precision Digital Thermal Sensor IC (TMP75 / I3C) + Copper Sense Pad
      var tmpTex = createSmallChipTexture('TMP75', '±0.5°C ALERT', '#34d399');
      var tmp = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.13, 0.42),
        [matChipEpoxy, matChipEpoxy, new THREE.MeshStandardMaterial({ map: tmpTex }), matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      tmp.position.set(2.58, 0.585, 0.80);
      tmp.castShadow = true;
      g.add(tmp);

      // Emerald SMBus Tap Branch connecting directly into NVMe-MI OOB Bus!
      addPolylineTrace(g, [
        [2.58, 0.56, 1.42],
        [2.58, 0.56, 0.25]
      ], 0.085, 0.036, matTraceOob, traceGroups.oob);

      tagComponent(g, 'vpd-fru-thermal');
      registerAssembly('vpd-fru-thermal', g, [0, 1.00, 0], [2.58, 0.96, 0.48]);
    })();

    // ------------------------------------------------------------------------
    // #10: PCIe SIDEBAND CONTROL BUS (PERST#, CLKREQ#, REFCLK, PWRDIS)
    // ------------------------------------------------------------------------
    (function buildPcieSidebandCtrl() {
      var g = new THREE.Group();

      // 100 MHz HCSL Reference Clock Generator IC
      var clkTex = createSmallChipTexture('100 MHz', 'HCSL REFCLK', '#c4b5fd');
      var clkIc = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.14, 0.68),
        [matChipEpoxy, matChipEpoxy, new THREE.MeshStandardMaterial({ map: clkTex }), matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      clkIc.position.set(-0.65, 0.59, -3.48);
      clkIc.castShadow = true;
      g.add(clkIc);

      // Brushed Steel 25 MHz Reference Crystal Can
      var xtal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.24), matSteel);
      xtal.position.set(-1.26, 0.58, -3.48);
      g.add(xtal);

      // Reset / Power-Disable Platform CPLD (PERST# / CLKREQ# / PWRDIS)
      var cpldTex = createSmallChipTexture('PERST#', 'CLKREQ/PWRDIS', '#a78bfa');
      var cpld = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.14, 0.68),
        [matChipEpoxy, matChipEpoxy, new THREE.MeshStandardMaterial({ map: cpldTex }), matChipEpoxy, matChipEpoxy, matChipEpoxy]
      );
      cpld.position.set(0.95, 0.59, -3.48);
      cpld.castShadow = true;
      g.add(cpld);

      // 4 Violet Raised Sideband Control Traces (CPU/CLK -> CPLD -> Backplane Sideband Pins)
      [-0.15, -0.05, 0.05, 0.15].forEach(function (off) {
        addPolylineTrace(g, [
          [-2.18, 0.555, -2.95 + off * 0.6],
          [-1.55, 0.555, -3.48 + off],
          [3.12, 0.555, -3.48 + off],
          [3.38, 0.555, -2.75 + off * 0.7]
        ], 0.042, 0.036, matTraceCtrl, traceGroups.ctrl);
      });

      tagComponent(g, 'pcie-sideband-ctrl');
      registerAssembly('pcie-sideband-ctrl', g, [0, 1.05, -0.35], [0.65, 1.02, -3.55]);
    })();

    // ------------------------------------------------------------------------
    // #11: DUAL POWER RAILS (12V MAIN HOST vs. 3.3Vaux STANDBY)
    // ------------------------------------------------------------------------
    (function buildDualPowerRails() {
      var g = new THREE.Group();

      // --- A. 12V MAIN HOST POWER STAGE (Warm Amber Domain) ---
      var epsHeader = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.48), matDarkPolymer);
      epsHeader.position.set(-6.55, 0.83, -2.45);
      epsHeader.castShadow = true;
      power12vMeshes.push(epsHeader);
      g.add(epsHeader);

      // Amber 12V stripe on EPS power block
      var epsStripe = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 1.50), matRail12v);
      epsStripe.position.set(-6.55, 1.12, -2.45);
      power12vMeshes.push(epsStripe);
      traceGroups.v12.push(epsStripe);
      g.add(epsStripe);

      // 4-Phase Multi-Phase VRM Ferrite Inductors + Solid Aluminum Caps
      for (var ph = 0; ph < 4; ph++) {
        var pz2 = -1.25 + ph * 0.44;
        var choke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.34), matAluDark);
        choke.position.set(-6.12, 0.68, pz2);
        choke.castShadow = true;
        power12vMeshes.push(choke);
        g.add(choke);

        var vrmCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 14), matSteel);
        vrmCap.position.set(-6.68, 0.69, pz2);
        power12vMeshes.push(vrmCap);
        g.add(vrmCap);
      }

      // 12V Active Status LED
      var led12 = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.10, 0.18),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 1.5,
          roughness: 0.2
        })
      );
      led12.position.set(-5.90, 0.62, -2.45);
      led12.userData.isLed = true;
      leds.v12Led = led12;
      g.add(led12);

      // Heavy Raised Amber 12V Main Copper Busbar:
      // Feeds CPU, DDR5, Retimer, and runs cleanly along rear edge (z = -4.32) -> Backplane 12V Pins!
      var v12Lines = [
        [[-6.12, 0.56, -2.45], [-6.12, 0.56, -4.30], [3.10, 0.56, -4.30], [3.38, 0.56, -0.15]],
        [[-5.95, 0.56, -1.65], [-5.30, 0.56, -1.65]], // feed Host CPU
        [[-6.12, 0.56, -0.55], [-5.80, 0.56, 0.85], [-5.40, 0.56, 1.05]] // feed DDR5 VRM
      ];
      v12Lines.forEach(function (pts) {
        addPolylineTrace(g, pts, 0.14, 0.05, matRail12v, traceGroups.v12);
      });
      // Also tag all v12 traces into power12vMeshes for 3.3Vaux Standby dimming!
      for (var t12 = 0; t12 < traceGroups.v12.length; t12++) {
        if (power12vMeshes.indexOf(traceGroups.v12[t12]) === -1) {
          power12vMeshes.push(traceGroups.v12[t12]);
        }
      }

      // --- B. 3.3Vaux ALWAYS-ON STANDBY POWER STAGE (Vivid Cyan Domain) ---
      var auxTex = createSmallChipTexture('3.3Vaux', 'STBY eFUSE', '#22d3ee');
      var auxMod = new THREE.Mesh(
        new THREE.BoxGeometry(1.10, 0.34, 1.24),
        [matDarkPolymer, matDarkPolymer, new THREE.MeshStandardMaterial({ map: auxTex }), matDarkPolymer, matDarkPolymer, matDarkPolymer]
      );
      auxMod.position.set(-6.35, 0.69, 1.85);
      auxMod.castShadow = true;
      power33auxMeshes.push(auxMod);
      g.add(auxMod);

      var auxStripe = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 1.28), matRail33aux);
      auxStripe.position.set(-6.35, 0.88, 1.85);
      power33auxMeshes.push(auxStripe);
      traceGroups.v33aux.push(auxStripe);
      g.add(auxStripe);

      var led33 = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.10, 0.18),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 1.6,
          roughness: 0.2
        })
      );
      led33.position.set(-5.76, 0.62, 1.85);
      led33.userData.isLed = true;
      leds.v33Led = led33;
      g.add(led33);

      // Raised Vivid Cyan 3.3Vaux Always-On Busbar:
      // Runs cleanly along front edge (z = +4.22) -> powers BMC DC-SCM -> VPD/FRU -> Backplane 3.3Vaux Pins!
      var v33Lines = [
        [[-6.35, 0.56, 2.48], [-6.35, 0.56, 4.22], [3.10, 0.56, 4.22], [3.10, 0.56, 0.58], [3.38, 0.56, 0.58]],
        [[0.50, 0.56, 4.22], [0.50, 0.56, 3.85]], // tap into BMC DC-SCM
        [[3.10, 0.56, 0.58], [2.75, 0.56, 0.58]]  // tap into VPD / Thermal sensor
      ];
      v33Lines.forEach(function (pts) {
        addPolylineTrace(g, pts, 0.12, 0.048, matRail33aux, traceGroups.v33aux);
      });
      for (var t33 = 0; t33 < traceGroups.v33aux.length; t33++) {
        if (power33auxMeshes.indexOf(traceGroups.v33aux[t33]) === -1) {
          power33auxMeshes.push(traceGroups.v33aux[t33]);
        }
      }

      tagComponent(g, 'power-rails');
      registerAssembly('power-rails', g, [-0.85, 0.85, 0], [-6.35, 1.28, -0.55]);
    })();

    // ------------------------------------------------------------------------
    // #12: OUT-OF-BAND REDFISH / NC-SI MANAGEMENT ETHERNET PORT
    // ------------------------------------------------------------------------
    (function buildOobMgmtEth() {
      var g = new THREE.Group();
      var ex = 0.50, ez = 4.62;

      // Shielded Brushed Stainless 1GbE RJ45 Jack Housing
      var rjBody = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.72, 1.04), matSteel);
      rjBody.position.set(ex, 0.88, ez);
      rjBody.castShadow = true;
      rjBody.receiveShadow = true;
      markXrayShell(rjBody);
      g.add(rjBody);

      // Top Laser-Stamped Identification Plate
      var rjTex = createSmallChipTexture('MGMT RJ45', 'REDFISH / NC-SI', '#34d399');
      var rjTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.03, 0.84),
        new THREE.MeshStandardMaterial({ map: rjTex, metalness: 0.45, roughness: 0.35 })
      );
      rjTop.position.set(ex, 1.25, ez);
      g.add(rjTop);

      // Recessed Front Plug Cavity (+Z face)
      var cavity = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.48, 0.18), matDarkPolymer);
      cavity.position.set(ex, 0.84, ez + 0.46);
      g.add(cavity);

      // 8 Gold RJ45 Spring Contact Pins inside cavity
      for (var p = 0; p < 8; p++) {
        var pin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.18, 0.06), matGold);
        pin.position.set(ex - 0.21 + p * 0.06, 0.72, ez + 0.50);
        g.add(pin);
      }

      // Corner Link (Green) & Activity (Amber) RJ45 LEDs
      var ledL = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.10, 0.06),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 1.5,
          roughness: 0.2
        })
      );
      ledL.position.set(ex - 0.34, 1.12, ez + 0.52);
      ledL.userData.isLed = true;
      leds.ethLink = ledL;
      g.add(ledL);

      var ledA = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.10, 0.06),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.9,
          roughness: 0.2
        })
      );
      ledA.position.set(ex + 0.34, 1.12, ez + 0.52);
      ledA.userData.isLed = true;
      leds.ethAct = ledA;
      g.add(ledA);

      // Inline 1GbE Isolation Magnetics + NC-SI Traces to BMC DC-SCM
      var mag = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.28), matChipEpoxy);
      mag.position.set(ex, 0.61, 3.98);
      g.add(mag);

      addPolylineTrace(g, [
        [ex - 0.12, 0.57, 4.10],
        [ex - 0.12, 0.57, 3.72]
      ], 0.055, 0.036, matTraceOob, traceGroups.oob);
      addPolylineTrace(g, [
        [ex + 0.12, 0.57, 4.10],
        [ex + 0.12, 0.57, 3.72]
      ], 0.055, 0.036, matTraceOob, traceGroups.oob);

      tagComponent(g, 'oob-mgmt-eth');
      registerAssembly('oob-mgmt-eth', g, [0, 1.15, 1.25], [ex, 1.38, ez + 0.12]);
    })();

    // ------------------------------------------------------------------------
    // CAD EXPLODED VIEW ALIGNMENT GUIDE LINES
    // ------------------------------------------------------------------------
    (function buildExplodeGuides() {
      var guideMat = new THREE.LineDashedMaterial({
        color: 0x64748b,
        dashSize: 0.18,
        gapSize: 0.14,
        transparent: true,
        opacity: 0.0
      });
      // Vertical alignment axes (CPU, DDR5, Retimer, BMC) + Horizontal eSSD Bay Mating Axis!
      var verticalAxes = [[-3.75, -1.65], [-3.75, 2.05], [0.65, -1.55], [0.50, 2.75]];
      verticalAxes.forEach(function (ax) {
        var pts = [new THREE.Vector3(ax[0], -0.45, ax[1]), new THREE.Vector3(ax[0], 3.85, ax[1])];
        var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), guideMat);
        line.computeLineDistances();
        explodeGuidesGroup.add(line);
      });
      // Horizontal eSSD slide-out mating guide rails
      [-1.35, 1.10].forEach(function (gz) {
        var hPts = [new THREE.Vector3(3.55, 1.50, gz), new THREE.Vector3(10.2, 1.85, gz)];
        var hLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(hPts), guideMat);
        hLine.computeLineDistances();
        explodeGuidesGroup.add(hLine);
      });
      explodeGuidesGroup.userData.mat = guideMat;
      rootGroup.add(explodeGuidesGroup);
    })();
  }

  // ============================================================================
  // 5. LIVE 3D PROTOCOL PACKET ENGINE (In-Band NVMe, OOB NVMe-MI, 3.3Vaux)
  // ============================================================================
  function clearSimPulses() {
    while (simPulseGroup.children.length > 0) {
      var ch = simPulseGroup.children[0];
      simPulseGroup.remove(ch);
      ch.traverse(function (c) {
        if (c.geometry) c.geometry.dispose();
        if (c.material) c.material.dispose();
      });
    }
    activePulses = [];
  }

  function createPulseParticle(coreHex, haloHex, radius) {
    var group = new THREE.Group();
    var core = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 12),
      new THREE.MeshBasicMaterial({ color: coreHex })
    );
    var halo = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 2.05, 12, 12),
      new THREE.MeshBasicMaterial({ color: haloHex, transparent: true, opacity: 0.38, depthWrite: false })
    );
    group.add(core);
    group.add(halo);
    simPulseGroup.add(group);
    return group;
  }

  function spawnPulseRoute(waypoints, speed, phase, coreHex, haloHex, radius) {
    var mesh = createPulseParticle(coreHex, haloHex, radius || 0.115);
    activePulses.push({
      mesh: mesh,
      waypoints: waypoints,
      speed: speed,
      t: phase
    });
  }

  function buildInBandPulses() {
    clearSimPulses();

    // 1. Host CPU Writes 64B SQE -> DDR5 SQ Ring (Cobalt Blue)
    for (var i = 0; i < 3; i++) {
      spawnPulseRoute([
        { pt: [-3.75, 1.05, -0.55], asm: 'host-cpu' },
        { pt: [-3.75, 1.10, 1.05], asm: 'ddr5-memory' }
      ], 0.72, i * 0.33, 0x2563eb, 0x60a5fa, 0.11);
    }

    // 2. Host CPU Rings BAR0 SQ Tail Doorbell over PCIe Gen5/6 -> eSSD (Crimson-Orange)
    for (var d = 0; d < 3; d++) {
      spawnPulseRoute([
        { pt: [-2.35, 0.96, -1.72], asm: 'host-cpu' },
        { pt: [0.65, 0.88, -1.72], asm: 'pcie-switch-bus' },
        { pt: [3.55, 1.50, -1.55], asm: 'backplane-riser' },
        { pt: [5.05, 1.58, -0.85], asm: 'nvme-essd-module' }
      ], 0.44, d * 0.33, 0xdc2626, 0xf87171, 0.12);
    }

    // 3. eSSD Fetches SQE + DMAs 4KB Read Payload across PCIe Retimer -> CPU RC/IOMMU -> DDR5 DMA Buffers (Electric Sky Cyan)
    for (var r = 0; r < 5; r++) {
      var laneZ = -2.02 + (r % 4) * 0.32;
      spawnPulseRoute([
        { pt: [5.10, 1.62, -0.82], asm: 'nvme-essd-module' },
        { pt: [3.55, 1.52, laneZ], asm: 'backplane-riser' },
        { pt: [0.65, 0.86, laneZ], asm: 'pcie-switch-bus' },
        { pt: [-2.55, 0.98, laneZ], asm: 'host-cpu' },
        { pt: [-3.75, 1.15, 2.35], asm: 'ddr5-memory' }
      ], 0.38, r * 0.20, 0x0284c7, 0x38bdf8, 0.125);
    }

    // 4. eSSD Writes 16B CQE to DDR5 + Fires MSI-X Interrupt to CPU APIC (Violet-Blue)
    for (var m = 0; m < 2; m++) {
      spawnPulseRoute([
        { pt: [5.05, 1.62, -0.85], asm: 'nvme-essd-module' },
        { pt: [3.55, 1.54, -1.08], asm: 'backplane-riser' },
        { pt: [0.65, 0.90, -1.08], asm: 'pcie-switch-bus' },
        { pt: [-3.60, 1.05, -1.65], asm: 'host-cpu' }
      ], 0.48, m * 0.50 + 0.15, 0x7c3aed, 0xa78bfa, 0.11);
    }
  }

  function buildNvmeMiPulses() {
    clearSimPulses();

    // 1. BMC DC-SCM -> Emerald MCTP/SMBus/I3C -> Backplane OOB Pins -> eSSD Management Endpoint (Request & Response!)
    for (var i = 0; i < 6; i++) {
      spawnPulseRoute([
        { pt: [0.45, 1.28, 2.65], asm: 'bmc-dcscm' },
        { pt: [1.94, 0.78, 2.25], asm: 'nvme-mi-oob-bus' },
        { pt: [2.58, 0.78, 2.25], asm: 'nvme-mi-oob-bus' },
        { pt: [2.85, 0.78, 1.42], asm: 'nvme-mi-oob-bus' },
        { pt: [3.55, 1.54, 1.42], asm: 'backplane-riser' },
        { pt: [5.12, 1.66, 0.98], asm: 'nvme-essd-module' },
        { pt: [3.55, 1.54, 1.42], asm: 'backplane-riser' },
        { pt: [2.58, 0.78, 2.25], asm: 'nvme-mi-oob-bus' },
        { pt: [0.45, 1.28, 2.65], asm: 'bmc-dcscm' }
      ], 0.28, i * 0.165, 0x10b981, 0x6ee7b7, 0.165);
    }

    // 2. BMC <-> VPD / FRU EEPROM & Thermal Sensor Polling Tap (Bright Mint-Emerald)
    for (var v = 0; v < 3; v++) {
      spawnPulseRoute([
        { pt: [2.58, 0.76, 2.25], asm: 'nvme-mi-oob-bus' },
        { pt: [2.58, 0.76, 0.80], asm: 'vpd-fru-thermal' },
        { pt: [2.58, 0.76, 0.25], asm: 'vpd-fru-thermal' },
        { pt: [2.58, 0.76, 2.25], asm: 'nvme-mi-oob-bus' }
      ], 0.52, v * 0.33, 0x10b981, 0x6ee7b7, 0.135);
    }

    // 3. BMC <-> Redfish / NC-SI Management Ethernet RJ45 Port (Teal Fleet Telemetry)
    for (var e = 0; e < 3; e++) {
      spawnPulseRoute([
        { pt: [0.50, 1.20, 3.25], asm: 'bmc-dcscm' },
        { pt: [0.50, 0.96, 4.62], asm: 'oob-mgmt-eth' },
        { pt: [0.50, 1.20, 3.25], asm: 'bmc-dcscm' }
      ], 0.62, e * 0.33, 0x0d9488, 0x5eead4, 0.14);
    }
  }

  function buildStandby33AuxPulses() {
    clearSimPulses();

    // 1. Bright Cyan 3.3Vaux Standby Power Flow: 3.3Vaux Regulator -> BMC -> VPD -> Backplane -> eSSD ME!
    for (var p = 0; p < 6; p++) {
      spawnPulseRoute([
        { pt: [-6.35, 0.92, 1.85], asm: 'power-rails' },
        { pt: [-6.35, 0.72, 4.22], asm: 'power-rails' },
        { pt: [0.50, 0.72, 4.22], asm: 'power-rails' },
        { pt: [3.10, 0.72, 4.22], asm: 'power-rails' },
        { pt: [3.10, 0.72, 0.58], asm: 'power-rails' },
        { pt: [3.55, 1.54, 0.58], asm: 'backplane-riser' },
        { pt: [5.12, 1.62, 0.98], asm: 'nvme-essd-module' }
      ], 0.30, p * 0.165, 0x06b6d4, 0x67e8f9, 0.155);
    }

    // 2. Cyan 3.3Vaux Power Branch straight into BMC DC-SCM
    for (var b = 0; b < 3; b++) {
      spawnPulseRoute([
        { pt: [-6.35, 0.72, 4.22], asm: 'power-rails' },
        { pt: [0.50, 0.72, 4.22], asm: 'power-rails' },
        { pt: [0.50, 1.20, 3.10], asm: 'bmc-dcscm' }
      ], 0.44, b * 0.33, 0x06b6d4, 0x67e8f9, 0.14);
    }

    // 3. Live Emerald NVMe-MI SMBus/MCTP Polling Running While Host CPU & 12V Are OFF!
    for (var m = 0; m < 5; m++) {
      spawnPulseRoute([
        { pt: [0.45, 1.28, 2.65], asm: 'bmc-dcscm' },
        { pt: [2.58, 0.78, 2.25], asm: 'nvme-mi-oob-bus' },
        { pt: [3.55, 1.54, 1.42], asm: 'backplane-riser' },
        { pt: [5.12, 1.64, 0.98], asm: 'nvme-essd-module' },
        { pt: [3.55, 1.54, 1.42], asm: 'backplane-riser' },
        { pt: [2.58, 0.78, 2.25], asm: 'nvme-mi-oob-bus' },
        { pt: [0.45, 1.28, 2.65], asm: 'bmc-dcscm' }
      ], 0.28, m * 0.20, 0x10b981, 0x6ee7b7, 0.155);
    }

    // 4. Redfish Fleet Pre-Boot Inventory over RJ45 LAN
    for (var r = 0; r < 2; r++) {
      spawnPulseRoute([
        { pt: [0.50, 1.15, 3.25], asm: 'bmc-dcscm' },
        { pt: [0.50, 0.92, 4.62], asm: 'oob-mgmt-eth' },
        { pt: [0.50, 1.15, 3.25], asm: 'bmc-dcscm' }
      ], 0.56, r * 0.5, 0x10b981, 0x6ee7b7, 0.11);
    }
  }

  function updateSimPulses(dt) {
    if (activePulses.length === 0) return;
    for (var i = 0; i < activePulses.length; i++) {
      var p = activePulses[i];
      p.t = (p.t + dt * p.speed) % 1.0;
      var wps = p.waypoints;
      var segCount = wps.length - 1;
      var scaled = p.t * segCount;
      var segIdx = Math.min(segCount - 1, Math.floor(scaled));
      var frac = scaled - segIdx;

      var a = wps[segIdx];
      var b = wps[segIdx + 1];
      var offA = assemblies[a.asm] ? assemblies[a.asm].group.position : new THREE.Vector3();
      var offB = assemblies[b.asm] ? assemblies[b.asm].group.position : new THREE.Vector3();

      var ax = a.pt[0] + offA.x, ay = a.pt[1] + offA.y, az = a.pt[2] + offA.z;
      var bx = b.pt[0] + offB.x, by = b.pt[1] + offB.y, bz = b.pt[2] + offB.z;

      p.mesh.position.set(
        ax + (bx - ax) * frac,
        ay + (by - ay) * frac + Math.sin(frac * Math.PI) * 0.11,
        az + (bz - az) * frac
      );
    }
  }

  // ============================================================================
  // 6. MATERIAL STATE MANAGEMENT (Standard / X-Ray / Signal Traces + 4 Sims)
  // ============================================================================
  var DIM_SLATE = new THREE.Color(0x283240);
  var OFF_DARK = new THREE.Color(0x161d26);
  var XRAY_TINT = new THREE.Color(0xbae6fd);

  var HOST_12V_IDS = {
    'host-cpu': true,
    'ddr5-memory': true,
    'pcie-switch-bus': true,
    'pcie-sideband-ctrl': true
  };
  var OOB_DIM_HOST_IDS = {
    'host-cpu': true,
    'ddr5-memory': true,
    'pcie-switch-bus': true
  };

  function refreshMaterials(elapsedTime) {
    var isXray = (state.viewMode === 'xray');
    var isTraces = (state.viewMode === 'traces');
    var isInBand = (state.simMode === 'inband');
    var isNvmeMi = (state.simMode === 'nvmemi');
    var isStandby = (state.simMode === 'standby');

    // Toggle blueprint wirelines for X-Ray shells
    for (var w = 0; w < xrayWireLines.length; w++) {
      xrayWireLines[w].visible = isXray;
    }

    for (var i = 0; i < COMPONENTS.length; i++) {
      var comp = COMPONENTS[i];
      var meshes = componentMeshes[comp.id] || [];
      var isSelected = (state.selectedId === comp.id);
      var isHovered = (state.hoveredId === comp.id);
      var dimForOob = isNvmeMi && !!OOB_DIM_HOST_IDS[comp.id];
      var offForStandby = isStandby && !!HOST_12V_IDS[comp.id];

      for (var m = 0; m < meshes.length; m++) {
        var mesh = meshes[m];
        if (mesh.userData.isLed) continue;
        var isShell = !!mesh.userData.isXrayShell;
        var isTrace = !!mesh.userData.isTrace;
        var isStruct = !!mesh.userData.isStructural;
        var is12vPart = power12vMeshes.indexOf(mesh) !== -1;
        var is33Part = power33auxMeshes.indexOf(mesh) !== -1;

        var mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (var k = 0; k < mats.length; k++) {
          var mat = mats[k];
          var orig = originalMatProps.get(mat);
          if (!orig || !mat.color) continue;

          // 1. Restore base properties
          mat.color.copy(orig.color);
          mat.opacity = orig.opacity;
          mat.transparent = orig.transparent;
          mat.depthWrite = orig.depthWrite;
          if (mat.emissive) {
            mat.emissive.copy(orig.emissive);
            mat.emissiveIntensity = orig.emissiveIntensity;
          }

          // 2. X-Ray View Mode for outer shells
          if (isXray && isShell) {
            mat.color.copy(XRAY_TINT);
            mat.transparent = true;
            mat.opacity = 0.20;
            mat.depthWrite = false;
            if (mat.emissive) {
              mat.emissive.setHex(0x0284c7);
              mat.emissiveIntensity = 0.14;
            }
            continue;
          }

          // 3. Signal Traces View Mode (dim structural, pop all signal & power buses!)
          if (isTraces) {
            if (isTrace) {
              if (mat.emissive) {
                mat.emissiveIntensity = 0.72 + 0.18 * Math.sin(elapsedTime * 3.5);
              }
            } else if (isStruct || !is33Part) {
              mat.color.lerp(DIM_SLATE, 0.70);
              if (mat.emissive) mat.emissiveIntensity = 0.0;
            }
          }

          // 4. Simulation-Specific Domain Emphasis / Dimming
          if (offForStandby || (isStandby && is12vPart)) {
            // Host 12V domain powered DOWN cleanly to dark slate!
            mat.color.lerp(OFF_DARK, 0.76);
            if (mat.emissive) {
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0.0;
            }
          } else if (dimForOob) {
            // OOB NVMe-MI mode gently quiets Host CPU / DDR5 / PCIe to prove independence
            mat.color.lerp(DIM_SLATE, 0.56);
            if (mat.emissive) {
              mat.emissiveIntensity = orig.emissiveIntensity * 0.2;
            }
          }

          // 5. Selection & Hover Highlights
          if (mat.emissive) {
            if (isSelected) {
              var selHex = (comp.domain === 'oob') ? 0x10b981 : (comp.domain === 'aux' ? 0x06b6d4 : (comp.domain === 'ctrl' ? 0x8b5cf6 : 0x0284c7));
              mat.emissive.setHex(selHex);
              mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.14 + Math.sin(elapsedTime * 3.2) * 0.04);
            } else if (isHovered) {
              mat.emissive.setHex(0x38bdf8);
              mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.18);
            }
          }
        }
      }
    }

    // Active bus harmonic glow accents for simulations
    function pulseTraceList(list, hex, baseInt, amp, freq) {
      var val = baseInt + amp * Math.sin(elapsedTime * freq);
      for (var t = 0; t < list.length; t++) {
        var m = list[t].material;
        if (m && m.emissive) {
          m.emissive.setHex(hex);
          m.emissiveIntensity = val;
        }
      }
    }

    if (isInBand) {
      pulseTraceList(traceGroups.pcie, 0x0ea5e9, 0.55, 0.26, 6.2);
      pulseTraceList(traceGroups.ddr5, 0x3b82f6, 0.48, 0.22, 5.8);
    } else if (isNvmeMi) {
      pulseTraceList(traceGroups.oob, 0x10b981, 0.68, 0.30, 5.5);
    } else if (isStandby) {
      pulseTraceList(traceGroups.v33aux, 0x22d3ee, 0.72, 0.28, 5.2);
      pulseTraceList(traceGroups.oob, 0x10b981, 0.62, 0.26, 4.8);
    }

    // Live Hardware Status LEDs
    if (leds.essdAct && leds.essdAct.material) {
      if (isStandby) {
        leds.essdAct.material.emissiveIntensity = 0.04; // Host PCIe off!
      } else if (isInBand) {
        leds.essdAct.material.emissiveIntensity = 0.7 + 1.6 * Math.abs(Math.sin(elapsedTime * 11.0));
      } else {
        leds.essdAct.material.emissiveIntensity = 1.1;
      }
    }
    if (leds.essdOob && leds.essdOob.material) {
      var oobRate = (isNvmeMi || isStandby) ? 8.0 : 2.5;
      leds.essdOob.material.emissiveIntensity = 0.8 + 1.2 * Math.abs(Math.sin(elapsedTime * oobRate));
    }
    if (leds.bmcHeartbeat && leds.bmcHeartbeat.material) {
      leds.bmcHeartbeat.material.emissiveIntensity = 0.7 + 1.3 * Math.abs(Math.sin(elapsedTime * 4.5));
    }
    if (leds.v12Led && leds.v12Led.material) {
      leds.v12Led.material.emissiveIntensity = isStandby ? 0.02 : 1.5;
    }
    if (leds.v33Led && leds.v33Led.material) {
      leds.v33Led.material.emissiveIntensity = isStandby ? (1.4 + 0.9 * Math.sin(elapsedTime * 5.0)) : 1.4;
    }
    if (leds.ethAct && leds.ethAct.material) {
      leds.ethAct.material.emissiveIntensity = (isNvmeMi || isStandby)
        ? (0.5 + 1.6 * Math.abs(Math.sin(elapsedTime * 9.5)))
        : 0.45;
    }
  }

  // ============================================================================
  // 7. VIEW, EXPLODE, SIMULATION & CAMERA CONTROLLERS
  // ============================================================================
  function applyViewMode(mode) {
    state.viewMode = mode;
    var btns = document.querySelectorAll('[data-view]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-view') === mode);
    }
  }

  function applySimMode(mode) {
    state.simMode = mode;
    var btns = document.querySelectorAll('[data-sim]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-sim') === mode);
    }

    if (mode === 'inband') {
      buildInBandPulses();
    } else if (mode === 'nvmemi') {
      buildNvmeMiPulses();
    } else if (mode === 'standby') {
      buildStandby33AuxPulses();
    } else {
      clearSimPulses();
    }

    var bannerText = SIM_BANNERS[mode] || '';
    dom.simBanner.className = 'sim-banner' + (bannerText ? ' visible sim-' + mode : '');
    dom.simBannerText.textContent = bannerText;
    dom.viewportHint.classList.toggle('hidden', !!bannerText);
  }

  function applyExplodePositions(e) {
    for (var id in assemblies) {
      if (!assemblies.hasOwnProperty(id)) continue;
      var asm = assemblies[id];
      asm.group.position.set(
        asm.basePos.x + asm.explodeVec.x * e,
        asm.basePos.y + asm.explodeVec.y * e,
        asm.basePos.z + asm.explodeVec.z * e
      );
    }

    // Lift Host CPU Cutaway IHS cleanly above multi-chiplet silicon die!
    if (cpuIhsGroup) {
      cpuIhsGroup.position.y = e * 1.45;
    }

    // Pull all 4 DDR5 RDIMM sticks vertically out of their sockets to show gold fingers!
    if (ddr5SticksGroup) {
      ddr5SticksGroup.position.y = e * 1.65;
    }

    if (explodeGuidesGroup.userData.mat) {
      explodeGuidesGroup.userData.mat.opacity = Math.max(0, Math.min(0.45, (e - 0.05) * 0.72));
    }
  }

  function glideCameraTo(posArr, targetArr, immediate) {
    if (immediate) {
      camAnim.active = false;
      camera.position.set(posArr[0], posArr[1], posArr[2]);
      controls.target.set(targetArr[0], targetArr[1], targetArr[2]);
      controls.update();
      return;
    }
    camAnim.active = true;
    camAnim.progress = 0;
    camAnim.startPos.copy(camera.position);
    camAnim.endPos.set(posArr[0], posArr[1], posArr[2]);
    camAnim.startTarget.copy(controls.target);
    camAnim.endTarget.set(targetArr[0], targetArr[1], targetArr[2]);
  }

  function applyCameraPreset(presetKey, immediate) {
    var preset = CAMERA_PRESETS[presetKey];
    if (!preset) return;
    state.activePreset = presetKey;
    var btns = document.querySelectorAll('[data-cam]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-cam') === presetKey);
    }
    glideCameraTo(preset.pos, preset.target, immediate);
  }

  function setExplode(val01, immediate) {
    var clamped = Math.max(0, Math.min(1, val01));
    state.targetExplode = clamped;
    if (immediate) {
      state.currentExplode = clamped;
      applyExplodePositions(clamped);
    }
    var pct = Math.round(clamped * 100);
    dom.explodeSlider.value = String(pct);
    dom.explodeVal.textContent = pct + '%';
  }

  // ============================================================================
  // 8. INSPECTOR PANEL, BOM PILLS & 3D-TO-2D CALLOUT PINS
  // ============================================================================
  function linkProse(str) {
    var html = String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    return window.SuiteKit ? window.SuiteKit.linkify(html) : html;
  }

  function getDomainClass(domain) {
    if (domain === 'oob') return 'domain-oob';
    if (domain === 'aux') return 'domain-aux';
    if (domain === 'ctrl') return 'domain-ctrl';
    return 'domain-inband';
  }

  function selectComponent(compId, focusCamera) {
    var comp = COMP_BY_ID[compId];
    if (!comp) return;
    state.selectedId = compId;

    var pills = dom.bomGrid.querySelectorAll('.bom-pill');
    for (var i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('active', pills[i].getAttribute('data-id') === compId);
    }

    for (var pid in calloutPins) {
      if (calloutPins.hasOwnProperty(pid)) {
        calloutPins[pid].classList.toggle('active', pid === compId);
      }
    }

    dom.partBadgeNum.textContent = String(comp.num);
    dom.partName.textContent = comp.name;
    dom.partCategory.textContent = comp.category;
    dom.partInterface.textContent = comp.interface;
    dom.partDomain.textContent = comp.domainLabel || comp.category;
    dom.partDomain.className = 'meta-chip ' + getDomainClass(comp.domain);

    dom.partSpecs.innerHTML = '';
    for (var s = 0; s < comp.specs.length; s++) {
      var sp = comp.specs[s];
      var card = document.createElement('div');
      card.className = 'spec-card';
      card.innerHTML = '<span class="spec-label"></span><span class="spec-value"></span>';
      card.querySelector('.spec-label').textContent = sp.label;
      card.querySelector('.spec-value').textContent = sp.value;
      dom.partSpecs.appendChild(card);
    }

    dom.partRole.innerHTML = linkProse(comp.role);
    dom.partValidation.innerHTML = '';
    for (var v = 0; v < comp.validationNotes.length; v++) {
      var li = document.createElement('li');
      li.innerHTML = linkProse(comp.validationNotes[v]);
      dom.partValidation.appendChild(li);
    }

    if (focusCamera && comp.cameraFocus) {
      var asm = assemblies[compId];
      var exX = asm ? asm.explodeVec.x * state.targetExplode : 0;
      var exY = asm ? asm.explodeVec.y * state.targetExplode : 0;
      var exZ = asm ? asm.explodeVec.z * state.targetExplode : 0;
      glideCameraTo(
        [comp.cameraFocus.pos[0] + exX * 0.65, comp.cameraFocus.pos[1] + exY, comp.cameraFocus.pos[2] + exZ * 0.65],
        [comp.cameraFocus.target[0] + exX, comp.cameraFocus.target[1] + exY, comp.cameraFocus.target[2] + exZ],
        false
      );
      var cbtns = document.querySelectorAll('[data-cam]');
      for (var c = 0; c < cbtns.length; c++) cbtns[c].classList.remove('active');
    }
  }

  function buildUiLists() {
    dom.bomGrid.innerHTML = '';
    dom.calloutLayer.innerHTML = '';

    for (var i = 0; i < COMPONENTS.length; i++) {
      (function (comp) {
        var domCls = getDomainClass(comp.domain);

        // BOM Quick-Select Pill
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'bom-pill ' + domCls;
        pill.setAttribute('data-id', comp.id);
        pill.innerHTML = '<span class="bom-num"></span><span class="bom-name"></span>';
        pill.querySelector('.bom-num').textContent = String(comp.num);
        pill.querySelector('.bom-name').textContent = comp.shortName;

        pill.addEventListener('click', function () {
          selectComponent(comp.id, true);
        });
        pill.addEventListener('mouseenter', function () {
          state.hoveredId = comp.id;
          if (calloutPins[comp.id]) calloutPins[comp.id].classList.add('hovered');
        });
        pill.addEventListener('mouseleave', function () {
          if (state.hoveredId === comp.id) state.hoveredId = null;
          if (calloutPins[comp.id]) calloutPins[comp.id].classList.remove('hovered');
        });
        dom.bomGrid.appendChild(pill);

        // Floating 3D-to-2D Projected Callout Pin
        var pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'callout-pin ' + domCls;
        pin.setAttribute('data-id', comp.id);
        pin.setAttribute('data-label', comp.shortName);
        pin.setAttribute('aria-label', comp.num + '. ' + comp.name);
        pin.textContent = String(comp.num);

        pin.addEventListener('click', function (ev) {
          ev.stopPropagation();
          selectComponent(comp.id, true);
        });
        pin.addEventListener('mouseenter', function () {
          state.hoveredId = comp.id;
        });
        pin.addEventListener('mouseleave', function () {
          if (state.hoveredId === comp.id) state.hoveredId = null;
        });
        dom.calloutLayer.appendChild(pin);
        calloutPins[comp.id] = pin;
      })(COMPONENTS[i]);
    }
  }

  var projVec = new THREE.Vector3();
  function updateCalloutPins() {
    if (!state.showLabels) return;
    var w = container.clientWidth;
    var h = container.clientHeight;
    if (w === 0 || h === 0) return;

    for (var i = 0; i < COMPONENTS.length; i++) {
      var comp = COMPONENTS[i];
      var pin = calloutPins[comp.id];
      var asm = assemblies[comp.id];
      if (!pin || !asm) continue;

      if (!asm.group.visible) {
        pin.classList.add('occluded');
        continue;
      }

      projVec.copy(asm.anchorLocal);
      if (comp.id === 'host-cpu' && cpuIhsGroup) {
        projVec.y += cpuIhsGroup.position.y * 0.55;
      } else if (comp.id === 'ddr5-memory' && ddr5SticksGroup) {
        projVec.y += ddr5SticksGroup.position.y * 0.75;
      }
      asm.group.localToWorld(projVec);
      projVec.project(camera);

      if (projVec.z > 1.0 || projVec.z < -1.0 || Math.abs(projVec.x) > 0.96 || Math.abs(projVec.y) > 0.94) {
        pin.classList.add('occluded');
        continue;
      }

      var sx = (projVec.x * 0.5 + 0.5) * w;
      var sy = (-projVec.y * 0.5 + 0.5) * h;

      if (sy > h - 68) {
        pin.classList.add('occluded');
        continue;
      }

      pin.classList.remove('occluded');
      pin.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
    }
  }

  // ============================================================================
  // 9. RAYCAST HOVER & CLICK INTERACTION
  // ============================================================================
  function getRaycastComponent(clientX, clientY) {
    var rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    var hits = raycaster.intersectObjects(pickableMeshes, false);
    for (var i = 0; i < hits.length; i++) {
      var obj = hits[i].object;
      if (state.viewMode === 'xray' && obj.userData.isXrayShell) continue;
      var vis = true;
      var cur = obj;
      while (cur) {
        if (!cur.visible) { vis = false; break; }
        cur = cur.parent;
      }
      if (vis && obj.userData.componentId) {
        return obj.userData.componentId;
      }
    }
    return null;
  }

  function bindPointerEvents() {
    var el = renderer.domElement;

    el.addEventListener('pointerdown', function (ev) {
      pointerDownPos.x = ev.clientX;
      pointerDownPos.y = ev.clientY;
      camAnim.active = false;
    });

    el.addEventListener('pointermove', function (ev) {
      var hitId = getRaycastComponent(ev.clientX, ev.clientY);
      if (state.hoveredId !== hitId) {
        if (state.hoveredId && calloutPins[state.hoveredId]) {
          calloutPins[state.hoveredId].classList.remove('hovered');
        }
        state.hoveredId = hitId;
        if (hitId && calloutPins[hitId]) {
          calloutPins[hitId].classList.add('hovered');
        }
      }

      if (hitId && COMP_BY_ID[hitId]) {
        el.style.cursor = 'pointer';
        var rect = container.getBoundingClientRect();
        var comp = COMP_BY_ID[hitId];
        dom.hoverTooltipNum.textContent = String(comp.num);
        dom.hoverTooltipName.textContent = comp.shortName;
        dom.hoverTooltip.style.transform =
          'translate(' + (ev.clientX - rect.left + 14) + 'px,' + (ev.clientY - rect.top - 32) + 'px)';
        dom.hoverTooltip.classList.add('visible');
      } else {
        el.style.cursor = 'grab';
        dom.hoverTooltip.classList.remove('visible');
      }
    });

    el.addEventListener('pointerleave', function () {
      state.hoveredId = null;
      dom.hoverTooltip.classList.remove('visible');
    });

    el.addEventListener('pointerup', function (ev) {
      var dx = ev.clientX - pointerDownPos.x;
      var dy = ev.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) < 5) {
        var hitId = getRaycastComponent(ev.clientX, ev.clientY);
        if (hitId) {
          selectComponent(hitId, false);
        }
      }
    });

    el.addEventListener('dblclick', function (ev) {
      var hitId = getRaycastComponent(ev.clientX, ev.clientY);
      if (hitId) {
        selectComponent(hitId, true);
      }
    });
  }

  // ============================================================================
  // 10. UI CONTROLS & URL QUERY PARAMETER HYDRATION
  // ============================================================================
  function bindUiControls() {
    var camBtns = document.querySelectorAll('[data-cam]');
    for (var i = 0; i < camBtns.length; i++) {
      camBtns[i].addEventListener('click', function () {
        applyCameraPreset(this.getAttribute('data-cam'), false);
      });
    }

    dom.explodeSlider.addEventListener('input', function () {
      setExplode(Number(this.value) / 100, false);
    });

    var vBtns = document.querySelectorAll('[data-view]');
    for (var j = 0; j < vBtns.length; j++) {
      vBtns[j].addEventListener('click', function () {
        applyViewMode(this.getAttribute('data-view'));
      });
    }

    var sBtns = document.querySelectorAll('[data-sim]');
    for (var k = 0; k < sBtns.length; k++) {
      sBtns[k].addEventListener('click', function () {
        applySimMode(this.getAttribute('data-sim'));
      });
    }

    dom.btnLabels.addEventListener('click', function () {
      state.showLabels = !state.showLabels;
      this.classList.toggle('active', state.showLabels);
      dom.calloutLayer.classList.toggle('labels-hidden', !state.showLabels);
    });

    dom.btnRotate.addEventListener('click', function () {
      state.autoRotate = !state.autoRotate;
      controls.autoRotate = state.autoRotate;
      this.classList.toggle('active', state.autoRotate);
    });

    dom.btnReset.addEventListener('click', function () {
      setExplode(0, false);
      applyViewMode('standard');
      applySimMode('inspect');
      state.autoRotate = false;
      controls.autoRotate = false;
      dom.btnRotate.classList.remove('active');
      state.showLabels = true;
      dom.btnLabels.classList.add('active');
      dom.calloutLayer.classList.remove('labels-hidden');
      applyCameraPreset('iso', false);
      selectComponent('nvme-mi-oob-bus', false);
    });
  }

  function applyUrlParameters() {
    var params = new URLSearchParams(window.location.search);

    var view = params.get('view');
    if (view && ['standard', 'xray', 'traces'].indexOf(view) !== -1) {
      applyViewMode(view);
    } else {
      applyViewMode('standard');
    }

    var explodeParam = params.get('explode');
    if (explodeParam !== null) {
      var ev = parseFloat(explodeParam);
      if (!isNaN(ev)) {
        if (ev > 1) ev = ev / 100;
        setExplode(ev, true);
      }
    }

    var sim = params.get('sim');
    if (sim && ['inspect', 'inband', 'nvmemi', 'standby'].indexOf(sim) !== -1) {
      applySimMode(sim);
    } else {
      applySimMode('inspect');
    }

    var labels = params.get('labels');
    if (labels === '0' || labels === 'false') {
      state.showLabels = false;
      dom.btnLabels.classList.remove('active');
      dom.calloutLayer.classList.add('labels-hidden');
    }

    var sel = params.get('select');
    if (sel && COMP_BY_ID[sel]) {
      selectComponent(sel, false);
    } else if (sim === 'inband') {
      selectComponent('pcie-switch-bus', false);
    } else if (sim === 'standby') {
      selectComponent('power-rails', false);
    } else {
      selectComponent('nvme-mi-oob-bus', false);
    }

    var cam = params.get('cam');
    if (cam && CAMERA_PRESETS[cam]) {
      applyCameraPreset(cam, true);
    } else if (state.currentExplode >= 0.35) {
      glideCameraTo([15.6, 13.8, 21.0], [0.65, 1.30, 0.15], true);
    } else {
      applyCameraPreset('iso', true);
    }
  }

  // ============================================================================
  // 11. INITIALIZE WEBGL STUDIO SCENE & RENDER LOOP
  // ============================================================================
  function init() {
    container = document.getElementById('ssd-canvas-container');
    dom = {
      bomGrid: document.getElementById('bom-grid'),
      calloutLayer: document.getElementById('callout-layer'),
      hoverTooltip: document.getElementById('hover-tooltip'),
      hoverTooltipNum: document.getElementById('hover-tooltip-num'),
      hoverTooltipName: document.getElementById('hover-tooltip-name'),
      viewportHint: document.getElementById('viewport-hint'),
      simBanner: document.getElementById('sim-banner'),
      simBannerText: document.getElementById('sim-banner-text'),
      explodeSlider: document.getElementById('explode-slider'),
      explodeVal: document.getElementById('explode-val'),
      btnLabels: document.getElementById('btn-labels'),
      btnRotate: document.getElementById('btn-rotate'),
      btnReset: document.getElementById('btn-reset'),
      partBadgeNum: document.getElementById('part-badge-num'),
      partName: document.getElementById('part-name'),
      partCategory: document.getElementById('part-category'),
      partInterface: document.getElementById('part-interface'),
      partDomain: document.getElementById('part-domain'),
      partSpecs: document.getElementById('part-specs'),
      partRole: document.getElementById('part-role'),
      partValidation: document.getElementById('part-validation')
    };

    if (window.SuiteKit) {
      window.SuiteKit.mountHeaderTools(document.querySelector('.camera-presets'));
      window.SuiteKit.mountContinue(document.getElementById('sk-continue-slot'), 'ssd3d', 'system');
    }

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (webglErr) {
      buildUiLists();
      selectComponent('nvme-mi-oob-bus', false);
      if (dom.viewportHint) {
        dom.viewportHint.textContent = '3D WebGL viewport requires GPU acceleration — browse all system platform assemblies and clickable engineering specs on the right.';
      }
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environment = buildStudioEnvironment(renderer);

    camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 0.2, 160);
    camera.position.set(12.4, 11.4, 16.2);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.95;
    controls.panSpeed = 0.75;
    controls.minDistance = 5.5;
    controls.maxDistance = 38.0;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.autoRotateSpeed = 0.95;

    // 3-Point Engineering Studio Lighting (Exact visual match to Device Cutaway!)
    var hemiLight = new THREE.HemisphereLight(0xf8fbff, 0xcbd5e1, 0.80);
    scene.add(hemiLight);

    var keyLight = new THREE.DirectionalLight(0xfffaf0, 1.32);
    keyLight.position.set(14.0, 22.0, 13.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 58;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    var fillLight = new THREE.DirectionalLight(0xdbeafe, 0.56);
    fillLight.position.set(-15.0, 11.0, 9.5);
    scene.add(fillLight);

    var rimLight = new THREE.DirectionalLight(0xffffff, 0.58);
    rimLight.position.set(-4.0, 13.0, -16.0);
    scene.add(rimLight);

    // Subtle Studio Floor Millimeter Grid + Soft Contact Shadow Plane
    var gridTex = createFloorGridTexture();
    var floorGrid = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, depthWrite: false })
    );
    floorGrid.rotation.x = -Math.PI / 2;
    floorGrid.position.y = -0.02;
    scene.add(floorGrid);

    var shadowTex = createContactShadowTexture();
    var contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(20.5, 14.5),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.01;
    scene.add(contactShadow);

    var shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: 0.13 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.0;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    scene.add(rootGroup);
    buildPlatformAssemblies();
    scene.add(simPulseGroup);

    buildUiLists();
    bindUiControls();
    bindPointerEvents();
    applyUrlParameters();

    function handleResize() {
      var w = container.clientWidth;
      var h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', handleResize);

    function animate() {
      requestAnimationFrame(animate);
      var dt = Math.min(0.05, clock.getDelta());
      var elapsed = clock.elapsedTime;

      if (Math.abs(state.currentExplode - state.targetExplode) > 0.0008) {
        state.currentExplode += (state.targetExplode - state.currentExplode) * Math.min(1, dt * 8.5);
        applyExplodePositions(state.currentExplode);
      }

      if (camAnim.active) {
        camAnim.progress += dt / camAnim.duration;
        var t = Math.min(1, camAnim.progress);
        var ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
        controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
        if (t >= 1) camAnim.active = false;
      }

      controls.update();
      updateSimPulses(dt);
      refreshMaterials(elapsed);
      renderer.render(scene, camera);
      updateCalloutPins();
    }

    // Immediate first-frame sync for zero-flash load & crisp headless screenshots
    refreshMaterials(0.45);
    updateSimPulses(0.40);
    renderer.render(scene, camera);
    updateCalloutPins();
    animate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
