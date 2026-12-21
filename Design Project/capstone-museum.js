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
 * - Realistic 360-degree highland farm environment with sculpted multi-ridge mountain range,
 *   undulating terrain, procedural PBR grass/rock/bark textures, 1,400+ wind-swaying 3D grass blades,
 *   organic multi-canopy trees, atmospheric Mie/Rayleigh sky shader, sun halo, and starry night mode
 * - Authentic PLANT TECH Control Panel (20x4 Blue LCD, 5-dot dice buttons, AUTO/MANUAL toggle,
 *   and dedicated Lights, Fan, Water Pump, Humidifier controls)
 * - Mini-fountain sprinkler nozzles mounted along both plant bed irrigation pipes
 * - Interactive Companion Smartphone & Plant Tech Mobile App (using Design Project/Plant Tech.jpeg)
 */
async function createPlantTechMuseum() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");

  const LOGO_PATH = "Design Project/Plant Tech.jpeg";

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
          <span class="pt-hud-sub">&bull; Interactive 3D Simulation (4.0m &times; 2.0m)</span>
        </div>
        <div class="pt-window-actions">
          <button type="button" class="pt-hud-btn" id="ptControlPanelBtn">Control Panel</button>
          <button type="button" class="pt-hud-btn" id="ptMobileAppBtn">Mobile App</button>
          <button type="button" class="pt-hud-btn" id="ptInteriorViewBtn">Enter Interior</button>
          <button type="button" class="pt-hud-btn" id="ptToggleDoorBtn">Open Door</button>
          <button type="button" class="pt-hud-btn" id="ptResetViewBtn">Reset View</button>
          <button type="button" class="pt-hud-btn pt-hud-close" id="ptCloseModalBtn">Close &times;</button>
        </div>
      </div>

      <div class="pt-canvas-stage" id="ptCanvasStage">
        <!-- Weather / Environment Simulation Presets (Upper-Left) -->
        <div class="pt-env-bar" id="ptEnvBar">
          <button type="button" class="pt-env-pill is-selected" data-env="default">Golden Hour</button>
          <button type="button" class="pt-env-pill" data-env="noon">Sunny Noon</button>
          <button type="button" class="pt-env-pill" data-env="hot">Hot 36&deg;C</button>
          <button type="button" class="pt-env-pill" data-env="dry">Dry Soil</button>
          <button type="button" class="pt-env-pill" data-env="night">Nighttime</button>
        </div>

        <!-- Upper-Right Smartphone App Shortcut Button -->
        <button type="button" class="pt-phone-fab" id="ptPhoneFab" title="Open Plant Tech Mobile App">
          <img src="${LOGO_PATH}" alt="Plant Tech" class="pt-phone-fab-icon" />
          <span>Plant Tech App</span>
        </button>

        <!-- Click-to-Inspect 3D Hardware Hotspot Card (Lower-Left) -->
        <div class="pt-hotspot-card" id="ptHotspotCard">
          <div class="pt-hotspot-head">
            <span class="pt-hotspot-title" id="ptHotspotTitle">Hardware Component</span>
            <button type="button" class="pt-hotspot-close" id="ptHotspotClose">&times;</button>
          </div>
          <p class="pt-hotspot-desc" id="ptHotspotDesc"></p>
        </div>

        <!-- Authentic PLANT TECH Control Panel Faceplate Overlay (Left) -->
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

            <div class="pt-toggle-unit">
              <span class="pt-placard-label">AUTO</span>
              <button type="button" class="pt-metal-toggle" id="ptToggleModeBtn" aria-label="Toggle Auto or Manual Mode">
                <span class="pt-toggle-nut">
                  <span class="pt-toggle-bat"></span>
                </span>
              </button>
              <span class="pt-placard-label">MANUAL</span>
            </div>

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

          <!-- 4 Dedicated Actuator Controls -->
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

        <!-- Interactive Smartphone & Plant Tech Companion App Overlay (Upper-Right) -->
        <aside class="pt-phone-drawer" id="ptPhoneDrawer" aria-label="Plant Tech Mobile App">
          <div class="pt-phone-notch"><span class="pt-phone-camera"></span></div>
          <div class="pt-phone-screen">
            <div class="pt-phone-statusbar">
              <span id="ptPhoneClock">22:05</span>
              <span>GSM &bull; 4G</span>
              <button type="button" class="pt-phone-close-x" id="ptClosePhoneBtn" title="Close Phone">&times;</button>
            </div>

            <!-- Realistic Incoming GSM SMS Push Notification Banner -->
            <div class="pt-sms-banner" id="ptSmsBanner" title="Tap to open Messages">
              <div class="pt-sms-banner-head">
                <span class="pt-sms-app-badge">
                  <span class="pt-sms-chat-dot">&#9993;</span>
                  <span>Messages &bull; PLANT-TECH GSM</span>
                </span>
                <span>now</span>
              </div>
              <div class="pt-sms-banner-body" id="ptSmsBannerBody"></div>
              <div class="pt-sms-banner-tap">Tap to view full SMS thread</div>
            </div>

            <!-- Screen 0: Smartphone Home Launcher -->
            <div class="pt-phone-launcher" id="ptPhoneLauncher">
              <div class="pt-launcher-clock">
                <div class="pt-launcher-time" id="ptLauncherBigTime">22:05</div>
                <div class="pt-launcher-date">PLANT-TECH IoT Companion</div>
              </div>

              <div class="pt-launcher-dock-row">
                <button type="button" class="pt-app-icon-btn" id="ptLaunchAppBtn">
                  <span class="pt-app-icon-tile">
                    <img src="${LOGO_PATH}" alt="Plant Tech Logo" />
                  </span>
                  <span class="pt-app-icon-name">Plant Tech</span>
                </button>

                <button type="button" class="pt-app-icon-btn" id="ptLaunchMessagesBtn">
                  <span class="pt-msg-icon-tile">
                    <span>&#128172;</span>
                    <span class="pt-msg-badge" id="ptMsgBadgeCount">1</span>
                  </span>
                  <span class="pt-app-icon-name">Messages</span>
                </button>
              </div>

              <p class="pt-launcher-hint">Tap <strong>Plant Tech</strong> to open the app or <strong>Messages</strong> for GSM SMS logs</p>
            </div>

            <!-- Screen 1+: Inside Plant Tech App or Messages Thread -->
            <div class="pt-app-shell" id="ptAppShell" style="display: none;">
              <div class="pt-app-topbar">
                <span id="ptAppHeaderTitle">Plant Tech</span>
                <button type="button" class="pt-app-back-btn" id="ptAppNavBtn">Home Screen</button>
              </div>
              <div id="ptAppBody" style="flex:1; display:flex; flex-direction:column;"></div>
            </div>
          </div>
          <div class="pt-phone-homebar"></div>
        </aside>

        <div class="pt-hud-bottom">
          Click green Control Box or Mobile App &bull; Switch weather presets &bull; Drag to explore 360&deg; scenery
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const windowEl = backdrop.querySelector(".planttech-window");
  const stage = backdrop.querySelector("#ptCanvasStage");
  const controlPanelBtn = backdrop.querySelector("#ptControlPanelBtn");
  const mobileAppBtn = backdrop.querySelector("#ptMobileAppBtn");
  const phoneFab = backdrop.querySelector("#ptPhoneFab");
  const interiorViewBtn = backdrop.querySelector("#ptInteriorViewBtn");
  const toggleDoorBtn = backdrop.querySelector("#ptToggleDoorBtn");
  const resetBtn = backdrop.querySelector("#ptResetViewBtn");
  const closeBtn = backdrop.querySelector("#ptCloseModalBtn");

  const envBar = backdrop.querySelector("#ptEnvBar");
  const hotspotCard = backdrop.querySelector("#ptHotspotCard");
  const hotspotTitle = backdrop.querySelector("#ptHotspotTitle");
  const hotspotDesc = backdrop.querySelector("#ptHotspotDesc");
  const hotspotClose = backdrop.querySelector("#ptHotspotClose");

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

  // Phone App DOM Elements
  const phoneDrawer = backdrop.querySelector("#ptPhoneDrawer");
  const closePhoneBtn = backdrop.querySelector("#ptClosePhoneBtn");
  const phoneClockEl = backdrop.querySelector("#ptPhoneClock");
  const launcherBigTimeEl = backdrop.querySelector("#ptLauncherBigTime");
  const phoneLauncherEl = backdrop.querySelector("#ptPhoneLauncher");
  const launchAppBtn = backdrop.querySelector("#ptLaunchAppBtn");
  const launchMessagesBtn = backdrop.querySelector("#ptLaunchMessagesBtn");
  const msgBadgeCountEl = backdrop.querySelector("#ptMsgBadgeCount");
  const appShellEl = backdrop.querySelector("#ptAppShell");
  const appHeaderTitleEl = backdrop.querySelector("#ptAppHeaderTitle");
  const appNavBtn = backdrop.querySelector("#ptAppNavBtn");
  const appBodyEl = backdrop.querySelector("#ptAppBody");
  const smsBannerEl = backdrop.querySelector("#ptSmsBanner");
  const smsBannerBodyEl = backdrop.querySelector("#ptSmsBannerBody");

  // Prevent pointer/wheel events on UI overlays from reaching the 3D canvas stage
  [ctrlDrawer, phoneDrawer, envBar, hotspotCard, phoneFab].forEach((el) => {
    ["pointerdown", "pointermove", "pointerup", "click", "wheel"].forEach((evtName) => {
      el.addEventListener(evtName, (e) => {
        e.stopPropagation();
      });
    });
  });

  // =========================================================
  // Deterministic Noise & Procedural Realistic PBR Textures
  // =========================================================
  function hash2D(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise2D(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2D(ix, iy);
    const b = hash2D(ix + 1, iy);
    const c = hash2D(ix, iy + 1);
    const d = hash2D(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm2D(x, y, octaves = 4) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      val += amp * valueNoise2D(x * freq, y * freq);
      freq *= 2.02;
      amp *= 0.5;
    }
    return val;
  }

  // Procedural Realistic Grass & Earth Texture
  function createGrassTextures() {
    const size = 512;
    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cCtx = colorCanvas.getContext("2d");

    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext("2d");

    const cImg = cCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const n1 = fbm2D(x * 0.045, y * 0.045, 4);
        const n2 = hash2D(x * 1.3, y * 1.3);
        const blade = Math.sin(x * 0.55 + n1 * 6.0) * 0.5 + 0.5;

        const r = Math.round(44 + n1 * 38 + n2 * 14);
        const g = Math.round(88 + n1 * 56 + blade * 18);
        const b = Math.round(34 + n1 * 22 + n2 * 8);

        cImg.data[idx] = r;
        cImg.data[idx + 1] = g;
        cImg.data[idx + 2] = b;
        cImg.data[idx + 3] = 255;

        const bumpVal = Math.round(90 + n1 * 95 + blade * 55);
        bImg.data[idx] = bumpVal;
        bImg.data[idx + 1] = bumpVal;
        bImg.data[idx + 2] = bumpVal;
        bImg.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(28, 28);
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(28, 28);

    return { map, bumpMap };
  }

  // Procedural Crushed Gravel Texture
  function createGravelTexture() {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const pebble = hash2D(Math.floor(x * 0.5), Math.floor(y * 0.5));
        const grit = hash2D(x * 2.1, y * 2.1);
        const shade = Math.round(78 + pebble * 52 + grit * 26);
        img.data[idx] = shade;
        img.data[idx + 1] = shade + 3;
        img.data[idx + 2] = shade + 8;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 7);
    return tex;
  }

  // Procedural Mountain Rock & Forested Slope Texture
  function createMountainTexture() {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const elev = 1.0 - y / size; // 0 at base, 1 at summit
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const ridge = fbm2D(x * 0.05, y * 0.07, 4);
        const crag = hash2D(x * 0.9, y * 0.9);

        let r, g, b;
        if (elev + ridge * 0.22 > 0.78) {
          // Misty highland peak / mineral rock cap
          r = 165 + ridge * 45 + crag * 15;
          g = 178 + ridge * 42 + crag * 15;
          b = 192 + ridge * 38 + crag * 15;
        } else if (elev + ridge * 0.18 > 0.44) {
          // Exposed volcanic slate & mossy rock face
          r = 68 + ridge * 42 + crag * 14;
          g = 86 + ridge * 44 + crag * 14;
          b = 84 + ridge * 36 + crag * 14;
        } else {
          // Dense tropical mountain forest base
          r = 34 + ridge * 32 + crag * 10;
          g = 68 + ridge * 48 + crag * 12;
          b = 46 + ridge * 26 + crag * 10;
        }

        img.data[idx] = Math.min(255, Math.round(r));
        img.data[idx + 1] = Math.min(255, Math.round(g));
        img.data[idx + 2] = Math.min(255, Math.round(b));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  // =========================================================
  // Control Panel & Companion App Shared Hardware Telemetry
  // =========================================================
  const systemState = {
    mode: "AUTO",
    gsmStatus: "OK",
    gsmSignal: 1,
    sensors: {
      temp: 32.2,
      humidity: 71,
      moisture: 35,
      light: 99
    },
    thresholds: {
      temp: 30.0,
      humidity: 75,
      moisture: 40,
      light: 50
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
    },
    appScreen: "launcher",
    smsHistory: [
      {
        time: "System Boot",
        text: "PLANT-TECH GSM Module initialized (Sig: 1, Status: OK). Ready for telemetry & SMS alerts."
      }
    ]
  };

  const lcdPages = [
    { key: "main", title: "LIVE TELEMETRY" },
    { key: "temp", title: "TEMP THRESHOLD", unit: "*C", step: 0.5, min: 15, max: 45 },
    { key: "humidity", title: "HUMIDITY SET", unit: "%", step: 1, min: 30, max: 95 },
    { key: "moisture", title: "MOISTURE SET", unit: "%", step: 1, min: 15, max: 90 },
    { key: "light", title: "LIGHT SET", unit: "%", step: 1, min: 10, max: 95 }
  ];

  function formatTimeString(includeSeconds = true) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    return includeSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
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

  let smsHideTimer = null;
  function triggerIncomingSms(text) {
    const timeStamp = formatTimeString(true);
    systemState.smsHistory.unshift({ time: timeStamp, text });
    msgBadgeCountEl.textContent = String(systemState.smsHistory.length);

    smsBannerBodyEl.textContent = text;
    smsBannerEl.classList.add("is-shown");

    if (smsHideTimer) clearTimeout(smsHideTimer);
    smsHideTimer = setTimeout(() => {
      smsBannerEl.classList.remove("is-shown");
    }, 5200);

    if (systemState.appScreen === "messages") {
      renderMobileApp();
    }
  }

  smsBannerEl.addEventListener("click", () => {
    smsBannerEl.classList.remove("is-shown");
    systemState.appScreen = "messages";
    renderMobileApp();
  });

  function setSystemMode(newMode) {
    systemState.mode = newMode;
    const isManual = systemState.mode === "MANUAL";
    toggleModeBtn.classList.toggle("is-manual", isManual);
    toggleLever3d.rotation.x = isManual ? 0.35 : -0.35;

    if (isManual) {
      ctrlHintEl.innerHTML = `<strong>MANUAL MODE:</strong> Tap <strong>LIGHTS</strong>, <strong>FAN</strong>, <strong>WATER PUMP</strong>, or <strong>HUMIDIFIER</strong>`;
    } else {
      ctrlHintEl.innerHTML = `<strong>AUTO MODE:</strong> Actuators respond automatically to your saved LCD thresholds`;
    }
    syncAllInterfaces();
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
      const timeStr = formatTimeString(true);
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

  // =========================================================
  // Render Mobile App Screens
  // =========================================================
  function buildAppTelemetryStripHtml() {
    const isManual = systemState.mode === "MANUAL";
    return `
      <div class="pt-app-telemetry-strip">
        <div class="pt-app-gsm-row">
          <span>GSM: ${systemState.gsmStatus}</span>
          <span class="pt-sig-bar">
            <span>Sig:</span>
            <span class="pt-sig-track"><span class="pt-sig-thumb"></span></span>
          </span>
        </div>
        <div class="pt-app-mode-row">
          <span>AUTOMATIC</span>
          <button type="button" class="pt-app-pill-switch ${isManual ? "is-manual" : ""}" id="ptAppInnerModeSwitch" aria-label="Switch Auto or Manual">
            <span class="pt-app-pill-knob"></span>
          </button>
          <span>MANUAL</span>
        </div>
      </div>
    `;
  }

  function renderMobileApp() {
    const shortTime = formatTimeString(false);
    phoneClockEl.textContent = shortTime;
    launcherBigTimeEl.textContent = shortTime;

    if (systemState.appScreen === "launcher") {
      phoneLauncherEl.style.display = "flex";
      appShellEl.style.display = "none";
      return;
    }

    phoneLauncherEl.style.display = "none";
    appShellEl.style.display = "flex";

    if (systemState.appScreen === "home") {
      appHeaderTitleEl.textContent = "Plant Tech";
      appNavBtn.textContent = "Home Screen";
      appBodyEl.innerHTML = `
        <div class="pt-app-home">
          <img src="${LOGO_PATH}" alt="Plant Tech Emblem" class="pt-app-home-logo" />
          <div class="pt-app-home-sub">Smart Greenhouse IoT Controller</div>
          <button type="button" class="pt-app-menu-btn" data-app-goto="monitoring">Monitoring</button>
          <button type="button" class="pt-app-menu-btn" data-app-goto="control">Control Panel</button>
          <button type="button" class="pt-app-menu-btn" data-app-goto="manual">Manual</button>
        </div>
      `;
      appBodyEl.querySelectorAll("[data-app-goto]").forEach((btn) => {
        btn.addEventListener("click", () => {
          systemState.appScreen = btn.dataset.appGoto;
          renderMobileApp();
        });
      });
      return;
    }

    if (systemState.appScreen === "messages") {
      appHeaderTitleEl.textContent = "GSM Messages";
      appNavBtn.textContent = "Home Screen";
      appBodyEl.innerHTML = `
        <div class="pt-sms-thread">
          ${systemState.smsHistory
            .map(
              (msg) => `
            <div class="pt-sms-bubble">
              <div class="pt-sms-bubble-meta">PLANT-TECH GSM &bull; ${msg.time}</div>
              <div>${msg.text}</div>
            </div>
          `
            )
            .join("")}
        </div>
      `;
      return;
    }

    appNavBtn.textContent = "< Back";

    if (systemState.appScreen === "monitoring") {
      appHeaderTitleEl.textContent = "Monitoring";
      appBodyEl.innerHTML = `
        ${buildAppTelemetryStripHtml()}
        <div class="pt-app-sensor-stack">
          <div class="pt-app-sensor-item">
            <div class="pt-app-big-num">${systemState.sensors.temp.toFixed(1)}<span class="pt-app-big-unit">*C</span></div>
            <div class="pt-app-sensor-caption">TEMPERATURE</div>
          </div>
          <div class="pt-app-sensor-item">
            <div class="pt-app-big-num">${Math.round(systemState.sensors.humidity)}<span class="pt-app-big-unit">%</span></div>
            <div class="pt-app-sensor-caption">HUMIDITY</div>
          </div>
          <div class="pt-app-sensor-item">
            <div class="pt-app-big-num">${Math.round(systemState.sensors.light)}<span class="pt-app-big-unit">%</span></div>
            <div class="pt-app-sensor-caption">LIGHT INTENSITY</div>
          </div>
          <div class="pt-app-sensor-item">
            <div class="pt-app-big-num">${Math.round(systemState.sensors.moisture)}<span class="pt-app-big-unit">%</span></div>
            <div class="pt-app-sensor-caption">MOISTURE</div>
          </div>
        </div>
      `;
    } else if (systemState.appScreen === "control") {
      appHeaderTitleEl.textContent = "Control Panel";
      const rows = [
        { key: "temp", label: "TARGET TEMPERATURE", val: systemState.thresholds.temp.toFixed(1), unit: "*C" },
        { key: "humidity", label: "TARGET HUMIDITY", val: Math.round(systemState.thresholds.humidity), unit: "%" },
        { key: "light", label: "TARGET LIGHT INTENSITY", val: Math.round(systemState.thresholds.light), unit: "%" },
        { key: "moisture", label: "TARGET MOISTURE", val: Math.round(systemState.thresholds.moisture), unit: "%" }
      ];
      appBodyEl.innerHTML = `
        ${buildAppTelemetryStripHtml()}
        <div class="pt-app-sensor-stack">
          ${rows
            .map(
              (r) => `
            <div class="pt-app-sensor-item">
              <div class="pt-app-value-row">
                <button type="button" class="pt-app-step-btn" data-th-key="${r.key}" data-th-dir="-1">&minus;</button>
                <div class="pt-app-big-num">${r.val}<span class="pt-app-big-unit">${r.unit}</span></div>
                <button type="button" class="pt-app-step-btn" data-th-key="${r.key}" data-th-dir="1">+</button>
              </div>
              <div class="pt-app-sensor-caption">${r.label}</div>
            </div>
          `
            )
            .join("")}
        </div>
      `;

      appBodyEl.querySelectorAll(".pt-app-step-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.thKey;
          const dir = Number(btn.dataset.thDir);
          const step = key === "temp" ? 0.5 : 1;
          const min = key === "temp" ? 15 : 10;
          const max = key === "temp" ? 45 : 95;
          const next = Math.max(min, Math.min(max, +(systemState.thresholds[key] + dir * step).toFixed(1)));
          systemState.thresholds[key] = next;
          systemState.draftThresholds[key] = next;
          syncAllInterfaces();
        });
      });
    } else if (systemState.appScreen === "manual") {
      appHeaderTitleEl.textContent = "Manual";
      const active = getActiveActuators();
      const items = [
        { key: "fan", name: "Fan" },
        { key: "lights", name: "Lights" },
        { key: "pump", name: "Water Pump" },
        { key: "humidifier", name: "Humidifier" }
      ];
      appBodyEl.innerHTML = `
        ${buildAppTelemetryStripHtml()}
        <div class="pt-app-manual-list">
          ${items
            .map(
              (item) => `
            <div class="pt-app-manual-row">
              <span>${item.name}</span>
              <button type="button" class="pt-app-onoff-btn ${active[item.key] ? "is-on" : ""}" data-app-act="${item.key}">
                ${active[item.key] ? "ON" : "OFF"}
              </button>
            </div>
          `
            )
            .join("")}
          <button type="button" class="pt-app-sms-btn" id="ptSendSmsBtn">&#128233; Send Live Data via SMS</button>
        </div>
      `;

      appBodyEl.querySelectorAll("[data-app-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.appAct;
          if (systemState.mode !== "MANUAL") {
            setSystemMode("MANUAL");
          }
          systemState.manualActuators[key] = !systemState.manualActuators[key];
          syncAllInterfaces();
        });
      });

      const sendSmsBtn = appBodyEl.querySelector("#ptSendSmsBtn");
      if (sendSmsBtn) {
        sendSmsBtn.addEventListener("click", () => {
          const act = getActiveActuators();
          const smsMsg =
            `PLANT-TECH Live Data (${systemState.mode}): ` +
            `Temp ${systemState.sensors.temp.toFixed(1)}°C, Hum ${Math.round(systemState.sensors.humidity)}%, ` +
            `Light ${Math.round(systemState.sensors.light)}%, Moisture ${Math.round(systemState.sensors.moisture)}%. ` +
            `Fan:${act.fan ? "ON" : "OFF"}, Lights:${act.lights ? "ON" : "OFF"}, Pump:${act.pump ? "ON" : "OFF"}, Hum:${act.humidifier ? "ON" : "OFF"}.`;
          triggerIncomingSms(smsMsg);
        });
      }
    }

    const innerModeSwitch = appBodyEl.querySelector("#ptAppInnerModeSwitch");
    if (innerModeSwitch) {
      innerModeSwitch.addEventListener("click", () => {
        setSystemMode(systemState.mode === "AUTO" ? "MANUAL" : "AUTO");
      });
    }
  }

  function syncAllInterfaces() {
    renderLcdDisplay();
    renderMobileApp();
  }

  launchAppBtn.addEventListener("click", () => {
    systemState.appScreen = "home";
    renderMobileApp();
  });

  launchMessagesBtn.addEventListener("click", () => {
    systemState.appScreen = "messages";
    renderMobileApp();
  });

  appNavBtn.addEventListener("click", () => {
    if (systemState.appScreen === "home" || systemState.appScreen === "messages") {
      systemState.appScreen = "launcher";
    } else {
      systemState.appScreen = "home";
    }
    renderMobileApp();
  });

  // =========================================================
  // Scene, Camera, Atmospheric Fog & Renderer
  // =========================================================
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xfdba74, 0.0115);

  const getStageSize = () => ({
    width: stage.clientWidth || 960,
    height: stage.clientHeight || 580
  });

  const { width: initW, height: initH } = getStageSize();
  const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.08, 190);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(initW, initH);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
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

  // =========================================================
  // Realistic Atmospheric Sky Shader, Sun Halo, Sculpted Mountains & Farm
  // =========================================================
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x1e3a8a) },
    midColor: { value: new THREE.Color(0x60a5fa) },
    horizonColor: { value: new THREE.Color(0xfdba74) },
    sunDirection: { value: new THREE.Vector3(-0.5, 0.35, -0.78).normalize() },
    sunColor: { value: new THREE.Color(0xfef08a) },
    starIntensity: { value: 0.0 }
  };

  const skyDomeMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDirection;
      uniform vec3 sunColor;
      uniform float starIntensity;
      varying vec3 vWorldPosition;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = max(dir.y, 0.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.20, 0.82, h));

        // Mie atmospheric sun glow & crisp solar disc
        float sunAmt = max(dot(dir, normalize(sunDirection)), 0.0);
        col += sunColor * pow(sunAmt, 8.0) * 0.28;
        col += sunColor * pow(sunAmt, 160.0) * 0.95;

        // Subtle stars at night
        if (starIntensity > 0.01 && dir.y > 0.08) {
          float s = hash(floor(dir * 260.0));
          if (s > 0.9965) {
            col += vec3(0.9, 0.95, 1.0) * starIntensity * smoothstep(0.08, 0.45, dir.y);
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(95, 36, 24), skyDomeMat);
  scene.add(skyDome);

  // Outdoor Natural Lighting
  const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x264631, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
  keyLight.position.set(-12, 14, -18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
  rimLight.position.set(10, 7, 11);
  scene.add(rimLight);

  // Interior Warm Grow Point Light
  const interiorGrowLight = new THREE.PointLight(0xfde047, 1.6, 5.5);
  interiorGrowLight.position.set(0, 1.85, 0);
  scene.add(interiorGrowLight);

  // =========================================================
  // Undulating Highland Terrain, Gravel Courtyard & Stepping Stones
  // =========================================================
  const sceneryGroup = new THREE.Group();
  scene.add(sceneryGroup);

  function getTerrainHeight(x, z) {
    const distFromPad = Math.hypot(x * 0.85, z * 0.72);
    if (distFromPad < 4.5) return 0;
    const blend = Math.min(1, (distFromPad - 4.5) / 8.0);
    const rolling = (fbm2D(x * 0.08 + 11.3, z * 0.08 + 4.7, 3) - 0.45) * 2.4;
    return rolling * blend;
  }

  const grassTextures = createGrassTextures();
  const terrainGeo = new THREE.PlaneGeometry(150, 150, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i);
    const vz = tPos.getZ(i);
    tPos.setY(i, getTerrainHeight(vx, vz));
  }
  terrainGeo.computeVertexNormals();

  const meadowMat = new THREE.MeshStandardMaterial({
    map: grassTextures.map,
    bumpMap: grassTextures.bumpMap,
    bumpScale: 0.04,
    roughness: 0.92,
    metalness: 0.02
  });
  const meadowMesh = new THREE.Mesh(terrainGeo, meadowMat);
  meadowMesh.receiveShadow = true;
  sceneryGroup.add(meadowMesh);

  // Crushed Gravel Courtyard + Raised Stone Curb Border
  const gravelTex = createGravelTexture();
  const gravelMat = new THREE.MeshStandardMaterial({
    map: gravelTex,
    bumpMap: gravelTex,
    bumpScale: 0.025,
    roughness: 0.94
  });
  const gravelApron = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.02, 5.7), gravelMat);
  gravelApron.position.set(0.35, 0.01, 0.25);
  gravelApron.receiveShadow = true;
  sceneryGroup.add(gravelApron);

  const curbMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const curbNorth = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.06, 0.1), curbMat);
  curbNorth.position.set(0.35, 0.03, -2.62);
  curbNorth.receiveShadow = true;
  sceneryGroup.add(curbNorth);

  const curbSouth = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.06, 0.1), curbMat);
  curbSouth.position.set(0.35, 0.03, 3.12);
  curbSouth.receiveShadow = true;
  sceneryGroup.add(curbSouth);

  // Natural Flagstone Stepping Path Leading to the Front Door
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
  for (let i = 0; i < 6; i++) {
    const sz = 2.28 + i * 0.48;
    const stepStone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.03, 7), stoneMat);
    stepStone.scale.set(1.15, 1.0, 0.68);
    stepStone.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.18;
    stepStone.position.set((i % 2 === 0 ? -0.04 : 0.04), 0.018, sz);
    stepStone.receiveShadow = true;
    sceneryGroup.add(stepStone);
  }

  // =========================================================
  // Sculpted Multi-Ridge Mountain Range (Organic Displaced Ridges)
  // =========================================================
  const mountainTex = createMountainTexture();
  const mountainMat = new THREE.MeshStandardMaterial({
    map: mountainTex,
    bumpMap: mountainTex,
    bumpScale: 0.18,
    roughness: 0.94,
    metalness: 0.03
  });

  function createSculptedMountain(radius, height, seedOffset) {
    const radialSegs = 40;
    const heightSegs = 20;
    const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs, true);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      let z = pos.getZ(i);

      const normY = (y + height * 0.5) / height; // 0 at base, 1 at summit
      const angle = Math.atan2(z, x);
      const ridgeWave =
        Math.sin(angle * 5.0 + seedOffset) * 0.16 +
        Math.cos(angle * 9.0 - seedOffset * 1.4) * 0.09 +
        (fbm2D(Math.cos(angle) * 2.2 + seedOffset, normY * 3.5, 3) - 0.5) * 0.34;

      const taper = 1.0 - normY * 0.85;
      const disp = 1.0 + ridgeWave * (1.0 - normY * 0.55);
      x *= disp;
      z *= disp;

      // Craggy summit silhouette
      const summitY = y + ridgeWave * height * 0.14 * normY - (1.0 - taper) * 0.15;
      pos.setXYZ(i, x, summitY, z);
      uv.setXY(i, (angle / (Math.PI * 2) + 0.5) * 3.0, normY);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mountainMat);
    mesh.position.y = height * 0.45;
    return mesh;
  }

  const mountainRangeSpecs = [
    { x: -32, z: -48, r: 24, h: 22, seed: 1.2 },
    { x: -4, z: -54, r: 28, h: 27, seed: 3.7 },
    { x: 26, z: -49, r: 25, h: 23, seed: 5.4 },
    { x: 50, z: -28, r: 22, h: 19, seed: 2.1 },
    { x: -52, z: -22, r: 23, h: 20, seed: 4.6 },
    { x: -46, z: 32, r: 24, h: 18, seed: 6.3 },
    { x: 46, z: 34, r: 25, h: 19, seed: 0.8 },
    { x: 4, z: 54, r: 28, h: 21, seed: 7.1 },
    // Closer forested foothills
    { x: -20, z: -31, r: 15, h: 10.5, seed: 8.2 },
    { x: 12, z: -33, r: 16, h: 11.5, seed: 9.5 },
    { x: 32, z: -18, r: 14, h: 9.2, seed: 10.1 },
    { x: -31, z: 10, r: 15, h: 9.5, seed: 11.4 },
    { x: 29, z: 16, r: 14, h: 8.8, seed: 12.7 }
  ];

  mountainRangeSpecs.forEach((m) => {
    const peak = createSculptedMountain(m.r, m.h, m.seed);
    peak.position.x = m.x;
    peak.position.z = m.z;
    sceneryGroup.add(peak);
  });

  // =========================================================
  // 1,400+ Instanced Wind-Swaying 3D Grass Blades Around Farm
  // =========================================================
  const grassBladeCount = 1450;
  const bladeGeo = new THREE.ConeGeometry(0.024, 0.22, 3);
  bladeGeo.translate(0, 0.11, 0);
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x4d8b31,
    roughness: 0.78,
    metalness: 0.02
  });
  const grassInstanced = new THREE.InstancedMesh(bladeGeo, bladeMat, grassBladeCount);
  grassInstanced.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const bladeMeta = [];
  const tempColor = new THREE.Color();

  let placedBlades = 0;
  let attempt = 0;
  while (placedBlades < grassBladeCount && attempt < 6000) {
    attempt++;
    const gx = (hash2D(attempt * 1.7, 3.1) - 0.5) * 28;
    const gz = (hash2D(7.3, attempt * 2.3) - 0.5) * 28;

    // Keep grass off the gravel courtyard & stepping path
    if (gx > -2.1 && gx < 2.8 && gz > -2.8 && gz < 3.4) continue;
    if (Math.abs(gx) < 0.55 && gz >= 2.0 && gz <= 5.2) continue;

    const gy = getTerrainHeight(gx, gz);
    const scaleY = 0.65 + hash2D(gx, gz) * 0.95;
    const rotY = hash2D(gz, gx) * Math.PI * 2;

    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, scaleY, 1);
    dummy.updateMatrix();
    grassInstanced.setMatrixAt(placedBlades, dummy.matrix);

    tempColor.setHSL(0.24 + (hash2D(gx * 2, gz * 2) - 0.5) * 0.05, 0.55, 0.28 + hash2D(gx, gz) * 0.14);
    grassInstanced.setColorAt(placedBlades, tempColor);

    bladeMeta.push({ x: gx, y: gy, z: gz, rotY, scaleY, phase: hash2D(gx, attempt) * Math.PI * 2 });
    placedBlades++;
  }
  grassInstanced.count = placedBlades;
  grassInstanced.instanceMatrix.needsUpdate = true;
  if (grassInstanced.instanceColor) grassInstanced.instanceColor.needsUpdate = true;
  sceneryGroup.add(grassInstanced);

  // =========================================================
  // Organic Multi-Canopy Highland Trees & Wooden Split-Rail Fence
  // =========================================================
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.92 });
  const canopyDeepMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.82 });
  const canopyMidMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.78 });
  const canopySunMat = new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.75 });

  function createOrganicTree(tx, tz, scale) {
    const tree = new THREE.Group();
    const groundY = getTerrainHeight(tx, tz);
    tree.position.set(tx, groundY, tz);
    tree.scale.setScalar(scale);

    // Tapered trunk + primary limbs
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 1.55, 9), trunkMat);
    trunk.position.y = 0.77;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    [
      [-0.25, 1.35, 0.18, 0.45],
      [0.28, 1.42, -0.15, -0.42]
    ].forEach(([bx, by, bz, rz]) => {
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.75, 7), trunkMat);
      limb.position.set(bx, by, bz);
      limb.rotation.z = rz;
      limb.castShadow = true;
      tree.add(limb);
    });

    // Layered multi-cluster leaf crown
    const clusters = [
      [0, 2.15, 0, 0.82, canopyMidMat],
      [-0.52, 1.82, 0.28, 0.64, canopyDeepMat],
      [0.54, 1.86, -0.22, 0.66, canopySunMat],
      [0.12, 1.85, 0.52, 0.62, canopyMidMat],
      [-0.18, 1.92, -0.48, 0.6, canopyDeepMat],
      [0.15, 2.48, 0.08, 0.55, canopySunMat]
    ];
    clusters.forEach(([cx, cy, cz, cr, mat]) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), mat);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.12, 0.85, 1.08);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    });

    sceneryGroup.add(tree);
  }

  [
    [-6.6, -6.2, 1.15],
    [-8.9, -2.2, 1.32],
    [-7.4, 3.4, 1.05],
    [-6.2, 6.8, 1.25],
    [6.8, -6.4, 1.28],
    [8.6, -1.6, 1.12],
    [7.8, 4.9, 1.22],
    [5.6, 7.6, 1.02],
    [-2.8, -8.2, 1.18],
    [3.4, -8.6, 1.34],
    [-11.2, 7.2, 1.4],
    [10.8, -8.1, 1.42]
  ].forEach(([tx, tz, sc]) => createOrganicTree(tx, tz, sc));

  // Rustic Wooden Split-Rail Farm Fence
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.9 });
  const fenceB = 5.4;
  for (let fp = -fenceB; fp <= fenceB; fp += 1.8) {
    [
      [fp, -fenceB],
      [-fenceB, fp],
      [fenceB, fp]
    ].forEach(([fx, fz]) => {
      const fy = getTerrainHeight(fx, fz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.76, 7), fenceWoodMat);
      post.position.set(fx, fy + 0.36, fz);
      post.castShadow = true;
      sceneryGroup.add(post);
    });
  }
  // Horizontal Top & Mid Rails
  const backRailTop = new THREE.Mesh(new THREE.BoxGeometry(fenceB * 2, 0.045, 0.045), fenceWoodMat);
  backRailTop.position.set(0, 0.58, -fenceB);
  sceneryGroup.add(backRailTop);

  const leftRailTop = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, fenceB * 2), fenceWoodMat);
  leftRailTop.position.set(-fenceB, 0.58, 0);
  sceneryGroup.add(leftRailTop);

  const rightRailTop = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, fenceB * 2), fenceWoodMat);
  rightRailTop.position.set(fenceB, 0.58, 0);
  sceneryGroup.add(rightRailTop);

  // Soft Volumetric-Style Drifting Clouds
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.82,
    fog: false
  });
  const skyClouds = [];
  [
    [-22, 18, -28, 1.5],
    [14, 21, -34, 1.7],
    [28, 17, 16, 1.35],
    [-26, 19, 22, 1.45],
    [0, 23, -38, 1.8]
  ].forEach(([cx, cy, cz, cScale]) => {
    const cloud = new THREE.Group();
    cloud.position.set(cx, cy, cz);
    cloud.scale.setScalar(cScale);
    [
      [0, 0, 0, 1.65],
      [-1.4, -0.25, 0.25, 1.2],
      [1.45, -0.2, -0.2, 1.25],
      [0.45, 0.5, 0.12, 1.15],
      [-0.55, 0.35, -0.18, 1.05]
    ].forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(pr, 2), cloudMat);
      puff.scale.set(1.38, 0.68, 1.05);
      puff.position.set(px, py, pz);
      cloud.add(puff);
    });
    sceneryGroup.add(cloud);
    skyClouds.push(cloud);
  });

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

  const basePad = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.04, L + 0.06), concreteFloorMat);
  basePad.position.set(0, 0.02, 0);
  basePad.receiveShadow = true;
  greenhouseGroup.add(basePad);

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

  [-W / 2, W / 2].forEach((x) => {
    addStrut(new THREE.Vector3(x, 0.03, -L / 2), new THREE.Vector3(x, 0.03, L / 2));
    addStrut(new THREE.Vector3(x, eaveH * 0.55, -L / 2), new THREE.Vector3(x, eaveH * 0.55, L / 2), frameT * 0.72);
    addStrut(new THREE.Vector3(x, eaveH, -L / 2), new THREE.Vector3(x, eaveH, L / 2));
  });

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

  addStrut(new THREE.Vector3(-W / 2, eaveH, -L / 2), new THREE.Vector3(W / 2, eaveH, -L / 2));
  addStrut(new THREE.Vector3(-doorW / 2, 0, -L / 2), new THREE.Vector3(-doorW / 2, eaveH, -L / 2), frameT * 0.85);
  addStrut(new THREE.Vector3(doorW / 2, 0, -L / 2), new THREE.Vector3(doorW / 2, eaveH, -L / 2), frameT * 0.85);
  addStrut(new THREE.Vector3(-W / 2, eaveH * 0.55, -L / 2), new THREE.Vector3(-doorW / 2, eaveH * 0.55, -L / 2), frameT * 0.72);
  addStrut(new THREE.Vector3(doorW / 2, eaveH * 0.55, -L / 2), new THREE.Vector3(W / 2, eaveH * 0.55, -L / 2), frameT * 0.72);

  addStrut(new THREE.Vector3(-W / 2, eaveH, L / 2), new THREE.Vector3(W / 2, eaveH, L / 2));
  addStrut(new THREE.Vector3(-doorW / 2, 0, L / 2), new THREE.Vector3(-doorW / 2, eaveH, L / 2), frameT * 0.92);
  addStrut(new THREE.Vector3(doorW / 2, 0, L / 2), new THREE.Vector3(doorW / 2, eaveH, L / 2), frameT * 0.92);
  addStrut(new THREE.Vector3(-W / 2, eaveH * 0.55, L / 2), new THREE.Vector3(-doorW / 2, eaveH * 0.55, L / 2), frameT * 0.72);
  addStrut(new THREE.Vector3(doorW / 2, eaveH * 0.55, L / 2), new THREE.Vector3(W / 2, eaveH * 0.55, L / 2), frameT * 0.72);
  addStrut(new THREE.Vector3(-W / 2, 0.03, L / 2), new THREE.Vector3(W / 2, 0.03, L / 2), frameT * 0.8);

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

  // Translucent Blue Polycarbonate Side, Front, Back & Roof Panels
  const sideWallGeo = new THREE.PlaneGeometry(L, eaveH);
  const leftWall = new THREE.Mesh(sideWallGeo, glassPanelMat);
  leftWall.position.set(-W / 2, eaveH / 2, 0);
  leftWall.rotation.y = Math.PI / 2;
  greenhouseGroup.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, glassPanelMat);
  rightWall.position.set(W / 2, eaveH / 2, 0);
  rightWall.rotation.y = -Math.PI / 2;
  greenhouseGroup.add(rightWall);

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
    [-0.11, -0.04],
    [-0.11, -0.15],
    [0.07, -0.04],
    [0.07, -0.15]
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
    syncAllInterfaces();
  });

  btnUp.addEventListener("click", () => {
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      const next = Math.min(page.max, +(systemState.draftThresholds[page.key] + page.step).toFixed(2));
      systemState.draftThresholds[page.key] = next;
      syncAllInterfaces();
    }
  });

  btnDown.addEventListener("click", () => {
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      const next = Math.max(page.min, +(systemState.draftThresholds[page.key] - page.step).toFixed(2));
      systemState.draftThresholds[page.key] = next;
      syncAllInterfaces();
    }
  });

  btnSet.addEventListener("click", () => {
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      systemState.thresholds[page.key] = systemState.draftThresholds[page.key];
      systemState.savedFlashUntil = Date.now() + 1200;
      syncAllInterfaces();
    }
  });

  toggleModeBtn.addEventListener("click", () => {
    setSystemMode(systemState.mode === "AUTO" ? "MANUAL" : "AUTO");
  });

  Object.entries(actuatorButtons).forEach(([key, btnEl]) => {
    btnEl.addEventListener("click", () => {
      if (systemState.mode !== "MANUAL") {
        setSystemMode("MANUAL");
      }
      systemState.manualActuators[key] = !systemState.manualActuators[key];
      syncAllInterfaces();
    });
  });

  // =========================================================
  // Interior Crops, Soil Moisture Probes & Sensor Conduit Wiring
  // =========================================================
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.25 });
  const goldProbeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 });
  const wireConduitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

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

    const probe = new THREE.Group();
    probe.position.set(bx, 0.42, 0.85);
    const probeHead = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.015), pcbMat);
    probeHead.position.y = 0.03;
    probe.add(probeHead);
    [-0.01, 0.01].forEach((pxOff) => {
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.075, 0.006), goldProbeMat);
      fork.position.set(pxOff, -0.025, 0);
      probe.add(fork);
    });
    greenhouseGroup.add(probe);
  });

  addStrut(new THREE.Vector3(-0.96, 1.56, 0), new THREE.Vector3(-0.96, 1.56, L / 2 - 0.04), 0.014, wireConduitMat);
  addStrut(new THREE.Vector3(-0.96, 1.08, L / 2 - 0.04), new THREE.Vector3(-0.67, 1.08, L / 2 - 0.04), 0.014, wireConduitMat);

  // =========================================================
  // Real 3D Exhaust Fan Mounted Through the Back Wall Cutout
  // =========================================================
  const fanAssembly = new THREE.Group();
  fanAssembly.position.set(0, fanCenterY, -L / 2);
  greenhouseGroup.add(fanAssembly);

  const fanCasingMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
  const fanBladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.3 });
  const fanGrilleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });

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
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide })
  );
  ductCyl.rotation.x = Math.PI / 2;
  ductCyl.position.z = 0.025;
  fanAssembly.add(ductCyl);

  const fanRotor = new THREE.Group();
  fanRotor.position.z = 0.03;
  fanAssembly.add(fanRotor);

  const motorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 18), fanBladeMat);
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

  // =========================================================
  // Rear Irrigation Pump & Connected PVC Hose + Mini-Fountain Sprinklers
  // =========================================================
  const irrigationGroup = new THREE.Group();
  greenhouseGroup.add(irrigationGroup);

  const tankMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.2 });
  const darkCapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const pumpZ = -L / 2 + 0.28;

  const tankBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.34), tankMat);
  tankBase.position.set(0, 0.45, pumpZ);
  tankBase.castShadow = true;
  irrigationGroup.add(tankBase);

  const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.15, 20), darkCapMat);
  tankCap.position.set(0, 0.93, pumpZ);
  irrigationGroup.add(tankCap);

  const hoseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x000000, roughness: 0.35 });
  const sprinklerHeadMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
  const sprinklerCollarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });
  const waterDropMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 });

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
    irrigationGroup.add(pipe);

    [p1, p2].forEach((pt) => {
      const joint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 12, 12), hoseMat);
      joint.position.copy(pt);
      irrigationGroup.add(joint);
    });
  }

  addPipeSegment(new THREE.Vector3(0, hoseY, pumpOutZ), new THREE.Vector3(0, hoseY, manifoldZ));

  const sprinklerDroplets = [];
  const nozzleZPositions = [-0.75, -0.35, 0.05, 0.45, 0.85, 1.25];

  [-0.56, 0.56].forEach((px) => {
    addPipeSegment(new THREE.Vector3(0, hoseY, manifoldZ), new THREE.Vector3(px, hoseY, manifoldZ));
    addPipeSegment(new THREE.Vector3(px, hoseY, manifoldZ), new THREE.Vector3(px, hoseY, 1.45));

    nozzleZPositions.forEach((nz) => {
      const nozzleGroup = new THREE.Group();
      nozzleGroup.position.set(px, hoseY + 0.015, nz);

      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.032, 12), sprinklerCollarMat);
      riser.position.y = 0.016;
      nozzleGroup.add(riser);

      const redCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.018, 14), sprinklerHeadMat);
      redCap.position.y = 0.038;
      nozzleGroup.add(redCap);

      irrigationGroup.add(nozzleGroup);

      for (let ray = 0; ray < 8; ray++) {
        const angle = (ray / 8) * Math.PI * 2;
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), waterDropMat.clone());
        drop.userData = {
          originX: px,
          originY: hoseY + 0.06,
          originZ: nz,
          dirX: Math.cos(angle),
          dirZ: Math.sin(angle),
          phase: (ray * 0.17 + Math.abs(nz) * 0.31) % 1
        };
        irrigationGroup.add(drop);
        sprinklerDroplets.push(drop);
      }
    });
  });

  // =========================================================
  // Corner Fog Humidifier Box with Mist Chimney Pipe
  // =========================================================
  const humidifierGroup = new THREE.Group();
  humidifierGroup.position.set(0.68, 0.04, -L / 2 + 0.32);
  greenhouseGroup.add(humidifierGroup);

  const humBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 });
  const humTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });

  const humBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.48), humBodyMat);
  humBox.position.y = 0.21;
  humBox.castShadow = true;
  humBox.receiveShadow = true;
  humidifierGroup.add(humBox);

  const waterSight = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.24, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 })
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
  const fogMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, depthWrite: false });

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
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.85 });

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
  const sensorsGroup = new THREE.Group();
  greenhouseGroup.add(sensorsGroup);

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
    sensorsGroup.add(pairGroup);
  }

  createSensorPair(-1);
  createSensorPair(1);

  // Exterior Solar Power & Battery Enclosure (Right Side)
  const solarUnit = new THREE.Group();
  solarUnit.position.set(W / 2 + 0.72, 0, 0.85);
  greenhouseGroup.add(solarUnit);

  const blackBoxMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.35 });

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

  const solarLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.0
  });
  const solarStatusLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), solarLedMat);
  solarStatusLed.position.set(0, 0.66, 0.54);
  solarUnit.add(solarStatusLed);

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
  // Weather / Environment Simulation Presets & Dynamic Sky Sync
  // =========================================================
  const envPresets = {
    default: {
      temp: 32.2,
      humidity: 71,
      moisture: 35,
      light: 99,
      topSky: 0x1e3a8a,
      midSky: 0x60a5fa,
      horizonSky: 0xfdba74,
      fogColor: 0xfdba74,
      sunPos: [-24, 15, -34],
      sunColor: 0xfef08a,
      hemiSky: 0xfde68a,
      hemiIntensity: 1.4,
      keyIntensity: 2.0,
      starIntensity: 0.0,
      solarCharging: true
    },
    noon: {
      temp: 31.0,
      humidity: 68,
      moisture: 58,
      light: 98,
      topSky: 0x0284c7,
      midSky: 0x38bdf8,
      horizonSky: 0xbae6fd,
      fogColor: 0xbae6fd,
      sunPos: [-6, 34, -22],
      sunColor: 0xffffff,
      hemiSky: 0xe0f2fe,
      hemiIntensity: 1.85,
      keyIntensity: 2.45,
      starIntensity: 0.0,
      solarCharging: true
    },
    hot: {
      temp: 36.4,
      humidity: 52,
      moisture: 32,
      light: 95,
      topSky: 0x0369a1,
      midSky: 0xfbbf24,
      horizonSky: 0xfed7aa,
      fogColor: 0xfed7aa,
      sunPos: [-12, 28, -28],
      sunColor: 0xfde047,
      hemiSky: 0xfef3c7,
      hemiIntensity: 1.75,
      keyIntensity: 2.55,
      starIntensity: 0.0,
      solarCharging: true
    },
    dry: {
      temp: 30.5,
      humidity: 48,
      moisture: 22,
      light: 84,
      topSky: 0x1d4ed8,
      midSky: 0x7dd3fc,
      horizonSky: 0xfef08a,
      fogColor: 0xe0f2fe,
      sunPos: [16, 24, -28],
      sunColor: 0xfef9c3,
      hemiSky: 0xf0f9ff,
      hemiIntensity: 1.65,
      keyIntensity: 2.25,
      starIntensity: 0.0,
      solarCharging: true
    },
    night: {
      temp: 24.5,
      humidity: 82,
      moisture: 55,
      light: 12,
      topSky: 0x020617,
      midSky: 0x0f172a,
      horizonSky: 0x1e293b,
      fogColor: 0x0f172a,
      sunPos: [20, 22, -32],
      sunColor: 0xe2e8f0,
      hemiSky: 0x334155,
      hemiIntensity: 0.65,
      keyIntensity: 0.72,
      starIntensity: 1.0,
      solarCharging: false
    }
  };

  function applyEnvironmentPreset(presetKey, sendAlert = true) {
    const preset = envPresets[presetKey];
    if (!preset) return;

    systemState.sensors.temp = preset.temp;
    systemState.sensors.humidity = preset.humidity;
    systemState.sensors.moisture = preset.moisture;
    systemState.sensors.light = preset.light;

    skyUniforms.topColor.value.setHex(preset.topSky);
    skyUniforms.midColor.value.setHex(preset.midSky);
    skyUniforms.horizonColor.value.setHex(preset.horizonSky);
    skyUniforms.sunDirection.value.set(...preset.sunPos).normalize();
    skyUniforms.sunColor.value.setHex(preset.sunColor);
    skyUniforms.starIntensity.value = preset.starIntensity;
    scene.fog.color.setHex(preset.fogColor);

    keyLight.position.set(preset.sunPos[0] * 0.45, preset.sunPos[1] * 0.75, preset.sunPos[2] * 0.45);
    hemiLight.color.setHex(preset.hemiSky);
    hemiLight.intensity = preset.hemiIntensity;
    keyLight.intensity = preset.keyIntensity;

    cloudMat.opacity = preset.solarCharging ? 0.82 : 0.18;
    solarLedMat.color.setHex(preset.solarCharging ? 0x22c55e : 0xf59e0b);
    solarLedMat.emissive.setHex(preset.solarCharging ? 0x22c55e : 0xf59e0b);

    if (systemState.mode !== "AUTO") {
      setSystemMode("AUTO");
    } else {
      syncAllInterfaces();
    }

    if (sendAlert) {
      if (preset.temp > systemState.thresholds.temp) {
        triggerIncomingSms(
          `ALERT: Temp reached ${preset.temp.toFixed(1)}°C (above ${systemState.thresholds.temp.toFixed(1)}°C). Exhaust Fan & Humidifier ON.`
        );
      } else if (preset.moisture < systemState.thresholds.moisture) {
        triggerIncomingSms(
          `ALERT: Soil moisture dropped to ${preset.moisture}% (below ${systemState.thresholds.moisture}%). Water Pump & Sprinklers ON.`
        );
      } else if (preset.light < systemState.thresholds.light) {
        triggerIncomingSms(
          `ALERT: Light intensity at ${preset.light}% (below ${systemState.thresholds.light}%). Grow Lights turned ON.`
        );
      }
    }
  }

  envBar.querySelectorAll(".pt-env-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      envBar.querySelectorAll(".pt-env-pill").forEach((p) => p.classList.remove("is-selected"));
      pill.classList.add("is-selected");
      applyEnvironmentPreset(pill.dataset.env, true);
    });
  });

  // =========================================================
  // Control Panel Drawer, Phone Drawer, Interior View & Hotspots
  // =========================================================
  let doorOpen = false;
  let doorCurrentAngle = 0;
  let ctrlPanelOpen = false;
  let phoneDrawerOpen = false;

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
    syncAllInterfaces();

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

  function togglePhoneDrawer(forceOpen) {
    phoneDrawerOpen = typeof forceOpen === "boolean" ? forceOpen : !phoneDrawerOpen;
    phoneDrawer.classList.toggle("is-open", phoneDrawerOpen);
    mobileAppBtn.classList.toggle("is-active", phoneDrawerOpen);
    if (phoneDrawerOpen) renderMobileApp();
  }

  mobileAppBtn.addEventListener("click", () => togglePhoneDrawer());
  phoneFab.addEventListener("click", () => togglePhoneDrawer(true));
  closePhoneBtn.addEventListener("click", () => togglePhoneDrawer(false));

  function setDoorState(openState) {
    doorOpen = openState;
    toggleDoorBtn.textContent = doorOpen ? "Close Door" : "Open Door";
  }

  toggleDoorBtn.addEventListener("click", () => setDoorState(!doorOpen));

  hotspotClose.addEventListener("click", () => {
    hotspotCard.classList.remove("is-visible");
  });

  function showHotspotInfo(title, desc, lookVec, orbitPreset) {
    hotspotTitle.textContent = title;
    hotspotDesc.textContent = desc;
    hotspotCard.classList.add("is-visible");
    if (lookVec && orbitPreset) {
      desiredLookTarget.copy(lookVec);
      Object.assign(targetOrbit, orbitPreset);
    }
  }

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  stage.addEventListener("pointerdown", (e) => {
    if (
      e.target.closest(".pt-ctrl-drawer") ||
      e.target.closest(".pt-phone-drawer") ||
      e.target.closest(".pt-env-bar") ||
      e.target.closest(".pt-hotspot-card") ||
      e.target.closest(".pt-phone-fab")
    ) {
      return;
    }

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
    targetOrbit.phi = Math.max(0.22, Math.min(Math.PI * 0.485, targetOrbit.phi - dy * 0.0075));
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

      if (raycaster.intersectObjects(controlBoxGroup.children, true).length > 0) {
        openControlPanel(true);
        return;
      }

      if (raycaster.intersectObjects(doorPivot.children, true).length > 0) {
        setDoorState(!doorOpen);
        return;
      }

      if (raycaster.intersectObjects(fanAssembly.children, true).length > 0) {
        showHotspotInfo(
          "Rear Exhaust Ventilation Fan",
          "Mounted through the rear wall cutout. Automatically extracts warm air when DHT22 temperature rises above target.",
          new THREE.Vector3(0, 1.35, -1.6),
          { theta: 0.28, phi: 1.42, radius: 2.3 }
        );
        return;
      }

      if (raycaster.intersectObjects(humidifierGroup.children, true).length > 0) {
        showHotspotInfo(
          "Ultrasonic Fog Humidifier & Chimney",
          "Corner reservoir with angled PVC mist chimney that disperses fine vapor over the crops when relative humidity drops below target.",
          new THREE.Vector3(0.55, 0.75, -1.5),
          { theta: 0.25, phi: 1.45, radius: 2.1 }
        );
        return;
      }

      if (raycaster.intersectObjects(irrigationGroup.children, true).length > 0) {
        showHotspotInfo(
          "Automated Irrigation Pump & Sprinklers",
          "Pumps water from the rear reservoir through dual PVC bed manifolds with 12 mini-fountain sprinkler nozzles triggered by soil moisture sensors.",
          new THREE.Vector3(0, 0.45, -0.3),
          { theta: 0.15, phi: 1.32, radius: 2.4 }
        );
        return;
      }

      if (raycaster.intersectObjects(solarUnit.children, true).length > 0) {
        showHotspotInfo(
          "Off-Grid Solar Panel & Battery Unit",
          "Charges the deep-cycle battery enclosure in daylight (green LED) to power the microcontroller, GSM module, sensors, and actuators 24/7.",
          new THREE.Vector3(1.6, 0.65, 0.85),
          { theta: 1.15, phi: 1.25, radius: 2.6 }
        );
        return;
      }

      if (raycaster.intersectObjects(sensorsGroup.children, true).length > 0) {
        showHotspotInfo(
          "DHT22 & LDR Eave Sensor Array",
          "Mounted along both upper side eaves to measure ambient temperature, relative humidity, and light intensity in real time.",
          new THREE.Vector3(0.75, 1.5, 0),
          { theta: 0.45, phi: 1.45, radius: 2.2 }
        );
      }
    }
  });

  stage.addEventListener(
    "wheel",
    (e) => {
      if (e.target.closest(".pt-ctrl-drawer") || e.target.closest(".pt-phone-drawer")) return;
      e.preventDefault();
      targetOrbit.radius = Math.max(0.35, Math.min(13.5, targetOrbit.radius + e.deltaY * 0.0045));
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

    const tSec = now * 0.001;

    if (now - lastClockTick > 1000) {
      lastClockTick = now;
      renderLcdDisplay();
      const shortTime = formatTimeString(false);
      phoneClockEl.textContent = shortTime;
      launcherBigTimeEl.textContent = shortTime;
    }

    currentOrbit.theta += (targetOrbit.theta - currentOrbit.theta) * 0.12;
    currentOrbit.phi += (targetOrbit.phi - currentOrbit.phi) * 0.12;
    currentOrbit.radius += (targetOrbit.radius - currentOrbit.radius) * 0.12;
    currentLookTarget.lerp(desiredLookTarget, 0.12);
    updateCameraFromOrbit();

    const targetDoorAngle = doorOpen ? Math.PI * 0.56 : 0;
    doorCurrentAngle += (targetDoorAngle - doorCurrentAngle) * 0.12;
    doorPivot.rotation.y = doorCurrentAngle;

    // Gentle Drifting Sky Clouds
    skyClouds.forEach((cloud, idx) => {
      cloud.position.x += 0.004 * (idx % 2 === 0 ? 1 : 0.72);
      if (cloud.position.x > 38) cloud.position.x = -38;
    });

    // Gentle Wind Sway on 3D Grass Blades
    for (let i = 0; i < bladeMeta.length; i += 2) {
      const b = bladeMeta[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(Math.sin(tSec * 1.9 + b.phase) * 0.12, b.rotY, Math.cos(tSec * 1.6 + b.phase) * 0.08);
      dummy.scale.set(1, b.scaleY, 1);
      dummy.updateMatrix();
      grassInstanced.setMatrixAt(i, dummy.matrix);
    }
    grassInstanced.instanceMatrix.needsUpdate = true;

    const active = getActiveActuators();

    // 1. Exhaust Fan Rotation
    const targetFanSpeed = active.fan ? 0.14 : 0.0;
    fanCurrentSpeed += (targetFanSpeed - fanCurrentSpeed) * 0.06;
    fanRotor.rotation.z += fanCurrentSpeed;

    // 2. Overhead Grow Lights & Interior Illumination
    bulbMat.emissiveIntensity = active.lights ? 1.35 : 0.08;
    interiorGrowLight.intensity = active.lights ? 2.1 : 0.12;

    // 3. Water Pump Irrigation Hose Glow & Mini-Fountain Sprinkler Jets
    hoseMat.emissive.setHex(active.pump ? 0x0284c7 : 0x000000);
    hoseMat.emissiveIntensity = active.pump ? 0.45 : 0;

    sprinklerDroplets.forEach((drop) => {
      if (!active.pump) {
        drop.material.opacity = 0;
        return;
      }
      const u = (drop.userData.phase + tSec * 1.35) % 1;
      const spread = u * 0.24;
      const arcHeight = Math.sin(u * Math.PI) * 0.14 - u * u * 0.07;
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
    syncAllInterfaces();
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
    hotspotCard.classList.remove("is-visible");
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

  applyEnvironmentPreset("default", false);
  syncAllInterfaces();
  return { open, close, resetView };
}