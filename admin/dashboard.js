/* =====================================================
   dashboard.js — daftar booking admin
   Aturan: semua data server dirender dengan textContent /
   createElement — TIDAK memakai innerHTML (anti stored XSS).
   ===================================================== */
'use strict';

(function () {
  const STATUSES = ['baru', 'dihubungi', 'deal', 'batal'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const els = {
    rows: document.getElementById('rows'),
    tableWrap: document.getElementById('tableWrap'),
    count: document.getElementById('count'),
    search: document.getElementById('search'),
    statusFilter: document.getElementById('statusFilter'),
    pageInfo: document.getElementById('pageInfo'),
    pageNum: document.getElementById('pageNum'),
    prevPage: document.getElementById('prevPage'),
    nextPage: document.getElementById('nextPage'),
    refreshBtn: document.getElementById('refreshBtn'),
    exportBtn: document.getElementById('exportBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    toast: document.getElementById('toast'),
    toastText: document.getElementById('toastText'),
    toastIcon: document.getElementById('toastIcon')
  };

  const state = {
    page: 1,
    limit: 20,
    status: '',
    q: '',
    csrf: '',
    total: 0,
    pageCount: 1,
    seq: 0,
    redirecting: false
  };

  /* ---------- util ---------- */
  let toastTimer = null;
  function toast(text, kind) {
    els.toastText.textContent = text;
    els.toast.className = 'toast show ' + (kind === 'ok' ? 'ok' : 'err');
    els.toastIcon.setAttribute('href', kind === 'ok' ? '#i-check-circle' : '#i-alert');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.className = 'toast'; }, 3400);
  }

  function goLogin() {
    if (state.redirecting) return;
    state.redirecting = true;
    window.location.replace('./index.html');
  }

  async function api(path, options) {
    const opts = options || {};
    const headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
    if (opts.method && opts.method !== 'GET') headers['X-CSRF-Token'] = state.csrf;

    const res = await fetch(path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body,
      credentials: 'same-origin',
      cache: 'no-store'
    });

    if (res.status === 401) {
      goLogin();
      throw new Error('Sesi berakhir');
    }

    let data = null;
    if ((res.headers.get('content-type') || '').indexOf('json') !== -1) {
      data = await res.json().catch(function () { return null; });
    }

    if (!res.ok) {
      const message = (data && (data.error || (data.errors && data.errors[0]))) || ('Gagal memuat data (' + res.status + ')');
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function fmtDateTime(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function fmtDate(value) {
    if (!value) return '—';
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return value;
    return Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1];
  }

  function truncate(value, max) {
    if (!value) return '';
    return value.length > max ? value.slice(0, max - 1) + '…' : value;
  }

  function statusLabel(status) {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  function applyStatusClass(select, status) {
    select.className = 'status-select s-' + status;
  }

  function cell(className) {
    const td = document.createElement('td');
    if (className) td.className = className;
    return td;
  }

  function sub(text) {
    const span = document.createElement('span');
    span.className = 'cell-sub';
    span.textContent = text;
    return span;
  }

  function waLink(wa) {
    const digits = String(wa || '').replace(/\D/g, '');
    if (digits.length < 8) {
      const span = document.createElement('span');
      span.textContent = wa || '—';
      return span;
    }
    const a = document.createElement('a');
    a.className = 'wa-link';
    a.href = 'https://wa.me/' + digits;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = wa;
    return a;
  }

  /* ---------- render ---------- */
  function renderRows(rows) {
    els.rows.replaceChildren();

    if (!rows.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 7;
      const box = document.createElement('div');
      box.className = 'empty';
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('class', 'icon');
      icon.setAttribute('aria-hidden', 'true');
      icon.setAttribute('focusable', 'false');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#i-inbox');
      icon.appendChild(use);
      const strong = document.createElement('strong');
      strong.textContent = state.q || state.status ? 'Tidak ada booking yang cocok' : 'Belum ada booking';
      const span = document.createElement('span');
      span.textContent = state.q || state.status
        ? 'Coba ubah kata kunci atau filter status.'
        : 'Booking baru dari form kontak akan muncul di sini.';
      box.append(icon, strong, span);
      td.appendChild(box);
      tr.appendChild(td);
      els.rows.appendChild(tr);
      return;
    }

    rows.forEach(function (b) {
      els.rows.appendChild(renderRow(b));
    });
  }

  function renderRow(b) {
    const tr = document.createElement('tr');

    const created = cell('cell-nowrap');
    created.textContent = fmtDateTime(b.created_at);

    const nama = cell();
    const strong = document.createElement('span');
    strong.className = 'cell-strong';
    strong.textContent = b.nama || '—';
    nama.appendChild(strong);
    nama.appendChild(sub(b.email ? b.email : 'Tanpa email'));

    const wa = cell('cell-nowrap');
    wa.appendChild(waLink(b.wa));

    const acara = cell();
    const jenis = document.createElement('span');
    jenis.textContent = b.jenis || '—';
    acara.appendChild(jenis);
    acara.appendChild(sub(b.paket ? 'Paket ' + b.paket : 'Paket belum dipilih'));

    const tanggal = cell('cell-nowrap');
    tanggal.textContent = fmtDate(b.tanggal);

    const pesan = cell('cell-msg');
    if (b.pesan) {
      pesan.textContent = truncate(b.pesan, 70);
      pesan.title = b.pesan;
    } else {
      pesan.textContent = '—';
    }

    const statusTd = cell();
    const select = document.createElement('select');
    select.className = 'status-select';
    select.setAttribute('aria-label', 'Status booking ' + (b.nama || ''));
    STATUSES.forEach(function (s) {
      const option = document.createElement('option');
      option.value = s;
      option.textContent = statusLabel(s);
      if (b.status === s) option.selected = true;
      select.appendChild(option);
    });
    applyStatusClass(select, b.status);
    select.addEventListener('change', function () {
      updateStatus(b, select);
    });
    statusTd.appendChild(select);

    tr.append(created, nama, wa, acara, tanggal, pesan, statusTd);
    return tr;
  }

  function renderPager() {
    const total = state.total;
    const from = total ? (state.page - 1) * state.limit + 1 : 0;
    const to = total ? Math.min(state.page * state.limit, total) : 0;

    els.count.textContent = total + ' booking';
    els.pageInfo.textContent = total
      ? from + '–' + to + ' dari ' + total + ' booking'
      : (state.q || state.status ? 'Tidak ada hasil' : 'Belum ada booking');
    els.pageNum.textContent = state.page + ' / ' + state.pageCount;
    els.prevPage.disabled = state.page <= 1;
    els.nextPage.disabled = state.page >= state.pageCount;
  }

  function renderLoadingRow() {
    els.rows.replaceChildren();
    const tr = document.createElement('tr');
    const td = cell();
    td.colSpan = 7;
    const box = document.createElement('div');
    box.className = 'empty';
    const span = document.createElement('span');
    span.textContent = 'Memuat data…';
    box.appendChild(span);
    td.appendChild(box);
    tr.appendChild(td);
    els.rows.appendChild(tr);
  }

  /* ---------- data ---------- */
  async function load(showLoading) {
    const seq = ++state.seq;
    els.tableWrap.setAttribute('aria-busy', 'true');
    if (showLoading) renderLoadingRow();

    try {
      const params = new URLSearchParams();
      params.set('page', String(state.page));
      params.set('limit', String(state.limit));
      if (state.status) params.set('status', state.status);
      if (state.q) params.set('q', state.q);

      const data = await api('/api/admin/bookings?' + params.toString());
      if (seq !== state.seq) return;

      state.total = Number(data.total) || 0;
      state.page = Number(data.page) || 1;
      state.limit = Number(data.limit) || state.limit;
      state.pageCount = Math.max(1, Math.ceil(state.total / state.limit));

      if (state.page > state.pageCount) {
        state.page = state.pageCount;
        return load(false);
      }

      renderRows(Array.isArray(data.data) ? data.data : []);
      renderPager();
    } catch (err) {
      if (seq !== state.seq || state.redirecting) return;
      toast(err.message || 'Gagal memuat booking', 'err');
      els.count.textContent = '';
      els.pageInfo.textContent = 'Gagal memuat data';
      els.pageNum.textContent = '—';
      els.prevPage.disabled = true;
      els.nextPage.disabled = true;
    } finally {
      if (seq === state.seq) els.tableWrap.removeAttribute('aria-busy');
    }
  }

  async function updateStatus(booking, select) {
    const previous = booking.status;
    const next = select.value;
    if (next === previous) return;

    select.disabled = true;
    try {
      await api('/api/admin/bookings/' + encodeURIComponent(booking.id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next })
      });
      booking.status = next;
      applyStatusClass(select, next);
      toast('Status "' + (booking.nama || 'booking') + '" diubah ke ' + statusLabel(next) + '.', 'ok');
    } catch (err) {
      select.value = previous;
      applyStatusClass(select, previous);
      if (err.status === 404) {
        toast('Booking tidak ditemukan lagi. Memuat ulang…', 'err');
        load(false);
      } else {
        toast(err.message || 'Gagal mengubah status', 'err');
      }
    } finally {
      select.disabled = false;
    }
  }

  async function exportCsv() {
    els.exportBtn.disabled = true;
    try {
      const res = await fetch('/api/admin/export.csv', { credentials: 'same-origin', cache: 'no-store' });
      if (res.status === 401) {
        goLogin();
        return;
      }
      if (!res.ok) {
        let message = 'Gagal mengunduh CSV (' + res.status + ')';
        const data = await res.json().catch(function () { return null; });
        if (data && data.error) message = data.error;
        throw new Error(message);
      }

      const disposition = res.headers.get('content-disposition') || '';
      const match = /filename="?([^";]+)"?/.exec(disposition);
      const filename = match ? match[1] : 'bookings.csv';

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('Unduhan ' + filename + ' dimulai.', 'ok');
    } catch (err) {
      toast(err.message || 'Gagal mengunduh CSV', 'err');
    } finally {
      els.exportBtn.disabled = false;
    }
  }

  async function logout() {
    els.logoutBtn.disabled = true;
    try {
      await api('/api/admin/logout', { method: 'POST' });
      window.location.replace('./index.html');
    } catch (err) {
      els.logoutBtn.disabled = false;
      if (!state.redirecting) toast(err.message || 'Gagal keluar', 'err');
    }
  }

  /* ---------- events ---------- */
  let searchTimer = null;
  els.search.addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      state.q = els.search.value.trim();
      state.page = 1;
      load(false);
    }, 320);
  });

  els.statusFilter.addEventListener('change', function () {
    state.status = els.statusFilter.value;
    state.page = 1;
    load(false);
  });

  els.prevPage.addEventListener('click', function () {
    if (state.page <= 1) return;
    state.page -= 1;
    load(true);
  });

  els.nextPage.addEventListener('click', function () {
    if (state.page >= state.pageCount) return;
    state.page += 1;
    load(true);
  });

  els.refreshBtn.addEventListener('click', function () {
    load(false);
  });

  els.exportBtn.addEventListener('click', exportCsv);
  els.logoutBtn.addEventListener('click', logout);

  /* ---------- start ---------- */
  (async function init() {
    try {
      const session = await api('/api/admin/session');
      state.csrf = session.csrfToken;
    } catch (err) {
      if (!state.redirecting) toast(err.message || 'Sesi tidak valid', 'err');
      return;
    }
    await load(true);
  })();
})();
