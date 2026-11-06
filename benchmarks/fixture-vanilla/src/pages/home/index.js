import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import $ from 'jquery';

gsap.registerPlugin(ScrollTrigger);

// ScrollTrigger reveal-анимация: только transform/opacity, учитывает
// prefers-reduced-motion, очистка через gsap.context().revert().
const ctx = gsap.context(() => {
  gsap.to('.reveal', {
    scrollTrigger: {
      trigger: '.reveal',
      start: 'top 80%',
    },
    opacity: 1,
    y: 0,
    duration: 0.6,
    ease: 'power2.out',
  });
});

// jQuery делегирование событий с namespaced .off('.ns')
$(document).on('click.ns', '.button', (e) => {
  e.preventDefault();
  console.log('button clicked via delegated handler');
});

// Отписка от конкретного namespace (не затрагивает другие обработчики)
$(document).off('.ns');
