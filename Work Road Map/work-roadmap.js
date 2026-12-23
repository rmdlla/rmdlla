import * as THREE from "https://esm.sh/three@0.169.0";

const STOPS = [
  { progress: 0.16, date: "2025 – 2026", label: "STOP 01", scrollFrac: 0.06 },
  { progress: 0.43, date: "2024 – 2025", label: "STOP 02", scrollFrac: 0.36 },
  { progress: 0.69, date: "2023 – 2024", label: "STOP 03", scrollFrac: 0.65 },
  { progress: 0.90, date: "2019 – 2023", label: "STOP 04", scrollFrac: 0.90 }
];

const LOTS = {
  accenture: { x: -3.2, z: -3.4, r: 2.0 },
  resultscx: { x: -3.7, z: 1.5,  r: 2.0 },
  fds:       { x: 3.6,  z: -0.9, r: 2.0 },
  plsp:      { x: 0.2,  z: 3.9,  r: 1.98 }
};

function createSignTexture(title, accent = "#38bdf8", stopTag = "STOP 01") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#040b16";
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, 1008, 240);

  ctx.fillStyle = accent;
  ctx.fillRect(8, 8, 1008, 52);

  ctx.fillStyle = "#03101d";
  ctx.font = "900 30px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(stopTag, 32, 35);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 108px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText(title, 512, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createCurtainWallTexture({
  warmRatio = 0.35,
  rows = 12,
  cols = 8,
  tint = "#7dd3fc",
  mullionColor = "#1e334d",
  frameStyle = "curtain"
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const wall = ctx.createLinearGradient(0, 0, 0, 512);
  wall.addColorStop(0, "#1c314d");
  wall.addColorStop(0.55, "#101d30");
  wall.addColorStop(1, "#080f1a");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 512, 512);

  const padX = 14;
  const padY = 16;
  const cellW = (512 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    // Architectural spandrel band
    ctx.fillStyle = mullionColor;
    ctx.fillRect(0, padY + r * cellH, 512, frameStyle === "bands" ? 9 : 4);

    for (let c = 0; c < cols; c++) {
      const x = padX + c * cellW + (frameStyle === "louvers" ? 2 : 4);
      const y = padY + r * cellH + (frameStyle === "bands" ? 11 : 7);
      const w = Math.max(8, cellW - (frameStyle === "louvers" ? 4 : 8));
      const h = Math.max(7, cellH - (frameStyle === "bands" ? 14 : 11));

      const seed = Math.abs(Math.sin(r * 29.3 + c * 43.1));
      const floorBias = r > rows * 0.72 ? 0.16 : 0;
      if (seed + floorBias > 0.24) {
        const warm = Math.abs(Math.cos(r * 17.1 - c * 11.7)) < warmRatio;
        ctx.fillStyle = warm ? "#fde68a" : tint;
        ctx.globalAlpha = seed > 0.66 ? 0.96 : 0.56;
      } else {
        ctx.fillStyle = "#060c16";
        ctx.globalAlpha = 0.92;
      }
      ctx.fillRect(x, y, w, h);

      // Glass reflection & recessed sill shadow
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(x, y, w * 0.22, h);

      ctx.globalAlpha = 0.32;
      ctx.fillStyle = "#020617";
      ctx.fillRect(x, y + h - 2, w, 2);
    }
  }
  ctx.globalAlpha = 1;

  // Ground-floor illuminated lobby band
  const lobby = ctx.createLinearGradient(0, 444, 0, 512);
  lobby.addColorStop(0, "rgba(253, 230, 138, 0)");
  lobby.addColorStop(1, "rgba(253, 230, 138, 0.38)");
  ctx.fillStyle = lobby;
  ctx.fillRect(0, 444, 512, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createHelipadTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#172b45";
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 12;
  ctx.strokeRect(26, 26, 460, 460);

  // Corner hazard ticks
  ctx.fillStyle = "#38bdf8";
  for (const [cx, cy] of [[42, 42], [452, 42], [42, 452], [452, 452]]) {
    ctx.fillRect(cx, cy, 18, 18);
  }

  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 144, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 184px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("H", 256, 268);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrickFacadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#9d533a";
  ctx.fillRect(0, 0, 512, 512);

  // Mortar lines & subtle brick tonal variation
  for (let y = 0; y < 512; y += 20) {
    const rowIdx = Math.floor(y / 20);
    for (let x = -20; x < 512; x += 44) {
      const bx = x + (rowIdx % 2 === 0 ? 0 : 22);
      const tone = Math.abs(Math.sin(rowIdx * 9.1 + bx * 0.13));
      ctx.fillStyle = tone > 0.5 ? "#ad5e43" : "#8e4932";
      ctx.fillRect(bx + 1, y + 1, 41, 17);
    }
  }

  // Limestone cornice trim
  ctx.fillStyle = "#d6c7b2";
  ctx.fillRect(0, 224, 512, 16);

  // Arched heritage windows
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 52 + c * 116;
      const y = 66 + r * 194;

      ctx.fillStyle = "#d6c7b2";
      ctx.fillRect(x - 6, y + 96, 68, 12);

      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(x, y, 56, 94);
      ctx.beginPath();
      ctx.arc(x + 28, y, 28, Math.PI, 0);
      ctx.fill();

      ctx.strokeStyle = "#3a1d13";
      ctx.lineWidth = 5;
      ctx.strokeRect(x, y, 56, 94);

      // Mullion crossbars
      ctx.beginPath();
      ctx.moveTo(x + 28, y - 24);
      ctx.lineTo(x + 28, y + 94);
      ctx.moveTo(x, y + 34);
      ctx.lineTo(x + 56, y + 34);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeFrontMarquee(title, accentHex, stopTag, width, height, x, y, z) {
  const mat = new THREE.MeshBasicMaterial({
    map: createSignTexture(title, accentHex, stopTag),
    toneMapped: false
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.14), mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function makeHvacBank(x, y, z, cols = 2, rows = 2, scale = 1, beaconColor = 0x38bdf8) {
  const g = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.55 });
  const fanMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.4 });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.46 * scale, 0.3 * scale, 0.42 * scale), housingMat);
      box.position.set((c - (cols - 1) * 0.5) * 0.58 * scale, 0.15 * scale, (r - (rows - 1) * 0.5) * 0.52 * scale);
      box.castShadow = true;
      g.add(box);

      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.14 * scale, 0.04 * scale, 12), fanMat);
      fan.position.set(box.position.x, 0.31 * scale, box.position.z);
      g.add(fan);
    }
  }

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02 * scale, 0.036 * scale, 0.85 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 })
  );
  mast.position.set(0.56 * scale, 0.42 * scale, -0.42 * scale);
  g.add(mast);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.075 * scale, 10, 10),
    new THREE.MeshBasicMaterial({ color: beaconColor })
  );
  beacon.position.set(0.56 * scale, 0.88 * scale, -0.42 * scale);
  g.add(beacon);

  g.position.set(x, y, z);
  return { group: g, beacon };
}

