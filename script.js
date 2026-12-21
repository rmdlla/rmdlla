document.addEventListener("DOMContentLoaded", () => {
  /*
  ========================
  Section 0: Signature Loading Screen
  ========================
  */
  const preloader = document.getElementById("preloader");
  const sigPaths = document.querySelectorAll(".sig-path");

  sigPaths.forEach((path) => {
    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    path.style.strokeDashoffset = length;
  });

  if (preloader) {
    setTimeout(() => {
      preloader.classList.add("hidden");
    }, 4300);
  }

  /*
  ========================
  Section 1: Home Screen Typing Role Animation
  ========================
  */
  const typingRoleEl = document.getElementById("typingRole");
  if (typingRoleEl) {
    const roles = [
      "Computer Engineer",
      "Backend Developer",
      "Software Engineering / System Developer Associate",
      "Workflow Automation & Internal Tools Developer"
    ];

    let roleIndex = 0;
    let charIndex = roles[0].length;
    let isDeleting = true;

    const typeLoop = () => {
      const currentRole = roles[roleIndex];

      if (isDeleting) {
        charIndex--;
        typingRoleEl.textContent = currentRole.substring(0, charIndex);
      } else {
        charIndex++;
        typingRoleEl.textContent = currentRole.substring(0, charIndex);
      }

      let delay = isDeleting ? 34 : 62;

      if (!isDeleting && charIndex === currentRole.length) {
        delay = 2000;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        delay = 320;
      }

      setTimeout(typeLoop, delay);
    };

    setTimeout(typeLoop, 5200);
  }

  /*
  ========================
  Section 2: Dark / Light Theme Toggle
  ========================
  */
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("jj-portfolio-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    htmlEl.setAttribute("data-theme", savedTheme);
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = htmlEl.getAttribute("data-theme") || "dark";
      const next = current === "dark" ? "light" : "dark";
      htmlEl.setAttribute("data-theme", next);
      localStorage.setItem("jj-portfolio-theme", next);
      window.dispatchEvent(new Event("jj-theme-change"));
    });
  }

  /*
  ========================
  Section 3: Active Nav Pill Highlight on Scroll (Scroll-Spy)
  ========================
  */
  const sections = document.querySelectorAll("section[id]");
  const navItems = document.querySelectorAll(".nav-item");

  const updateActiveNav = () => {
    const scrollPos = window.scrollY + 180;
    sections.forEach((sec) => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      const id = sec.getAttribute("id");

      if (scrollPos >= top && scrollPos < top + height) {
        navItems.forEach((link) => {
          link.classList.remove("active");
          if (link.getAttribute("href") === `#${id}`) {
            link.classList.add("active");
          }
        });
      }
    });
  };

  window.addEventListener("scroll", updateActiveNav, { passive: true });
  updateActiveNav();

  /*
  ========================
  Section 4: Dynamic Footer Year & Copy Email to Clipboard
  ========================
  */
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  const copyBtn = document.getElementById("copyEmailBtn");
  const feedback = document.getElementById("copyFeedback");

  if (copyBtn && feedback) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.getAttribute("data-email");
      try {
        await navigator.clipboard.writeText(email);
        feedback.textContent = `Copied ${email} to clipboard!`;
      } catch (err) {
        feedback.textContent = `Email: ${email}`;
      }

      setTimeout(() => {
        feedback.textContent = "";
      }, 3500);
    });
  }

  /*
  ========================
  Section 5: About Me — Full-Width 3D WebGL Lanyard Badge (Still Until Stretched/Dragged)
  ========================
  */
  initVercel3DLanyard();
});

