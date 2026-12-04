import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 08 (Manajemen Data Divisi & Departemen) & Layar 08B (Modal Tambah/Edit Divisi) — Figma 1:1.
 */
export class DivisionsPage extends BaseComponent {
  #api;
  #modal;
  #navigate;
  #divisions = [];
  #employees = [];
  #filters = { search: '', mode: 'semua' };

  constructor(selector, { api, modal, navigate }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
    this.#navigate = navigate;
  }

  async loadAndMount() {
    try {
      const [divRes, empRes] = await Promise.all([
        this.#api.get('/divisions'),
        this.#api.get('/employees')
      ]);
      this.#divisions = divRes.data || [];
      this.#employees = empRes.data || [];
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  #getFiltered() {
    const q = this.#filters.search.trim().toLowerCase();
    return this.#divisions.filter((d) => {
      if (this.#filters.mode === 'penuh' && (d.jumlahAnggota || 0) < (d.kapasitas_kursi || 1)) return false;
      if (q) {
        const hay = `${d.kode || ''} ${d.nama || ''} ${d.head?.nama || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  render() {
    const totalDiv = this.#divisions.length;
    const totalPersonel = this.#divisions.reduce((s, d) => s + Number(d.jumlahAnggota || 0), 0);
    const totalKapasitas = this.#divisions.reduce((s, d) => s + Number(d.kapasitas_kursi || 0), 0);
    const rataPerDiv = totalDiv ? (totalPersonel / totalDiv).toFixed(1) : '0.0';
    const pctTerisi = totalKapasitas ? ((totalPersonel / totalKapasitas) * 100).toFixed(1) : '0.0';
    const terbesar = [...this.#divisions].sort((a, b) => (b.jumlahAnggota || 0) - (a.jumlahAnggota || 0))[0];
    const rows = this.#getFiltered();

    return `
      <!-- 4 KPI CARDS (FIGMA 08) -->
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TOTAL DIVISI</span>
            <span class="badge badge-lime" style="font-size:10px;">100% Aktif</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${totalDiv}</span>
            <span class="kpi-unit">Divisi</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TOTAL PERSONEL</span>
            <span class="badge badge-muted" style="font-size:10px;">Rata-rata ${rataPerDiv}/Div</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${totalPersonel}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">KAPASITAS KUOTA</span>
            <span class="badge badge-lime" style="font-size:10px;">${pctTerisi}% Terisi</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${totalKapasitas}</span>
            <span class="kpi-unit">Kursi</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">DIVISI TERBESAR</span>
            <span class="badge badge-sky" style="font-size:10px;">${Formatters.escapeHtml(terbesar?.nama?.split(' ')[0] || 'SDM')}</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${Formatters.escapeHtml(terbesar?.kode?.replace('DIV-', '') || '-')}</span>
            <span class="kpi-unit">${terbesar?.jumlahAnggota ?? 0} Karyawan</span>
          </div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="filter-bar">
            <input id="div-search" class="form-control" style="min-width:280px;" placeholder="🔍 Cari nama divisi, kode, atau kepala..." value="${Formatters.escapeHtml(this.#filters.search)}" />
          </div>
          <div class="pill-tabs">
            <button type="button" class="pill-tab-btn ${this.#filters.mode === 'semua' ? 'active' : ''}" data-div-mode="semua">Semua Divisi (${totalDiv})</button>
            <button type="button" class="pill-tab-btn ${this.#filters.mode === 'penuh' ? 'active' : ''}" data-div-mode="penuh">Kapasitas Penuh</button>
          </div>
        </div>

        ${
          rows.length
            ? `
          <div class="figma-table-wrap">
            <table class="figma-table">
              <thead>
                <tr>
                  <th>KODE & NAMA DIVISI</th>
                  <th>KEPALA DIVISI (LEAD)</th>
                  <th>ALOKASI ANGGOTA</th>
                  <th>OKUPANSI KUOTA</th>
                  <th>STATUS</th>
                  <th>AKSI (CRUD)</th>
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map((d, idx) => {
                    const pct = Math.min(100, Number(d.persentaseTerisi || 0));
                    const isAmber = pct < 82;
                    const isFull = (d.jumlahAnggota || 0) >= (d.kapasitas_kursi || 1);
                    return `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:10px;">
                            ${Formatters.divisionCodeBadge(d.kode)}
                            <strong>${Formatters.escapeHtml(d.nama)}</strong>
                          </div>
                        </td>
                        <td>
                          <strong>${Formatters.escapeHtml(d.head?.nama || 'Belum ditetapkan')}</strong><br/>
                          <span style="font-size:11px;color:var(--text-muted);">Head of Department</span>
                        </td>
                        <td style="color:var(--text-secondary);">
                          ${d.jumlahAnggota ?? 0} / ${d.kapasitas_kursi ?? 10} Kursi ${isFull ? '(Penuh)' : ''}
                        </td>
                        <td>
                          <div class="inline-progress-cell">
                            <div class="inline-progress-track">
                              <div class="inline-progress-fill ${isAmber ? 'amber' : ''}" style="width:${pct}%;"></div>
                            </div>
                            <span style="font-size:12px;font-weight:700;color:${isAmber ? 'var(--status-warning-amber)' : 'var(--brand-primary-lime)'};">${pct}%</span>
                          </div>
                        </td>
                        <td>${Formatters.statusBadge('aktif')}</td>
                        <td>
                          <div style="display:flex;gap:6px;">
                            <button type="button" class="btn-secondary btn-sm btn-div-detail" data-index="${idx}">Detail</button>
                            <button type="button" class="btn-secondary btn-sm btn-div-edit" data-index="${idx}">Edit</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--text-muted);">
            Menampilkan ${rows.length} dari ${totalDiv} divisi resmi terdaftar di Fakultas Ilmu Komputer UPNVJ
          </div>
        `
            : '<div class="empty-state">Tidak ada divisi yang cocok dengan filter.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `
        <button type="button" class="btn-secondary btn-sm" id="btn-go-employees">👥 Data Karyawan</button>
        <button type="button" class="btn-lime btn-sm" id="btn-add-div">+ Tambah Divisi Baru</button>
      `;
      actionsEl.querySelector('#btn-go-employees')?.addEventListener('click', () => this.#navigate?.('/hrd/employees'));
      actionsEl.querySelector('#btn-add-div')?.addEventListener('click', () => this.#openDivisionFormModal(null));
    }

    this.container.querySelector('#div-search')?.addEventListener('input', (e) => {
      this.#filters.search = e.target.value;
      this.mount();
      const input = this.container.querySelector('#div-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    this.container.querySelectorAll('[data-div-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#filters.mode = btn.dataset.divMode;
        this.mount();
      });
    });

    const filtered = this.#getFiltered();
    this.container.querySelectorAll('.btn-div-detail').forEach((btn) => {
      btn.addEventListener('click', () => {
        const div = filtered[Number(btn.dataset.index)];
        if (div) this.#openMembersModal(div);
      });
    });

    this.container.querySelectorAll('.btn-div-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const div = filtered[Number(btn.dataset.index)];
        if (div) this.#openDivisionFormModal(div);
      });
    });
  }

  #openMembersModal(div) {
    const members = div.anggota || [];
    this.#modal.open({
      title: `Anggota Divisi ${div.kode}`,
      subtitle: `${div.nama} • ${div.jumlahAnggota} / ${div.kapasitas_kursi} Kursi (${div.persentaseTerisi}%)`,
      bodyHtml: `
        <div class="form-grid">
          <div class="card-elevated" style="font-size:12.5px;color:var(--text-secondary);">
            <div><strong style="color:var(--text-primary);">Lokasi:</strong> ${Formatters.escapeHtml(div.lokasi_lantai || 'Fakultas Ilmu Komputer UPNVJ')}</div>
            <div><strong style="color:var(--text-primary);">Deskripsi:</strong> ${Formatters.escapeHtml(div.deskripsi || '-')}</div>
          </div>
          ${
            members.length
              ? `
            <div class="figma-table-wrap">
              <table class="figma-table">
                <thead>
                  <tr><th>NIP</th><th>NAMA</th><th>JABATAN</th><th>STATUS</th></tr>
                </thead>
                <tbody>
                  ${members
                    .map(
                      (m) => `
                    <tr>
                      <td>${Formatters.escapeHtml(m.nip)}</td>
                      <td><strong>${Formatters.escapeHtml(m.nama)}</strong></td>
                      <td style="color:var(--text-secondary);">${Formatters.escapeHtml(m.jabatan)}</td>
                      <td>${Formatters.statusBadge(m.status_akun)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : '<div class="empty-state">Belum ada karyawan pada divisi ini.</div>'
          }
        </div>
      `
    });
  }

  #openDivisionFormModal(div) {
    const isEdit = Boolean(div);
    let selectedPol = div?.kebijakan_presensi || 'wfo_ketat';

    this.#modal.open({
      title: isEdit ? `Edit Divisi — ${div.kode}` : 'Tambah Divisi & Departemen Baru',
      subtitle: 'Konfigurasi unit divisi baru, kepala departemen, dan kuota kursi.',
      bodyHtml: `
        <form id="div-modal-form" class="form-grid" style="gap:14px;">
          <div class="grid-2" style="gap:12px;">
            <div class="form-group">
              <label class="form-label" for="d-kode">Kode Unik Divisi</label>
              <input id="d-kode" class="form-control" value="${Formatters.escapeHtml(div?.kode || '')}" placeholder="DIV-PRD" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="d-kap">Kuota Kapasitas Kursi</label>
              <input id="d-kap" type="number" min="1" class="form-control" value="${div?.kapasitas_kursi ?? 10}" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="d-nama">Nama Resmi Divisi / Departemen</label>
            <input id="d-nama" class="form-control" value="${Formatters.escapeHtml(div?.nama || '')}" placeholder="Product Management & UI/UX Design" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="d-head">Kepala Divisi (Head of Department)</label>
            <select id="d-head" class="form-control">
              <option value="">-- Belum dipilih --</option>
              ${this.#employees
                .map(
                  (e) => `<option value="${e.id}" ${div?.head_employee_id === e.id ? 'selected' : ''}>${Formatters.escapeHtml(e.nama)} (${Formatters.escapeHtml(e.nip)})</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="d-desc">Deskripsi & Ruang Lingkup Departemen</label>
            <input id="d-desc" class="form-control" value="${Formatters.escapeHtml(div?.deskripsi || '')}" placeholder="Riset produk digital, desain UI/UX, dan pengujian kualitas sistem." />
          </div>

          <div class="form-group">
            <label class="form-label">Kebijakan Mode Presensi Divisi</label>
            <input type="hidden" id="d-pol" value="${selectedPol}" />
            <div class="grid-2" style="gap:10px;">
              <button type="button" class="portal-option div-pol-btn ${selectedPol === 'wfo_ketat' ? 'active' : ''}" data-pol="wfo_ketat">
                <div class="portal-option-title"><span class="portal-radio-dot"></span><span>WFO Reguler (Geofence)</span></div>
                <div class="portal-option-sub">Wajib clock-in di area FIK UPNVJ</div>
              </button>
              <button type="button" class="portal-option div-pol-btn ${selectedPol !== 'wfo_ketat' ? 'active' : ''}" data-pol="hybrid_dinas_luar">
                <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Hybrid & Dinas Luar (Fleksibel)</span></div>
                <div class="portal-option-sub">Izinkan presensi kunjungan klien / WFH</div>
              </button>
            </div>
          </div>

          <div class="modal-footer-center">
            <button type="button" class="btn-secondary" id="div-cancel-btn">× Batal</button>
            <button type="submit" class="btn-lime">✓ ${isEdit ? 'Simpan Perubahan' : 'Simpan Divisi Baru'}</button>
          </div>
        </form>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#div-cancel-btn')?.addEventListener('click', () => modal.close());
        bodyEl.querySelectorAll('.div-pol-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedPol = btn.dataset.pol;
            bodyEl.querySelector('#d-pol').value = selectedPol;
            bodyEl.querySelectorAll('.div-pol-btn').forEach((b) => b.classList.toggle('active', b === btn));
          });
        });

        bodyEl.querySelector('#div-modal-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            kode: bodyEl.querySelector('#d-kode').value,
            nama: bodyEl.querySelector('#d-nama').value,
            kapasitasKursi: Number(bodyEl.querySelector('#d-kap').value),
            kebijakanPresensi: bodyEl.querySelector('#d-pol').value,
            headEmployeeId: bodyEl.querySelector('#d-head').value || null,
            deskripsi: bodyEl.querySelector('#d-desc').value
          };
          try {
            if (isEdit) {
              await this.#api.put(`/divisions/${div.id}`, payload);
              Toast.success('Divisi berhasil diperbarui.');
            } else {
              await this.#api.post('/divisions', payload);
              Toast.success('Divisi baru berhasil dibuat.');
            }
            modal.close();
            await this.loadAndMount();
          } catch (err) {
            Toast.error(err.message);
          }
        });
      }
    });
  }
}
