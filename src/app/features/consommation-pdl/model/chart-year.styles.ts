export const CHART_YEAR_START = 2021;

export interface ChartYearStyle {
  colorToken: string;
  marker: (color: string) => string;
}

const MARKER_STROKE =
  'stroke="#fff" stroke-width="1.5" stroke-linejoin="round" paint-order="stroke fill"';

const starMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><path fill="${color}" ${MARKER_STROKE} d="M6 1.1 7.4 4.35 10.9 4.65 8.25 6.9 9 10.7 6 8.85 3 10.7 3.75 6.9 1.1 4.65 4.6 4.35 6 1.1Z"/></svg>`;

const triangleDownMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><path fill="${color}" ${MARKER_STROKE} d="M1.2 2h9.6L6 10.2 1.2 2Z"/></svg>`;

const triangleUpMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><path fill="${color}" ${MARKER_STROKE} d="M6 1.8 10.8 10.2H1.2L6 1.8Z"/></svg>`;

const diamondMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><path fill="${color}" ${MARKER_STROKE} d="M6 1.6 10.4 6 6 10.4 1.6 6 6 1.6Z"/></svg>`;

const squareMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><rect width="8.5" height="8.5" x="1.75" y="1.75" fill="${color}" ${MARKER_STROKE}/></svg>`;

const circleMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4.75" fill="${color}" ${MARKER_STROKE}/></svg>`;

const trapezoidMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><path fill="${color}" ${MARKER_STROKE} d="M1.5 2.8h9L8.7 9.5H3.3L1.5 2.8Z"/></svg>`;

const hexagonMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><path fill="${color}" ${MARKER_STROKE} d="M6 1.5 10.5 4v4L6 10.5 1.5 8V4L6 1.5Z"/></svg>`;

