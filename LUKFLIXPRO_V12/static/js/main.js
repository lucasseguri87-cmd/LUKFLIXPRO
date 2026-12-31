/* LUKFLIXPRO — frontend logic */

document.addEventListener('DOMContentLoaded', () => {
  // Navbar scroll effect
  const navbar = document.getElementById('navbar');
  if (navbar) {
    const onScroll = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Horizontal sliders
  document.querySelectorAll('[data-row]').forEach(row => {
    const track = row.querySelector('.row-track');
    const prev = row.querySelector('.slider-btn.prev');
    const next = row.querySelector('.slider-btn.next');
    if (!track) return;

    const scrollAmount = () => Math.min(track.clientWidth * 0.8, 600);

    if (prev) prev.addEventListener('click', () => {
      track.scrollBy({ left: -scrollAmount(), behavior: 'smooth' });
    });
    if (next) next.addEventListener('click', () => {
      track.scrollBy({ left: scrollAmount(), behavior: 'smooth' });
    });
  });

  // Live search
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      document.querySelectorAll('.card').forEach(card => {
        const title = card.dataset.title || '';
        card.classList.toggle('hidden', q && !title.includes(q));
      });
    });
  }
});
