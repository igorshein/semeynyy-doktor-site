/* Семейный доктор — основной скрипт. Без зависимостей. */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Мобильное меню ---------- */
  var nav = $('#nav');
  var burger = $('#burger');
  var backdrop = document.createElement('div');
  backdrop.className = 'mobile-backdrop';
  document.body.appendChild(backdrop);

  function closeMenu() {
    if (!nav) return;
    nav.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    backdrop.classList.remove('is-visible');
    document.body.classList.remove('is-locked');
  }

  if (burger && nav) {
    var closeBtn = document.createElement('button');
    closeBtn.className = 'nav__close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Закрыть меню');
    closeBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    closeBtn.addEventListener('click', closeMenu);
    nav.appendChild(closeBtn);

    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      backdrop.classList.toggle('is-visible', open);
      document.body.classList.toggle('is-locked', open);
    });
    backdrop.addEventListener('click', closeMenu);
    $$('#nav .nav__link').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------- Тень у прилипающего хедера ---------- */
  var header = $('#header');
  var toTop = $('#toTop');
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (header) header.classList.toggle('is-stuck', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Появление блоков ---------- */
  var revealItems = $$('.reveal');
  if (revealItems.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      revealItems.forEach(function (el) { io.observe(el); });
    } else {
      revealItems.forEach(function (el) { el.classList.add('is-in'); });
    }
  }

  /* ---------- Аккордеон ---------- */
  $$('.accordion__btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.accordion__item');
      var open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Фильтр по категориям ---------- */
  var chips = $$('.chip[data-filter]');
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var value = chip.getAttribute('data-filter');
        chips.forEach(function (c) { c.classList.toggle('is-active', c === chip); });
        $$('[data-category]').forEach(function (el) {
          var show = value === 'all' || el.getAttribute('data-category') === value;
          el.style.display = show ? '' : 'none';
        });
      });
    });
  }

  /* ---------- Формы записи ---------- */
  var phoneMask = function (input) {
    input.addEventListener('input', function () {
      var digits = input.value.replace(/\D/g, '').slice(0, 11);
      if (digits.startsWith('8')) digits = '7' + digits.slice(1);
      if (digits.length === 10 && digits[0] === '9') digits = '7' + digits;
      var out = '';
      if (digits.length) out = '+7';
      if (digits.length > 1) out += ' (' + digits.slice(1, 4);
      if (digits.length >= 5) out += ') ' + digits.slice(4, 7);
      if (digits.length >= 8) out += '-' + digits.slice(7, 9);
      if (digits.length >= 10) out += '-' + digits.slice(9, 11);
      input.value = out;
    });
  };

  $$('input[type="tel"]').forEach(phoneMask);

  /* ---------- Год в подвале ---------- */
  $$('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
