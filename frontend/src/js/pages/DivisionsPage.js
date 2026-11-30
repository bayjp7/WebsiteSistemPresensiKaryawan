import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 08 (Manajemen Divisi & Kapasitas Kursi) & Layar 08B (Modal Detail Anggota / Edit Divisi).
 */
export class DivisionsPage extends BaseComponent {
  #api;
  #modal;
  #divisions = [];
  #employees = [];

  constructor(selector, { api, modal }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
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

  render() {
    return `
      <div class="card-header">
        <div>
          <h2 class="card-title">Manajemen Divisi & Kapasitas Fakultas Ilmu Komputer UPNVJ</h2>
          <p class="card-subtitle">Menerapkan PBO P13 Aggregation (<code>Divisi o-- Karyawan</code>) & <code>Reportable</code></p>
        </div>
        <button type="button" class="btn-lime btn-sm" id="btn-add-div">+ Tambah Divisi</button>
      </div>

      <div class="grid-3">
        ${this.#divisions
          .map((d, idx) => {
            const pct = Math.min(100, d.persentaseTerisi || 0);
            return `
            <article class="card" style="display:flex;flex-direction:column;gap:14px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div>
                  <span class="badge badge-lime" style="margin-bottom:6px;">${Formatters.escapeHtml(d.kode)}</span>
                  <h3 style="font-size:16px;font-weight:700;">${Formatters.escapeHtml(d.nama)}</h3>
                </div>
                ${Formatters.statusBadge(d.kebijakan_presensi)}
              </div>

              <p style="font-size:12px;color:var(--text-secondary);min-height:34px;">
                ${Formatters.escapeHtml(d.deskripsi || '-')}
              </p>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;">
                  <span style="color:var(--text-secondary);">Okupansi Kursi</span>
                  <strong>${d.jumlahAnggota} / ${d.kapasitas_kursi} (${d.persentaseTerisi}%)</strong>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%;"></div>
                </div>
              </div>

              <div style="font-size:12px;color:var(--text-secondary);">
                Head of Dept: <strong style="color:var(--text-primary);">${Formatters.escapeHtml(d.head?.nama || 'Belum ditetapkan')}</strong>
              </div>

              <div style="display:flex;gap:8px;margin-top:auto;">
                <button type="button" class="btn-secondary btn-sm btn-div-detail" data-index="${idx}" style="flex:1;">
                  Anggota (08B)
                </button>
                <button type="button" class="btn-secondary btn-sm btn-div-edit" data-index="${idx}">
                  Edit
                </button>
              </div>
            </article>
          `;
          })
          .join('')}
      </div>
    `;
  }

  bindEvents() {
    this.container.querySelector('#btn-add-div')?.addEventListener('click', () => this.#openDivisionFormModal(null));

    this.container.querySelectorAll('.btn-div-detail').forEach((btn) => {
      btn.addEventListener('click', () => {
        const div = this.#divisions[Number(btn.dataset.index)];
        if (div) this.#openMembersModal(div);
      });
    });

    this.container.querySelectorAll('.btn-div-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const div = this.#divisions[Number(btn.dataset.index)];
        if (div) this.#openDivisionFormModal(div);
      });
    });
  }

  #openMembersModal(div) {
    const members = div.anggota || [];
    this.#modal.open({
      title: `Anggota Divisi ${div.kode} — ${div.nama} (Layar 08B)`,
      bodyHtml: `
        <div class="form-grid">
          <div class="card-elevated">
            <div><strong>Lokasi:</strong> ${Formatters.escapeHtml(div.lokasi_lantai || '-')}</div>
            <div><strong>Okupansi:</strong> ${div.jumlahAnggota} / ${div.kapasitas_kursi} Kursi (${div.persentaseTerisi}%)</div>
          </div>
          ${
            members.length
              ? `
            <table class="data-table">
              <thead>
                <tr><th>NIP</th><th>Nama</th><th>Jabatan</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${members
                  .map(
                    (m) => `
                  <tr>
                    <td><code>${Formatters.escapeHtml(m.nip)}</code></td>
                    <td>${Formatters.escapeHtml(m.nama)}</td>
                    <td>${Formatters.escapeHtml(m.jabatan)}</td>
                    <td>${Formatters.statusBadge(m.status_akun)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          `
              : '<div class="empty-state">Belum ada karyawan pada divisi ini.</div>'
          }
        </div>
      `
    });
  }

  #openDivisionFormModal(div) {
    const isEdit = Boolean(div);
    this.#modal.open({
      title: isEdit ? `Edit Divisi — ${div.kode}` : 'Tambah Divisi Baru',
      bodyHtml: `
        <form id="div-modal-form" class="form-grid">
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="d-kode">Kode Divisi</label>
              <input id="d-kode" class="form-control" value="${Formatters.escapeHtml(div?.kode || '')}" placeholder="DIV-QA" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="d-nama">Nama Divisi</label>
              <input id="d-nama" class="form-control" value="${Formatters.escapeHtml(div?.nama || '')}" required />
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="d-kap">Kapasitas Kursi</label>
              <input id="d-kap" type="number" min="1" class="form-control" value="${div?.kapasitas_kursi ?? 10}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="d-pol">Kebijakan Presensi</label>
              <select id="d-pol" class="form-control">
                <option value="wfo_ketat" ${div?.kebijakan_presensi === 'wfo_ketat' ? 'selected' : ''}>WFO Ketat (15m)</option>
                <option value="hybrid_dinas_luar" ${div?.kebijakan_presensi === 'hybrid_dinas_luar' ? 'selected' : ''}>Hybrid / Dinas Luar</option>
                <option value="darurat_wfh" ${div?.kebijakan_presensi === 'darurat_wfh' ? 'selected' : ''}>Darurat WFH</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="d-head">Head of Department</label>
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
            <label class="form-label" for="d-desc">Deskripsi</label>
            <textarea id="d-desc" class="form-control" rows="2">${Formatters.escapeHtml(div?.deskripsi || '')}</textarea>
          </div>

          <button type="submit" class="btn-lime">${isEdit ? 'Simpan Perubahan' : 'Buat Divisi'}</button>
        </form>
      `,
      onMounted: (bodyEl, modal) => {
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
