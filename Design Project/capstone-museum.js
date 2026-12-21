document.addEventListener("DOMContentLoaded", () => {
  const folderCard = document.getElementById("eduFolderCard");
  const openMuseumButtons = document.querySelectorAll("[data-open-museum]");

  if (folderCard) {
    const frontFace = folderCard.querySelector(".edu-folder-front");
    const backFace = folderCard.querySelector(".edu-folder-back");

    function syncFolderHeight() {
      const isFlipped = folderCard.classList.contains("is-flipped");
      const activeFace = isFlipped ? backFace : frontFace;
      if (activeFace) {
        folderCard.style.height = `${activeFace.offsetHeight}px`;
      }
    }

    function setFlipped(flipped) {
      folderCard.classList.toggle("is-flipped", flipped);
      if (frontFace) frontFace.setAttribute("aria-hidden", String(flipped));
      if (backFace) backFace.setAttribute("aria-hidden", String(!flipped));
      syncFolderHeight();
    }

    syncFolderHeight();
    window.addEventListener("resize", syncFolderHeight);

    folderCard.addEventListener("click", (e) => {
      if (e.target.closest("button") || e.target.closest("a")) return;
      const nextState = !folderCard.classList.contains("is-flipped");
      setFlipped(nextState);
    });
  }

  // Lazy-initialize the 3D Greenhouse Pop-Up Window on first click
  let museumController = null;
  let isInitializing = false;

  async function launchGreenhouseMuseum() {
    if (isInitializing) return;
    if (!museumController) {
      isInitializing = true;
      try {
        museumController = await createPlantTechMuseum();
      } finally {
        isInitializing = false;
      }
    }
    museumController.open();
  }

  openMuseumButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      launchGreenhouseMuseum();
    });
  });

  window.addEventListener("open-plant-tech-museum", launchGreenhouseMuseum);
});

/**
 * Step 1: Exterior 3D Pop-Up Window of PLANT-TECH Smart Greenhouse
 * - Opens in a floating soft-glass pop-up window inside your portfolio
 * - Starts in the CAD "PERSPECTIVE VIEW" from the outside
 * - Smooth 360-degree drag rotation + scroll zoom around the 4.0m x 2.0m greenhouse
 */
