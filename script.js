// Apply saved theme immediately on load (defaults to dark)
const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);

// Signature Preloader Animation
window.addEventListener('DOMContentLoaded', () => {
  const preloader = document.getElementById('preloader');
  const paths = document.querySelectorAll('.sig-path');

  // Measure exact pixel length of each SVG curve so the pen stroke draws smoothly
  paths.forEach((path) => {
    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    path.style.strokeDashoffset = length;
  });

  // Fade out preloader shortly after the slow incomplete "8" finishes drawing (~4.4s)
  setTimeout(() => {
    preloader.classList.add('hidden');
  }, 4400);
});

// Dark / Light Theme Toggle
const themeToggle = document.getElementById('themeToggle');
themeToggle.addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', nextTheme);
  localStorage.setItem('portfolio-theme', nextTheme);
});

// Set current year in footer
document.getElementById('year').textContent = new Date().getFullYear();

// Active pill state on scroll (Long Dynamic Island Nav)
const sections = document.querySelectorAll('section[id]');
const navItems = document.querySelectorAll('.nav-item');

window.addEventListener('scroll', () => {
  let currentSection = 'home';

  sections.forEach((section) => {
    const sectionTop = section.offsetTop - 160;
    if (window.scrollY >= sectionTop) {
      currentSection = section.getAttribute('id');
    }
  });

  navItems.forEach((item) => {
    item.classList.remove('active');
    if (item.getAttribute('href') === `#${currentSection}`) {
      item.classList.add('active');
    }
  });
});

// Copy email address button
const copyBtn = document.getElementById('copyEmailBtn');
const copyFeedback = document.getElementById('copyFeedback');

copyBtn.addEventListener('click', async () => {
  const email = copyBtn.getAttribute('data-email');
  try {
    await navigator.clipboard.writeText(email);
    copyFeedback.textContent = 'Email copied to clipboard!';
    setTimeout(() => {
      copyFeedback.textContent = '';
    }, 3000);
  } catch {
    copyFeedback.textContent = `Email: ${email}`;
  }
});