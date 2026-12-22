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

    // =====================================================
    // Photo Op & Certification Archive (Viewer vs. Owner Mode)
    // =====================================================
    const STORAGE_KEY = "jj_planttech_archive_v1";
    const urlParams = new URLSearchParams(window.location.search);
    let isOwnerMode = urlParams.get("edit") === "jj" || localStorage.getItem("jj_owner_mode") === "1";

    if (urlParams.get("edit") === "jj") {
      localStorage.setItem("jj_owner_mode", "1");
    } else if (urlParams.get("edit") === "0") {
      localStorage.removeItem("jj_owner_mode");
      isOwnerMode = false;
    }

    function loadArchiveData() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            photo: Array.isArray(parsed.photo) ? parsed.photo : [],
            cert: Array.isArray(parsed.cert) ? parsed.cert : []
          };
        }
      } catch (_) {}
      return { photo: [], cert: [] };
    }

    let archiveData = loadArchiveData();

    function saveArchiveData() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(archiveData));
      } catch (_) {
        alert("Storage full — please use slightly smaller image files.");
      }
      updateSlotStatuses();
    }

    const photoStatusEl = document.getElementById("eduPhotoSlotStatus");
    const certStatusEl = document.getElementById("eduCertSlotStatus");
    const ownerBadges = folderCard.querySelectorAll(".edu-slot-owner-badge");

    function updateSlotStatuses() {
      ownerBadges.forEach((b) => {
        b.hidden = !isOwnerMode;
      });
      if (photoStatusEl) {
        photoStatusEl.textContent =
          archiveData.photo.length > 0
            ? `${archiveData.photo.length} Photo${archiveData.photo.length > 1 ? "s" : ""} Uploaded`
            : "View Gallery (Empty)";
      }
      if (certStatusEl) {
        certStatusEl.textContent =
          archiveData.cert.length > 0
            ? `${archiveData.cert.length} Certificate${archiveData.cert.length > 1 ? "s" : ""} Uploaded`
            : "View Credentials (Empty)";
      }
      syncFolderHeight();
    }

    updateSlotStatuses();

    // Secret shortcut for JJ: double-click "PLANT-TECH // ARCHIVE" tab to toggle Owner Mode
    const archiveTab = document.getElementById("eduArchiveTab");
    if (archiveTab) {
      archiveTab.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        isOwnerMode = !isOwnerMode;
        if (isOwnerMode) localStorage.setItem("jj_owner_mode", "1");
        else localStorage.removeItem("jj_owner_mode");
        updateSlotStatuses();
      });
    }

    // Build Archive Lightbox Modal
    const archiveBackdrop = document.createElement("div");
    archiveBackdrop.className = "edu-archive-backdrop";
    archiveBackdrop.innerHTML = `
      <div class="edu-archive-modal" role="dialog" aria-modal="true">
        <div class="edu-archive-modal-head">
          <div>
            <div class="edu-archive-modal-title" id="eduArchiveModalTitle">Photo Op</div>
            <div class="edu-archive-modal-sub" id="eduArchiveModalSub">PLANT-TECH // ARCHIVE</div>
          </div>
          <button type="button" class="edu-archive-close" id="eduArchiveCloseBtn" aria-label="Close">&times;</button>
        </div>
        <div id="eduArchiveOwnerArea"></div>
        <div id="eduArchiveContentArea"></div>
        <input type="file" id="eduArchiveFileInput" accept="image/*" multiple hidden />
      </div>
    `;
    document.body.appendChild(archiveBackdrop);

    const modalTitleEl = archiveBackdrop.querySelector("#eduArchiveModalTitle");
    const modalSubEl = archiveBackdrop.querySelector("#eduArchiveModalSub");
    const ownerAreaEl = archiveBackdrop.querySelector("#eduArchiveOwnerArea");
    const contentAreaEl = archiveBackdrop.querySelector("#eduArchiveContentArea");
    const fileInputEl = archiveBackdrop.querySelector("#eduArchiveFileInput");
    const closeArchiveBtn = archiveBackdrop.querySelector("#eduArchiveCloseBtn");

    let activeSlot = "photo";

    function renderArchiveModal() {
      const isPhoto = activeSlot === "photo";
      const items = archiveData[activeSlot] || [];
      modalTitleEl.textContent = isPhoto ? "Award & Build Photo Op" : "Certifications & Credentials";
      modalSubEl.textContent = isPhoto
        ? "PLANT-TECH Smart Greenhouse Gallery"
        : "PLSP Best Design Project & Credentials";

      if (isOwnerMode) {
        ownerAreaEl.innerHTML = `
          <div class="edu-owner-toolbar">
            <button type="button" class="edu-owner-add-btn" id="eduOwnerAddBtn">
              <span>+ Add ${isPhoto ? "Photo" : "Certificate"}</span>
            </button>
            <button type="button" class="edu-owner-export-btn" id="eduOwnerExportBtn">
              Export Archive JSON
            </button>
          </div>
        `;
        ownerAreaEl.querySelector("#eduOwnerAddBtn").addEventListener("click", () => {
          fileInputEl.value = "";
          fileInputEl.click();
        });
        ownerAreaEl.querySelector("#eduOwnerExportBtn").addEventListener("click", () => {
          const blob = new Blob([JSON.stringify(archiveData, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "plant-tech-archive.json";
          a.click();
          URL.revokeObjectURL(url);
        });
      } else {
        ownerAreaEl.innerHTML = "";
      }

      if (items.length === 0) {
        contentAreaEl.innerHTML = `
          <div class="edu-archive-empty">
            ${
              isPhoto
                ? "No award or prototype photos have been uploaded yet."
                : "No certifications have been uploaded yet."
            }
          </div>
        `;
        return;
      }

      contentAreaEl.innerHTML = `
        <div class="edu-archive-grid">
          ${items
            .map(
              (item, idx) => `
            <div class="edu-archive-item">
              <img src="${item.src}" alt="${item.title}" />
              <div class="edu-archive-item-caption">
                <span>${item.title}</span>
                ${
                  isOwnerMode
                    ? `<button type="button" class="edu-archive-del-btn" data-del-idx="${idx}">Remove</button>`
                    : ""
                }
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      `;

      if (isOwnerMode) {
        contentAreaEl.querySelectorAll("[data-del-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.delIdx);
            archiveData[activeSlot].splice(idx, 1);
            saveArchiveData();
            renderArchiveModal();
          });
        });
      }
    }

    fileInputEl.addEventListener("change", () => {
      const files = Array.from(fileInputEl.files || []);
      if (!files.length) return;
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const cleanName = file.name.replace(/\.[^/.]+$/, "");
          archiveData[activeSlot].push({
            title: cleanName || (activeSlot === "photo" ? "Award Photo" : "Certificate"),
            src: reader.result
          });
          saveArchiveData();
          renderArchiveModal();
        };
        reader.readAsDataURL(file);
      });
    });

    function openArchiveModal(slot) {
      activeSlot = slot;
      renderArchiveModal();
      archiveBackdrop.classList.add("is-open");
    }

    function closeArchiveModal() {
      archiveBackdrop.classList.remove("is-open");
    }

    folderCard.querySelectorAll("[data-archive-slot]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openArchiveModal(btn.dataset.archiveSlot);
      });
    });

    closeArchiveBtn.addEventListener("click", closeArchiveModal);
    archiveBackdrop.addEventListener("click", (e) => {
      if (e.target === archiveBackdrop) closeArchiveModal();
    });
  }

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
 * PLANT-TECH Smart Greenhouse Digital Twin
 * - Left-Aligned "☰ Setting" Drawer ("Plant Tech Setting") + 1-Click Reset All
 * - Rear Mountain River + Submersible Intake Pump + Ultrasonic Tank Sensor (<20% ON, >90% OFF)
 * - Horizontal Tactile Actuator Pushbuttons on Control Box Faceplate
 * - Floating 3D Hotspot Pins (Including Control Box) + Live Telemetry Status Pill
 */
async function createPlantTechMuseum() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");

  const LOGO_PATH = "Design Project/Plant Tech.jpeg";

  if (!document.getElementById("planttech-final-polish-styles")) {
    const styleTag = document.createElement("style");
    styleTag.id = "planttech-final-polish-styles";
    styleTag.textContent = `
      @keyframes ptPulseRing {
        0% { transform: translate(-50%, -50%) scale(0.85); opacity: 0.95; }
        70% { transform: translate(-50%, -50%) scale(1.75); opacity: 0; }
        100% { transform: translate(-50%, -50%) scale(1.75); opacity: 0; }
      }
      .pt-3d-pin {
        position: absolute;
        z-index: 14;
        transform: translate(-50%, -50%);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 9px 4px 7px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.86);
        border: 1px solid rgba(56, 189, 248, 0.7);
        color: #f8fafc;
        font-size: 0.68rem;
        font-weight: 700;
        cursor: pointer;
        backdrop-filter: blur(6px);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
        transition: opacity 0.2s ease, transform 0.15s ease;
        user-select: none;
      }
      .pt-3d-pin:hover {
        transform: translate(-50%, -50%) scale(1.06);
        border-color: #34d399;
      }
      .pt-3d-pin-dot {
        position: relative;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #38bdf8;
        flex-shrink: 0;
      }
      .pt-3d-pin-dot::after {
        content: "";
        position: absolute;
        top: 50%;
        left: 50%;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 1.5px solid #38bdf8;
        animation: ptPulseRing 1.9s infinite ease-out;
      }
      .pt-live-pill {
        position: absolute;
        top: 12px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 16;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        justify-content: center;
        gap: 9px;
        padding: 6px 13px;
        border-radius: 999px;
        background: rgba(10, 15, 28, 0.84);
        border: 1px solid rgba(148, 163, 184, 0.3);
        color: #f1f5f9;
        font-size: 0.71rem;
        font-weight: 600;
        backdrop-filter: blur(10px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
        pointer-events: none;
        white-space: nowrap;
      }
      .pt-live-pill span strong {
        color: #38bdf8;
        font-variant-numeric: tabular-nums;
      }
      
      /* Expanded Companion App Tabs & Rich Telemetry Cards */
      .pt-app-tabbar {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 2px;
        padding: 4px 5px;
        background: #0f172a;
        border-top: 1px solid rgba(148, 163, 184, 0.25);
        margin-top: auto;
      }
      .pt-app-tab {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        padding: 4px 2px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: #94a3b8;
        font-size: 0.52rem;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .pt-app-tab.is-active {
        background: rgba(16, 185, 129, 0.22);
        color: #34d399;
      }
      .pt-app-tab-icon {
        font-size: 0.78rem;
        line-height: 1;
      }
      .pt-app-scroll {
        flex: 1;
        overflow-y: auto;
        padding: 6px 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .pt-app-kpi-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
      }
      .pt-app-kpi-card {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 4px 6px;
        color: #0f172a;
      }
      .pt-app-kpi-label {
        font-size: 0.5rem;
        font-weight: 800;
        letter-spacing: 0.03em;
        color: #64748b;
        text-transform: uppercase;
      }
      .pt-app-kpi-val {
        font-size: 0.78rem;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }
      .pt-app-relay-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 3px;
      }
      .pt-app-relay-chip {
        font-size: 0.52rem;
        font-weight: 800;
        padding: 2px 5px;
        border-radius: 999px;
        background: #e2e8f0;
        color: #475569;
      }
      .pt-app-relay-chip.is-on {
        background: #dcfce7;
        color: #15803d;
        border: 1px solid #86efac;
      }
      .pt-app-relay-chip.is-river.is-on {
        background: #e0f2fe;
        color: #0369a1;
        border: 1px solid #7dd3fc;
      }
      .pt-ctrl-drawer.is-demo-docked {
        z-index: 23;
        box-shadow: 0 18px 44px rgba(16, 185, 129, 0.28), 0 0 0 1px rgba(52, 211, 153, 0.45);
      }

      /* Horizontal Row of Tactile Pushbuttons with Labels Underneath */
      .pt-tactile-row {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 4px;
        align-items: start;
        padding-top: 2px;
      }
      .pt-tactile-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }
      .pt-tactile-row .pt-tactile-btn {
        position: relative;
        width: 34px;
        height: 34px;
        transition: box-shadow 0.16s ease, border-color 0.16s ease, transform 0.08s ease;
      }
      .pt-tactile-row .pt-tactile-btn::after {
        content: "";
        position: absolute;
        top: 50%;
        left: 50%;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        background: rgba(148, 163, 184, 0.28);
        transition: background 0.16s ease, box-shadow 0.16s ease;
      }
      .pt-tactile-row .pt-tactile-btn.is-on {
        box-shadow: 0 0 0 2px #22c55e, 0 0 12px rgba(34, 197, 94, 0.65), inset 0 2px 4px rgba(255, 255, 255, 0.16);
      }
      .pt-tactile-row .pt-tactile-btn.is-on::after {
        background: #4ade80;
        box-shadow: 0 0 8px #22c55e;
      }
      .pt-tactile-row .pt-tactile-btn[data-actuator="riverPump"].is-on {
        box-shadow: 0 0 0 2px #38bdf8, 0 0 12px rgba(56, 189, 248, 0.7), inset 0 2px 4px rgba(255, 255, 255, 0.16);
      }
      .pt-tactile-row .pt-tactile-btn[data-actuator="riverPump"].is-on::after {
        background: #38bdf8;
        box-shadow: 0 0 8px #0284c7;
      }
      .pt-tactile-sub-label {
        font-size: 0.56rem;
        font-weight: 800;
        letter-spacing: 0.03em;
        padding: 2px 4px;
        width: 100%;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .pt-specs-modal {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) scale(0.96);
        z-index: 32;
        width: min(540px, calc(100% - 28px));
        max-height: calc(100% - 40px);
        overflow-y: auto;
        background: rgba(10, 15, 28, 0.96);
        border: 1px solid rgba(56, 189, 248, 0.45);
        border-radius: 18px;
        padding: 18px 20px;
        color: #f1f5f9;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(16px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .pt-specs-modal.is-open {
        opacity: 1;
        pointer-events: auto;
        transform: translate(-50%, -50%) scale(1);
      }
      @media (max-width: 820px) {
        .pt-window-header {
          flex-wrap: wrap;
          gap: 6px;
          padding: 8px 10px !important;
        }
        .pt-hud-sub {
          display: none !important;
        }
        .pt-live-pill {
          top: 8px;
          font-size: 0.63rem;
          padding: 5px 10px;
          gap: 6px;
          max-width: calc(100% - 20px);
          white-space: normal;
        }
        #ptTurboSidebar {
          width: min(280px, calc(100% - 24px)) !important;
          top: 46px !important;
        }
        .pt-ctrl-drawer {
          width: min(300px, calc(100% - 24px)) !important;
          left: 12px !important;
          top: 46px !important;
        }
        .pt-phone-drawer {
          right: 12px !important;
          top: 46px !important;
          transform: scale(0.92);
          transform-origin: top right;
        }
        #ptFloatingPhoneBtn {
          bottom: 42px !important;
          right: 12px !important;
          padding: 7px 11px !important;
          font-size: 0.72rem !important;
        }
        .pt-3d-pin {
          font-size: 0.62rem;
          padding: 3px 7px;
        }
      }
    `;
    document.head.appendChild(styleTag);
  }

  const backdrop = document.createElement("div");
  backdrop.className = "planttech-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "PLANT-TECH Smart Greenhouse 3D Pop-Up View");
  backdrop.innerHTML = `
    <div class="planttech-window">
      <!-- Clean Top Header -->
      <div class="pt-window-header">
        <div class="pt-window-title-group" style="display:flex; align-items:center; gap:10px;">
          <button type="button" class="pt-hud-btn is-active" id="ptMenuToggleBtn">&#9776; Setting</button>
          <span class="pt-hud-dot"></span>
          <span class="pt-hud-name">PLANT-TECH Digital Twin</span>
          <span class="pt-hud-sub">&bull; 4.0m &times; 2.0m Smart Greenhouse</span>
        </div>
        <div class="pt-window-actions">
          <button type="button" class="pt-hud-btn" id="ptRunDemoBtn" style="border-color: rgba(52, 211, 153, 0.55); background: rgba(16, 185, 129, 0.18);">Run Live Demo</button>
          <button type="button" class="pt-hud-btn" id="ptSpecsBtn" title="Hardware & Thesis Specs">&#9432; Specs</button>
          <button type="button" class="pt-hud-btn pt-hud-close" id="ptCloseModalBtn">&times;</button>
        </div>
      </div>

      <div class="pt-canvas-stage" id="ptCanvasStage">
        <!-- Live Telemetry Status Pill (Top-Center) -->
        <div class="pt-live-pill" id="ptLivePill">
          <span>&#127777; <strong id="ptPillTemp">30.8&deg;C</strong></span>
          <span>&#128167; <strong id="ptPillHum">70%</strong></span>
          <span>&#127793; <strong id="ptPillSoil">48%</strong></span>
          <span>&#128688; Tank <strong id="ptPillTank">86%</strong></span>
          <span>&#128267; <strong id="ptPillBat">88%</strong></span>
          <span id="ptPillActuators" style="color:#34d399; font-weight:700;">BALANCED</span>
        </div>

        <!-- Guided Live Demo Narration Banner -->
        <div id="ptDemoBanner" style="display:none; position:absolute; top:48px; left:50%; transform:translateX(-50%); z-index:20; max-width:min(540px, 88%); padding:10px 16px; border-radius:12px; background:rgba(15, 23, 42, 0.92); border:1px solid rgba(52, 211, 153, 0.55); color:#f8fafc; backdrop-filter:blur(10px); box-shadow:0 12px 30px rgba(0,0,0,0.45); font-size:0.81rem; line-height:1.42; text-align:center;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:3px;">
            <span id="ptDemoStepTag" style="font-size:0.68rem; font-weight:800; letter-spacing:0.06em; text-transform:uppercase; color:#34d399;">LIVE DEMO &bull; STEP 1/5</span>
            <button type="button" id="ptStopDemoBtn" style="background:none; border:none; color:#94a3b8; font-size:0.75rem; font-weight:700; cursor:pointer; padding:0;">Stop &times;</button>
          </div>
          <div id="ptDemoStepText">Initializing closed-loop IoT demonstration...</div>
        </div>

        <!-- 3D Floating Hotspot Pins -->
        <div id="ptPinLayer" style="position:absolute; inset:0; pointer-events:none; z-index:14;">
          <button type="button" class="pt-3d-pin" id="ptPinControlBox" style="pointer-events:auto;"><span class="pt-3d-pin-dot"></span>Control Box</button>
          <button type="button" class="pt-3d-pin" id="ptPinSolar" style="pointer-events:auto;"><span class="pt-3d-pin-dot"></span>Solar &amp; MPPT</button>
          <button type="button" class="pt-3d-pin" id="ptPinFan" style="pointer-events:auto;"><span class="pt-3d-pin-dot"></span>Exhaust Fan</button>
          <button type="button" class="pt-3d-pin" id="ptPinFogger" style="pointer-events:auto;"><span class="pt-3d-pin-dot"></span>Fogger</button>
          <button type="button" class="pt-3d-pin" id="ptPinSensors" style="pointer-events:auto;"><span class="pt-3d-pin-dot"></span>DHT22 / LDR</button>
          <button type="button" class="pt-3d-pin" id="ptPinRiver" style="pointer-events:auto;"><span class="pt-3d-pin-dot"></span>River Intake</button>
        </div>

        <!-- X-Ray Wiring Legend Badge -->
        <div id="ptXrayLegend" style="display:none; position:absolute; bottom:46px; left:16px; z-index:15; padding:8px 12px; border-radius:10px; background:rgba(15, 23, 42, 0.88); border:1px solid rgba(56, 189, 248, 0.4); color:#e2e8f0; backdrop-filter:blur(8px); font-size:0.72rem; line-height:1.5;">
          <div style="font-weight:700; color:#f8fafc; margin-bottom:2px;">System Architecture Flow</div>
          <div><span style="color:#facc15;">&#9679;</span> Solar &rarr; MPPT &rarr; 12V Battery &rarr; Inverter</div>
          <div><span style="color:#38bdf8;">&#9679;</span> Sensor Telemetry (DHT22 / LDR / Soil / Ultrasonic)</div>
          <div><span style="color:#34d399;">&#9679;</span> Relay Control (Fan, Pump, Fogger, River Intake)</div>
        </div>

        <!-- Left-Side Collapsible "Plant Tech Setting" Drawer -->
        <aside id="ptTurboSidebar" style="position:absolute; top:12px; left:12px; bottom:42px; width:286px; max-width:calc(100% - 24px); z-index:21; background:rgba(10, 15, 28, 0.92); border:1px solid rgba(56, 189, 248, 0.35); border-radius:16px; backdrop-filter:blur(14px); color:#f1f5f9; padding:12px 13px; overflow-y:auto; box-shadow:0 18px 40px rgba(0,0,0,0.55); transition:transform 0.25s ease, opacity 0.25s ease; display:flex; flex-direction:column; gap:11px; font-size:0.76rem;">
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(148,163,184,0.2); padding-bottom:7px;">
            <span style="font-weight:800; letter-spacing:0.06em; text-transform:uppercase; color:#38bdf8; font-size:0.74rem;">&#9881; Plant Tech Setting</span>
            <button type="button" id="ptCloseSidebarBtn" style="background:none; border:none; color:#94a3b8; font-size:1.05rem; cursor:pointer; line-height:1;">&times;</button>
          </div>

          <!-- Section 1: Views & Hardware Inspection -->
          <div>
            <div style="font-size:0.67rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#94a3b8; margin-bottom:5px;">Views &amp; Hardware Inspection</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px;">
              <button type="button" class="pt-hud-btn" id="ptXrayBtn" style="width:100%; justify-content:center;">X-Ray Wiring</button>
              <button type="button" class="pt-hud-btn" id="ptInteriorViewBtn" style="width:100%; justify-content:center;">Enter Interior</button>
              <button type="button" class="pt-hud-btn" id="ptSolarBoxBtn" style="width:100%; justify-content:center;">Open Solar Box</button>
              <button type="button" class="pt-hud-btn" id="ptPcbBoxBtn" style="width:100%; justify-content:center;">Inspect PCB</button>
              <button type="button" class="pt-hud-btn" id="ptRiverViewBtn" style="width:100%; justify-content:center;">River Intake</button>
              <button type="button" class="pt-hud-btn" id="ptToggleDoorBtn" style="width:100%; justify-content:center;">Open Door</button>
              <button type="button" class="pt-hud-btn is-active" id="ptPinsToggleBtn" style="width:100%; justify-content:center;">3D Pins: On</button>
              <button type="button" class="pt-hud-btn" id="ptSoundBtn" style="width:100%; justify-content:center;">Sound: Off</button>
              <button type="button" class="pt-hud-btn" id="ptResetViewBtn" style="grid-column:span 2; width:100%; justify-content:center;">Reset Camera</button>
            </div>
          </div>

          <!-- Section 2: Environment & Sky Preset -->
          <div>
            <div style="font-size:0.67rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#94a3b8; margin-bottom:5px;">Environment &amp; Sky Preset</div>
            <div id="ptEnvBar" style="display:flex; flex-wrap:wrap; gap:4px;">
              <button type="button" class="pt-env-pill is-selected" data-env="default">Golden Hour</button>
              <button type="button" class="pt-env-pill" data-env="noon">Sunny Noon</button>
              <button type="button" class="pt-env-pill" data-env="hot">Hot 36&deg;C</button>
              <button type="button" class="pt-env-pill" data-env="dry">Dry Soil</button>
              <button type="button" class="pt-env-pill" data-env="night">Nighttime</button>
            </div>
          </div>

          <!-- Section 3: Greenhouse Crops -->
          <div>
            <div style="font-size:0.67rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#94a3b8; margin-bottom:5px;">Greenhouse Crop Species</div>
            <div id="ptCropBar" style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
              <button type="button" class="pt-env-pill is-selected" data-crop="lettuce">&#129388; Pechay / Lettuce</button>
              <button type="button" class="pt-env-pill" data-crop="kale">&#127807; Curly Kale</button>
              <button type="button" class="pt-env-pill" data-crop="tomato">&#127813; Cherry Tomato</button>
              <button type="button" class="pt-env-pill" data-crop="strawberry">&#127827; Strawberry</button>
              <button type="button" class="pt-env-pill" data-crop="carrot">&#129365; Root Carrots</button>
              <button type="button" class="pt-env-pill" data-crop="basil">&#127793; Sweet Basil</button>
            </div>
          </div>

          <!-- Section 4: Crop Growth Time-Lapse -->
          <div style="background:rgba(15,23,42,0.75); border:1px solid rgba(52,211,153,0.28); border-radius:10px; padding:8px 9px;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:4px;">
              <span style="font-weight:700; color:#34d399; font-size:0.71rem;">Growth Stage: <span id="ptGrowthLabel">Day 24 (Harvest Ready)</span></span>
              <button type="button" id="ptAutoGrowBtn" style="background:rgba(16,185,129,0.22); border:1px solid rgba(52,211,153,0.45); color:#6ee7b7; border-radius:6px; padding:2px 7px; font-size:0.66rem; font-weight:700; cursor:pointer;">Auto-Grow</button>
            </div>
            <input type="range" id="ptGrowthSlider" min="1" max="30" value="24" style="width:100%; accent-color:#10b981; cursor:pointer;" />
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:5px;">
              <span style="color:#94a3b8; font-size:0.68rem;">Harvested Crates: <strong id="ptHarvestCount" style="color:#f8fafc;">0</strong></span>
              <button type="button" id="ptHarvestBtn" style="background:#059669; border:none; color:#fff; border-radius:6px; padding:3px 9px; font-size:0.68rem; font-weight:700; cursor:pointer;">Harvest Crop</button>
            </div>
          </div>

          <!-- Section 5: Engineering Fault & River Refill Tests -->
          <div>
            <div style="font-size:0.67rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#f59e0b; margin-bottom:5px;">&#9888; Engineering Stress &amp; Refill Tests</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
              <button type="button" class="pt-env-pill" id="ptFaultLowBatBtn" style="border-color:rgba(245,158,11,0.45);">Low Battery 22%</button>
              <button type="button" class="pt-env-pill" id="ptFaultLowWaterBtn" style="border-color:rgba(56,189,248,0.55); color:#7dd3fc;">Drain Tank &lt;20%</button>
              <button type="button" class="pt-env-pill" id="ptFaultResetBtn" style="grid-column:span 2; text-align:center;">Restore Normal Power &amp; Tank</button>
            </div>
          </div>

          <!-- 1-Click Master Reset All -->
          <button type="button" class="pt-hud-btn" id="ptResetAllBtn" style="width:100%; justify-content:center; border-color:rgba(248,113,113,0.45); background:rgba(239,68,68,0.14); color:#fecaca; margin-top:2px;">&#8634; Reset All System States</button>
        </aside>

        <!-- Engineering Specs & Thesis Recognition Modal -->
        <div class="pt-specs-modal" id="ptSpecsModal" role="dialog" aria-label="PLANT-TECH System Architecture & Recognition">
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(148,163,184,0.22); padding-bottom:10px; margin-bottom:12px;">
            <div>
              <div style="font-size:0.68rem; font-weight:800; letter-spacing:0.07em; text-transform:uppercase; color:#34d399;">Capstone Design Project &bull; Computer Engineering</div>
              <div style="font-size:1.02rem; font-weight:800; color:#f8fafc;">PLANT-TECH Automated Smart Greenhouse</div>
            </div>
            <button type="button" id="ptCloseSpecsBtn" style="background:none; border:none; color:#94a3b8; font-size:1.35rem; cursor:pointer; line-height:1;">&times;</button>
          </div>
          <div style="display:inline-block; padding:5px 10px; border-radius:8px; background:rgba(16,185,129,0.16); border:1px solid rgba(52,211,153,0.4); color:#6ee7b7; font-size:0.74rem; font-weight:700; margin-bottom:12px;">
            &#127942; Best Design Project Award &bull; Pamantasan ng Lungsod ng San Pablo
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:0.76rem; line-height:1.48;">
            <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(56,189,248,0.25); border-radius:10px; padding:10px;">
              <div style="font-weight:800; color:#38bdf8; margin-bottom:4px;">Embedded Control &amp; Telemetry</div>
              <ul style="margin:0; padding-left:16px; color:#cbd5e1;">
                <li>Arduino / ESP32 Closed-Loop MCU</li>
                <li>20&times;4 I2C LCD + Tactile Threshold UI</li>
                <li>SIM800L GSM Quad-Band SMS Alerts</li>
                <li>Auto / Manual Hardware Toggle Switch</li>
              </ul>
            </div>
            <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(52,211,153,0.25); border-radius:10px; padding:10px;">
              <div style="font-weight:800; color:#34d399; margin-bottom:4px;">Sensors &amp; Actuators</div>
              <ul style="margin:0; padding-left:16px; color:#cbd5e1;">
                <li>Dual DHT22, Soil Moisture &amp; LDR Array</li>
                <li>Ultrasonic Tank Sensor (&lt;20% / &gt;90%)</li>
                <li>Mountain River Intake &amp; Irrigation Pumps</li>
                <li>Exhaust Fan, Fogger &amp; Grow Lamps</li>
              </ul>
            </div>
            <div style="grid-column:span 2; background:rgba(15,23,42,0.8); border:1px solid rgba(250,204,21,0.25); border-radius:10px; padding:10px;">
              <div style="font-weight:800; color:#facc15; margin-bottom:4px;">Off-Grid Solar &amp; Highland Water Architecture</div>
              <div style="color:#cbd5e1;">Monocrystalline PV Panel &rarr; 30A MPPT Solar Charge Controller &rarr; 12V 100Ah LiFePO4 Battery &rarr; Pure Sine Wave Inverter, paired with an automated mountain river intake pump governed by ultrasonic reservoir level hysteresis.</div>
            </div>
          </div>
        </div>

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

          <!-- Horizontal Row of Round Tactile Actuator Buttons with Labels Below -->
          <div class="pt-manual-bank">
            <div class="pt-manual-bank-title">
              <span>Actuator Controls</span>
              <span id="ptActuatorModeTag">AUTO DRIVEN</span>
            </div>
            <div class="pt-tactile-row">
              <div class="pt-tactile-col">
                <button type="button" class="pt-tactile-btn" id="ptActLightsBtn" data-actuator="lights" aria-label="Toggle Lights"></button>
                <span class="pt-placard-label pt-tactile-sub-label">LIGHTS</span>
              </div>
              <div class="pt-tactile-col">
                <button type="button" class="pt-tactile-btn" id="ptActFanBtn" data-actuator="fan" aria-label="Toggle Fan"></button>
                <span class="pt-placard-label pt-tactile-sub-label">FAN</span>
              </div>
              <div class="pt-tactile-col">
                <button type="button" class="pt-tactile-btn" id="ptActPumpBtn" data-actuator="pump" aria-label="Toggle Water Pump"></button>
                <span class="pt-placard-label pt-tactile-sub-label">PUMP</span>
              </div>
              <div class="pt-tactile-col">
                <button type="button" class="pt-tactile-btn" id="ptActHumidifierBtn" data-actuator="humidifier" aria-label="Toggle Fogger"></button>
                <span class="pt-placard-label pt-tactile-sub-label">FOGGER</span>
              </div>
              <div class="pt-tactile-col">
                <button type="button" class="pt-tactile-btn" id="ptActRiverPumpBtn" data-actuator="riverPump" aria-label="Toggle River Pump"></button>
                <span class="pt-placard-label pt-tactile-sub-label">RIVER</span>
              </div>
            </div>
          </div>

          <p class="pt-ctrl-hint" id="ptCtrlHint">
            Use <strong>&#9776; Setting</strong> to test <strong>Drain Tank &lt;20%</strong> or tap <strong>Mobile Phone</strong>
          </p>
        </aside>

        <!-- Floating Mobile Phone Icon on Stage (Bottom-Right) -->
        <button type="button" id="ptFloatingPhoneBtn" title="Open Plant Tech Mobile Phone" style="position:absolute; bottom:46px; right:18px; z-index:18; display:flex; align-items:center; gap:9px; padding:9px 14px; border-radius:16px; background:rgba(15, 23, 42, 0.9); border:1px solid rgba(52, 211, 153, 0.55); color:#f8fafc; backdrop-filter:blur(10px); box-shadow:0 12px 26px rgba(0,0,0,0.45); cursor:pointer; font-size:0.78rem; font-weight:700;">
          <span style="display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; border-radius:8px; background:linear-gradient(135deg, #10b981, #059669); font-size:1rem;">&#128241;</span>
          <span>Mobile Phone</span>
        </button>

        <!-- Interactive Smartphone & Plant Tech Companion App Overlay (Right) -->
        <aside class="pt-phone-drawer" id="ptPhoneDrawer" aria-label="Plant Tech Mobile App">
          <div class="pt-phone-notch"><span class="pt-phone-camera"></span></div>
          <div class="pt-phone-screen">
            <div class="pt-phone-statusbar">
              <span id="ptPhoneClock">22:05</span>
              <span>GSM &bull; 4G</span>
              <button type="button" class="pt-phone-close-x" id="ptClosePhoneBtn" title="Close Phone">&times;</button>
            </div>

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

              <p class="pt-launcher-hint">Tap <strong>Plant Tech</strong> to test the River Pump &amp; Ultrasonic Tank Sensor</p>
            </div>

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
          Click the Control Box &bull; Use <strong>&#9776; Setting</strong> &bull; Tap <strong>Mobile Phone</strong>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const windowEl = backdrop.querySelector(".planttech-window");
  const stage = backdrop.querySelector("#ptCanvasStage");
  const runDemoBtn = backdrop.querySelector("#ptRunDemoBtn");
  const menuToggleBtn = backdrop.querySelector("#ptMenuToggleBtn");
  const turboSidebar = backdrop.querySelector("#ptTurboSidebar");
  const closeSidebarBtn = backdrop.querySelector("#ptCloseSidebarBtn");
  const specsBtn = backdrop.querySelector("#ptSpecsBtn");
  const specsModal = backdrop.querySelector("#ptSpecsModal");
  const closeSpecsBtn = backdrop.querySelector("#ptCloseSpecsBtn");

  const pillTemp = backdrop.querySelector("#ptPillTemp");
  const pillHum = backdrop.querySelector("#ptPillHum");
  const pillSoil = backdrop.querySelector("#ptPillSoil");
  const pillTank = backdrop.querySelector("#ptPillTank");
  const pillBat = backdrop.querySelector("#ptPillBat");
  const pillActuators = backdrop.querySelector("#ptPillActuators");

  const pinLayer = backdrop.querySelector("#ptPinLayer");
  const pinControlBox = backdrop.querySelector("#ptPinControlBox");
  const pinSolar = backdrop.querySelector("#ptPinSolar");
  const pinFan = backdrop.querySelector("#ptPinFan");
  const pinFogger = backdrop.querySelector("#ptPinFogger");
  const pinSensors = backdrop.querySelector("#ptPinSensors");
  const pinRiver = backdrop.querySelector("#ptPinRiver");
  const pinsToggleBtn = backdrop.querySelector("#ptPinsToggleBtn");

  const xrayBtn = backdrop.querySelector("#ptXrayBtn");
  const solarBoxBtn = backdrop.querySelector("#ptSolarBoxBtn");
  const pcbBoxBtn = backdrop.querySelector("#ptPcbBoxBtn");
  const riverViewBtn = backdrop.querySelector("#ptRiverViewBtn");
  const soundBtn = backdrop.querySelector("#ptSoundBtn");
  const demoBanner = backdrop.querySelector("#ptDemoBanner");
  const demoStepTag = backdrop.querySelector("#ptDemoStepTag");
  const demoStepText = backdrop.querySelector("#ptDemoStepText");
  const stopDemoBtn = backdrop.querySelector("#ptStopDemoBtn");
  const xrayLegend = backdrop.querySelector("#ptXrayLegend");

  const floatingPhoneBtn = backdrop.querySelector("#ptFloatingPhoneBtn");
  const interiorViewBtn = backdrop.querySelector("#ptInteriorViewBtn");
  const toggleDoorBtn = backdrop.querySelector("#ptToggleDoorBtn");
  const resetBtn = backdrop.querySelector("#ptResetViewBtn");
  const resetAllBtn = backdrop.querySelector("#ptResetAllBtn");
  const closeBtn = backdrop.querySelector("#ptCloseModalBtn");

  const envBar = backdrop.querySelector("#ptEnvBar");
  const cropBar = backdrop.querySelector("#ptCropBar");
  const growthSlider = backdrop.querySelector("#ptGrowthSlider");
  const growthLabel = backdrop.querySelector("#ptGrowthLabel");
  const autoGrowBtn = backdrop.querySelector("#ptAutoGrowBtn");
  const harvestBtn = backdrop.querySelector("#ptHarvestBtn");
  const harvestCountEl = backdrop.querySelector("#ptHarvestCount");

  const faultLowBatBtn = backdrop.querySelector("#ptFaultLowBatBtn");
  const faultLowWaterBtn = backdrop.querySelector("#ptFaultLowWaterBtn");
  const faultResetBtn = backdrop.querySelector("#ptFaultResetBtn");

  const hotspotCard = backdrop.querySelector("#ptHotspotCard");
  const hotspotTitle = backdrop.querySelector("#ptHotspotTitle");
  const hotspotDesc = backdrop.querySelector("#ptHotspotDesc");
  const hotspotClose = backdrop.querySelector("#ptHotspotClose");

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
    humidifier: backdrop.querySelector("#ptActHumidifierBtn"),
    riverPump: backdrop.querySelector("#ptActRiverPumpBtn")
  };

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

  [ctrlDrawer, phoneDrawer, turboSidebar, hotspotCard, demoBanner, xrayLegend, floatingPhoneBtn, specsModal].forEach((el) => {
    ["pointerdown", "pointermove", "pointerup", "click", "wheel", "touchstart", "touchmove"].forEach((evtName) => {
      el.addEventListener(evtName, (e) => {
        e.stopPropagation();
      });
    });
  });

  // =========================================================
  // Left-Aligned Collapsible "Plant Tech Setting" Drawer & Specs Modal
  // =========================================================
  let sidebarOpen = true;
  function setSidebarOpen(open) {
    sidebarOpen = open;
    turboSidebar.style.transform = sidebarOpen ? "translateX(0)" : "translateX(-110%)";
    turboSidebar.style.opacity = sidebarOpen ? "1" : "0";
    turboSidebar.style.pointerEvents = sidebarOpen ? "auto" : "none";
    menuToggleBtn.classList.toggle("is-active", sidebarOpen);
    if (sidebarOpen && window.innerWidth <= 820) {
      closeControlPanel();
      togglePhoneDrawer(false);
    }
  }

  menuToggleBtn.addEventListener("click", () => {
    playClickSound(660);
    setSidebarOpen(!sidebarOpen);
  });
  closeSidebarBtn.addEventListener("click", () => setSidebarOpen(false));

  specsBtn.addEventListener("click", () => {
    playClickSound(720);
    specsModal.classList.toggle("is-open");
    specsBtn.classList.toggle("is-active", specsModal.classList.contains("is-open"));
  });
  closeSpecsBtn.addEventListener("click", () => {
    specsModal.classList.remove("is-open");
    specsBtn.classList.remove("is-active");
  });

  // =========================================================
  // Procedural Web Audio Soundscape Engine (Environment + Every Component)
  // =========================================================
  let soundEnabled = false;
  let audioCtx = null;
  let soundEngine = null;
  let lastSonarPingStep = -1;
  let lastCricketTime = 0;
  let prevRelaySnapshot = {
    lights: false,
    fan: false,
    pump: false,
    humidifier: false,
    riverPump: false
  };

  function createLoopingNoiseBuffer(ctx, durationSec = 3.0, color = "pink") {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lastBrown = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (color === "white") {
        data[i] = white * 0.45;
      } else if (color === "brown") {
        lastBrown = (lastBrown + 0.02 * white) / 1.02;
        data[i] = lastBrown * 2.6;
      } else {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  function initSoundEngine() {
    if (soundEngine) return;
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    if (!audioCtx) audioCtx = new AudioContextCtor();

    const masterGain = audioCtx.createGain();
    masterGain.gain.value = soundEnabled ? 0.85 : 0.0;
    masterGain.connect(audioCtx.destination);

    const pinkNoise = createLoopingNoiseBuffer(audioCtx, 4.0, "pink");
    const brownNoise = createLoopingNoiseBuffer(audioCtx, 4.0, "brown");
    const whiteNoise = createLoopingNoiseBuffer(audioCtx, 3.0, "white");

    const makeNoiseLoop = (buffer, filterType, freq, q = 1.0) => {
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = audioCtx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = audioCtx.createGain();
      gain.gain.value = 0.0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start();
      return { src, filter, gain };
    };

    const makeToneLoop = (type, freq, filterFreq = 400) => {
      const osc = audioCtx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = filterFreq;
      const gain = audioCtx.createGain();
      gain.gain.value = 0.0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      osc.start();
      return { osc, filter, gain };
    };

    // Environment Loops
    const windNoise = makeNoiseLoop(pinkNoise, "bandpass", 340, 0.8);
    const riverNoise = makeNoiseLoop(brownNoise, "bandpass", 520, 0.65);
    const riverSparkle = makeNoiseLoop(pinkNoise, "highpass", 1800, 0.7);

    // Component Loops
    const fanAir = makeNoiseLoop(pinkNoise, "bandpass", 440, 1.1);
    const fanMotor = makeToneLoop("sawtooth", 76, 220);

    const sprinklerSpray = makeNoiseLoop(whiteNoise, "bandpass", 2600, 0.9);
    const irrigationPumpHum = makeToneLoop("triangle", 118, 280);

    const foggerMist = makeNoiseLoop(whiteNoise, "highpass", 4200, 1.4);
    const foggerPiezo = makeToneLoop("sine", 2150, 3000);

    const riverPumpRumble = makeToneLoop("sawtooth", 62, 165);
    const riverPipeFlow = makeNoiseLoop(brownNoise, "lowpass", 380, 1.2);

    const inverterHum = makeToneLoop("sine", 120, 240);

    soundEngine = {
      masterGain,
      windNoise,
      riverNoise,
      riverSparkle,
      fanAir,
      fanMotor,
      sprinklerSpray,
      irrigationPumpHum,
      foggerMist,
      foggerPiezo,
      riverPumpRumble,
      riverPipeFlow,
      inverterHum
    };
  }

  function ensureAudioContext() {
    initSoundEngine();
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function setSoundEnabled(enabled) {
    soundEnabled = Boolean(enabled);
    soundBtn.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
    soundBtn.classList.toggle("is-active", soundEnabled);
    if (soundEnabled) {
      ensureAudioContext();
      if (soundEngine && audioCtx) {
        soundEngine.masterGain.gain.setTargetAtTime(0.85, audioCtx.currentTime, 0.08);
      }
    } else if (soundEngine && audioCtx) {
      soundEngine.masterGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.06);
    }
  }

  function playClickSound(freq = 680) {
    if (!soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !soundEngine) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(soundEngine.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  function playRelayClick(turningOn = true) {
    if (!soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !soundEngine) return;
    const now = audioCtx.currentTime;
    // Crisp electromagnetic relay snap (two rapid transient clicks)
    [0, 0.018].forEach((offset, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "square";
      const baseF = turningOn ? (idx === 0 ? 1150 : 1680) : (idx === 0 ? 980 : 720);
      osc.frequency.setValueAtTime(baseF, now + offset);
      osc.frequency.exponentialRampToValueAtTime(140, now + offset + 0.016);
      gain.gain.setValueAtTime(0.095, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.018);
      osc.connect(gain);
      gain.connect(soundEngine.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.02);
    });
  }

  function playSonarPing() {
    if (!soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !soundEngine) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1950, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.06);
    gain.gain.setValueAtTime(0.018, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
    osc.connect(gain);
    gain.connect(soundEngine.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playNightCricket() {
    if (!soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !soundEngine) return;
    const now = audioCtx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t0 = now + i * 0.055;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(4250 + (i % 2) * 140, t0);
      gain.gain.setValueAtTime(0.014, t0);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.04);
      osc.connect(gain);
      gain.connect(soundEngine.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.045);
    }
  }

  function playSmsChime() {
    if (!soundEnabled) return;
    ensureAudioContext();
    if (!audioCtx || !soundEngine) return;
    const now = audioCtx.currentTime;
    [880, 1174.66].forEach((noteFreq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      const t0 = now + idx * 0.11;
      osc.frequency.setValueAtTime(noteFreq, t0);
      gain.gain.setValueAtTime(0.07, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(soundEngine.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.25);
    });
  }

  function updateSoundscape(tSec, active, fanSpeed, camDistToRiver, solarBoxIsOpen, isNight) {
    if (!soundEnabled || !audioCtx || !soundEngine) return;
    const now = audioCtx.currentTime;

    // Trigger relay click whenever any actuator changes state
    Object.keys(prevRelaySnapshot).forEach((k) => {
      const cur = Boolean(active[k]);
      if (cur !== prevRelaySnapshot[k]) {
        playRelayClick(cur);
        prevRelaySnapshot[k] = cur;
      }
    });

    // 1. Environment: Highland breeze & rustling grass
    const gust = 0.5 + 0.5 * Math.sin(tSec * 0.55) * Math.cos(tSec * 0.23);
    const windBase = systemState.envPreset === "hot" ? 0.036 : isNight ? 0.022 : 0.028;
    soundEngine.windNoise.gain.gain.setTargetAtTime(windBase + gust * 0.024, now, 0.15);
    soundEngine.windNoise.filter.frequency.setTargetAtTime(280 + gust * 190, now, 0.15);

    // 2. Environment: Mountain river stream (louder when camera moves near rear river)
    const riverProximity = Math.max(0.22, Math.min(1.0, 1.35 - camDistToRiver / 16.0));
    soundEngine.riverNoise.gain.gain.setTargetAtTime(0.045 * riverProximity, now, 0.15);
    soundEngine.riverSparkle.gain.gain.setTargetAtTime(0.02 * riverProximity, now, 0.15);

    // 3. Nighttime crickets
    if (isNight && tSec - lastCricketTime > 2.6) {
      lastCricketTime = tSec;
      playNightCricket();
    }

    // 4. Exhaust Fan (scales smoothly with rotor speed)
    const fanNorm = Math.max(0, Math.min(1, (fanSpeed - 0.015) / 0.32));
    soundEngine.fanAir.gain.gain.setTargetAtTime(fanNorm * 0.085, now, 0.1);
    soundEngine.fanAir.filter.frequency.setTargetAtTime(320 + fanNorm * 280, now, 0.1);
    soundEngine.fanMotor.gain.gain.setTargetAtTime(fanNorm * 0.038, now, 0.1);
    soundEngine.fanMotor.osc.frequency.setTargetAtTime(52 + fanNorm * 34, now, 0.1);

    // 5. Irrigation Water Pump & 12 Sprinklers
    soundEngine.sprinklerSpray.gain.gain.setTargetAtTime(active.pump ? 0.055 : 0.0, now, 0.08);
    soundEngine.irrigationPumpHum.gain.gain.setTargetAtTime(active.pump ? 0.035 : 0.0, now, 0.08);

    // 6. Ultrasonic Fogger Mist & Piezo Transducer
    soundEngine.foggerMist.gain.gain.setTargetAtTime(active.humidifier ? 0.048 : 0.0, now, 0.08);
    soundEngine.foggerPiezo.gain.gain.setTargetAtTime(active.humidifier ? 0.012 : 0.0, now, 0.08);

    // 7. Mountain River Intake Pump & Uphill Pipeline
    soundEngine.riverPumpRumble.gain.gain.setTargetAtTime(active.riverPump ? 0.052 : 0.0, now, 0.1);
    soundEngine.riverPipeFlow.gain.gain.setTargetAtTime(active.riverPump ? 0.065 : 0.0, now, 0.1);

    // 8. Solar Power Cabinet Inverter Hum (audible when solar box is open)
    soundEngine.inverterHum.gain.gain.setTargetAtTime(solarBoxIsOpen ? 0.022 : 0.004, now, 0.12);
  }

  soundBtn.addEventListener("click", () => {
    setSoundEnabled(!soundEnabled);
    if (soundEnabled) playClickSound(820);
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

        cImg.data[idx] = Math.round(44 + n1 * 38 + n2 * 14);
        cImg.data[idx + 1] = Math.round(88 + n1 * 56 + blade * 18);
        cImg.data[idx + 2] = Math.round(34 + n1 * 22 + n2 * 8);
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

  function createMountainTexture() {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const elev = 1.0 - y / size;
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const ridge = fbm2D(x * 0.05, y * 0.07, 4);
        const crag = hash2D(x * 0.9, y * 0.9);

        let r, g, b;
        if (elev + ridge * 0.22 > 0.78) {
          r = 165 + ridge * 45 + crag * 15;
          g = 178 + ridge * 42 + crag * 15;
          b = 192 + ridge * 38 + crag * 15;
        } else if (elev + ridge * 0.18 > 0.44) {
          r = 68 + ridge * 42 + crag * 14;
          g = 86 + ridge * 44 + crag * 14;
          b = 84 + ridge * 36 + crag * 14;
        } else {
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

  function createRiverWaterTexture() {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const ripple = Math.sin((x / size) * Math.PI * 10 + Math.sin((y / size) * Math.PI * 6) * 1.4) * 0.5 + 0.5;
        const foam = valueNoise2D(x * 0.08, y * 0.14);
        const highlight = ripple * 0.55 + foam * 0.45;
        img.data[idx] = Math.round(14 + highlight * 52);
        img.data[idx + 1] = Math.round(115 + highlight * 95);
        img.data[idx + 2] = Math.round(185 + highlight * 65);
        img.data[idx + 3] = 240;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 2);
    return tex;
  }

  // =========================================================
  // 6 Crop Species Profiles, Telemetry History & Hardware State
  // =========================================================
  const cropProfiles = {
    lettuce: {
      name: "Pechay / Lettuce",
      category: "Leafy Green",
      thresholds: { temp: 29.0, humidity: 75, moisture: 55, light: 50, tankMin: 20, tankMax: 90 },
      note: "Leafy greens prefer cool 24–29°C air & steady 55%+ soil moisture."
    },
    kale: {
      name: "Curly Kale",
      category: "Leafy Green",
      thresholds: { temp: 27.5, humidity: 72, moisture: 58, light: 55, tankMin: 20, tankMax: 90 },
      note: "Nutrient-dense leafy crop thriving in crisp 22–27.5°C air."
    },
    tomato: {
      name: "Cherry Tomatoes",
      category: "Fruiting Vine",
      thresholds: { temp: 31.0, humidity: 68, moisture: 45, light: 65, tankMin: 20, tankMax: 90 },
      note: "Fruiting vines thrive in warmer 26–31°C light with moderate moisture."
    },
    strawberry: {
      name: "Strawberries",
      category: "Berry Crop",
      thresholds: { temp: 26.5, humidity: 78, moisture: 60, light: 55, tankMin: 20, tankMax: 90 },
      note: "Cool-climate berries need crisp 21–26.5°C air & high 78% fogger humidity."
    },
    carrot: {
      name: "Root Carrots",
      category: "Root Crop",
      thresholds: { temp: 27.0, humidity: 70, moisture: 52, light: 60, tankMin: 20, tankMax: 90 },
      note: "Root crops develop sweet orange taproots in loose, evenly moist soil."
    },
    basil: {
      name: "Sweet Basil",
      category: "Culinary Herb",
      thresholds: { temp: 30.5, humidity: 68, moisture: 50, light: 65, tankMin: 20, tankMax: 90 },
      note: "Aromatic herb thriving in warm 25–30.5°C temperatures & bright light."
    }
  };

  const systemState = {
    cropType: "lettuce",
    growthDay: 24,
    autoGrow: false,
    harvestCount: 0,
    envPreset: "default",
    mode: "AUTO",
    gsmStatus: "OK",
    gsmSignal: 1,
    tankLevel: 86,
    lowBatteryFault: false,
    sensors: {
      temp: 30.8,
      humidity: 70,
      moisture: 48,
      light: 99
    },
    thresholds: {
      temp: 29.0,
      humidity: 75,
      moisture: 55,
      light: 50,
      tankMin: 20,
      tankMax: 90
    },
    draftThresholds: {
      temp: 29.0,
      humidity: 75,
      moisture: 55,
      light: 50,
      tankMin: 20,
      tankMax: 90
    },
    power: {
      pvWatts: 162,
      batVolts: 13.4,
      batSoc: 88
    },
    history: {
      timestamps: ["-11s", "-10s", "-9s", "-8s", "-7s", "-6s", "-5s", "-4s", "-3s", "-2s", "-1s", "Now"],
      temp: [30.2, 30.5, 30.8, 31.1, 30.9, 30.6, 30.4, 30.2, 30.5, 30.8, 30.7, 30.5],
      moisture: [52, 51, 50, 49, 48, 51, 54, 56, 55, 53, 51, 49],
      humidity: [68, 69, 70, 72, 74, 75, 74, 73, 72, 71, 70, 71],
      light: [98, 99, 99, 98, 97, 98, 99, 99, 98, 99, 99, 99],
      batSoc: [86, 86, 87, 87, 87, 88, 88, 88, 88, 88, 88, 88],
      tank: [88, 88, 87, 87, 86, 86, 86, 86, 86, 86, 86, 86]
    },
    lcdPage: 0,
    savedFlashUntil: 0,
    manualActuators: {
      lights: false,
      fan: false,
      pump: false,
      humidifier: false,
      riverPump: false
    },
    appScreen: "launcher",
    smsHistory: [
      {
        time: "System Boot",
        text: "PLANT-TECH GSM Module initialized (Sig: 1, Status: OK). Ultrasonic tank sensor & mountain river intake pump online."
      }
    ]
  };

  const lcdPages = [
    { key: "main", title: "LIVE TELEMETRY" },
    { key: "temp", title: "TEMP THRESHOLD", unit: "*C", step: 0.5, min: 15, max: 45 },
    { key: "humidity", title: "HUMIDITY SET", unit: "%", step: 1, min: 30, max: 95 },
    { key: "moisture", title: "MOISTURE SET", unit: "%", step: 1, min: 15, max: 90 },
    { key: "light", title: "LIGHT SET", unit: "%", step: 1, min: 10, max: 95 },
    { key: "tankMin", title: "TANK REFILL TRIG", unit: "%", step: 2, min: 10, max: 45 }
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

  const autoRelayState = {
    lights: false,
    fan: false,
    pump: false,
    humidifier: false,
    riverPump: false
  };

  let prevRiverPumpState = false;

  function getActiveActuators() {
    if (systemState.mode === "MANUAL") {
      if (systemState.manualActuators.riverPump && systemState.tankLevel >= 96) {
        systemState.manualActuators.riverPump = false;
        triggerIncomingSms(
          `ULTRASONIC OVERFLOW STOP: Reservoir reached ${Math.round(systemState.tankLevel)}%. Manual River Intake Pump automatically turned OFF.`
        );
      }
      return { ...systemState.manualActuators };
    }

    if (systemState.sensors.light < systemState.thresholds.light - 2) autoRelayState.lights = true;
    else if (systemState.sensors.light > systemState.thresholds.light + 3) autoRelayState.lights = false;

    if (systemState.sensors.temp > systemState.thresholds.temp + 0.3) autoRelayState.fan = true;
    else if (systemState.sensors.temp < systemState.thresholds.temp - 0.8) autoRelayState.fan = false;

    const refillTrigger = systemState.thresholds.tankMin;
    const cutoffTarget = systemState.thresholds.tankMax;
    if (systemState.tankLevel < refillTrigger) {
      autoRelayState.riverPump = true;
    } else if (systemState.tankLevel > cutoffTarget) {
      autoRelayState.riverPump = false;
    }

    if (systemState.tankLevel < 15) {
      autoRelayState.pump = false;
    } else if (systemState.sensors.moisture < systemState.thresholds.moisture - 2) {
      autoRelayState.pump = true;
    } else if (systemState.sensors.moisture > systemState.thresholds.moisture + 4) {
      autoRelayState.pump = false;
    }

    if (systemState.sensors.humidity < systemState.thresholds.humidity - 2) autoRelayState.humidifier = true;
    else if (systemState.sensors.humidity > systemState.thresholds.humidity + 3) autoRelayState.humidifier = false;

    return { ...autoRelayState };
  }

  function syncLiveTelemetryPill() {
    pillTemp.textContent = `${systemState.sensors.temp.toFixed(1)}°C`;
    pillHum.textContent = `${Math.round(systemState.sensors.humidity)}%`;
    pillSoil.textContent = `${Math.round(systemState.sensors.moisture)}%`;
    pillTank.textContent = `${Math.round(systemState.tankLevel)}%`;
    pillBat.textContent = `${Math.round(systemState.power.batSoc)}%`;

    const active = getActiveActuators();
    const running = [];
    if (active.riverPump) running.push("RIVER PUMP");
    if (active.fan) running.push("FAN");
    if (active.pump) running.push("IRRIGATION");
    if (active.humidifier) running.push("FOGGER");
    if (active.lights) running.push("LIGHTS");

    if (running.length > 0) {
      pillActuators.textContent = `ACTIVE: ${running.join(" + ")}`;
      pillActuators.style.color = active.riverPump ? "#38bdf8" : "#34d399";
    } else {
      pillActuators.textContent = "BALANCED";
      pillActuators.style.color = "#94a3b8";
    }
  }

  let smsHideTimer = null;
  function triggerIncomingSms(text) {
    const timeStamp = formatTimeString(true);
    systemState.smsHistory.unshift({ time: timeStamp, text });
    msgBadgeCountEl.textContent = String(systemState.smsHistory.length);

    smsBannerBodyEl.textContent = text;
    smsBannerEl.classList.add("is-shown");
    playSmsChime();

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
    playClickSound(isManual ? 540 : 760);

    if (isManual) {
      ctrlHintEl.innerHTML = `<strong>MANUAL MODE:</strong> Tap the buttons above to test <strong>LIGHTS</strong>, <strong>FAN</strong>, <strong>PUMP</strong>, <strong>FOGGER</strong>, or <strong>RIVER</strong>`;
    } else {
      ctrlHintEl.innerHTML = `<strong>AUTO MODE:</strong> Ultrasonic sensor triggers River Pump at &lt;${systemState.thresholds.tankMin}% &amp; stops at &gt;${systemState.thresholds.tankMax}%`;
    }
    syncAllInterfaces();
  }

  function syncActuatorButtonsUi() {
    const active = getActiveActuators();
    Object.keys(actuatorButtons).forEach((key) => {
      if (actuatorButtons[key]) {
        actuatorButtons[key].classList.toggle("is-on", Boolean(active[key]));
      }
    });
    actuatorModeTag.textContent = systemState.mode === "MANUAL" ? "MANUAL OVERRIDE" : "AUTO DRIVEN";
  }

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
    lcd3dCtx.font = "bold 18px monospace";
    lines.forEach((line, idx) => {
      lcd3dCtx.fillText(line, 12, 36 + idx * 32);
    });
    lcd3dTexture.needsUpdate = true;
  }

  function renderLcdDisplay() {
    const page = lcdPages[systemState.lcdPage];
    const nowMs = Date.now();
    const isSavedFlash = nowMs < systemState.savedFlashUntil;
    const active = getActiveActuators();

    let rowsHtml = "";
    let plainLines = [];

    if (page.key === "main") {
      const timeStr = formatTimeString(true);
      const modeStr = systemState.mode === "AUTO" ? "A/M:AUTO" : "A/M:MAN ";
      const line1 = `${timeStr}  ${modeStr}`;
      const line2 = active.riverPump
        ? `REFILLING TANK:${Math.round(systemState.tankLevel)}%`
        : `TNK:${Math.round(systemState.tankLevel)}%  BAT:${Math.round(systemState.power.batSoc)}%`;
      const line3 = `T:${systemState.sensors.temp.toFixed(2)}*C H:${Math.round(systemState.sensors.humidity)}%`;
      const line4 = `M:${Math.round(systemState.sensors.moisture)}%     L:${Math.round(systemState.sensors.light)}%`;

      plainLines = [line1, line2, line3, line4];
      rowsHtml = `
        <div class="pt-lcd-row"><span>${timeStr}</span><span>${modeStr}</span></div>
        <div class="pt-lcd-row"><span>${active.riverPump ? "RIVER PUMP:ON" : "TNK:" + Math.round(systemState.tankLevel) + "%"}</span><span>${active.riverPump ? "TNK:" + Math.round(systemState.tankLevel) + "%" : "BAT:" + Math.round(systemState.power.batSoc) + "%"}</span></div>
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
        <div class="pt-lcd-row"><span>${line1}</span><span>[${systemState.lcdPage}/5]</span></div>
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
  // Render Mobile App Screens (With Ultrasonic Tank Level & River Pump Manual Test)
  // =========================================================
  function buildAppTelemetryStripHtml() {
    const isManual = systemState.mode === "MANUAL";
    const active = getActiveActuators();
    return `
      <div class="pt-app-telemetry-strip">
        <div class="pt-app-gsm-row">
          <span>Tank: ${Math.round(systemState.tankLevel)}% ${active.riverPump ? "(Refilling)" : ""}</span>
          <span class="pt-sig-bar">
            <span>GSM:${systemState.gsmStatus}</span>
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

  function renderTelemetryChartSvg() {
    const w = 204;
    const h = 76;
    const pad = 7;

    const mapSeries = (arr, minVal, maxVal) =>
      arr
        .map((val, idx) => {
          const x = pad + (idx / Math.max(1, arr.length - 1)) * (w - pad * 2);
          const norm = Math.max(0, Math.min(1, (val - minVal) / (maxVal - minVal)));
          const y = h - pad - norm * (h - pad * 2);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

    const tempPts = mapSeries(systemState.history.temp, 18, 40);
    const moistPts = mapSeries(systemState.history.moisture, 15, 90);
    const humPts = mapSeries(systemState.history.humidity, 25, 98);
    const tankPts = mapSeries(systemState.history.tank, 0, 100);

    return `
      <svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" style="background:#0f172a; border-radius:8px; border:1px solid #334155; flex-shrink:0;">
        <line x1="${pad}" y1="${h * 0.33}" x2="${w - pad}" y2="${h * 0.33}" stroke="#1e293b" stroke-dasharray="2 3" />
        <line x1="${pad}" y1="${h * 0.66}" x2="${w - pad}" y2="${h * 0.66}" stroke="#1e293b" stroke-dasharray="2 3" />
        <polyline fill="none" stroke="#f97316" stroke-width="2" points="${tempPts}" />
        <polyline fill="none" stroke="#38bdf8" stroke-width="2" points="${moistPts}" />
        <polyline fill="none" stroke="#34d399" stroke-width="1.6" points="${humPts}" />
        <polyline fill="none" stroke="#c084fc" stroke-width="1.8" points="${tankPts}" />
      </svg>
    `;
  }

  function buildAppBottomTabsHtml() {
    const tabs = [
      { id: "monitoring", icon: "&#128202;", label: "Monitor" },
      { id: "analytics", icon: "&#128200;", label: "Hub" },
      { id: "control", icon: "&#9881;", label: "Limits" },
      { id: "manual", icon: "&#127899;", label: "Manual" },
      { id: "messages", icon: "&#128172;", label: "SMS" }
    ];
    return `
      <div class="pt-app-tabbar">
        ${tabs
          .map(
            (t) => `
          <button type="button" class="pt-app-tab ${systemState.appScreen === t.id ? "is-active" : ""}" data-app-tab="${t.id}">
            <span class="pt-app-tab-icon">${t.icon}</span>
            <span>${t.label}</span>
          </button>
        `
          )
          .join("")}
      </div>
    `;
  }

  function downloadTelemetryCsv() {
    const active = getActiveActuators();
    const rows = [
      ["Sample", "Crop_Species", "Growth_Day", "Temp_C", "Humidity_Pct", "Soil_Moisture_Pct", "Light_Pct", "Ultrasonic_Tank_Pct", "River_Pump", "Battery_SoC_Pct"]
    ];
    const len = systemState.history.temp.length;
    for (let i = 0; i < len; i++) {
      rows.push([
        systemState.history.timestamps[i] || `T-${len - i}`,
        cropProfiles[systemState.cropType].name,
        systemState.growthDay,
        systemState.history.temp[i].toFixed(2),
        systemState.history.humidity[i].toFixed(1),
        systemState.history.moisture[i].toFixed(1),
        Math.round(systemState.history.light[i] ?? systemState.sensors.light),
        Math.round(systemState.history.tank[i] ?? systemState.tankLevel),
        active.riverPump ? "ON" : "OFF",
        Math.round(systemState.history.batSoc[i] ?? systemState.power.batSoc)
      ]);
    }
    const csvContent = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `plant-tech-telemetry-${systemState.cropType}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    playClickSound(840);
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
        <div class="pt-app-home" style="gap:6px; padding-top:6px;">
          <img src="${LOGO_PATH}" alt="Plant Tech Emblem" class="pt-app-home-logo" style="width:94px; height:94px; border-radius:50%; object-fit:cover;" />
          <div class="pt-app-home-sub">${cropProfiles[systemState.cropType].name} &bull; Day ${systemState.growthDay} &bull; Tank ${Math.round(systemState.tankLevel)}%</div>
          <button type="button" class="pt-app-menu-btn" data-app-goto="analytics">Live Telemetry Hub</button>
          <button type="button" class="pt-app-menu-btn" data-app-goto="monitoring">Sensor Readouts</button>
          <button type="button" class="pt-app-menu-btn" data-app-goto="control">Threshold Limits</button>
          <button type="button" class="pt-app-menu-btn" data-app-goto="manual">Manual Relays &amp; SMS</button>
        </div>
      `;
      appBodyEl.querySelectorAll("[data-app-goto]").forEach((btn) => {
        btn.addEventListener("click", () => {
          playClickSound(640);
          systemState.appScreen = btn.dataset.appGoto;
          renderMobileApp();
        });
      });
      return;
    }

    appNavBtn.textContent = "Menu";

    if (systemState.appScreen === "messages") {
      appHeaderTitleEl.textContent = "GSM Messages";
      appBodyEl.innerHTML = `
        <div class="pt-sms-thread" style="flex:1; overflow-y:auto;">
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
        ${buildAppBottomTabsHtml()}
      `;
    } else if (systemState.appScreen === "analytics") {
      const active = getActiveActuators();
      const profile = cropProfiles[systemState.cropType];
      appHeaderTitleEl.textContent = "Telemetry Hub";
      appBodyEl.innerHTML = `
        ${buildAppTelemetryStripHtml()}
        <div class="pt-app-scroll">
          ${renderTelemetryChartSvg()}
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:2px 6px; font-size:0.58rem; font-weight:800;">
            <span style="color:#f97316;">&#9679; Temp: ${systemState.sensors.temp.toFixed(1)}&deg;C</span>
            <span style="color:#38bdf8;">&#9679; Soil: ${Math.round(systemState.sensors.moisture)}%</span>
            <span style="color:#10b981;">&#9679; Hum: ${Math.round(systemState.sensors.humidity)}%</span>
            <span style="color:#9333ea;">&#9679; Tank: ${Math.round(systemState.tankLevel)}%</span>
          </div>

          <div class="pt-app-kpi-grid">
            <div class="pt-app-kpi-card">
              <div class="pt-app-kpi-label">Solar PV / Bat</div>
              <div class="pt-app-kpi-val" style="color:#0284c7;">+${Math.round(systemState.power.pvWatts)}W &bull; ${Math.round(systemState.power.batSoc)}%</div>
            </div>
            <div class="pt-app-kpi-card">
              <div class="pt-app-kpi-label">LDR / Crop</div>
              <div class="pt-app-kpi-val" style="color:#059669;">${Math.round(systemState.sensors.light)}% &bull; D${systemState.growthDay}</div>
            </div>
          </div>

          <div style="background:#f1f5f9; border-radius:8px; padding:5px 7px; color:#0f172a; font-size:0.58rem; line-height:1.38;">
            <div style="font-weight:800; margin-bottom:3px; color:#334155;">ACTIVE RELAYS &amp; ACTUATORS</div>
            <div class="pt-app-relay-chips">
              <span class="pt-app-relay-chip is-river ${active.riverPump ? "is-on" : ""}">River ${active.riverPump ? "ON" : "OFF"}</span>
              <span class="pt-app-relay-chip ${active.pump ? "is-on" : ""}">Pump ${active.pump ? "ON" : "OFF"}</span>
              <span class="pt-app-relay-chip ${active.fan ? "is-on" : ""}">Fan ${active.fan ? "ON" : "OFF"}</span>
              <span class="pt-app-relay-chip ${active.humidifier ? "is-on" : ""}">Fogger ${active.humidifier ? "ON" : "OFF"}</span>
              <span class="pt-app-relay-chip ${active.lights ? "is-on" : ""}">Lights ${active.lights ? "ON" : "OFF"}</span>
            </div>
            <div style="margin-top:4px; color:#475569;"><strong>${profile.name}:</strong> Target ${profile.thresholds.temp}&deg;C &bull; Tank &lt;${systemState.thresholds.tankMin}%/&gt;${systemState.thresholds.tankMax}%</div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
            <button type="button" id="ptHubSendSmsBtn" style="padding:5px 6px; border:none; border-radius:7px; background:#059669; color:#fff; font-weight:700; font-size:0.6rem; cursor:pointer;">&#128233; GSM SMS</button>
            <button type="button" id="ptExportCsvBtn" style="padding:5px 6px; border:none; border-radius:7px; background:#0284c7; color:#fff; font-weight:700; font-size:0.6rem; cursor:pointer;">&#11015; Export CSV</button>
          </div>
        </div>
        ${buildAppBottomTabsHtml()}
      `;
      const exportBtn = appBodyEl.querySelector("#ptExportCsvBtn");
      if (exportBtn) {
        exportBtn.addEventListener("click", downloadTelemetryCsv);
      }
      const hubSmsBtn = appBodyEl.querySelector("#ptHubSendSmsBtn");
      if (hubSmsBtn) {
        hubSmsBtn.addEventListener("click", () => {
          const act = getActiveActuators();
          triggerIncomingSms(
            `PLANT-TECH [${profile.name}] (${systemState.mode}): Temp ${systemState.sensors.temp.toFixed(1)}°C, Hum ${Math.round(systemState.sensors.humidity)}%, Soil ${Math.round(systemState.sensors.moisture)}%, Tank ${Math.round(systemState.tankLevel)}%, Bat ${Math.round(systemState.power.batSoc)}%. River:${act.riverPump ? "ON" : "OFF"}, Pump:${act.pump ? "ON" : "OFF"}, Fan:${act.fan ? "ON" : "OFF"}, Fogger:${act.humidifier ? "ON" : "OFF"}.`
          );
        });
      }
    } else if (systemState.appScreen === "monitoring") {
      const active = getActiveActuators();
      appHeaderTitleEl.textContent = "Monitoring";
      appBodyEl.innerHTML = `
        ${buildAppTelemetryStripHtml()}
        <div class="pt-app-scroll">
          <div class="pt-app-sensor-item" style="padding:4px 8px;">
            <div class="pt-app-big-num" style="font-size:1.08rem;">${systemState.sensors.temp.toFixed(1)}<span class="pt-app-big-unit">*C</span></div>
            <div class="pt-app-sensor-caption">TEMPERATURE (SET ${systemState.thresholds.temp.toFixed(1)}*C)</div>
          </div>
          <div class="pt-app-sensor-item" style="padding:4px 8px;">
            <div class="pt-app-big-num" style="font-size:1.08rem;">${Math.round(systemState.sensors.humidity)}<span class="pt-app-big-unit">%</span></div>
            <div class="pt-app-sensor-caption">HUMIDITY (SET ${Math.round(systemState.thresholds.humidity)}%)</div>
          </div>
          <div class="pt-app-sensor-item" style="padding:4px 8px;">
            <div class="pt-app-big-num" style="font-size:1.08rem;">${Math.round(systemState.sensors.moisture)}<span class="pt-app-big-unit">%</span></div>
            <div class="pt-app-sensor-caption">SOIL MOISTURE (SET ${Math.round(systemState.thresholds.moisture)}%)</div>
          </div>
          <div class="pt-app-sensor-item" style="padding:4px 8px;">
            <div class="pt-app-big-num" style="font-size:1.08rem; color:#d97706;">${Math.round(systemState.sensors.light)}<span class="pt-app-big-unit">%</span></div>
            <div class="pt-app-sensor-caption">LDR LIGHT &bull; PV +${Math.round(systemState.power.pvWatts)}W</div>
          </div>
          <div class="pt-app-sensor-item" style="padding:4px 8px; border-color:rgba(2,132,199,0.45);">
            <div class="pt-app-big-num" style="font-size:1.08rem; color:#0284c7;">${Math.round(systemState.tankLevel)}<span class="pt-app-big-unit">%</span></div>
            <div class="pt-app-sensor-caption">ULTRASONIC TANK (${active.riverPump ? "RIVER PUMP ON" : "OK"})</div>
          </div>
        </div>
        ${buildAppBottomTabsHtml()}
      `;
    } else if (systemState.appScreen === "control") {
      appHeaderTitleEl.textContent = "Threshold Limits";
      const rows = [
        { key: "temp", label: "TARGET TEMPERATURE", val: systemState.thresholds.temp.toFixed(1), unit: "*C" },
        { key: "humidity", label: "TARGET HUMIDITY", val: Math.round(systemState.thresholds.humidity), unit: "%" },
        { key: "moisture", label: "TARGET MOISTURE", val: Math.round(systemState.thresholds.moisture), unit: "%" },
        { key: "tankMin", label: "RIVER PUMP START (<)", val: Math.round(systemState.thresholds.tankMin), unit: "%" },
        { key: "tankMax", label: "ULTRASONIC STOP (>)", val: Math.round(systemState.thresholds.tankMax), unit: "%" }
      ];
      appBodyEl.innerHTML = `
        ${buildAppTelemetryStripHtml()}
        <div class="pt-app-scroll">
          ${rows
            .map(
              (r) => `
            <div class="pt-app-sensor-item" style="padding:3px 7px;">
              <div class="pt-app-value-row">
                <button type="button" class="pt-app-step-btn" data-th-key="${r.key}" data-th-dir="-1">&minus;</button>
                <div class="pt-app-big-num" style="font-size:1.02rem;">${r.val}<span class="pt-app-big-unit">${r.unit}</span></div>
                <button type="button" class="pt-app-step-btn" data-th-key="${r.key}" data-th-dir="1">+</button>
              </div>
              <div class="pt-app-sensor-caption">${r.label}</div>
            </div>
          `
            )
            .join("")}
        </div>
        ${buildAppBottomTabsHtml()}
      `;

      appBodyEl.querySelectorAll(".pt-app-step-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          playClickSound(600);
          const key = btn.dataset.thKey;
          const dir = Number(btn.dataset.thDir);
          const step = key === "temp" ? 0.5 : key === "tankMin" || key === "tankMax" ? 2 : 1;
          const min = key === "temp" ? 15 : key === "tankMax" ? 60 : 10;
          const max = key === "temp" ? 45 : key === "tankMin" ? 45 : 95;
          const next = Math.max(min, Math.min(max, +(systemState.thresholds[key] + dir * step).toFixed(1)));
          systemState.thresholds[key] = next;
          systemState.draftThresholds[key] = next;
          syncAllInterfaces();
        });
      });
    } else if (systemState.appScreen === "manual") {
      appHeaderTitleEl.textContent = "Manual Relays";
      const active = getActiveActuators();
      const items = [
        { key: "riverPump", name: "River Pump" },
        { key: "pump", name: "Water Pump" },
        { key: "fan", name: "Exhaust Fan" },
        { key: "lights", name: "Grow Lights" },
        { key: "humidifier", name: "Fogger" }
      ];
      appBodyEl.innerHTML = `
        ${buildAppTelemetryStripHtml()}
        <div class="pt-app-scroll">
          ${items
            .map(
              (item) => `
            <div class="pt-app-manual-row" style="padding:4px 8px;">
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
        ${buildAppBottomTabsHtml()}
      `;

      appBodyEl.querySelectorAll("[data-app-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          playClickSound(700);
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
            `PLANT-TECH [${cropProfiles[systemState.cropType].name}] (${systemState.mode}): ` +
            `Temp ${systemState.sensors.temp.toFixed(1)}°C, Hum ${Math.round(systemState.sensors.humidity)}%, ` +
            `Soil ${Math.round(systemState.sensors.moisture)}%, Tank ${Math.round(systemState.tankLevel)}%. ` +
            `RiverPump:${act.riverPump ? "ON" : "OFF"}, Pump:${act.pump ? "ON" : "OFF"}, Fan:${act.fan ? "ON" : "OFF"}, Fogger:${act.humidifier ? "ON" : "OFF"}.`;
          triggerIncomingSms(smsMsg);
        });
      }
    }

    appBodyEl.querySelectorAll("[data-app-tab]").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        playClickSound(640);
        systemState.appScreen = tabBtn.dataset.appTab;
        renderMobileApp();
      });
    });

    const innerModeSwitch = appBodyEl.querySelector("#ptAppInnerModeSwitch");
    if (innerModeSwitch) {
      innerModeSwitch.addEventListener("click", () => {
        setSystemMode(systemState.mode === "AUTO" ? "MANUAL" : "AUTO");
      });
    }
  }

  function syncAllInterfaces() {
    syncLiveTelemetryPill();
    renderLcdDisplay();
    if (phoneDrawerOpen) renderMobileApp();
  }

  launchAppBtn.addEventListener("click", () => {
    playClickSound(640);
    systemState.appScreen = "home";
    renderMobileApp();
  });

  launchMessagesBtn.addEventListener("click", () => {
    playClickSound(640);
    systemState.appScreen = "messages";
    renderMobileApp();
  });

  appNavBtn.addEventListener("click", () => {
    playClickSound(580);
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
  let initialPinchDist = null;

  // =========================================================
  // Atmospheric Sky Shader, Sculpted Mountains & Highland River Valley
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

        float sunAmt = max(dot(dir, normalize(sunDirection)), 0.0);
        col += sunColor * pow(sunAmt, 8.0) * 0.28;
        col += sunColor * pow(sunAmt, 160.0) * 0.95;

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

  const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x264631, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
  keyLight.position.set(-12, 14, -18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.camera.left = -14;
  keyLight.shadow.camera.right = 14;
  keyLight.shadow.camera.top = 14;
  keyLight.shadow.camera.bottom = -14;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
  rimLight.position.set(10, 7, 11);
  scene.add(rimLight);

  const interiorGrowLight = new THREE.PointLight(0xfde047, 1.6, 5.5);
  interiorGrowLight.position.set(0, 1.85, 0);
  scene.add(interiorGrowLight);

  // =========================================================
  // Undulating Highland Terrain, Rear Mountain River & Courtyard
  // =========================================================
  const sceneryGroup = new THREE.Group();
  scene.add(sceneryGroup);

  const RIVER_Z = -12.6;
  const RIVER_HALF_WIDTH = 2.25;

  function getRiverCenterZ(x) {
    return RIVER_Z + Math.sin(x * 0.14) * 1.15;
  }

  function getTerrainHeight(x, z) {
    const riverZ = getRiverCenterZ(x);
    const distToRiver = Math.abs(z - riverZ);
    if (distToRiver < RIVER_HALF_WIDTH + 1.4) {
      const t = Math.min(1, distToRiver / (RIVER_HALF_WIDTH + 1.4));
      const smooth = t * t * (3 - 2 * t);
      return -0.68 * (1 - smooth);
    }

    const distFromPad = Math.hypot(x * 0.85, z * 0.72);
    if (distFromPad < 4.5) return 0;
    const blend = Math.min(1, (distFromPad - 4.5) / 8.0);
    const rolling = (fbm2D(x * 0.08 + 11.3, z * 0.08 + 4.7, 3) - 0.45) * 2.4;
    return rolling * blend;
  }

  const grassTextures = createGrassTextures();
  const terrainGeo = new THREE.PlaneGeometry(150, 150, 110, 110);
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

  // Flowing Mountain River Ribbon behind the greenhouse
  const riverTex = createRiverWaterTexture();
  const riverGeo = new THREE.PlaneGeometry(92, RIVER_HALF_WIDTH * 2.15, 72, 8);
  riverGeo.rotateX(-Math.PI / 2);
  const rPos = riverGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const rx = rPos.getX(i);
    const rzLocal = rPos.getZ(i);
    rPos.setZ(i, rzLocal + Math.sin(rx * 0.14) * 1.15);
  }
  riverGeo.computeVertexNormals();

  const riverMat = new THREE.MeshStandardMaterial({
    map: riverTex,
    color: 0x38bdf8,
    roughness: 0.16,
    metalness: 0.35,
    transparent: true,
    opacity: 0.9
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.set(0, -0.26, RIVER_Z);
  riverMesh.receiveShadow = true;
  sceneryGroup.add(riverMesh);

  // Riverbank Boulders & Cobblestones
  const riverStoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  for (let sx = -18; sx <= 18; sx += 1.35) {
    [-1, 1].forEach((bankSign) => {
      const bz = getRiverCenterZ(sx) + bankSign * (RIVER_HALF_WIDTH + 0.25 + (hash2D(sx, bankSign) - 0.5) * 0.45);
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + hash2D(sx * 2, bankSign) * 0.22, 0), riverStoneMat);
      boulder.scale.set(1.35, 0.65, 1.15);
      boulder.position.set(sx, -0.18, bz);
      boulder.rotation.y = hash2D(bankSign, sx) * Math.PI;
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      sceneryGroup.add(boulder);
    });
  }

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

  // Sculpted Multi-Ridge Mountain Range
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

      const normY = (y + height * 0.5) / height;
      const angle = Math.atan2(z, x);
      const ridgeWave =
        Math.sin(angle * 5.0 + seedOffset) * 0.16 +
        Math.cos(angle * 9.0 - seedOffset * 1.4) * 0.09 +
        (fbm2D(Math.cos(angle) * 2.2 + seedOffset, normY * 3.5, 3) - 0.5) * 0.34;

      const taper = 1.0 - normY * 0.85;
      const disp = 1.0 + ridgeWave * (1.0 - normY * 0.55);
      x *= disp;
      z *= disp;

      const summitY = y + ridgeWave * height * 0.14 * normY - (1.0 - taper) * 0.15;
      pos.setXYZ(i, x, summitY, z);
      uv.setXY(i, (angle / (Math.PI * 2) + 0.5) * 3.0, normY);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mountainMat);
    mesh.position.y = height * 0.45;
    return mesh;
  }

  [
    { x: -32, z: -48, r: 24, h: 22, seed: 1.2 },
    { x: -4, z: -54, r: 28, h: 27, seed: 3.7 },
    { x: 26, z: -49, r: 25, h: 23, seed: 5.4 },
    { x: 50, z: -28, r: 22, h: 19, seed: 2.1 },
    { x: -52, z: -22, r: 23, h: 20, seed: 4.6 },
    { x: -46, z: 32, r: 24, h: 18, seed: 6.3 },
    { x: 46, z: 34, r: 25, h: 19, seed: 0.8 },
    { x: 4, z: 54, r: 28, h: 21, seed: 7.1 },
    { x: -20, z: -31, r: 15, h: 10.5, seed: 8.2 },
    { x: 12, z: -33, r: 16, h: 11.5, seed: 9.5 },
    { x: 32, z: -18, r: 14, h: 9.2, seed: 10.1 },
    { x: -31, z: 10, r: 15, h: 9.5, seed: 11.4 },
    { x: 29, z: 16, r: 14, h: 8.8, seed: 12.7 }
  ].forEach((m) => {
    const peak = createSculptedMountain(m.r, m.h, m.seed);
    peak.position.x = m.x;
    peak.position.z = m.z;
    sceneryGroup.add(peak);
  });

  // 1,400+ Instanced Wind-Swaying 3D Grass Blades (Avoiding River Channel)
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
  while (placedBlades < grassBladeCount && attempt < 6500) {
    attempt++;
    const gx = (hash2D(attempt * 1.7, 3.1) - 0.5) * 28;
    const gz = (hash2D(7.3, attempt * 2.3) - 0.5) * 28;

    if (gx > -2.1 && gx < 2.8 && gz > -2.8 && gz < 3.4) continue;
    if (Math.abs(gx) < 0.55 && gz >= 2.0 && gz <= 5.2) continue;
    if (Math.abs(gz - getRiverCenterZ(gx)) < RIVER_HALF_WIDTH + 0.65) continue;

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

  // Organic Multi-Canopy Highland Trees & Wooden Split-Rail Fence
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.92 });
  const canopyDeepMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.82 });
  const canopyMidMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.78 });
  const canopySunMat = new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.75 });

  function createOrganicTree(tx, tz, scale) {
    const tree = new THREE.Group();
    const groundY = getTerrainHeight(tx, tz);
    tree.position.set(tx, groundY, tz);
    tree.scale.setScalar(scale);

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

    [
      [0, 2.15, 0, 0.82, canopyMidMat],
      [-0.52, 1.82, 0.28, 0.64, canopyDeepMat],
      [0.54, 1.86, -0.22, 0.66, canopySunMat],
      [0.12, 1.85, 0.52, 0.62, canopyMidMat],
      [-0.18, 1.92, -0.48, 0.6, canopyDeepMat],
      [0.15, 2.48, 0.08, 0.55, canopySunMat]
    ].forEach(([cx, cy, cz, cr, mat]) => {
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
    [-3.4, -8.2, 1.18],
    [3.8, -8.6, 1.34],
    [-11.2, 7.2, 1.4],
    [10.8, -8.1, 1.42]
  ].forEach(([tx, tz, sc]) => createOrganicTree(tx, tz, sc));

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
  const backRailTop = new THREE.Mesh(new THREE.BoxGeometry(fenceB * 2, 0.045, 0.045), fenceWoodMat);
  backRailTop.position.set(0, 0.58, -fenceB);
  sceneryGroup.add(backRailTop);

  const leftRailTop = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, fenceB * 2), fenceWoodMat);
  leftRailTop.position.set(-fenceB, 0.58, 0);
  sceneryGroup.add(leftRailTop);

  const rightRailTop = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, fenceB * 2), fenceWoodMat);
  rightRailTop.position.set(fenceB, 0.58, 0);
  sceneryGroup.add(rightRailTop);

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

  // Translucent Blue Polycarbonate Panels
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
  // 3D Control Box with Hinged PCB Door
  // =========================================================
  const controlBoxGroup = new THREE.Group();
  controlBoxGroup.position.set(-0.67, 1.08, L / 2);
  greenhouseGroup.add(controlBoxGroup);

  const ctrlBoxMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.42, metalness: 0.15 });
  const cW = 0.44;
  const cH = 0.56;
  const cD = 0.16;

  const ctrlBack = new THREE.Mesh(new THREE.BoxGeometry(cW, cH, 0.018), ctrlBoxMat);
  ctrlBack.position.z = -cD / 2 + 0.009;
  controlBoxGroup.add(ctrlBack);

  const ctrlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.018, cH, cD), ctrlBoxMat);
  ctrlLeft.position.x = -cW / 2 + 0.009;
  controlBoxGroup.add(ctrlLeft);

  const ctrlRight = new THREE.Mesh(new THREE.BoxGeometry(0.018, cH, cD), ctrlBoxMat);
  ctrlRight.position.x = cW / 2 - 0.009;
  controlBoxGroup.add(ctrlRight);

  const ctrlTop = new THREE.Mesh(new THREE.BoxGeometry(cW, 0.018, cD), ctrlBoxMat);
  ctrlTop.position.y = cH / 2 - 0.009;
  controlBoxGroup.add(ctrlTop);

  const ctrlBottom = new THREE.Mesh(new THREE.BoxGeometry(cW, 0.018, cD), ctrlBoxMat);
  ctrlBottom.position.y = -cH / 2 + 0.009;
  controlBoxGroup.add(ctrlBottom);

  const mcuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.21, 0.014),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.3 })
  );
  mcuBoard.position.set(-0.09, 0.11, -0.052);
  controlBoxGroup.add(mcuBoard);

  const mcuChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.045, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
  );
  mcuChip.position.set(-0.09, 0.12, -0.042);
  controlBoxGroup.add(mcuChip);

  const gsmBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.095, 0.014),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
  );
  gsmBoard.position.set(0.09, 0.15, -0.052);
  controlBoxGroup.add(gsmBoard);

  const gsmAntenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.07, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
  );
  gsmAntenna.position.set(0.12, 0.21, -0.042);
  controlBoxGroup.add(gsmAntenna);

  const gsmLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const gsmNetLed = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), gsmLedMat);
  gsmNetLed.position.set(0.07, 0.13, -0.04);
  controlBoxGroup.add(gsmNetLed);

  const relayBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.13, 0.014),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 })
  );
  relayBoard.position.set(-0.02, -0.1, -0.052);
  controlBoxGroup.add(relayBoard);

  const relayCubeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
  const relayLedMaterials = {};
  ["lights", "fan", "pump", "humidifier", "riverPump"].forEach((actKey, idx) => {
    const rx = -0.12 + idx * 0.048;
    const relayCube = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.052, 0.032), relayCubeMat);
    relayCube.position.set(rx, -0.09, -0.032);
    controlBoxGroup.add(relayCube);

    const ledMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const ledDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), ledMat);
    ledDot.position.set(rx, -0.135, -0.038);
    controlBoxGroup.add(ledDot);
    relayLedMaterials[actKey] = ledMat;
  });

  const buckModule = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.06, 0.022),
    new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.4 })
  );
  buckModule.position.set(0.11, -0.01, -0.05);
  controlBoxGroup.add(buckModule);

  const pcbDoorPivot = new THREE.Group();
  pcbDoorPivot.position.set(-cW / 2 + 0.01, 0, cD / 2);
  controlBoxGroup.add(pcbDoorPivot);

  const ctrlGreenCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.48, 0.026),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 })
  );
  ctrlGreenCover.position.set(0.19, 0, 0.005);
  pcbDoorPivot.add(ctrlGreenCover);

  const screenBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.17, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  screenBezel.position.set(0.19, 0.095, 0.022);
  pcbDoorPivot.add(screenBezel);

  const screenMesh3d = new THREE.Mesh(
    new THREE.PlaneGeometry(0.23, 0.14),
    new THREE.MeshBasicMaterial({ map: lcd3dTexture })
  );
  screenMesh3d.position.set(0.19, 0.095, 0.031);
  pcbDoorPivot.add(screenMesh3d);

  const blackBtnMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.35 });
  [
    [0.1, -0.04],
    [0.1, -0.15],
    [0.28, -0.04],
    [0.28, -0.15]
  ].forEach(([bx, by]) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 14), blackBtnMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(bx, by, 0.025);
    pcbDoorPivot.add(cap);
  });

  const toggleLever3d = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.036, 10), chromeMat);
  toggleLever3d.position.set(0.19, -0.095, 0.034);
  toggleLever3d.rotation.x = -0.35;
  pcbDoorPivot.add(toggleLever3d);

  let pcbDoorOpen = false;
  let pcbDoorAngle = 0;

  function setPcbBoxState(openState) {
    pcbDoorOpen = openState;
    pcbBoxBtn.textContent = pcbDoorOpen ? "Close PCB" : "Inspect PCB";
    pcbBoxBtn.classList.toggle("is-active", pcbDoorOpen);
  }

  pcbBoxBtn.addEventListener("click", () => {
    playClickSound(660);
    const next = !pcbDoorOpen;
    setPcbBoxState(next);
    if (next) {
      showHotspotInfo(
        "Control Enclosure PCB Interior (MCU + 5-Channel Relay + SIM800L GSM)",
        "Inside: Arduino/ESP32 microcontroller (blue), SIM800L GSM SMS module (red), optocoupler relay bank (Lights, Fan, Irrigation Pump, Fogger, River Intake Pump), and 12V-to-5V buck converter.",
        new THREE.Vector3(-0.67, 1.08, L / 2),
        { theta: 0.25, phi: 1.45, radius: 1.85 }
      );
    }
  });

  btnLcd.addEventListener("click", () => {
    playClickSound(680);
    systemState.lcdPage = (systemState.lcdPage + 1) % lcdPages.length;
    const activePage = lcdPages[systemState.lcdPage];
    if (activePage.key !== "main") {
      systemState.draftThresholds[activePage.key] = systemState.thresholds[activePage.key];
      ctrlHintEl.innerHTML = `Setting <strong>${activePage.title}</strong> &bull; Press <strong>UP/DOWN</strong> then <strong>SET</strong>`;
    } else {
      ctrlHintEl.innerHTML = `Use <strong>&#9776; Setting</strong> to test <strong>Drain Tank &lt;20%</strong> or tap <strong>Mobile Phone</strong>`;
    }
    syncAllInterfaces();
  });

  btnUp.addEventListener("click", () => {
    playClickSound(740);
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      const next = Math.min(page.max, +(systemState.draftThresholds[page.key] + page.step).toFixed(2));
      systemState.draftThresholds[page.key] = next;
      syncAllInterfaces();
    }
  });

  btnDown.addEventListener("click", () => {
    playClickSound(600);
    const page = lcdPages[systemState.lcdPage];
    if (page.key !== "main") {
      const next = Math.max(page.min, +(systemState.draftThresholds[page.key] - page.step).toFixed(2));
      systemState.draftThresholds[page.key] = next;
      syncAllInterfaces();
    }
  });

  btnSet.addEventListener("click", () => {
    playClickSound(860);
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
    if (!btnEl) return;
    btnEl.addEventListener("click", () => {
      playClickSound(700);
      if (systemState.mode !== "MANUAL") {
        setSystemMode("MANUAL");
      }
      systemState.manualActuators[key] = !systemState.manualActuators[key];
      syncAllInterfaces();
    });
  });

  // =========================================================
  // 6 Greenhouse Crop Varieties + Growth Stages
  // =========================================================
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
  const kaleLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  const basilLeafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
  const tomatoRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.05 });
  const tomatoGreenMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.35 });
  const strawberryRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32 });
  const carrotOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 });
  const blossomWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  const stakeWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.25 });
  const goldProbeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 });
  const wireConduitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

  const cropClusters = [];
  const cropBedsContainer = new THREE.Group();
  greenhouseGroup.add(cropBedsContainer);

  function buildCropPlantMesh(type, idx, growthDay) {
    const plant = new THREE.Group();
    const maturity = Math.max(0.18, Math.min(1.15, growthDay / 26));
    const isRipe = growthDay >= 20;
    const hasFruit = growthDay >= 14;

    if (type === "lettuce") {
      for (let k = 0; k < 7; k++) {
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.082, 10, 8),
          (k + idx) % 2 === 0 ? leafMat : darkLeafMat
        );
        leaf.scale.set(1.15, 0.68, 1.15);
        const ang = (k / 7) * Math.PI * 2;
        const r = k < 5 ? 0.052 : 0.018;
        leaf.position.set(Math.cos(ang) * r, k < 5 ? 0.025 : 0.055, Math.sin(ang) * r);
        leaf.castShadow = true;
        plant.add(leaf);
      }
    } else if (type === "kale") {
      for (let k = 0; k < 8; k++) {
        const frond = new THREE.Mesh(new THREE.DodecahedronGeometry(0.068, 0), k % 2 === 0 ? kaleLeafMat : darkLeafMat);
        frond.scale.set(1.0, 1.35, 0.75);
        const ang = (k / 8) * Math.PI * 2;
        frond.position.set(Math.cos(ang) * 0.048, 0.05 + (k % 3) * 0.022, Math.sin(ang) * 0.048);
        frond.rotation.set(0.35, ang, 0);
        frond.castShadow = true;
        plant.add(frond);
      }
    } else if (type === "tomato") {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.56, 7), stakeWoodMat);
      stake.position.set(0.02, 0.28, 0);
      stake.castShadow = true;
      plant.add(stake);

      const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.5, 7), darkLeafMat);
      mainStem.position.set(0, 0.25, 0);
      plant.add(mainStem);

      for (let tier = 0; tier < 4; tier++) {
        const ty = 0.12 + tier * 0.1;
        const ang = tier * 1.65 + idx;
        const branch = new THREE.Mesh(new THREE.SphereGeometry(0.075 - tier * 0.008, 9, 7), darkLeafMat);
        branch.scale.set(1.3, 0.55, 1.1);
        branch.position.set(Math.cos(ang) * 0.055, ty, Math.sin(ang) * 0.055);
        branch.castShadow = true;
        plant.add(branch);

        if (hasFruit && tier >= 1) {
          const fruitMat = isRipe && tier <= 2 ? tomatoRedMat : tomatoGreenMat;
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), fruitMat);
          fruit.position.set(Math.cos(ang + 0.6) * 0.075, ty - 0.022, Math.sin(ang + 0.6) * 0.075);
          plant.add(fruit);
        }
      }
    } else if (type === "strawberry") {
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.SphereGeometry(0.068, 9, 7), darkLeafMat);
        frond.scale.set(1.2, 0.48, 1.1);
        frond.position.set(Math.cos(ang) * 0.06, 0.035 + (k % 2) * 0.015, Math.sin(ang) * 0.06);
        frond.castShadow = true;
        plant.add(frond);
      }

      if (hasFruit) {
        [0.4, 2.5, 4.4].forEach((bAng, bIdx) => {
          const berry = new THREE.Mesh(
            new THREE.ConeGeometry(0.018, 0.034, 10),
            isRipe ? strawberryRedMat : tomatoGreenMat
          );
          berry.rotation.x = Math.PI;
          berry.position.set(Math.cos(bAng) * 0.095, 0.022, Math.sin(bAng) * 0.095);
          plant.add(berry);

          if (bIdx === 0) {
            const flower = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.005, 8), blossomWhiteMat);
            flower.position.set(Math.cos(bAng + 1.1) * 0.085, 0.055, Math.sin(bAng + 1.1) * 0.085);
            plant.add(flower);
          }
        });
      }
    } else if (type === "carrot") {
      const rootCrown = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.075, 10), carrotOrangeMat);
      rootCrown.rotation.x = Math.PI;
      rootCrown.position.set(0, 0.015, 0);
      plant.add(rootCrown);

      for (let f = 0; f < 5; f++) {
        const ang = (f / 5) * Math.PI * 2;
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.14, 6), leafMat);
        plume.position.set(Math.cos(ang) * 0.022, 0.085, Math.sin(ang) * 0.022);
        plume.rotation.set(Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35);
        plume.castShadow = true;
        plant.add(plume);
      }
    } else if (type === "basil") {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.22, 7), darkLeafMat);
      stem.position.y = 0.11;
      plant.add(stem);

      for (let tier = 0; tier < 3; tier++) {
        const yPos = 0.06 + tier * 0.065;
        const rotOffset = tier * (Math.PI / 2);
        [-1, 1].forEach((side) => {
          const cupLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.048 - tier * 0.006, 9, 7), basilLeafMat);
          cupLeaf.scale.set(1.25, 0.38, 0.85);
          cupLeaf.position.set(Math.cos(rotOffset) * side * 0.045, yPos, Math.sin(rotOffset) * side * 0.045);
          cupLeaf.castShadow = true;
          plant.add(cupLeaf);
        });
      }
    }

    plant.userData.baseMaturity = maturity;
    plant.scale.setScalar(maturity);
    return plant;
  }

  function rebuildCrops(cropType) {
    while (cropBedsContainer.children.length > 0) {
      cropBedsContainer.remove(cropBedsContainer.children[0]);
    }
    cropClusters.length = 0;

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
          const plant = buildCropPlantMesh(cropType, idx, systemState.growthDay);
          plant.position.set(col, 0.36, row);
          bedGroup.add(plant);
          cropClusters.push(plant);
        });
      }

      cropBedsContainer.add(bedGroup);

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
      cropBedsContainer.add(probe);
    });
  }

  function updateGrowthStage(dayVal) {
    systemState.growthDay = Math.max(1, Math.min(30, Number(dayVal)));
    growthSlider.value = String(systemState.growthDay);
    let stageName = "Seedling";
    if (systemState.growthDay >= 24) stageName = "Harvest Ready";
    else if (systemState.growthDay >= 15) stageName = "Fruiting / Mature";
    else if (systemState.growthDay >= 8) stageName = "Vegetative";
    growthLabel.textContent = `Day ${systemState.growthDay} (${stageName})`;
    rebuildCrops(systemState.cropType);
  }

  growthSlider.addEventListener("input", () => {
    updateGrowthStage(growthSlider.value);
  });

  function setAutoGrowState(active) {
    systemState.autoGrow = active;
    autoGrowBtn.textContent = systemState.autoGrow ? "Growing..." : "Auto-Grow";
    autoGrowBtn.style.background = systemState.autoGrow ? "#10b981" : "rgba(16,185,129,0.22)";
    autoGrowBtn.style.color = systemState.autoGrow ? "#fff" : "#6ee7b7";
  }

  autoGrowBtn.addEventListener("click", () => {
    playClickSound(720);
    setAutoGrowState(!systemState.autoGrow);
  });

  harvestBtn.addEventListener("click", () => {
    playClickSound(860);
    systemState.harvestCount += 1;
    harvestCountEl.textContent = String(systemState.harvestCount);
    const harvestedName = cropProfiles[systemState.cropType].name;
    updateGrowthStage(2);
    triggerIncomingSms(`HARVEST LOGGED: Crate #${systemState.harvestCount} of ${harvestedName} harvested! New seedlings planted (Day 2).`);
  });

  rebuildCrops(systemState.cropType);

  function selectCropSpecies(cropKey, notify = true) {
    const profile = cropProfiles[cropKey];
    if (!profile) return;
    systemState.cropType = cropKey;

    cropBar.querySelectorAll(".pt-env-pill").forEach((pill) => {
      pill.classList.toggle("is-selected", pill.dataset.crop === cropKey);
    });

    Object.assign(systemState.thresholds, profile.thresholds);
    Object.assign(systemState.draftThresholds, profile.thresholds);

    rebuildCrops(cropKey);
    ctrlHintEl.innerHTML = `<strong>${profile.name} (${profile.category}):</strong> ${profile.note}`;
    syncAllInterfaces();

    if (notify) {
      triggerIncomingSms(
        `PLANT-TECH Crop Profile: ${profile.name} (${profile.category}) loaded — Target ${profile.thresholds.temp}°C, Hum ${profile.thresholds.humidity}%, Moisture ${profile.thresholds.moisture}%.`
      );
    }
  }

  cropBar.querySelectorAll(".pt-env-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      playClickSound(720);
      selectCropSpecies(pill.dataset.crop, true);
    });
  });

  addStrut(new THREE.Vector3(-0.96, 1.56, 0), new THREE.Vector3(-0.96, 1.56, L / 2 - 0.04), 0.014, wireConduitMat);
  addStrut(new THREE.Vector3(-0.96, 1.08, L / 2 - 0.04), new THREE.Vector3(-0.67, 1.08, L / 2 - 0.04), 0.014, wireConduitMat);

  // =========================================================
  // Real 3D Exhaust Fan + Animated Cooling Airflow Streamlines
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

  const airflowStreaks = [];
  const airMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.0 });
  for (let s = 0; s < 14; s++) {
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.24), airMat.clone());
    streak.userData = {
      phase: s / 14,
      laneX: ((s % 5) - 2) * 0.28,
      laneY: 1.05 + (s % 3) * 0.22
    };
    greenhouseGroup.add(streak);
    airflowStreaks.push(streak);
  }

  // =========================================================
  // Rear Irrigation Reservoir + Top Ultrasonic Level Sensor + River Intake Pump Station
  // =========================================================
  const irrigationGroup = new THREE.Group();
  greenhouseGroup.add(irrigationGroup);

  const tankMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.1,
    transparent: true,
    opacity: 0.65
  });
  const darkCapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const pumpZ = -L / 2 + 0.28;

  const tankBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.34), tankMat);
  tankBase.position.set(0, 0.45, pumpZ);
  tankBase.castShadow = true;
  irrigationGroup.add(tankBase);

  const tankWaterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.74, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.2 })
  );
  tankWaterMesh.position.set(0, 0.42, pumpZ);
  irrigationGroup.add(tankWaterMesh);

  const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.15, 20), darkCapMat);
  tankCap.position.set(0, 0.93, pumpZ);
  irrigationGroup.add(tankCap);

  // Ultrasonic Tank Level Sensor (JSN-SR04T) mounted on Reservoir Cap
  const ultrasonicUnit = new THREE.Group();
  ultrasonicUnit.position.set(0.05, 1.02, pumpZ);
  irrigationGroup.add(ultrasonicUnit);

  const usHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.042, 0.048),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  ultrasonicUnit.add(usHousing);

  [-0.018, 0.018].forEach((ux) => {
    const transducer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 12), chromeMat);
    transducer.position.set(ux, -0.024, 0);
    ultrasonicUnit.add(transducer);
  });

  const sonarPingRing = new THREE.Mesh(
    new THREE.RingGeometry(0.03, 0.048, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  sonarPingRing.rotation.x = Math.PI / 2;
  sonarPingRing.position.set(0, 0.84, pumpZ);
  irrigationGroup.add(sonarPingRing);

  // Mountain River Intake Pump House & Uphill Supply Pipeline (Far Behind Greenhouse)
  const riverIntakeGroup = new THREE.Group();
  greenhouseGroup.add(riverIntakeGroup);

  const riverPumpX = -0.35;
  const riverPumpZ = RIVER_Z + RIVER_HALF_WIDTH + 0.55;
  const riverPumpGroundY = getTerrainHeight(riverPumpX, riverPumpZ);

  const riverPumpPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.14, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 })
  );
  riverPumpPad.position.set(riverPumpX, riverPumpGroundY + 0.06, riverPumpZ);
  riverPumpPad.castShadow = true;
  riverPumpPad.receiveShadow = true;
  riverIntakeGroup.add(riverPumpPad);

  const riverPumpMotorMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35, metalness: 0.55 });
  const riverPumpMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 18), riverPumpMotorMat);
  riverPumpMotor.rotation.x = Math.PI / 2;
  riverPumpMotor.position.set(riverPumpX, riverPumpGroundY + 0.26, riverPumpZ);
  riverPumpMotor.castShadow = true;
  riverIntakeGroup.add(riverPumpMotor);

  const riverVolute = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 })
  );
  riverVolute.rotation.x = Math.PI / 2;
  riverVolute.position.set(riverPumpX, riverPumpGroundY + 0.26, riverPumpZ + 0.2);
  riverIntakeGroup.add(riverVolute);

  const riverPumpLedMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const riverPumpLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), riverPumpLedMat);
  riverPumpLed.position.set(riverPumpX, riverPumpGroundY + 0.42, riverPumpZ);
  riverIntakeGroup.add(riverPumpLed);

  const hdpePipeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x000000,
    roughness: 0.4,
    metalness: 0.25
  });

  const suctionCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(riverPumpX, riverPumpGroundY + 0.24, riverPumpZ - 0.17),
    new THREE.Vector3(riverPumpX, riverPumpGroundY + 0.12, riverPumpZ - 0.55),
    new THREE.Vector3(riverPumpX, -0.42, RIVER_Z + 0.65)
  ]);
  const suctionPipe = new THREE.Mesh(new THREE.TubeGeometry(suctionCurve, 16, 0.032, 10, false), hdpePipeMat);
  suctionPipe.castShadow = true;
  riverIntakeGroup.add(suctionPipe);

  const strainerBasket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.048, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.5 })
  );
  strainerBasket.position.set(riverPumpX, -0.44, RIVER_Z + 0.65);
  riverIntakeGroup.add(strainerBasket);

  const supplyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(riverPumpX, riverPumpGroundY + 0.38, riverPumpZ + 0.2),
    new THREE.Vector3(riverPumpX, 0.1, -7.8),
    new THREE.Vector3(-0.22, 0.12, -5.4),
    new THREE.Vector3(-0.12, 0.14, -2.35),
    new THREE.Vector3(-0.08, 0.96, -2.06),
    new THREE.Vector3(-0.06, 0.96, pumpZ)
  ]);
  const supplyPipeMesh = new THREE.Mesh(new THREE.TubeGeometry(supplyCurve, 36, 0.026, 10, false), hdpePipeMat);
  supplyPipeMesh.castShadow = true;
  riverIntakeGroup.add(supplyPipeMesh);

  const riverFlowPulses = [];
  for (let p = 0; p < 10; p++) {
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 })
    );
    pulse.userData = { phase: p / 10 };
    riverIntakeGroup.add(pulse);
    riverFlowPulses.push(pulse);
  }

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
  // Ultrasonic Humidifier Fogger Unit & Dense Vapor Plume
  // =========================================================
  const humidifierGroup = new THREE.Group();
  humidifierGroup.position.set(0.68, 0.04, -L / 2 + 0.32);
  greenhouseGroup.add(humidifierGroup);

  const humBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 });
  const humTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });

  const humBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.48), humBodyMat);
  humBox.position.y = 0.14;
  humBox.castShadow = true;
  humBox.receiveShadow = true;
  humidifierGroup.add(humBox);

  const mistChamberMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.15,
    transparent: true,
    opacity: 0.45,
    roughness: 0.15
  });
  const mistChamber = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.44), mistChamberMat);
  mistChamber.position.y = 0.37;
  humidifierGroup.add(mistChamber);

  const piezoMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.2,
    metalness: 0.85,
    roughness: 0.2
  });
  [-0.08, 0.08].forEach((pz) => {
    const piezoDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.014, 16), piezoMat);
    piezoDisc.position.set(0, 0.29, pz);
    humidifierGroup.add(piezoDisc);
  });

  const humLid = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.035, 0.49), humTrimMat);
  humLid.position.y = 0.475;
  humLid.castShadow = true;
  humidifierGroup.add(humLid);

  const humPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.56, 18), humBodyMat);
  humPipe.position.set(0, 0.76, 0.04);
  humPipe.castShadow = true;
  humidifierGroup.add(humPipe);

  const humHeadT = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 18), humTrimMat);
  humHeadT.position.set(-0.04, 1.05, 0.06);
  humHeadT.rotation.z = Math.PI / 2;
  humHeadT.rotation.y = 0.35;
  humidifierGroup.add(humHeadT);

  const fogParticles = [];
  const fogMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, depthWrite: false });

  for (let i = 0; i < 36; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), fogMat.clone());
    puff.userData = {
      phase: i / 36,
      stream: i % 2 === 0 ? -1 : 1,
      driftX: (Math.random() - 0.55) * 0.42,
      driftY: (Math.random() - 0.45) * 0.24
    };
    humidifierGroup.add(puff);
    fogParticles.push(puff);
  }

  // 2 Overhead Hanging Grow Light Fixtures + Volumetric Light Cones
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.85 });
  const lightBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const growLightBeams = [];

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

    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.48, 24, 1, true), lightBeamMat);
    beamCone.position.y = 1.24;
    lightGroup.add(beamCone);
    growLightBeams.push(beamCone);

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

  // =========================================================
  // Exterior Solar Power & Detailed Battery/Inverter/Controller Cabinet
  // =========================================================
  const solarUnit = new THREE.Group();
  solarUnit.position.set(W / 2 + 0.72, 0, 0.85);
  greenhouseGroup.add(solarUnit);

  const blackBoxMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.35 });
  const cabinetInteriorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });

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

  const cabW = 0.86;
  const cabH = 0.64;
  const cabD = 1.06;
  const wallT = 0.025;
  const cabCenterY = 0.52;

  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(cabW, cabH, wallT), blackBoxMat);
  cabBack.position.set(0, cabCenterY, -cabD / 2 + wallT / 2);
  cabBack.castShadow = true;
  cabBack.receiveShadow = true;
  solarUnit.add(cabBack);

  const cabLeft = new THREE.Mesh(new THREE.BoxGeometry(wallT, cabH, cabD), blackBoxMat);
  cabLeft.position.set(-cabW / 2 + wallT / 2, cabCenterY, 0);
  cabLeft.castShadow = true;
  solarUnit.add(cabLeft);

  const cabRight = new THREE.Mesh(new THREE.BoxGeometry(wallT, cabH, cabD), blackBoxMat);
  cabRight.position.set(cabW / 2 - wallT / 2, cabCenterY, 0);
  cabRight.castShadow = true;
  solarUnit.add(cabRight);

  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(cabW, wallT, cabD), blackBoxMat);
  cabTop.position.set(0, cabCenterY + cabH / 2 - wallT / 2, 0);
  cabTop.castShadow = true;
  solarUnit.add(cabTop);

  const cabBottom = new THREE.Mesh(new THREE.BoxGeometry(cabW, wallT, cabD), blackBoxMat);
  cabBottom.position.set(0, cabCenterY - cabH / 2 + wallT / 2, 0);
  cabBottom.receiveShadow = true;
  solarUnit.add(cabBottom);

  const backplate = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.08, cabH - 0.08, 0.015), cabinetInteriorMat);
  backplate.position.set(0, cabCenterY, -cabD / 2 + 0.032);
  solarUnit.add(backplate);

  const cabinetLight = new THREE.PointLight(0xe0f2fe, 0.85, 1.4);
  cabinetLight.position.set(0, cabCenterY + 0.22, 0.15);
  solarUnit.add(cabinetLight);

  const solarDoorPivot = new THREE.Group();
  solarDoorPivot.position.set(cabW / 2 - 0.01, cabCenterY, cabD / 2);
  solarUnit.add(solarDoorPivot);

  const solarDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(cabW, cabH, 0.022), blackBoxMat);
  solarDoorPanel.position.set(-cabW / 2, 0, 0);
  solarDoorPanel.castShadow = true;
  solarDoorPivot.add(solarDoorPanel);

  const solarDoorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.028), chromeMat);
  solarDoorHandle.position.set(-cabW + 0.07, 0, 0.02);
  solarDoorPivot.add(solarDoorHandle);

  const solarLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.0
  });
  const solarStatusLed = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), solarLedMat);
  solarStatusLed.position.set(-cabW / 2, 0.16, 0.018);
  solarDoorPivot.add(solarStatusLed);

  const batteryGroup = new THREE.Group();
  batteryGroup.position.set(0, 0.31, -0.08);
  solarUnit.add(batteryGroup);

  const batCaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.2 });
  const batLidMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38 });
  const redTermMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const blkTermMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.35 });

  const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.28), batCaseMat);
  batBody.castShadow = true;
  batteryGroup.add(batBody);

  const batTopLid = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.028, 0.29), batLidMat);
  batTopLid.position.y = 0.105;
  batteryGroup.add(batTopLid);

  const batCanvas = document.createElement("canvas");
  batCanvas.width = 256;
  batCanvas.height = 96;
  const bCtx = batCanvas.getContext("2d");
  bCtx.fillStyle = "#0f172a";
  bCtx.fillRect(0, 0, 256, 96);
  bCtx.fillStyle = "#38bdf8";
  bCtx.fillRect(0, 0, 256, 18);
  bCtx.fillStyle = "#f8fafc";
  bCtx.font = "bold 22px sans-serif";
  bCtx.fillText("12V 100Ah LiFePO4", 18, 52);
  bCtx.fillStyle = "#94a3b8";
  bCtx.font = "15px monospace";
  bCtx.fillText("SOLAR STORAGE BANK", 18, 76);
  const batLabelTex = new THREE.CanvasTexture(batCanvas);
  batLabelTex.colorSpace = THREE.SRGBColorSpace;

  const batFrontSticker = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.13),
    new THREE.MeshBasicMaterial({ map: batLabelTex })
  );
  batFrontSticker.position.set(0, 0.0, 0.142);
  batteryGroup.add(batFrontSticker);

  const posPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.032, 12), redTermMat);
  posPost.position.set(-0.16, 0.132, 0.06);
  batteryGroup.add(posPost);

  const negPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.032, 12), blkTermMat);
  negPost.position.set(0.16, 0.132, 0.06);
  batteryGroup.add(negPost);

  const sccGroup = new THREE.Group();
  sccGroup.position.set(-0.22, 0.65, -0.38);
  solarUnit.add(sccGroup);

  const sccBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.24, 0.085),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35, metalness: 0.3 })
  );
  sccBody.castShadow = true;
  sccGroup.add(sccBody);

  const sccCanvas = document.createElement("canvas");
  sccCanvas.width = 160;
  sccCanvas.height = 96;
  const sccCtx = sccCanvas.getContext("2d");
  const sccTex = new THREE.CanvasTexture(sccCanvas);
  sccTex.colorSpace = THREE.SRGBColorSpace;

  function updateMpptLcd() {
    sccCtx.fillStyle = "#064e3b";
    sccCtx.fillRect(0, 0, 160, 96);
    sccCtx.fillStyle = "#6ee7b7";
    sccCtx.font = "bold 17px monospace";
    const pvStr = systemState.power.pvWatts > 0 ? `+${Math.round(systemState.power.pvWatts)}W` : "0W IDLE";
    sccCtx.fillText(`MPPT ${pvStr}`, 10, 26);
    sccCtx.fillText(`BAT:${systemState.power.batVolts.toFixed(1)}V`, 10, 54);
    sccCtx.fillText(`SOC:${Math.round(systemState.power.batSoc)}%`, 10, 82);
    sccTex.needsUpdate = true;
  }
  updateMpptLcd();

  const sccLcd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.085),
    new THREE.MeshBasicMaterial({ map: sccTex })
  );
  sccLcd.position.set(0, 0.035, 0.045);
  sccGroup.add(sccLcd);

  const sccGreenLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  sccGreenLed.position.set(-0.04, -0.035, 0.045);
  sccGroup.add(sccGreenLed);

  const sccTermStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.032, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 })
  );
  sccTermStrip.position.set(0, -0.095, 0.042);
  sccGroup.add(sccTermStrip);

  const invGroup = new THREE.Group();
  invGroup.position.set(0.21, 0.65, -0.36);
  solarUnit.add(invGroup);

  const invChassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.23, 0.13),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35, metalness: 0.55 })
  );
  invChassis.castShadow = true;
  invGroup.add(invChassis);

  for (let fx = -0.09; fx <= 0.09; fx += 0.03) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.19, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.6, roughness: 0.3 })
    );
    fin.position.set(fx, 0.01, 0.068);
    invGroup.add(fin);
  }

  [-0.055, 0.055].forEach((sx) => {
    const socket = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.055, 0.014),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    socket.position.set(sx, -0.055, 0.072);
    invGroup.add(socket);
  });

  const invPowerLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x4ade80 })
  );
  invPowerLed.position.set(0, 0.065, 0.076);
  invGroup.add(invPowerLed);

  const breakerBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.13, 0.065),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  breakerBox.position.set(0.0, 0.66, -0.4);
  solarUnit.add(breakerBox);

  [-0.022, 0.022].forEach((tx) => {
    const toggle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.02), redTermMat);
    toggle.position.set(tx, 0.66, -0.36);
    solarUnit.add(toggle);
  });

  const redCableMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const blkCableMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.45 });

  function addInternalWire(points, mat) {
    const curve = new THREE.CatmullRomCurve3(points);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0085, 8, false), mat);
    solarUnit.add(wire);
  }

  addInternalWire(
    [new THREE.Vector3(-0.26, 0.54, -0.35), new THREE.Vector3(-0.26, 0.46, -0.12), new THREE.Vector3(-0.16, 0.44, -0.02)],
    redCableMat
  );
  addInternalWire(
    [new THREE.Vector3(-0.18, 0.54, -0.35), new THREE.Vector3(-0.04, 0.46, -0.12), new THREE.Vector3(0.16, 0.44, -0.02)],
    blkCableMat
  );
  addInternalWire(
    [new THREE.Vector3(-0.16, 0.44, -0.02), new THREE.Vector3(-0.03, 0.58, -0.36), new THREE.Vector3(0.16, 0.56, -0.32)],
    redCableMat
  );
  addInternalWire(
    [new THREE.Vector3(0.16, 0.44, -0.02), new THREE.Vector3(0.24, 0.52, -0.25), new THREE.Vector3(0.24, 0.56, -0.32)],
    blkCableMat
  );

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
  // X-Ray System Architecture & Animated Signal Flow Lines
  // =========================================================
  const xrayGroup = new THREE.Group();
  xrayGroup.visible = false;
  greenhouseGroup.add(xrayGroup);

  const xrayPulses = [];
  const ctrlHubPt = new THREE.Vector3(-0.67, 1.08, L / 2 - 0.06);

  function addSignalPath(points, colorHex, actuatorKey = null, speed = 0.65) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.55
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.011, 8, false), tubeMat);
    xrayGroup.add(tube);

    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pulseDot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), pulseMat);
    xrayGroup.add(pulseDot);

    xrayPulses.push({
      curve,
      tubeMat,
      pulseDot,
      actuatorKey,
      speed,
      offset: Math.random()
    });
  }

  addSignalPath(
    [
      new THREE.Vector3(W / 2 + 0.72, 0.92, 0.85),
      new THREE.Vector3(W / 2 + 0.5, 0.65, 0.48),
      new THREE.Vector3(W / 2 + 0.72, 0.42, 0.78),
      new THREE.Vector3(W / 2 + 0.92, 0.65, 0.52),
      new THREE.Vector3(W / 2 - 0.05, 0.12, 0.85),
      new THREE.Vector3(-0.92, 0.12, L / 2 - 0.06),
      ctrlHubPt
    ],
    0xfacc15,
    null,
    0.52
  );

  addSignalPath(
    [new THREE.Vector3(-0.94, 1.56, -0.32), new THREE.Vector3(-0.94, 1.56, L / 2 - 0.06), ctrlHubPt],
    0x38bdf8,
    null,
    0.75
  );
  addSignalPath(
    [new THREE.Vector3(0.05, 1.02, pumpZ), new THREE.Vector3(-0.94, 1.02, pumpZ), new THREE.Vector3(-0.94, 1.08, L / 2 - 0.06), ctrlHubPt],
    0x38bdf8,
    null,
    0.72
  );
  addSignalPath(
    [new THREE.Vector3(-0.56, 0.46, 0.85), new THREE.Vector3(-0.67, 0.46, L / 2 - 0.06), ctrlHubPt],
    0x38bdf8,
    null,
    0.8
  );

  addSignalPath(
    [ctrlHubPt, new THREE.Vector3(-0.94, 1.44, L / 2 - 0.06), new THREE.Vector3(-0.94, 1.44, -L / 2 + 0.08), new THREE.Vector3(0, 1.44, -L / 2 + 0.08)],
    0x34d399,
    "fan",
    0.9
  );
  addSignalPath(
    [ctrlHubPt, new THREE.Vector3(-0.92, 0.25, L / 2 - 0.06), new THREE.Vector3(-0.92, 0.25, -L / 2 + 0.28), new THREE.Vector3(0, 0.45, -L / 2 + 0.28)],
    0x34d399,
    "pump",
    0.85
  );
  addSignalPath(
    [ctrlHubPt, new THREE.Vector3(0.68, 0.22, L / 2 - 0.06), new THREE.Vector3(0.68, 0.22, -L / 2 + 0.32)],
    0x34d399,
    "humidifier",
    0.85
  );
  addSignalPath(
    [ctrlHubPt, new THREE.Vector3(-0.67, 2.18, L / 2 - 0.06), new THREE.Vector3(0, 2.22, 0.78), new THREE.Vector3(0, 2.22, -0.78)],
    0x34d399,
    "lights",
    0.8
  );
  addSignalPath(
    [
      ctrlHubPt,
      new THREE.Vector3(-0.92, 0.14, L / 2 - 0.06),
      new THREE.Vector3(-0.92, 0.14, -2.2),
      new THREE.Vector3(riverPumpX, 0.14, -5.4),
      new THREE.Vector3(riverPumpX, riverPumpGroundY + 0.3, riverPumpZ)
    ],
    0x34d399,
    "riverPump",
    0.65
  );

  let isXrayMode = false;
  let solarDoorOpen = false;
  let solarDoorAngle = 0;

  function setSolarBoxState(openState) {
    solarDoorOpen = openState;
    solarBoxBtn.textContent = solarDoorOpen ? "Close Solar Box" : "Open Solar Box";
    solarBoxBtn.classList.toggle("is-active", solarDoorOpen);
  }

  solarBoxBtn.addEventListener("click", () => {
    playClickSound(620);
    const next = !solarDoorOpen;
    setSolarBoxState(next);
    if (next) {
      showHotspotInfo(
        "Solar Power Cabinet Interior (MPPT + 12V LiFePO4 + Inverter)",
        "Inside: 30A MPPT Solar Charge Controller with live PV watt/SoC readout, DIN-rail DC circuit breakers, 12V 100Ah deep-cycle battery bank, and Pure Sine Wave Power Inverter.",
        new THREE.Vector3(W / 2 + 0.72, 0.56, 0.85),
        { theta: 0.22, phi: 1.38, radius: 2.35 }
      );
    }
  });

  function setXrayMode(enabled) {
    isXrayMode = enabled;
    xrayGroup.visible = isXrayMode;
    xrayLegend.style.display = isXrayMode ? "block" : "none";
    xrayBtn.classList.toggle("is-active", isXrayMode);
    glassPanelMat.opacity = isXrayMode ? 0.08 : 0.24;
    if (isXrayMode) {
      setSolarBoxState(true);
    }
  }

  xrayBtn.addEventListener("click", () => {
    playClickSound(720);
    setXrayMode(!isXrayMode);
  });

  // =========================================================
  // Floating 3D Hotspot Pins Projection & Toggle (Including Control Box)
  // =========================================================
  let show3dPins = true;
  const pinTrackers = [
    {
      el: pinControlBox,
      pos3d: new THREE.Vector3(-0.67, 1.46, L / 2 + 0.05),
      onClick: () => {
        openControlPanel(true);
      }
    },
    {
      el: pinSolar,
      pos3d: new THREE.Vector3(W / 2 + 0.72, 1.15, 0.85),
      onClick: () => {
        setSolarBoxState(true);
        showHotspotInfo(
          "Solar Power Cabinet Interior (MPPT + 12V LiFePO4 + Inverter)",
          "Inside: 30A MPPT Solar Charge Controller with live PV watt/SoC readout, DIN-rail DC circuit breakers, 12V 100Ah deep-cycle battery bank, and Pure Sine Wave Power Inverter.",
          new THREE.Vector3(W / 2 + 0.72, 0.56, 0.85),
          { theta: 0.22, phi: 1.38, radius: 2.35 }
        );
      }
    },
    {
      el: pinFan,
      pos3d: new THREE.Vector3(0, 1.56, -L / 2),
      onClick: () => {
        showHotspotInfo(
          "Rear Exhaust Ventilation Fan",
          "Mounted through the rear wall cutout. Automatically extracts warm air when DHT22 temperature rises above target.",
          new THREE.Vector3(0, 1.35, -1.6),
          { theta: 0.28, phi: 1.42, radius: 2.3 }
        );
      }
    },
    {
      el: pinFogger,
      pos3d: new THREE.Vector3(0.68, 1.12, -L / 2 + 0.32),
      onClick: () => {
        showHotspotInfo(
          "Ultrasonic Fogger & Dual-Outlet Mist Chimney",
          "Twin high-frequency piezo discs atomize water inside the illuminated chamber, pushing cool ultrasonic vapor up the PVC chimney over the crops.",
          new THREE.Vector3(0.55, 0.78, -1.5),
          { theta: 0.25, phi: 1.44, radius: 2.05 }
        );
      }
    },
    {
      el: pinSensors,
      pos3d: new THREE.Vector3(W / 2 - 0.04, eaveH + 0.05, 0.0),
      onClick: () => {
        showHotspotInfo(
          "DHT22 & LDR Eave Sensor Array",
          "Mounted along both upper side eaves to measure ambient temperature, relative humidity, and light intensity in real time.",
          new THREE.Vector3(0.75, 1.5, 0),
          { theta: 0.45, phi: 1.45, radius: 2.2 }
        );
      }
    },
    {
      el: pinRiver,
      pos3d: new THREE.Vector3(riverPumpX, riverPumpGroundY + 0.7, riverPumpZ),
      onClick: () => {
        showHotspotInfo(
          "Mountain River Intake Pump & Ultrasonic Tank Sensor",
          "When the ultrasonic sensor on the greenhouse reservoir reads <20%, this riverside pump automatically draws water from the mountain stream uphill into the tank and stops once level exceeds >90%.",
          new THREE.Vector3(riverPumpX, 0.2, -6.8),
          { theta: 2.75, phi: 1.28, radius: 7.4 }
        );
      }
    }
  ];

  pinTrackers.forEach((p) => {
    p.el.addEventListener("click", (e) => {
      e.stopPropagation();
      p.onClick();
    });
  });

  riverViewBtn.addEventListener("click", () => {
    playClickSound(640);
    showHotspotInfo(
      "Mountain River Intake Pump & Ultrasonic Tank Sensor",
      "When the ultrasonic sensor on the greenhouse reservoir reads <20%, this riverside pump automatically draws water from the mountain stream uphill into the tank and stops once level exceeds >90%.",
      new THREE.Vector3(riverPumpX, 0.2, -6.8),
      { theta: 2.75, phi: 1.28, radius: 7.4 }
    );
  });

  pinsToggleBtn.addEventListener("click", () => {
    playClickSound(640);
    show3dPins = !show3dPins;
    pinLayer.style.display = show3dPins ? "block" : "none";
    pinsToggleBtn.textContent = show3dPins ? "3D Pins: On" : "3D Pins: Off";
    pinsToggleBtn.classList.toggle("is-active", show3dPins);
  });

  const projVec = new THREE.Vector3();
  function update3dPinsPosition() {
    if (!show3dPins) return;
    const { width, height } = getStageSize();
    pinTrackers.forEach((p) => {
      projVec.copy(p.pos3d).project(camera);
      const isBehind = projVec.z > 1;
      const sx = (projVec.x * 0.5 + 0.5) * width;
      const sy = (-projVec.y * 0.5 + 0.5) * height;
      const outOfBounds = isBehind || sx < 24 || sx > width - 24 || sy < 36 || sy > height - 36;
      p.el.style.display = outOfBounds ? "none" : "inline-flex";
      if (!outOfBounds) {
        p.el.style.left = `${sx.toFixed(1)}px`;
        p.el.style.top = `${sy.toFixed(1)}px`;
      }
    });
  }

  // =========================================================
  // Weather / Environment Presets, Fault Tests & Closed-Loop Physics
  // =========================================================
  const envPresets = {
    default: {
      temp: 30.8,
      humidity: 70,
      moisture: 48,
      light: 99,
      pvWatts: 162,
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
      temp: 31.6,
      humidity: 66,
      moisture: 54,
      light: 98,
      pvWatts: 195,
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
      pvWatts: 185,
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
      humidity: 46,
      moisture: 22,
      light: 84,
      pvWatts: 150,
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
      pvWatts: 0,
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
    systemState.envPreset = presetKey;

    envBar.querySelectorAll(".pt-env-pill").forEach((p) => {
      p.classList.toggle("is-selected", p.dataset.env === presetKey);
    });

    systemState.sensors.temp = preset.temp;
    systemState.sensors.humidity = preset.humidity;
    systemState.sensors.moisture = preset.moisture;
    systemState.sensors.light = preset.light;
    systemState.power.pvWatts = systemState.lowBatteryFault ? 12 : preset.pvWatts;
    updateMpptLcd();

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
    solarLedMat.color.setHex(preset.solarCharging && !systemState.lowBatteryFault ? 0x22c55e : 0xf59e0b);
    solarLedMat.emissive.setHex(preset.solarCharging && !systemState.lowBatteryFault ? 0x22c55e : 0xf59e0b);
    sccGreenLed.material.color.setHex(preset.solarCharging && !systemState.lowBatteryFault ? 0x22c55e : 0xf59e0b);

    if (systemState.mode !== "AUTO") {
      setSystemMode("AUTO");
    } else {
      syncAllInterfaces();
    }

    if (sendAlert) {
      if (preset.temp > systemState.thresholds.temp) {
        triggerIncomingSms(
          `ALERT: Temp reached ${preset.temp.toFixed(1)}°C (above ${systemState.thresholds.temp.toFixed(1)}°C). Exhaust Fan & Fogger ON.`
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
      playClickSound(660);
      applyEnvironmentPreset(pill.dataset.env, true);
    });
  });

  // Stress / River Refill Tests
  faultLowBatBtn.addEventListener("click", () => {
    playClickSound(480);
    systemState.lowBatteryFault = true;
    systemState.power.batSoc = 22;
    systemState.power.batVolts = 12.1;
    systemState.power.pvWatts = 12;
    updateMpptLcd();
    setSolarBoxState(true);
    syncAllInterfaces();
    triggerIncomingSms("FAULT WARNING: Solar Battery SoC dropped to 22% (12.1V). Low-power conservation active.");
  });

  faultLowWaterBtn.addEventListener("click", () => {
    playClickSound(480);
    systemState.tankLevel = 14;
    if (systemState.mode !== "AUTO") {
      setSystemMode("AUTO");
    } else {
      syncAllInterfaces();
    }
    showHotspotInfo(
      "Ultrasonic Trigger (<20%) -> River Intake Pump Activated",
      "The ultrasonic sensor detected reservoir level at 14% (<20% threshold). The River Intake Pump is now drawing water from the mountain stream until level exceeds >90%.",
      new THREE.Vector3(0, 0.85, -3.5),
      { theta: 2.55, phi: 1.24, radius: 7.2 }
    );
  });

  faultResetBtn.addEventListener("click", () => {
    playClickSound(780);
    systemState.lowBatteryFault = false;
    systemState.power.batSoc = 88;
    systemState.power.batVolts = 13.4;
    systemState.tankLevel = 88;
    autoRelayState.riverPump = false;
    systemState.manualActuators.riverPump = false;
    applyEnvironmentPreset(systemState.envPreset, false);
    triggerIncomingSms("SYSTEM RESTORED: Battery bank at 88% (13.4V) & Reservoir balanced at 88%.");
  });

  // Real-time closed-loop physics step
  function stepClosedLoopPhysics() {
    const active = getActiveActuators();

    if (active.riverPump && !prevRiverPumpState) {
      triggerIncomingSms(
        `ULTRASONIC ALERT: Reservoir at ${Math.round(systemState.tankLevel)}% (<${systemState.thresholds.tankMin}%). River Intake Pump ON — drawing water from mountain stream.`
      );
    } else if (!active.riverPump && prevRiverPumpState) {
      triggerIncomingSms(
        `ULTRASONIC CUTOFF: Reservoir reached ${Math.round(systemState.tankLevel)}% (>${systemState.thresholds.tankMax}%). River Intake Pump OFF.`
      );
    }
    prevRiverPumpState = active.riverPump;

    const preset = envPresets[systemState.envPreset] || envPresets.default;

    const ambientHeatDrift = preset.solarCharging ? 0.12 : -0.06;
    const coolingEffect = (active.fan ? -0.38 : 0) + (active.humidifier ? -0.14 : 0);
    systemState.sensors.temp = Math.max(
      18.0,
      Math.min(42.0, +(systemState.sensors.temp + ambientHeatDrift + coolingEffect).toFixed(2))
    );

    const humDrift = (active.fan ? -0.6 : -0.25) + (active.humidifier ? 1.85 : 0);
    systemState.sensors.humidity = Math.max(
      30,
      Math.min(95, +(systemState.sensors.humidity + humDrift).toFixed(1))
    );

    const soilDrift = -0.35 + (active.pump ? 2.4 : 0);
    systemState.sensors.moisture = Math.max(
      15,
      Math.min(92, +(systemState.sensors.moisture + soilDrift).toFixed(1))
    );

    let tankDelta = 0;
    if (active.riverPump) tankDelta += 4.2;
    if (active.pump) tankDelta -= 0.75;
    if (active.humidifier) tankDelta -= 0.25;
    if (tankDelta !== 0) {
      systemState.tankLevel = Math.max(6, Math.min(98, +(systemState.tankLevel + tankDelta).toFixed(1)));
    }

    const effectivePv = systemState.lowBatteryFault ? 12 : preset.pvWatts;
    systemState.power.pvWatts = effectivePv;
    const loadCount =
      (active.fan ? 1 : 0) +
      (active.pump ? 1 : 0) +
      (active.humidifier ? 1 : 0) +
      (active.lights ? 1 : 0) +
      (active.riverPump ? 1.5 : 0);
    const loadWatts = 14 + loadCount * 22;
    const netWatts = effectivePv - loadWatts;
    systemState.power.batSoc = Math.max(20, Math.min(100, +(systemState.power.batSoc + netWatts * 0.0018).toFixed(2)));
    systemState.power.batVolts = +(12.1 + (systemState.power.batSoc / 100) * 1.6).toFixed(1);
    updateMpptLcd();

    systemState.history.timestamps.push(formatTimeString(true));
    systemState.history.temp.push(systemState.sensors.temp);
    systemState.history.moisture.push(systemState.sensors.moisture);
    systemState.history.humidity.push(systemState.sensors.humidity);
    systemState.history.light.push(systemState.sensors.light);
    systemState.history.batSoc.push(systemState.power.batSoc);
    systemState.history.tank.push(systemState.tankLevel);
    if (systemState.history.temp.length > 24) {
      systemState.history.timestamps.shift();
      systemState.history.temp.shift();
      systemState.history.moisture.shift();
      systemState.history.humidity.shift();
      systemState.history.light.shift();
      systemState.history.batSoc.shift();
      systemState.history.tank.shift();
    }

    if (systemState.autoGrow) {
      const nextDay = systemState.growthDay >= 30 ? 1 : systemState.growthDay + 1;
      updateGrowthStage(nextDay);
    }
  }

  // =========================================================
  // Guided 5-Stage Automated Live Demo Walkthrough
  // =========================================================
  let demoTimers = [];
  let isDemoRunning = false;

  function stopLiveDemo() {
    isDemoRunning = false;
    demoTimers.forEach((id) => clearTimeout(id));
    demoTimers = [];
    demoBanner.style.display = "none";
    ctrlDrawer.classList.remove("is-demo-docked");
    setPcbBoxState(false);
    runDemoBtn.textContent = "Run Live Demo";
    runDemoBtn.classList.remove("is-active");
  }

  function startLiveDemo() {
    stopLiveDemo();
    isDemoRunning = true;
    runDemoBtn.textContent = "Running Demo...";
    runDemoBtn.classList.add("is-active");
    demoBanner.style.display = "block";
    hotspotCard.classList.remove("is-visible");
    setSidebarOpen(false);
    closeControlPanel();
    setPcbBoxState(false);
    setXrayMode(true);
    setSoundEnabled(true);

    const stages = [
      {
        delay: 0,
        tag: "LIVE DEMO • STEP 1/7: SOLAR STORAGE, MPPT & PLANT TECH APP",
        text: "PV array charges the 12V 100Ah battery via the 30A MPPT controller while the Plant Tech mobile app initializes.",
        run: () => {
          closeControlPanel();
          ctrlDrawer.classList.remove("is-demo-docked");
          setPcbBoxState(false);
          setDoorState(false);
          setSolarBoxState(true);
          applyEnvironmentPreset("noon", false);
          desiredLookTarget.set(W / 2 + 0.72, 0.56, 0.85);
          Object.assign(targetOrbit, { theta: 0.24, phi: 1.38, radius: 2.45 });

          togglePhoneDrawer(true);
          systemState.appScreen = "home";
          renderMobileApp();
        }
      },
      {
        delay: 4600,
        tag: "LIVE DEMO • STEP 2/7: THERMAL SPIKE & LIVE SENSOR READOUTS",
        text: "Ambient heat hits 36.4°C — DHT22 sensors trigger the exhaust fan while Sensor Readouts update live on mobile.",
        run: () => {
          closeControlPanel();
          ctrlDrawer.classList.remove("is-demo-docked");
          setPcbBoxState(false);
          applyEnvironmentPreset("hot", false);
          desiredLookTarget.set(0.0, 1.32, -1.65);
          Object.assign(targetOrbit, { theta: 0.42, phi: 1.36, radius: 2.9 });

          togglePhoneDrawer(true);
          systemState.appScreen = "monitoring";
          renderMobileApp();
        }
      },
      {
        delay: 9200,
        tag: "LIVE DEMO • STEP 3/7: CONTROL BOX & THRESHOLD LIMITS",
        text: "Control enclosure faceplate and mobile Threshold Limits stay synced for Temp, Humidity, Soil Moisture, and Tank levels.",
        run: () => {
          openControlPanel(false);
          ctrlDrawer.classList.add("is-demo-docked");
          setPcbBoxState(true);
          desiredLookTarget.set(-0.35, 1.08, L / 2);
          Object.assign(targetOrbit, { theta: -0.18, phi: 1.48, radius: 2.55 });

          togglePhoneDrawer(true);
          systemState.appScreen = "control";
          renderMobileApp();
        }
      },
      {
        delay: 14000,
        tag: "LIVE DEMO • STEP 4/7: RIVER INTAKE & ULTRASONIC REFILL",
        text: "Control box closes for a clear view — tank drops below 20% and triggers the Mountain River Intake Pump until >90%.",
        run: () => {
          closeControlPanel();
          ctrlDrawer.classList.remove("is-demo-docked");
          setPcbBoxState(false);

          systemState.tankLevel = 15;
          desiredLookTarget.set(0.0, 0.35, -5.2);
          Object.assign(targetOrbit, { theta: 2.65, phi: 1.24, radius: 7.5 });

          togglePhoneDrawer(true);
          systemState.appScreen = "monitoring";
          renderMobileApp();
        }
      },
      {
        delay: 18800,
        tag: "LIVE DEMO • STEP 5/7: IRRIGATION, FOGGER & MANUAL RELAYS",
        text: "12 sprinklers and ultrasonic fogger restore soil moisture and humidity, with direct relay overrides in the Manual tab.",
        run: () => {
          closeControlPanel();
          ctrlDrawer.classList.remove("is-demo-docked");
          setPcbBoxState(false);
          applyEnvironmentPreset("dry", false);
          setDoorState(true);
          desiredLookTarget.set(0.15, 0.78, -0.55);
          Object.assign(targetOrbit, { theta: 0.14, phi: 1.44, radius: 1.85 });

          togglePhoneDrawer(true);
          systemState.appScreen = "manual";
          renderMobileApp();
        }
      },
      {
        delay: 23600,
        tag: "LIVE DEMO • STEP 6/7: TELEMETRY HUB & LIVE ANALYTICS",
        text: "Real-time multi-sensor history charts, solar/battery KPIs, active relay chips, and one-tap CSV export in Telemetry Hub.",
        run: () => {
          closeControlPanel();
          ctrlDrawer.classList.remove("is-demo-docked");
          setPcbBoxState(false);
          desiredLookTarget.copy(defaultLookTarget);
          Object.assign(targetOrbit, { theta: 0.65, phi: 1.24, radius: 6.2 });

          togglePhoneDrawer(true);
          systemState.appScreen = "analytics";
          renderMobileApp();
        }
      },
      {
        delay: 28400,
        tag: "LIVE DEMO • STEP 7/7: SIM800L GSM SMS ALERTS",
        text: "Automated GSM SMS status reports and threshold alerts are delivered straight to the Messages inbox.",
        run: () => {
          closeControlPanel();
          ctrlDrawer.classList.remove("is-demo-docked");
          setPcbBoxState(false);
          const act = getActiveActuators();
          triggerIncomingSms(
            `PLANT-TECH DEMO [${cropProfiles[systemState.cropType].name}]: Temp ${systemState.sensors.temp.toFixed(1)}°C, Hum ${Math.round(systemState.sensors.humidity)}%, Soil ${Math.round(systemState.sensors.moisture)}%, Tank ${Math.round(systemState.tankLevel)}%, Bat ${Math.round(systemState.power.batSoc)}%. River:${act.riverPump ? "ON" : "OFF"}, Fan:${act.fan ? "ON" : "OFF"}.`
          );
          togglePhoneDrawer(true);
          systemState.appScreen = "messages";
          renderMobileApp();
        }
      },
      {
        delay: 33400,
        tag: "",
        text: "",
        run: () => {
          stopLiveDemo();
          setSidebarOpen(true);
        }
      }
    ];

    stages.forEach((st) => {
      const tid = setTimeout(() => {
        if (!isDemoRunning) return;
        if (st.tag) {
          demoStepTag.textContent = st.tag;
          demoStepText.textContent = st.text;
        }
        st.run();
      }, st.delay);
      demoTimers.push(tid);
    });
  }

  runDemoBtn.addEventListener("click", () => {
    playClickSound(780);
    if (isDemoRunning) stopLiveDemo();
    else startLiveDemo();
  });

  stopDemoBtn.addEventListener("click", () => {
    playClickSound(520);
    stopLiveDemo();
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

  interiorViewBtn.addEventListener("click", () => {
    playClickSound(640);
    setInteriorMode(!isInteriorView);
  });

  function openControlPanel(focusCamera = true) {
    ctrlPanelOpen = true;
    setSidebarOpen(false);
    if (window.innerWidth <= 820) togglePhoneDrawer(false);
    ctrlDrawer.classList.add("is-open");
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
  }

  closeCtrlBtn.addEventListener("click", closeControlPanel);

  function togglePhoneDrawer(forceOpen) {
    phoneDrawerOpen = typeof forceOpen === "boolean" ? forceOpen : !phoneDrawerOpen;
    if (phoneDrawerOpen && window.innerWidth <= 820) {
      setSidebarOpen(false);
      closeControlPanel();
    }
    phoneDrawer.classList.toggle("is-open", phoneDrawerOpen);
    floatingPhoneBtn.style.display = phoneDrawerOpen ? "none" : "flex";
    if (phoneDrawerOpen) {
      renderMobileApp();
    }
  }

  floatingPhoneBtn.addEventListener("click", () => {
    playClickSound(640);
    togglePhoneDrawer(true);
  });
  closePhoneBtn.addEventListener("click", () => togglePhoneDrawer(false));

  function setDoorState(openState) {
    if (doorOpen !== openState) playRelayClick(openState);
    doorOpen = openState;
    toggleDoorBtn.textContent = doorOpen ? "Close Door" : "Open Door";
  }

  toggleDoorBtn.addEventListener("click", () => {
    playClickSound(580);
    setDoorState(!doorOpen);
  });

  hotspotClose.addEventListener("click", () => {
    hotspotCard.classList.remove("is-visible");
  });

  function showHotspotInfo(title, desc, lookVec, orbitPreset) {
    playClickSound(720);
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
      e.target.closest("#ptTurboSidebar") ||
      e.target.closest(".pt-hotspot-card") ||
      e.target.closest("#ptDemoBanner") ||
      e.target.closest("#ptXrayLegend") ||
      e.target.closest("#ptFloatingPhoneBtn") ||
      e.target.closest("#ptSpecsModal") ||
      e.target.closest(".pt-3d-pin")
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

      if (raycaster.intersectObjects(riverIntakeGroup.children, true).length > 0) {
        showHotspotInfo(
          "Mountain River Intake Pump & Ultrasonic Tank Sensor",
          "When the ultrasonic sensor on the greenhouse reservoir reads <20%, this riverside pump automatically draws water from the mountain stream uphill into the tank and stops once level exceeds >90%.",
          new THREE.Vector3(riverPumpX, 0.2, -6.8),
          { theta: 2.75, phi: 1.28, radius: 7.4 }
        );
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
          "Ultrasonic Fogger & Dual-Outlet Mist Chimney",
          "Twin high-frequency piezo discs atomize water inside the illuminated chamber, pushing cool ultrasonic vapor up the PVC chimney over the crops.",
          new THREE.Vector3(0.55, 0.78, -1.5),
          { theta: 0.25, phi: 1.44, radius: 2.05 }
        );
        return;
      }

      if (raycaster.intersectObjects(irrigationGroup.children, true).length > 0) {
        showHotspotInfo(
          "Reservoir Tank, Ultrasonic Level Sensor & Sprinklers",
          "Top-mounted ultrasonic sensor monitors water level (<20% starts River Intake Pump, >90% stops it), while the internal irrigation pump feeds 12 crop sprinklers.",
          new THREE.Vector3(0, 0.55, -0.5),
          { theta: 0.15, phi: 1.32, radius: 2.4 }
        );
        return;
      }

      if (raycaster.intersectObjects(solarUnit.children, true).length > 0) {
        setSolarBoxState(true);
        showHotspotInfo(
          "Solar Power Cabinet Interior (MPPT + 12V LiFePO4 + Inverter)",
          "Inside: 30A MPPT Solar Charge Controller with live PV watt/SoC readout, DIN-rail DC circuit breakers, 12V 100Ah deep-cycle battery bank, and Pure Sine Wave Power Inverter.",
          new THREE.Vector3(W / 2 + 0.72, 0.56, 0.85),
          { theta: 0.22, phi: 1.38, radius: 2.35 }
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
    "touchstart",
    (e) => {
      if (e.touches.length === 2) {
        initialPinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    },
    { passive: true }
  );

  stage.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length === 2 && initialPinchDist) {
        const curDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = initialPinchDist - curDist;
        initialPinchDist = curDist;
        targetOrbit.radius = Math.max(0.35, Math.min(15.5, targetOrbit.radius + delta * 0.018));
      }
    },
    { passive: true }
  );

  stage.addEventListener("touchend", () => {
    initialPinchDist = null;
  });

  stage.addEventListener(
    "wheel",
    (e) => {
      if (e.target.closest(".pt-ctrl-drawer") || e.target.closest(".pt-phone-drawer") || e.target.closest("#ptTurboSidebar") || e.target.closest("#ptSpecsModal")) return;
      e.preventDefault();
      targetOrbit.radius = Math.max(0.35, Math.min(15.5, targetOrbit.radius + e.deltaY * 0.0045));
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

  const drySoilColor = new THREE.Color(0x6b4c35);
  const wetSoilColor = new THREE.Color(0x261810);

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
      stepClosedLoopPhysics();
      syncAllInterfaces();
    }

    currentOrbit.theta += (targetOrbit.theta - currentOrbit.theta) * 0.12;
    currentOrbit.phi += (targetOrbit.phi - currentOrbit.phi) * 0.12;
    currentOrbit.radius += (targetOrbit.radius - currentOrbit.radius) * 0.12;
    currentLookTarget.lerp(desiredLookTarget, 0.12);
    updateCameraFromOrbit();
    update3dPinsPosition();

    riverTex.offset.x -= 0.0028;

    const targetDoorAngle = doorOpen ? Math.PI * 0.56 : 0;
    doorCurrentAngle += (targetDoorAngle - doorCurrentAngle) * 0.12;
    doorPivot.rotation.y = doorCurrentAngle;

    const targetSolarDoorAngle = solarDoorOpen ? Math.PI * 0.62 : 0;
    solarDoorAngle += (targetSolarDoorAngle - solarDoorAngle) * 0.12;
    solarDoorPivot.rotation.y = solarDoorAngle;

    const targetPcbDoorAngle = pcbDoorOpen ? -Math.PI * 0.65 : 0;
    pcbDoorAngle += (targetPcbDoorAngle - pcbDoorAngle) * 0.12;
    pcbDoorPivot.rotation.y = targetPcbDoorAngle;

    skyClouds.forEach((cloud, idx) => {
      cloud.position.x += 0.004 * (idx % 2 === 0 ? 1 : 0.72);
      if (cloud.position.x > 38) cloud.position.x = -38;
    });

    for (let i = 0; i < bladeMeta.length; i += 2) {
      const b = bladeMeta[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(
        Math.sin(tSec * 2.1 + b.phase) * 0.14,
        b.rotY,
        Math.cos(tSec * 1.7 + b.phase) * 0.08
      );
      dummy.scale.set(1, b.scaleY, 1);
      dummy.updateMatrix();
      grassInstanced.setMatrixAt(i, dummy.matrix);
    }
    grassInstanced.instanceMatrix.needsUpdate = true;

    const active = getActiveActuators();

    Object.keys(relayLedMaterials).forEach((k) => {
      relayLedMaterials[k].color.setHex(active[k] ? 0x22c55e : 0x334155);
    });
    gsmLedMat.color.setHex(Math.sin(tSec * 4.5) > 0 ? 0x22c55e : 0x14532d);

    const waterRatio = Math.max(0.08, Math.min(1.0, systemState.tankLevel / 100));
    tankWaterMesh.scale.y = waterRatio;
    tankWaterMesh.position.y = 0.06 + (0.74 * waterRatio) * 0.5;
    tankWaterMesh.material.color.setHex(systemState.tankLevel < 22 ? 0xf59e0b : 0x0ea5e9);

    const sonarStep = Math.floor(tSec * 1.3);
    if (sonarStep !== lastSonarPingStep) {
      lastSonarPingStep = sonarStep;
      playSonarPing();
    }
    const sonarPulse = (tSec * 1.3) % 1;
    sonarPingRing.position.y = 0.92 - sonarPulse * (0.84 * (1 - waterRatio * 0.85));
    sonarPingRing.scale.setScalar(0.6 + sonarPulse * 1.3);
    sonarPingRing.material.opacity = (1 - sonarPulse) * 0.65;

    if (active.riverPump) {
      riverPumpLedMat.color.setHex(0x38bdf8);
      hdpePipeMat.emissive.setHex(0x0284c7);
      hdpePipeMat.emissiveIntensity = 0.35 + Math.sin(tSec * 7) * 0.15;
      riverFlowPulses.forEach((pulse) => {
        const u = (tSec * 0.42 + pulse.userData.phase) % 1;
        supplyCurve.getPointAt(u, pulse.position);
        pulse.material.opacity = 0.92;
      });
    } else {
      riverPumpLedMat.color.setHex(0x334155);
      hdpePipeMat.emissive.setHex(0x000000);
      hdpePipeMat.emissiveIntensity = 0;
      riverFlowPulses.forEach((pulse) => {
        pulse.material.opacity = 0;
      });
    }

    const moistureNorm = Math.max(0, Math.min(1, (systemState.sensors.moisture - 20) / 55));
    soilMat.color.lerpColors(drySoilColor, wetSoilColor, moistureNorm);

    if (isXrayMode) {
      xrayPulses.forEach((item) => {
        const isPathActive = item.actuatorKey === null || Boolean(active[item.actuatorKey]);
        item.tubeMat.opacity = isPathActive ? 0.82 : 0.18;
        item.pulseDot.visible = isPathActive;
        if (isPathActive) {
          const u = (tSec * item.speed + item.offset) % 1;
          item.curve.getPointAt(u, item.pulseDot.position);
        }
      });
    }

    const targetFanSpeed = active.fan ? 0.34 : 0.015;
    fanCurrentSpeed += (targetFanSpeed - fanCurrentSpeed) * 0.08;
    fanRotor.rotation.z += fanCurrentSpeed;

    airflowStreaks.forEach((streak) => {
      if (!active.fan) {
        streak.material.opacity = 0;
        return;
      }
      const p = (tSec * 0.85 + streak.userData.phase) % 1;
      const zPos = 1.4 - p * 3.55;
      const pull = Math.max(0, (0.2 - zPos) / 2.2);
      streak.position.set(
        streak.userData.laneX * (1 - pull * 0.82),
        streak.userData.laneY + (fanCenterY - streak.userData.laneY) * pull * 0.82,
        zPos
      );
      streak.material.opacity = Math.sin(p * Math.PI) * 0.45;
    });

    const targetLightIntensity = active.lights ? 3.4 : 0.35;
    interiorGrowLight.intensity += (targetLightIntensity - interiorGrowLight.intensity) * 0.1;
    bulbMat.emissiveIntensity = active.lights ? 1.55 : 0.15;
    growLightBeams.forEach((cone) => {
      cone.material.opacity = active.lights ? 0.13 + Math.sin(tSec * 3) * 0.015 : 0.0;
    });

    if (active.pump) {
      hoseMat.emissive.setHex(0x0284c7);
      hoseMat.emissiveIntensity = 0.25 + Math.sin(tSec * 6) * 0.1;
      sprinklerDroplets.forEach((drop) => {
        const p = (tSec * 1.45 + drop.userData.phase) % 1;
        const radius = p * 0.34;
        const arcY = Math.sin(p * Math.PI) * 0.11 - p * p * 0.12;
        drop.position.set(
          drop.userData.originX + drop.userData.dirX * radius,
          drop.userData.originY + arcY,
          drop.userData.originZ + drop.userData.dirZ * radius
        );
        drop.material.opacity = (1 - p) * 0.88;
      });
    } else {
      hoseMat.emissive.setHex(0x000000);
      hoseMat.emissiveIntensity = 0;
      sprinklerDroplets.forEach((drop) => {
        drop.material.opacity = 0;
      });
    }

    if (active.humidifier) {
      mistChamberMat.emissiveIntensity = 0.55 + Math.sin(tSec * 7) * 0.15;
      piezoMat.emissiveIntensity = 0.85;
      fogParticles.forEach((puff) => {
        const p = (tSec * 0.38 + puff.userData.phase) % 1;
        const s = puff.userData.stream;
        puff.position.set(
          -0.04 + s * (0.12 + p * 0.35) + puff.userData.driftX * p,
          1.06 + p * 0.32 + puff.userData.driftY * p,
          0.06 + p * 1.15
        );
        puff.scale.setScalar(0.55 + p * 2.2);
        puff.material.opacity = Math.sin(p * Math.PI) * 0.36;
      });
    } else {
      mistChamberMat.emissiveIntensity = 0.08;
      piezoMat.emissiveIntensity = 0.1;
      fogParticles.forEach((puff) => {
        puff.material.opacity = 0;
      });
    }

    cropClusters.forEach((cluster, idx) => {
      const baseScale = cluster.userData.baseMaturity || 1.0;
      const sway = Math.sin(tSec * 1.8 + idx * 0.7) * (active.fan ? 0.045 : 0.012);
      cluster.rotation.z = sway;
      cluster.scale.setScalar(baseScale * (1 + Math.sin(tSec * 1.4 + idx) * 0.012));
    });

    const camDistToRiver = Math.hypot(camera.position.x - riverPumpX, camera.position.z - riverPumpZ);
    updateSoundscape(
      tSec,
      active,
      fanCurrentSpeed,
      camDistToRiver,
      solarDoorOpen,
      systemState.envPreset === "night"
    );

    renderer.render(scene, camera);
  }

  function resetAllStates() {
    stopLiveDemo();
    setXrayMode(false);
    setSolarBoxState(false);
    setPcbBoxState(false);
    setInteriorMode(false);
    setDoorState(false);
    closeControlPanel();
    togglePhoneDrawer(false);
    hotspotCard.classList.remove("is-visible");
    specsModal.classList.remove("is-open");
    specsBtn.classList.remove("is-active");
    setSidebarOpen(true);

    systemState.lowBatteryFault = false;
    systemState.power.batSoc = 88;
    systemState.power.batVolts = 13.4;
    systemState.tankLevel = 86;
    autoRelayState.riverPump = false;
    systemState.manualActuators = {
      lights: false,
      fan: false,
      pump: false,
      humidifier: false,
      riverPump: false
    };

    systemState.harvestCount = 0;
    harvestCountEl.textContent = "0";
    setAutoGrowState(false);
    updateGrowthStage(24);
    selectCropSpecies("lettuce", false);

    systemState.lcdPage = 0;
    systemState.appScreen = "launcher";
    applyEnvironmentPreset("default", false);
    desiredLookTarget.copy(defaultLookTarget);
    Object.assign(targetOrbit, defaultOrbit);
    syncAllInterfaces();
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    backdrop.classList.add("is-open");
    document.body.style.overflow = "hidden";
    window.addEventListener("resize", resizeViewport);
    window.addEventListener("keydown", handleKeyDown);

    requestAnimationFrame(() => {
      windowEl.classList.add("is-visible");
      resizeViewport();
      updateGrowthStage(24);
      selectCropSpecies("lettuce", false);
      applyEnvironmentPreset("default", false);
      setSidebarOpen(true);
      togglePhoneDrawer(false);
      lastClockTick = performance.now();
      renderLoop(lastClockTick);
    });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    stopLiveDemo();
    setSoundEnabled(false);
    windowEl.classList.remove("is-visible");
    backdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    window.removeEventListener("resize", resizeViewport);
    window.removeEventListener("keydown", handleKeyDown);
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") close();
  }

  resetBtn.addEventListener("click", () => {
    playClickSound(600);
    stopLiveDemo();
    isInteriorView = false;
    interiorViewBtn.textContent = "Enter Interior";
    desiredLookTarget.copy(defaultLookTarget);
    Object.assign(targetOrbit, defaultOrbit);
  });

  resetAllBtn.addEventListener("click", () => {
    playClickSound(540);
    resetAllStates();
  });

  closeBtn.addEventListener("click", close);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });

  return { open, close };
}