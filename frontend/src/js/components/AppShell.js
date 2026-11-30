import { BaseComponent } from './BaseComponent.js';
import { Formatters } from '../core/Formatters.js';

/**
 * Shell layout utama: Left Dock (navigasi berbasis role) + Topbar + Slot konten halaman.
 */
export class AppShell extends BaseComponent {
  #onNavigate;
  #onLogout;
  #clockTimer = null;

  constructor(selector, { onNavigate, onLogout }) {
    super(selector);
    this.#onNavigate = onNavigate;
    this.#onLogout = onLogout;
  }

  static getMenuForRole(role) {
    const karyawanMenu = [
      { route: '/dashboard', label: 'Presensi GPS (Layar 02)', icon: 'gps' },
      { route: '/history', label: 'Riwayat Presensi (Layar 02B)', icon: 'history' },
      { route: '/leaves', label: 'Cuti & Izin SKD (Layar 05)', icon: 'calendar' },
      { route: '/correction', label: 'Koreksi & Lembur (Layar 10)', icon: 'clock' }
    ];

    if (role !== 'hrd') return karyawanMenu;

    return [
      { route: '/hrd/monitoring', label: 'Monitoring HRD (Layar 03)', icon: 'radar' },
      { route: '/hrd/employees', label: 'Data Karyawan (Layar 04)', icon: 'users' },
      { route: '/hrd/approvals', label: 'Approval Cuti/Izin (Layar 07)', icon: 'check' },
      { route: '/hrd/divisions', label: 'Manajemen Divisi (Layar 08)', icon: 'layers' },
      { route: '/hrd/reports', label: 'Rekap & Ekspor (Layar 06)', icon: 'chart' },
      { route: '/hrd/settings', label: 'Pengaturan Geofence (Layar 11)', icon: 'settings' },
      { route: '/dashboard', label: 'Presensi Pribadi', icon: 'gps' }
    ];
  }

  static iconSvg(name) {
    const icons = {
      gps: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s-7-5.5-7-12a7 7 0 1 1 14 0c0 6.5-7 12-7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
      history: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
      calendar: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
      clock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
      radar: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-6"/></svg>',
      users: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      check: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
      layers: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg>',
      chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>',
      settings: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
      logout: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>'
    };
    return icons[name] || '';
  }

  render({ user, currentRoute, pageTitle, pageSubtitle }) {
    const menus = AppShell.getMenuForRole(user?.role);
    const initials = (user?.nama || 'AT')
      .split(' ')
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase();

    return `
      <div class="app-shell">
        <aside class="left-dock">
          <div class="dock-brand" title="Attendify HRIS">A</div>
          <nav class="dock-nav" aria-label="Menu Utama">
            ${menus
              .map(
                (m) => `
              <button
                type="button"
                class="dock-btn ${currentRoute === m.route ? 'active' : ''}"
                data-route="${m.route}"
                data-tooltip="${Formatters.escapeHtml(m.label)}"
              >
                ${AppShell.iconSvg(m.icon)}
              </button>
            `
              )
              .join('')}
          </nav>
          <div class="dock-footer">
            <button type="button" class="dock-btn" id="dock-logout-btn" data-tooltip="Keluar Sesi">
              ${AppShell.iconSvg('logout')}
            </button>
          </div>
        </aside>

        <div class="main-workspace">
          <header class="topbar">
            <div class="topbar-title-group">
              <h1>${Formatters.escapeHtml(pageTitle || 'Attendify')}</h1>
              <p>${Formatters.escapeHtml(pageSubtitle || 'Sistem Presensi GPS Geofencing & HRIS Terpadu')}</p>
            </div>
            <div class="topbar-actions">
              <div class="clock-pill">
                <span>WIB</span>
                <strong id="topbar-live-clock">--:--:--</strong>
              </div>
              <div class="user-chip" id="topbar-profile-btn" title="Lihat Profil & Hak Akses RBAC">
                <div class="avatar-circle">${Formatters.escapeHtml(initials)}</div>
                <div class="user-chip-meta">
                  <strong>${Formatters.escapeHtml(user?.nama || '-')}</strong>
                  <span>${Formatters.escapeHtml(user?.role === 'hrd' ? 'Admin HRD' : user?.jabatan || 'Karyawan')} • ${Formatters.escapeHtml(user?.nip || '')}</span>
                </div>
              </div>
            </div>
          </header>

          <main id="page-content"></main>
        </div>
      </div>
    `;
  }

  bindEvents() {
    this.container.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => this.#onNavigate(btn.dataset.route));
    });
    this.container.querySelector('#dock-logout-btn')?.addEventListener('click', () => this.#onLogout());
    this.container.querySelector('#topbar-profile-btn')?.addEventListener('click', () => this.#onNavigate('/profile'));

    if (this.#clockTimer) clearInterval(this.#clockTimer);
    const updateClock = () => {
      const el = document.querySelector('#topbar-live-clock');
      if (!el) return;
      el.textContent = new Date().toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
    };
    updateClock();
    this.#clockTimer = setInterval(updateClock, 1000);
  }
}
