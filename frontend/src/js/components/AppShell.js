import { BaseComponent } from './BaseComponent.js';
import { Formatters } from '../core/Formatters.js';

/**
 * Shell layout utama 1:1 Figma Attendify:
 * Left Dock (ikon rounded + logo bulat lime) + Topbar 2 tingkat (Breadcrumb/Status Pill + Uppercase Title Row).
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
      { route: '/dashboard', label: 'Dashboard Presensi GPS', icon: 'grid' },
      { route: '/history', label: 'Riwayat Presensi', icon: 'history' },
      { route: '/leaves', label: 'Pengajuan Izin & Cuti', icon: 'calendar' },
      { route: '/correction', label: 'Profil & Koreksi Presensi', icon: 'user' }
    ];

    if (role !== 'hrd') return karyawanMenu;

    return [
      { route: '/hrd/monitoring', label: 'Monitoring Presensi HRD', icon: 'pulse' },
      { route: '/hrd/employees', label: 'Manajemen Data Karyawan', icon: 'users' },
      { route: '/hrd/approvals', label: 'Persetujuan Izin & Cuti', icon: 'calendar' },
      { route: '/hrd/reports', label: 'Rekapitulasi & Laporan', icon: 'chart' },
      { route: '/hrd/divisions', label: 'Manajemen Divisi', icon: 'layers' },
      { route: '/hrd/settings', label: 'Pengaturan Sistem & Geofence', icon: 'settings' },
      { route: '/dashboard', label: 'Presensi Pribadi', icon: 'grid' }
    ];
  }

  static iconSvg(name) {
    const icons = {
      grid: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
      history: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      calendar: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
      user: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
      pulse: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
      users: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      layers: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg>',
      chart: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>',
      settings: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
      logout: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>'
    };
    return icons[name] || '';
  }

  static getBreadcrumb(route, role) {
    const map = {
      '/dashboard': ['Attendify', 'Presensi Mandiri Karyawan'],
      '/history': ['Attendify', 'Presensi Mandiri', 'Riwayat Presensi'],
      '/leaves': ['Attendify', 'Presensi Mandiri', 'Pengajuan Izin & Cuti'],
      '/correction': ['Attendify', 'Presensi Mandiri', 'Profil & Koreksi Presensi'],
      '/profile': ['Attendify', role === 'hrd' ? 'Panel Admin HRD' : 'Presensi Mandiri', 'Profil Akun'],
      '/hrd/monitoring': ['Attendify', 'Panel Admin HRD', 'Monitoring Live Presensi'],
      '/hrd/employees': ['Attendify', 'Panel HRD', 'Manajemen Data Karyawan'],
      '/hrd/approvals': ['Attendify', 'Panel HRD', 'Persetujuan Izin & Cuti'],
      '/hrd/divisions': ['Attendify', 'Panel HRD', 'Manajemen Data Divisi'],
      '/hrd/reports': ['Attendify', 'Panel HRD', 'Rekapitulasi & Ekspor Laporan'],
      '/hrd/settings': ['Attendify', 'Panel Admin HRD', 'Pengaturan Sistem & Geofence']
    };
    return map[route] || ['Attendify', 'Sistem Presensi'];
  }

  render({ user, currentRoute, pageTitle, pageSubtitle }) {
    const menus = AppShell.getMenuForRole(user?.role);
    const crumbs = AppShell.getBreadcrumb(currentRoute, user?.role);
    const initials = (user?.nama || 'AT')
      .split(' ')
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase();

    const subRoleLabel =
      user?.role === 'hrd'
        ? `${user?.jabatan || 'HR Admin Lead'} • FIK UPNVJ`
        : `${user?.jabatan || 'Karyawan'} • ${user?.division?.kode?.replace('DIV-', '') || 'SDM'} (${user?.nip || ''})`;

    const todayStr = new Date().toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    return `
      <div class="app-shell">
        <aside class="left-dock">
          <div class="dock-brand" id="dock-brand-home" title="Attendify HRIS">A</div>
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
          <header class="topbar-shell">
            <div class="topbar-utility">
              <div class="topbar-left-pills">
                <div class="breadcrumb-pill">
                  ${crumbs
                    .map((c, idx) =>
                      idx === crumbs.length - 1
                        ? `<span class="crumb-current">${Formatters.escapeHtml(c)}</span>`
                        : `<span>${Formatters.escapeHtml(c)}</span><span class="crumb-sep">›</span>`
                    )
                    .join('')}
                </div>
                ${
                  currentRoute === '/dashboard'
                    ? '<div class="shift-pill">Shift Reguler: 08:00 - 17:00 WIB</div>'
                    : ''
                }
              </div>

              <div class="topbar-actions">
                <div class="status-live-pill" id="topbar-status-pill">
                  <span class="status-live-dot"></span>
                  <span id="topbar-status-text">WIB <strong id="topbar-live-clock" style="font-variant-numeric:tabular-nums;">--:--:--</strong></span>
                </div>
                <div class="user-chip" id="topbar-profile-btn" title="Lihat Profil & Hak Akses RBAC">
                  <div class="avatar-circle">${Formatters.escapeHtml(initials)}</div>
                  <div class="user-chip-meta">
                    <strong>${Formatters.escapeHtml(user?.nama || '-')}</strong>
                    <span>${Formatters.escapeHtml(subRoleLabel)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="page-header-row">
              <div class="topbar-title-group">
                <h1>${Formatters.escapeHtml(pageTitle || 'ATTENDIFY')}</h1>
                <p>${Formatters.escapeHtml(pageSubtitle || 'Sistem Presensi GPS Geofencing & HRIS Terpadu')}</p>
              </div>
              <div class="page-header-actions" id="topbar-page-actions">
                <div class="date-chip">📅 ${Formatters.escapeHtml(todayStr)}</div>
              </div>
            </div>
          </header>

          <main id="page-content"></main>
        </div>
      </div>
    `;
  }

  bindEvents() {
    this.container.querySelector('#dock-brand-home')?.addEventListener('click', () => {
      const firstBtn = this.container.querySelector('.dock-nav [data-route]');
      if (firstBtn) this.#onNavigate(firstBtn.dataset.route);
    });
    this.container.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => this.#onNavigate(btn.dataset.route));
    });
    this.container.querySelector('#dock-logout-btn')?.addEventListener('click', () => this.#onLogout());
    this.container.querySelector('#topbar-profile-btn')?.addEventListener('click', () => this.#onNavigate('/profile'));

    if (this.#clockTimer) clearInterval(this.#clockTimer);
    const updateClock = () => {
      const nowStr = new Date().toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      const el = document.querySelector('#topbar-live-clock');
      if (el) el.textContent = nowStr;
      const heroEl = document.querySelector('#hero-live-clock');
      if (heroEl) heroEl.textContent = nowStr;
    };
    updateClock();
    this.#clockTimer = setInterval(updateClock, 1000);
  }
}
