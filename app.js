(() => {
  'use strict';
  const SITE_URL = 'https://kukhwan-jaehee.github.io/';
  const ADDRESS = '경기 부천시 원미구 송내대로 239, 부천터미널 소풍 7층 라온제나홀';
  const SHARE_TITLE = '현국환 · 맹재희, 결혼합니다';
  const SHARE_TEXT = '2027년 2월 13일 토요일 오후 2시\n소풍컨벤션웨딩홀 7층 라온제나홀';
  let toastTimer;
  let sharePending = false;
  const toast = document.querySelector('#toast');

  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  async function copy(text, successMessage) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        notify(successMessage);
        return;
      } catch { /* Use the selectable fallback when clipboard access is unavailable. */ }
    }
    const dialog = document.querySelector('#copy-dialog');
    const value = document.querySelector('#copy-value');
    value.value = text;
    if (!dialog.open) dialog.showModal();
    value.focus();
    value.select();
  }

  async function share() {
    if (sharePending) return;
    if (navigator.share) {
      sharePending = true;
      try {
        await navigator.share({title: SHARE_TITLE, text: SHARE_TEXT, url: SITE_URL});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      } finally { sharePending = false; }
    }
    await copy(SITE_URL, '청첩장 링크를 복사했어요.');
  }

  document.querySelectorAll('[data-share]').forEach(button => button.addEventListener('click', share));
  document.querySelectorAll('[data-copy-address]').forEach(button => button.addEventListener('click', () => copy(ADDRESS, '예식장 주소를 복사했어요.')));
  document.querySelectorAll('[data-copy-link]').forEach(button => button.addEventListener('click', () => copy(SITE_URL, '청첩장 링크를 복사했어요.')));
  // 은행 앱에 바로 붙여 넣을 수 있게 숫자만 복사합니다.
  document.querySelectorAll('[data-copy-account]').forEach(button => button.addEventListener('click', () => {
    const number = button.closest('.account-row').querySelector('[data-account-number]').textContent.replace(/\D/g, '');
    copy(number, `${button.dataset.copyAccount} 님의 계좌번호를 복사했어요.`);
  }));
  const mapDialog = document.querySelector('#map-dialog');
  document.querySelector('[data-open-map]').addEventListener('click', () => mapDialog.showModal());
  document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  });

  // 옆으로 밀어 넘기는 사진 묶음입니다. 표지와 사진 크게 보기에서 함께 씁니다.
  function createSwiper(track, count, onShow) {
    const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = index => Math.max(0, Math.min(count - 1, index));
    let current = 0;
    let moving = false;
    let settleTimer;

    function show(index) {
      current = index;
      onShow(index);
    }

    function goTo(index, instantly = false) {
      const target = clamp(index);
      // 이동이 끝나기 전에 또 눌러도 그다음 사진으로 이어지도록 목적지를 먼저 표시합니다.
      moving = true;
      show(target);
      track.scrollTo({left: target * track.clientWidth, behavior: instantly || calmMotion.matches ? 'instant' : 'smooth'});
    }

    function syncWithScroll() {
      if (!track.clientWidth) return;
      const index = clamp(Math.round(track.scrollLeft / track.clientWidth));
      if (index !== current) show(index);
    }

    track.addEventListener('scroll', () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => { moving = false; syncWithScroll(); }, 200);
      if (!moving) syncWithScroll();
    }, {passive: true});
    track.addEventListener('pointerdown', () => { moving = false; });
    track.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      goTo(current + (event.key === 'ArrowRight' ? 1 : -1));
    });
    return {goTo, step: amount => goTo(current + amount)};
  }

  function setupSlider(slider) {
    const track = slider.querySelector('[data-slider-track]');
    const slides = [...track.children];
    const previous = slider.querySelector('[data-slider-prev]');
    const next = slider.querySelector('[data-slider-next]');
    const dots = slider.querySelector('[data-slider-dots]');
    if (slides.length < 2) return;

    const dotButtons = slides.map((slide, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `사진 ${index + 1} / ${slides.length} 보기`);
      dot.addEventListener('click', () => swiper.goTo(index));
      dots.append(dot);
      return dot;
    });

    function show(index) {
      dotButtons.forEach((dot, position) => {
        if (position === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      previous.disabled = index === 0;
      next.disabled = index === slides.length - 1;
    }

    const swiper = createSwiper(track, slides.length, show);
    previous.addEventListener('click', () => swiper.step(-1));
    next.addEventListener('click', () => swiper.step(1));
    [previous, next, dots].forEach(control => { control.hidden = false; });
    show(0);

    // 첫 화면이 다 뜬 뒤 나머지 사진을 미리 받아, 넘길 때 빈 화면이 보이지 않게 합니다.
    const loadRest = () => slides.forEach(slide => slide.querySelector('img').setAttribute('loading', 'eager'));
    if (document.readyState === 'complete') loadRest();
    else window.addEventListener('load', loadRest, {once: true});
  }
  document.querySelectorAll('[data-slider]').forEach(setupSlider);

  function setupGallery(list) {
    const links = [...list.querySelectorAll('a')];
    const more = document.querySelector('[data-gallery-more]');
    const dialog = document.querySelector('#photo-dialog');
    const track = dialog.querySelector('[data-photo-track]');
    const count = dialog.querySelector('[data-photo-count]');
    const previous = dialog.querySelector('[data-photo-prev]');
    const next = dialog.querySelector('[data-photo-next]');

    list.classList.add('is-short');
    more.hidden = links.length <= 7;
    more.addEventListener('click', () => {
      list.classList.remove('is-short');
      more.hidden = true;
      links[7].focus({preventScroll: true});
    });

    const photos = links.map(link => {
      const slide = document.createElement('li');
      const photo = document.createElement('img');
      photo.alt = link.querySelector('img').alt;
      photo.decoding = 'async';
      slide.append(photo);
      track.append(slide);
      return photo;
    });

    function show(index) {
      // 큰 사진은 보고 있는 것과 양옆 것만 받습니다.
      [index, index + 1, index - 1].forEach(near => {
        if (photos[near] && !photos[near].src) photos[near].src = links[near].href;
      });
      count.textContent = `${index + 1} / ${photos.length}`;
      previous.disabled = index === 0;
      next.disabled = index === photos.length - 1;
    }

    const swiper = createSwiper(track, photos.length, show);
    previous.addEventListener('click', () => swiper.step(-1));
    next.addEventListener('click', () => swiper.step(1));
    links.forEach((link, index) => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      dialog.showModal();
      track.focus({preventScroll: true});
      swiper.goTo(index, true);
      // 휴대폰의 뒤로 가기를 누르면 청첩장을 나가지 않고 사진만 닫히게 합니다.
      history.pushState({photo: true}, '');
    }));
    window.addEventListener('popstate', () => { if (dialog.open) dialog.close(); });
    dialog.addEventListener('close', () => { if (history.state?.photo) history.back(); });
  }
  document.querySelectorAll('[data-gallery]').forEach(setupGallery);

  function setupMusic(button) {
    const path = button.dataset.music;
    const audio = new Audio();
    audio.loop = true;
    audio.volume = .75;
    const choice = {
      get() { try { return sessionStorage.getItem('music'); } catch { return null; } },
      set(value) { try { sessionStorage.setItem('music', value); } catch { /* 저장할 수 없으면 이번 화면에서만 기억합니다. */ } }
    };
    let wanted = choice.get() !== 'off';
    let resumeLater = false;
    let loading;

    // 음악을 나눠 받지 못하는 서버에서도 아이폰이 재생할 수 있도록 통째로 받아 둡니다.
    function load() {
      loading ||= fetch(path, {cache: 'no-cache'})
        .then(response => { if (!response.ok) throw Error(response.status); return response.blob(); })
        .then(blob => { audio.src = URL.createObjectURL(new Blob([blob], {type: 'audio/mpeg'})); })
        .catch(() => { audio.src = path; });
      return loading;
    }

    // 휴대폰은 화면을 누르기 전에는 소리를 막으므로, 막히면 다음에 누를 때 다시 시도합니다.
    function start() {
      if (!wanted || document.hidden) return;
      if (audio.src) audio.play().catch(() => {});
      else load().then(() => { if (wanted && !document.hidden) audio.play().catch(() => {}); });
    }

    function startOnTouch(event) {
      if (!wanted || !audio.paused) return;
      if (event.target instanceof Element && event.target.closest('[data-music], a[target], a[href^="tel:"], a[download]')) return;
      start();
    }
    ['click', 'touchend', 'keydown'].forEach(type => document.addEventListener(type, startOnTouch, {passive: true}));

    button.addEventListener('click', () => {
      wanted = audio.paused;
      choice.set(wanted ? 'on' : 'off');
      if (wanted) start();
      else audio.pause();
    });
    audio.addEventListener('play', () => button.setAttribute('aria-pressed', 'true'));
    audio.addEventListener('pause', () => button.setAttribute('aria-pressed', 'false'));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        resumeLater = !audio.paused;
        audio.pause();
      } else if (resumeLater) {
        resumeLater = false;
        start();
      }
    });
    button.hidden = false;

    // 사진이 먼저 뜬 뒤에 음악을 받습니다. 음악을 끈 사람은 받지 않습니다.
    const prepare = () => { if (wanted) start(); };
    if (document.readyState === 'complete') prepare();
    else window.addEventListener('load', prepare, {once: true});
  }
  document.querySelectorAll('[data-music]').forEach(setupMusic);

  function updateCountdown() {
    const parts = new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
    const get = type => Number(parts.find(part => part.type === type).value);
    const today = Date.UTC(get('year'), get('month') - 1, get('day'));
    const days = Math.round((Date.UTC(2027, 1, 13) - today) / 86400000);
    const line = document.querySelector('#countdown');
    if (days > 0) {
      line.replaceChildren(document.createTextNode('국환과 재희의 결혼식이 '));
      const count = document.createElement('strong');
      count.textContent = `${days}일`;
      line.append(count, document.createTextNode(' 남았습니다.'));
    } else if (days === 0) {
      line.textContent = '오늘, 국환과 재희가 결혼합니다.';
    } else {
      line.textContent = '저희의 시작을 함께해 주셔서 감사합니다.';
    }
  }
  updateCountdown();
  setInterval(updateCountdown, 60000);

  if ('IntersectionObserver' in window) {
    const links = [...document.querySelectorAll('.bottom-nav a')];
    const sections = [...document.querySelectorAll('main section[id]')];
    const visible = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => visible[entry.isIntersecting ? 'add' : 'delete'](entry.target));
      // 두 영역이 함께 보이면 아래쪽 것을 지금 보는 곳으로 표시합니다.
      const section = sections.filter(item => visible.has(item)).pop();
      if (!section) return;
      links.forEach(link => {
        const selected = link.hash === `#${section.id}`;
        link.classList.toggle('active', selected);
        if (selected) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, {rootMargin:'-10% 0px -55% 0px', threshold:0});
    sections.forEach(section => observer.observe(section));
  }
})();
