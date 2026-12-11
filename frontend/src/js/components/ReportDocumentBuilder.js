import { Formatters } from '../core/Formatters.js';

/**
 * Komponen OOP Builder untuk Dokumen Laporan Rekapitulasi Presensi Resmi (Siap Cetak / Simpan PDF A4).
 * Menerapkan SRP (SOLID): memisahkan pembuatan dokumen cetak berkop resmi dari controller halaman.
 */
export class ReportDocumentBuilder {
  static formatPeriodeLabel(ym = '') {
    const match = String(ym).match(/^(\d{4})-(\d{2})$/);
    if (!match) return ym || '-';
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const mIdx = Number(match[2]) - 1;
    return `${months[mIdx] || match[2]} ${match[1]}`;
  }

  static buildBodyHtml(pdfData, divisionKode = 'semua') {
    const kop = pdfData?.kop || {};
    const summary = pdfData?.summary || {};
    const penandatangan = pdfData?.penandatangan || {};
    const rows = summary.baris || [];
    const periodeLabel = ReportDocumentBuilder.formatPeriodeLabel(summary.periode);
    const printedAt = new Date(pdfData?.generatedAt || Date.now()).toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const divLabel = divisionKode === 'semua' ? 'Seluruh Divisi' : divisionKode;

    return `
      <div class="official-doc-sheet">
        <div class="official-kop">
          <div class="official-kop-logo">A</div>
          <div class="official-kop-text">
            <div class="official-kop-instansi">${Formatters.escapeHtml(kop.instansi || 'UNIVERSITAS PEMBANGUNAN NASIONAL "VETERAN" JAKARTA')}</div>
            <div class="official-kop-unit">${Formatters.escapeHtml(kop.unit || 'FAKULTAS ILMU KOMPUTER — ATTENDIFY HRIS')}</div>
            <div class="official-kop-alamat">${Formatters.escapeHtml(kop.alamat || 'Jl. RS. Fatmawati Raya, Pondok Labu, Jakarta Selatan 12450')}</div>
          </div>
        </div>

        <div class="official-title-block">
          <h3>${Formatters.escapeHtml(pdfData?.title || 'LAPORAN REKAPITULASI PRESENSI KARYAWAN')}</h3>
          <p>Periode: <strong>${Formatters.escapeHtml(periodeLabel)}</strong> &nbsp;|&nbsp; Divisi: <strong>${Formatters.escapeHtml(divLabel)}</strong> &nbsp;|&nbsp; Hari Kerja Efektif: <strong>${summary.hariKerjaEfektif ?? 22} Hari</strong></p>
        </div>

        <div class="official-kpi-strip">
          <div class="official-kpi-cell">
            <span>Total Karyawan</span>
            <strong>${summary.jumlahKaryawan ?? rows.length} Orang</strong>
          </div>
          <div class="official-kpi-cell">
            <span>Rata-Rata Kehadiran</span>
            <strong>${summary.rataRataKehadiran ?? 0}%</strong>
          </div>
          <div class="official-kpi-cell">
            <span>Akumulasi Jam Kerja</span>
            <strong>${summary.akumulasiJamKerja ?? 0} Jam</strong>
          </div>
          <div class="official-kpi-cell">
            <span>Rata-Rata / Karyawan</span>
            <strong>${summary.rataRataJamPerKaryawan ?? 0} Jam</strong>
          </div>
        </div>

        <table class="official-table">
          <thead>
            <tr>
              <th style="width:34px;text-align:center;">No</th>
              <th>NIP</th>
              <th>Nama Karyawan</th>
              <th>Divisi</th>
              <th style="text-align:center;">Hadir</th>
              <th style="text-align:center;">Telat</th>
              <th style="text-align:center;">Izin/SKD</th>
              <th style="text-align:right;">Total Jam</th>
              <th style="text-align:right;">Persentase</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map(
                      (r, i) => `
                  <tr>
                    <td style="text-align:center;">${i + 1}</td>
                    <td style="font-variant-numeric:tabular-nums;">${Formatters.escapeHtml(r.nip)}</td>
                    <td><strong>${Formatters.escapeHtml(r.nama)}</strong></td>
                    <td>${Formatters.escapeHtml(r.divisi)}</td>
                    <td style="text-align:center;">${r.hadirHari} hr</td>
                    <td style="text-align:center;">${r.terlambatKali}x</td>
                    <td style="text-align:center;">${r.izinHari} hr</td>
                    <td style="text-align:right;">${r.totalJam} Jam</td>
                    <td style="text-align:right;"><strong>${r.persentase}%</strong></td>
                    <td>${Formatters.escapeHtml(r.kategoriDisiplin || (r.persentase >= 85 ? 'Baik' : 'Evaluasi'))}</td>
                  </tr>
                `
                    )
                    .join('')
                : '<tr><td colspan="10" style="text-align:center;padding:18px;color:#64748b;">Tidak ada data rekapitulasi pada periode ini.</td></tr>'
            }
          </tbody>
          ${
            rows.length
              ? `
            <tfoot>
              <tr>
                <td colspan="4"><strong>TOTAL / RATA-RATA KESELURUHAN</strong></td>
                <td style="text-align:center;"><strong>${summary.totalHadir ?? 0} hr</strong></td>
                <td style="text-align:center;"><strong>${summary.totalTerlambat ?? 0}x</strong></td>
                <td style="text-align:center;"><strong>${summary.totalIzin ?? 0} hr</strong></td>
                <td style="text-align:right;"><strong>${summary.akumulasiJamKerja ?? 0} Jam</strong></td>
                <td style="text-align:right;"><strong>${summary.rataRataKehadiran ?? 0}%</strong></td>
                <td><strong>${summary.jumlahKaryawan ?? rows.length} SDM</strong></td>
              </tr>
            </tfoot>
          `
              : ''
          }
        </table>

        <div class="official-sign-row">
          <div class="official-doc-note">
            <div>Dicetak otomatis oleh sistem <strong>Attendify HRIS (OOP)</strong></div>
            <div>Tanggal Cetak: ${Formatters.escapeHtml(printedAt)} WIB</div>
          </div>
          <div class="official-sign-box">
            <div>Jakarta Selatan, ${Formatters.escapeHtml(printedAt)}</div>
            <div>Mengetahui, ${Formatters.escapeHtml(penandatangan.jabatan || 'HR Admin Lead')}</div>
            <div class="official-sign-space"></div>
            <div class="official-sign-name">${Formatters.escapeHtml(penandatangan.nama || 'HR Admin Lead')}</div>
            <div class="official-sign-nip">NIP: ${Formatters.escapeHtml(penandatangan.nip || '-')}</div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Mencetak dokumen resmi A4 melalui iframe tersembunyi (bebas popup-blocker & bebas elemen dark-mode web).
   */
  static printOfficialDocument(pdfData, divisionKode = 'semua') {
    const bodyHtml = ReportDocumentBuilder.buildBodyHtml(pdfData, divisionKode);
    const fullDoc = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${Formatters.escapeHtml(pdfData?.filename || 'Laporan_Presensi_Attendify.pdf')}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #ffffff; font-size: 11px; line-height: 1.45; }
    .official-doc-sheet { width: 100%; background: #ffffff; color: #0f172a; }
    .official-kop { display: flex; align-items: center; gap: 14px; padding-bottom: 12px; border-bottom: 3px double #0f172a; margin-bottom: 14px; }
    .official-kop-logo { width: 44px; height: 44px; border-radius: 50%; background: #1a291f; color: #c3f53c; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 20px; flex-shrink: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .official-kop-instansi { font-size: 13px; font-weight: 800; letter-spacing: 0.02em; }
    .official-kop-unit { font-size: 11.5px; font-weight: 700; color: #334155; }
    .official-kop-alamat { font-size: 10px; color: #64748b; margin-top: 2px; }
    .official-title-block { text-align: center; margin-bottom: 14px; }
    .official-title-block h3 { font-size: 14px; font-weight: 800; letter-spacing: 0.03em; margin-bottom: 4px; }
    .official-title-block p { font-size: 11px; color: #334155; }
    .official-kpi-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
    .official-kpi-cell { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .official-kpi-cell span { display: block; font-size: 9.5px; color: #475569; text-transform: uppercase; }
    .official-kpi-cell strong { display: block; font-size: 13px; font-weight: 800; margin-top: 2px; }
    .official-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 10.5px; }
    .official-table th, .official-table td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    .official-table thead th { background: #0f172a; color: #ffffff; font-size: 9.5px; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .official-table tbody tr:nth-child(even) { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .official-table tfoot td { background: #e2e8f0; font-weight: 700; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .official-sign-row { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 22px; }
    .official-doc-note { font-size: 9.5px; color: #64748b; }
    .official-sign-box { text-align: center; min-width: 210px; font-size: 10.5px; }
    .official-sign-space { height: 54px; }
    .official-sign-name { font-weight: 700; text-decoration: underline; }
    .official-sign-nip { font-size: 9.5px; color: #475569; }
  </style>
</head>
<body>${bodyHtml}</body>
</html>`;

    const existingFrame = document.getElementById('attendify-print-frame');
    if (existingFrame) existingFrame.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'attendify-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(fullDoc);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 200);
  }
}