function isClearOfRoadAndLots(x, z, curve, minRoadDist = 1.65, minLotDist = 2.35) {
  for (let i = 0; i <= 120; i++) {
    const pt = curve.getPointAt(i / 120);
    if (Math.hypot(x - pt.x, z - pt.z) < minRoadDist) return false;
  }
  for (const lot of Object.values(LOTS)) {
    if (Math.hypot(x - lot.x, z - lot.z) < minLotDist) return false;
  }
  return Math.hypot(x + 0.1, z - 0.3) < 8.15;
}

function makeFillerBlock(x, z, w, h, d, color = 0x1b304f) {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.32 })
  );
  mesh.position.y = h * 0.5;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.05, 0.08, d + 0.05),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 })
  );
  strip.position.y = h - 0.05;
  g.add(strip);

  g.position.set(x, 0, z);
  return g;
}

function makeStreetLamp(x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.95, 6),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
  );
  pole.position.y = 0.475;
  g.add(pole);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  head.position.y = 0.98;
  g.add(head);

  g.position.set(x, 0, z);
  return g;
}

function buildSmoothHighway(curve, stops, samples = 240) {
  const group = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);
  const roadWidth = 1.54;

  const smoothSides = (t) => {
    const eps = 0.008;
    const t0 = Math.max(0, t - eps);
    const t1 = Math.min(1, t + eps);
    const tan = curve.getTangentAt(t).add(curve.getTangentAt(t0)).add(curve.getTangentAt(t1)).setY(0).normalize();
    return new THREE.Vector3().crossVectors(up, tan).normalize();
  };

  const positions = [];
  const indices = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = curve.getPointAt(t);
    const side = smoothSides(t);
    const l = pt.clone().addScaledVector(side, -roadWidth * 0.5);
    const r = pt.clone().addScaledVector(side, roadWidth * 0.5);
    positions.push(l.x, 0.08, l.z, r.x, 0.08, r.z);

    if (i < samples) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({ color: 0x1a2b46, roughness: 0.72, metalness: 0.24 })
  );
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  for (const sign of [-1, 1]) {
    const railPts = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const pt = curve.getPointAt(t);
      const side = smoothSides(t);
      railPts.push(pt.clone().addScaledVector(side, sign * (roadWidth * 0.5 + 0.07)).setY(0.13));
    }
    const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 140, 0.052, 8, false);
    group.add(
      new THREE.Mesh(
        railGeo,
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.75,
          roughness: 0.3
        })
      )
    );
  }

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  for (let i = 1; i < 64; i++) {
    const t = i / 64;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.075), dashMat);
    dash.position.set(pt.x, 0.12, pt.z);
    dash.rotation.y = -Math.atan2(tan.z, tan.x);
    group.add(dash);
  }

  stops.forEach((s, idx) => {
    const pt = curve.getPointAt(s.progress);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.44, 0.64, 32),
      new THREE.MeshBasicMaterial({
        color: idx === 3 ? 0xf59e0b : 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pt.x, 0.13, pt.z);
    group.add(ring);
  });

  return group;
}

function makeTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08 * scale, 0.12 * scale, 0.48 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c3a28, roughness: 0.9 })
  );
  trunk.position.y = 0.24 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2b8a68, roughness: 0.62 });
  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * scale, 1), leafMat);
  c1.position.set(0, 0.74 * scale, 0);
  c1.castShadow = true;
  g.add(c1);

  g.position.set(x, 0, z);
  return g;
}

function initWorkRoadmap() {
  const track = document.getElementById("workScrollTrack");
  const stage = document.querySelector(".work-sticky-stage");
  const container = document.getElementById("workCityCanvasHost");
  const hudEl = document.getElementById("workCarHud");
  const hudText = document.getElementById("workCarHudText");
  const cards = Array.from(document.querySelectorAll(".work-stack-card"));

  if (!track || !container || !cards.length) return;

  const scene = new THREE.Scene();
  scene.background = null;

  const width = container.clientWidth || 780;
  const height = container.clientHeight || 680;
  const frustum = 12.2;
  const aspect = width / height;

  const camera = new THREE.OrthographicCamera(
    (-frustum * aspect) / 2,
    (frustum * aspect) / 2,
    frustum / 2,
    -frustum / 2,
    0.1,
    200
  );
  camera.position.set(14.0, 12.4, 14.0);
  camera.lookAt(-0.1, 1.0, 0.3);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(8.8, 9.4, 0.32, 64),
    new THREE.MeshStandardMaterial({ color: 0x0e1a2c, roughness: 0.88, metalness: 0.14 })
  );
  island.position.set(-0.1, -0.16, 0.3);
  island.receiveShadow = true;
  scene.add(island);

  for (const [rIn, rOut, op] of [
    [6.6, 6.72, 0.16],
    [4.4, 4.48, 0.12]
  ]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(rIn, rOut, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: op })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(-0.1, 0.02, 0.3);
    scene.add(ring);
  }

  scene.add(new THREE.AmbientLight(0x93c5fd, 0.72));

  const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.4);
  keyLight.position.set(14, 24, 11);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  const d = 12;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
  rimLight.position.set(-14, 11, -12);
  scene.add(rimLight);

  const roadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.6, 0.04, -6.8),
    new THREE.Vector3(-0.3, 0.04, -4.1),
    new THREE.Vector3(0.5,  0.04, -0.9),
    new THREE.Vector3(-0.8, 0.04, 1.1),
    new THREE.Vector3(3.6,  0.04, 2.2),
    new THREE.Vector3(4.1,  0.04, 5.1),
    new THREE.Vector3(7.8,  0.04, 6.8)
  ]);
  scene.add(buildSmoothHighway(roadCurve, STOPS, 240));

  const addPlinth = (lot, accent = 0x38bdf8) => {
    const size = lot.r * 1.66;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(size, 0.3, size),
      new THREE.MeshStandardMaterial({ color: 0x182b47, roughness: 0.74, metalness: 0.24 })
    );
    plinth.position.set(lot.x, 0.15, lot.z);
    plinth.receiveShadow = true;
    scene.add(plinth);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(size + 0.1, 0.05, size + 0.1),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5 })
    );
    trim.position.set(lot.x, 0.04, lot.z);
    scene.add(trim);
  };

  const beacons = [];
  const accentureWall = createCurtainWallTexture({
    warmRatio: 0.2,
    rows: 13,
    cols: 8,
    tint: "#7dd3fc",
    mullionColor: "#1b3350",
    frameStyle: "curtain"
  });
  const bpoWallCool = createCurtainWallTexture({
    warmRatio: 0.35,
    rows: 10,
    cols: 7,
    tint: "#93c5fd",
    mullionColor: "#273b54",
    frameStyle: "louvers"
  });
  const bpoWallWarm = createCurtainWallTexture({
    warmRatio: 0.74,
    rows: 8,
    cols: 6,
    tint: "#fde68a",
    mullionColor: "#2c394d",
    frameStyle: "louvers"
  });
  const fdsWall = createCurtainWallTexture({
    warmRatio: 0.62,
    rows: 11,
    cols: 6,
    tint: "#fde68a",
    mullionColor: "#334155",
    frameStyle: "bands"
  });

  // 1. ACCENTURE — Curtain-wall corporate tower + lobby canopy + helipad + spire
  {
    const lot = LOTS.accenture;
    addPlinth(lot, 0x38bdf8);

    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(2.92, 0.66, 2.82),
      new THREE.MeshStandardMaterial({ color: 0x162840, roughness: 0.45, metalness: 0.45 })
    );
    podium.position.set(lot.x, 0.63, lot.z);
    podium.castShadow = true;
    scene.add(podium);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.14, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 })
    );
    canopy.position.set(lot.x, 0.88, lot.z + 1.48);
    scene.add(canopy);

    const sideMat = new THREE.MeshStandardMaterial({ map: accentureWall, roughness: 0.18, metalness: 0.52 });
    const topMat = new THREE.MeshStandardMaterial({ map: createHelipadTexture(), roughness: 0.45 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.26, 3.72, 2.16), [
      sideMat, sideMat, topMat, new THREE.MeshStandardMaterial({ color: 0x0f172a }), sideMat, sideMat
    ]);
    tower.position.set(lot.x, 2.82, lot.z);
    tower.castShadow = true;
    scene.add(tower);

    // Corner vertical mullions
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 });
    for (const sx of [-1.14, 1.14]) {
      for (const sz of [-1.09, 1.09]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.76, 0.09), mullionMat);
        col.position.set(lot.x + sx, 2.83, lot.z + sz);
        scene.add(col);
      }
    }

    // Helipad perimeter beacons
    for (const [bx, bz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
      const padLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      padLight.position.set(lot.x + bx, 4.74, lot.z + bz);
      scene.add(padLight);
      beacons.push(padLight);
    }

    scene.add(makeFrontMarquee("ACCENTURE", "#38bdf8", "STOP 01", 2.38, 0.74, lot.x, 4.24, lot.z + 1.24));
  }

  // 2. RESULTSCX — Staggered BPO campus wings + skybridge + HVAC bank
  {
    const lot = LOTS.resultscx;
    addPlinth(lot, 0x38bdf8);

    const wingA = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 2.95, 1.52),
      new THREE.MeshStandardMaterial({ map: bpoWallCool, roughness: 0.28, metalness: 0.36 })
    );
    wingA.position.set(lot.x - 0.72, 1.76, lot.z - 0.38);
    wingA.castShadow = true;
    scene.add(wingA);

    const wingB = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 1.98, 1.42),
      new THREE.MeshStandardMaterial({ map: bpoWallWarm, roughness: 0.34, metalness: 0.3 })
    );
    wingB.position.set(lot.x + 0.76, 1.28, lot.z + 0.64);
    wingB.castShadow = true;
    scene.add(wingB);

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.46, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.42 })
    );
    bridge.position.set(lot.x + 0.04, 1.82, lot.z + 0.14);
    bridge.rotation.y = -0.5;
    scene.add(bridge);

    const hvac = makeHvacBank(lot.x + 0.76, 2.27, lot.z + 0.64, 2, 1, 0.68, 0x38bdf8);
    scene.add(hvac.group);
    beacons.push(hvac.beacon);

    scene.add(makeFrontMarquee("RESULTSCX", "#38bdf8", "STOP 02", 2.25, 0.7, lot.x - 0.32, 3.44, lot.z + 0.68));
  }

  // 3. FDS ASYA — Setback mechanical crown + horizontal bands + lobby awning
  {
    const lot = LOTS.fds;
    addPlinth(lot, 0xfbbf24);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.74, 0.64, 2.58),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.35 })
    );
    plinth.position.set(lot.x, 0.62, lot.z);
    plinth.castShadow = true;
    scene.add(plinth);

    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(2.28, 3.05, 2.12),
      new THREE.MeshStandardMaterial({ map: fdsWall, roughness: 0.24, metalness: 0.38 })
    );
    tower.position.set(lot.x, 2.46, lot.z);
    tower.castShadow = true;
    scene.add(tower);

    // Setback mechanical penthouse
    const penthouse = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.62, 1.46),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 })
    );
    penthouse.position.set(lot.x, 4.29, lot.z);
    penthouse.castShadow = true;
    scene.add(penthouse);

    const hvac = makeHvacBank(lot.x, 4.6, lot.z, 2, 2, 0.62, 0xfbbf24);
    scene.add(hvac.group);
    beacons.push(hvac.beacon);

    scene.add(makeFrontMarquee("FDS ASYA", "#fbbf24", "STOP 03", 2.32, 0.72, lot.x, 3.92, lot.z + 1.24));
  }

  // 4. PLSP — Heritage brick hall + limestone cornice + clocktower hands + belfry
  {
    const lot = LOTS.plsp;
    addPlinth(lot, 0xf59e0b);

    const brickMat = new THREE.MeshStandardMaterial({ map: createBrickFacadeTexture(), roughness: 0.76 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.68 });

    const hall = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.56, 1.68), brickMat);
    hall.position.set(lot.x, 1.08, lot.z);
    hall.castShadow = true;
    scene.add(hall);

    const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.18, 1.82), stoneMat);
    hallRoof.position.set(lot.x, 1.92, lot.z);
    scene.add(hallRoof);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.55, 1.06), brickMat);
    tower.position.set(lot.x, 1.68, lot.z);
    tower.castShadow = true;
    scene.add(tower);

    // Clock face + hands
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.08, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
    );
    face.rotation.x = Math.PI / 2;
    face.position.set(lot.x, 2.58, lot.z + 0.56);
    scene.add(face);

    const handMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.04), handMat);
    hourHand.position.set(lot.x, 2.63, lot.z + 0.61);
    scene.add(hourHand);

    const belfry = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 1.18), stoneMat);
    belfry.position.set(lot.x, 3.02, lot.z);
    scene.add(belfry);

    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.86, 1.12, 4),
      new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.62 })
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.set(lot.x, 3.66, lot.z);
    spire.castShadow = true;
    scene.add(spire);

    scene.add(makeFrontMarquee("PLSP", "#f59e0b", "STOP 04", 2.05, 0.66, lot.x, 1.56, lot.z + 1.02));
  }

  // Clearance-checked filler blocks, streetlamps & trees
  [
    [-6.5, -2.2, 0.95, 1.15, 0.95, 0x1c3152],
    [-1.4, -6.7, 1.1,  0.85, 0.9,  0x172842],
    [6.3,  -3.6, 1.05, 1.35, 1.0,  0x1e3557],
    [6.8,   2.4, 0.95, 0.9,  1.05, 0x192c47],
    [-3.1,  6.2, 1.05, 0.72, 0.85, 0x1b2f4d]
  ].forEach(([x, z, w, h, d, col]) => {
    if (isClearOfRoadAndLots(x, z, roadCurve, 1.75, 2.35)) {
      scene.add(makeFillerBlock(x, z, w, h, d, col));
    }
  });

  [
    [-5.6, -5.2], [-0.4, -5.5], [5.4, -2.0],
    [-5.9,  0.2], [5.8,  1.2], [-1.8, 5.2], [2.8, 6.2]
  ].forEach(([x, z]) => {
    if (isClearOfRoadAndLots(x, z, roadCurve, 1.45, 2.1)) {
      scene.add(makeStreetLamp(x, z));
    }
  });

  [
    [-7.3, -4.4, 0.85], [-3.2, -6.9, 0.8], [4.4, -5.8, 0.85],
    [-7.4,  2.2, 0.82], [7.3, -0.8, 0.88], [-4.6, 5.8, 0.82], [5.4, 5.6, 0.8]
  ].forEach(([x, z, s]) => {
    if (isClearOfRoadAndLots(x, z, roadCurve, 1.65, 2.2)) {
      scene.add(makeTree(x, z, s));
    }
  });

  // 3D Glowing Car + Underglow
  const carGroup = new THREE.Group();
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36 })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.09;
  carGroup.add(glow);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.36, 0.6),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.92,
      roughness: 0.2
    })
  );
  body.position.y = 0.34;
  body.castShadow = true;
  carGroup.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.24, 0.48),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.16 })
  );
  cabin.position.set(-0.08, 0.6, 0);
  carGroup.add(cabin);

  const headlight = new THREE.PointLight(0x38bdf8, 3.6, 7.0);
  headlight.position.set(0.76, 0.52, 0);
  carGroup.add(headlight);
  scene.add(carGroup);

  let activeStop = 0;
  let targetProgress = STOPS[0].progress;
  let currentProgress = STOPS[0].progress;
  let jumpLockUntil = 0;
  let rafScrollId = null;
  let rafAnimId = null;

  const applyStackDeck = (stopIndex) => {
    activeStop = Math.max(0, Math.min(cards.length - 1, stopIndex));
    if (hudText && STOPS[activeStop]) hudText.textContent = STOPS[activeStop].date;

    const order = [activeStop];
    for (let i = 0; i < cards.length; i++) {
      if (i !== activeStop) order.push(i);
    }
    cards.forEach((card, idx) => {
      const slot = order.indexOf(idx);
      card.setAttribute("data-slot", String(slot));
      card.classList.toggle("is-active", idx === activeStop);
    });
  };

  const syncStopToProgress = (p) => {
    let closestIdx = 0;
    let closestDist = Infinity;
    STOPS.forEach((stop, idx) => {
      const d = Math.abs(p - stop.progress);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = idx;
      }
    });
    if (closestIdx !== activeStop) applyStackDeck(closestIdx);
  };

  const projectToScreen = (vec3) => {
    const projected = vec3.clone().project(camera);
    return {
      x: (projected.x * 0.5 + 0.5) * container.clientWidth,
      y: (-projected.y * 0.5 + 0.5) * container.clientHeight
    };
  };

  const renderFrame = (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const pt = roadCurve.getPointAt(clamped);
    const tan = roadCurve.getTangentAt(clamped);

    carGroup.position.set(pt.x, 0.14, pt.z);
    carGroup.rotation.y = -Math.atan2(tan.z, tan.x);

    const pulse = 0.85 + 0.35 * Math.sin(performance.now() * 0.006);
    glow.scale.setScalar(pulse);
    beacons.forEach((b) => b.scale.setScalar(0.85 + 0.3 * Math.sin(performance.now() * 0.008)));

    if (hudEl) {
      const pos = projectToScreen(new THREE.Vector3(pt.x, 1.75, pt.z));
      hudEl.style.left = `${pos.x}px`;
      hudEl.style.top = `${pos.y}px`;
    }

    syncStopToProgress(clamped);
    renderer.render(scene, camera);
  };

  const startLoop = () => {
    if (rafAnimId) return;
    const step = () => {
      const diff = targetProgress - currentProgress;
      currentProgress += diff * 0.15;
      renderFrame(currentProgress);
      if (Math.abs(diff) > 0.0008) {
        rafAnimId = requestAnimationFrame(step);
      } else {
        currentProgress = targetProgress;
        renderFrame(currentProgress);
        rafAnimId = null;
      }
    };
    rafAnimId = requestAnimationFrame(step);
  };

  const updateScrollTarget = () => {
    rafScrollId = null;
    if (Date.now() < jumpLockUntil) return;
    const rect = track.getBoundingClientRect();
    const viewportH = window.innerHeight || 800;
    const scrollable = Math.max(1, track.offsetHeight - viewportH);

    if (rect.top >= viewportH * 0.12) {
      targetProgress = STOPS[0].progress;
      if (stage) stage.style.opacity = "1";
      startLoop();
      return;
    }

    const raw = (viewportH * 0.12 - rect.top) / scrollable;
    const scrollProgress = Math.max(0, Math.min(1, raw));
    targetProgress = 0.05 + scrollProgress * 0.92;

    if (stage) {
      const exitFade = scrollProgress > 0.90 ? Math.max(0, 1 - (scrollProgress - 0.90) / 0.10) : 1;
      stage.style.opacity = exitFade.toFixed(3);
    }

    startLoop();
  };

  const requestScrollUpdate = () => {
    if (!rafScrollId) rafScrollId = requestAnimationFrame(updateScrollTarget);
  };

  const jumpToStop = (stopIndex) => {
    const clamped = Math.max(0, Math.min(STOPS.length - 1, stopIndex));
    const viewportH = window.innerHeight || 800;
    const scrollable = Math.max(1, track.offsetHeight - viewportH);
    const trackTopDoc = track.getBoundingClientRect().top + window.scrollY;
    const targetY = trackTopDoc + scrollable * STOPS[clamped].scrollFrac - viewportH * 0.12;

    jumpLockUntil = Date.now() + 750;
    applyStackDeck(clamped);
    targetProgress = STOPS[clamped].progress;
    startLoop();
    window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
  };

  cards.forEach((card, idx) => {
    card.addEventListener("click", () => {
      if (idx === activeStop) jumpToStop((idx + 1) % cards.length);
      else jumpToStop(idx);
    });
  });

  const handleResize = () => {
    const w = container.clientWidth || 780;
    const h = container.clientHeight || 680;
    const asp = w / h;
    camera.left = (-frustum * asp) / 2;
    camera.right = (frustum * asp) / 2;
    camera.top = frustum / 2;
    camera.bottom = -frustum / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderFrame(currentProgress);
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", handleResize, { passive: true });

  applyStackDeck(0);
  renderFrame(currentProgress);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWorkRoadmap);
} else {
  initWorkRoadmap();
}