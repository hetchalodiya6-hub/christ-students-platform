// Navbar scroll
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar && navbar.classList.toggle('scrolled', window.scrollY > 40);
});

// Hamburger
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
hamburger && hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  hamburger.classList.toggle('open');
});

// Animated counters
function animateCount(el) {
  const target = +el.dataset.target;
  let current = 0;
  const step = target / 60;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) { el.textContent = target.toLocaleString() + '+'; clearInterval(timer); }
    else el.textContent = Math.floor(current).toLocaleString();
  }, 20);
}
const counters = document.querySelectorAll('.stat-num');
const counterObserver = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { animateCount(e.target); counterObserver.unobserve(e.target); } });
}, { threshold: 0.5 });
counters.forEach(c => counterObserver.observe(c));

// Fade-in on scroll
const faders = document.querySelectorAll('.fade-in, .feature-card, .update-card, .testimonial-card, .resource-card, .post-card, .event-card, .place-card');
const fadeObserver = new IntersectionObserver(entries => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => e.target.classList.add('visible'), (e.target.dataset.delay || 0));
      fadeObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });
faders.forEach(f => { f.classList.add('fade-in'); fadeObserver.observe(f); });

// Search
function handleSearch() {
  const q = document.getElementById('heroSearch')?.value.trim();
  if (q) window.location.href = `notes.html?q=${encodeURIComponent(q)}`;
}
document.getElementById('heroSearch')?.addEventListener('keydown', e => { if (e.key === 'Enter') handleSearch(); });

// Auth tabs
function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.add('hidden'));
  document.getElementById('tab-' + tab)?.classList.add('active');
  document.getElementById('form-' + tab)?.classList.remove('hidden');
}
window.switchTab = switchTab;

// Particle canvas
(function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.style.cssText = `position:absolute;width:${Math.random()*3+1}px;height:${Math.random()*3+1}px;
      background:rgba(168,85,247,${Math.random()*0.5+0.2});border-radius:50%;
      left:${Math.random()*100}%;top:${Math.random()*100}%;
      animation:float${i%3} ${Math.random()*6+4}s ease-in-out infinite;`;
    container.appendChild(p);
  }
  const style = document.createElement('style');
  style.textContent = `
    @keyframes float0{0%,100%{transform:translateY(0);}50%{transform:translateY(-20px);}}
    @keyframes float1{0%,100%{transform:translateY(0) translateX(0);}50%{transform:translateY(-15px) translateX(10px);}}
    @keyframes float2{0%,100%{transform:translateY(0) translateX(0);}50%{transform:translateY(-25px) translateX(-8px);}}
  `;
  document.head.appendChild(style);
})();

// Filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    const filter = this.dataset.filter;
    document.querySelectorAll('.resource-card, .event-card').forEach(card => {
      card.style.display = (filter === 'all' || card.dataset.cat === filter) ? '' : 'none';
    });
  });
});

// Post like
document.querySelectorAll('.post-action').forEach(btn => {
  btn.addEventListener('click', function() {
    if (this.dataset.action === 'like') {
      const count = this.querySelector('.like-count');
      if (count) count.textContent = +count.textContent + 1;
      this.style.color = 'var(--purple-light)';
    }
  });
});

// Auth form submit
document.getElementById('loginForm')?.addEventListener('submit', function(e) {
  e.preventDefault();
  alert('Login coming soon! Platform is in beta.');
});
document.getElementById('signupForm')?.addEventListener('submit', function(e) {
  e.preventDefault();
  alert('Account created! Welcome to Christ Students 🎉');
});
