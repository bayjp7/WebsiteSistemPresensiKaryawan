import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 05 - Pengajuan Cuti, Izin Sakit (SKD) & Izin Khusus Karyawan.
 */
export class LeaveRequestPage extends BaseComponent {
  #api;
  #user;
  #requests = [];
  #colleagues = [];
  #selectedKategori = 'cuti';

  constructor(selector, { api, user }) {
    super(selector);
    this.#api = api;
    this.#user = user;
  }

  async loadAndMount() {
    try {
      const [reqRes, empRes] = await Promise.all([
        this.#api.get('/leaves/my'),
        this.#api.get('/employees')
      ]);
      this.#requests = (reqRes.data || []).filter((r) => ['cuti', 'sakit', 'izin'].includes(r.kategori));
      this.#colleagues = (empRes.data || []).filter((e) => e.id !== this.#user?.id && e.status_akun !== 'nonaktif');
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const todayIso = new Date().toISOString().slice(0, 10);
    const sisaCuti = Math.max(0, (this.#user?.kuotaCutiTahunan ?? 12) - (this.#user?.kuotaCutiTerpakai ?? 0));

    return `
      <div class="grid-2">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Ajukan Cuti / Sakit / Izin</h2>
              <p class="card-subtitle">Sisa kuota cuti tahunan Anda: <strong>${sisaCuti} hari</strong></p>
            </div>
          </div>

          <form id="leave-form" class="form-grid">
            <div class="form-group">
              <label class="form-label" for="lv-kategori">Kategori Pengajuan (Polimorfik PBO)</label>
              <select id="lv-kategori" class="form-control">
                <option value="cuti" ${this.#selectedKategori === 'cuti' ? 'selected' : ''}>Cuti Tahunan (Minimal H-3, potong kuota)</option>
                <option value="sakit" ${this.#selectedKategori === 'sakit' ? 'selected' : ''}>Izin Sakit / SKD (Wajib SKD jika &gt; 1 hari)</option>
                <option value="izin" ${this.#selectedKategori === 'izin' ? 'selected' : ''}>Izin Khusus (Maks 3 hari, tidak potong kuota)</option>
              </select>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label" for="lv-mulai">Tanggal Mulai</label>
                <input id="lv-mulai" type="date" class="form-control" value="${todayIso}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="lv-selesai">Tanggal Selesai</label>
                <input id="lv-selesai" type="date" class="form-control" value="${todayIso}" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="lv-delegasi">Rekan Delegasi Tugas (Opsional)</label>
              <select id="lv-delegasi" class="form-control">
                <option value="">-- Tidak ada delegasi --</option>
                ${this.#colleagues
                  .map(
                    (c) => `<option value="${c.id}">${Formatters.escapeHtml(c.nama)} (${Formatters.escapeHtml(c.nip)})</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="lv-lampiran">
                Lampiran SKD / Bukti Pendukung ${this.#selectedKategori === 'sakit' ? '(Wajib jika > 1 hari)' : '(Opsional)'}
              </label>
              <input id="lv-lampiran" type="file" class="form-control" accept=".pdf,.png,.jpg,.jpeg" />
            </div>

            <div class="form-group">
              <label class="form-label" for="lv-alasan">Alasan Pengajuan</label>
              <textarea id="lv-alasan" class="form-control" rows="3" placeholder="Jelaskan alasan pengajuan minimal 5 karakter..." required></textarea>
            </div>

            <button type="submit" class="btn-lime" id="lv-submit-btn">Kirim Pengajuan</button>
          </form>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Riwayat Cuti & Izin Saya</h2>
              <p class="card-subtitle">Pantau status persetujuan Admin HRD</p>
            </div>
          </div>

          ${
            this.#requests.length
              ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Kategori</th>
                    <th>Tanggal</th>
                    <th>Durasi</th>
                    <th>Status</th>
                    <th>Catatan HRD</th>
                  </tr>
                </thead>
                <tbody>
                  ${this.#requests
                    .map(
                      (r) => `
                    <tr>
                      <td>${Formatters.kategoriBadge(r.kategori)}</td>
                      <td>
                        ${Formatters.formatDate(r.tgl_mulai)}
                        ${r.tgl_selesai !== r.tgl_mulai ? ` s.d. ${Formatters.formatDate(r.tgl_selesai)}` : ''}
                      </td>
                      <td>${r.durasi_hari} Hari</td>
                      <td>${Formatters.statusBadge(r.status)}</td>
                      <td style="font-size:12px;color:var(--text-secondary);">
                        ${Formatters.escapeHtml(r.catatan_approval || r.alasan)}
                      </td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : '<div class="empty-state">Belum ada pengajuan cuti/izin.</div>'
          }
        </section>
      </div>
    `;
  }

  bindEvents() {
    const kategoriEl = this.container.querySelector('#lv-kategori');
    kategoriEl?.addEventListener('change', (e) => {
      this.#selectedKategori = e.target.value;
      this.mount();
    });

    const form = this.container.querySelector('#leave-form');
    const submitBtn = this.container.querySelector('#lv-submit-btn');

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';

      try {
        const fileInput = this.container.querySelector('#lv-lampiran');
        let lampiran = null;
        if (fileInput?.files?.length) {
          lampiran = await Formatters.fileToBase64(fileInput.files[0]);
        }

        await this.#api.post('/leaves', {
          kategori: this.container.querySelector('#lv-kategori').value,
          tglMulai: this.container.querySelector('#lv-mulai').value,
          tglSelesai: this.container.querySelector('#lv-selesai').value,
          delegasiEmployeeId: this.container.querySelector('#lv-delegasi').value || null,
          alasan: this.container.querySelector('#lv-alasan').value,
          lampiran
        });

        Toast.success('Pengajuan berhasil dikirim ke HRD!');
        await this.loadAndMount();
      } catch (err) {
        Toast.error(err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kirim Pengajuan';
      }
    });
  }
}
