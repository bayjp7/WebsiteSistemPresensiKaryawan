/**
 * Utilitas OOP untuk pemformatan tanggal, status badge, Haversine client-side, dan ekspor CSV.
 */
export class Formatters {
  static escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  static formatTime(isoString) {
    if (!isoString) return '—';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }) + ' WIB';
  }

  static formatDate(dateStr) {
    if (!dateStr) return '—';
    const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00+07:00`);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  static statusBadge(status) {
    const map = {
      tepat_waktu: ['Tepat Waktu', 'badge-lime'],
      terlambat: ['Terlambat', 'badge-amber'],
      dinas_luar: ['Dinas Luar', 'badge-sky'],
      alpha: ['Alpha', 'badge-red'],
      menunggu: ['Menunggu', 'badge-amber'],
      disetujui: ['✓ Disetujui HRD', 'badge-lime'],
      ditolak: ['Ditolak', 'badge-red'],
      aktif: ['● Aktif', 'badge-lime'],
      cuti: ['● Cuti', 'badge-amber'],
      nonaktif: ['Nonaktif', 'badge-muted'],
      wfo_ketat: ['WFO Ketat', 'badge-lime'],
      hybrid_dinas_luar: ['Hybrid', 'badge-sky'],
      darurat_wfh: ['WFH', 'badge-amber'],
      HYBRID_KANTOR: ['Hybrid — Di Kantor', 'badge-lime'],
      HYBRID_DINAS: ['Hybrid — Dinas Luar', 'badge-sky'],
      HYBRID_WFH: ['Hybrid — Di Rumah (WFH)', 'badge-amber'],
      cuti_cat: ['Cuti Tahunan', 'badge-sky'],
      sakit: ['Sakit (SKD)', 'badge-amber'],
      izin: ['Izin Khusus', 'badge-purple'],
      koreksi: ['Koreksi Presensi', 'badge-lime'],
      lembur: ['Lembur', 'badge-sky']
    };
    const key = status === 'cuti' ? 'cuti' : status;
    const [label, cls] = map[key] || [status || '-', 'badge-muted'];
    return `<span class="badge ${cls}">${Formatters.escapeHtml(label)}</span>`;
  }

  static kategoriBadge(kategori) {
    const map = {
      cuti: ['Cuti Tahunan', 'badge-sky'],
      sakit: ['Sakit (SKD)', 'badge-amber'],
      izin: ['Izin Khusus', 'badge-purple'],
      koreksi: ['Koreksi Presensi', 'badge-lime'],
      lembur: ['Lembur', 'badge-sky']
    };
    const [label, cls] = map[kategori] || [kategori || '-', 'badge-muted'];
    return `<span class="badge ${cls}">${Formatters.escapeHtml(label)}</span>`;
  }

  static divisionBadge(kode = '') {
    const upper = String(kode || '-').toUpperCase();
    const short = upper.replace(/^DIV-/, '');
    let cls = 'badge-sky';
    if (upper.includes('FIN')) cls = 'badge-emerald';
    else if (upper.includes('HRD')) cls = 'badge-purple';
    else if (upper.includes('MKT')) cls = 'badge-pink';
    else if (upper.includes('OPS')) cls = 'badge-amber';
    return `<span class="badge ${cls}" style="border-radius:6px;padding:3px 8px;">${Formatters.escapeHtml(short)}</span>`;
  }

  static divisionCodeBadge(kode = '') {
    const upper = String(kode || '-').toUpperCase();
    let cls = 'badge-sky';
    if (upper.includes('FIN')) cls = 'badge-emerald';
    else if (upper.includes('HRD')) cls = 'badge-purple';
    else if (upper.includes('MKT')) cls = 'badge-pink';
    else if (upper.includes('OPS')) cls = 'badge-amber';
    return `<span class="badge ${cls}" style="border-radius:6px;padding:4px 9px;">${Formatters.escapeHtml(upper)}</span>`;
  }

  static initials(nama = '') {
    return (
      String(nama || 'AT')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0])
        .join('')
        .toUpperCase() || 'AT'
    );
  }

  static formatDuration(clockIn, clockOut) {
    if (!clockIn) return '—';
    const start = new Date(clockIn);
    if (Number.isNaN(start.getTime())) return '—';
    const end = clockOut ? new Date(clockOut) : new Date();
    const diffMins = Math.max(0, Math.round((end - start) / 60000));
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    return clockOut ? `${h} Jam ${String(m).padStart(2, '0')} Menit` : `${h} Jam ${String(m).padStart(2, '0')} Menit (Live)`;
  }

  static haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  static fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve({
          fileName: file.name,
          mimeType: file.type,
          base64Data: reader.result
        });
      reader.onerror = () => reject(new Error('Gagal membaca file lampiran.'));
      reader.readAsDataURL(file);
    });
  }

  static downloadCsv(filename, headers, rows) {
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
    // Prepend UTF-8 BOM agar Microsoft Excel membaca karakter & pemisah kolom secara rapi
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.replace(/\.xlsx$/i, '.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
