import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 04 (Manajemen Data Karyawan) & Layar 04 Modal (Tambah/Edit Karyawan Baru) — Figma 1:1.
 */
export class EmployeesPage extends BaseComponent {
  #api;
  #modal;
  #navigate;
  #employees = [];
  #allEmployees = [];
  #divisions = [];
  #filters = { search: '', divisionId: 'semua', statusAkun: 'semua' };

  constructor(selector, { api, modal, navigate }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
    this.#navigate = navigate;
  }

  async loadAndMount() {
    try {
      const params = new URLSearchParams();
      if (this.#filters.search) params.set('search', this.#filters.search);
      if (this.#filters.divisionId !== 'semua') params.set('divisionId', this.#filters.divisionId);
      if (this.#filters.statusAkun !== 'semua') params.set('statusAkun', this.#filters.statusAkun);

      const [empRes, allRes, divRes] = await Promise.all([
        this.#api.get(`/employees?${params.toString()}`),
        this.#api.get('/employees'),
        this.#api.get('/divisions')
      ]);
      this.#employees = empRes.data || [];
      this.#allEmployees = allRes.data || [];
      this.#divisions = divRes.data || [];
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  render() {
    const total = this.#allEmployees.length;
    const tetap = this.#allEmployees.filter((e) => e.tipe_ikatan === 'tetap').length;
    const kontrak = total - tetap;
    const tetapPct = total ? ((tetap / total) * 100).toFixed(1) : '0.0';
    const kontrakPct = total ? ((kontrak / total) * 100).toFixed(1) : '0.0';

    const aktifCount = this.#allEmployees.filter((e) => e.status_akun === 'aktif').length;
    const cutiCount = this.#allEmployees.filter((e) => e.status_akun === 'cuti').length;
    const dinasCount = this.#allEmployees.filter((e) => e.status_akun === 'dinas_luar').length;

    return `
      <!-- 4 KPI CARDS (FIGMA 04) -->
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TOTAL KARYAWAN</span>
            <span class="badge badge-muted" style="font-size:10px;">Induk SDM</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${total}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">KARYAWAN TETAP</span>
            <span class="badge badge-lime" style="font-size:10px;">${tetapPct}% Tetap</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${tetap}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">KONTRAK / MAGANG</span>
            <span class="badge badge-amber" style="font-size:10px;">${kontrakPct}% PKWT</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${kontrak}</span>
            <span class="kpi-unit">Orang</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">TOTAL DIVISI</span>
            <span class="badge badge-muted" style="font-size:10px;">${this.#divisions.map((d) => d.kode.replace('DIV-', '')).slice(0, 4).join(', ')}</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${this.#divisions.length}</span>
            <span class="kpi-unit">Divisi</span>
          </div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="filter-bar">
            <input id="emp-search" class="form-control" style="min-width:265px;" placeholder="🔍 Cari nama karyawan atau NIP..." value="${Formatters.escapeHtml(this.#filters.search)}" />
            <select id="emp-div-filter" class="form-control">
              <option value="semua">Semua Divisi</option>
              ${this.#divisions
                .map(
                  (d) => `<option value="${d.id}" ${this.#filters.divisionId === d.id ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)} — ${Formatters.escapeHtml(d.nama)}</option>`
                )
                .join('')}
            </select>
          </div>
          <div class="pill-tabs">
            ${[
              ['semua', `Semua (${total})`],
              ['aktif', `Aktif (${aktifCount})`],
              ['cuti', `Cuti (${cutiCount})`],
              ['dinas_luar', `Dinas Luar (${dinasCount})`]
            ]
              .map(
                ([val, label]) => `
              <button type="button" class="pill-tab-btn ${this.#filters.statusAkun === val ? 'active' : ''}" data-emp-status="${val}">${label}</button>
            `
              )
              .join('')}
          </div>
        </div>

        ${
          this.#employees.length
            ? `
          <div class="figma-table-wrap">
            <table class="figma-table">
              <thead>
                <tr>
                  <th>KARYAWAN</th>
                  <th>NIP</th>
                  <th>DIVISI & JABATAN</th>
                  <th>TIPE</th>
                  <th>STATUS AKUN</th>
                  <th>AKSI (CRUD)</th>
                </tr>
              </thead>
              <tbody>
                ${this.#employees
                  .map(
                    (e, idx) => `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px;">
                        <div class="avatar-table">${Formatters.initials(e.nama)}</div>
                        <div>
                          <strong>${Formatters.escapeHtml(e.nama)}</strong><br/>
                          <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(e.email)}</span>
                        </div>
                      </div>
                    </td>
                    <td style="font-variant-numeric:tabular-nums;">${Formatters.escapeHtml(e.nip)}</td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        ${Formatters.divisionBadge(e.division?.kode || 'SDM')}
                        <span>${Formatters.escapeHtml(e.jabatan)}</span>
                      </div>
                    </td>
                    <td style="color:var(--text-secondary);">
                      ${e.tipe_ikatan === 'tetap' ? 'Karyawan Tetap' : e.tipe_ikatan === 'magang' ? 'Magang' : 'Kontrak'}
                    </td>
                    <td>${Formatters.statusBadge(e.status_akun)}</td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn-secondary btn-sm btn-detail-emp" data-index="${idx}">Detail</button>
                        <button type="button" class="btn-secondary btn-sm btn-edit-emp" data-index="${idx}">Edit</button>
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--text-muted);">
            Menampilkan ${this.#employees.length} dari ${total} total karyawan terdaftar (${this.#divisions.length} Divisi)
          </div>
        `
            : '<div class="empty-state">Tidak ada data karyawan yang cocok.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `
        <button type="button" class="btn-secondary btn-sm" id="btn-go-divisions">📚 Kelola Divisi</button>
        <button type="button" class="btn-lime btn-sm" id="btn-add-emp">+ Tambah Karyawan Baru</button>
      `;
      actionsEl.querySelector('#btn-go-divisions')?.addEventListener('click', () => this.#navigate?.('/hrd/divisions'));
      actionsEl.querySelector('#btn-add-emp')?.addEventListener('click', () => this.#openEmployeeModal(null));
    }

    this.container.querySelector('#emp-search')?.addEventListener('change', (e) => {
      this.#filters.search = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelector('#emp-div-filter')?.addEventListener('change', (e) => {
      this.#filters.divisionId = e.target.value;
      this.loadAndMount();
    });
    this.container.querySelectorAll('[data-emp-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#filters.statusAkun = btn.dataset.empStatus;
        this.loadAndMount();
      });
    });

    this.container.querySelectorAll('.btn-detail-emp').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emp = this.#employees[Number(btn.dataset.index)];
        if (!emp) return;
        const sisa = Math.max(0, (emp.kuota_cuti_tahunan ?? 12) - (emp.kuota_cuti_terpakai ?? 0));
        this.#modal.open({
          title: `Detail Data Karyawan`,
          subtitle: `${emp.nama} • NIP ${emp.nip}`,
          bodyHtml: `
            <div class="form-grid">
              <div class="grid-2">
                <div class="form-group"><span class="form-label">Email Kantor</span><div class="form-control">${Formatters.escapeHtml(emp.email)}</div></div>
                <div class="form-group"><span class="form-label">Divisi</span><div class="form-control">${Formatters.escapeHtml(emp.division?.nama || '-')}</div></div>
              </div>
              <div class="grid-2">
                <div class="form-group"><span class="form-label">Jabatan</span><div class="form-control">${Formatters.escapeHtml(emp.jabatan)}</div></div>
                <div class="form-group"><span class="form-label">Sisa Kuota Cuti</span><div class="lime-value-box">${sisa} / ${emp.kuota_cuti_tahunan ?? 12} Hari</div></div>
              </div>
              <div class="grid-2">
                <div class="form-group"><span class="form-label">Role Akses</span><div class="form-control">${emp.role === 'hrd' ? 'HRD (Admin)' : 'Karyawan'}</div></div>
                <div class="form-group"><span class="form-label">Status Akun & Supabase Auth</span><div class="form-control" style="display:flex;gap:6px;flex-wrap:wrap;">${Formatters.statusBadge(emp.status_akun)} <span class="badge ${emp.auth_user_id ? 'badge-lime' : 'badge-muted'}">${emp.auth_user_id ? '✓ Auth Terhubung' : 'Seed Lokal'}</span></div></div>
              </div>
              <form id="hrd-reset-pw-form" class="card-elevated form-grid" style="gap:10px;">
                <div style="font-size:12px;font-weight:700;color:var(--brand-primary-lime);">Reset Kata Sandi Karyawan (Supabase Auth)</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input id="hrd-new-pw" type="password" class="form-control" minlength="6" placeholder="Kata sandi baru (min. 6 karakter)..." style="flex:1;min-width:180px;" required />
                  <button type="submit" class="btn-secondary btn-sm" id="btn-hrd-reset-pw">🔒 Reset Sandi</button>
                </div>
              </form>
            </div>
          `,
          onMounted: (bodyEl, modal) => {
            bodyEl.querySelector('#hrd-reset-pw-form')?.addEventListener('submit', async (ev) => {
              ev.preventDefault();
              const rBtn = bodyEl.querySelector('#btn-hrd-reset-pw');
              rBtn.disabled = true;
              try {
                await this.#api.post(`/employees/${emp.id}/reset-password`, {
                  newPassword: bodyEl.querySelector('#hrd-new-pw').value
                });
                Toast.success(`Kata sandi ${emp.nama} berhasil direset di Supabase Auth.`);
                modal.close();
                await this.loadAndMount();
              } catch (err) {
                Toast.error(err.message);
                rBtn.disabled = false;
              }
            });
          }
        });
      });
    });

    this.container.querySelectorAll('.btn-edit-emp').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emp = this.#employees[Number(btn.dataset.index)];
        if (emp) this.#openEmployeeModal(emp);
      });
    });
  }

  #openEmployeeModal(emp) {
    const isEdit = Boolean(emp);
    let selectedRole = emp?.role || 'karyawan';

    this.#modal.open({
      title: isEdit ? `Edit Data Karyawan` : 'Tambah Karyawan Baru',
      subtitle: 'Lengkapi data master karyawan & hak akses sistem Attendify.',
      bodyHtml: `
        <form id="emp-modal-form" class="form-grid" style="gap:14px;">
          <div class="grid-2" style="gap:12px;">
            <div class="form-group">
              <label class="form-label" for="m-nip">NIP (Nomor Induk Pegawai)</label>
              <input id="m-nip" class="form-control" value="${Formatters.escapeHtml(emp?.nip || '')}" placeholder="2510511162" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-divisi">Divisi Penempatan</label>
              <select id="m-divisi" class="form-control">
                <option value="">-- Pilih Divisi --</option>
                ${this.#divisions
                  .map(
                    (d) => `<option value="${d.id}" ${emp?.division_id === d.id ? 'selected' : ''}>${Formatters.escapeHtml(d.kode)} — ${Formatters.escapeHtml(d.nama)}</option>`
                  )
                  .join('')}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="m-nama">Nama Lengkap Karyawan</label>
            <input id="m-nama" class="form-control" value="${Formatters.escapeHtml(emp?.nama || '')}" placeholder="Budi Santoso, S.Kom" required />
          </div>

          <div class="grid-2" style="gap:12px;">
            <div class="form-group">
              <label class="form-label" for="m-jabatan">Jabatan / Posisi Struktural</label>
              <input id="m-jabatan" class="form-control" value="${Formatters.escapeHtml(emp?.jabatan || '')}" placeholder="Backend Developer" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-ikatan">Tipe Ikatan Kerja</label>
              <select id="m-ikatan" class="form-control">
                <option value="tetap" ${emp?.tipe_ikatan === 'tetap' ? 'selected' : ''}>Karyawan Tetap (PKWTT)</option>
                <option value="kontrak" ${emp?.tipe_ikatan === 'kontrak' ? 'selected' : ''}>Kontrak (PKWT)</option>
                <option value="magang" ${emp?.tipe_ikatan === 'magang' ? 'selected' : ''}>Magang</option>
              </select>
            </div>
          </div>

          <div class="grid-2" style="gap:12px;">
            <div class="form-group">
              <label class="form-label" for="m-email">Email Kantor Resmi</label>
              <input id="m-email" type="email" class="form-control" value="${Formatters.escapeHtml(emp?.email || '')}" placeholder="nama@attendify.id" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="m-password">${isEdit ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi Awal (Supabase Auth)'}</label>
              <input id="m-password" type="password" class="form-control" minlength="6" value="${isEdit ? '' : 'attendify123'}" placeholder="${isEdit ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}" ${isEdit ? '' : 'required'} />
            </div>
          </div>

          <div class="grid-2" style="gap:12px;">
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

          <div class="form-group">
            <label class="form-label">Role & Hak Akses Sistem</label>
            <input type="hidden" id="m-role" value="${selectedRole}" />
            <div class="grid-2" style="gap:10px;">
              <button type="button" class="portal-option emp-role-btn ${selectedRole === 'karyawan' ? 'active' : ''}" data-role="karyawan">
                <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Role: Karyawan</span></div>
                <div class="portal-option-sub">Akses mandiri & presensi GPS</div>
              </button>
              <button type="button" class="portal-option emp-role-btn ${selectedRole === 'hrd' ? 'active' : ''}" data-role="hrd">
                <div class="portal-option-title"><span class="portal-radio-dot"></span><span>Role: HRD (Admin)</span></div>
                <div class="portal-option-sub">Akses CRUD master data & approval</div>
              </button>
            </div>
          </div>

          <div class="modal-footer-center">
            <button type="button" class="btn-secondary" id="emp-cancel-btn">× Batal</button>
            <button type="submit" class="btn-lime">✓ ${isEdit ? 'Simpan Perubahan' : 'Simpan Data Karyawan'}</button>
          </div>
        </form>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#emp-cancel-btn')?.addEventListener('click', () => modal.close());
        bodyEl.querySelectorAll('.emp-role-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedRole = btn.dataset.role;
            bodyEl.querySelector('#m-role').value = selectedRole;
            bodyEl.querySelectorAll('.emp-role-btn').forEach((b) => b.classList.toggle('active', b === btn));
          });
        });

        bodyEl.querySelector('#emp-modal-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const rawPassword = bodyEl.querySelector('#m-password')?.value?.trim() || '';
          const payload = {
            nip: bodyEl.querySelector('#m-nip').value,
            nama: bodyEl.querySelector('#m-nama').value,
            email: bodyEl.querySelector('#m-email').value,
            jabatan: bodyEl.querySelector('#m-jabatan').value,
            divisionId: bodyEl.querySelector('#m-divisi').value || null,
            tipeIkatan: bodyEl.querySelector('#m-ikatan').value,
            role: bodyEl.querySelector('#m-role').value,
            kuotaCutiTahunan: Number(bodyEl.querySelector('#m-kuota').value),
            statusAkun: bodyEl.querySelector('#m-status').value,
            ...(rawPassword ? { password: rawPassword } : {})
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
