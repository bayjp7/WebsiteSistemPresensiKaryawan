import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 07 - Pusat Approval Cuti, Izin SKD & Koreksi Presensi HRD.
 */
export class ApprovalsPage extends BaseComponent {
  #api;
  #modal;
  #requests = [];
  #activeStatus = 'menunggu';

  constructor(selector, { api, modal }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
  }

  async loadAndMount() {
    try {
      const res = await this.#api.get(`/leaves?status=${encodeURIComponent(this.#activeStatus)}`);
      this.#requests = res.data || [];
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
            <h2 class="card-title">Pusat Approval Cuti, Izin & Koreksi</h2>
            <p class="card-subtitle">Diproses via <code>AdminHRD.prosesApproval(pengajuan)</code> (PBO Association & Polymorphism)</p>
          </div>
          <div class="tabs">
            ${['menunggu', 'disetujui', 'ditolak', 'semua']
              .map(
                (st) => `
              <button type="button" class="tab-btn ${this.#activeStatus === st ? 'active' : ''}" data-tab="${st}">
                ${st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        ${
          this.#requests.length
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>Kategori</th>
                  <th>Periode / Jam</th>
                  <th>Alasan & Lampiran</th>
                  <th>Status</th>
                  <th>Aksi HRD</th>
                </tr>
              </thead>
              <tbody>
                ${this.#requests
                  .map(
                    (r, idx) => `
                  <tr>
                    <td>
                      <strong>${Formatters.escapeHtml(r.employee?.nama || '-')}</strong><br/>
                      <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(r.employee?.division?.kode || '-')} • ${Formatters.escapeHtml(r.employee?.nip || '')}</span>
                    </td>
                    <td>
                      ${
                        ['HYBRID_DINAS', 'HYBRID_WFH'].includes(r.jam_aktual)
                          ? Formatters.statusBadge(r.jam_aktual)
                          : Formatters.kategoriBadge(r.kategori)
                      }
                    </td>
                    <td>
                      ${Formatters.formatDate(r.tgl_mulai)} (${r.durasi_hari} hr)
                      ${r.jam_aktual ? `<br/><span style="font-size:11px;color:var(--brand-primary-lime);">${Formatters.escapeHtml(r.jam_aktual)}</span>` : ''}
                    </td>
                    <td style="max-width:280px;">
                      <div>${Formatters.escapeHtml(r.alasan)}</div>
                      ${
                        r.lampiran_nama
                          ? `<button type="button" class="btn-secondary btn-sm btn-view-att" data-id="${r.id}" style="margin-top:6px;">Lihat SKD: ${Formatters.escapeHtml(r.lampiran_nama)}</button>`
                          : ''
                      }
                    </td>
                    <td>${Formatters.statusBadge(r.status)}</td>
                    <td>
                      ${
                        r.status === 'menunggu'
                          ? `
                        <div style="display:flex;gap:6px;">
                          <button type="button" class="btn-lime btn-sm btn-approve" data-index="${idx}">Setujui</button>
                          <button type="button" class="btn-danger btn-sm btn-reject" data-index="${idx}">Tolak</button>
                        </div>
                      `
                          : `<span style="font-size:12px;color:var(--text-secondary);">${Formatters.escapeHtml(r.catatan_approval || '-')}</span>`
                      }
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
            : '<div class="empty-state">Tidak ada permohonan pada tab ini.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    this.container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#activeStatus = btn.dataset.tab;
        this.loadAndMount();
      });
    });

    this.container.querySelectorAll('.btn-view-att').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await this.#api.get(`/leaves/${btn.dataset.id}/attachment`);
          if (res.data?.url) {
            window.open(res.data.url, '_blank', 'noopener,noreferrer');
          } else {
            Toast.warning('File lampiran hanya berupa metadata seed (belum diunggah ke Storage).');
          }
        } catch (err) {
          Toast.warning(`Lampiran belum tersedia di Storage (${err.message})`);
        }
      });
    });

    this.container.querySelectorAll('.btn-approve').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = this.#requests[Number(btn.dataset.index)];
        if (row) this.#openDecisionModal(row, true);
      });
    });

    this.container.querySelectorAll('.btn-reject').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = this.#requests[Number(btn.dataset.index)];
        if (row) this.#openDecisionModal(row, false);
      });
    });
  }

  #openDecisionModal(row, disetujui) {
    this.#modal.open({
      title: `${disetujui ? 'Setujui' : 'Tolak'} Pengajuan — ${row.employee?.nama || ''}`,
      bodyHtml: `
        <form id="approval-decision-form" class="form-grid">
          <div class="card-elevated">
            <div><strong>Kategori:</strong> ${Formatters.escapeHtml(row.kategori.toUpperCase())} (${row.durasi_hari} Hari)</div>
            <div><strong>Alasan:</strong> ${Formatters.escapeHtml(row.alasan)}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="app-catatan">
              Catatan Keputusan HRD ${disetujui ? '(Opsional)' : '(Wajib diisi minimal 3 karakter)'}
            </label>
            <textarea id="app-catatan" class="form-control" rows="3" ${disetujui ? '' : 'required'} placeholder="${disetujui ? 'Disetujui HRD' : 'Alasan penolakan...'}"></textarea>
          </div>
          <button type="submit" class="${disetujui ? 'btn-lime' : 'btn-danger'}">
            Konfirmasi ${disetujui ? 'Persetujuan' : 'Penolakan'}
          </button>
        </form>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#approval-decision-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await this.#api.patch(`/leaves/${row.id}/approve`, {
              disetujui,
              catatan: bodyEl.querySelector('#app-catatan').value
            });
            Toast.success(disetujui ? 'Pengajuan disetujui!' : 'Pengajuan ditolak.');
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