const barsMarker = (color: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"><rect width="2.5" height="8.5" x="2.25" y="1.75" fill="${color}" ${MARKER_STROKE}/><rect width="2.5" height="8.5" x="7.25" y="1.75" fill="${color}" ${MARKER_STROKE}/></svg>`;

const YEAR_STYLES: ChartYearStyle[] = [
  { colorToken: 'other-sky-blue', marker: starMarker },
  { colorToken: 'other-camel', marker: triangleDownMarker },
  { colorToken: 'other-blossom', marker: triangleUpMarker },
  { colorToken: 'other-khaki', marker: diamondMarker },
  { colorToken: 'other-coral', marker: squareMarker },
  { colorToken: 'other-lilac', marker: circleMarker },
  { colorToken: 'other-dark-green', marker: trapezoidMarker },
  { colorToken: 'other-yellow', marker: hexagonMarker },
  { colorToken: 'brand-primary', marker: barsMarker },
];

export function getChartYearStyle(year: number): ChartYearStyle {
  const offset = year - CHART_YEAR_START;
  const index = ((offset % YEAR_STYLES.length) + YEAR_STYLES.length) % YEAR_STYLES.length;
  return YEAR_STYLES[index];
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Badge 24×24 pour les labels ECharts (le DS web-component n’est pas injectable). */
export function chartBadgeDataUri(background: string, iconPath: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><rect width="23" height="23" x=".5" y=".5" rx="4" fill="${background}" stroke="rgba(37,37,37,0.1)"/><g transform="translate(4 4)">${iconPath}</g></svg>`;
  return svgDataUri(svg);
}

export function warningTriangleIconPaths(iconFill: string): string {
  return `<path fill="${iconFill}" d="M2 13L8 3L14 13H2ZM3.76389 12H12.2361L8 4.94444L3.76389 12ZM7.99708 11.3333C8.13792 11.3333 8.25694 11.2857 8.35417 11.1904C8.45139 11.0951 8.5 10.9771 8.5 10.8362C8.5 10.6954 8.45236 10.5764 8.35708 10.4792C8.26181 10.3819 8.14375 10.3333 8.00292 10.3333C7.86208 10.3333 7.74306 10.381 7.64583 10.4763C7.54861 10.5715 7.5 10.6896 7.5 10.8304C8.5 10.9713 7.54764 11.0903 7.64292 11.1875C7.73819 11.2847 7.85625 11.3333 7.99708 11.3333ZM7.5 9.66667H8.5V7H7.5V9.66667Z"/>`;
}

export function warningTriangleSvg(iconFill: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">${warningTriangleIconPaths(iconFill)}</svg>`;
}

export function pendingWarningCircleIconPaths(iconFill: string): string {
  return `<path fill="${iconFill}" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5Zm0 1.2a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6ZM7.5 4.3h1v4.2h-1V4.3Zm0 5.3h1v1.6h-1V9.6Z"/>`;
}

export function pendingWarningCircleSvg(iconFill: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">${pendingWarningCircleIconPaths(iconFill)}</svg>`;
}

/** Cercle en 8 tirets 16×16 (vecteur Figma 12×12, inset 12,5 % — année sans livraison). */
export function emptyLivraisonIconPaths(iconFill: string): string {
  return `<path d="M9.16992 13.8848C8.79145 13.9596 8.40042 14 8 14C7.59924 14 7.20786 13.9597 6.8291 13.8848L7.08105 12.6104C7.37713 12.6689 7.68444 12.7002 8 12.7002C8.31556 12.7002 8.62287 12.6689 8.91895 12.6104L9.16992 13.8848Z" fill="${iconFill}"/>
<path d="M4.09082 10.6104C4.43433 11.1235 4.87655 11.5657 5.38965 11.9092L5.02734 12.4482L5.02832 12.4492L4.66602 12.9883C4.01187 12.5502 3.44867 11.9873 3.01074 11.333L4.09082 10.6104Z" fill="${iconFill}"/>
<path d="M12.7705 11.1875L12.9883 11.333C12.5502 11.9873 11.9873 12.5502 11.333 12.9883L11.1416 12.7021L10.9717 12.4492L10.6104 11.9092C11.1235 11.5657 11.5657 11.1235 11.9092 10.6104L12.7705 11.1875Z" fill="${iconFill}"/>
<path d="M3.38965 7.08105C3.33107 7.37713 3.2998 7.68444 3.2998 8C3.2998 8.31556 3.33107 8.62287 3.38965 8.91895L2.11426 9.16992C2.03946 8.79151 2 8.40036 2 8C2 7.59931 2.03934 7.2078 2.11426 6.8291L3.38965 7.08105Z" fill="${iconFill}"/>
<path d="M13.8848 6.8291C13.9597 7.20786 14 7.59924 14 8C14 8.40042 13.9596 8.79145 13.8848 9.16992L12.6104 8.91895C12.6689 8.62287 12.7002 8.31556 12.7002 8C12.7002 7.68444 12.6689 7.37713 12.6104 7.08105L13.8848 6.8291Z" fill="${iconFill}"/>
<path d="M5.38965 4.09082C4.87655 4.43433 4.43433 4.87655 4.09082 5.38965L3.55078 5.02734L3.01074 4.66602C3.44871 4.01191 4.01191 3.44871 4.66602 3.01074L5.38965 4.09082Z" fill="${iconFill}"/>
<path d="M11.333 3.01074C11.9873 3.44867 12.5502 4.01187 12.9883 4.66602L12.4492 5.02832L12.4482 5.02734L11.9092 5.38965C11.5657 4.87655 11.1235 4.43433 10.6104 4.09082L10.9834 3.53418L11.333 3.01074Z" fill="${iconFill}"/>
<path d="M8 2C8.40036 2 8.79151 2.03946 9.16992 2.11426L8.91895 3.38965C8.62287 3.33107 8.31556 3.2998 8 3.2998C7.68444 3.2998 7.37713 3.33107 7.08105 3.38965L6.8291 2.11426C7.2078 2.03934 7.59931 2 8 2Z" fill="${iconFill}"/>`;
}

export function emptyLivraisonIconSvg(iconFill: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">${emptyLivraisonIconPaths(iconFill)}</svg>`;
}

export function getChartYearMarkerDataUri(year: number, color?: string): string {
  const style = getChartYearStyle(year);
  const resolvedColor =
    color ??
    window
      .getComputedStyle(document.body)
      .getPropertyValue(`--${style.colorToken}`)
      .trim();
  return svgDataUri(style.marker(resolvedColor));
}
