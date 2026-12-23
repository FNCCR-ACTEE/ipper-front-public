import { Injectable } from '@angular/core';
import maplibregl from 'maplibre-gl';
import { DEFAULT_SITE_PATTERNS, MapPatternColorConfiguration } from './map.constants';

@Injectable({ providedIn: 'root' })
export class MapPatternService {
  private _patterns: readonly MapPatternColorConfiguration[] = DEFAULT_SITE_PATTERNS;
  private _registeredIds: readonly string[] = [];
  private _registeredKey = '';
  private _patternCache = new Map<string, ImageData>();
  private _zoomWatched = new WeakSet<maplibregl.Map>();

  /**
   * Enregistre les motifs sur la carte et les régénère à chaque changement de zoom.
   * Rappeler `setup` avec d'autres specs remplace les motifs en place.
   */
  setup(
    map: maplibregl.Map,
    patterns: readonly MapPatternColorConfiguration[] = DEFAULT_SITE_PATTERNS,
  ): void {
    this._patterns = patterns;
    this._registeredKey = '';
    this._update(map);

    if (this._zoomWatched.has(map)) return;
    this._zoomWatched.add(map);
    map.on('zoomend', () => this._update(map));
  }

  private _update(map: maplibregl.Map): void {
    const zoom = map.getZoom();
    const size = Math.round(Math.min(18, Math.max(2, 2 * Math.pow(2, (zoom - 5) / 5))));

    const key = `${size}|${this._patterns.map((p) => `${p.id}:${p.dotColor}:${p.backgroundColor}`).join('|')}`;
    if (key === this._registeredKey) return;
    this._registeredKey = key;

    for (const id of this._registeredIds) {
      if (map.hasImage(id)) map.removeImage(id);
    }
    this._registeredIds = this._patterns.map((p) => p.id);

    for (const pattern of this._patterns) {
      map.addImage(
        pattern.id,
        this._createPattern(size, pattern.dotColor, pattern.backgroundColor),
      );
    }
  }

  private _createPattern(size: number, dotColor: string, bgColor: string): ImageData {
    const key = `${size}-${dotColor}-${bgColor}`;
    const cached = this._patternCache.get(key);
    if (cached) return cached;

    const data = new Uint8ClampedArray(size * size * 4);
    const [dr, dg, db, da] = this._parseColor(dotColor);
    const [br, bg, bb, ba] = this._parseColor(bgColor);
    const cx = size / 2;
    const cy = size / 2;
    const radiusSq = Math.max(0.8, size / 20) ** 2;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const inDot = (x - cx) ** 2 + (y - cy) ** 2 <= radiusSq;
        data[i] = inDot ? dr : br;
        data[i + 1] = inDot ? dg : bg;
        data[i + 2] = inDot ? db : bb;
        data[i + 3] = inDot ? da : ba;
      }
    }

    const imageData = new ImageData(data, size, size);
    this._patternCache.set(key, imageData);
    return imageData;
  }

  private _parseColor(color: string): [number, number, number, number] {
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
        hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) : 255,
      ];
    }
    const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!match) return [0, 0, 0, 255];
    return [
      parseInt(match[1]),
      parseInt(match[2]),
      parseInt(match[3]),
      Math.round((match[4] !== undefined ? parseFloat(match[4]) : 1) * 255),
    ];
  }
}