async function initVercel3DLanyard() {
  const container = document.getElementById("lanyardStage");
  const aboutSection = document.getElementById("about");
  const aboutRight = document.querySelector(".about-right");
  if (!container) return;

  // Load Three.js ES Module from CDN
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");

  const getSize = () => ({
    width: container.clientWidth || window.innerWidth,
    height: container.clientHeight || 580
  });

  let { width, height } = getSize();

  // Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 100);
  camera.position.set(0, -0.25, 11.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  // Studio Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.45);
  scene.add(ambientLight);

  const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.65);
  dirLight1.position.set(4, 6, 8);
  scene.add(dirLight1);

  const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.85);
  dirLight2.position.set(-5, 2, 5);
  scene.add(dirLight2);

  // Compute 3D X-coordinate centered over the right column (.about-right)
  function getAnchorWorldX() {
    if (!aboutRight || window.innerWidth <= 860) return 0;
    const stageRect = container.getBoundingClientRect();
    const rightRect = aboutRight.getBoundingClientRect();
    const rightCenterPx = rightRect.left + rightRect.width / 2 - stageRect.left;
    const ndcX = (rightCenterPx / stageRect.width) * 2 - 1;
    const visibleHalfW = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z * camera.aspect;
    return ndcX * visibleHalfW;
  }

  // Helper: Rounded Rectangle Path
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Generate High-DPI Front & Back Card Textures
  function createCardTextures(portraitImg) {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const W = 768;
    const H = 1080;

    // --- FRONT FACE CANVAS ---
    const frontCanvas = document.createElement("canvas");
    frontCanvas.width = W;
    frontCanvas.height = H;
    const fCtx = frontCanvas.getContext("2d");

    fCtx.fillStyle = isLight ? "#e6ecf4" : "#141720";
    fCtx.fillRect(0, 0, W, H);

    const topGlow = fCtx.createRadialGradient(W * 0.5, 140, 20, W * 0.5, 140, 480);
    topGlow.addColorStop(0, isLight ? "rgba(3, 105, 161, 0.14)" : "rgba(56, 189, 248, 0.18)");
    topGlow.addColorStop(1, "transparent");
    fCtx.fillStyle = topGlow;
    fCtx.fillRect(0, 0, W, H);

    fCtx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.28)" : "rgba(255, 255, 255, 0.16)";
    fCtx.lineWidth = 4;
    roundRect(fCtx, 18, 18, W - 36, H - 36, 44);
    fCtx.stroke();

    // Header Bar
    fCtx.font = "700 25px 'JetBrains Mono', monospace";
    fCtx.fillStyle = isLight ? "#0369a1" : "#38bdf8";
    fCtx.textAlign = "left";
    fCtx.fillText("DEV // PASS", 56, 130);
    fCtx.textAlign = "right";
    fCtx.fillText("2026", W - 56, 130);

    // Portrait Photo Frame
    const imgW = 360;
    const imgH = 420;
    const imgX = (W - imgW) / 2;
    const imgY = 175;

    fCtx.save();
    roundRect(fCtx, imgX, imgY, imgW, imgH, 32);
    fCtx.clip();

    if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
      const sx = portraitImg.naturalWidth * 0.34;
      const sy = portraitImg.naturalHeight * 0.24;
      const sw = portraitImg.naturalWidth * 0.56;
      const sh = portraitImg.naturalHeight * 0.52;
      fCtx.drawImage(portraitImg, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
    } else {
      fCtx.fillStyle = "#1e293b";
      fCtx.fillRect(imgX, imgY, imgW, imgH);
    }
    fCtx.restore();

    fCtx.strokeStyle = isLight ? "#0369a1" : "rgba(56, 189, 248, 0.55)";
    fCtx.lineWidth = 5;
    roundRect(fCtx, imgX, imgY, imgW, imgH, 32);
    fCtx.stroke();

    // Name & Role
    fCtx.textAlign = "center";
    fCtx.fillStyle = isLight ? "#090d16" : "#f8fafc";
    fCtx.font = "700 44px 'Space Grotesk', sans-serif";
    fCtx.fillText("JOMARI JUMAWAN", W / 2, 672);

    fCtx.fillStyle = isLight ? "#1e293b" : "#94a3b8";
    fCtx.font = "600 24px 'JetBrains Mono', monospace";
    fCtx.fillText("Computer Engineer • Software Dev", W / 2, 718);

    // Status Pill
    const pillW = 360;
    const pillH = 50;
    fCtx.fillStyle = isLight ? "rgba(3, 105, 161, 0.14)" : "rgba(56, 189, 248, 0.12)";
    roundRect(fCtx, (W - pillW) / 2, 755, pillW, pillH, 25);
    fCtx.fill();

    fCtx.strokeStyle = isLight ? "rgba(3, 105, 161, 0.35)" : "rgba(56, 189, 248, 0.25)";
    fCtx.lineWidth = 2;
    roundRect(fCtx, (W - pillW) / 2, 755, pillW, pillH, 25);
    fCtx.stroke();

    fCtx.fillStyle = isLight ? "#0369a1" : "#38bdf8";
    fCtx.beginPath();
    fCtx.arc(W / 2 - 138, 780, 8, 0, Math.PI * 2);
    fCtx.fill();

    fCtx.fillStyle = isLight ? "#090d16" : "#f1f5f9";
    fCtx.font = "700 20px 'JetBrains Mono', monospace";
    fCtx.fillText("AVAILABLE FOR ROLES", W / 2 + 12, 787);

    // Dashed Divider & Barcode
    fCtx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.28)" : "rgba(255, 255, 255, 0.16)";
    fCtx.lineWidth = 3;
    fCtx.setLineDash([10, 10]);
    fCtx.beginPath();
    fCtx.moveTo(64, 855);
    fCtx.lineTo(W - 64, 855);
    fCtx.stroke();
    fCtx.setLineDash([]);

    const barPattern = [4, 2, 8, 3, 3, 6, 2, 4, 8, 2, 5, 3, 7, 2, 4, 3, 8, 2, 5, 4, 3, 7, 2, 6];
    let bx = 144;
    fCtx.fillStyle = isLight ? "#090d16" : "#cbd5e1";
    for (let i = 0; i < barPattern.length; i++) {
      const bw = barPattern[i] * 2.4;
      if (i % 2 === 0) {
        fCtx.fillRect(bx, 888, bw, 66);
      }
      bx += bw + 6;
    }

    fCtx.fillStyle = isLight ? "#1e293b" : "#94a3b8";
    fCtx.font = "600 22px 'JetBrains Mono', monospace";
    fCtx.fillText("ID-NO // RMDLLA-0026", W / 2, 1002);

    // --- BACK FACE CANVAS ---
    const backCanvas = document.createElement("canvas");
    backCanvas.width = W;
    backCanvas.height = H;
    const bCtx = backCanvas.getContext("2d");

    bCtx.fillStyle = isLight ? "#e6ecf4" : "#141720";
    bCtx.fillRect(0, 0, W, H);

    bCtx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.28)" : "rgba(255, 255, 255, 0.16)";
    bCtx.lineWidth = 4;
    roundRect(bCtx, 18, 18, W - 36, H - 36, 44);
    bCtx.stroke();

    // Magnetic Stripe
    bCtx.fillStyle = "#090b10";
    bCtx.fillRect(18, 105, W - 36, 86);

    bCtx.textAlign = "left";
    bCtx.fillStyle = isLight ? "#0369a1" : "#38bdf8";
    bCtx.font = "700 24px 'JetBrains Mono', monospace";
    bCtx.fillText("DEVELOPER CREDENTIALS", 60, 260);

    const specs = [
      { k: "ALMA MATER", v: "PLSP — BS Computer Engineering" },
      { k: "AWARD", v: "Best Design Project" },
      { k: "CORE STACK", v: "Python, JS, SQL, Apps Script" },
      { k: "LOCATION", v: "San Pablo City, Laguna, PH" }
    ];

    let sy = 335;
    specs.forEach((item) => {
      bCtx.fillStyle = isLight ? "#334155" : "#94a3b8";
      bCtx.font = "700 20px 'JetBrains Mono', monospace";
      bCtx.fillText(item.k, 60, sy);

      bCtx.fillStyle = isLight ? "#090d16" : "#f8fafc";
      bCtx.font = "700 30px 'Space Grotesk', sans-serif";
      bCtx.fillText(item.v, 60, sy + 44);

      bCtx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.16)" : "rgba(255, 255, 255, 0.1)";
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(60, sy + 72);
      bCtx.lineTo(W - 60, sy + 72);
      bCtx.stroke();

      sy += 126;
    });

    // Authorized Signature Box
    bCtx.fillStyle = isLight ? "rgba(15, 23, 42, 0.06)" : "rgba(255, 255, 255, 0.04)";
    roundRect(bCtx, 60, 865, W - 120, 130, 24);
    bCtx.fill();

    bCtx.fillStyle = isLight ? "#334155" : "#94a3b8";
    bCtx.font = "700 18px 'JetBrains Mono', monospace";
    bCtx.fillText("AUTHORIZED SIGNATURE", 90, 938);

    bCtx.save();
    bCtx.translate(415, 862);
    bCtx.scale(0.88, 0.88);
    bCtx.strokeStyle = isLight ? "#090d16" : "#f8fafc";
    bCtx.lineWidth = 7;
    bCtx.lineCap = "round";
    bCtx.lineJoin = "round";
    const p1 = new Path2D(
      "M 108 62 C 84 85, 76 112, 86 122 C 95 130, 106 118, 107 62 C 107 105, 107 148, 104 176 C 101 196, 86 198, 78 186 C 70 172, 82 138, 114 114 C 122 108, 128 106, 124 116 C 118 128, 126 134, 134 126 C 140 120, 138 110, 130 112 C 138 114, 144 106, 146 108 C 147 116, 144 128, 143 132 C 146 120, 154 108, 158 108 C 161 116, 158 128, 157 132 C 160 120, 168 108, 172 108 C 175 116, 173 128, 178 130 C 184 132, 192 122, 193 114 C 184 112, 176 120, 178 128 C 180 134, 190 128, 194 116 C 194 126, 198 132, 204 128 C 210 124, 213 108, 212 102 C 210 98, 206 104, 210 110 C 215 116, 224 114, 232 102 C 230 116, 229 128, 235 130 C 242 132, 250 118, 255 102 C 252 116, 252 128, 260 128 C 267 128, 272 122, 275 116"
    );
    const p2 = new Path2D(
      "M 180 62 C 168 48, 148 56, 150 72 C 152 88, 174 96, 178 120 C 184 152, 178 184, 154 186 C 134 188, 130 158, 146 130 C 160 106, 192 84, 216 64"
    );
    bCtx.stroke(p1);
    bCtx.stroke(p2);
    bCtx.restore();

    const frontTex = new THREE.CanvasTexture(frontCanvas);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = 8;

    const backTex = new THREE.CanvasTexture(backCanvas);
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = 8;

    return { frontTex, backTex };
  }

  // Crisp Woven Lanyard Strap Texture: "JJ Rmdlla // Dev"
  function createBandTexture() {
    const bandCanvas = document.createElement("canvas");
    bandCanvas.width = 512;
    bandCanvas.height = 128;
    const ctx = bandCanvas.getContext("2d");

    ctx.fillStyle = "#161922";
    ctx.fillRect(0, 0, 512, 128);

    // Woven Accent Stitching Borders
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(0, 6, 512, 4);
    ctx.fillRect(0, 118, 512, 4);

    // Custom Lanyard Print
    ctx.fillStyle = "#f4f4f6";
    ctx.font = "700 28px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("JJ Rmdlla // Dev", 256, 64);

    const tex = new THREE.CanvasTexture(bandCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(2.2, 1);
    return tex;
  }

  // Load Portrait Image & Refresh Card Textures
  const portraitImg = new Image();
  portraitImg.src = "portrait.jpg";

  let { frontTex, backTex } = createCardTextures(portraitImg);

  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    roughness: 0.58,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });

  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: 0.58,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });

  portraitImg.onload = () => {
    const updated = createCardTextures(portraitImg);
    frontMat.map = updated.frontTex;
    backMat.map = updated.backTex;
    frontMat.needsUpdate = true;
    backMat.needsUpdate = true;
  };

  window.addEventListener("jj-theme-change", () => {
    const updated = createCardTextures(portraitImg);
    frontMat.map = updated.frontTex;
    backMat.map = updated.backTex;
    frontMat.needsUpdate = true;
    backMat.needsUpdate = true;
  });

  // Full-Size 3D Rounded Card Geometry WITH Real Physical Punched Slot Hole
  const cardW = 2.08;
  const cardH = 2.92;
  const cardR = 0.16;
  const cardDepth = 0.04;

  const shape = new THREE.Shape();
  const x0 = -cardW / 2;
  const y0 = -cardH / 2;
  shape.moveTo(x0 + cardR, y0);
  shape.lineTo(x0 + cardW - cardR, y0);
  shape.quadraticCurveTo(x0 + cardW, y0, x0 + cardW, y0 + cardR);
  shape.lineTo(x0 + cardW, y0 + cardH - cardR);
  shape.quadraticCurveTo(x0 + cardW, y0 + cardH, x0 + cardW - cardR, y0 + cardH);
  shape.lineTo(x0 + cardR, y0 + cardH);
  shape.quadraticCurveTo(x0, y0 + cardH, x0, y0 + cardH - cardR);
  shape.lineTo(x0, y0 + cardR);
  shape.quadraticCurveTo(x0, y0, x0 + cardR, y0);

  // Actual Physical Punched Lanyard Slot Hole at Top Center of Card
  const slotW = 0.34;
  const slotH = 0.068;
  const slotR = slotH / 2;
  const slotY = cardH / 2 - 0.155;
  const slotHole = new THREE.Path();
  slotHole.moveTo(-slotW / 2 + slotR, slotY - slotH / 2);
  slotHole.lineTo(slotW / 2 - slotR, slotY - slotH / 2);
  slotHole.absarc(slotW / 2 - slotR, slotY, slotR, -Math.PI / 2, Math.PI / 2, false);
  slotHole.lineTo(-slotW / 2 + slotR, slotY + slotH / 2);
  slotHole.absarc(-slotW / 2 + slotR, slotY, slotR, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.holes.push(slotHole);

  const edgeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: cardDepth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3
  });
  edgeGeo.translate(0, 0, -cardDepth / 2);

  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: 0x222836,
    roughness: 0.35,
    metalness: 0.25,
    clearcoat: 0.8
  });

  const faceGeo = new THREE.ShapeGeometry(shape);
  const posAttr = faceGeo.attributes.position;
  const uvAttr = faceGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const u = (posAttr.getX(i) + cardW / 2) / cardW;
    const v = (posAttr.getY(i) + cardH / 2) / cardH;
    uvAttr.setXY(i, u, v);
  }

  // Card Group & Realistic Lanyard Hardware Assembly
  const cardGroup = new THREE.Group();
  scene.add(cardGroup);

  const cardBody = new THREE.Group();
  cardBody.position.set(0, -1.465, 0);
  cardGroup.add(cardBody);

  const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
  cardBody.add(edgeMesh);

  const faceZ = cardDepth / 2 + 0.014;

  const frontMesh = new THREE.Mesh(faceGeo, frontMat);
  frontMesh.position.z = faceZ;
  cardBody.add(frontMesh);

  const backMesh = new THREE.Mesh(faceGeo, backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -faceZ;
  cardBody.add(backMesh);

  // Realistic Brushed Chrome Hardware + Folded Fabric Strap Crimp
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    metalness: 0.9,
    roughness: 0.2
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.85,
    roughness: 0.28
  });

  const crimpMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    roughness: 0.7,
    metalness: 0.1
  });

  const clipGroup = new THREE.Group();
  clipGroup.position.set(0, 0, 0);
  cardGroup.add(clipGroup);

  const fabricCrimp = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.08, 0.045), crimpMat);
  fabricCrimp.position.y = 0.21;
  clipGroup.add(fabricCrimp);

  const metalClamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.055), metalMat);
  metalClamp.position.y = 0.155;
  clipGroup.add(metalClamp);

  const swivelBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.06, 16), darkMetalMat);
  swivelBarrel.position.y = 0.105;
  clipGroup.add(swivelBarrel);

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 12, 28), metalMat);
  ringMesh.position.y = 0.035;
  clipGroup.add(ringMesh);

  const claspBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.08, 16), metalMat);
  claspBody.position.y = -0.035;
  clipGroup.add(claspBody);

  const hookLoop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 12, 28), metalMat);
  hookLoop.rotation.y = Math.PI / 2;
  hookLoop.position.set(0, -0.125, 0);
  clipGroup.add(hookLoop);

  // 3D Woven Lanyard Ribbon
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3()
  ]);

  const bandTex = createBandTexture();
  const bandMat = new THREE.MeshStandardMaterial({
    map: bandTex,
    roughness: 0.65,
    metalness: 0.1,
    side: THREE.DoubleSide
  });

  const ribbonSegments = 32;
  const ribbonWidth = 0.3;
  const bandGeo = new THREE.PlaneGeometry(1, ribbonWidth, ribbonSegments, 1);
  const bandMesh = new THREE.Mesh(bandGeo, bandMat);
  bandMesh.frustumCulled = false;
  scene.add(bandMesh);

  // 4-Joint Rope Chain — Starts Tucked Above View Until #about Is Reached
  let anchorX = getAnchorWorldX();
  const anchorY = 3.1;
  const segLength = 0.62;
  let hasDropped = false;

  const joints = [
    { pos: new THREE.Vector3(anchorX, anchorY + 3.4, 0), old: new THREE.Vector3(anchorX, anchorY + 3.4, 0), fixed: true },
    { pos: new THREE.Vector3(anchorX, anchorY + 3.4, 0), old: new THREE.Vector3(anchorX, anchorY + 3.4, 0), fixed: false },
    { pos: new THREE.Vector3(anchorX, anchorY + 3.4, 0), old: new THREE.Vector3(anchorX, anchorY + 3.4, 0), fixed: false },
    { pos: new THREE.Vector3(anchorX, anchorY + 3.4, 0), old: new THREE.Vector3(anchorX, anchorY + 3.4, 0), fixed: false }
  ];

  // Rotational Inertia & Flip State
  const cardRot = new THREE.Vector3(0, 0, 0);
  const cardAngVel = new THREE.Vector3(0, 0, 0);
  let targetFlipY = 0;

  // Trigger One-Time Drop From Above When Scrolling Into About Me
  function triggerInitialDrop() {
    if (hasDropped) return;
    hasDropped = true;
    anchorX = getAnchorWorldX();

    joints[0].pos.set(anchorX, anchorY, 0);
    joints[0].old.set(anchorX, anchorY, 0);

    // Start coiled at the top anchor so gravity drops it smoothly into center
    joints[1].pos.set(anchorX + 0.08, anchorY + 0.55, 0.12);
    joints[1].old.set(anchorX, anchorY + 0.65, 0);

    joints[2].pos.set(anchorX + 0.16, anchorY + 1.15, 0.24);
    joints[2].old.set(anchorX + 0.04, anchorY + 1.28, 0.08);

    joints[3].pos.set(anchorX + 0.24, anchorY + 1.75, 0.35);
    joints[3].old.set(anchorX + 0.08, anchorY + 1.9, 0.14);

    cardAngVel.set(-0.04, 0.18, -0.05);
  }

  if (aboutSection && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasDropped) {
            triggerInitialDrop();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.28 }
    );
    observer.observe(aboutSection);
  } else {
    triggerInitialDrop();
  }

  // Pointer Raycast & Unproject Drag Interaction
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const vec = new THREE.Vector3();
  const dir = new THREE.Vector3();
  let draggedOffset = null;
  let pointerDownPos = { x: 0, y: 0 };
  let isHovered = false;

  function updatePointerNDC(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  window.addEventListener("pointerdown", (e) => {
    if (!hasDropped) return;
    updatePointerNDC(e);
    if (pointer.x < -1 || pointer.x > 1 || pointer.y < -1 || pointer.y > 1) return;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects([edgeMesh, frontMesh, backMesh], false);

    if (hits.length > 0) {
      e.preventDefault();
      pointerDownPos = { x: e.clientX, y: e.clientY };
      vec.copy(hits[0].point).sub(joints[3].pos);
      draggedOffset = vec.clone();
      document.body.style.cursor = "grabbing";
    }
  });

  window.addEventListener("pointermove", (e) => {
    if (!hasDropped) return;
    updatePointerNDC(e);

    if (draggedOffset) {
      vec.set(pointer.x, pointer.y, 0.5).unproject(camera);
      dir.copy(vec).sub(camera.position).normalize();
      vec.add(dir.multiplyScalar(camera.position.length()));

      // Allow wide stretch & swing across the section when dragged
      const targetX = Math.max(-5.2, Math.min(5.2, vec.x - draggedOffset.x));
      const targetY = Math.max(-0.55, Math.min(2.75, vec.y - draggedOffset.y));

      const dx = targetX - joints[3].pos.x;
      joints[3].old.copy(joints[3].pos);
      joints[3].pos.set(targetX, targetY, 0.2);

      cardAngVel.y += dx * 0.16;
    } else {
      if (pointer.x < -1 || pointer.x > 1 || pointer.y < -1 || pointer.y > 1) {
        if (isHovered) {
          isHovered = false;
          document.body.style.cursor = "";
        }
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([edgeMesh, frontMesh, backMesh], false);
      const hoveringCard = hits.length > 0;
      if (hoveringCard !== isHovered) {
        isHovered = hoveringCard;
        document.body.style.cursor = isHovered ? "grab" : "";
      }
    }
  });

  window.addEventListener("pointerup", (e) => {
    if (!draggedOffset) return;
    const distMoved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    draggedOffset = null;
    document.body.style.cursor = isHovered ? "grab" : "";

    if (distMoved < 6) {
      targetFlipY = targetFlipY === 0 ? Math.PI : 0;
    }
  });

  // Update 3D Ribbon Mesh Vertices
  function updateRibbonMesh(points) {
    const pos = bandGeo.attributes.position;
    const halfW = ribbonWidth * 0.5;
    const stride = ribbonSegments + 1;
    const tangent = new THREE.Vector3();
    const normal = new THREE.Vector3();

    for (let i = 0; i <= ribbonSegments; i++) {
      const p = points[i];
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(ribbonSegments, i + 1)];

      tangent.subVectors(next, prev);
      if (tangent.lengthSq() < 1e-6) {
        tangent.set(0, 1, 0);
      } else {
        tangent.normalize();
      }

      normal.set(-tangent.y, tangent.x, 0).normalize();

      const topIdx = i;
      const botIdx = stride + i;

      pos.setXYZ(topIdx, p.x + normal.x * halfW, p.y + normal.y * halfW, p.z - 0.01);
      pos.setXYZ(botIdx, p.x - normal.x * halfW, p.y - normal.y * halfW, p.z - 0.01);
    }

    pos.needsUpdate = true;
    bandGeo.computeVertexNormals();
  }

  // Handle Window Resize
  window.addEventListener("resize", () => {
    const nextSize = getSize();
    width = nextSize.width;
    height = nextSize.height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    anchorX = getAnchorWorldX();
  });

  // Main 60fps Physics & Render Loop (Drops Once on Scroll, Then Stays Still Until Stretched)
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.033);

    anchorX = getAnchorWorldX();

    if (!hasDropped) {
      // Keep completely tucked above the viewport until #about scrolls into view
      for (let i = 0; i < joints.length; i++) {
        joints[i].pos.set(anchorX, anchorY + 3.4, 0);
        joints[i].old.copy(joints[i].pos);
      }
    } else {
      const gravity = -17.5 * dt * dt;
      const damping = 0.895;

      for (let i = 1; i < joints.length; i++) {
        if (draggedOffset && i === 3) continue;
        const j = joints[i];
        const vx = (j.pos.x - j.old.x) * damping;
        const vy = (j.pos.y - j.old.y) * damping;
        const vz = (j.pos.z - j.old.z) * damping;

        j.old.copy(j.pos);

        j.pos.x += vx;
        j.pos.y += vy + gravity;
        j.pos.z += vz * 0.86;
      }

      const constraintIters = draggedOffset ? 8 : 12;
      for (let iter = 0; iter < constraintIters; iter++) {
        joints[0].pos.set(anchorX, anchorY, 0);

        for (let i = 0; i < joints.length - 1; i++) {
          const a = joints[i];
          const b = joints[i + 1];
          const diff = new THREE.Vector3().subVectors(b.pos, a.pos);
          const dist = diff.length() || 0.0001;
          const correction = (segLength - dist) / dist;
          const stiffness = draggedOffset ? 0.35 : 0.48;
          diff.multiplyScalar(correction * stiffness);

          if (!a.fixed) a.pos.sub(diff);
          if (!(draggedOffset && i + 1 === 3)) b.pos.add(diff);
        }
      }

      // Snap residual micro-motion to zero once settled so ID stays rock-steady until dragged
      if (!draggedOffset) {
        let maxSpeed = 0;
        for (let i = 1; i < joints.length; i++) {
          maxSpeed = Math.max(maxSpeed, joints[i].pos.distanceTo(joints[i].old));
        }
        if (maxSpeed < 0.0006 && Math.abs(joints[3].pos.x - anchorX) < 0.015) {
          for (let i = 1; i < joints.length; i++) {
            joints[i].pos.set(anchorX, anchorY - segLength * i, 0);
            joints[i].old.copy(joints[i].pos);
          }
        }
      }
    }

    const j3 = joints[3].pos;
    const j2 = joints[2].pos;
    cardGroup.position.copy(j3);

    const swingZ = Math.atan2(j3.x - j2.x, Math.max(0.25, j2.y - j3.y));

    const desiredY = targetFlipY;
    const desiredX = 0;

    cardAngVel.y = (cardAngVel.y + (desiredY - cardRot.y) * 0.08) * 0.82;
    cardAngVel.x = (cardAngVel.x + (desiredX - cardRot.x) * 0.08) * 0.82;
    cardAngVel.z = (cardAngVel.z + (swingZ * 0.75 - cardRot.z) * 0.12) * 0.8;

    cardRot.add(cardAngVel);
    cardGroup.rotation.set(cardRot.x, cardRot.y, cardRot.z);
    cardGroup.updateMatrixWorld(true);

    // Terminate the woven ribbon cleanly inside the folded fabric crimp sleeve
    const strapEnd = new THREE.Vector3(0, 0.21, 0).applyMatrix4(cardGroup.matrixWorld);
    curve.points[0].copy(strapEnd);
    curve.points[1].copy(joints[2].pos);
    curve.points[2].copy(joints[1].pos);
    curve.points[3].copy(joints[0].pos);
    updateRibbonMesh(curve.getPoints(ribbonSegments));

    renderer.render(scene, camera);
  }

  animate();
}