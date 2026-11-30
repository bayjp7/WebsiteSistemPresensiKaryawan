import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 04 (Manajemen Data Karyawan HRD) & Layar 04 Modal (Tambah/Edit Karyawan).
 */
export class EmployeesPage extends BaseComponent {
  #api;
  #modal;
  #employees = [];
  #divisions = [];
  #filters = { search: '', divisionId: 'semua', statusAkun: 'semua' };

  constructor(selector, { api, modal }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
  }

  async loadAndMount() {
    try {
      const params = new URLSearchParams();
      if (this.#filters.search) params.set('search', this.#filters.search);
      if (this.#filters.divisionId !== 'semua') params.set('divisionId', this.#filters.divisionId);
      if (this.#filters.statusAkun !== 'semua') params.set('statusAkun', this.#filters.statusAkun);

      const [empRes, divRes] = await Promise.all([
        this.#api.get(`/employees?${params.toString()}`),
        this.#api.get('/divisions')
      ]);
      this.#employees = empRes.data || [];
      this.#divisions = divRes.data || [];
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    return `
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Direktori Karyawan & Akun (${this.#employees.length})</h2>
            <p class="card-subtitle">Kelola profil, divisi, tipe ikatan kerja, dan kuota cuti tahunan</p>
          </div>
          <div class="filter-bar">
            <input id="emp-search" class="form-control" placeholder="Cari NIP / Nama / Jabatan..." value="${Formatters.escapeHtml(this.#filters.search)}" />
            <select id="emp-div-filter" class="form-control">
              <option value="semua">Semua Divisi</option>
              ${this.#divisions
                .map(
                  (d) => `<option value="${d.id}" ${this.#filters.divisionId === d.id ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)}</option>`
                )
                .join('')}
            </select>
            <select id="emp-status-filter" class="form-control">
              <option value="semua" ${this.#filters.statusAkun === 'semua' ? 'selected' : ''}>Semua Status</option>
              <option value="aktif" ${this.#filters.statusAkun === 'aktif' ? 'selected' : ''}>Aktif</option>
              <option value="cuti" ${this.#filters.statusAkun === 'cuti' ? 'selected' : ''}>Sedang Cuti</option>
              <option value="nonaktif" ${this.#filters.statusAkun === 'nonaktif' ? 'selected' : ''}>Nonaktif</option>
            </select>
            <button type="button" class="btn-lime btn-sm" id="btn-add-emp">+ Tambah Karyawan</button>
          </div>
        </div>

        ${
          this.#employees.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>NIP & Nama</th>
                  <th>Divisi & Jabatan</th>
                  <th>Ikatan / Role</th>
                  <th>Sisa Cuti</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${this.#employees
                  .map(
                    (e, idx) => `
                  <tr>
                    <td>
                      <strong>${Formatters.escapeHtml(e.nama)}</strong><br/>
                      <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(e.nip)} • ${Formatters.escapeHtml(e.email)}</span>
                    </td>
                    <td>
                      ${Formatters.escapeHtml(e.division?.nama || '-')}<br/>
                      <span style="font-size:11px;color:var(--text-secondary);">${Formatters.escapeHtml(e.jabatan)}</span>
                    </td>
                    <td>
                      <span class="badge badge-muted">${Formatters.escapeHtml(e.tipe_ikatan)}</span>
                      <span class="badge ${e.role === 'hrd' ? 'badge-lime' : 'badge-sky'}">${e.role.toUpperCase()}</span>
                    </td>
                    <td>${Math.max(0, (e.kuota_cuti_tahunan ?? 12) - (e.kuota_cuti_terpakai ?? 0))} / ${e.kuota_cuti_tahunan ?? 12} Hari</td>
                    <td>${Formatters.statusBadge(e.status_akun)}</td>
                    <td>
                      <button type="button" class="btn-secondary btn-sm btn-edit-emp" data-index="${idx}">Edit</button>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : '<div class="empty-state">Tidak ada data karyawan yang cocok.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    this.container.querySelector('#emp-search')?.addEventListener('change', (e) => {
      this.#filters.search = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#emp-div-filter')?.addEventListener('change', (e) => {
      this.#filters.divisionId = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#emp-status-filter')?.addEventListener('change', (e) => {
      this.#filters.statusAkun = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#btn-add-emp')?.addEventListener('click', () => this.#openEmployeeModal(null));

    this.container.querySelectorAll('.btn-edit-emp').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emp = this.#employees[Number(btn.dataset.index)];
        if (emp) this.#openEmployeeModal(emp);
      });
    });
  }

  #openEmployeeModal(emp) {
    const isEdit = Boolean(emp);
    this.#modal.open({
      title: isEdit ? `Edit Karyawan — ${emp.nama}` : 'Tambah Karyawan Baru (Layar 04 Modal)',
      bodyHtml: `
        <form id="emp-modal-form" class="form-grid">
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="m-nip">NIP (8–15 Digit)</label>
              <input id="m-nip" class="form-control" value="${Formatters.escapeHtml(emp?.nip || '')}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-nama">Nama Lengkap</label>
              <input id="m-nama" class="form-control" value="${Formatters.escapeHtml(emp?.nama || '')}" required />
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="m-email">Email Kantor</label>
              <input id="m-email" type="email" class="form-control" value="${Formatters.escapeHtml(emp?.email || '')}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-jabatan">Jabatan</label>
              <input id="m-jabatan" class="form-control" value="${Formatters.escapeHtml(emp?.jabatan || '')}" required />
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="m-divisi">Divisi</label>
              <select id="m-divisi" class="form-control">
                <option value="">-- Pilih Divisi --</option>
                ${this.#divisions
                  .map(
                    (d) => `<option value="${d.id}" ${emp?.division_id === d.id ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)} — ${Formatters.escapeHtml(d.nama)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-ikatan">Tipe Ikatan</label>
              <select id="m-ikatan" class="form-control">
                <option value="tetap" ${emp?.tipe_ikatan === 'tetap' ? 'selected' : ''}>Tetap</option>
                <option value="kontrak" ${emp?.tipe_ikatan === 'kontrak' ? 'selected' : ''}>Kontrak</option>
                <option value="magang" ${emp?.tipe_ikatan === 'magang' ? 'selected' : ''}>Magang</option>
              </select>
            </div>
          </div>

          <div class="grid-3">
            <div class="form-group">
              <label class="form-label" for="m-role">Role</label>
              <select id="m-role" class="form-control">
                <option value="karyawan" ${emp?.role === 'karyawan' ? 'selected' : ''}>Karyawan</option>
                <option value="hrd" ${emp?.role === 'hrd' ? 'selected' : ''}>Admin HRD</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="m-kuota">Kuota Cuti (Hari)</label>
              <input id="m-kuota" type="number" min="0" max="30" class="form-control" value="${emp?.kuota_cuti_tahunan ?? 12}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-status">Status Akun</label>
              <select id="m-status" class="form-control">
                <option value="aktif" ${emp?.status_akun === 'aktif' ? 'selected' : ''}>Aktif</option>
                <option value="cuti" ${emp?.status_akun === 'cuti' ? 'selected' : ''}>Cuti</option>
                <option value="dinas_luar" ${emp?.status_akun === 'dinas_luar' ? 'selected' : ''}>Dinas Luar</option>
                <option value="nonaktif" ${emp?.status_akun === 'nonaktif' ? 'selected' : ''}>Nonaktif</option>
              </select>
            </div>
          </div>

          <button type="submit" class="btn-lime">${isEdit ? 'Simpan Perubahan' : 'Simpan Karyawan Baru'}</button>
        </form>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#emp-modal-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            nip: bodyEl.querySelector('#m-nip').value,
            nama: bodyEl.querySelector('#m-nama').value,
            email: bodyEl.querySelector('#m-email').value,
            jabatan: bodyEl.querySelector('#m-jabatan').value,
            divisionId: bodyEl.querySelector('#m-divisi').value || null,
            tipeIkatan: bodyEl.querySelector('#m-ikatan').value,
            role: bodyEl.querySelector('#m-role').value,
            kuotaCutiTahunan: Number(bodyEl.querySelector('#m-kuota').value),
            statusAkun: bodyEl.querySelector('#m-status').value
          };
          try {
            if (isEdit) {
              await this.#api.put(`/employees/${emp.id}`, payload);
              Toast.success('Data karyawan berhasil diperbarui.');
            } else {
              await this.#api.post('/employees', payload);
              Toast.success('Karyawan baru berhasil ditambahkan.');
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
