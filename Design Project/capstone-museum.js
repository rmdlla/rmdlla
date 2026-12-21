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
 * PLANT-TECH Smart Greenhouse 3D Pop-Up Museum
 * - Complete interactive 3D exhibit with authentic PLANT TECH Control Panel (20x4 Blue LCD,
 *   5-dot dice buttons, AUTO/MANUAL toggle, and dedicated Lights, Fan, Water Pump, Humidifier controls)
 * - Mini-fountain sprinkler nozzles mounted along both plant bed irrigation pipes spraying
 *   parabolic water jets onto the crops when the Water Pump is active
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
          <span class="pt-hud-sub">&bull; Interactive 3D Exhibit (4.0m &times; 2.0m)</span>
        </div>
        <div class="pt-window-actions">
          <button type="button" class="pt-hud-btn" id="ptControlPanelBtn">Control Panel</button>
          <button type="button" class="pt-hud-btn" id="ptInteriorViewBtn">Enter Interior</button>
          <button type="button" class="pt-hud-btn" id="ptToggleDoorBtn">Open Door</button>
          <button type="button" class="pt-hud-btn" id="ptResetViewBtn">Reset View</button>
          <button type="button" class="pt-hud-btn pt-hud-close" id="ptCloseModalBtn">Close &times;</button>
        </div>
      </div>

      <div class="pt-canvas-stage" id="ptCanvasStage">
        <!-- Authentic PLANT TECH Control Panel Faceplate Overlay -->
        <aside class="pt-ctrl-drawer" id="ptCtrlDrawer" aria-label="PLANT TECH Control Panel">
          <div class="pt-ctrl-top-bar">
            <div class="pt-placard-title">PLANT TECH</div>
            <button type="button" class="pt-ctrl-close-btn" id="ptCloseCtrlBtn" title="Close Control Panel">&times;</button>
          </div>

          <div class="pt-lcd-bezel">
            <div class="pt-lcd-screen" id="ptLcdScreen"></div>
          </div>

          <!-- 5-Dots Dice Button Layout -->
          <div class="pt-dice-grid">
            <!-- Left Column: LCD & SET -->
            <div class="pt-dice-col">
              <div class="pt-btn-unit">
                <span class="pt-placard-label">LCD</span>
                <button type="button" class="pt-tactile-btn" id="ptBtnLcd" aria-label="LCD Screen Mode"></button>
              </div>
              <div class="pt-btn-unit">
                <span class="pt-placard-label">SET</span>
                <button type="button" class="pt-tactile-btn" id="ptBtnSet" aria-label="Set Threshold"></button>
              </div>
            </div>

            <!-- Center Column: AUTO / MANUAL Metal Toggle Switch -->
            <div class="pt-toggle-unit">
              <span class="pt-placard-label">AUTO</span>
              <button type="button" class="pt-metal-toggle" id="ptToggleModeBtn" aria-label="Toggle Auto or Manual Mode">
                <span class="pt-toggle-nut">
                  <span class="pt-toggle-bat"></span>
                </span>
              </button>
              <span class="pt-placard-label">MANUAL</span>
            </div>

            <!-- Right Column: UP & DOWN -->
            <div class="pt-dice-col">
              <div class="pt-btn-unit">
                <span class="pt-placard-label">UP</span>
                <button type="button" class="pt-tactile-btn" id="ptBtnUp" aria-label="Increase Value"></button>
              </div>
              <div class="pt-btn-unit">
                <span class="pt-placard-label">DOWN</span>
                <button type="button" class="pt-tactile-btn" id="ptBtnDown" aria-label="Decrease Value"></button>
              </div>
            </div>
          </div>

          <!-- 4 Dedicated Actuator Controls (Lights, Fan, Water Pump, Humidifier) -->
          <div class="pt-manual-bank">
            <div class="pt-manual-bank-title">
              <span>Actuator Controls</span>
              <span id="ptActuatorModeTag">AUTO DRIVEN</span>
            </div>
            <div class="pt-actuator-grid">
              <button type="button" class="pt-actuator-btn" id="ptActLightsBtn" data-actuator="lights">
                <span>LIGHTS</span>
                <span class="pt-actuator-led"></span>
              </button>
              <button type="button" class="pt-actuator-btn" id="ptActFanBtn" data-actuator="fan">
                <span>FAN</span>
                <span class="pt-actuator-led"></span>
              </button>
              <button type="button" class="pt-actuator-btn" id="ptActPumpBtn" data-actuator="pump">
                <span>WATER PUMP</span>
                <span class="pt-actuator-led"></span>
              </button>
              <button type="button" class="pt-actuator-btn" id="ptActHumidifierBtn" data-actuator="humidifier">
                <span>HUMIDIFIER</span>
                <span class="pt-actuator-led"></span>
              </button>
            </div>
          </div>

          <p class="pt-ctrl-hint" id="ptCtrlHint">
            Press <strong>LCD</strong> to edit thresholds &bull; Flip to <strong>MANUAL</strong> to test actuators directly
          </p>
        </aside>

        <div class="pt-hud-bottom">
          Click green Control Box for panel &bull; Click &ldquo;Enter Interior&rdquo; or scroll in to go inside &bull; Drag to look 360&deg;
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const windowEl = backdrop.querySelector(".planttech-window");
  const stage = backdrop.querySelector("#ptCanvasStage");
  const controlPanelBtn = backdrop.querySelector("#ptControlPanelBtn");
  const interiorViewBtn = backdrop.querySelector("#ptInteriorViewBtn");
  const toggleDoorBtn = backdrop.querySelector("#ptToggleDoorBtn");
  const resetBtn = backdrop.querySelector("#ptResetViewBtn");
  const closeBtn = backdrop.querySelector("#ptCloseModalBtn");

  // Control Panel DOM Elements
  const ctrlDrawer = backdrop.querySelector("#ptCtrlDrawer");
  const closeCtrlBtn = backdrop.querySelector("#ptCloseCtrlBtn");
  const lcdScreenEl = backdrop.querySelector("#ptLcdScreen");
  const btnLcd = backdrop.querySelector("#ptBtnLcd");
  const btnSet = backdrop.querySelector("#ptBtnSet");
  const btnUp = backdrop.querySelector("#ptBtnUp");
  const btnDown = backdrop.querySelector("#ptBtnDown");
  const toggleModeBtn = backdrop.querySelector("#ptToggleModeBtn");
  const actuatorModeTag = backdrop.querySelector("#ptActuatorModeTag");
  const ctrlHintEl = backdrop.querySelector("#ptCtrlHint");

  const actuatorButtons = {
    lights: backdrop.querySelector("#ptActLightsBtn"),
    fan: backdrop.querySelector("#ptActFanBtn"),
    pump: backdrop.querySelector("#ptActPumpBtn"),
    humidifier: backdrop.querySelector("#ptActHumidifierBtn")
  };

  // Prevent pointer/wheel events on the Control Panel drawer from reaching the 3D canvas stage
  ["pointerdown", "pointermove", "pointerup", "click", "wheel"].forEach((evtName) => {
    ctrlDrawer.addEventListener(evtName, (e) => {
      e.stopPropagation();
    });
  });

  // =========================================================
  // Control Panel State & Live Hardware Telemetry
  // =========================================================
  const systemState = {
    mode: "AUTO", // "AUTO" or "MANUAL"
    gsmStatus: "OK",
    gsmSignal: 1,
    sensors: {
      temp: 32.0,     // °C (DHT22)
      humidity: 71,   // %  (DHT22)
      moisture: 35,   // %  (Soil Moisture)
      light: 99       // %  (LDR)
    },
    thresholds: {
      temp: 30.0,     // Fan turns ON above this °C
      humidity: 75,   // Humidifier turns ON below this %
      moisture: 40,   // Water Pump turns ON below this %
      light: 50       // Grow Lights turn ON below this %
    },
    draftThresholds: {
      temp: 30.0,
      humidity: 75,
      moisture: 40,
      light: 50
    },
    lcdPage: 0,
    savedFlashUntil: 0,
    manualActuators: {
      lights: false,
      fan: false,
      pump: false,
      humidifier: false
    }
  };

  const lcdPages = [
    { key: "main", title: "LIVE TELEMETRY" },
    { key: "temp", title: "TEMP THRESHOLD", unit: "*C", step: 0.5, min: 15, max: 45 },
    { key: "humidity", title: "HUMIDITY SET", unit: "%", step: 1, min: 30, max: 95 },
    { key: "moisture", title: "MOISTURE SET", unit: "%", step: 1, min: 15, max: 90 },
    { key: "light", title: "LIGHT SET", unit: "%", step: 1, min: 10, max: 95 }
  ];

  function formatTimeString() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }

  function formatDateString() {
    const now = new Date();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const y = String(now.getFullYear()).slice(-2);
    return `${m}/${d}/${y}`;
  }

  function getActiveActuators() {
    if (systemState.mode === "MANUAL") {
      return { ...systemState.manualActuators };
    }
    return {
      lights: systemState.sensors.light < systemState.thresholds.light,
      fan: systemState.sensors.temp > systemState.thresholds.temp,
      pump: systemState.sensors.moisture < systemState.thresholds.moisture,
      humidifier: systemState.sensors.humidity < systemState.thresholds.humidity
    };
  }

  function syncActuatorButtonsUi() {
    const active = getActiveActuators();
    Object.keys(actuatorButtons).forEach((key) => {
      actuatorButtons[key].classList.toggle("is-on", Boolean(active[key]));
    });
    actuatorModeTag.textContent = systemState.mode === "MANUAL" ? "MANUAL OVERRIDE" : "AUTO DRIVEN";
  }

  // Dynamic Texture for the 3D Control Box LCD on the Greenhouse
  const lcd3dCanvas = document.createElement("canvas");
  lcd3dCanvas.width = 256;
  lcd3dCanvas.height = 160;
  const lcd3dCtx = lcd3dCanvas.getContext("2d");
  const lcd3dTexture = new THREE.CanvasTexture(lcd3dCanvas);
  lcd3dTexture.colorSpace = THREE.SRGBColorSpace;

  function update3dLcdTexture(lines) {
    lcd3dCtx.fillStyle = "#172bc4";
    lcd3dCtx.fillRect(0, 0, 256, 160);
    lcd3dCtx.strokeStyle = "#38bdf8";
    lcd3dCtx.lineWidth = 4;
    lcd3dCtx.strokeRect(4, 4, 248, 152);

    lcd3dCtx.fillStyle = "#e0f2fe";
    lcd3dCtx.font = "bold 19px monospace";
    lines.forEach((line, idx) => {
      lcd3dCtx.fillText(line, 14, 36 + idx * 32);
    });
    lcd3dTexture.needsUpdate = true;
  }

  function renderLcdDisplay() {
    const page = lcdPages[systemState.lcdPage];
    const nowMs = Date.now();
    const isSavedFlash = nowMs < systemState.savedFlashUntil;

    let rowsHtml = "";
    let plainLines = [];

    if (page.key === "main") {
      const timeStr = formatTimeString();
      const modeStr = systemState.mode === "AUTO" ? "A/M:AUTO" : "A/M:MAN ";
      const line1 = `${timeStr}  ${modeStr}`;
      const line2 = `GSM:${systemState.gsmStatus}    Sig:${systemState.gsmSignal}`;
      const line3 = `T:${systemState.sensors.temp.toFixed(2)}*C H:${Math.round(systemState.sensors.humidity)}%`;
      const line4 = `M:${Math.round(systemState.sensors.moisture)}%     L:${Math.round(systemState.sensors.light)}%`;

      plainLines = [line1, line2, line3, line4];
      rowsHtml = `
        <div class="pt-lcd-row"><span>${timeStr}</span><span>${modeStr}</span></div>
        <div class="pt-lcd-row"><span>GSM:${systemState.gsmStatus}</span><span>Sig:${systemState.gsmSignal}</span></div>
        <div class="pt-lcd-row"><span>T:${systemState.sensors.temp.toFixed(2)}*C</span><span>H:${Math.round(systemState.sensors.humidity)}%</span></div>
        <div class="pt-lcd-row"><span>M:${Math.round(systemState.sensors.moisture)}%</span><span>L:${Math.round(systemState.sensors.light)}%</span></div>
      `;
    } else {
      const curVal = systemState.thresholds[page.key];
      const newVal = systemState.draftThresholds[page.key];
      const fmt = (v) => (page.key === "temp" ? `${v.toFixed(2)}${page.unit}` : `${Math.round(v)}${page.unit}`);

      const line1 = `${page.title}`;
      const line2 = `Date: ${formatDateString()}`;
      const line3 = `Current: ${fmt(curVal)}`;
      const line4 = isSavedFlash ? `>> SAVED: ${fmt(curVal)} <<` : `New:     ${fmt(newVal)}`;

      plainLines = [line1, line2, line3, line4];
      rowsHtml = `
        <div class="pt-lcd-row"><span>${line1}</span><span>[${systemState.lcdPage}/4]</span></div>
        <div class="pt-lcd-row"><span>Date: ${formatDateString()}</span><span>${systemState.mode}</span></div>
        <div class="pt-lcd-row"><span>Current:</span><span>${fmt(curVal)}</span></div>
        <div class="pt-lcd-row"><span>${isSavedFlash ? "STATUS:" : "New:"}</span><span>${isSavedFlash ? "SAVED!" : fmt(newVal)}</span></div>
      `;
    }

    lcdScreenEl.innerHTML = rowsHtml;
    update3dLcdTexture(plainLines);
    syncActuatorButtonsUi();
  }

  // Scene, Camera & Renderer
  const scene = new THREE.Scene();

  const getStageSize = () => ({
    width: stage.clientWidth || 960,
    height: stage.clientHeight || 580
  });

  const { width: initW, height: initH } = getStageSize();
  const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.08, 100);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(initW, initH);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  stage.appendChild(renderer.domElement);

  // =========================================================
  // Smooth 360-Degree Exterior & Walk-Inside Orbit Controls
  // =========================================================
  const defaultLookTarget = new THREE.Vector3(0.22, 1.12, 0.0);
  const currentLookTarget = defaultLookTarget.clone();
  const desiredLookTarget = defaultLookTarget.clone();

  const defaultOrbit = { theta: 0.72, phi: 1.24, radius: 6.75 };
  const currentOrbit = { ...defaultOrbit };
  const targetOrbit = { ...defaultOrbit };
  let isInteriorView = false;

  function updateCameraFromOrbit() {
    const sinPhi = Math.sin(currentOrbit.phi);
    camera.position.set(
      currentLookTarget.x + currentOrbit.radius * sinPhi * Math.sin(currentOrbit.theta),
      currentLookTarget.y + currentOrbit.radius * Math.cos(currentOrbit.phi),
      currentLookTarget.z + currentOrbit.radius * sinPhi * Math.cos(currentOrbit.theta)
    );
    camera.lookAt(currentLookTarget);
  }
  updateCameraFromOrbit();

  let isDragging = false;
  let pointerDownPos = { x: 0, y: 0 };
  let lastPointer = { x: 0, y: 0 };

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

  // Interior Warm Grow Point Light
  const interiorGrowLight = new THREE.PointLight(0xfde047, 1.6, 5.5);
  interiorGrowLight.position.set(0, 1.85, 0);
  scene.add(interiorGrowLight);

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
  // Build the 3D Greenhouse Model (4.0m x 2.0m, 0.77m Arch Rise)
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
    opacity: 0.24,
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

  function addStrut(p1, p2, thickness = frameT, mat = blueFrameMat, parent = greenhouseGroup) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const geo = new THREE.BoxGeometry(thickness, len, thickness);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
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

  // =========================================================
  // Front & Rear End Framing + Hinged Front Door
  // =========================================================
  const doorW = 0.68;
  const doorH = eaveH;
  const fanCenterY = 1.44;
  const fanCutoutRadius = 0.21;

  // Rear Wall Framing (-Z)
  addStrut(new THREE.Vector3(-W / 2, eaveH, -L / 2), new THREE.Vector3(W / 2, eaveH, -L / 2));
  addStrut(new THREE.Vector3(-doorW / 2, 0, -L / 2), new THREE.Vector3(-doorW / 2, eaveH, -L / 2), frameT * 0.85);
  addStrut(new THREE.Vector3(doorW / 2, 0, -L / 2), new THREE.Vector3(doorW / 2, eaveH, -L / 2), frameT * 0.85);
  addStrut(new THREE.Vector3(-W / 2, eaveH * 0.55, -L / 2), new THREE.Vector3(-doorW / 2, eaveH * 0.55, -L / 2), frameT * 0.72);
  addStrut(new THREE.Vector3(doorW / 2, eaveH * 0.55, -L / 2), new THREE.Vector3(W / 2, eaveH * 0.55, -L / 2), frameT * 0.72);

  // Front Wall Framing (+Z)
  addStrut(new THREE.Vector3(-W / 2, eaveH, L / 2), new THREE.Vector3(W / 2, eaveH, L / 2));
  addStrut(new THREE.Vector3(-doorW / 2, 0, L / 2), new THREE.Vector3(-doorW / 2, eaveH, L / 2), frameT * 0.92);
  addStrut(new THREE.Vector3(doorW / 2, 0, L / 2), new THREE.Vector3(doorW / 2, eaveH, L / 2), frameT * 0.92);
  addStrut(new THREE.Vector3(-W / 2, eaveH * 0.55, L / 2), new THREE.Vector3(-doorW / 2, eaveH * 0.55, L / 2), frameT * 0.72);
  addStrut(new THREE.Vector3(doorW / 2, eaveH * 0.55, L / 2), new THREE.Vector3(W / 2, eaveH * 0.55, L / 2), frameT * 0.72);
  addStrut(new THREE.Vector3(-W / 2, 0.03, L / 2), new THREE.Vector3(W / 2, 0.03, L / 2), frameT * 0.8);

  // Hinged Front Door Assembly
  const doorPivot = new THREE.Group();
  doorPivot.position.set(doorW / 2 - 0.025, 0.04, L / 2 + 0.01);
  greenhouseGroup.add(doorPivot);

  const leafW = doorW - 0.05;
  const leafH = doorH - 0.06;
  const leafBar = 0.036;

  addStrut(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, leafH, 0), leafBar, blueFrameMat, doorPivot);
  addStrut(new THREE.Vector3(-leafW, 0, 0), new THREE.Vector3(-leafW, leafH, 0), leafBar, blueFrameMat, doorPivot);
  addStrut(new THREE.Vector3(-leafW, leafH, 0), new THREE.Vector3(0, leafH, 0), leafBar, blueFrameMat, doorPivot);
  addStrut(new THREE.Vector3(-leafW, 0, 0), new THREE.Vector3(0, 0, 0), leafBar, blueFrameMat, doorPivot);
  addStrut(new THREE.Vector3(-leafW, leafH * 0.53, 0), new THREE.Vector3(0, leafH * 0.53, 0), leafBar * 0.82, blueFrameMat, doorPivot);

  const doorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(leafW - leafBar, leafH - leafBar),
    glassPanelMat
  );
  doorGlass.position.set(-leafW / 2, leafH / 2, 0);
  doorPivot.add(doorGlass);

  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.22 });
  [0.28, leafH - 0.28].forEach((hy) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 12), chromeMat);
    hinge.position.set(0.012, hy, 0.012);
    doorPivot.add(hinge);
  });

  const doorHandleOuter = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.036), chromeMat);
  doorHandleOuter.position.set(-leafW + 0.045, leafH * 0.5, 0.022);
  doorPivot.add(doorHandleOuter);

  const doorLatchLever = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.02, 0.02), chromeMat);
  doorLatchLever.position.set(-leafW + 0.068, leafH * 0.5, 0.038);
  doorPivot.add(doorLatchLever);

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

  // Front Wall Polycarbonate Panels (With Door Cutout)
  const frontWallShape = new THREE.Shape();
  frontWallShape.moveTo(-W / 2, 0);
  frontWallShape.lineTo(-doorW / 2, 0);
  frontWallShape.lineTo(-doorW / 2, doorH);
  frontWallShape.lineTo(doorW / 2, doorH);
  frontWallShape.lineTo(doorW / 2, 0);
  frontWallShape.lineTo(W / 2, 0);
  frontWallShape.lineTo(W / 2, eaveH);
  for (let i = 24; i >= 0; i--) {
    const x = -W / 2 + (W * i) / 24;
    frontWallShape.lineTo(x, getArchY(x));
  }
  frontWallShape.closePath();

  const frontWall = new THREE.Mesh(new THREE.ShapeGeometry(frontWallShape), glassPanelMat);
  frontWall.position.z = L / 2;
  greenhouseGroup.add(frontWall);

  // Back End Wall Panel WITH CIRCULAR EXHAUST FAN HOLE CUTOUT
  const backWallShape = new THREE.Shape();
  backWallShape.moveTo(-W / 2, 0);
  backWallShape.lineTo(W / 2, 0);
  backWallShape.lineTo(W / 2, eaveH);
  for (let i = 24; i >= 0; i--) {
    const x = -W / 2 + (W * i) / 24;
    backWallShape.lineTo(x, getArchY(x));
  }
  backWallShape.closePath();

  const fanHolePath = new THREE.Path();
  fanHolePath.absarc(0, fanCenterY, fanCutoutRadius, 0, Math.PI * 2, true);
  backWallShape.holes.push(fanHolePath);

  const backWall = new THREE.Mesh(new THREE.ShapeGeometry(backWallShape), glassPanelMat);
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
  // 3D Control Box Mounted on Front-Left Panel Beside the Door
  // =========================================================
  const controlBoxGroup = new THREE.Group();
  controlBoxGroup.position.set(-0.67, 1.08, L / 2);
  greenhouseGroup.add(controlBoxGroup);

  const ctrlHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.56, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.42, metalness: 0.15 })
  );
  ctrlHousing.castShadow = true;
  controlBoxGroup.add(ctrlHousing);

  const ctrlGreenCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.48, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 })
  );
  ctrlGreenCover.position.set(-0.02, 0, 0.085);
  controlBoxGroup.add(ctrlGreenCover);

  const screenBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.17, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  screenBezel.position.set(-0.02, 0.095, 0.102);
  controlBoxGroup.add(screenBezel);

  const screenMesh3d = new THREE.Mesh(
    new THREE.PlaneGeometry(0.23, 0.14),
    new THREE.MeshBasicMaterial({ map: lcd3dTexture })
  );
  screenMesh3d.position.set(-0.02, 0.095, 0.111);
  controlBoxGroup.add(screenMesh3d);

  const blackBtnMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.35 });
  [
    [-0.11, -0.04], // LCD
    [-0.11, -0.15], // SET
    [0.07, -0.04],  // UP
    [0.07, -0.15]   // DOWN
  ].forEach(([bx, by]) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 14), blackBtnMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(bx, by, 0.105);
    controlBoxGroup.add(cap);
  });

  const toggleLever3d = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.036, 10), chromeMat);
  toggleLever3d.position.set(-0.02, -0.095, 0.114);
  toggleLever3d.rotation.x = -0.35;
  controlBoxGroup.add(toggleLever3d);

  // Control Panel Button & Toggle Handlers
  btnLcd.addEventListener("click", () => {
    systemState.lcdPage = (systemState.lcdPage + 1) % lcdPages.length;
    const activePage = lcdPages[systemState.lcdPage];
    if (activePage.key !== "main") {
      systemState.draftThresholds[activePage.key] = systemState.thresholds[activePage.key];
      ctrlHintEl.innerHTML = `Setting <strong>${activePage.title}</strong> &bull; Press <strong>UP/DOWN</strong> then <strong>SET</strong>`;
    } else {
      ctrlHintEl.innerHTML = `Press <strong>LCD</strong> to edit thresholds &bull; Flip to <strong>MANUAL</strong> to test actuators directly`;
    }
    renderLcdDisplay();
  });

  btnUp.addEventListener("click", () => {
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      const next = Math.min(page.max, +(systemState.draftThresholds[page.key] + page.step).toFixed(2));
      systemState.draftThresholds[page.key] = next;
      renderLcdDisplay();
    }
  });

  btnDown.addEventListener("click", () => {
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      const next = Math.max(page.min, +(systemState.draftThresholds[page.key] - page.step).toFixed(2));
      systemState.draftThresholds[page.key] = next;
      renderLcdDisplay();
    }
  });

  btnSet.addEventListener("click", () => {
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      systemState.thresholds[page.key] = systemState.draftThresholds[page.key];
      systemState.savedFlashUntil = Date.now() + 1200;
      renderLcdDisplay();
    }
  });

  toggleModeBtn.addEventListener("click", () => {
    systemState.mode = systemState.mode === "AUTO" ? "MANUAL" : "AUTO";
    const isManual = systemState.mode === "MANUAL";
    toggleModeBtn.classList.toggle("is-manual", isManual);
    toggleLever3d.rotation.x = isManual ? 0.35 : -0.35;

    if (isManual) {
      ctrlHintEl.innerHTML = `<strong>MANUAL MODE:</strong> Tap <strong>LIGHTS</strong>, <strong>FAN</strong>, <strong>WATER PUMP</strong>, or <strong>HUMIDIFIER</strong> below`;
    } else {
      ctrlHintEl.innerHTML = `<strong>AUTO MODE:</strong> Actuators respond automatically to your saved LCD thresholds`;
    }
    renderLcdDisplay();
  });

  // 4 Dedicated Manual Actuator Buttons (Lights, Fan, Water Pump, Humidifier)
  Object.entries(actuatorButtons).forEach(([key, btnEl]) => {
    btnEl.addEventListener("click", () => {
      if (systemState.mode !== "MANUAL") {
        systemState.mode = "MANUAL";
        toggleModeBtn.classList.add("is-manual");
        toggleLever3d.rotation.x = 0.35;
        ctrlHintEl.innerHTML = `Switched to <strong>MANUAL MODE</strong> &bull; Tap any actuator below to toggle ON/OFF`;
      }
      systemState.manualActuators[key] = !systemState.manualActuators[key];
      renderLcdDisplay();
    });
  });

  // =========================================================
  // Interior Crops, Real Exhaust Fan, Connected Hose +
  // Mini-Fountain Sprinklers, Corner Fog Humidifier & Sensors
  // =========================================================
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });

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

  // Real 3D Exhaust Fan Mounted Through the Back Wall Cutout
  const fanAssembly = new THREE.Group();
  fanAssembly.position.set(0, fanCenterY, -L / 2);
  greenhouseGroup.add(fanAssembly);

  const fanCasingMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.55
  });
  const fanBladeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.3
  });
  const fanGrilleMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85
  });

  const fanFrameShape = new THREE.Shape();
  const fHalf = 0.25;
  fanFrameShape.moveTo(-fHalf, -fHalf);
  fanFrameShape.lineTo(fHalf, -fHalf);
  fanFrameShape.lineTo(fHalf, fHalf);
  fanFrameShape.lineTo(-fHalf, fHalf);
  fanFrameShape.closePath();

  const fanBore = new THREE.Path();
  fanBore.absarc(0, 0, fanCutoutRadius - 0.005, 0, Math.PI * 2, true);
  fanFrameShape.holes.push(fanBore);

  const fanFrameGeo = new THREE.ExtrudeGeometry(fanFrameShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2
  });
  fanFrameGeo.translate(0, 0, -0.04);
  const fanFrameMesh = new THREE.Mesh(fanFrameGeo, fanCasingMat);
  fanFrameMesh.castShadow = true;
  fanAssembly.add(fanFrameMesh);

  const ductCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(fanCutoutRadius, fanCutoutRadius, 0.17, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.5,
      side: THREE.DoubleSide
    })
  );
  ductCyl.rotation.x = Math.PI / 2;
  ductCyl.position.z = 0.025;
  fanAssembly.add(ductCyl);

  const fanRotor = new THREE.Group();
  fanRotor.position.z = 0.03;
  fanAssembly.add(fanRotor);

  const motorHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.06, 18),
    fanBladeMat
  );
  motorHub.rotation.x = Math.PI / 2;
  fanRotor.add(motorHub);

  for (let b = 0; b < 7; b++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.z = (b / 7) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.006), fanBladeMat);
    blade.position.set(0, 0.11, 0);
    blade.rotation.y = 0.46;
    bladeHolder.add(blade);
    fanRotor.add(bladeHolder);
  }

  [0.08, 0.13, 0.18].forEach((gr) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(gr, 0.0035, 8, 28), fanGrilleMat);
    ring.position.z = 0.105;
    fanAssembly.add(ring);
  });
  [0, Math.PI / 2].forEach((ang) => {
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.4, 8), fanGrilleMat);
    crossBar.rotation.z = ang;
    crossBar.position.z = 0.105;
    fanAssembly.add(crossBar);
  });

  for (let ly = -0.16; ly <= 0.16; ly += 0.053) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.045), fanCasingMat);
    louver.position.set(0, ly, -0.055);
    louver.rotation.x = 0.48;
    fanAssembly.add(louver);
  }

  // Rear Irrigation Pump & Connected PVC Hose + Mini-Fountain Sprinklers
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.2 });
  const darkCapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const pumpZ = -L / 2 + 0.28;

  const tankBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.34), tankMat);
  tankBase.position.set(0, 0.45, pumpZ);
  tankBase.castShadow = true;
  greenhouseGroup.add(tankBase);

  const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.15, 20), darkCapMat);
  tankCap.position.set(0, 0.93, pumpZ);
  greenhouseGroup.add(tankCap);

  const hoseMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x000000,
    roughness: 0.35
  });
  const sprinklerHeadMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.2
  });
  const sprinklerCollarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45
  });
  const waterDropMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0
  });

  const hoseR = 0.02;
  const hoseY = 0.43;
  const pumpOutZ = pumpZ + 0.17;
  const manifoldZ = -1.22;

  function addPipeSegment(p1, p2, radius = hoseR) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 14), hoseMat);
    pipe.position.copy(p1).add(p2).multiplyScalar(0.5);
    pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    pipe.castShadow = true;
    greenhouseGroup.add(pipe);

    [p1, p2].forEach((pt) => {
      const joint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 12, 12), hoseMat);
      joint.position.copy(pt);
      greenhouseGroup.add(joint);
    });
  }

  addPipeSegment(new THREE.Vector3(0, hoseY, pumpOutZ), new THREE.Vector3(0, hoseY, manifoldZ));

  // Build Mini-Fountain Sprinkler Heads & Parabolic Water Droplet Streams
  const sprinklerDroplets = [];
  const nozzleZPositions = [-0.75, -0.35, 0.05, 0.45, 0.85, 1.25];

  [-0.56, 0.56].forEach((px) => {
    addPipeSegment(new THREE.Vector3(0, hoseY, manifoldZ), new THREE.Vector3(px, hoseY, manifoldZ));
    addPipeSegment(new THREE.Vector3(px, hoseY, manifoldZ), new THREE.Vector3(px, hoseY, 1.45));

    nozzleZPositions.forEach((nz) => {
      // Mini-fountain sprinkler riser & red rotary cap mounted along the bed pipe
      const nozzleGroup = new THREE.Group();
      nozzleGroup.position.set(px, hoseY + 0.015, nz);

      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.032, 12), sprinklerCollarMat);
      riser.position.y = 0.016;
      nozzleGroup.add(riser);

      const redCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.018, 14), sprinklerHeadMat);
      redCap.position.y = 0.038;
      nozzleGroup.add(redCap);

      greenhouseGroup.add(nozzleGroup);

      // 8 radial fountain water jets arcing outward & downward onto the crops
      for (let ray = 0; ray < 8; ray++) {
        const angle = (ray / 8) * Math.PI * 2;
        const drop = new THREE.Mesh(
          new THREE.SphereGeometry(0.011, 6, 6),
          waterDropMat.clone()
        );
        drop.userData = {
          originX: px,
          originY: hoseY + 0.06,
          originZ: nz,
          dirX: Math.cos(angle),
          dirZ: Math.sin(angle),
          phase: ((ray * 0.17) + Math.abs(nz) * 0.31) % 1
        };
        greenhouseGroup.add(drop);
        sprinklerDroplets.push(drop);
      }
    });
  });

  // =========================================================
  // Corner Fog Humidifier Box with Mist Chimney Pipe
  // Positioned in the Rear-Right Corner (x = +0.68m, z = -1.68m)
  // =========================================================
  const humidifierGroup = new THREE.Group();
  humidifierGroup.position.set(0.68, 0.04, -L / 2 + 0.32);
  greenhouseGroup.add(humidifierGroup);

  const humBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.35,
    metalness: 0.15
  });
  const humTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.4
  });

  const humBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.48), humBodyMat);
  humBox.position.y = 0.21;
  humBox.castShadow = true;
  humBox.receiveShadow = true;
  humidifierGroup.add(humBox);

  const waterSight = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.24, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35
    })
  );
  waterSight.position.set(-0.212, 0.21, 0);
  humidifierGroup.add(waterSight);

  const humCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 18), humTrimMat);
  humCollar.position.set(0, 0.44, 0.04);
  humidifierGroup.add(humCollar);

  const humPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 18), humBodyMat);
  humPipe.position.set(0, 0.75, 0.04);
  humPipe.castShadow = true;
  humidifierGroup.add(humPipe);

  const humElbow = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.18, 18), humBodyMat);
  humElbow.position.set(-0.04, 1.07, 0.09);
  humElbow.rotation.x = 0.72;
  humElbow.rotation.z = 0.32;
  humidifierGroup.add(humElbow);

  const fogParticles = [];
  const fogMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });

  for (let i = 0; i < 18; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), fogMat.clone());
    puff.userData = {
      phase: i / 18,
      driftX: (Math.random() - 0.65) * 0.25,
      driftY: (Math.random() - 0.3) * 0.15
    };
    humidifierGroup.add(puff);
    fogParticles.push(puff);
  }

  // 2 Overhead Hanging Grow Light Fixtures
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.85
  });

  [-0.78, 0.78].forEach((lz) => {
    const lightGroup = new THREE.Group();
    lightGroup.position.set(0, 0, lz);

    const lightRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 10), darkCapMat);
    lightRod.position.y = 2.22;
    lightGroup.add(lightRod);

    const lightShade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 20), shadeMat);
    lightShade.position.y = 2.04;
    lightGroup.add(lightShade);

    const growBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), bulbMat);
    growBulb.position.y = 1.97;
    lightGroup.add(growBulb);

    greenhouseGroup.add(lightGroup);
  });

  // Upper Side Eave Sensors (Both Sides Before Roof): DHT22 + LDR
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.25 });
  const dhtBlueMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
  const ldrCellMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.25,
    roughness: 0.3
  });

  function createSensorPair(sideSign) {
    const pairGroup = new THREE.Group();
    pairGroup.position.set(sideSign * (W / 2 - 0.045), eaveH - 0.08, 0.0);

    const dhtGroup = new THREE.Group();
    dhtGroup.position.set(0, 0, -0.32);
    dhtGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.09), pcbMat));

    const dhtBody = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.095, 0.072), dhtBlueMat);
    dhtBody.position.set(-sideSign * 0.025, 0.015, 0);
    dhtGroup.add(dhtBody);

    [-0.015, 0.015].forEach((sz) => {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.012), darkCapMat);
      slit.position.set(-sideSign * 0.025, 0.018, sz);
      dhtGroup.add(slit);
    });
    pairGroup.add(dhtGroup);

    const ldrGroup = new THREE.Group();
    ldrGroup.position.set(0, 0, 0.32);
    ldrGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.12, 0.08), pcbMat));

    const trimPot = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.032), dhtBlueMat);
    trimPot.position.set(-sideSign * 0.02, -0.02, 0);
    ldrGroup.add(trimPot);

    const ldrDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 16), ldrCellMat);
    ldrDisc.rotation.z = Math.PI / 2;
    ldrDisc.position.set(-sideSign * 0.024, 0.028, 0);
    ldrGroup.add(ldrDisc);

    pairGroup.add(ldrGroup);
    greenhouseGroup.add(pairGroup);
  }

  createSensorPair(-1);
  createSensorPair(1);

  // Exterior Solar Power & Battery Enclosure (Right Side)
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
  // Control Panel Drawer, Walk-Inside View & Door Interactions
  // =========================================================
  let doorOpen = false;
  let doorCurrentAngle = 0;
  let ctrlPanelOpen = false;

  function setInteriorMode(enter) {
    isInteriorView = enter;
    interiorViewBtn.textContent = isInteriorView ? "Exit Interior" : "Enter Interior";
    if (isInteriorView) {
      setDoorState(true);
      desiredLookTarget.set(0.0, 0.92, -0.35);
      targetOrbit.theta = 0.08;
      targetOrbit.phi = 1.48;
      targetOrbit.radius = 1.55;
    } else {
      desiredLookTarget.copy(defaultLookTarget);
      Object.assign(targetOrbit, defaultOrbit);
    }
  }

  interiorViewBtn.addEventListener("click", () => setInteriorMode(!isInteriorView));

  function openControlPanel(focusCamera = true) {
    ctrlPanelOpen = true;
    ctrlDrawer.classList.add("is-open");
    controlPanelBtn.textContent = "Hide Panel";
    renderLcdDisplay();

    if (focusCamera) {
      isInteriorView = false;
      interiorViewBtn.textContent = "Enter Interior";
      desiredLookTarget.set(-0.35, 1.08, L / 2);
      targetOrbit.theta = -0.18;
      targetOrbit.phi = 1.48;
      targetOrbit.radius = 2.65;
    }
  }

  function closeControlPanel() {
    ctrlPanelOpen = false;
    ctrlDrawer.classList.remove("is-open");
    controlPanelBtn.textContent = "Control Panel";
  }

  controlPanelBtn.addEventListener("click", () => {
    if (ctrlPanelOpen) closeControlPanel();
    else openControlPanel(true);
  });

  closeCtrlBtn.addEventListener("click", closeControlPanel);

  function setDoorState(openState) {
    doorOpen = openState;
    toggleDoorBtn.textContent = doorOpen ? "Close Door" : "Open Door";
  }

  toggleDoorBtn.addEventListener("click", () => setDoorState(!doorOpen));

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".pt-ctrl-drawer")) return;

    isDragging = true;
    pointerDownPos = { x: e.clientX, y: e.clientY };
    lastPointer = { x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };

    targetOrbit.theta -= dx * 0.0085;
    targetOrbit.phi = Math.max(0.22, Math.min(Math.PI * 0.49, targetOrbit.phi - dy * 0.0075));
  });

  stage.addEventListener("pointerup", (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }

    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist < 6) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);

      const ctrlHits = raycaster.intersectObjects(controlBoxGroup.children, true);
      if (ctrlHits.length > 0) {
        openControlPanel(true);
        return;
      }

      const doorHits = raycaster.intersectObjects(doorPivot.children, true);
      if (doorHits.length > 0) {
        setDoorState(!doorOpen);
      }
    }
  });

  stage.addEventListener(
    "wheel",
    (e) => {
      if (e.target.closest(".pt-ctrl-drawer")) return;
      e.preventDefault();
      targetOrbit.radius = Math.max(0.35, Math.min(12.0, targetOrbit.radius + e.deltaY * 0.0045));
    },
    { passive: false }
  );

  // =========================================================
  // Pop-Up Window Open / Close / Reset & Render Loop
  // =========================================================
  let isOpen = false;
  let animFrameId = null;
  let fanCurrentSpeed = 0.06;
  let lastClockTick = 0;

  function resizeViewport() {
    const { width, height } = getStageSize();
    if (width > 0 && height > 0) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
  }

  function renderLoop(now = 0) {
    if (!isOpen) return;
    animFrameId = requestAnimationFrame(renderLoop);

    if (now - lastClockTick > 1000) {
      lastClockTick = now;
      renderLcdDisplay();
    }

    currentOrbit.theta += (targetOrbit.theta - currentOrbit.theta) * 0.12;
    currentOrbit.phi += (targetOrbit.phi - currentOrbit.phi) * 0.12;
    currentOrbit.radius += (targetOrbit.radius - currentOrbit.radius) * 0.12;
    currentLookTarget.lerp(desiredLookTarget, 0.12);
    updateCameraFromOrbit();

    const targetDoorAngle = doorOpen ? Math.PI * 0.56 : 0;
    doorCurrentAngle += (targetDoorAngle - doorCurrentAngle) * 0.12;
    doorPivot.rotation.y = doorCurrentAngle;

    const active = getActiveActuators();
    const tSec = now * 0.001;

    // 1. Exhaust Fan Rotation
    const targetFanSpeed = active.fan ? 0.14 : 0.0;
    fanCurrentSpeed += (targetFanSpeed - fanCurrentSpeed) * 0.06;
    fanRotor.rotation.z += fanCurrentSpeed;

    // 2. Overhead Grow Lights & Interior Illumination
    bulbMat.emissiveIntensity = active.lights ? 1.25 : 0.08;
    interiorGrowLight.intensity = active.lights ? 1.85 : 0.12;

    // 3. Water Pump Irrigation Hose Glow & Mini-Fountain Sprinkler Jets
    hoseMat.emissive.setHex(active.pump ? 0x0284c7 : 0x000000);
    hoseMat.emissiveIntensity = active.pump ? 0.45 : 0;

    sprinklerDroplets.forEach((drop) => {
      if (!active.pump) {
        drop.material.opacity = 0;
        return;
      }
      const u = (drop.userData.phase + tSec * 1.35) % 1;
      const spread = u * 0.24; // Reaches across the plant bed width
      const arcHeight = Math.sin(u * Math.PI) * 0.14 - u * u * 0.07; // Fountain parabola
      drop.position.set(
        drop.userData.originX + drop.userData.dirX * spread,
        drop.userData.originY + arcHeight,
        drop.userData.originZ + drop.userData.dirZ * spread
      );
      drop.scale.set(1.0 - u * 0.3, 1.35, 1.0 - u * 0.3);
      drop.material.opacity = Math.sin(u * Math.PI) * 0.88;
    });

    // 4. Corner Fog Humidifier Mist Plume Animation
    fogParticles.forEach((puff) => {
      if (!active.humidifier) {
        puff.material.opacity = 0;
        return;
      }
      const p = (puff.userData.phase + tSec * 0.48) % 1;
      puff.position.set(
        -0.08 - p * 0.42 + puff.userData.driftX * p,
        1.14 + p * 0.22 + puff.userData.driftY * p,
        0.16 + p * 0.78
      );
      const scale = 0.65 + p * 2.2;
      puff.scale.set(scale, scale * 0.85, scale);
      puff.material.opacity = Math.sin(p * Math.PI) * 0.42;
    });

    renderer.render(scene, camera);
  }

  function open() {
    isOpen = true;
    backdrop.classList.add("is-open");
    document.body.style.overflow = "hidden";
    renderLcdDisplay();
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
    isInteriorView = false;
    interiorViewBtn.textContent = "Enter Interior";
    desiredLookTarget.copy(defaultLookTarget);
    Object.assign(targetOrbit, defaultOrbit);
  }

  resetBtn.addEventListener("click", resetView);
  closeBtn.addEventListener("click", close);

  backdrop.addEventListener("click", (e) => {
    if (!windowEl.contains(e.target)) close();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen) close();
  });

  window.addEventListener("resize", () => {
    if (isOpen) resizeViewport();
  });

  renderLcdDisplay();
  return { open, close, resetView };
}