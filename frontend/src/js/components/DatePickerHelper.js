/**
 * Komponen OOP Reusable untuk pemilih Tanggal (1–31), Bulan (Januari–Desember), dan Tahun.
 * Menggantikan input date/month ketik manual agar konsisten & bebas kesalahan ketik.
 */
export class DatePickerHelper {
  static MONTHS = [
    { value: '01', label: 'Januari', short: 'Jan' },
    { value: '02', label: 'Februari', short: 'Feb' },
    { value: '03', label: 'Maret', short: 'Mar' },
    { value: '04', label: 'April', short: 'Apr' },
    { value: '05', label: 'Mei', short: 'Mei' },
    { value: '06', label: 'Juni', short: 'Jun' },
    { value: '07', label: 'Juli', short: 'Jul' },
    { value: '08', label: 'Agustus', short: 'Agu' },
    { value: '09', label: 'September', short: 'Sep' },
    { value: '10', label: 'Oktober', short: 'Okt' },
    { value: '11', label: 'November', short: 'Nov' },
    { value: '12', label: 'Desember', short: 'Des' }
  ];

  static getDaysInMonth(year, month) {
    const y = Number(year) || 2026;
    const m = Number(month) || 1;
    return new Date(y, m, 0).getDate();
  }

  static #getYears(selectedYear, minYear = 2024, maxYear = 2028) {
    const years = [];
    for (let y = minYear; y <= maxYear; y++) years.push(String(y));
    if (selectedYear && !years.includes(String(selectedYear))) {
      years.push(String(selectedYear));
      years.sort();
    }
    return years;
  }

  /**
   * Render 3 dropdown: Tanggal (1-31), Bulan (Januari-Desember), Tahun.
   */
  static renderDateSelect({
    id,
    value = '',
    allowEmpty = false,
    compact = false,
    minYear = 2024,
    maxYear = 2028
  }) {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const selYear = match ? match[1] : '';
    const selMonth = match ? match[2] : '';
    const selDay = match ? match[3] : '';
    const maxDays = selYear && selMonth ? DatePickerHelper.getDaysInMonth(selYear, selMonth) : 31;
    const years = DatePickerHelper.#getYears(selYear, minYear, maxYear);

    const daysHtml = [];
    if (allowEmpty) {
      daysHtml.push(`<option value="" ${!selDay ? 'selected' : ''}>Tgl</option>`);
    }
    for (let d = 1; d <= maxDays; d++) {
      const dd = String(d).padStart(2, '0');
      daysHtml.push(`<option value="${dd}" ${selDay === dd ? 'selected' : ''}>${d}</option>`);
    }

    const monthsHtml = [];
    if (allowEmpty) {
      monthsHtml.push(`<option value="" ${!selMonth ? 'selected' : ''}>Bulan</option>`);
    }
    for (const m of DatePickerHelper.MONTHS) {
      const text = compact ? m.short : m.label;
      monthsHtml.push(`<option value="${m.value}" ${selMonth === m.value ? 'selected' : ''}>${text}</option>`);
    }

    const yearsHtml = [];
    if (allowEmpty) {
      yearsHtml.push(`<option value="" ${!selYear ? 'selected' : ''}>Tahun</option>`);
    }
    for (const y of years) {
      yearsHtml.push(`<option value="${y}" ${selYear === y ? 'selected' : ''}>${y}</option>`);
    }

    return `
      <div class="date-select-group ${compact ? 'compact' : ''}" data-datepicker-id="${id}" data-allow-empty="${allowEmpty ? '1' : '0'}">
        <input type="hidden" id="${id}" value="${match ? `${selYear}-${selMonth}-${selDay}` : ''}" />
        <select class="date-select-part date-part-day" aria-label="Tanggal">${daysHtml.join('')}</select>
        <span class="date-select-sep">/</span>
        <select class="date-select-part date-part-month" aria-label="Bulan">${monthsHtml.join('')}</select>
        <span class="date-select-sep">/</span>
        <select class="date-select-part date-part-year" aria-label="Tahun">${yearsHtml.join('')}</select>
      </div>
    `;
  }

  /**
   * Render 2 dropdown: Bulan (Januari-Desember) & Tahun.
   */
  static renderMonthSelect({
    id,
    value = '',
    allowEmpty = false,
    compact = false,
    minYear = 2024,
    maxYear = 2028
  }) {
    const match = String(value || '').match(/^(\d{4})-(\d{2})$/);
    const selYear = match ? match[1] : '';
    const selMonth = match ? match[2] : '';
    const years = DatePickerHelper.#getYears(selYear, minYear, maxYear);

    const monthsHtml = [];
    if (allowEmpty) {
      monthsHtml.push(`<option value="" ${!selMonth ? 'selected' : ''}>Semua Bulan</option>`);
    }
    for (const m of DatePickerHelper.MONTHS) {
      monthsHtml.push(`<option value="${m.value}" ${selMonth === m.value ? 'selected' : ''}>${m.label}</option>`);
    }

    const yearsHtml = [];
    if (allowEmpty) {
      yearsHtml.push(`<option value="" ${!selYear ? 'selected' : ''}>Semua Tahun</option>`);
    }
    for (const y of years) {
      yearsHtml.push(`<option value="${y}" ${selYear === y ? 'selected' : ''}>${y}</option>`);
    }

    return `
      <div class="date-select-group month-only ${compact ? 'compact' : ''}" data-monthpicker-id="${id}" data-allow-empty="${allowEmpty ? '1' : '0'}">
        <input type="hidden" id="${id}" value="${match ? `${selYear}-${selMonth}` : ''}" />
        <select class="date-select-part date-part-month" aria-label="Bulan">${monthsHtml.join('')}</select>
        <span class="date-select-sep">/</span>
        <select class="date-select-part date-part-year" aria-label="Tahun">${yearsHtml.join('')}</select>
      </div>
    `;
  }

  /**
   * Mengikat event listener pada satu widget Date Select (Tanggal-Bulan-Tahun).
   */
  static bindDateSelect(rootEl, id, onChange = null) {
    const group = rootEl?.querySelector(`[data-datepicker-id="${id}"]`);
    if (!group) return;
    const allowEmpty = group.dataset.allowEmpty === '1';
    const hidden = group.querySelector(`#${id}`);
    const dayEl = group.querySelector('.date-part-day');
    const monthEl = group.querySelector('.date-part-month');
    const yearEl = group.querySelector('.date-part-year');

    const sync = (changedEl) => {
      if (allowEmpty && changedEl && changedEl.value === '') {
        dayEl.value = '';
        monthEl.value = '';
        yearEl.value = '';
        hidden.value = '';
        if (typeof onChange === 'function') onChange('');
        return;
      }

      const now = new Date();
      const defY = String(now.getFullYear());
      const defM = String(now.getMonth() + 1).padStart(2, '0');
      const defD = String(now.getDate()).padStart(2, '0');

      const y = yearEl.value || defY;
      const m = monthEl.value || defM;
      const maxDays = DatePickerHelper.getDaysInMonth(y, m);
      let dNum = Number(dayEl.value || defD);
      if (dNum > maxDays) dNum = maxDays;
      const d = String(dNum).padStart(2, '0');

      // Perbarui opsi tanggal agar sesuai jumlah hari di bulan terpilih (28/29/30/31)
      const desiredOptCount = allowEmpty ? maxDays + 1 : maxDays;
      if (dayEl.options.length !== desiredOptCount) {
        const opts = [];
        if (allowEmpty) opts.push('<option value="">Tgl</option>');
        for (let i = 1; i <= maxDays; i++) {
          const dd = String(i).padStart(2, '0');
          opts.push(`<option value="${dd}">${i}</option>`);
        }
        dayEl.innerHTML = opts.join('');
      }

      yearEl.value = y;
      monthEl.value = m;
      dayEl.value = d;
      const iso = `${y}-${m}-${d}`;
      hidden.value = iso;
      if (typeof onChange === 'function') onChange(iso);
    };

    dayEl?.addEventListener('change', () => sync(dayEl));
    monthEl?.addEventListener('change', () => sync(monthEl));
    yearEl?.addEventListener('change', () => sync(yearEl));
  }

  /**
   * Mengikat event listener pada satu widget Month Select (Bulan-Tahun).
   */
  static bindMonthSelect(rootEl, id, onChange = null) {
    const group = rootEl?.querySelector(`[data-monthpicker-id="${id}"]`);
    if (!group) return;
    const allowEmpty = group.dataset.allowEmpty === '1';
    const hidden = group.querySelector(`#${id}`);
    const monthEl = group.querySelector('.date-part-month');
    const yearEl = group.querySelector('.date-part-year');

    const sync = (changedEl) => {
      if (allowEmpty && changedEl && changedEl.value === '') {
        monthEl.value = '';
        yearEl.value = '';
        hidden.value = '';
        if (typeof onChange === 'function') onChange('');
        return;
      }
      const now = new Date();
      const y = yearEl.value || String(now.getFullYear());
      const m = monthEl.value || String(now.getMonth() + 1).padStart(2, '0');
      yearEl.value = y;
      monthEl.value = m;
      const ym = `${y}-${m}`;
      hidden.value = ym;
      if (typeof onChange === 'function') onChange(ym);
    };

    monthEl?.addEventListener('change', () => sync(monthEl));
    yearEl?.addEventListener('change', () => sync(yearEl));
  }
}
