/* ============================================================
   MC PORTFOLIO — Main JavaScript
   Navbar, reveal, filter, lightbox, accordion, form, counter
   ============================================================ */

(function () {
  'use strict';

  /* ---------- Navbar: scroll state ---------- */
  const navbar = document.getElementById('navbar');
  function onScroll() {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const burger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      burger.classList.toggle('open');
      mobileMenu.classList.toggle('open');
      document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
    });
    mobileMenu.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => {
        burger.classList.remove('open');
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      })
    );
  }

  /* ---------- Scroll reveal (Intersection Observer) ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('vis');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('vis'));
  }

  /* ---------- Stats counter ---------- */
  const counters = document.querySelectorAll('.stat-num');
  function animateCounter(el) {
    const target = parseFloat(el.dataset.target || '0');
    const isDecimal = el.dataset.decimal === 'true';
    const suffix = el.dataset.suffix || '';
    const dur = 1600;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
      const val = target * eased;
      el.textContent = (isDecimal ? val.toFixed(1) : Math.round(val).toLocaleString('id-ID')) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window && counters.length) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          animateCounter(e.target);
          cio.unobserve(e.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(c => cio.observe(c));
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------- Generic filter (portfolio & testimoni & faq tabs) ---------- */
  function setupFilter(tabsId, itemSelector) {
    const tabs = document.getElementById(tabsId);
    if (!tabs) return;
    const items = document.querySelectorAll(itemSelector);
    tabs.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        tabs.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const f = btn.dataset.filter;
        items.forEach(item => {
          const show = f === 'all' || item.dataset.cat === f;
          item.style.display = show ? '' : 'none';
          if (show) {
            item.classList.remove('vis');
            requestAnimationFrame(() => requestAnimationFrame(() => item.classList.add('vis')));
          }
        });
      });
    });
  }
  setupFilter('filterTabs', '#portfolioGrid .portfolio-item');
  setupFilter('testiTabs', '#testiGrid .testi-card');
  setupFilter('faqTabs', '.faq-list .faq-item');

  /* ---------- Portfolio: play badge hanya untuk item ber-data-video ---------- */
  document.querySelectorAll('.portfolio-item[data-video]').forEach(item => {
    const url = (item.dataset.video || '').trim();
    if (!parseVideo(url)) {
      item.querySelector('.play')?.remove();
      return;
    }
    if (!item.querySelector('.play')) {
      const badge = document.createElement('div');
      badge.className = 'play';
      badge.setAttribute('aria-hidden', 'true');
      badge.innerHTML = '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-play"></use></svg>';
      item.appendChild(badge);
    }
  });

  /* ---------- Video helper: YouTube/Vimeo -> iframe, file video -> <video> ---------- */
  function startSeconds(value) {
    const s = (value || '').trim().toLowerCase();
    if (!s) return null;
    if (/^\d+$/.test(s)) return parseInt(s, 10);
    const m = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if (!m || !(m[1] || m[2] || m[3])) return null;
    const total = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
    return total > 0 ? total : null;
  }

  function parseVideo(url) {
    const raw = (url || '').trim();
    if (!raw || /<\s*\/?\s*iframe/i.test(raw)) return null;
    let u;
    try { u = new URL(raw, window.location.href); } catch (_) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    const youtube = id => {
      const start = startSeconds(u.searchParams.get('t'));
      return {
        type: 'iframe',
        provider: 'YouTube',
        src: 'https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0' + (start === null ? '' : '&start=' + start)
      };
    };

    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^[\w-]+$/.test(id)) return youtube(id);
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = u.searchParams.get('v');
      if (v && /^[\w-]+$/.test(v)) return youtube(v);
      const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]+)/);
      if (m) return youtube(m[1]);
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const m = u.pathname.match(/(\d{6,})/);
      if (m) return { type: 'iframe', provider: 'Vimeo', src: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1' };
    }
    if (/\.(mp4|webm|ogg)$/i.test(u.pathname)) return { type: 'video', src: u.href };
    return null;
  }

  /* ---------- Lightbox (portfolio) ---------- */
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    const lbMedia = document.getElementById('lightboxMedia');
    const lbInfo = document.getElementById('lightboxInfo');
    const items = Array.from(document.querySelectorAll('#portfolioGrid .portfolio-item'));
    let current = 0;

    // Hapus media aktif; <iframe>/<video> berhenti begitu dilepas dari DOM.
    function stopMedia() {
      const video = lbMedia.querySelector('video');
      if (video) {
        video.pause();
        video.removeAttribute('src');
        if (typeof video.load === 'function') video.load();
      }
      lbMedia.innerHTML = '';
    }

    // Render foto atau video. Return true kalau item punya video.
    function renderMedia(item, title) {
      stopMedia();
      const media = parseVideo(item.dataset.video);
      if (!media) {
        const src = item.querySelector('img');
        const img = document.createElement('img');
        img.className = 'lightbox-img';
        img.src = src ? src.src.replace('w=600', 'w=1200') : '';
        img.alt = title;
        lbMedia.appendChild(img);
        return false;
      }
      if (media.type === 'iframe') {
        const wrap = document.createElement('div');
        wrap.className = 'lightbox-embed-wrap';
        const frame = document.createElement('iframe');
        frame.className = 'lightbox-embed';
        frame.src = media.src;
        frame.title = title;
        frame.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
        frame.setAttribute('allowfullscreen', '');
        frame.setAttribute('frameborder', '0');
        wrap.appendChild(frame);
        lbMedia.appendChild(wrap);
      } else {
        const video = document.createElement('video');
        video.className = 'lightbox-video';
        video.src = media.src;
        video.controls = true;
        video.autoplay = true;
        video.muted = false;
        video.setAttribute('playsinline', '');
        video.setAttribute('preload', 'metadata');
        lbMedia.appendChild(video);
      }
      return true;
    }

    function openLb(idx) {
      current = (idx + items.length) % items.length;
      const item = items[current];
      const cat = item.querySelector('.cat')?.textContent || '';
      const title = item.querySelector('h4')?.textContent || '';
      const meta = item.querySelector('.overlay p')?.textContent || '';
      const hasVideo = renderMedia(item, title);

      lbInfo.innerHTML = '';
      const catEl = document.createElement('span');
      catEl.className = 'cat';
      catEl.textContent = cat;
      const h3 = document.createElement('h3');
      h3.textContent = title;
      const pMeta = document.createElement('p');
      pMeta.textContent = meta;
      const pNote = document.createElement('p');
      pNote.className = 'lightbox-note';
      pNote.textContent = hasVideo
        ? 'Video highlight dari acara ini.'
        : 'Dokumentasi acara yang dipandu langsung oleh MC Pro.';
      lbInfo.append(catEl, h3, pMeta, pNote);

      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeLb() {
      stopMedia();
      lightbox.classList.remove('open');
      document.body.style.overflow = '';
    }

    items.forEach((item, i) => item.addEventListener('click', () => openLb(i)));
    document.getElementById('lightboxClose')?.addEventListener('click', closeLb);
    document.getElementById('lightboxPrev')?.addEventListener('click', e => { e.stopPropagation(); openLb(current - 1); });
    document.getElementById('lightboxNext')?.addEventListener('click', e => { e.stopPropagation(); openLb(current + 1); });
    lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLb(); });
    document.addEventListener('keydown', e => {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') openLb(current - 1);
      if (e.key === 'ArrowRight') openLb(current + 1);
    });
  }

  /* ---------- Home: kartu ber-video mengarah ke halaman portfolio ---------- */
  if (!lightbox) {
    document.querySelectorAll('.portfolio-grid .portfolio-item[data-video]').forEach(item => {
      if (!(item.dataset.video || '').trim()) return;
      item.setAttribute('role', 'link');
      item.setAttribute('tabindex', '0');
      const go = () => { window.location.href = 'pages/portfolio.html'; };
      item.addEventListener('click', go);
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });
  }

  /* ---------- Footer year (fallback 2026 di HTML) ---------- */
  document.querySelectorAll('.js-year').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll('.faq-item').forEach(item => {
    const q = item.querySelector('.faq-q');
    const a = item.querySelector('.faq-a');
    if (!q || !a) return;
    q.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      // close others
      document.querySelectorAll('.faq-item.open').forEach(other => {
        if (other !== item) {
          other.classList.remove('open');
          other.querySelector('.faq-a').style.maxHeight = null;
          other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.toggle('open', !isOpen);
      q.setAttribute('aria-expanded', String(!isOpen));
      a.style.maxHeight = !isOpen ? a.scrollHeight + 'px' : null;
    });
  });

  /* ---------- Booking form ---------- */
  const form = document.getElementById('bookingForm');
  if (form) {
    const okBox = document.getElementById('formOk');
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitLabel = submitBtn ? submitBtn.innerHTML : '';
    const waNumber = '6281234567890';
    const API_BOOKING = '/api/booking';
    const STATUS_ICON_OK = '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-check-circle"></use></svg>';
    const STATUS_ICON_ERR = '<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-x-circle"></use></svg>';

    // Map pesan error API ke field form
    const errorFieldMap = [
      [/nama/i, 'nama'],
      [/whatsapp|nomor/i, 'wa'],
      [/tanggal/i, 'tanggal'],
      [/jenis/i, 'jenis'],
      [/email/i, 'email']
    ];

    // Preselect package from URL (?paket=hemat/standar/premium)
    const params = new URLSearchParams(location.search);
    const paketParam = params.get('paket');
    if (paketParam) {
      const sel = form.querySelector('#paket');
      if (sel) {
        const map = { hemat: 'Hemat', standar: 'Standar', premium: 'Premium' };
        const val = map[paketParam.toLowerCase()];
        if (val) sel.value = val;
      }
    }

    function setErr(input, on) {
      if (!input) return;
      const g = input.closest('.form-g');
      if (g) g.classList.toggle('has-err', on);
      input.classList.toggle('invalid', on);
      if (on) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }

    function hideStatus() {
      if (!okBox) return;
      okBox.classList.remove('show', 'err');
      okBox.textContent = '';
    }

    function showStatus(kind, text) {
      if (!okBox) return;
      okBox.innerHTML = kind === 'error' ? STATUS_ICON_ERR : STATUS_ICON_OK;
      okBox.classList.toggle('err', kind === 'error');
      okBox.classList.add('show');
      okBox.append(document.createTextNode(text));
      if (kind === 'error' && !form.querySelector('.form-g.has-err')) {
        okBox.setAttribute('tabindex', '-1');
        okBox.focus();
      }
    }

    function showSuccess(firstName, waHref) {
      if (!okBox) return;
      okBox.innerHTML = STATUS_ICON_OK;
      okBox.classList.remove('err');
      okBox.classList.add('show');
      okBox.append(document.createTextNode(
        'Terima kasih, ' + firstName + '! Permintaan booking diterima. ' +
        'Kami akan menghubungi Anda via WhatsApp dalam 1x24 jam. '
      ));
      const link = document.createElement('a');
      link.href = waHref;
      link.target = '_blank';
      link.rel = 'noopener';
      link.style.fontWeight = '700';
      link.style.textDecoration = 'underline';
      link.textContent = 'Kirim Pesan →';
      okBox.append(link);
    }

    function validate() {
      let ok = true;
      const nama = form.querySelector('#nama');
      const wa = form.querySelector('#wa');
      const tgl = form.querySelector('#tanggal');
      const jenis = form.querySelector('#jenis');
      const email = form.querySelector('#email');

      if (!nama.value.trim()) { setErr(nama, true); ok = false; } else setErr(nama, false);
      const waDigits = wa.value.replace(/\D/g, '');
      if (waDigits.length < 9 || waDigits.length > 15) { setErr(wa, true); ok = false; } else setErr(wa, false);
      if (!tgl.value) { setErr(tgl, true); ok = false; } else setErr(tgl, false);
      if (!jenis.value) { setErr(jenis, true); ok = false; } else setErr(jenis, false);
      if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { setErr(email, true); ok = false; } else setErr(email, false);
      return ok;
    }

    ['nama', 'wa', 'tanggal', 'jenis', 'email'].forEach(id => {
      const el = form.querySelector('#' + id);
      el?.addEventListener('input', () => setErr(el, false));
      el?.addEventListener('change', () => setErr(el, false));
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      hideStatus();
      if (!validate()) {
        const firstInvalid = form.querySelector('.form-g.has-err input, .form-g.has-err select, .form-g.has-err textarea');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const payload = {
        nama: form.querySelector('#nama').value.trim(),
        wa: form.querySelector('#wa').value.trim(),
        email: form.querySelector('#email').value.trim(),
        tanggal: form.querySelector('#tanggal').value,
        jenis: form.querySelector('#jenis').value,
        paket: form.querySelector('#paket').value || '',
        pesan: form.querySelector('#pesan').value.trim()
      };

      const text =
        'Halo MC Pro! Saya ingin booking.%0A%0A' +
        'Nama: ' + encodeURIComponent(payload.nama) + '%0A' +
        'WhatsApp: ' + encodeURIComponent(payload.wa) + '%0A' +
        (payload.email ? 'Email: ' + encodeURIComponent(payload.email) + '%0A' : '') +
        'Tanggal Acara: ' + encodeURIComponent(payload.tanggal) + '%0A' +
        'Jenis Acara: ' + encodeURIComponent(payload.jenis) + '%0A' +
        'Paket: ' + encodeURIComponent(payload.paket || '-') + '%0A' +
        (payload.pesan ? 'Catatan: ' + encodeURIComponent(payload.pesan) : '');
      const waHref = 'https://wa.me/' + waNumber + '?text=' + text;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-busy', 'true');
        submitBtn.textContent = 'Mengirim…';
      }

      try {
        const res = await fetch(API_BOOKING, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        let data = {};
        try { data = await res.json(); } catch (_) { /* respons bukan JSON */ }

        if (!res.ok) {
          const errors = Array.isArray(data.errors) && data.errors.length
            ? data.errors
            : [data.error || 'Permintaan gagal dikirim. Silakan coba lagi.'];
          errors.forEach(msg => {
            const match = errorFieldMap.find(([re]) => re.test(msg));
            if (match) setErr(form.querySelector('#' + match[1]), true);
          });
          showStatus('error', errors.join(' • '));
          const firstInvalid = form.querySelector('.form-g.has-err input, .form-g.has-err select, .form-g.has-err textarea');
          if (firstInvalid) firstInvalid.focus();
          return;
        }

        showSuccess(payload.nama.split(' ')[0], waHref);
        form.reset();
        if (submitBtn) submitBtn.setAttribute('aria-busy', 'false');
        okBox?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (err) {
        showStatus('error', 'Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi, atau hubungi kami via WhatsApp.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute('aria-busy');
          submitBtn.innerHTML = submitLabel;
        }
      }
    });

    // Min date = hari ini (timezone lokal, bukan UTC)
    const tgl = form.querySelector('#tanggal');
    if (tgl) {
      const now = new Date();
      const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
      tgl.min = local.toISOString().split('T')[0];
    }
  }

})();
