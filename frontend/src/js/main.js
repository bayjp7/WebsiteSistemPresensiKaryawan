import { ApiClient } from './core/ApiClient.js';
import { AppShell } from './components/AppShell.js';
import { Modal } from './components/Modal.js';
import { Toast } from './components/Toast.js';
import { LoginPage } from './pages/LoginPage.js';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.js';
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
    '/dashboard': ['DASHBOARD PRESENSI KARYAWAN', 'Sistem presensi mandiri harian berbasis validasi lokasi GPS & riwayat jam kerja.'],
    '/history': ['RIWAYAT PRESENSI MANDIRI', 'Catatan kehadiran pribadi tervalidasi sensor GPS dan tercatat otomatis ke database Supabase.'],
    '/leaves': ['FORM PENGAJUAN IZIN & CUTI MANDIRI', 'Ajukan permohonan ketidakhadiran resmi, cuti tahunan, atau izin sakit dengan surat keterangan dokter.'],
    '/correction': ['PROFIL AKUN & KOREKSI PRESENSI MANDIRI', 'Kelola profil pegawai, ajukan koreksi jam presensi (lupa clock-out / dinas luar), serta klaim jam lembur.'],
    '/hrd/monitoring': ['PANEL MONITORING PRESENSI HRD', 'Pemantauan kehadiran real-time seluruh karyawan, validasi radius GPS kantor, dan anomali keterlambatan.'],
    '/hrd/employees': ['MANAJEMEN DATA KARYAWAN', 'Kelola data induk karyawan, penempatan divisi, dan hak akses akun sistem presensi.'],
    '/hrd/approvals': ['PERSETUJUAN IZIN & CUTI', 'Tinjau dan proses permohonan ketidakhadiran, surat sakit dokter (SKD), dan cuti tahunan karyawan.'],
    '/hrd/divisions': ['MANAJEMEN DATA DIVISI & DEPARTEMEN', 'Kelola struktur divisi organisasi, alokasi kapasitas kuota staf, dan kepala departemen.'],
    '/hrd/reports': ['REKAPITULASI & EKSPOR LAPORAN PRESENSI', 'Laporan rekapitulasi kehadiran resmi karyawan terpusat dengan opsi ekspor PDF dan spreadsheet Excel.'],
    '/hrd/settings': ['PENGATURAN SISTEM, GEOFENCE & ATURAN CUTI', 'Konfigurasi titik koordinat kantor pusat, radius toleransi WFO, jam kerja shift, dan aturan kuota cuti tahunan.'],
    '/profile': ['PROFIL AKUN & HAK AKSES', 'Informasi identitas pegawai, penempatan divisi, dan hak akses RBAC sistem Attendify.']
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
      if (rawHash === '/forgot-password') {
        const forgotPage = new ForgotPasswordPage('#app', {
          api: this.#api,
          onBackToLogin: () => this.navigate('/login')
        });
        forgotPage.loadAndMount();
        return;
      }

      const loginPage = new LoginPage('#app', {
        api: this.#api,
        onLoginSuccess: (user) => {
          this.#user = user;
          this.navigate(this.#getDefaultRoute());
        },
        onForgotPassword: () => this.navigate('/forgot-password')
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
      onLogout: async () => {
        try {
          await this.#api.post('/auth/logout', {});
        } catch {
          // Tetap bersihkan sesi lokal jika server tidak merespons
        }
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
    const deps = {
      api: this.#api,
      modal: this.#modal,
      user: this.#user,
      navigate: (nextRoute) => this.navigate(nextRoute)
    };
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
