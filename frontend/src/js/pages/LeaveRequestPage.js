import { BaseComponent } from '../components/BaseComponent.js';
import { DatePickerHelper } from '../components/DatePickerHelper.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 07 - Form Pengajuan Izin & Cuti Mandiri Karyawan (Figma 1:1).
 */
export class LeaveRequestPage extends BaseComponent {
  #api;
  #user;
  #navigate;
  #requests = [];
  #colleagues = [];
  #selectedKategori = 'cuti';
  #tglMulai = new Date().toISOString().slice(0, 10);
  #tglSelesai = new Date().toISOString().slice(0, 10);
  #selectedFile = null;

  constructor(selector, { api, user, navigate }) {
    super(selector);
    this.#api = api;
    this.#user = user;
    this.#navigate = navigate;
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

  #calcDuration() {
    const s = new Date(this.#tglMulai);
    const e = new Date(this.#tglSelesai);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 1;
    return Math.floor((e - s) / 86400000) + 1;
  }

  render() {
    const totalKuota = this.#user?.kuotaCutiTahunan ?? 12;
    const terpakai = this.#user?.kuotaCutiTerpakai ?? 0;
    const sisaCuti = Math.max(0, totalKuota - terpakai);
    const durasi = this.#calcDuration();
    const diajukan = this.#selectedKategori === 'cuti' ? durasi : 0;
    const sisaAkhir = Math.max(0, sisaCuti - diajukan);

    const pctTerpakai = Math.round((terpakai / Math.max(1, totalKuota)) * 100);
    const pctDiajukan = Math.round((diajukan / Math.max(1, totalKuota)) * 100);
    const pctSisa = Math.max(0, 100 - pctTerpakai - pctDiajukan);

    const kategoriOptions = [
      { id: 'cuti', title: 'Cuti Tahunan', sub: `Sisa kuota: ${sisaCuti} hari` },
      { id: 'sakit', title: 'Sakit (Surat Dokter)', sub: 'Wajib unggah resep/SKD' },
      { id: 'izin', title: 'Izin Khusus', sub: 'Pernikahan, duka, ujian' }
    ];

    return `
      <div class="figma-form-grid">
        <!-- KOLOM KIRI: FORM PERMOHONAN -->
        <section class="card">
          <div class="card-header" style="margin-bottom:18px;">
            <h2 class="card-title" style="font-size:13px;text-transform:uppercase;letter-spacing:0.03em;">DATA PERMOHONAN KETIDAKHADIRAN</h2>
            <span style="font-size:12px;color:var(--text-muted);">Lengkapi data dengan benar</span>
          </div>

          <form id="leave-form" class="form-grid" style="gap:16px;">
            <div class="form-group">
              <label class="form-label">Pilih Kategori Permohonan</label>
              <input type="hidden" id="lv-kategori" value="${this.#selectedKategori}" />
              <div class="grid-3" style="gap:10px;">
                ${kategoriOptions
                  .map(
                    (k) => `
                  <button type="button" class="portal-option lv-cat-btn ${this.#selectedKategori === k.id ? 'active' : ''}" data-cat="${k.id}">
                    <div class="portal-option-title">
                      <span class="portal-radio-dot"></span>
                      <span>${k.title}</span>
                    </div>
                    <div class="portal-option-sub">${k.sub}</div>
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="grid-2" style="gap:12px;">
              <div class="form-group">
                <label class="form-label">Tanggal Mulai</label>
                ${DatePickerHelper.renderDateSelect({ id: 'lv-mulai', value: this.#tglMulai })}
              </div>
              <div class="form-group">
                <label class="form-label">Tanggal Selesai</label>
                ${DatePickerHelper.renderDateSelect({ id: 'lv-selesai', value: this.#tglSelesai })}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Total Durasi Kerja</label>
              <div class="lime-value-box" id="lv-durasi-box">${durasi} Hari Kerja Efektif</div>
            </div>

            <div class="form-group">
              <label class="form-label" for="lv-alasan">Alasan & Keterangan Pengajuan</label>
              <textarea id="lv-alasan" class="form-control" rows="3" placeholder="Jelaskan keperluan pengajuan cuti/izin minimal 5 karakter..." required></textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="lv-lampiran">
                Lampiran Dokumen / Bukti Pendukung (${this.#selectedKategori === 'sakit' ? 'Wajib SKD jika > 1 hari' : 'Opsional untuk cuti, wajib untuk sakit'})
              </label>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--bg-input);border:1px solid var(--border-default);border-radius:10px;padding:8px 12px;">
                <input id="lv-lampiran" type="file" accept=".pdf,.png,.jpg,.jpeg" style="color:var(--status-info-sky);font-size:12.5px;width:100%;" />
                ${
                  this.#selectedFile
                    ? `<span class="badge badge-lime">✓ Terunggah</span>`
                    : `<span class="badge badge-muted">PDF / JPG</span>`
                }
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="lv-delegasi">Delegasi Tanggung Jawab Tim (Pengganti Sementara)</label>
              <select id="lv-delegasi" class="form-control">
                <option value="">-- Pilih rekan pengganti sementara (opsional) --</option>
                ${this.#colleagues
                  .map(
                    (c) => `<option value="${c.id}">${Formatters.escapeHtml(c.nama)} (${Formatters.escapeHtml(c.jabatan || 'Staff')} • ${Formatters.escapeHtml(c.nip)})</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:4px;">
              <button type="button" class="btn-secondary" id="lv-cancel-btn">× Batal</button>
              <button type="submit" class="btn-lime" id="lv-submit-btn">✈ Kirim Pengajuan ke HRD</button>
            </div>
          </form>
        </section>

        <!-- KOLOM KANAN: RINGKASAN KUOTA + RIWAYAT + SOP -->
        <div class="figma-stack">
          <section class="card" style="padding:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span class="kpi-label">RINGKASAN KUOTA CUTI TAHUN 2026</span>
              <span style="font-size:12px;font-weight:700;color:var(--text-primary);">${totalKuota} Hari Total</span>
            </div>
            <div class="grid-3" style="gap:10px;margin-bottom:10px;">
              <div>
                <div style="font-size:20px;font-weight:800;">${terpakai} Hari</div>
                <div style="font-size:11px;color:var(--text-muted);">Terpakai</div>
              </div>
              <div>
                <div style="font-size:20px;font-weight:800;color:var(--status-warning-amber);">${diajukan} Hari</div>
                <div style="font-size:11px;color:var(--text-muted);">Diajukan</div>
              </div>
              <div>
                <div style="font-size:20px;font-weight:800;color:var(--brand-primary-lime);">${sisaAkhir} Hari</div>
                <div style="font-size:11px;color:var(--text-muted);">Sisa Akhir</div>
              </div>
            </div>
            <div class="seg-bar">
              <div class="seg-part seg-muted" style="width:${Math.max(4, pctTerpakai)}%;"></div>
              <div class="seg-part seg-amber" style="width:${Math.max(0, pctDiajukan)}%;"></div>
              <div class="seg-part seg-lime" style="width:${Math.max(4, pctSisa)}%;"></div>
            </div>
          </section>

          <section class="card" style="padding:18px;">
            <div style="margin-bottom:12px;">
              <span class="kpi-label">STATUS PENGAJUAN TERAKHIR ANDA</span>
            </div>
            ${
              this.#requests.length
                ? `
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${this.#requests
                  .slice(0, 5)
                  .map(
                    (r) => `
                  <div class="sidebar-list-item">
                    <div style="min-width:0;">
                      <strong>${Formatters.escapeHtml(r.alasan?.slice(0, 42) || r.kategori.toUpperCase())}</strong>
                      <span class="sub">${Formatters.formatDate(r.tgl_mulai)}${r.tgl_selesai !== r.tgl_mulai ? ` - ${Formatters.formatDate(r.tgl_selesai)}` : ''} (${r.durasi_hari} Hari)</span>
                    </div>
                    ${Formatters.statusBadge(r.status)}
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : '<div class="empty-state" style="padding:20px 10px;">Belum ada pengajuan cuti/izin.</div>'
            }
          </section>

          <div class="sop-card">
            <div class="sop-card-title">Ketentuan SOP Pengajuan</div>
            <p>
              Pengajuan Cuti Tahunan wajib dikirimkan minimal H-3 sebelum tanggal cuti. Izin sakit lebih dari 1 hari wajib disertai Surat Keterangan Dokter (SKD) resmi.
            </p>
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const sisaCuti = Math.max(0, (this.#user?.kuotaCutiTahunan ?? 12) - (this.#user?.kuotaCutiTerpakai ?? 0));
    const statusText = document.querySelector('#topbar-status-text');
    const statusPill = document.querySelector('#topbar-status-pill');
    if (statusPill && statusText) {
      statusPill.className = 'status-live-pill';
      statusText.textContent = `Sisa Kuota Cuti: ${sisaCuti} Hari (2026)`;
    }
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `<button type="button" class="btn-secondary btn-sm" id="btn-back-dash">← Kembali ke Dashboard</button>`;
      actionsEl.querySelector('#btn-back-dash')?.addEventListener('click', () => this.#navigate?.('/dashboard'));
    }

    this.container.querySelectorAll('.lv-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#selectedKategori = btn.dataset.cat;
        this.mount();
      });
    });

    DatePickerHelper.bindDateSelect(this.container, 'lv-mulai', (val) => {
      this.#tglMulai = val;
      if (this.#tglSelesai < this.#tglMulai) this.#tglSelesai = this.#tglMulai;
      this.mount();
    });

    DatePickerHelper.bindDateSelect(this.container, 'lv-selesai', (val) => {
      this.#tglSelesai = val;
      this.mount();
    });

    this.container.querySelector('#lv-lampiran')?.addEventListener('change', (e) => {
      this.#selectedFile = e.target.files?.[0] || null;
      const badge = e.target.nextElementSibling;
      if (badge) {
        badge.className = this.#selectedFile ? 'badge badge-lime' : 'badge badge-muted';
        badge.textContent = this.#selectedFile ? '✓ Terunggah' : 'PDF / JPG';
      }
    });

    this.container.querySelector('#lv-cancel-btn')?.addEventListener('click', () => {
      this.#navigate?.('/dashboard');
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

        this.#selectedFile = null;
        Toast.success('Pengajuan berhasil dikirim ke HRD!');
        await this.loadAndMount();
      } catch (err) {
        Toast.error(err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '✈ Kirim Pengajuan ke HRD';
      }
    });
  }
}
