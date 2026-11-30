import { ApiClient } from './core/ApiClient.js';
import { AppShell } from './components/AppShell.js';
import { Modal } from './components/Modal.js';
import { Toast } from './components/Toast.js';
import { LoginPage } from './pages/LoginPage.js';
import { EmployeeDashboardPage } from './pages/EmployeeDashboardPage.js';
import { EmployeeHistoryPage } from './pages/EmployeeHistoryPage.js';
import { LeaveRequestPage } from './pages/LeaveRequestPage.js';
import { CorrectionPage } from './pages/CorrectionPage.js';
import { HrdDashboardPage } from './pages/HrdDashboardPage.js';
import { EmployeesPage } from './pages/EmployeesPage.js';
import { ApprovalsPage } from './pages/ApprovalsPage.js';
import { DivisionsPage } from './pages/DivisionsPage.js';
import { ReportsPage } from './pages/ReportsPage.js';
import { SettingsPage } from './pages/SettingsPage.js';
import { ProfilePage } from './pages/ProfilePage.js';

/**
 * Controller Aplikasi Utama Attendify (OOP Router & Session Manager).
 */
export class AttendifyApp {
  #api;
  #modal;
  #user = null;

  static ROUTE_META = {
    '/dashboard': ['Presensi Mandiri GPS', 'Clock-In / Clock-Out Geofencing — Fakultas Ilmu Komputer UPNVJ'],
    '/history': ['Riwayat Log Presensi', 'Catatan kehadiran pribadi & detail koordinat sesi'],
    '/leaves': ['Pengajuan Cuti & Izin SKD', 'Cuti tahunan H-3, izin sakit lampiran SKD, dan izin khusus'],
    '/correction': ['Koreksi Presensi & Lembur', 'Pengajuan perbaikan jam aktual dan klaim jam lembur'],
    '/hrd/monitoring': ['Dashboard Monitoring HRD', 'Live stream presensi karyawan & verifikasi koordinat HRD'],
    '/hrd/employees': ['Manajemen Data Karyawan', 'Direktori karyawan, divisi, tipe ikatan, dan kuota cuti'],
    '/hrd/approvals': ['Pusat Approval HRD', 'Persetujuan cuti tahunan, izin sakit SKD, dan koreksi presensi'],
    '/hrd/divisions': ['Manajemen Divisi & Kapasitas', 'Okupansi kursi per divisi & Head of Department'],
    '/hrd/reports': ['Rekapitulasi & Ekspor Laporan', 'Ringkasan kehadiran bulanan, ekspor Excel (CSV) & PDF'],
    '/hrd/settings': ['Pengaturan Sistem & Geofence', 'Titik koordinat kantor, radius meter, dan jam kerja'],
    '/profile': ['Profil Akun & Hak Akses', 'Informasi identitas dan hak akses RBAC polimorfik']
  };

  constructor() {
    this.#api = new ApiClient();
    this.#modal = new Modal('#modal-root');
  }

  async start() {
    window.addEventListener('hashchange', () => this.#renderRoute());

    if (this.#api.token) {
      try {
        const res = await this.#api.get('/auth/me');
        this.#user = res.data;
        this.#api.setUser(this.#user);
      } catch {
        this.#user = null;
        this.#api.clearSession();
      }
    }

    await this.#renderRoute();
  }

  navigate(route) {
    window.location.hash = `#${route}`;
  }

  #getDefaultRoute() {
    return this.#user?.role === 'hrd' ? '/hrd/monitoring' : '/dashboard';
  }

  async #renderRoute() {
    const rawHash = window.location.hash.replace(/^#/, '') || '';

    if (!this.#user) {
      const loginPage = new LoginPage('#app', {
        api: this.#api,
        onLoginSuccess: (user) => {
          this.#user = user;
          this.navigate(this.#getDefaultRoute());
        }
      });
      await loginPage.loadAndMount();
      return;
    }

    let route = rawHash && AttendifyApp.ROUTE_META[rawHash] ? rawHash : this.#getDefaultRoute();
    if (route.startsWith('/hrd/') && this.#user.role !== 'hrd') {
      Toast.warning('Akses ditolak: rute ini khusus Admin HRD.');
      route = '/dashboard';
    }

    const [pageTitle, pageSubtitle] = AttendifyApp.ROUTE_META[route];
    const shell = new AppShell('#app', {
      onNavigate: (nextRoute) => this.navigate(nextRoute),
      onLogout: () => {
        this.#api.clearSession();
        this.#user = null;
        Toast.success('Anda telah keluar dari sesi Attendify.');
        this.navigate('/login');
      }
    });
    shell.mount({
      user: this.#user,
      currentRoute: route,
      pageTitle,
      pageSubtitle
    });

    const page = this.#createPage(route);
    await page.loadAndMount();
  }

  #createPage(route) {
    const deps = { api: this.#api, modal: this.#modal, user: this.#user };
    switch (route) {
      case '/dashboard':
        return new EmployeeDashboardPage('#page-content', deps);
      case '/history':
        return new EmployeeHistoryPage('#page-content', deps);
      case '/leaves':
        return new LeaveRequestPage('#page-content', deps);
      case '/correction':
        return new CorrectionPage('#page-content', deps);
      case '/hrd/monitoring':
        return new HrdDashboardPage('#page-content', deps);
      case '/hrd/employees':
        return new EmployeesPage('#page-content', deps);
      case '/hrd/approvals':
        return new ApprovalsPage('#page-content', deps);
      case '/hrd/divisions':
        return new DivisionsPage('#page-content', deps);
      case '/hrd/reports':
        return new ReportsPage('#page-content', deps);
      case '/hrd/settings':
        return new SettingsPage('#page-content', deps);
      case '/profile':
        return new ProfilePage('#page-content', deps);
      default:
        return new EmployeeDashboardPage('#page-content', deps);
    }
  }
}

const app = new AttendifyApp();
app.start();
