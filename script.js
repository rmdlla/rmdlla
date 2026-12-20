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
    let isDeleting = true; // Starts after initial pause on "Computer Engineer"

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
        // Pause cleanly so visitors can read the full title
        delay = 2000;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        delay = 320;
      }

      setTimeout(typeLoop, delay);
    };

    // Wait until preloader finishes before starting the erase/type cycle
    setTimeout(typeLoop, 5200);
  }

  // 3. Dark / Light Theme Toggle with LocalStorage Persistence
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

  // 4. Active Nav Pill Highlight on Scroll (Scroll-Spy)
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

  // 5. Dynamic Footer Year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 6. Copy Email to Clipboard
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