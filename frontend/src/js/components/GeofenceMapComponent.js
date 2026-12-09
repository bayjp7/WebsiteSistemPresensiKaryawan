import { BaseComponent } from './BaseComponent.js';
import { Formatters } from '../core/Formatters.js';

/**
 * Komponen OOP Peta Geofence Interaktif berbasis Leaflet + CartoDB Dark Matter.
 * Menerapkan PBO:
 * - Inheritance: extends BaseComponent
 * - Encapsulation: private fields (#map, #officeMarker, #geofenceCircle, #userMarker, dll.)
 * - SRP (SOLID): bertanggung jawab penuh atas visualisasi & interaksi peta geografis geofencing.
 */
export class GeofenceMapComponent extends BaseComponent {
  #map = null;
  #officeMarker = null;
  #geofenceCircle = null;
  #userMarker = null;
  #accuracyCircle = null;
  #distanceLine = null;
  #employeeMarkers = [];
  #options = {};

  constructor(selectorOrElement, options = {}) {
    super(selectorOrElement);
    this.#options = {
      officeLat: -6.316082,
      officeLng: 106.7949605,
      officeName: 'Fakultas Ilmu Komputer UPNVJ',
      radiusMeter: 15,
      userLat: null,
      userLng: null,
      userAccuracy: null,
      userLabel: 'Lokasi Anda',
      userValid: true,
      employeePoints: [], // [{ nama, nip, lat, lng, jarak, status, clockIn }]
      interactivePin: false, // true di halaman Pengaturan HRD (Click-to-Pin)
      height: '250px',
      onPinChange: null,
      ...options
    };
  }

  static #createDotIcon(color, glowColor, label = '') {
    return window.L.divIcon({
      className: 'attendify-map-marker-wrap',
      html: `
        <div class="attendify-map-pin" style="--pin-color:${color};--pin-glow:${glowColor};">
          <span class="attendify-map-pin-core"></span>
          ${label ? `<span class="attendify-map-pin-tag">${Formatters.escapeHtml(label)}</span>` : ''}
        </div>
      `,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  }

  destroy() {
    if (this.#map) {
      this.#map.remove();
      this.#map = null;
    }
    this.#officeMarker = null;
    this.#geofenceCircle = null;
    this.#userMarker = null;
    this.#accuracyCircle = null;
    this.#distanceLine = null;
    this.#employeeMarkers = [];
  }

  render() {
    const height = this.#options.height || '250px';
    return `
      <div class="geofence-map-wrapper" style="height:${height};">
        <div class="geofence-map-canvas" style="width:100%;height:100%;"></div>
      </div>
    `;
  }

  bindEvents() {
    this.destroy();
    const canvas = this.container?.querySelector('.geofence-map-canvas');
    if (!canvas) return;

    if (typeof window.L === 'undefined') {
      canvas.innerHTML = `
        <div class="empty-state" style="padding:28px 16px;">
          Peta interaktif membutuhkan koneksi internet untuk memuat tile Leaflet/OpenStreetMap.
        </div>
      `;
      return;
    }

    const L = window.L;
    const {
      officeLat,
      officeLng,
      officeName,
      radiusMeter,
      userLat,
      userLng,
      userAccuracy,
      userLabel,
      userValid,
      employeePoints,
      interactivePin,
      onPinChange
    } = this.#options;

    const lat = Number(officeLat ?? -6.316082);
    const lng = Number(officeLng ?? 106.7949605);
    const rad = Math.max(1, Number(radiusMeter ?? 15));

    this.#map = L.map(canvas, {
      center: [lat, lng],
      zoom: rad <= 50 ? 18 : rad <= 200 ? 17 : 15,
      zoomControl: true,
      attributionControl: true
    });

    // Tile OpenStreetMap (100% gratis tanpa API key) + CSS dark-mode filter di .leaflet-tile-pane
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.#map);

    // Lingkaran radius geofence kantor (warna lime khas Attendify)
    this.#geofenceCircle = L.circle([lat, lng], {
      radius: rad,
      color: '#C3F53C',
      weight: 2,
      dashArray: '6 5',
      fillColor: '#C3F53C',
      fillOpacity: 0.16
    }).addTo(this.#map);

    // Marker titik pusat kantor
    this.#officeMarker = L.marker([lat, lng], {
      icon: GeofenceMapComponent.#createDotIcon('#C3F53C', 'rgba(195,245,60,0.35)', 'HQ'),
      draggable: Boolean(interactivePin)
    })
      .addTo(this.#map)
      .bindPopup(
        `<div class="map-popup-content">
          <strong style="color:#C3F53C;">${Formatters.escapeHtml(officeName)}</strong>
          <div>Radius Geofence: <strong>${rad} meter</strong></div>
          <div style="color:#8E98A5;font-size:11px;">${lat.toFixed(6)}, ${lng.toFixed(6)}</div>
        </div>`
      );

    // Mode interaktif Click-to-Pin / Drag untuk Pengaturan HRD
    if (interactivePin) {
      const handleMove = (newLat, newLng) => {
        this.updateOfficePoint(newLat, newLng, this.#options.radiusMeter);
        if (typeof onPinChange === 'function') {
          onPinChange(Number(newLat.toFixed(6)), Number(newLng.toFixed(6)));
        }
      };

      this.#map.on('click', (e) => {
        handleMove(e.latlng.lat, e.latlng.lng);
      });

      this.#officeMarker.on('dragend', () => {
        const pos = this.#officeMarker.getLatLng();
        handleMove(pos.lat, pos.lng);
      });
    }

    // Marker lokasi GPS perangkat karyawan (Dashboard Karyawan)
    if (userLat !== null && userLng !== null && !Number.isNaN(Number(userLat)) && !Number.isNaN(Number(userLng))) {
      const uLat = Number(userLat);
      const uLng = Number(userLng);
      const pinColor = userValid ? '#38BDF8' : '#EF4444';
      const glowColor = userValid ? 'rgba(56,189,248,0.32)' : 'rgba(239,68,68,0.35)';
      const jarakM = Formatters.haversineMeters(uLat, uLng, lat, lng);

      if (userAccuracy && Number(userAccuracy) > 0 && Number(userAccuracy) <= 500) {
        this.#accuracyCircle = L.circle([uLat, uLng], {
          radius: Number(userAccuracy),
          color: pinColor,
          weight: 1,
          opacity: 0.45,
          fillColor: pinColor,
          fillOpacity: 0.08
        }).addTo(this.#map);
      }

      this.#distanceLine = L.polyline(
        [
          [lat, lng],
          [uLat, uLng]
        ],
        {
          color: userValid ? '#C3F53C' : '#EF4444',
          weight: 2,
          dashArray: '5 5',
          opacity: 0.85
        }
      ).addTo(this.#map);

      this.#userMarker = L.marker([uLat, uLng], {
        icon: GeofenceMapComponent.#createDotIcon(pinColor, glowColor, 'Anda')
      })
        .addTo(this.#map)
        .bindPopup(
          `<div class="map-popup-content">
            <strong style="color:${pinColor};">${Formatters.escapeHtml(userLabel)}</strong>
            <div>Jarak ke kantor: <strong>${jarakM.toFixed(1)} m</strong></div>
            <div>Akurasi GPS: <strong>±${userAccuracy || 0} m</strong></div>
            <div style="color:#8E98A5;font-size:11px;">${uLat.toFixed(6)}, ${uLng.toFixed(6)}</div>
          </div>`
        );

      // Fit bounds hanya jika jaraknya wajar (<= 15 km), selain itu fokus ke kantor agar radius terlihat jelas
      if (jarakM <= 15000) {
        const bounds = L.latLngBounds([
          [lat, lng],
          [uLat, uLng]
        ]);
        this.#map.fitBounds(bounds, { padding: [34, 34], maxZoom: 18 });
      }
    }

    // Multi-marker karyawan (Panel Monitoring HRD)
    if (Array.isArray(employeePoints) && employeePoints.length > 0) {
      const validPoints = [];
      for (const emp of employeePoints) {
        const eLat = Number(emp.lat);
        const eLng = Number(emp.lng);
        if (Number.isNaN(eLat) || Number.isNaN(eLng) || (eLat === 0 && eLng === 0)) continue;

        let color = '#C3F53C';
        let glow = 'rgba(195,245,60,0.32)';
        if (emp.status === 'terlambat') {
          color = '#F59E0B';
          glow = 'rgba(245,158,11,0.32)';
        } else if (emp.status === 'dinas_luar') {
          color = '#38BDF8';
          glow = 'rgba(56,189,248,0.32)';
        } else if (emp.status === 'alpha') {
          color = '#EF4444';
          glow = 'rgba(239,68,68,0.32)';
        }

        const initials = Formatters.initials(emp.nama || 'K');
        const marker = L.marker([eLat, eLng], {
          icon: GeofenceMapComponent.#createDotIcon(color, glow, initials)
        })
          .addTo(this.#map)
          .bindPopup(
            `<div class="map-popup-content">
              <strong>${Formatters.escapeHtml(emp.nama || '-')}</strong>
              <div style="color:#8E98A5;font-size:11px;">NIP: ${Formatters.escapeHtml(emp.nip || '-')} • ${Formatters.escapeHtml(emp.divisi || '-')}</div>
              <div style="margin-top:4px;">Clock-In: <strong style="color:#C3F53C;">${Formatters.formatTime(emp.clockIn)}</strong></div>
              <div>Jarak GPS: <strong>${emp.jarak ?? 0} m</strong> • ${Formatters.escapeHtml(emp.status || '-')}</div>
            </div>`
          );

        this.#employeeMarkers.push(marker);
        const dist = Formatters.haversineMeters(eLat, eLng, lat, lng);
        if (dist <= 20000) validPoints.push([eLat, eLng]);
      }

      if (validPoints.length > 0) {
        const bounds = L.latLngBounds([[lat, lng], ...validPoints]);
        this.#map.fitBounds(bounds, { padding: [32, 32], maxZoom: 18 });
      }
    }

    // Pastikan ukuran peta terhitung tepat setelah DOM render selesai
    setTimeout(() => {
      this.#map?.invalidateSize();
    }, 120);
  }

  /**
   * Memperbarui titik pusat kantor & lingkaran radius secara live tanpa re-create peta.
   */
  updateOfficePoint(lat, lng, radiusMeter = null) {
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (Number.isNaN(nLat) || Number.isNaN(nLng)) return;

    this.#options.officeLat = nLat;
    this.#options.officeLng = nLng;
    if (radiusMeter !== null && !Number.isNaN(Number(radiusMeter))) {
      this.#options.radiusMeter = Math.max(1, Number(radiusMeter));
    }

    if (this.#officeMarker) {
      this.#officeMarker.setLatLng([nLat, nLng]);
      this.#officeMarker.setPopupContent(
        `<div class="map-popup-content">
          <strong style="color:#C3F53C;">${Formatters.escapeHtml(this.#options.officeName)}</strong>
          <div>Radius Geofence: <strong>${this.#options.radiusMeter} meter</strong></div>
          <div style="color:#8E98A5;font-size:11px;">${nLat.toFixed(6)}, ${nLng.toFixed(6)}</div>
        </div>`
      );
    }
    if (this.#geofenceCircle) {
      this.#geofenceCircle.setLatLng([nLat, nLng]);
      this.#geofenceCircle.setRadius(this.#options.radiusMeter);
    }
    if (this.#map) {
      this.#map.panTo([nLat, nLng], { animate: true });
    }
  }

  updateRadius(radiusMeter) {
    const rad = Math.max(1, Number(radiusMeter || 15));
    this.#options.radiusMeter = rad;
    if (this.#geofenceCircle) {
      this.#geofenceCircle.setRadius(rad);
    }
  }

  focusOffice() {
    if (!this.#map) return;
    const lat = Number(this.#options.officeLat ?? -6.316082);
    const lng = Number(this.#options.officeLng ?? 106.7949605);
    const rad = Number(this.#options.radiusMeter ?? 15);
    this.#map.setView([lat, lng], rad <= 50 ? 18 : rad <= 200 ? 17 : 15, { animate: true });
    this.#officeMarker?.openPopup();
  }

  focusUser() {
    if (!this.#map || this.#options.userLat === null || this.#options.userLng === null) return;
    this.#map.setView([Number(this.#options.userLat), Number(this.#options.userLng)], 17, { animate: true });
    this.#userMarker?.openPopup();
  }
}
