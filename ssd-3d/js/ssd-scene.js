/* ============================================================================
 * Enterprise NVMe eSSD (E3.S / U.2) — Interactive 3D WebGL Hardware Engine
 * Three.js r147 Classic Global (`THREE` + `THREE.OrbitControls`)
 * 12 Clickable, Explodable, PBR-Shaded Hardware Assemblies + Live Simulations
 * ========================================================================== */
(function () {
  'use strict';

  var COMPONENTS = window.SSD_COMPONENTS || [];
  var COMP_BY_ID = window.SSD_COMPONENTS_BY_ID || {};
  var CAMERA_PRESETS = window.SSD_CAMERA_PRESETS || {};
  var SIM_BANNERS = window.SSD_SIM_BANNERS || {};

  // ---------- Application State ----------
  var state = {
    selectedId: 'nvme-controller',
    hoveredId: null,
    housingMode: 'cutaway', // cutaway | solid | xray | bare
    simMode: 'inspect',     // inspect | read | plp | thermal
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
  var assemblies = {};          // id -> { group, basePos, explodeVec, anchorLocal, extras }
  var pickableMeshes = [];      // all raycastable meshes
  var componentMeshes = {};     // id -> Mesh[]
  var originalMatProps = new WeakMap(); // Material -> { color, emissive, emissiveIntensity, opacity, roughness, metalness }
  var explodeGuidesGroup = new THREE.Group();

  // Special animated sub-parts
  var heatsinkModes = { cutaway: null, solid: null, xray: null };
  var timModes = { cutaway: null, full: null };
  var controllerIhsGroup = null;
  var heroNandCapGroup = null;
  var onfiTraceMeshes = [];
  var plpCapBodyMeshes = [];
  var greenLedMat = null;
  var amberLedMat = null;
  var greenLedGlow = null;
  var amberLedGlow = null;
  var plpLossRing = null;

  // Signal Pulse Simulation System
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

  // Cutaway diagonal geometry helpers (shared between heatsink lid & TIM pads)
  // Diagonal connects world (-5.30, -2.55) -> (+5.30, +0.55)
  var CUT_X0 = -5.30, CUT_Z0 = -2.55;
  var CUT_X1 =  5.30, CUT_Z1 =  0.55;
  var CUT_SLOPE = (CUT_Z1 - CUT_Z0) / (CUT_X1 - CUT_X0); // 0.29245283

  function zCutAtX(x) {
    return CUT_Z0 + CUT_SLOPE * (x - CUT_X0);
  }
  function xCutAtZ(z) {
    return CUT_X0 + (z - CUT_Z0) / CUT_SLOPE;
  }

  // ============================================================================
  // 1. PROCEDURAL CANVAS TEXTURES (High-Resolution PBR Engineering Artwork)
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

  function createBrushedAluminumTextures() {
    var c = makeCanvas(512, 512);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#d3dae3';
    ctx.fillRect(0, 0, 512, 512);

    // Fine directional horizontal CNC brush streaks
    for (var i = 0; i < 1800; i++) {
      var y = Math.random() * 512;
      var x = Math.random() * 512;
      var len = 40 + Math.random() * 190;
      var shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(100,116,139,0.12)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, len, 1 + Math.random() * 1.1);
    }
    var map = finishTexture(c, true, 2, 2);

    var rc = makeCanvas(512, 512);
    var rctx = rc.getContext('2d');
    rctx.fillStyle = '#5a5a5a';
    rctx.fillRect(0, 0, 512, 512);
    for (var j = 0; j < 1400; j++) {
      var ry = Math.random() * 512;
      var rx = Math.random() * 512;
      var rlen = 30 + Math.random() * 160;
      var v = 72 + Math.floor(Math.random() * 44);
      rctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      rctx.fillRect(rx, ry, rlen, 1.2);
    }
    var rough = finishTexture(rc, false, 2, 2);
    return { map: map, roughnessMap: rough };
  }

  function createDriveBadgeTexture() {
    var c = makeCanvas(1024, 280);
    var ctx = c.getContext('2d');

    // Deep anodized slate plate with thin silver frame
    var grad = ctx.createLinearGradient(0, 0, 1024, 280);
    grad.addColorStop(0, '#18212f');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 280);

    // Subtle hairline anodized metallic border
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 1004, 260);

    // Left Cyan Accent Bar
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(28, 30, 10, 220);

    // Header Title
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('NVMe Gen5/6 eSSD', 58, 86);

    // Capacity Tag
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 44px ui-monospace, Menlo, monospace';
    ctx.fillText('15.36 TB', 560, 86);

    // Sub-spec line
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 24px ui-monospace, Menlo, monospace';
    ctx.fillText('E3.S / U.2 · PCIe x4 DUAL-PORT · 232L 3D TLC', 58, 134);

    // Divider line
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(58, 158);
    ctx.lineTo(790, 158);
    ctx.stroke();

    // Engineering Spec Footer
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px ui-monospace, Menlo, monospace';
    ctx.fillText('PLP 85ms · TCG OPAL 2.0 AES-XTS · 25W TDP · 12V 2.1A', 58, 198);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 18px ui-monospace, Menlo, monospace';
    ctx.fillText('SN: GM-E3S-1536T-REV42   FW: NVME2.1-ENTERPRISE   CE FC RoHS', 58, 236);

    // DataMatrix Barcode graphic on right
    var bx = 836, by = 48, cell = 11, grid = 14;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx - 12, by - 12, grid * cell + 24, grid * cell + 24);
    ctx.fillStyle = '#0f172a';
    for (var r = 0; r < grid; r++) {
      for (var col = 0; col < grid; col++) {
        var border = (col === 0 || r === grid - 1 || (r === 0 && col % 2 === 0) || (col === grid - 1 && r % 2 === 1));
        var hash = ((r * 37 + col * 73 + r * col * 11) % 7) < 3;
        if (border || hash) {
          ctx.fillRect(bx + col * cell, by + r * cell, cell - 0.5, cell - 0.5);
        }
      }
    }

    return finishTexture(c, true);
  }

  function createPcbTopTexture() {
    var W = 2048, H = 1320;
    var c = makeCanvas(W, H);
    var ctx = c.getContext('2d');

    // Deep matte server-grade emerald-slate solder mask
    ctx.fillStyle = '#14332a';
    ctx.fillRect(0, 0, W, H);

    // Subtle fiberglass weave micro-texture
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 14) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = 0; gy < H; gy += 14) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // Helper: world PCB X [-4.95..+5.00] -> canvas X [0..W], Z [-3.28..+3.28] -> canvas Y [0..H]
    function px(wx) { return ((wx + 4.95) / 9.95) * W; }
    function pz(wz) { return ((wz + 3.28) / 6.56) * H; }

    // Copper ground-plane pours under solder mask (slightly lighter emerald sheen)
    ctx.fillStyle = '#1b4338';
    ctx.fillRect(px(-4.75), pz(-3.08), px(4.78) - px(-4.75), pz(3.08) - pz(-3.08));

    // Perimeter keep-out dark border
    ctx.strokeStyle = '#0e241e';
    ctx.lineWidth = 20;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // High-speed PCIe Gen5/6 Differential Serpentine Traces (Connector -> Controller)
    ctx.strokeStyle = '#2d6a56';
    ctx.lineWidth = 4;
    for (var lane = 0; lane < 16; lane++) {
      var zStart = -1.65 + lane * 0.21;
      var zEnd = -0.95 + lane * 0.115;
      var y0 = pz(zStart);
      var y1 = pz(zEnd);
      var xStart = px(-4.65);
      var xMid1 = px(-3.95 + (lane % 4) * 0.08);
      var xMid2 = px(-2.35);
      var xEnd = px(-1.55);

      ctx.beginPath();
      ctx.moveTo(xStart, y0);
      ctx.lineTo(xMid1, y0);
      // Serpentine length-matching trombone wiggle
      for (var s = 0; s < 3; s++) {
        var sx = xMid1 + 26 + s * 34;
        ctx.lineTo(sx, y0 - 8);
        ctx.lineTo(sx + 16, y0 + 8);
      }
      ctx.lineTo(xMid2, y1);
      ctx.lineTo(xEnd, y1);
      ctx.stroke();
    }

    // Controller -> DRAM LPDDR5 Parallel Bus Traces
    ctx.strokeStyle = '#32755f';
    ctx.lineWidth = 3.2;
    for (var d = 0; d < 22; d++) {
      var dx = px(-1.42 + d * 0.072);
      ctx.beginPath();
      ctx.moveTo(dx, pz(0.75));
      ctx.lineTo(dx + (d % 2 === 0 ? 10 : -10), pz(1.08));
      ctx.lineTo(dx, pz(1.42));
      ctx.stroke();
    }

    // Controller -> 8-Channel ONFI Bus under-mask copper highways
    ctx.strokeStyle = '#2d6e59';
    ctx.lineWidth = 3.5;
    var nandRows = [-2.28, -0.76, 0.76, 2.28];
    for (var ch = 0; ch < 8; ch++) {
      var col = ch < 4 ? 0 : 1;
      var row = ch % 4;
      var targetX = col === 0 ? 1.72 : 3.55;
      var targetZ = nandRows[row];
      for (var bit = -2; bit <= 2; bit++) {
        var bz = targetZ + bit * 0.095;
        ctx.beginPath();
        ctx.moveTo(px(0.32), pz(-0.85 + ch * 0.22 + bit * 0.025));
        ctx.lineTo(px(0.72), pz(bz));
        ctx.lineTo(px(targetX), pz(bz));
        ctx.stroke();
      }
    }

    // Power Bus Copper Pour Strips (PLP <-> PMIC <-> Controller)
    ctx.strokeStyle = '#275d4c';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(px(-3.15), pz(2.0));
    ctx.lineTo(px(-3.15), pz(-0.35));
    ctx.lineTo(px(-1.45), pz(-0.35));
    ctx.stroke();

    // Stitching Vias (Gleaming ENIG Gold Via Arrays across GND planes & perimeter)
    ctx.fillStyle = '#d4af37';
    function drawVia(vx, vy, rad) {
      ctx.beginPath();
      ctx.arc(vx, vy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e241e';
      ctx.beginPath();
      ctx.arc(vx, vy, rad * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4af37';
    }
    // Perimeter ground via stitch
    for (var vx = -4.6; vx <= 4.7; vx += 0.36) {
      drawVia(px(vx), pz(-3.02), 5.5);
      drawVia(px(vx), pz(3.02), 5.5);
    }
    for (var vz = -2.7; vz <= 2.7; vz += 0.36) {
      drawVia(px(-4.72), pz(vz), 5.5);
      drawVia(px(4.82), pz(vz), 5.5);
    }
    // Internal via stitching clusters
    for (var iv = 0; iv < 140; iv++) {
      var rx = -4.3 + ((iv * 97) % 86) * 0.1;
      var rz = -2.7 + ((iv * 53) % 54) * 0.1;
      drawVia(px(rx), pz(rz), 4.2);
    }

    // 4 Plated Gold M3 Mounting Pad Rings
    var holes = [[-4.55, -2.88], [4.62, -2.88], [-4.55, 2.88], [4.62, 2.88]];
    holes.forEach(function (h) {
      var hx = px(h[0]), hy = pz(h[1]);
      ctx.fillStyle = '#d4af37';
      ctx.beginPath(); ctx.arc(hx, hy, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#091512';
      ctx.beginPath(); ctx.arc(hx, hy, 20, 0, Math.PI * 2); ctx.fill();
    });

    // Crisp White Engineering Silkscreen Outlines & Reference Designators
    ctx.strokeStyle = 'rgba(235, 245, 255, 0.78)';
    ctx.fillStyle = 'rgba(235, 245, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.font = 'bold 24px ui-monospace, Menlo, monospace';

    function silkBox(x1, z1, x2, z2, label) {
      var bx1 = px(x1), by1 = pz(z1), bw = px(x2) - bx1, bh = pz(z2) - by1;
      ctx.strokeRect(bx1, by1, bw, bh);
      if (label) {
        ctx.fillText(label, bx1 + 8, by1 - 10);
      }
    }

    silkBox(-1.72, -1.22, 0.42, 0.92, 'U1 NVMe CTRL');
    silkBox(-1.60, 1.30, 0.20, 2.66, 'U2 LPDDR5 16GB');
    silkBox(-4.22, 1.24, -2.10, 2.98, 'C1-C6 PLP BANK');
    silkBox(-4.22, -1.25, -2.10, 0.58, 'VR1 PMIC');

    // NAND Silkscreen Labels
    var nandCols = [1.72, 3.55];
    var chNum = 0;
    for (var ci = 0; ci < 2; ci++) {
      for (var ri = 0; ri < 4; ri++) {
        var cx = nandCols[ci], cz = nandRows[ri];
        silkBox(cx - 0.85, cz - 0.69, cx + 0.85, cz + 0.69, 'U1' + chNum + ' CH' + chNum);
        chNum++;
      }
    }

    // Board Engineering Legend Silkscreen
    ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.fillText('GM-eSSD-GEN6 · 12-LAYER MEGTRON-6 · 85Ω DIFF · REV 4.2', px(-2.45), pz(-2.55));
    ctx.font = '600 20px ui-monospace, Menlo, monospace';
    ctx.fillText('J1 SFF-8639 / E3.S', px(-4.72), pz(-2.32));
    ctx.fillText('Y1 25MHz', px(-2.20), pz(-1.65));
    ctx.fillText('U20 SPI/I3C', px(4.42), pz(0.92));

    // Gold Fiducial Targets
    var fids = [[-2.0, -2.65], [4.55, -2.2], [-2.0, 2.75]];
    fids.forEach(function (f) {
      ctx.fillStyle = '#e5c158';
      ctx.beginPath(); ctx.arc(px(f[0]), pz(f[1]), 11, 0, Math.PI * 2); ctx.fill();
    });

    return finishTexture(c, true);
  }

  function createPcbEdgeTexture() {
    // 12-layer green FR4 & bright internal copper ground/power lamination stripes
    var c = makeCanvas(256, 64);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#183c32';
    ctx.fillRect(0, 0, 256, 64);
    for (var layer = 0; layer < 12; layer++) {
      var y = 4 + layer * 5;
      ctx.fillStyle = (layer % 2 === 0) ? '#c88d42' : '#2a5a4b';
      ctx.fillRect(0, y, 256, (layer === 2 || layer === 5 || layer === 8 || layer === 11) ? 2.4 : 1.5);
    }
    return finishTexture(c, true, 12, 1);
  }

  function createControllerDieTexture() {
    var S = 1024;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');

    // Deep iridescent silicon wafer substrate
    var bg = ctx.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#131d36');
    bg.addColorStop(0.45, '#1b2b4d');
    bg.addColorStop(0.8, '#17364c');
    bg.addColorStop(1, '#111b30');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Micro lithography grid shimmer
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
    ctx.lineWidth = 1;
    for (var i = 0; i < S; i += 16) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
    }

    function dieBlock(x, y, w, h, fill, border, title, sub, cellsX, cellsY) {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);

      // Internal micro-cell array pattern
      if (cellsX && cellsY) {
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        var pad = 10;
        var cw = (w - pad * 2) / cellsX;
        var ch = (h - pad * 2) / cellsY;
        for (var cx = 0; cx < cellsX; cx++) {
          for (var cy = 0; cy < cellsY; cy++) {
            ctx.fillRect(x + pad + cx * cw + 2, y + pad + cy * ch + 2, cw - 4, ch - 4);
          }
        }
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
      ctx.fillText(title, x + 16, y + 38);
      if (sub) {
        ctx.fillStyle = '#bae6fd';
        ctx.font = '600 19px ui-monospace, Menlo, monospace';
        ctx.fillText(sub, x + 16, y + 66);
      }
    }

    // Left Edge: PCIe Gen5/6 x4 SerDes PHY
    dieBlock(24, 28, 178, 760, '#1e3a5f', '#38bdf8', 'PCIe 6.0', 'x4 SerDes PHY', 2, 12);

    // Center-Top: 16-Core ARM Cortex-R8/R52 FTL Array
    dieBlock(222, 28, 560, 290, '#2e265a', '#a78bfa', '16-CORE ARM CORTEX-R8/R52', 'FTL · NVMe 2.1 · QoS Scheduler', 8, 4);

    // Center-Mid Left: TCG Opal 2.0 AES-256-XTS Crypto Core
    dieBlock(222, 338, 270, 210, '#422042', '#f472b6', 'AES-256-XTS', 'TCG Opal 2.0', 4, 3);

    // Center-Mid Right: Soft-Decision LDPC ECC Engine
    dieBlock(512, 338, 270, 210, '#164e4a', '#2dd4bf', 'LDPC ECC', 'Soft-Dec + RAID', 4, 3);

    // Center-Lower: On-Die SRAM & DMA Buffer
    dieBlock(222, 568, 560, 220, '#3b2e16', '#fbbf24', 'HIGH-SPEED SRAM + DMA', '4KB Coalescing & Metadata Cache', 10, 3);

    // Bottom Edge: LPDDR5 / DDR4 DRAM Controller PHY
    dieBlock(24, 810, 758, 186, '#1c3d52', '#0ea5e9', 'LPDDR5-6400 / DDR4 MEM CTRL + INLINE ECC', '64-bit Dual-Channel L2P Table Interface', 12, 2);

    // Right Edge: 8-Channel ONFI 5.2 / 6.0 PHY Beachfront
    dieBlock(802, 28, 198, 968, '#19453b', '#34d399', 'ONFI 5.2', '8-Ch PHY', 2, 16);

    // Die Outer Seal Ring
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, S - 16, S - 16);

    return finishTexture(c, true);
  }

  function createControllerIhsTexture() {
    var S = 512;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#cfd6df');
    grad.addColorStop(0.5, '#dfe5ed');
    grad.addColorStop(1, '#bcc5d1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // Fine brushed nickel micro-grain
    for (var i = 0; i < 900; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(71,85,105,0.09)';
      ctx.fillRect(Math.random() * S, Math.random() * S, 60 + Math.random() * 140, 1.2);
    }

    // Laser-etched border & Pin 1 triangle
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, S - 48, S - 48);

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(42, 42); ctx.lineTo(86, 42); ctx.lineTo(42, 86);
    ctx.closePath(); ctx.fill();

    // Laser-etched enterprise controller typography
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 42px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('NVMe GEN5/6', 74, 175);
    ctx.font = 'bold 34px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#334155';
    ctx.fillText('eSSD CTRL ASIC', 74, 224);

    ctx.fillStyle = '#475569';
    ctx.font = '600 22px ui-monospace, Menlo, monospace';
    ctx.fillText('16-CORE ARM · 5nm FinFET', 74, 290);
    ctx.fillText('8-CH ONFI 5.2 · LDPC ECC', 74, 326);
    ctx.fillText('TCG OPAL 2.0 · AES-256-XTS', 74, 362);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px ui-monospace, Menlo, monospace';
    ctx.fillText('LOT 2648A · TAIWAN · Pb-FREE', 74, 434);

    return finishTexture(c, true);
  }

  function createDramTexture() {
    var c = makeCanvas(512, 360);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#1e232b';
    ctx.fillRect(0, 0, 512, 360);

    // Subtle matte epoxy speckle
    for (var i = 0; i < 1600; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * 512, Math.random() * 360, 2, 2);
    }

    // Pin-1 circle
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(44, 44, 12, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 44px ui-monospace, Menlo, monospace';
    ctx.fillText('LPDDR5-6400', 46, 148);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 34px ui-monospace, Menlo, monospace';
    ctx.fillText('16 GB · INLINE ECC', 46, 206);
    ctx.font = '600 24px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText('4KB L2P FTL MAPPING CACHE', 46, 266);
    ctx.fillText('FBGA-315 · 1.1V VDD2', 46, 306);

    return finishTexture(c, true);
  }

  function createNandTexture(channelIdx) {
    var c = makeCanvas(512, 384);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, 512, 384);

    for (var i = 0; i < 1400; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * 512, Math.random() * 384, 2, 2);
    }

    // Pin 1 dimple
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(46, 46, 13, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#d1d9e4';
    ctx.font = 'bold 44px ui-monospace, Menlo, monospace';
    ctx.fillText('232L 3D TLC', 46, 146);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 34px ui-monospace, Menlo, monospace';
    ctx.fillText('16 Tb · 8-DIE STACK', 46, 204);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 30px ui-monospace, Menlo, monospace';
    ctx.fillText('ONFI 5.2 · CH' + channelIdx, 46, 268);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 22px ui-monospace, Menlo, monospace';
    ctx.fillText('BGA-154 · NV-LPDDR4 · 3600MT/s', 46, 326);

    return finishTexture(c, true);
  }

  function createNandDieTopTexture() {
    var c = makeCanvas(512, 512);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#203052');
    g.addColorStop(0.5, '#2b4772');
    g.addColorStop(1, '#1a2d4c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // 4-Plane 3D NAND Memory Array Tiles
    var planes = [[24, 24], [268, 24], [24, 268], [268, 268]];
    planes.forEach(function (p) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(p[0], p[1], 220, 220);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.strokeRect(p[0], p[1], 220, 220);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.lineWidth = 1;
      for (var k = 16; k < 220; k += 18) {
        ctx.beginPath(); ctx.moveTo(p[0] + k, p[1]); ctx.lineTo(p[0] + k, p[1] + 220); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p[0], p[1] + k); ctx.lineTo(p[0] + 220, p[1] + k); ctx.stroke();
      }
    });

    // Edge Gold Bond Pads along +X and +Z
    ctx.fillStyle = '#facc15';
    for (var b = 36; b <= 470; b += 34) {
      ctx.fillRect(490, b, 16, 18);
      ctx.fillRect(b, 490, 18, 16);
    }

    return finishTexture(c, true);
  }

  function createPlpCapTexture() {
    var c = makeCanvas(256, 128);
    var ctx = c.getContext('2d');

    // Iconic enterprise golden-amber tantalum/polymer capacitor body
    var grad = ctx.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0, '#d98a16');
    grad.addColorStop(0.5, '#e69f24');
    grad.addColorStop(1, '#c47810');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Anode/Cathode polarity bar on left
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, 34, 128);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 28px ui-monospace, Menlo, monospace';
    ctx.fillText('+', 9, 73);

    // Crisp laser rating typography
    ctx.fillStyle = '#451a03';
    ctx.font = 'bold 30px ui-monospace, Menlo, monospace';
    ctx.fillText('470µF', 48, 56);
    ctx.font = 'bold 24px ui-monospace, Menlo, monospace';
    ctx.fillText('16V · PLP', 48, 96);

    return finishTexture(c, true);
  }

  function createInductorTexture(code) {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#252930';
    ctx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 1200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 92px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, 128, 128);
    return finishTexture(c, true);
  }

  function createPmicTexture() {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(32, 32, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 38px ui-monospace, Menlo, monospace';
    ctx.fillText('PMIC', 42, 108);
    ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('4-PH BUCK', 42, 152);
    ctx.fillText('12V→0.85V', 42, 192);
    return finishTexture(c, true);
  }

  function createFloorGridAndShadowTexture() {
    var S = 1024;
    var c = makeCanvas(S, S);
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S);

    // Soft radial vignette mask via alpha
    // First draw crisp architectural millimeter CAD grid
    var center = S / 2;
    var minorStep = 24;
    var majorStep = 120;

    for (var x = 0; x <= S; x += minorStep) {
      var isMajor = (Math.abs(x - center) % majorStep) < 1;
      ctx.strokeStyle = isMajor ? 'rgba(100, 116, 139, 0.24)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke();
    }
    for (var y = 0; y <= S; y += minorStep) {
      var isMajorY = (Math.abs(y - center) % majorStep) < 1;
      ctx.strokeStyle = isMajorY ? 'rgba(100, 116, 139, 0.24)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = isMajorY ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
    }

    // Radial fade to completely transparent perimeter (no square floor edge!)
    ctx.globalCompositeOperation = 'destination-in';
    var rad = ctx.createRadialGradient(center, center, S * 0.12, center, center, S * 0.48);
    rad.addColorStop(0, 'rgba(0,0,0,1)');
    rad.addColorStop(0.65, 'rgba(0,0,0,0.65)');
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
    var g = ctx.createRadialGradient(256, 192, 48, 256, 192, 238);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    g.addColorStop(0.55, 'rgba(15, 23, 42, 0.17)');
    g.addColorStop(0.85, 'rgba(15, 23, 42, 0.04)');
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

    // Bright overhead main softbox panel
    var topBox = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    topBox.position.set(0, 9, 0);
    topBox.rotation.x = Math.PI / 2;
    envScene.add(topBox);

    // Warm key strip light
    var keyStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff8eb, side: THREE.DoubleSide })
    );
    keyStrip.position.set(10, 5, 7);
    keyStrip.lookAt(0, 0, 0);
    envScene.add(keyStrip);

    // Cool sky fill bounce card
    var fillStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 6),
      new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.DoubleSide })
    );
    fillStrip.position.set(-10, 4, -5);
    fillStrip.lookAt(0, 0, 0);
    envScene.add(fillStrip);

    // Dark floor reflection card for crisp metallic contrast
    var floorCard = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: 0x8b99ab, side: THREE.DoubleSide })
    );
    floorCard.position.set(0, -6, 0);
    floorCard.rotation.x = -Math.PI / 2;
    envScene.add(floorCard);

    var envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  }

  // ============================================================================
  // 3. HELPER FUNCTIONS (Mesh Registration, Material Cloning, Extrusion)
  // ============================================================================
  function snapshotMaterial(mat) {
    if (!mat || originalMatProps.has(mat)) return;
    originalMatProps.set(mat, {
      color: mat.color ? mat.color.clone() : null,
      emissive: mat.emissive ? mat.emissive.clone() : null,
      emissiveIntensity: typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 0,
      opacity: typeof mat.opacity === 'number' ? mat.opacity : 1,
      roughness: typeof mat.roughness === 'number' ? mat.roughness : 0.5,
      metalness: typeof mat.metalness === 'number' ? mat.metalness : 0.0
    });
  }

  function tagComponent(obj, compId, pickable) {
    if (!componentMeshes[compId]) componentMeshes[compId] = [];
    obj.traverse(function (child) {
      if (child.isMesh) {
        child.userData.componentId = compId;
        // Clone materials per component group if needed so thermal/selection tinting stays isolated per component
        if (Array.isArray(child.material)) {
          child.material = child.material.map(function (m) {
            var c = m.clone();
            snapshotMaterial(c);
            return c;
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

  // Helper: Extrude a horizontal XZ polygon upwards from yBottom to yBottom + height
  // Pass points as [[x, z], ...] in counter-clockwise or clockwise order
  function extrudeXZPolygon(pointsXZ, height, bevelSize, material) {
    var shape = new THREE.Shape();
    shape.moveTo(pointsXZ[0][0], -pointsXZ[0][1]);
    for (var i = 1; i < pointsXZ.length; i++) {
      shape.lineTo(pointsXZ[i][0], -pointsXZ[i][1]);
    }
    shape.closePath();

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: bevelSize > 0,
      bevelThickness: bevelSize,
      bevelSize: bevelSize,
      bevelSegments: 2
    });
    var mesh = new THREE.Mesh(geo, material);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  function makeRoundedRectPoints(x0, z0, x1, z1, r) {
    return [
      [x0 + r, z0],
      [x1 - r, z0],
      [x1, z0 + r],
      [x1, z1 - r],
      [x1 - r, z1],
      [x0 + r, z1],
      [x0, z1 - r],
      [x0, z0 + r]
    ];
  }

  // ============================================================================
  // 4. BUILD ALL 12 DETAILED 3D HARDWARE ASSEMBLIES
  // ============================================================================
  function buildHardwareAssemblies() {
    var aluTex = createBrushedAluminumTextures();

    // Shared Base Prototype Materials (cloned automatically per tagged mesh!)
    var matAluLight = new THREE.MeshStandardMaterial({
      color: 0xd9e1ea,
      map: aluTex.map,
      roughnessMap: aluTex.roughnessMap,
      metalness: 0.84,
      roughness: 0.30
    });
    var matAluDark = new THREE.MeshStandardMaterial({
      color: 0x627083,
      map: aluTex.map,
      roughnessMap: aluTex.roughnessMap,
      metalness: 0.82,
      roughness: 0.34
    });
    var matCutEdge = new THREE.MeshStandardMaterial({
      color: 0xeef4fa,
      metalness: 0.90,
      roughness: 0.18
    });
    var matSteel = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.22
    });
    var matGold = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.94,
      roughness: 0.18
    });
    var matCopperBus = new THREE.MeshStandardMaterial({
      color: 0xd99b38,
      metalness: 0.90,
      roughness: 0.24
    });
    var matDarkPolymer = new THREE.MeshStandardMaterial({
      color: 0x1e242e,
      metalness: 0.08,
      roughness: 0.56
    });
    var matSubstrateGreen = new THREE.MeshStandardMaterial({
      color: 0x144536,
      metalness: 0.12,
      roughness: 0.52
    });
    var matSolderBall = new THREE.MeshStandardMaterial({
      color: 0xdce3ec,
      metalness: 0.94,
      roughness: 0.15
    });
    var matTimCyan = new THREE.MeshStandardMaterial({
      color: 0x22b8cf,
      metalness: 0.04,
      roughness: 0.58
    });

    // ------------------------------------------------------------------------
    // #3: CHASSIS BASE — Anodized Aluminum Lower Shell & Mounting Standoffs
    // ------------------------------------------------------------------------
    (function buildChassisBase() {
      var g = new THREE.Group();

      // Main bottom CNC tray plate (Y = 0.04 .. 0.20)
      var basePts = makeRoundedRectPoints(-5.28, -3.58, 5.28, 3.58, 0.22);
      var basePlate = extrudeXZPolygon(basePts, 0.16, 0.02, matAluDark);
      basePlate.position.y = 0.04;
      basePlate.castShadow = true;
      basePlate.receiveShadow = true;
      g.add(basePlate);

      // Perimeter lower sidewalls rising to Y = 0.66
      var wallH = 0.46;
      var wallY = 0.20 + wallH / 2;
      // Back wall (-Z)
      var wallBack = new THREE.Mesh(new THREE.BoxGeometry(10.30, wallH, 0.24), matAluDark);
      wallBack.position.set(0, wallY, -3.46);
      wallBack.castShadow = true; wallBack.receiveShadow = true;
      g.add(wallBack);
      // Front wall (+Z)
      var wallFront = new THREE.Mesh(new THREE.BoxGeometry(10.30, wallH, 0.24), matAluDark);
      wallFront.position.set(0, wallY, 3.46);
      wallFront.castShadow = true; wallFront.receiveShadow = true;
      g.add(wallFront);
      // Right bezel end-wall (+X) with small LED cutout gap
      var wallRightA = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 4.40), matAluDark);
      wallRightA.position.set(5.16, wallY, -1.25);
      wallRightA.castShadow = true; wallRightA.receiveShadow = true;
      g.add(wallRightA);
      var wallRightB = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 1.20), matAluDark);
      wallRightB.position.set(5.16, wallY, 2.86);
      wallRightB.castShadow = true; wallRightB.receiveShadow = true;
      g.add(wallRightB);
      // Left host-connector framing ears (-X, flanking the U.2/E3.S slot)
      var wallLeftTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, wallH, 1.25), matAluDark);
      wallLeftTop.position.set(-5.15, wallY, -2.92);
      g.add(wallLeftTop);
      var wallLeftBot = new THREE.Mesh(new THREE.BoxGeometry(0.26, wallH, 1.25), matAluDark);
      wallLeftBot.position.set(-5.15, wallY, 2.92);
      g.add(wallLeftBot);

      // Side M3 Enterprise Carrier Mounting Screw Bosses (stainless threaded inserts)
      var mountXs = [-3.4, 3.4];
      var mountZs = [-3.58, 3.58];
      mountXs.forEach(function (mx) {
        mountZs.forEach(function (mz) {
          var insert = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), matSteel);
          insert.rotation.x = Math.PI / 2;
          insert.position.set(mx, 0.38, mz);
          g.add(insert);
          var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 12), matDarkPolymer);
          hole.rotation.x = Math.PI / 2;
          hole.position.set(mx, 0.38, mz);
          g.add(hole);
        });
      });

      // 4 Internal Plated PCB Standoffs rising to Y = 0.44
      var standoffs = [[-4.55, -2.88], [4.62, -2.88], [-4.55, 2.88], [4.62, 2.88]];
      standoffs.forEach(function (s) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.24, 16), matSteel);
        post.position.set(s[0], 0.32, s[1]);
        g.add(post);
      });

      // Bottom-side TIM cooling pad strip inside lower tray
      var botPad = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 5.1), matTimCyan);
      botPad.position.set(2.55, 0.24, 0);
      g.add(botPad);

      tagComponent(g, 'chassis-base');
      registerAssembly('chassis-base', g, [0, -1.65, 0], [-4.55, 0.34, 3.48]);
    })();

    // ------------------------------------------------------------------------
    // #4: PCB BOARD — 12-Layer High-Speed Server PCB + Bottom NAND + SMD Parts
    // ------------------------------------------------------------------------
    (function buildPcbBoard() {
      var g = new THREE.Group();

      var pcbTopTex = createPcbTopTexture();
      var pcbEdgeTex = createPcbEdgeTexture();

      var matPcbTop = new THREE.MeshStandardMaterial({
        map: pcbTopTex,
        roughness: 0.46,
        metalness: 0.16
      });
      var matPcbBottom = new THREE.MeshStandardMaterial({
        color: 0x133027,
        roughness: 0.52,
        metalness: 0.14
      });
      var matPcbEdge = new THREE.MeshStandardMaterial({
        map: pcbEdgeTex,
        roughness: 0.40,
        metalness: 0.45
      });

      // Main 12-layer board slab (X: -4.95..+5.00 = 9.95, Z: -3.28..+3.28 = 6.56, Y: 0.44..0.58)
      var pcbBox = new THREE.Mesh(
        new THREE.BoxGeometry(9.95, 0.14, 6.56),
        [matPcbEdge, matPcbEdge, matPcbTop, matPcbBottom, matPcbEdge, matPcbEdge]
      );
      pcbBox.position.set(0.025, 0.51, 0);
      pcbBox.castShadow = true;
      pcbBox.receiveShadow = true;
      g.add(pcbBox);

      // 25 MHz Precision Metal-Can Crystal Oscillator (Y1)
      var xtal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.26), matSteel);
      xtal.position.set(-1.95, 0.62, -1.45);
      g.add(xtal);
      var xtalBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.28), matDarkPolymer);
      xtalBase.position.set(-1.95, 0.59, -1.45);
      g.add(xtalBase);

      // Rear-left Hot-Swap eFuse & Bulk MLCC protection array (keeps PCB dense corner-to-corner)
      var efuse = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.52), matDarkPolymer);
      efuse.position.set(-3.45, 0.635, -2.25);
      g.add(efuse);
      var tvs = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.36), matDarkPolymer);
      tvs.position.set(-2.55, 0.65, -2.30);
      g.add(tvs);

      // High-density SMD MLCC Decoupling Capacitor Rows (InstancedMesh for crispness & speed)
      var mlccBodyGeo = new THREE.BoxGeometry(0.11, 0.055, 0.06);
      var mlccMat = new THREE.MeshStandardMaterial({ color: 0xb88652, roughness: 0.38, metalness: 0.25 });
      var mlccPositions = [];
      // Around Controller
      for (var i = 0; i < 10; i++) {
        mlccPositions.push([-1.50 + i * 0.19, 0.608, -1.32]);
        mlccPositions.push([-1.50 + i * 0.19, 0.608, 1.04]);
      }
      // Around DRAM
      for (var j = 0; j < 8; j++) {
        mlccPositions.push([-1.45 + j * 0.21, 0.608, 2.74]);
      }
      // PCIe AC-coupling capacitors (16 micro caps right next to connector!)
      for (var k = 0; k < 16; k++) {
        mlccPositions.push([-4.46, 0.608, -1.65 + k * 0.22]);
      }
      var mlccInst = new THREE.InstancedMesh(mlccBodyGeo, mlccMat, mlccPositions.length);
      var dummy = new THREE.Object3D();
      for (var m = 0; m < mlccPositions.length; m++) {
        dummy.position.set(mlccPositions[m][0], mlccPositions[m][1], mlccPositions[m][2]);
        dummy.rotation.y = m >= 28 ? Math.PI / 2 : 0;
        dummy.updateMatrix();
        mlccInst.setMatrixAt(m, dummy.matrix);
      }
      mlccInst.instanceMatrix.needsUpdate = true;
      g.add(mlccInst);

      // 4 Underside 3D NAND Packages (mounted to PCB bottom face, visible when orbiting underneath!)
      var underNandMat = new THREE.MeshStandardMaterial({ color: 0x1d232b, roughness: 0.52, metalness: 0.14 });
      var underCoords = [[1.72, -1.45], [1.72, 1.45], [3.55, -1.45], [3.55, 1.45]];
      underCoords.forEach(function (uc) {
        var pkg = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.24), underNandMat);
        pkg.position.set(uc[0], 0.37, uc[1]);
        g.add(pkg);
      });

      tagComponent(g, 'pcb-board');
      registerAssembly('pcb-board', g, [0, 0, 0], [-2.12, 0.62, -2.02]);
    })();

    // ------------------------------------------------------------------------
    // #5: PCIE CONNECTOR — U.2 (SFF-8639) / E3.S PCIe Gen5/6 Edge Connector
    // ------------------------------------------------------------------------
    (function buildPcieConnector() {
      var g = new THREE.Group();

      // Main slotted dark LCP polymer shroud housing
      var bodyMain = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.36, 4.10), matDarkPolymer);
      bodyMain.position.set(-5.06, 0.54, 0);
      bodyMain.castShadow = true;
      g.add(bodyMain);

      // Center keying bridge & guide wings
      var guideTop = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.24), matDarkPolymer);
      guideTop.position.set(-5.20, 0.54, -2.06);
      g.add(guideTop);
      var guideBot = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.24), matDarkPolymer);
      guideBot.position.set(-5.20, 0.54, 2.06);
      g.add(guideBot);

      // Mating PCB edge tongue protruding cleanly left (-X) so gold PCIe Gen5/6 fingers gleam!
      var tongue = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 3.74), matSubstrateGreen);
      tongue.position.set(-5.52, 0.54, 0);
      g.add(tongue);

      // Keying notch cutout block in dark polymer
      var keyBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.15, 0.18), matDarkPolymer);
      keyBar.position.set(-5.50, 0.55, 0.58);
      g.add(keyBar);

      // Individual gleaming gold-plated PCIe x4 / Dual-Port TX/RX + Power + Sideband fingers!
      var pinCount = 34;
      var pinGeo = new THREE.BoxGeometry(0.64, 0.036, 0.062);
      var pinInst = new THREE.InstancedMesh(pinGeo, matGold, pinCount * 2);
      var dObj = new THREE.Object3D();
      var pIdx = 0;
      for (var i = 0; i < pinCount; i++) {
        var pz = -1.78 + i * 0.107;
        if (Math.abs(pz - 0.58) < 0.12) continue; // skip keying notch
        // Top-side gold finger
        dObj.position.set(-5.54, 0.605, pz);
        dObj.updateMatrix();
        pinInst.setMatrixAt(pIdx++, dObj.matrix);
        // Bottom-side gold finger
        dObj.position.set(-5.54, 0.475, pz);
        dObj.updateMatrix();
        pinInst.setMatrixAt(pIdx++, dObj.matrix);
      }
      pinInst.count = pIdx;
      pinInst.instanceMatrix.needsUpdate = true;
      g.add(pinInst);

      // SMT rear solder tails gripping the PCB
      var tailGeo = new THREE.BoxGeometry(0.24, 0.04, 0.05);
      var tailInst = new THREE.InstancedMesh(tailGeo, matGold, 28);
      for (var t = 0; t < 28; t++) {
        dObj.position.set(-4.64, 0.595, -1.75 + t * 0.129);
        dObj.updateMatrix();
        tailInst.setMatrixAt(t, dObj.matrix);
      }
      tailInst.instanceMatrix.needsUpdate = true;
      g.add(tailInst);

      // PLP power-loss disconnect indicator ring (only shown during PLP simulation)
      plpLossRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.045, 12, 32),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85 })
      );
      plpLossRing.rotation.y = Math.PI / 2;
      plpLossRing.position.set(-5.78, 0.54, 0);
      plpLossRing.visible = false;
      g.add(plpLossRing);

      tagComponent(g, 'pcie-connector');
      registerAssembly('pcie-connector', g, [-1.10, 0.06, 0], [-5.28, 0.78, 0.0]);
    })();

    // ------------------------------------------------------------------------
    // #6: NVMe CONTROLLER — Multi-Core Enterprise ASIC + Die Floorplan + Liftable IHS
    // ------------------------------------------------------------------------
    (function buildNvmeController() {
      var g = new THREE.Group();
      var cx = -0.65, cz = -0.15;

      // 6A: BGA Solder-Ball Grid underneath controller (14x14 instanced metallic spheres)
      var bgaGeo = new THREE.SphereGeometry(0.036, 8, 8);
      var bgaInst = new THREE.InstancedMesh(bgaGeo, matSolderBall, 14 * 14);
      var dObj = new THREE.Object3D();
      var bIdx = 0;
      for (var bx = 0; bx < 14; bx++) {
        for (var bz = 0; bz < 14; bz++) {
          dObj.position.set(cx - 0.86 + bx * 0.132, 0.608, cz - 0.86 + bz * 0.132);
          dObj.updateMatrix();
          bgaInst.setMatrixAt(bIdx++, dObj.matrix);
        }
      }
      bgaInst.instanceMatrix.needsUpdate = true;
      g.add(bgaInst);

      // 6B: Organic Flip-Chip BGA Substrate
      var substrate = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.08, 2.00), matSubstrateGreen);
      substrate.position.set(cx, 0.67, cz);
      substrate.castShadow = true;
      substrate.receiveShadow = true;
      g.add(substrate);

      // Perimeter Land-Side Micro-Decoupling Capacitors on Substrate
      var subCapGeo = new THREE.BoxGeometry(0.08, 0.04, 0.05);
      var subCapMat = new THREE.MeshStandardMaterial({ color: 0xc2935c, roughness: 0.35, metalness: 0.3 });
      var subCapInst = new THREE.InstancedMesh(subCapGeo, subCapMat, 24);
      for (var sc = 0; sc < 6; sc++) {
        var off = -0.62 + sc * 0.25;
        dObj.position.set(cx + off, 0.725, cz - 0.85); dObj.rotation.y = 0; dObj.updateMatrix();
        subCapInst.setMatrixAt(sc, dObj.matrix);
        dObj.position.set(cx + off, 0.725, cz + 0.85); dObj.updateMatrix();
        subCapInst.setMatrixAt(sc + 6, dObj.matrix);
        dObj.position.set(cx - 0.85, 0.725, cz + off); dObj.rotation.y = Math.PI / 2; dObj.updateMatrix();
        subCapInst.setMatrixAt(sc + 12, dObj.matrix);
        dObj.position.set(cx + 0.85, 0.725, cz + off); dObj.updateMatrix();
        subCapInst.setMatrixAt(sc + 18, dObj.matrix);
      }
      subCapInst.instanceMatrix.needsUpdate = true;
      g.add(subCapInst);

      // 6C: Exposed High-Res Procedural Multi-Core Silicon Die Floorplan!
      var dieTex = createControllerDieTexture();
      var dieSideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 });
      var dieTopMat = new THREE.MeshStandardMaterial({
        map: dieTex,
        metalness: 0.42,
        roughness: 0.16
      });
      var siliconDie = new THREE.Mesh(
        new THREE.BoxGeometry(1.30, 0.06, 1.30),
        [dieSideMat, dieSideMat, dieTopMat, dieSideMat, dieSideMat, dieSideMat]
      );
      siliconDie.position.set(cx, 0.74, cz);
      siliconDie.castShadow = true;
      g.add(siliconDie);

      // 6D: Nickel-Plated Copper IHS Lid (lifts upward independently during Exploded View!)
      controllerIhsGroup = new THREE.Group();
      var ihsTex = createControllerIhsTexture();
      var ihsSideMat = new THREE.MeshStandardMaterial({
        color: 0xd0d7e1,
        metalness: 0.90,
        roughness: 0.24
      });
      var ihsTopMat = new THREE.MeshStandardMaterial({
        map: ihsTex,
        metalness: 0.76,
        roughness: 0.26
      });

      // Base perimeter seal skirt of IHS
      var ihsRim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.045, 1.88), ihsSideMat);
      ihsRim.position.set(cx, 0.77, cz);
      controllerIhsGroup.add(ihsRim);

      // Main stepped nickel heat-spreader plateau
      var ihsCap = new THREE.Mesh(
        new THREE.BoxGeometry(1.74, 0.10, 1.74),
        [ihsSideMat, ihsSideMat, ihsTopMat, ihsSideMat, ihsSideMat, ihsSideMat]
      );
      ihsCap.position.set(cx, 0.835, cz);
      ihsCap.castShadow = true;
      ihsCap.receiveShadow = true;
      controllerIhsGroup.add(ihsCap);

      g.add(controllerIhsGroup);

      tagComponent(g, 'nvme-controller');
      registerAssembly('nvme-controller', g, [0, 0.52, 0], [cx, 0.96, cz]);
    })();

    // ------------------------------------------------------------------------
    // #7: DRAM CACHE — LPDDR5 / DDR4 16GB FBGA Package + Visible BGA Solder Balls
    // ------------------------------------------------------------------------
    (function buildDramCache() {
      var g = new THREE.Group();
      var dx = -0.70, dz = 1.98;

      // Microscopic BGA Solder-Ball Grid (12×9 metallic spheres underneath!)
      var ballGeo = new THREE.SphereGeometry(0.032, 8, 8);
      var ballInst = new THREE.InstancedMesh(ballGeo, matSolderBall, 12 * 9);
      var dObj = new THREE.Object3D();
      var idx = 0;
      for (var ix = 0; ix < 12; ix++) {
        for (var iz = 0; iz < 9; iz++) {
          dObj.position.set(dx - 0.72 + ix * 0.131, 0.606, dz - 0.48 + iz * 0.12);
          dObj.updateMatrix();
          ballInst.setMatrixAt(idx++, dObj.matrix);
        }
      }
      ballInst.instanceMatrix.needsUpdate = true;
      g.add(ballInst);

      // Dark substrate rim
      var sub = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.04, 1.20), matSubstrateGreen);
      sub.position.set(dx, 0.65, dz);
      g.add(sub);

      // FBGA Epoxy Mold Body with crisp laser marking
      var dramTex = createDramTexture();
      var dramSide = new THREE.MeshStandardMaterial({ color: 0x1c222a, roughness: 0.54, metalness: 0.12 });
      var dramTop = new THREE.MeshStandardMaterial({ map: dramTex, roughness: 0.48, metalness: 0.14 });
      var body = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 0.14, 1.16),
        [dramSide, dramSide, dramTop, dramSide, dramSide, dramSide]
      );
      body.position.set(dx, 0.74, dz);
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);

      tagComponent(g, 'dram-cache');
      registerAssembly('dram-cache', g, [0, 0.62, 0], [dx, 0.88, dz]);
    })();

    // ------------------------------------------------------------------------
    // #8: PLP CAPACITORS — 6× Enterprise Golden-Amber Tantalum/Polymer Holdup Bank
    // ------------------------------------------------------------------------
    (function buildPlpCapacitors() {
      var g = new THREE.Group();
      var capTex = createPlpCapTexture();
      var capSideMat = new THREE.MeshStandardMaterial({
        color: 0xd98a16,
        roughness: 0.34,
        metalness: 0.18
      });
      var capTopMat = new THREE.MeshStandardMaterial({
        map: capTex,
        roughness: 0.32,
        metalness: 0.20
      });

      // 2 rows × 3 columns of iconic enterprise SMD tantalum/polymer holdup capacitors
      // Zone: X [-4.15 .. -2.15], Z [+1.35 .. +2.90]
      var xs = [-3.80, -3.15, -2.50];
      var zs = [1.68, 2.52];

      xs.forEach(function (cx) {
        zs.forEach(function (cz) {
          // Golden-amber molded polymer body
          var body = new THREE.Mesh(
            new THREE.BoxGeometry(0.54, 0.26, 0.62),
            [capSideMat, capSideMat, capTopMat, capSideMat, capSideMat, capSideMat]
          );
          body.position.set(cx, 0.73, cz);
          body.castShadow = true;
          body.receiveShadow = true;
          g.add(body);
          plpCapBodyMeshes.push(body);

          // Gleaming silver-tin wrap-around endcap terminations
          var endL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.56), matSteel);
          endL.position.set(cx - 0.285, 0.70, cz);
          g.add(endL);
          var endR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.56), matSteel);
          endR.position.set(cx + 0.285, 0.70, cz);
          g.add(endR);
        });
      });

      // Current-sense shunt resistor & ESR health monitoring telemetry FETs beside bank
      var shunt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.18), matDarkPolymer);
      shunt.position.set(-2.35, 0.62, 1.15);
      g.add(shunt);
      var shuntCapL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.185), matSteel);
      shuntCapL.position.set(-2.50, 0.62, 1.15);
      g.add(shuntCapL);
      var shuntCapR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.185), matSteel);
      shuntCapR.position.set(-2.20, 0.62, 1.15);
      g.add(shuntCapR);

      tagComponent(g, 'plp-capacitors');
      registerAssembly('plp-capacitors', g, [0, 0.58, 0], [-3.15, 0.94, 2.10]);
    })();

    // ------------------------------------------------------------------------
    // #9: PMIC & VRM — Multi-Phase PMIC IC + 4× Shielded Ferrite Inductors
    // ------------------------------------------------------------------------
    (function buildPmicVrm() {
      var g = new THREE.Group();
      var px = -3.15, pz = -0.35;

      // Central QFN PMIC Controller IC
      var pmicTex = createPmicTexture();
      var pmicSide = new THREE.MeshStandardMaterial({ color: 0x1c2129, roughness: 0.50, metalness: 0.15 });
      var pmicTop = new THREE.MeshStandardMaterial({ map: pmicTex, roughness: 0.45, metalness: 0.18 });
      var pmicIc = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.11, 0.76),
        [pmicSide, pmicSide, pmicTop, pmicSide, pmicSide, pmicSide]
      );
      pmicIc.position.set(px, 0.635, pz);
      pmicIc.castShadow = true;
      g.add(pmicIc);

      // 4 Molded Dark-Ferrite Shielded Power Inductors (1R0 & 2R2)
      var indTex1R0 = createInductorTexture('1R0');
      var indTex2R2 = createInductorTexture('2R2');
      var indSide = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.58, metalness: 0.30 });
      var indConfigs = [
        { x: px - 0.76, z: pz - 0.56, tex: indTex1R0 },
        { x: px + 0.76, z: pz - 0.56, tex: indTex1R0 },
        { x: px - 0.76, z: pz + 0.56, tex: indTex2R2 },
        { x: px + 0.76, z: pz + 0.56, tex: indTex2R2 }
      ];
      indConfigs.forEach(function (ic) {
        var indTop = new THREE.MeshStandardMaterial({ map: ic.tex, roughness: 0.50, metalness: 0.25 });
        var core = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.26, 0.56),
          [indSide, indSide, indTop, indSide, indSide, indSide]
        );
        core.position.set(ic.x, 0.71, ic.z);
        core.castShadow = true;
        core.receiveShadow = true;
        g.add(core);
        // Bottom metallic inductor solder tabs
        var tab = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.05, 0.34), matSteel);
        tab.position.set(ic.x, 0.605, ic.z);
        g.add(tab);
      });

      // DrMOS power stages + VRM output ceramic caps
      var drmos1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.36), matDarkPolymer);
      drmos1.position.set(px, 0.62, pz - 0.72);
      g.add(drmos1);
      var drmos2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.36), matDarkPolymer);
      drmos2.position.set(px, 0.62, pz + 0.72);
      g.add(drmos2);

      tagComponent(g, 'pmic-vrm');
      registerAssembly('pmic-vrm', g, [0, 0.58, 0], [px, 0.90, pz]);
    })();

    // ------------------------------------------------------------------------
    // #10: ONFI BUS — 8-Channel Parallel ONFI 5.2/6.0 Copper Flash Trace Bus
    // ------------------------------------------------------------------------
    (function buildOnfiBus() {
      var g = new THREE.Group();
      var nandRows = [-2.28, -0.76, 0.76, 2.28];

      function addCopperRibbon(pts) {
        for (var i = 0; i < pts.length - 1; i++) {
          var a = pts[i], b = pts[i + 1];
          var dx = b[0] - a[0], dz = b[1] - a[1];
          var len = Math.sqrt(dx * dx + dz * dz);
          if (len < 0.001) continue;
          var ribbon = new THREE.Mesh(
            new THREE.BoxGeometry(len + 0.03, 0.024, 0.052),
            matCopperBus
          );
          ribbon.position.set((a[0] + b[0]) / 2, 0.594, (a[1] + b[1]) / 2);
          ribbon.rotation.y = -Math.atan2(dz, dx);
          g.add(ribbon);
          onfiTraceMeshes.push(ribbon);
        }
      }

      // 8 Distinct Parallel Copper Channels fanning from Controller Right Edge (+0.32) -> 8 NAND Packages
      for (var ch = 0; ch < 8; ch++) {
        var col = ch < 4 ? 0 : 1;
        var row = ch % 4;
        var startZ = -0.88 + ch * 0.21;
        var endX = col === 0 ? 1.15 : 2.95;
        var endZ = nandRows[row] + (col === 0 ? -0.14 : 0.14);
        var bendX = col === 0 ? 0.62 + (row % 2) * 0.08 : 0.78 + (row % 2) * 0.08;

        // Route Col 1 traces cleanly through the inter-row channel highway!
        if (col === 1) {
          var laneZ = (row < 2) ? (nandRows[row] + 0.68) : (nandRows[row] - 0.68);
          addCopperRibbon([
            [0.32, startZ],
            [bendX, startZ],
            [bendX + 0.22, laneZ],
            [2.68, laneZ],
            [endX, endZ]
          ]);
        } else {
          addCopperRibbon([
            [0.32, startZ],
            [bendX, startZ],
            [bendX + 0.20, endZ],
            [endX, endZ]
          ]);
        }
      }

      tagComponent(g, 'onfi-bus');
      registerAssembly('onfi-bus', g, [0, 0.22, 0], [0.68, 0.66, 0.88]);
    })();

    // ------------------------------------------------------------------------
    // #11: NAND ARRAY — 8× 3D TLC NAND Packages + Front-Right Hero 8-Die Cutaway!
    // ------------------------------------------------------------------------
    (function buildNandArray() {
      var g = new THREE.Group();
      var cols = [1.72, 3.55];
      var rows = [-2.28, -0.76, 0.76, 2.28];
      var nandSideMat = new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.52, metalness: 0.14 });

      var chIdx = 0;
      for (var ci = 0; ci < cols.length; ci++) {
        for (var ri = 0; ri < rows.length; ri++) {
          var nx = cols[ci];
          var nz = rows[ri];
          var isHero = (ci === 1 && ri === 3); // Front-right foreground Hero Cutaway Package!

          if (!isHero) {
            // Standard BGA-154 3D TLC NAND Package
            var sub = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.036, 1.30), matSubstrateGreen);
            sub.position.set(nx, 0.60, nz);
            g.add(sub);

            var topTex = createNandTexture(chIdx);
            var topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.46, metalness: 0.14 });
            var pkg = new THREE.Mesh(
              new THREE.BoxGeometry(1.58, 0.16, 1.26),
              [nandSideMat, nandSideMat, topMat, nandSideMat, nandSideMat, nandSideMat]
            );
            pkg.position.set(nx, 0.698, nz);
            pkg.castShadow = true;
            pkg.receiveShadow = true;
            g.add(pkg);
          } else {
            // ===== HERO FRONT-RIGHT 8-DIE STAIRCASE STACK CUTAWAY NAND =====
            var heroGroup = new THREE.Group();
            heroGroup.position.set(nx, 0.58, nz);

            // BGA solder rim underneath hero package
            var rimBalls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 6, 6), matSolderBall, 36);
            var dm = new THREE.Object3D();
            var riIdx = 0;
            for (var rbx = 0; rbx < 10; rbx++) {
              dm.position.set(-0.72 + rbx * 0.16, 0.02, 0.58); dm.updateMatrix(); rimBalls.setMatrixAt(riIdx++, dm.matrix);
              dm.position.set(-0.72 + rbx * 0.16, 0.02, -0.58); dm.updateMatrix(); rimBalls.setMatrixAt(riIdx++, dm.matrix);
            }
            for (var rbz = 1; rbz < 9; rbz++) {
              dm.position.set(0.72, 0.02, -0.58 + rbz * 0.145); dm.updateMatrix(); rimBalls.setMatrixAt(riIdx++, dm.matrix);
              dm.position.set(-0.72, 0.02, -0.58 + rbz * 0.145); dm.updateMatrix(); rimBalls.setMatrixAt(riIdx++, dm.matrix);
            }
            rimBalls.count = riIdx;
            rimBalls.instanceMatrix.needsUpdate = true;
            heroGroup.add(rimBalls);

            // BGA Substrate base
            var hSub = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.045, 1.32), matSubstrateGreen);
            hSub.position.set(0, 0.055, 0);
            hSub.castShadow = true;
            hSub.receiveShadow = true;
            heroGroup.add(hSub);

            // Gleaming gold substrate wirebond fingers along front (+Z) & right (+X) perimeter
            for (var f = 0; f < 10; f++) {
              var fpX = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.045), matGold);
              fpX.position.set(0.70, 0.082, -0.46 + f * 0.102);
              heroGroup.add(fpX);
              var fpZ = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.11), matGold);
              fpZ.position.set(-0.56 + f * 0.128, 0.082, 0.55);
              heroGroup.add(fpZ);
            }

            // 8 Vertically Offset Staircase-Stacked Silicon 3D NAND Dies!
            var dieTopTex = createNandDieTopTexture();
            var dieBodyMat = new THREE.MeshStandardMaterial({
              color: 0x3b5998,
              metalness: 0.72,
              roughness: 0.20
            });
            var dieTopFaceMat = new THREE.MeshStandardMaterial({
              map: dieTopTex,
              metalness: 0.58,
              roughness: 0.18
            });
            var dafMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });

            for (var d = 0; d < 8; d++) {
              // Staircase shingle offset: bottom die shifts toward +X/+Z so all 8 steps show clearly!
              var offX = 0.08 - d * 0.044;
              var offZ = 0.05 - d * 0.030;
              var dieY = 0.092 + d * 0.031;

              // Die-Attach Film (DAF) adhesive layer
              var daf = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.008, 0.80), dafMat);
              daf.position.set(offX, dieY - 0.011, offZ);
              heroGroup.add(daf);

              // Ultra-thin 3D NAND silicon die
              var dieMats = (d === 7)
                ? [dieBodyMat, dieBodyMat, dieTopFaceMat, dieBodyMat, dieBodyMat, dieBodyMat]
                : dieBodyMat;
              var dieMesh = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.021, 0.82), dieMats);
              dieMesh.position.set(offX, dieY, offZ);
              dieMesh.castShadow = true;
              heroGroup.add(dieMesh);

              // Gleaming 24k Gold Micro Bond-Wires looping from each die's exposed step edge down to substrate!
              // 2 wires off the +X edge and 2 wires off the +Z edge per die = 32 gleaming gold loops!
              var padX = offX + 0.48;
              for (var wx = 0; wx < 2; wx++) {
                var wz = offZ - 0.22 + wx * 0.44 + (d % 2) * 0.06;
                var curveX = new THREE.QuadraticBezierCurve3(
                  new THREE.Vector3(padX, dieY + 0.012, wz),
                  new THREE.Vector3((padX + 0.70) * 0.5 + 0.04, dieY + 0.095, wz),
                  new THREE.Vector3(0.70, 0.086, wz)
                );
                var wireX = new THREE.Mesh(new THREE.TubeGeometry(curveX, 10, 0.0065, 5, false), matGold);
                heroGroup.add(wireX);
              }

              var padZ = offZ + 0.39;
              for (var wzz = 0; wzz < 2; wzz++) {
                var wxPos = offX - 0.26 + wzz * 0.50 + (d % 2) * 0.05;
                var curveZ = new THREE.QuadraticBezierCurve3(
                  new THREE.Vector3(wxPos, dieY + 0.012, padZ),
                  new THREE.Vector3(wxPos, dieY + 0.095, (padZ + 0.55) * 0.5 + 0.04),
                  new THREE.Vector3(wxPos, 0.086, 0.55)
                );
                var wireZ = new THREE.Mesh(new THREE.TubeGeometry(curveZ, 10, 0.0065, 5, false), matGold);
                heroGroup.add(wireZ);
              }
            }

            // Sliced-Open Diagonal Epoxy Mold Cutaway Cap (covering back-left corner, lifts in Explode!)
            heroNandCapGroup = new THREE.Group();
            var capPoly = [
              [-0.80, -0.64],
              [ 0.32, -0.64],
              [-0.80,  0.22]
            ];
            var capMesh = extrudeXZPolygon(capPoly, 0.29, 0.012, nandSideMat);
            capMesh.position.y = 0.075;
            capMesh.castShadow = true;
            heroNandCapGroup.add(capMesh);

            // Crisp lighter section-cut face accent on diagonal epoxy slice
            var sliceLen = Math.hypot(1.12, 0.86);
            var sliceStrip = new THREE.Mesh(
              new THREE.BoxGeometry(sliceLen, 0.28, 0.016),
              new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.2 })
            );
            sliceStrip.position.set(-0.24, 0.22, -0.21);
            sliceStrip.rotation.y = Math.atan2(0.86, 1.12);
            heroNandCapGroup.add(sliceStrip);

            heroGroup.add(heroNandCapGroup);
            g.add(heroGroup);
          }

          chIdx++;
        }
      }

      tagComponent(g, 'nand-array');
      registerAssembly('nand-array', g, [0, 0.50, 0], [3.55, 1.00, 2.28]);
    })();

    // ------------------------------------------------------------------------
    // #12: NVMe-MI TELEMETRY — SPI NOR Boot Flash + SMBus/I3C Thermal Sensor + Dual LEDs
    // ------------------------------------------------------------------------
    (function buildNvmeMiSensor() {
      var g = new THREE.Group();

      // SPI NOR Boot Flash (SOIC-8 with gull-wing metallic leads)
      var spiX = 4.68, spiZ = 1.18;
      var spiBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.46), matDarkPolymer);
      spiBody.position.set(spiX, 0.635, spiZ);
      g.add(spiBody);
      for (var p = 0; p < 4; p++) {
        var lz = spiZ - 0.16 + p * 0.106;
        var pinL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.025, 0.04), matSteel);
        pinL.position.set(spiX - 0.22, 0.60, lz);
        g.add(pinL);
        var pinR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.025, 0.04), matSteel);
        pinR.position.set(spiX + 0.22, 0.60, lz);
        g.add(pinR);
      }

      // SMBus / I3C Digital Thermal Sensor IC (TMP461 MSOP-8)
      var sensX = 4.68, sensZ = 1.88;
      var sensBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.30), matDarkPolymer);
      sensBody.position.set(sensX, 0.628, sensZ);
      g.add(sensBody);
      var sensDot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.06), matGold);
      sensDot.position.set(sensX - 0.08, 0.67, sensZ - 0.08);
      g.add(sensDot);

      // Dual Front-Bezel Status LEDs with Clear Polycarbonate Light Pipes!
      var pipeMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.55,
        roughness: 0.15,
        metalness: 0.1
      });

      // Green Activity / Link LED
      greenLedMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
        roughness: 0.2
      });
      var ledGreen = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.14), greenLedMat);
      ledGreen.position.set(4.92, 0.64, 1.38);
      g.add(ledGreen);
      var pipeGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12), pipeMat);
      pipeGreen.rotation.z = Math.PI / 2;
      pipeGreen.position.set(5.12, 0.64, 1.38);
      g.add(pipeGreen);
      greenLedGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x34d399 })
      );
      greenLedGlow.position.set(5.28, 0.64, 1.38);
      g.add(greenLedGlow);

      // Amber Fault / PLP Alert LED
      amberLedMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.35,
        roughness: 0.2
      });
      var ledAmber = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.14), amberLedMat);
      ledAmber.position.set(4.92, 0.64, 1.72);
      g.add(ledAmber);
      var pipeAmber = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12), pipeMat);
      pipeAmber.rotation.z = Math.PI / 2;
      pipeAmber.position.set(5.12, 0.64, 1.72);
      g.add(pipeAmber);
      amberLedGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.4 })
      );
      amberLedGlow.position.set(5.28, 0.64, 1.72);
      g.add(amberLedGlow);

      tagComponent(g, 'nvme-mi-sensor');
      registerAssembly('nvme-mi-sensor', g, [0.45, 0.36, 0], [4.85, 0.78, 1.56]);
    })();

    // ------------------------------------------------------------------------
    // #2: TIM PADS — Compliant Cyan-Blue Silicone Thermal Interface Pads
    // ------------------------------------------------------------------------
    (function buildTimPads() {
      var g = new THREE.Group();

      // Mode A: Cutaway TIM pads (matching diagonal cutaway lid cleanly, leaving foreground silicon visible
      // while dramatically showing the cyan TIM pad cross-section wedged between rear NAND & aluminum heatsink!)
      var cutGroup = new THREE.Group();
      // Rear NAND TIM pad clipped neatly along the cutaway edge
      var rearNandTimPts = [
        [0.92, -2.92],
        [4.36, -2.92],
        [4.36, zCutAtX(4.36) - 0.08],
        [0.92, zCutAtX(0.92) - 0.08]
      ];
      var rearTim = extrudeXZPolygon(rearNandTimPts, 0.14, 0.015, matTimCyan);
      rearTim.position.y = 0.87;
      rearTim.castShadow = true;
      cutGroup.add(rearTim);

      // Small cross-section TIM pad slice over back-left hot-swap/PCB zone under cutaway lid
      var rearLeftTimPts = [
        [-4.10, -2.90],
        [-1.85, -2.90],
        [-1.85, zCutAtX(-1.85) - 0.12],
        [-4.10, zCutAtX(-4.10) - 0.12]
      ];
      var rearLeftTim = extrudeXZPolygon(rearLeftTimPts, 0.14, 0.015, matTimCyan);
      rearLeftTim.position.y = 0.87;
      cutGroup.add(rearLeftTim);
      timModes.cutaway = cutGroup;
      g.add(cutGroup);

      // Mode B: Full TIM pad set (shown in Solid, X-Ray, and when exploded > 25%!)
      var fullGroup = new THREE.Group();
      // Controller TIM Pad
      var ctrlPad = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.13, 1.68), matTimCyan);
      ctrlPad.position.set(-0.65, 0.96, -0.15);
      ctrlPad.castShadow = true;
      fullGroup.add(ctrlPad);
      // DRAM TIM Pad
      var dramPad = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.15, 1.08), matTimCyan);
      dramPad.position.set(-0.70, 0.92, 1.98);
      fullGroup.add(dramPad);
      // PMIC / Inductors TIM Pad
      var pmicPad = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 1.62), matTimCyan);
      pmicPad.position.set(-3.15, 0.92, -0.35);
      fullGroup.add(pmicPad);
      // NAND Col 0 Full Pad
      var nandPad0 = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.15, 5.75), matTimCyan);
      nandPad0.position.set(1.72, 0.90, 0);
      fullGroup.add(nandPad0);
      // NAND Col 1 Pad (notched neatly above Hero Cutaway package!)
      var nandPad1 = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.15, 4.25), matTimCyan);
      nandPad1.position.set(3.55, 0.90, -0.76);
      fullGroup.add(nandPad1);

      fullGroup.visible = false;
      timModes.full = fullGroup;
      g.add(fullGroup);

      tagComponent(g, 'tim-pads');
      registerAssembly('tim-pads', g, [0, 2.38, 0], [2.25, 1.00, -0.58]);
    })();

    // ------------------------------------------------------------------------
    // #1: HEATSINK TOP — CNC Finned Aluminum Top Enclosure (Cutaway / Solid / X-Ray)
    // ------------------------------------------------------------------------
    (function buildHeatsinkTop() {
      var g = new THREE.Group();
      var badgeTex = createDriveBadgeTexture();
      var badgeMat = new THREE.MeshStandardMaterial({
        map: badgeTex,
        roughness: 0.34,
        metalness: 0.25
      });

      // Helper to add recessed M3 Torx corner screws
      function addCornerScrew(parent, sx, sz) {
        var head = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20), matSteel);
        head.position.set(sx, 1.24, sz);
        parent.add(head);
        var socket = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 6), matDarkPolymer);
        socket.position.set(sx, 1.245, sz);
        parent.add(socket);
      }

      // Badge pocket location (fits cleanly in BOTH Solid and Cutaway modes!)
      var badgeX0 = -2.40, badgeX1 = 3.00, badgeZ0 = -3.26, badgeZ1 = -1.94;
      function addEnterpriseBadge(parent, matOverride) {
        var deck = new THREE.Mesh(
          new THREE.BoxGeometry(badgeX1 - badgeX0 + 0.14, 0.44, badgeZ1 - badgeZ0 + 0.14),
          matOverride || matAluLight
        );
        deck.position.set((badgeX0 + badgeX1) / 2, 1.42, (badgeZ0 + badgeZ1) / 2);
        parent.add(deck);

        if (!matOverride) {
          var plate = new THREE.Mesh(
            new THREE.PlaneGeometry(badgeX1 - badgeX0, badgeZ1 - badgeZ0),
            badgeMat
          );
          plate.rotation.x = -Math.PI / 2;
          plate.position.set((badgeX0 + badgeX1) / 2, 1.645, (badgeZ0 + badgeZ1) / 2);
          parent.add(plate);
        }
      }

      // 14 longitudinal fin Z-centers across Z [-3.22 .. +3.22]
      var finZs = [];
      for (var f = 0; f < 14; f++) {
        finZs.push(-3.22 + f * (6.44 / 13));
      }

      // ----- MODE A: SOLID CLOSED CNC FINNED HEATSINK -----
      var solidGroup = new THREE.Group();
      var fullDeckPts = makeRoundedRectPoints(-5.28, -3.58, 5.28, 3.58, 0.22);
      var fullDeck = extrudeXZPolygon(fullDeckPts, 0.18, 0.02, matAluLight);
      fullDeck.position.y = 1.03;
      fullDeck.castShadow = true;
      fullDeck.receiveShadow = true;
      solidGroup.add(fullDeck);

      // Side skirt rails stepping down to lower chassis seam (Y = 0.66..1.04)
      var skirtBack = new THREE.Mesh(new THREE.BoxGeometry(10.30, 0.38, 0.22), matAluLight);
      skirtBack.position.set(0, 0.85, -3.47);
      solidGroup.add(skirtBack);
      var skirtFront = new THREE.Mesh(new THREE.BoxGeometry(10.30, 0.38, 0.22), matAluLight);
      skirtFront.position.set(0, 0.85, 3.47);
      solidGroup.add(skirtFront);
      var skirtRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 6.80), matAluLight);
      skirtRight.position.set(5.17, 0.85, 0);
      solidGroup.add(skirtRight);

      // 14 Longitudinal Extruded Cooling Fins (Y = 1.21..1.65)
      finZs.forEach(function (fz) {
        var inBadgeZ = (fz >= badgeZ0 - 0.12 && fz <= badgeZ1 + 0.12);
        if (!inBadgeZ) {
          var fin = new THREE.Mesh(new THREE.BoxGeometry(9.90, 0.44, 0.20), matAluLight);
          fin.position.set(0, 1.43, fz);
          fin.castShadow = true;
          fin.receiveShadow = true;
          solidGroup.add(fin);
        } else {
          // Left fin segment before badge pocket
          var leftLen = (badgeX0 - 0.12) - (-4.95);
          if (leftLen > 0.2) {
            var fL = new THREE.Mesh(new THREE.BoxGeometry(leftLen, 0.44, 0.20), matAluLight);
            fL.position.set(-4.95 + leftLen / 2, 1.43, fz);
            fL.castShadow = true;
            solidGroup.add(fL);
          }
          // Right fin segment after badge pocket
          var rightLen = 4.95 - (badgeX1 + 0.12);
          if (rightLen > 0.2) {
            var fR = new THREE.Mesh(new THREE.BoxGeometry(rightLen, 0.44, 0.20), matAluLight);
            fR.position.set(badgeX1 + 0.12 + rightLen / 2, 1.43, fz);
            fR.castShadow = true;
            solidGroup.add(fR);
          }
        }
      });

      addEnterpriseBadge(solidGroup);
      addCornerScrew(solidGroup, -4.82, -3.14);
      addCornerScrew(solidGroup,  4.82, -3.14);
      addCornerScrew(solidGroup, -4.82,  3.14);
      addCornerScrew(solidGroup,  4.82,  3.14);
      solidGroup.visible = false;
      heatsinkModes.solid = solidGroup;
      g.add(solidGroup);

      // ----- MODE B: ARCHITECTURAL DIAGONAL CUTAWAY LID (DEFAULT!) -----
      var cutGroup = new THREE.Group();
      var cutDeckPts = [
        [-5.28, -3.58],
        [ 5.28, -3.58],
        [ 5.28,  CUT_Z1],
        [-5.28,  CUT_Z0]
      ];
      var cutDeck = extrudeXZPolygon(cutDeckPts, 0.18, 0.02, matAluLight);
      cutDeck.position.y = 1.03;
      cutDeck.castShadow = true;
      cutDeck.receiveShadow = true;
      cutGroup.add(cutDeck);

      // Back & partial right/left skirts matching the cutaway wedge
      var cSkirtBack = new THREE.Mesh(new THREE.BoxGeometry(10.30, 0.38, 0.22), matAluLight);
      cSkirtBack.position.set(0, 0.85, -3.47);
      cutGroup.add(cSkirtBack);
      var cRightLen = CUT_Z1 - (-3.58);
      var cSkirtRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, cRightLen), matAluLight);
      cSkirtRight.position.set(5.17, 0.85, -3.58 + cRightLen / 2);
      cutGroup.add(cSkirtRight);
      var cLeftLen = CUT_Z0 - (-3.58);
      var cSkirtLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, cLeftLen), matAluLight);
      cSkirtLeft.position.set(-5.17, 0.85, -3.58 + cLeftLen / 2);
      cutGroup.add(cSkirtLeft);

      // Crisp CNC Milled Section-Cut Edge Highlight along the diagonal plane
      var diagLen = Math.hypot(CUT_X1 - CUT_X0, CUT_Z1 - CUT_Z0);
      var diagTrim = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.21, 0.04), matCutEdge);
      diagTrim.position.set((CUT_X0 + CUT_X1) / 2, 1.12, (CUT_Z0 + CUT_Z1) / 2);
      diagTrim.rotation.y = -Math.atan2(CUT_Z1 - CUT_Z0, CUT_X1 - CUT_X0);
      cutGroup.add(diagTrim);

      // Clipped Mitered Longitudinal Cooling Fins!
      var halfFinW = 0.10;
      finZs.forEach(function (fz) {
        var zMin = fz - halfFinW;
        var zMax = fz + halfFinW;
        // Skip fins completely past the diagonal cut
        if (zMin >= CUT_Z1 - 0.15) return;

        var xStartMin = Math.max(-4.95, xCutAtZ(zMin) + 0.08);
        var xStartMax = Math.max(-4.95, xCutAtZ(zMax) + 0.08);
        var xEnd = 4.95;
        if (xStartMin >= xEnd - 0.2) return;

        var inBadgeZ = (fz >= badgeZ0 - 0.12 && fz <= badgeZ1 + 0.12);
        if (!inBadgeZ) {
          var finPoly = [
            [xStartMin, zMin],
            [xEnd,      zMin],
            [xEnd,      zMax],
            [Math.min(xEnd, xStartMax), zMax]
          ];
          var finM = extrudeXZPolygon(finPoly, 0.44, 0.008, matAluLight);
          finM.position.y = 1.21;
          finM.castShadow = true;
          finM.receiveShadow = true;
          cutGroup.add(finM);
        } else {
          // Left clipped fin before badge pocket
          var leftEnd = badgeX0 - 0.12;
          if (xStartMin < leftEnd - 0.18) {
            var fLPoly = [
              [xStartMin, zMin],
              [leftEnd,   zMin],
              [leftEnd,   zMax],
              [Math.min(leftEnd, xStartMax), zMax]
            ];
            var fLM = extrudeXZPolygon(fLPoly, 0.44, 0.008, matAluLight);
            fLM.position.y = 1.21;
            fLM.castShadow = true;
            cutGroup.add(fLM);
          }
          // Right fin after badge pocket
          var rightStart = badgeX1 + 0.12;
          var fR = new THREE.Mesh(new THREE.BoxGeometry(xEnd - rightStart, 0.44, 0.20), matAluLight);
          fR.position.set(rightStart + (xEnd - rightStart) / 2, 1.43, fz);
          fR.castShadow = true;
          cutGroup.add(fR);
        }
      });

      addEnterpriseBadge(cutGroup);
      addCornerScrew(cutGroup, -4.82, -3.14);
      addCornerScrew(cutGroup,  4.82, -3.14);
      heatsinkModes.cutaway = cutGroup;
      g.add(cutGroup);

      // ----- MODE C: X-RAY GHOST ENVELOPE + TECHNICAL CAD WIREFRAME -----
      var xrayGroup = new THREE.Group();
      var ghostMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        roughness: 0.18,
        metalness: 0.2,
        depthWrite: false
      });
      var wireMat = new THREE.LineBasicMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.42
      });

      var xDeckGeo = new THREE.BoxGeometry(10.56, 0.18, 7.16);
      var xDeck = new THREE.Mesh(xDeckGeo, ghostMat);
      xDeck.position.set(0, 1.12, 0);
      xrayGroup.add(xDeck);
      var xDeckEdges = new THREE.LineSegments(new THREE.EdgesGeometry(xDeckGeo), wireMat);
      xDeckEdges.position.copy(xDeck.position);
      xrayGroup.add(xDeckEdges);

      finZs.forEach(function (fz) {
        var fGeo = new THREE.BoxGeometry(9.90, 0.44, 0.20);
        var fMesh = new THREE.Mesh(fGeo, ghostMat);
        fMesh.position.set(0, 1.43, fz);
        xrayGroup.add(fMesh);
        var fLine = new THREE.LineSegments(new THREE.EdgesGeometry(fGeo), wireMat);
        fLine.position.copy(fMesh.position);
        xrayGroup.add(fLine);
      });

      xrayGroup.visible = false;
      heatsinkModes.xray = xrayGroup;
      g.add(xrayGroup);

      tagComponent(g, 'heatsink-top');
      // Don't let transparent X-Ray ghost block raycasts to internal components!
      xrayGroup.traverse(function (c) {
        if (c.isMesh) {
          var idx = pickableMeshes.indexOf(c);
          if (idx !== -1) pickableMeshes.splice(idx, 1);
        }
      });
      registerAssembly('heatsink-top', g, [0, 3.35, 0], [1.15, 1.72, -2.55]);
    })();

    // ------------------------------------------------------------------------
    // CAD EXPLODED VIEW ALIGNMENT GUIDE LINES (Auto-fade in when exploded!)
    // ------------------------------------------------------------------------
    (function buildExplodeGuides() {
      var guideMat = new THREE.LineDashedMaterial({
        color: 0x64748b,
        dashSize: 0.16,
        gapSize: 0.12,
        transparent: true,
        opacity: 0.0
      });
      var guideCoords = [
        [-4.55, -2.88], [4.62, -2.88], [-4.55, 2.88], [4.62, 2.88],
        [-0.65, -0.15] // Controller central axis
      ];
      guideCoords.forEach(function (gc) {
        var pts = [new THREE.Vector3(gc[0], -1.60, gc[1]), new THREE.Vector3(gc[0], 4.20, gc[1])];
        var geo = new THREE.BufferGeometry().setFromPoints(pts);
        var line = new THREE.Line(geo, guideMat);
        line.computeLineDistances();
        explodeGuidesGroup.add(line);
      });
      explodeGuidesGroup.userData.mat = guideMat;
      rootGroup.add(explodeGuidesGroup);
    })();
  }

  // ============================================================================
  // 5. LIVE 3D SIGNAL & POWER PULSE SIMULATION SYSTEM (4KB Read & PLP Flush)
  // ============================================================================
  function clearSimPulses() {
    while (simPulseGroup.children.length > 0) {
      var ch = simPulseGroup.children[0];
      simPulseGroup.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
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
      new THREE.SphereGeometry(radius * 1.95, 12, 12),
      new THREE.MeshBasicMaterial({ color: haloHex, transparent: true, opacity: 0.36, depthWrite: false })
    );
    group.add(core);
    group.add(halo);
    simPulseGroup.add(group);
    return group;
  }

  function spawnPulseRoute(waypoints, speed, phase, coreHex, haloHex, radius) {
    var mesh = createPulseParticle(coreHex, haloHex, radius || 0.082);
    activePulses.push({
      mesh: mesh,
      waypoints: waypoints, // array of { pt: [x,y,z], asm: 'componentId' }
      speed: speed,
      t: phase
    });
  }

  function buildReadFlowPulses() {
    clearSimPulses();
    var nandRows = [-2.28, -0.76, 0.76, 2.28];

    // 1. Host PCIe Gen5/6 SQ Command -> NVMe Controller (Electric Cyan)
    for (var i = 0; i < 4; i++) {
      var zLane = -0.65 + i * 0.42;
      spawnPulseRoute([
        { pt: [-5.50, 0.68, zLane], asm: 'pcie-connector' },
        { pt: [-4.40, 0.68, zLane], asm: 'pcb-board' },
        { pt: [-2.00, 0.76, -0.15 + (i - 1.5) * 0.16], asm: 'nvme-controller' },
        { pt: [-0.65, 0.90, -0.15], asm: 'nvme-controller' }
      ], 0.55, i * 0.25, 0x0284c7, 0x38bdf8, 0.088);
    }

    // 2. Controller <-> LPDDR5 DRAM 4KB L2P Mapping Lookup (Bright Teal Round-Trip)
    for (var d = 0; d < 3; d++) {
      spawnPulseRoute([
        { pt: [-0.65, 0.88, 0.40], asm: 'nvme-controller' },
        { pt: [-0.70, 0.84, 1.98], asm: 'dram-cache' },
        { pt: [-0.65, 0.88, 0.40], asm: 'nvme-controller' }
      ], 0.70, d * 0.33, 0x0d9488, 0x2dd4bf, 0.082);
    }

    // 3. 8-Channel Parallel ONFI 5.2 Bus -> All 8 NAND Packages -> Return DMA!
    for (var ch = 0; ch < 8; ch++) {
      var col = ch < 4 ? 0 : 1;
      var row = ch % 4;
      var nx = col === 0 ? 1.72 : 3.55;
      var nz = nandRows[row];
      spawnPulseRoute([
        { pt: [0.30, 0.76, -0.70 + ch * 0.20], asm: 'nvme-controller' },
        { pt: [0.76, 0.68, nz], asm: 'onfi-bus' },
        { pt: [nx, 0.84, nz], asm: 'nand-array' },
        { pt: [0.76, 0.68, nz], asm: 'onfi-bus' },
        { pt: [0.30, 0.76, -0.15], asm: 'nvme-controller' }
      ], 0.42, (ch * 0.13) % 1.0, 0x0369a1, 0x38bdf8, 0.078);
    }

    // 4. Controller LDPC+AES Return -> PCIe DMA Completion to Host (Emerald-Cyan)
    for (var r = 0; r < 3; r++) {
      spawnPulseRoute([
        { pt: [-0.65, 0.96, -0.15], asm: 'nvme-controller' },
        { pt: [-2.40, 0.84, -0.15], asm: 'pcb-board' },
        { pt: [-5.50, 0.76, -0.25 + r * 0.25], asm: 'pcie-connector' }
      ], 0.58, r * 0.33 + 0.15, 0x059669, 0x34d399, 0.086);
    }
  }

  function buildPlpFlushPulses() {
    clearSimPulses();
    var nandRows = [-2.28, -0.76, 0.76, 2.28];

    // 1. 6× Golden-Amber PLP Holdup Capacitors Discharging -> PMIC/VRM!
    var capXs = [-3.80, -3.15, -2.50];
    var capZs = [1.68, 2.52];
    var cIdx = 0;
    capXs.forEach(function (cx) {
      capZs.forEach(function (cz) {
        spawnPulseRoute([
          { pt: [cx, 0.92, cz], asm: 'plp-capacitors' },
          { pt: [-3.15, 0.88, 0.80], asm: 'pmic-vrm' },
          { pt: [-3.15, 0.88, -0.35], asm: 'pmic-vrm' }
        ], 0.66, (cIdx * 0.17) % 1.0, 0xd97706, 0xfbbf24, 0.092);
        cIdx++;
      });
    });

    // 2. PMIC Sustained Power Rails -> NVMe Controller & LPDDR5 DRAM
    for (var p = 0; p < 3; p++) {
      spawnPulseRoute([
        { pt: [-3.15, 0.86, -0.35], asm: 'pmic-vrm' },
        { pt: [-0.65, 0.92, -0.15], asm: 'nvme-controller' }
      ], 0.75, p * 0.33, 0xea580c, 0xfdba74, 0.088);

      spawnPulseRoute([
        { pt: [-3.15, 0.84, 0.25], asm: 'pmic-vrm' },
        { pt: [-0.70, 0.86, 1.98], asm: 'dram-cache' }
      ], 0.72, p * 0.33 + 0.12, 0xea580c, 0xfdba74, 0.084);
    }

    // 3. Emergency Dirty Write Cache Flush: DRAM -> Controller -> 8-Ch ONFI -> NAND Array!
    for (var ch = 0; ch < 8; ch++) {
      var col = ch < 4 ? 0 : 1;
      var row = ch % 4;
      var nx = col === 0 ? 1.72 : 3.55;
      var nz = nandRows[row];
      spawnPulseRoute([
        { pt: [-0.70, 0.86, 1.98], asm: 'dram-cache' },
        { pt: [-0.65, 0.92, -0.15], asm: 'nvme-controller' },
        { pt: [0.76, 0.68, nz], asm: 'onfi-bus' },
        { pt: [nx, 0.86, nz], asm: 'nand-array' }
      ], 0.56, (ch * 0.125) % 1.0, 0xdc2626, 0xf59e0b, 0.086);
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
        ay + (by - ay) * frac + Math.sin(frac * Math.PI) * 0.08,
        az + (bz - az) * frac
      );
    }
  }

  // ============================================================================
  // 6. MATERIAL STATE MANAGEMENT (Inspect / Selection / Hover / Thermal Map)
  // ============================================================================
  function refreshMaterials(elapsedTime) {
    var isThermal = (state.simMode === 'thermal');
    var isRead = (state.simMode === 'read');
    var isPlp = (state.simMode === 'plp');

    for (var i = 0; i < COMPONENTS.length; i++) {
      var comp = COMPONENTS[i];
      var meshes = componentMeshes[comp.id] || [];
      var isSelected = (state.selectedId === comp.id);
      var isHovered = (state.hoveredId === comp.id);
      var thermalHex = isThermal ? window.getThermalHex(comp.tempC) : 0;

      for (var m = 0; m < meshes.length; m++) {
        var mesh = meshes[m];
        var mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (var k = 0; k < mats.length; k++) {
          var mat = mats[k];
          var orig = originalMatProps.get(mat);
          if (!orig || !mat.color) continue;

          if (isThermal) {
            var tc = new THREE.Color(thermalHex);
            // Blend color strongly toward thermal palette while preserving specular 3D relief
            mat.color.copy(orig.color).lerp(tc, 0.72);
            if (mat.emissive) {
              mat.emissive.copy(tc);
              var hotBoost = Math.max(0, (comp.tempC - 55) / 25) * 0.28;
              mat.emissiveIntensity = 0.34 + hotBoost + (isSelected ? 0.16 : 0) + (isHovered ? 0.10 : 0);
            }
          } else {
            mat.color.copy(orig.color);
            if (mat.emissive) {
              if (isSelected) {
                mat.emissive.setHex(0x0284c7);
                mat.emissiveIntensity = 0.085 + Math.sin(elapsedTime * 3.0) * 0.025;
              } else if (isHovered) {
                mat.emissive.setHex(0x38bdf8);
                mat.emissiveIntensity = 0.14;
              } else {
                mat.emissive.copy(orig.emissive);
                mat.emissiveIntensity = orig.emissiveIntensity;
              }
            }
          }
        }
      }
    }

    // Dynamic simulation accents when not in thermal mode
    if (!isThermal) {
      if (isRead) {
        var readPulse = 0.28 + 0.22 * Math.sin(elapsedTime * 6.5);
        for (var t = 0; t < onfiTraceMeshes.length; t++) {
          var tm = onfiTraceMeshes[t].material;
          if (tm && tm.emissive) {
            tm.emissive.setHex(0x0ea5e9);
            tm.emissiveIntensity = readPulse;
          }
        }
      }
      if (isPlp) {
        var plpGlow = 0.30 + 0.24 * Math.sin(elapsedTime * 7.5);
        for (var c = 0; c < plpCapBodyMeshes.length; c++) {
          var pmats = Array.isArray(plpCapBodyMeshes[c].material)
            ? plpCapBodyMeshes[c].material
            : [plpCapBodyMeshes[c].material];
          for (var pmi = 0; pmi < pmats.length; pmi++) {
            if (pmats[pmi].emissive) {
              pmats[pmi].emissive.setHex(0xf59e0b);
              pmats[pmi].emissiveIntensity = plpGlow;
            }
          }
        }
      }
    }

    // Live Front-Bezel Status LEDs
    if (greenLedMat && amberLedMat && greenLedGlow && amberLedGlow) {
      if (isPlp) {
        greenLedMat.emissiveIntensity = 0.15;
        greenLedGlow.visible = false;
        var blink = (Math.sin(elapsedTime * 11.0) > -0.15);
        amberLedMat.emissiveIntensity = blink ? 2.4 : 0.25;
        amberLedGlow.visible = blink;
        amberLedGlow.material.opacity = 0.95;
      } else if (isRead) {
        var act = 0.8 + 1.4 * Math.abs(Math.sin(elapsedTime * 9.0));
        greenLedMat.emissiveIntensity = act;
        greenLedGlow.visible = true;
        amberLedMat.emissiveIntensity = 0.15;
        amberLedGlow.visible = false;
      } else {
        greenLedMat.emissiveIntensity = 1.25;
        greenLedGlow.visible = true;
        amberLedMat.emissiveIntensity = 0.25;
        amberLedGlow.visible = false;
      }
    }

    // PLP Power-Loss Connector Ring
    if (plpLossRing) {
      plpLossRing.visible = isPlp;
      if (isPlp) {
        var sc = 0.95 + 0.12 * Math.sin(elapsedTime * 8.0);
        plpLossRing.scale.set(sc, sc, sc);
      }
    }
  }

  // ============================================================================
  // 7. HOUSING, EXPLODE, SIMULATION & CAMERA STATE CONTROLLERS
  // ============================================================================
  function applyHousingMode(mode) {
    state.housingMode = mode;
    var hsAsm = assemblies['heatsink-top'];
    var timAsm = assemblies['tim-pads'];
    if (!hsAsm || !timAsm) return;

    heatsinkModes.cutaway.visible = (mode === 'cutaway');
    heatsinkModes.solid.visible   = (mode === 'solid');
    heatsinkModes.xray.visible    = (mode === 'xray');
    hsAsm.group.visible           = (mode !== 'bare');

    // Keep TIM pad geometry matched cleanly to housing mode so cutaway exploded view
    // leaves the Controller Silicon Die Floorplan & DRAM BGA balls 100% unobstructed!
    var showFullTim = (mode === 'solid' || mode === 'xray');
    timModes.cutaway.visible = (mode === 'cutaway');
    timModes.full.visible    = (mode !== 'bare' && showFullTim);
    timAsm.group.visible     = (mode !== 'bare');

    // Update UI buttons
    var btns = document.querySelectorAll('[data-housing]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-housing') === mode);
    }
  }

  function applySimMode(mode) {
    state.simMode = mode;

    var btns = document.querySelectorAll('[data-sim]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-sim') === mode);
    }

    // Configure 3D simulation pulse system
    if (mode === 'read') {
      buildReadFlowPulses();
    } else if (mode === 'plp') {
      buildPlpFlushPulses();
    } else {
      clearSimPulses();
    }

    // Status banner & thermal legend
    var bannerText = SIM_BANNERS[mode] || '';
    dom.simBanner.className = 'sim-banner' + (bannerText ? ' visible sim-' + mode : '');
    dom.simBannerText.textContent = bannerText;
    dom.viewportHint.classList.toggle('hidden', !!bannerText);
    dom.thermalLegend.classList.toggle('visible', mode === 'thermal');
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

    // Hero Extra 1: Controller Nickel IHS lid lifts cleanly ABOVE the procedural silicon die floorplan!
    if (controllerIhsGroup) {
      controllerIhsGroup.position.y = e * 1.38;
    }

    // Hero Extra 2: Sliced epoxy cap on Front-Right Hero NAND floats slightly higher in Exploded View!
    if (heroNandCapGroup) {
      heroNandCapGroup.position.y = e * 0.36;
    }

    // Fade in subtle CAD vertical exploded alignment guide lines
    if (explodeGuidesGroup.userData.mat) {
      explodeGuidesGroup.userData.mat.opacity = Math.max(0, Math.min(0.45, (e - 0.06) * 0.7));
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

    // If user clicks "Exploded Side" while assembled, smoothly open exploded view to 75%!
    if (presetKey === 'side' && state.targetExplode < 0.35) {
      setExplode(0.75, immediate);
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

  function selectComponent(compId, focusCamera) {
    var comp = COMP_BY_ID[compId];
    if (!comp) return;
    state.selectedId = compId;

    // Update BOM pill active states
    var pills = dom.bomGrid.querySelectorAll('.bom-pill');
    for (var i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('active', pills[i].getAttribute('data-id') === compId);
    }

    // Update Callout pin active states
    for (var pid in calloutPins) {
      if (calloutPins.hasOwnProperty(pid)) {
        calloutPins[pid].classList.toggle('active', pid === compId);
      }
    }

    // Render Right Engineering Inspector Card
    dom.partBadgeNum.textContent = String(comp.num);
    dom.partName.textContent = comp.name;
    dom.partCategory.textContent = comp.category;
    dom.partInterface.textContent = comp.interface;
    dom.partTemp.textContent = comp.tempC + '°C Active';

    dom.partSpecs.innerHTML = '';
    for (var s = 0; s < comp.specs.length; s++) {
      var sp = comp.specs[s];
      var card = document.createElement('div');
      card.className = 'spec-card';
      card.innerHTML =
        '<span class="spec-label"></span><span class="spec-value"></span>';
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
      // Shift target vertically to follow exploded offset!
      var asm = assemblies[compId];
      var yShift = asm ? asm.explodeVec.y * state.targetExplode : 0;
      var xShift = asm ? asm.explodeVec.x * state.targetExplode : 0;
      glideCameraTo(
        [comp.cameraFocus.pos[0] + xShift * 0.6, comp.cameraFocus.pos[1] + yShift, comp.cameraFocus.pos[2]],
        [comp.cameraFocus.target[0] + xShift, comp.cameraFocus.target[1] + yShift, comp.cameraFocus.target[2]],
        false
      );
      // Clear preset active pill since camera moved to specific component
      var cbtns = document.querySelectorAll('[data-cam]');
      for (var c = 0; c < cbtns.length; c++) cbtns[c].classList.remove('active');
    }
  }

  function buildUiLists() {
    dom.bomGrid.innerHTML = '';
    dom.calloutLayer.innerHTML = '';

    for (var i = 0; i < COMPONENTS.length; i++) {
      (function (comp) {
        // 1. BOM Quick-Select Pill
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'bom-pill';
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

        // 2. Floating 3D-to-2D Projected Callout Pin
        var pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'callout-pin';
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
      // Track lifted controller IHS slightly when exploded
      if (comp.id === 'nvme-controller' && controllerIhsGroup) {
        projVec.y += controllerIhsGroup.position.y * 0.45;
      }
      asm.group.localToWorld(projVec);
      projVec.project(camera);

      // Behind camera or clipped outside frustum
      if (projVec.z > 1.0 || projVec.z < -1.0 || Math.abs(projVec.x) > 0.96 || Math.abs(projVec.y) > 0.94) {
        pin.classList.add('occluded');
        continue;
      }

      var sx = (projVec.x * 0.5 + 0.5) * w;
      var sy = (-projVec.y * 0.5 + 0.5) * h;

      // Avoid hiding behind bottom CAD control dock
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
      // Verify object and all ancestors are visible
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
      // User manual drag immediately cancels any active camera glide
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
        dom.hoverTooltipName.textContent = comp.shortName + (state.simMode === 'thermal' ? ' · ' + comp.tempC + '°C' : '');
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

    // Double-click any mesh to select AND glide camera focus to it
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
    // Camera Presets
    var camBtns = document.querySelectorAll('[data-cam]');
    for (var i = 0; i < camBtns.length; i++) {
      camBtns[i].addEventListener('click', function () {
        applyCameraPreset(this.getAttribute('data-cam'), false);
      });
    }

    // Explode Slider
    dom.explodeSlider.addEventListener('input', function () {
      setExplode(Number(this.value) / 100, false);
    });

    // Housing Modes
    var hBtns = document.querySelectorAll('[data-housing]');
    for (var j = 0; j < hBtns.length; j++) {
      hBtns[j].addEventListener('click', function () {
        applyHousingMode(this.getAttribute('data-housing'));
      });
    }

    // Simulation Modes
    var sBtns = document.querySelectorAll('[data-sim]');
    for (var k = 0; k < sBtns.length; k++) {
      sBtns[k].addEventListener('click', function () {
        applySimMode(this.getAttribute('data-sim'));
      });
    }

    // Labels Toggle
    dom.btnLabels.addEventListener('click', function () {
      state.showLabels = !state.showLabels;
      this.classList.toggle('active', state.showLabels);
      dom.calloutLayer.classList.toggle('labels-hidden', !state.showLabels);
    });

    // Auto-Rotate Toggle
    dom.btnRotate.addEventListener('click', function () {
      state.autoRotate = !state.autoRotate;
      controls.autoRotate = state.autoRotate;
      this.classList.toggle('active', state.autoRotate);
    });

    // Reset View
    dom.btnReset.addEventListener('click', function () {
      setExplode(0, false);
      applyHousingMode('cutaway');
      applySimMode('inspect');
      state.autoRotate = false;
      controls.autoRotate = false;
      dom.btnRotate.classList.remove('active');
      state.showLabels = true;
      dom.btnLabels.classList.add('active');
      dom.calloutLayer.classList.remove('labels-hidden');
      applyCameraPreset('iso', false);
      selectComponent('nvme-controller', false);
    });
  }

  function applyUrlParameters() {
    var params = new URLSearchParams(window.location.search);

    var housing = params.get('housing');
    if (housing && ['cutaway', 'solid', 'xray', 'bare'].indexOf(housing) !== -1) {
      applyHousingMode(housing);
    } else {
      applyHousingMode('cutaway');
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
    if (sim && ['inspect', 'read', 'plp', 'thermal'].indexOf(sim) !== -1) {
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
    } else {
      selectComponent('nvme-controller', false);
    }

    var cam = params.get('cam');
    if (cam && CAMERA_PRESETS[cam]) {
      applyCameraPreset(cam, true);
    } else if (state.currentExplode >= 0.45) {
      // Frame the full vertical exploded stack cleanly with generous margins
      glideCameraTo([9.4, 8.2, 14.4], [-0.15, 1.15, 0.1], true);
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
      thermalLegend: document.getElementById('thermal-legend'),
      explodeSlider: document.getElementById('explode-slider'),
      explodeVal: document.getElementById('explode-val'),
      btnLabels: document.getElementById('btn-labels'),
      btnRotate: document.getElementById('btn-rotate'),
      btnReset: document.getElementById('btn-reset'),
      partBadgeNum: document.getElementById('part-badge-num'),
      partName: document.getElementById('part-name'),
      partCategory: document.getElementById('part-category'),
      partInterface: document.getElementById('part-interface'),
      partTemp: document.getElementById('part-temp'),
      partSpecs: document.getElementById('part-specs'),
      partRole: document.getElementById('part-role'),
      partValidation: document.getElementById('part-validation')
    };

    // Mount SuiteKit & BOM UI first so inspector remains usable even if WebGL is unavailable
    if (window.SuiteKit) {
      window.SuiteKit.mountHeaderTools(document.querySelector('.camera-presets'));
      window.SuiteKit.mountContinue(document.getElementById('sk-continue-slot'), 'ssd3d', 'device');
    }

    // Renderer Setup (graceful fallback if WebGL unavailable)
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (webglErr) {
      buildUiLists();
      selectComponent('nvme-controller', false);
      if (dom.viewportHint) {
        dom.viewportHint.textContent = '3D WebGL viewport requires GPU acceleration — browse all 12 hardware assemblies and clickable engineering specs on the right.';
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
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Scene & Studio Environment
    scene = new THREE.Scene();
    scene.environment = buildStudioEnvironment(renderer);

    // Camera
    camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 0.15, 120);
    camera.position.set(9.2, 7.4, 9.6);

    // Smooth Damped OrbitControls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.95;
    controls.panSpeed = 0.75;
    controls.minDistance = 4.2;
    controls.maxDistance = 28.0;
    controls.maxPolarAngle = Math.PI * 0.92; // Allow orbiting underneath to inspect bottom NAND chips!
    controls.autoRotateSpeed = 1.1;

    // 3-Point Engineering Studio Lighting
    var hemiLight = new THREE.HemisphereLight(0xf8fbff, 0xcbd5e1, 0.78);
    scene.add(hemiLight);

    var keyLight = new THREE.DirectionalLight(0xfffaf0, 1.32);
    keyLight.position.set(10.5, 16.0, 9.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -9.5;
    keyLight.shadow.camera.right = 9.5;
    keyLight.shadow.camera.top = 9.5;
    keyLight.shadow.camera.bottom = -9.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    var fillLight = new THREE.DirectionalLight(0xdbeafe, 0.56);
    fillLight.position.set(-11.0, 8.5, 6.5);
    scene.add(fillLight);

    var rimLight = new THREE.DirectionalLight(0xffffff, 0.58);
    rimLight.position.set(-3.0, 10.5, -12.0);
    scene.add(rimLight);

    // Subtle Studio Floor Architectural Millimeter Grid + Soft Contact Shadow Plane
    var gridTex = createFloorGridAndShadowTexture();
    var floorGrid = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 32),
      new THREE.MeshBasicMaterial({
        map: gridTex,
        transparent: true,
        depthWrite: false
      })
    );
    floorGrid.rotation.x = -Math.PI / 2;
    floorGrid.position.y = -0.02;
    scene.add(floorGrid);

    var shadowTex = createContactShadowTexture();
    var contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 10.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.01;
    scene.add(contactShadow);

    // Shadow-receiving transparent floor catcher for dynamic directional shadow
    var shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 28),
      new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.0;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // Build Hardware Model & Simulation Pulse Layer
    scene.add(rootGroup);
    buildHardwareAssemblies();
    scene.add(simPulseGroup);

    // Build UI & Wire Events
    buildUiLists();
    bindUiControls();
    bindPointerEvents();
    applyUrlParameters();

    // Responsive Resize Observer
    function handleResize() {
      var w = container.clientWidth;
      var h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', handleResize);

    // Main Render Loop
    function animate() {
      requestAnimationFrame(animate);
      var dt = Math.min(0.05, clock.getDelta());
      var elapsed = clock.elapsedTime;

      // Smooth Explode Interpolation
      if (Math.abs(state.currentExplode - state.targetExplode) > 0.0008) {
        state.currentExplode += (state.targetExplode - state.currentExplode) * Math.min(1, dt * 8.5);
        applyExplodePositions(state.currentExplode);
      }

      // Smooth Camera Preset / Component Focus Glide
      if (camAnim.active) {
        camAnim.progress += dt / camAnim.duration;
        var t = Math.min(1, camAnim.progress);
        // Cubic ease-out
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

    // Immediate first frame sync for zero-flash load & crisp headless screenshots
    refreshMaterials(0.4);
    updateSimPulses(0.35);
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
