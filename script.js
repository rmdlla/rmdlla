document.addEventListener("DOMContentLoaded", () => {
  // 1. Signature Preloader Animation Setup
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

  // 2. Typing & Erasing Role Animation in Hero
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

  // 3. Elastic Lanyard Physics + Smooth 3D Swing-Spin & Click-Flip (video_1.mp4 style)
  const aboutSection = document.getElementById("about");
  const stage = document.getElementById("lanyardStage");
  const canvas = document.getElementById("lanyardCanvas");
  const badgeAssembly = document.getElementById("badgeAssembly");
  const idCard = document.getElementById("interactiveIdCard");
  const glareFront = document.getElementById("idGlareFront");
  const glareBack = document.getElementById("idGlareBack");

  if (stage && canvas && badgeAssembly && idCard) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const STAGE_W = 360;
    const STAGE_H = 590;
    canvas.width = STAGE_W * dpr;
    canvas.height = STAGE_H * dpr;
    ctx.scale(dpr, dpr);

    const anchorX = STAGE_W / 2;
    const restTipX = anchorX;
    const restTipY = 148;

    // Position & velocity of the lanyard clip
    let tipX = restTipX;
    let tipY = restTipY;
    let velX = 0;
    let velY = 0;

    let isDragging = false;
    let hasDragged = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let startClientX = 0;
    let startClientY = 0;
    let lastDragX = restTipX;

    // Smooth 3D orientation & rotational inertia
    let tiltX = 0;
    let tiltY = 0;
    let targetTiltX = 0;
    let targetTiltY = 0;
    let spinY = 0;
    let spinVelY = 0;
    let timeTick = 0;

    // Smooth elastic drop from above
    const triggerDropFromAbove = () => {
      tipX = restTipX + 24;
      tipY = -190;
      velX = 0;
      velY = 0;
      spinY = -24;
      spinVelY = 0;
    };

    // Trigger drop when viewer scrolls into About Me
    let hasEnteredAbout = false;
    if (aboutSection && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !hasEnteredAbout) {
              hasEnteredAbout = true;
              triggerDropFromAbove();
            } else if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
              hasEnteredAbout = false;
            }
          });
        },
        { threshold: 0.2 }
      );
      observer.observe(aboutSection);
    } else {
      triggerDropFromAbove();
    }

    // Replay drop when "About Me" link is clicked
    document.querySelectorAll('a[href="#about"]').forEach((link) => {
      link.addEventListener("click", () => {
        setTimeout(triggerDropFromAbove, 160);
      });
    });

    // Pointer Grab & Elastic Stretch
    idCard.addEventListener("pointerdown", (e) => {
      isDragging = true;
      hasDragged = false;
      startClientX = e.clientX;
      startClientY = e.clientY;
      lastDragX = tipX;

      const stageRect = stage.getBoundingClientRect();
      dragOffsetX = e.clientX - stageRect.left - tipX;
      dragOffsetY = e.clientY - stageRect.top - tipY;
      velX = 0;
      velY = 0;

      idCard.setPointerCapture(e.pointerId);
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startClientX;
      const dy = e.clientY - startClientY;

      if (Math.hypot(dx, dy) > 6) {
        hasDragged = true;
      }

      const stageRect = stage.getBoundingClientRect();
      const rawX = e.clientX - stageRect.left - dragOffsetX;
      const rawY = e.clientY - stageRect.top - dragOffsetY;

      // Allow generous elastic pull in all directions while keeping card visible
      const nextX = Math.max(-20, Math.min(STAGE_W + 20, rawX));
      const nextY = Math.max(30, Math.min(STAGE_H - 220, rawY));

      // Track smooth drag velocity for natural release throw & Y-axis spin
      velX = (nextX - tipX) * 0.65;
      velY = (nextY - tipY) * 0.65;

      // Dragging sideways imparts gentle, fluid 3D spin torque (just like 00:14.250 in video_1)
      const dragDeltaX = nextX - lastDragX;
      lastDragX = nextX;
      spinVelY += Math.max(-3.5, Math.min(3.5, dragDeltaX * 0.16));

      tipX = nextX;
      tipY = nextY;
    });

    const releasePointer = (e) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        if (e && e.pointerId !== undefined) {
          idCard.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}

      // Quick tap without dragging -> clean 180° flip between Front & Back
      if (!hasDragged) {
        idCard.classList.toggle("is-flipped");
      }
    };

    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);

    // Subtle 3D Hover Tilt + Specular Glare
    idCard.addEventListener("mousemove", (e) => {
      const rect = idCard.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      targetTiltX = ((y - rect.height / 2) / (rect.height / 2)) * -10;
      targetTiltY = ((x - rect.width / 2) / (rect.width / 2)) * 10;

      const percentX = ((x / rect.width) * 100).toFixed(1);
      const percentY = ((y / rect.height) * 100).toFixed(1);
      const glareGradient = `radial-gradient(circle at ${percentX}% ${percentY}%, rgba(255, 255, 255, 0.26) 0%, rgba(56, 189, 248, 0.09) 38%, transparent 70%)`;

      if (glareFront) glareFront.style.background = glareGradient;
      if (glareBack) glareBack.style.background = glareGradient;
    });

    idCard.addEventListener("mouseleave", () => {
      targetTiltX = 0;
      targetTiltY = 0;
    });

    idCard.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        idCard.classList.toggle("is-flipped");
      }
    });

    // Draw smooth elastic woven fabric strap from top anchor to the badge clip
    const drawWovenStrap = (ctrlX, ctrlY, endX, endY) => {
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const strapWidth = 26;

      ctx.save();
      ctx.lineCap = "round";

      // Soft drop shadow
      ctx.beginPath();
      ctx.moveTo(anchorX, -20);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.14)" : "rgba(0, 0, 0, 0.5)";
      ctx.lineWidth = strapWidth + 4;
      ctx.stroke();

      // Main woven ribbon
      const grad = ctx.createLinearGradient(0, 0, 0, Math.max(150, endY));
      if (isLight) {
        grad.addColorStop(0, "rgba(15, 23, 42, 0.15)");
        grad.addColorStop(0.28, "#1e293b");
        grad.addColorStop(1, "#0f172a");
      } else {
        grad.addColorStop(0, "rgba(24, 27, 36, 0.2)");
        grad.addColorStop(0.28, "#1e222d");
        grad.addColorStop(1, "#12151c");
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = strapWidth;
      ctx.stroke();

      // Accent edge stitching
      ctx.strokeStyle = isLight ? "rgba(2, 132, 199, 0.45)" : "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Printed text along the strap ("RMDLLA // DEV")
      const midX = 0.25 * anchorX + 0.5 * ctrlX + 0.25 * endX;
      const midY = 0.25 * (-20) + 0.5 * ctrlY + 0.25 * endY;
      const tangentAngle = Math.atan2(endY - (-20), endX - anchorX);

      if (midY > 18) {
        ctx.save();
        ctx.translate(midX, midY);
        ctx.rotate(tangentAngle - Math.PI / 2);
        ctx.font = "600 7.5px 'JetBrains Mono', monospace";
        ctx.fillStyle = "rgba(244, 244, 246, 0.82)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("RMDLLA // DEV", 0, 0);
        ctx.restore();
      }

      ctx.restore();
    };

    // Main 60fps Elastic Spring + Smooth 3D Spin Loop
    const stepPhysics = () => {
      timeTick += 0.022;

      if (!isDragging) {
        // Elastic spring-damper: smooth fall + lively bounce-back on pull!
        const stiffness = 0.052;
        const damping = 0.87;

        const targetX = restTipX + Math.sin(timeTick) * 3;
        const targetY = restTipY;

        velX = (velX + (targetX - tipX) * stiffness) * damping;
        velY = (velY + (targetY - tipY) * stiffness) * damping;

        tipX += velX;
        tipY += velY;
      }

      // Smoothly damped 3D Y-axis rotation (glides around smoothly when flung, never jitters)
      spinVelY += -spinY * 0.045;
      spinVelY *= 0.89;
      spinY += spinVelY;

      tiltX += (targetTiltX - tiltX) * 0.12;
      tiltY += (targetTiltY - tiltY) * 0.12;

      // Natural pendulum tilt angle from top anchor to clip
      const pendulumRad = Math.atan2(tipX - anchorX, Math.max(85, tipY));
      const pendulumDeg = -((pendulumRad * 180) / Math.PI) * 0.72;

      // Curved cloth control point gives realistic fabric drape during swings
      const ctrlX = (anchorX + tipX) * 0.5 - velX * 1.1;
      const ctrlY = Math.max(0, tipY * 0.5);

      const assemblyX = tipX - 140;
      const assemblyY = tipY - 8;

      badgeAssembly.style.transform = `translate3d(${assemblyX.toFixed(2)}px, ${assemblyY.toFixed(2)}px, 0) rotateZ(${pendulumDeg.toFixed(2)}deg)`;

      const cardScale = isDragging ? 1.025 : 1;
      const finalRotY = tiltY + spinY;
      idCard.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${finalRotY.toFixed(2)}deg) scale(${cardScale})`;

      drawWovenStrap(ctrlX, ctrlY, tipX, tipY);
      requestAnimationFrame(stepPhysics);
    };

    stepPhysics();
  }

  // 4. Dark / Light Theme Toggle with LocalStorage Persistence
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
    });
  }

  // 5. Active Nav Pill Highlight on Scroll (Scroll-Spy)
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

  // 6. Dynamic Footer Year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 7. Copy Email to Clipboard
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
});