async function createPlantTechMuseum() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");

  // Build Floating Pop-Up Window DOM
  const backdrop = document.createElement("div");
  backdrop.className = "planttech-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "PLANT-TECH Smart Greenhouse 3D Pop-Up View");
  backdrop.innerHTML = `
    <div class="planttech-window">
      <div class="pt-window-header">
        <div class="pt-window-title-group">
          <span class="pt-hud-dot"></span>
          <span class="pt-hud-name">PLANT-TECH Smart Greenhouse</span>
          <span class="pt-hud-sub">&bull; Exterior 3D View (4.0m &times; 2.0m)</span>
        </div>
        <div class="pt-window-actions">
          <button type="button" class="pt-hud-btn" id="ptResetViewBtn">Reset View</button>
          <button type="button" class="pt-hud-btn pt-hud-close" id="ptCloseModalBtn">Close &times;</button>
        </div>
      </div>
      <div class="pt-canvas-stage" id="ptCanvasStage">
        <div class="pt-hud-bottom">
          Drag to rotate 360&deg; &bull; Scroll to zoom &bull; Click outside or ESC to close
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const windowEl = backdrop.querySelector(".planttech-window");
  const stage = backdrop.querySelector("#ptCanvasStage");
  const resetBtn = backdrop.querySelector("#ptResetViewBtn");
  const closeBtn = backdrop.querySelector("#ptCloseModalBtn");

  // Scene, Camera & Renderer
  const scene = new THREE.Scene();

  const getStageSize = () => ({
    width: stage.clientWidth || 960,
    height: stage.clientHeight || 580
  });

  const { width: initW, height: initH } = getStageSize();
  const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 100);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(initW, initH);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  stage.appendChild(renderer.domElement);

  // =========================================================
  // Built-in Smooth 360-Degree Exterior Spherical Orbit Controls
  // Starts at CAD "PERSPECTIVE VIEW" (Front-Right Exterior)
  // =========================================================
  const lookTarget = new THREE.Vector3(0.22, 1.12, 0.0);
  const defaultOrbit = { theta: 0.72, phi: 1.24, radius: 6.75 };
  const currentOrbit = { ...defaultOrbit };
  const targetOrbit = { ...defaultOrbit };

  function updateCameraFromOrbit() {
    const sinPhi = Math.sin(currentOrbit.phi);
    camera.position.set(
      lookTarget.x + currentOrbit.radius * sinPhi * Math.sin(currentOrbit.theta),
      lookTarget.y + currentOrbit.radius * Math.cos(currentOrbit.phi),
      lookTarget.z + currentOrbit.radius * sinPhi * Math.cos(currentOrbit.theta)
    );
    camera.lookAt(lookTarget);
  }
  updateCameraFromOrbit();

  let isDragging = false;
  let lastPointer = { x: 0, y: 0 };

  stage.addEventListener("pointerdown", (e) => {
    isDragging = true;
    lastPointer = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };

    targetOrbit.theta -= dx * 0.0085;
    targetOrbit.phi = Math.max(0.25, Math.min(Math.PI * 0.485, targetOrbit.phi - dy * 0.0075));
  });

  stage.addEventListener("pointerup", (e) => {
    isDragging = false;
    if (stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
  });

  stage.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      targetOrbit.radius = Math.max(3.1, Math.min(12.0, targetOrbit.radius + e.deltaY * 0.0045));
    },
    { passive: false }
  );

  // Studio Museum Lighting
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
  keyLight.position.set(6, 9, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 25;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  // Museum Pedestal Floor & Architectural Grid
  const floorGeo = new THREE.CircleGeometry(6.2, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x141b29,
    roughness: 0.85,
    metalness: 0.1
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const gridHelper = new THREE.GridHelper(11, 22, 0x38bdf8, 0x1e293b);
  gridHelper.position.y = 0.004;
  gridHelper.material.opacity = 0.35;
  gridHelper.material.transparent = true;
  scene.add(gridHelper);

  // =========================================================
  // Build the 3D Greenhouse Model (True to Blueprint Dimensions)
  // Width = 2.0m (X: -1.0 to +1.0)
  // Length = 4.0m (Z: -2.0 to +2.0, Front = +2.0)
  // Eave Height = 1.65m, Arch Rise = 0.77m (Peak = 2.42m)
  // =========================================================
  const greenhouseGroup = new THREE.Group();
  scene.add(greenhouseGroup);

  const W = 2.0;
  const L = 4.0;
  const eaveH = 1.65;
  const archRise = 0.77;
  const frameT = 0.048;

  const blueFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1638c7,
    roughness: 0.32,
    metalness: 0.45
  });

  const glassPanelMat = new THREE.MeshPhysicalMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.26,
    roughness: 0.18,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const concreteFloorMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.9,
    metalness: 0.05
  });

  function addStrut(p1, p2, thickness = frameT, mat = blueFrameMat) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const geo = new THREE.BoxGeometry(thickness, len, thickness);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    greenhouseGroup.add(mesh);
    return mesh;
  }

  function getArchY(x) {
    const normX = x / (W / 2);
    return eaveH + archRise * (1 - normX * normX);
  }

  // Concrete Base Pad
  const basePad = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.04, L + 0.06), concreteFloorMat);
  basePad.position.set(0, 0.02, 0);
  basePad.receiveShadow = true;
  greenhouseGroup.add(basePad);

  // 4 Structural Bays along 4.0m Length
  const zStations = [-L / 2, -L / 6, L / 6, L / 2];
  zStations.forEach((z) => {
    addStrut(new THREE.Vector3(-W / 2, 0, z), new THREE.Vector3(-W / 2, eaveH, z));
    addStrut(new THREE.Vector3(W / 2, 0, z), new THREE.Vector3(W / 2, eaveH, z));

    const archPts = [];
    for (let i = 0; i <= 24; i++) {
      const x = -W / 2 + (W * i) / 24;
      archPts.push(new THREE.Vector3(x, getArchY(x), z));
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const archTube = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 24, frameT * 0.56, 8, false),
      blueFrameMat
    );
    archTube.castShadow = true;
    greenhouseGroup.add(archTube);
  });

  // Longitudinal Purlins & Eave Rails
  [-W / 2, W / 2].forEach((x) => {
    addStrut(new THREE.Vector3(x, 0.03, -L / 2), new THREE.Vector3(x, 0.03, L / 2));
    addStrut(new THREE.Vector3(x, eaveH * 0.55, -L / 2), new THREE.Vector3(x, eaveH * 0.55, L / 2), frameT * 0.72);
    addStrut(new THREE.Vector3(x, eaveH, -L / 2), new THREE.Vector3(x, eaveH, L / 2));
  });

  // Roof Purlins
  [-0.55, 0, 0.55].forEach((rx) => {
    const ry = getArchY(rx);
    addStrut(new THREE.Vector3(rx, ry, -L / 2), new THREE.Vector3(rx, ry, L / 2), frameT * 0.72);
  });

  // Front (+Z) & Rear (-Z) Door Framing
  const doorW = 0.68;
  [L / 2, -L / 2].forEach((z) => {
    addStrut(new THREE.Vector3(-W / 2, eaveH, z), new THREE.Vector3(W / 2, eaveH, z));
    addStrut(new THREE.Vector3(-doorW / 2, 0, z), new THREE.Vector3(-doorW / 2, getArchY(-doorW / 2), z), frameT * 0.85);
    addStrut(new THREE.Vector3(doorW / 2, 0, z), new THREE.Vector3(doorW / 2, getArchY(doorW / 2), z), frameT * 0.85);
    addStrut(new THREE.Vector3(-doorW / 2, eaveH * 0.55, z), new THREE.Vector3(doorW / 2, eaveH * 0.55, z), frameT * 0.75);
  });

  // Translucent Blue Polycarbonate Side Walls
  const sideWallGeo = new THREE.PlaneGeometry(L, eaveH);
  const leftWall = new THREE.Mesh(sideWallGeo, glassPanelMat);
  leftWall.position.set(-W / 2, eaveH / 2, 0);
  leftWall.rotation.y = Math.PI / 2;
  greenhouseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, glassPanelMat);
  rightWall.position.set(W / 2, eaveH / 2, 0);
  rightWall.rotation.y = -Math.PI / 2;
  greenhouseGroup.add(rightWall);

  // Front & Back End Wall Panels
  const endShape = new THREE.Shape();
  endShape.moveTo(-W / 2, 0);
  endShape.lineTo(W / 2, 0);
  endShape.lineTo(W / 2, eaveH);
  for (let i = 24; i >= 0; i--) {
    const x = -W / 2 + (W * i) / 24;
    endShape.lineTo(x, getArchY(x));
  }
  endShape.closePath();

  const endWallGeo = new THREE.ShapeGeometry(endShape);
  const frontWall = new THREE.Mesh(endWallGeo, glassPanelMat);
  frontWall.position.z = L / 2;
  greenhouseGroup.add(frontWall);

  const backWall = new THREE.Mesh(endWallGeo, glassPanelMat);
  backWall.position.z = -L / 2;
  greenhouseGroup.add(backWall);

  // Arched Polycarbonate Roof Shell
  const roofCurvePts = [];
  for (let i = 0; i <= 32; i++) {
    const x = -W / 2 + (W * i) / 32;
    roofCurvePts.push(new THREE.Vector3(x, getArchY(x), 0));
  }
  const roofGeom = new THREE.BufferGeometry();
  const roofVerts = [];
  const roofIndices = [];
  for (let i = 0; i < roofCurvePts.length; i++) {
    const p = roofCurvePts[i];
    roofVerts.push(p.x, p.y, -L / 2);
    roofVerts.push(p.x, p.y, L / 2);
    if (i < roofCurvePts.length - 1) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      roofIndices.push(a, b, c, b, d, c);
    }
  }
  roofGeom.setAttribute("position", new THREE.Float32BufferAttribute(roofVerts, 3));
  roofGeom.setIndex(roofIndices);
  roofGeom.computeVertexNormals();
  const roofMesh = new THREE.Mesh(roofGeom, glassPanelMat);
  greenhouseGroup.add(roofMesh);

  // =========================================================
  // Interior Details Visible Through the Glass
  // =========================================================
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });

  // Two Raised Wooden Crop Beds
  [-0.56, 0.56].forEach((bx) => {
    const bedGroup = new THREE.Group();
    bedGroup.position.set(bx, 0.04, 0.15);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 2.75), woodMat);
    box.position.y = 0.17;
    box.castShadow = true;
    box.receiveShadow = true;
    bedGroup.add(box);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 2.66), soilMat);
    soil.position.y = 0.33;
    bedGroup.add(soil);

    for (let row = -1.05; row <= 1.05; row += 0.42) {
      [-0.14, 0.14].forEach((col, idx) => {
        const plant = new THREE.Group();
        plant.position.set(col, 0.38, row);
        for (let k = 0; k < 5; k++) {
          const leaf = new THREE.Mesh(
            new THREE.SphereGeometry(0.075, 10, 8),
            (k + idx) % 2 === 0 ? leafMat : darkLeafMat
          );
          leaf.scale.set(1.1, 0.75, 1.1);
          const ang = (k / 5) * Math.PI * 2;
          leaf.position.set(Math.cos(ang) * 0.045, (k % 2) * 0.025, Math.sin(ang) * 0.045);
          plant.add(leaf);
        }
        bedGroup.add(plant);
      });
    }

    greenhouseGroup.add(bedGroup);
  });

  // Central Water Tank / Pump Column & PVC Irrigation Pipes
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.2 });
  const darkCapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const tankBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.88, 0.34), tankMat);
  tankBase.position.set(0, 0.48, -0.35);
  tankBase.castShadow = true;
  greenhouseGroup.add(tankBase);

  const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.16, 20), darkCapMat);
  tankCap.position.set(0, 0.99, -0.35);
  greenhouseGroup.add(tankCap);

  const pipeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
  [-0.56, 0.56].forEach((px) => {
    const branchPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.3, 12), pipeMat);
    branchPipe.rotation.x = Math.PI / 2;
    branchPipe.position.set(px, 0.72, 0.15);
    greenhouseGroup.add(branchPipe);

    const crossPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 12), pipeMat);
    crossPipe.rotation.z = Math.PI / 2;
    crossPipe.position.set(px * 0.5, 0.72, -0.35);
    greenhouseGroup.add(crossPipe);
  });

  // Left-Side Arduino + GSM Control Panel Box
  const ctrlEnclosure = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.56, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 })
  );
  ctrlEnclosure.position.set(-W / 2 + 0.12, 1.15, 1.05);
  greenhouseGroup.add(ctrlEnclosure);

  const ctrlGreenFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.48, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 })
  );
  ctrlGreenFace.position.set(-W / 2 + 0.21, 1.15, 1.05);
  greenhouseGroup.add(ctrlGreenFace);

  const lcdScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.14, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.45 })
  );
  lcdScreen.position.set(-W / 2 + 0.215, 1.22, 1.05);
  greenhouseGroup.add(lcdScreen);

  // Rear Exhaust Ventilation Fan Unit
  const fanHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.46, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
  );
  fanHousing.position.set(0, 1.48, -L / 2 + 0.12);
  greenhouseGroup.add(fanHousing);

  const fanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.022, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
  );
  fanRing.position.set(0, 1.48, -L / 2 + 0.22);
  greenhouseGroup.add(fanRing);

  // Overhead Hanging Grow Light Fixture
  const lightRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 10), darkCapMat);
  lightRod.position.set(0, 2.22, 0.35);
  greenhouseGroup.add(lightRod);

  const lightShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 })
  );
  lightShade.position.set(0, 2.04, 0.35);
  greenhouseGroup.add(lightShade);

  const growBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.85 })
  );
  growBulb.position.set(0, 1.97, 0.35);
  greenhouseGroup.add(growBulb);

  // =========================================================
  // Exterior Solar Power & Battery Enclosure (Right Side)
  // =========================================================
  const solarUnit = new THREE.Group();
  solarUnit.position.set(W / 2 + 0.72, 0, 0.85);
  greenhouseGroup.add(solarUnit);

  const blackBoxMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.35
  });

  [
    [-0.42, -0.52],
    [0.42, -0.52],
    [-0.42, 0.52],
    [0.42, 0.52]
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.82, 0.05), blackBoxMat);
    leg.position.set(lx, 0.41, lz);
    leg.castShadow = true;
    solarUnit.add(leg);
  });

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.64, 1.06), blackBoxMat);
  cabinet.position.set(0, 0.52, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  solarUnit.add(cabinet);

  // Solar Panel with Cell Grid Texture
  const pvCanvas = document.createElement("canvas");
  pvCanvas.width = 512;
  pvCanvas.height = 512;
  const pCtx = pvCanvas.getContext("2d");
  pCtx.fillStyle = "#0f1e45";
  pCtx.fillRect(0, 0, 512, 512);
  pCtx.strokeStyle = "#93c5fd";
  pCtx.lineWidth = 4;
  for (let c = 0; c <= 6; c++) {
    pCtx.beginPath();
    pCtx.moveTo((c * 512) / 6, 0);
    pCtx.lineTo((c * 512) / 6, 512);
    pCtx.stroke();
  }
  for (let r = 0; r <= 8; r++) {
    pCtx.beginPath();
    pCtx.moveTo(0, (r * 512) / 8);
    pCtx.lineTo(512, (r * 512) / 8);
    pCtx.stroke();
  }
  const pvTex = new THREE.CanvasTexture(pvCanvas);
  pvTex.colorSpace = THREE.SRGBColorSpace;

  const solarPanelGroup = new THREE.Group();
  solarPanelGroup.position.set(0, 0.94, 0);
  solarPanelGroup.rotation.z = -0.26;
  solarUnit.add(solarPanelGroup);

  const panelFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.045, 1.18),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
  );
  panelFrame.castShadow = true;
  solarPanelGroup.add(panelFrame);

  const panelCells = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.05, 1.12),
    new THREE.MeshStandardMaterial({ map: pvTex, roughness: 0.22, metalness: 0.45 })
  );
  solarPanelGroup.add(panelCells);

  // =========================================================
  // Pop-Up Window Open / Close / Reset & Render Loop
  // =========================================================
  let isOpen = false;
  let animFrameId = null;

  function resizeViewport() {
    const { width, height } = getStageSize();
    if (width > 0 && height > 0) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
  }

  function renderLoop() {
    if (!isOpen) return;
    animFrameId = requestAnimationFrame(renderLoop);

    // Smooth damping for orbit & zoom
    currentOrbit.theta += (targetOrbit.theta - currentOrbit.theta) * 0.12;
    currentOrbit.phi += (targetOrbit.phi - currentOrbit.phi) * 0.12;
    currentOrbit.radius += (targetOrbit.radius - currentOrbit.radius) * 0.12;
    updateCameraFromOrbit();

    renderer.render(scene, camera);
  }

  function open() {
    isOpen = true;
    backdrop.classList.add("is-open");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      resizeViewport();
      renderLoop();
    });
  }

  function close() {
    isOpen = false;
    backdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    if (animFrameId) cancelAnimationFrame(animFrameId);
  }

  function resetView() {
    Object.assign(targetOrbit, defaultOrbit);
  }

  resetBtn.addEventListener("click", resetView);
  closeBtn.addEventListener("click", close);

  // Close when clicking outside the pop-up window
  backdrop.addEventListener("click", (e) => {
    if (!windowEl.contains(e.target)) close();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen) close();
  });

  window.addEventListener("resize", () => {
    if (isOpen) resizeViewport();
  });

  return { open, close, resetView };
}