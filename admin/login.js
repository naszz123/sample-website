/* =====================================================
   login.js — autentikasi admin (fetch + cookie HttpOnly)
   ===================================================== */
'use strict';

(function () {
  const form = document.getElementById('loginForm');
  const password = document.getElementById('password');
  const btn = document.getElementById('loginBtn');
  const btnText = document.getElementById('loginBtnText');
  const msg = document.getElementById('loginMsg');
  const msgText = document.getElementById('loginMsgText');
  const toggle = document.getElementById('togglePassword');

  function showError(text) {
    msgText.textContent = text;
    msg.hidden = false;
  }

  function clearError() {
    msg.hidden = true;
    msgText.textContent = '';
  }

  function setBusy(busy) {
    btn.disabled = busy;
    password.disabled = busy;
    btnText.textContent = busy ? 'Memeriksa…' : 'Masuk';
  }

  function toDashboard() {
    window.location.replace('./dashboard.html');
  }

  /* Sudah punya sesi aktif? langsung ke dashboard. */
  fetch('/api/admin/session', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
    .then(function (res) {
      if (res.ok) toDashboard();
    })
    .catch(function () { /* offline: biarkan form tampil */ });

  toggle.addEventListener('click', function () {
    const visible = password.type === 'text';
    password.type = visible ? 'password' : 'text';
    toggle.setAttribute('aria-pressed', String(!visible));
    toggle.setAttribute('aria-label', visible ? 'Tampilkan password' : 'Sembunyikan password');
    const use = toggle.querySelector('use');
    if (use) use.setAttribute('href', visible ? '#i-eye' : '#i-eye-off');
    password.focus();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearError();

    const value = password.value;
    if (!value) {
      showError('Password belum diisi.');
      password.focus();
      return;
    }

    setBusy(true);
    fetch('/api/admin/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ password: value })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { status: res.status, data: data };
        });
      })
      .then(function (result) {
        if (result.status === 200 && result.data && result.data.ok) {
          toDashboard();
          return;
        }
        const data = result.data || {};
        if (result.status === 429) {
          showError(data.error || 'Terlalu banyak percobaan. Coba lagi 15 menit.');
        } else if (result.status === 503) {
          showError('Admin belum dikonfigurasi di server (ADMIN_PASSWORD belum diset).');
        } else if (result.status === 401) {
          showError('Password salah.');
          password.select();
        } else {
          showError(data.error || 'Gagal masuk. Coba lagi.');
        }
        setBusy(false);
      })
      .catch(function () {
        showError('Tidak dapat menghubungi server. Periksa koneksi.');
        setBusy(false);
      });
  });
})();
