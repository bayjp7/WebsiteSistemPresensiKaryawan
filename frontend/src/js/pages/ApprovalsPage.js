import { BaseComponent } from '../components/BaseComponent.js';
import { Formatters } from '../core/Formatters.js';
import { Toast } from '../components/Toast.js';

/**
 * Layar 05 - Persetujuan Izin & Cuti HRD (Figma 1:1).
 */
export class ApprovalsPage extends BaseComponent {
  #api;
  #modal;
  #navigate;
  #allRequests = [];
  #activeStatus = 'semua';
  #filters = { search: '', kategori: 'semua' };

  constructor(selector, { api, modal, navigate }) {
    super(selector);
    this.#api = api;
    this.#modal = modal;
    this.#navigate = navigate;
  }

  async loadAndMount() {
    try {
      const res = await this.#api.get('/leaves?status=semua');
      this.#allRequests = res.data || [];
    } catch (err) {
      Toast.error(err.message);
    }
    this.mount();
  }

  #getFiltered() {
    const q = this.#filters.search.trim().toLowerCase();
    return this.#allRequests.filter((r) => {
      if (this.#activeStatus !== 'semua' && r.status !== this.#activeStatus) return false;
      if (this.#filters.kategori !== 'semua' && r.kategori !== this.#filters.kategori) return false;
      if (q) {
        const hay = `${r.employee?.nama || ''} ${r.employee?.nip || ''} ${r.alasan || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  render() {
    const menungguCount = this.#allRequests.filter((r) => r.status === 'menunggu').length;
    const disetujuiCount = this.#allRequests.filter((r) => r.status === 'disetujui').length;
    const ditolakCount = this.#allRequests.filter((r) => r.status === 'ditolak').length;
    const total = this.#allRequests.length;
    const accRate = total ? ((disetujuiCount / total) * 100).toFixed(1) : '0.0';
    const avgDur = total
      ? (this.#allRequests.reduce((s, r) => s + Number(r.durasi_hari || 1), 0) / total).toFixed(1)
      : '0.0';

    const rows = this.#getFiltered();

    return `
      <!-- 4 KPI CARDS (FIGMA 05) -->
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">PERLU DITINJAU</span>
            <span class="badge badge-amber" style="font-size:10px;">Menunggu HRD</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${menungguCount}</span>
            <span class="kpi-unit">Permohonan</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">DISETUJUI BULAN INI</span>
            <span class="badge badge-lime" style="font-size:10px;">${accRate}% Acc</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${disetujuiCount}</span>
            <span class="kpi-unit">Pengajuan</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">DITOLAK / BATAL</span>
            <span class="badge badge-red" style="font-size:10px;">Di Luar SOP</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${ditolakCount}</span>
            <span class="kpi-unit">Pengajuan</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">RATA-RATA DURASI</span>
            <span class="badge badge-muted" style="font-size:10px;">Normal (1-3 H)</span>
          </div>
          <div class="kpi-value-row">
            <span class="kpi-value">${avgDur}</span>
            <span class="kpi-unit">Hari / Izin</span>
          </div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="filter-bar">
            <input id="app-search" class="form-control" style="min-width:270px;" placeholder="🔍 Cari nama karyawan, NIP, alasan..." value="${Formatters.escapeHtml(this.#filters.search)}" />
            <select id="app-cat-filter" class="form-control">
              <option value="semua" ${this.#filters.kategori === 'semua' ? 'selected' : ''}>Semua Jenis (Cuti, Sakit, Izin)</option>
              <option value="cuti" ${this.#filters.kategori === 'cuti' ? 'selected' : ''}>Cuti Tahunan</option>
              <option value="sakit" ${this.#filters.kategori === 'sakit' ? 'selected' : ''}>Sakit (SKD)</option>
              <option value="izin" ${this.#filters.kategori === 'izin' ? 'selected' : ''}>Izin Khusus</option>
              <option value="koreksi" ${this.#filters.kategori === 'koreksi' ? 'selected' : ''}>Koreksi / Hybrid</option>
              <option value="lembur" ${this.#filters.kategori === 'lembur' ? 'selected' : ''}>Lembur</option>
            </select>
          </div>

          <div class="pill-tabs">
            ${[
              ['menunggu', `Menunggu (${menungguCount})`],
              ['disetujui', `Disetujui (${disetujuiCount})`],
              ['ditolak', `Ditolak (${ditolakCount})`],
              ['semua', `Semua (${total})`]
            ]
              .map(
                ([st, label]) => `
              <button type="button" class="pill-tab-btn ${this.#activeStatus === st ? 'active' : ''}" data-tab="${st}">${label}</button>
            `
              )
              .join('')}
          </div>
        </div>

        ${
          rows.length
            ? `
          <div class="figma-table-wrap">
            <table class="figma-table">
              <thead>
                <tr>
                  <th>KARYAWAN</th>
                  <th>JENIS PENGAJUAN</th>
                  <th>TANGGAL & DURASI</th>
                  <th>ALASAN & KETERANGAN</th>
                  <th>LAMPIRAN BUKTI</th>
                  <th>AKSI APPROVAL</th>
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (r, idx) => `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px;">
                        <div class="avatar-table">${Formatters.initials(r.employee?.nama)}</div>
                        <div>
                          <strong>${Formatters.escapeHtml(r.employee?.nama || '-')}</strong><br/>
                          <span style="font-size:11px;color:var(--text-muted);">${Formatters.escapeHtml(r.employee?.nip || '')} • ${Formatters.escapeHtml(r.employee?.division?.kode?.replace('DIV-', '') || '-')}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      ${
                        ['HYBRID_DINAS', 'HYBRID_WFH'].includes(r.jam_aktual)
                          ? Formatters.statusBadge(r.jam_aktual)
                          : Formatters.kategoriBadge(r.kategori)
                      }
                    </td>
                    <td>
                      <strong>${Formatters.formatDate(r.tgl_mulai)}</strong>
                      <span style="color:var(--text-secondary);"> (${r.durasi_hari} Hari)</span>
                    </td>
                    <td style="max-width:260px;color:var(--text-secondary);font-size:12.5px;">
                      ${Formatters.escapeHtml(r.alasan)}
                    </td>
                    <td>
                      ${
                        r.lampiran_nama
                          ? `<button type="button" class="att-chip btn-view-att" data-id="${r.id}">📄 ${Formatters.escapeHtml(r.lampiran_nama)}</button>`
                          : '<span style="color:var(--text-muted);font-size:12px;">— Tidak ada</span>'
                      }
                    </td>
                    <td>
                      ${
                        r.status === 'menunggu'
                          ? `
                        <div style="display:flex;gap:6px;">
                          <button type="button" class="btn-danger btn-sm btn-reject" data-index="${idx}">× Tolak</button>
                          <button type="button" class="btn-lime btn-sm btn-approve" data-index="${idx}">✓ Setujui</button>
                        </div>
                      `
                          : Formatters.statusBadge(r.status)
                      }
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--text-muted);">
            Menampilkan ${rows.length} dari ${total} total permohonan izin & cuti (${menungguCount} Perlu Tindakan Segera)
          </div>
        `
            : '<div class="empty-state">Tidak ada permohonan pada filter ini.</div>'
        }
      </section>
    `;
  }

  bindEvents() {
    const menungguCount = this.#allRequests.filter((r) => r.status === 'menunggu').length;
    const statusPill = document.querySelector('#topbar-status-pill');
    const statusText = document.querySelector('#topbar-status-text');
    if (statusPill && statusText) {
      statusPill.className = `status-live-pill ${menungguCount > 0 ? 'amber' : ''}`;
      statusText.textContent =
        menungguCount > 0 ? `${menungguCount} Permohonan Perlu Persetujuan` : 'Semua Permohonan Selesai Ditinjau';
    }
    const actionsEl = document.querySelector('#topbar-page-actions');
    if (actionsEl) {
      actionsEl.innerHTML = `
        <button type="button" class="btn-secondary btn-sm" id="btn-go-settings">⚙ Aturan Kuota Cuti</button>
      `;
      actionsEl.querySelector('#btn-go-settings')?.addEventListener('click', () => this.#navigate?.('/hrd/settings'));
    }

    this.container.querySelector('#app-search')?.addEventListener('input', (e) => {
      this.#filters.search = e.target.value;
      this.mount();
      const input = this.container.querySelector('#app-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
    this.container.querySelector('#app-cat-filter')?.addEventListener('change', (e) => {
      this.#filters.kategori = e.target.value;
      this.mount();
    });
    this.container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.#activeStatus = btn.dataset.tab;
        this.mount();
      });
    });

    const filtered = this.#getFiltered();

    this.container.querySelectorAll('.btn-view-att').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const row = filtered.find((r) => r.id === btn.dataset.id) || this.#allRequests.find((r) => r.id === btn.dataset.id);
        try {
          const res = await this.#api.get(`/leaves/${btn.dataset.id}/attachment`);
          this.#openAttachmentPreviewModal(row, res.data);
        } catch (err) {
          Toast.error(`Gagal memuat pratinjau lampiran: ${err.message}`);
        }
      });
    });

    this.container.querySelectorAll('.btn-approve').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = filtered[Number(btn.dataset.index)];
        if (row) this.#openDecisionModal(row, true);
      });
    });

    this.container.querySelectorAll('.btn-reject').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = filtered[Number(btn.dataset.index)];
        if (row) this.#openDecisionModal(row, false);
      });
    });
  }

  #openAttachmentPreviewModal(row, preview) {
    const isPending = row?.status === 'menunggu';
    let viewerHtml = '';

    if (preview?.available && preview?.url) {
      if (preview.previewType === 'image') {
        viewerHtml = `
          <div class="skd-preview-stage">
            <img class="skd-preview-img" src="${Formatters.escapeHtml(preview.url)}" alt="${Formatters.escapeHtml(preview.fileName)}" />
          </div>
        `;
      } else if (preview.previewType === 'pdf') {
        viewerHtml = `
          <div class="skd-preview-stage">
            <iframe class="skd-preview-iframe" src="${Formatters.escapeHtml(preview.url)}" title="Pratinjau Dokumen PDF"></iframe>
          </div>
        `;
      } else {
        viewerHtml = `
          <div class="skd-preview-stage" style="padding:28px;text-align:center;">
            <div>
              <div style="font-size:28px;margin-bottom:8px;">📄</div>
              <strong>${Formatters.escapeHtml(preview.fileName)}</strong>
              <p style="font-size:12px;color:var(--text-secondary);margin-top:4px;">Klik tombol di bawah untuk mengunduh atau membuka dokumen di tab baru.</p>
            </div>
          </div>
        `;
      }
    } else {
      viewerHtml = `
        <div class="skd-preview-stage" style="padding:28px;text-align:center;">
          <div style="max-width:460px;">
            <div style="font-size:32px;margin-bottom:8px;">📄</div>
            <div style="font-weight:700;font-size:14px;color:var(--text-primary);">${Formatters.escapeHtml(preview?.fileName || row?.lampiran_nama || 'dokumen_skd.pdf')}</div>
            <div style="margin:8px 0;">
              <span class="badge badge-sky">Metadata Dokumen Seed</span>
              ${preview?.sizeKb ? `<span class="badge badge-muted">${preview.sizeKb} KB</span>` : ''}
            </div>
            <p style="font-size:12px;color:var(--text-secondary);line-height:1.55;">
              Entri ini berasal dari data awal (seed) sehingga file fisiknya belum diunggah ke bucket Storage. Untuk pengajuan baru dari karyawan yang melampirkan PDF atau gambar (JPG/PNG), dokumen akan langsung tampil secara penuh di kotak pratinjau ini.
            </p>
          </div>
        </div>
      `;
    }

    this.#modal.open({
      title: 'Pratinjau Lampiran Bukti & Dokumen SKD',
      subtitle: `${row?.employee?.nama || '-'} (${row?.employee?.nip || '-'}) • ${Formatters.formatDate(preview?.tglMulai || row?.tgl_mulai)} (${preview?.durasiHari || row?.durasi_hari || 1} Hari)`,
      wide: true,
      bodyHtml: `
        <div class="form-grid" style="gap:14px;">
          <div class="card-elevated" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 14px;">
            <div>
              <div style="font-size:12.5px;font-weight:700;">${Formatters.escapeHtml(preview?.fileName || row?.lampiran_nama || '-')}</div>
              <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">
                Alasan: ${Formatters.escapeHtml(preview?.alasan || row?.alasan || '-')}
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              ${Formatters.kategoriBadge(preview?.kategori || row?.kategori)}
              ${Formatters.statusBadge(row?.status || 'menunggu')}
            </div>
          </div>

          ${viewerHtml}

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn-secondary btn-sm" id="att-close-btn">× Tutup</button>
              ${
                preview?.available && preview?.url
                  ? `<a class="btn-secondary btn-sm" href="${Formatters.escapeHtml(preview.url)}" target="_blank" rel="noopener noreferrer">↗ Buka di Tab Baru</a>`
                  : ''
              }
            </div>
            ${
              isPending && row
                ? `
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn-danger btn-sm" id="att-reject-btn">× Tolak Pengajuan</button>
                <button type="button" class="btn-lime btn-sm" id="att-approve-btn">✓ Setujui Pengajuan</button>
              </div>
            `
                : ''
            }
          </div>
        </div>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#att-close-btn')?.addEventListener('click', () => modal.close());
        bodyEl.querySelector('#att-approve-btn')?.addEventListener('click', () => {
          modal.close();
          this.#openDecisionModal(row, true);
        });
        bodyEl.querySelector('#att-reject-btn')?.addEventListener('click', () => {
          modal.close();
          this.#openDecisionModal(row, false);
        });
      }
    });
  }

  #openDecisionModal(row, disetujui) {
    this.#modal.open({
      title: `${disetujui ? 'Setujui' : 'Tolak'} Pengajuan`,
      subtitle: `${row.employee?.nama || '-'} • ${row.kategori.toUpperCase()} (${row.durasi_hari} Hari)`,
      bodyHtml: `
        <form id="approval-decision-form" class="form-grid" style="gap:14px;">
          <div class="card-elevated">
            <div style="font-size:12.5px;color:var(--text-secondary);"><strong>Alasan Pengajuan:</strong> ${Formatters.escapeHtml(row.alasan)}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="app-catatan">
              Catatan Keputusan HRD ${disetujui ? '(Opsional)' : '(Wajib diisi minimal 3 karakter)'}
            </label>
            <textarea id="app-catatan" class="form-control" rows="3" ${disetujui ? '' : 'required'} placeholder="${disetujui ? 'Disetujui HRD' : 'Alasan penolakan...'}"></textarea>
          </div>
          <div class="modal-footer-center">
            <button type="button" class="btn-secondary" id="app-cancel-btn">× Batal</button>
            <button type="submit" class="${disetujui ? 'btn-lime' : 'btn-danger'}">
              ${disetujui ? '✓ Konfirmasi Persetujuan' : '× Konfirmasi Penolakan'}
            </button>
          </div>
        </form>
      `,
      onMounted: (bodyEl, modal) => {
        bodyEl.querySelector('#app-cancel-btn')?.addEventListener('click', () => modal.close());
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
