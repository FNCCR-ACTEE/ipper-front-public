// Paliers (nombre de sites -> classe de taille) ;  Réglables.
const CLUSTER_SIZE_STEPS: readonly (readonly [number, string])[] = [
  [10, 'ipper-cluster--s'],
  [50, 'ipper-cluster--m'],
  [100, 'ipper-cluster--l'],
  [1000, 'ipper-cluster--xl'],
];
const CLUSTER_SIZE_MAX_CLASS = 'ipper-cluster--xxl';

export function clusterSizeClass(count: number): string {
  for (const [threshold, sizeClass] of CLUSTER_SIZE_STEPS) {
    if (count < threshold) {
      return sizeClass;
    }
  }
  return CLUSTER_SIZE_MAX_CLASS;
}

export function buildClusterElement(
  count: number,
  formatCount: (count: number) => string,
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'ipper-cluster';
  el.innerHTML =
    '<span class="ipper-cluster__halo"></span><span class="ipper-cluster__bubble"></span>';

  const countEl = document.createElement('span');
  countEl.className = 'ipper-cluster__count';
  el.querySelector('.ipper-cluster__bubble')?.appendChild(countEl);

  updateClusterElement(el, count, formatCount);
  return el;
}

export function updateClusterElement(
  el: HTMLElement,
  count: number,
  formatCount: (count: number) => string,
): void {
  el.className = `ipper-cluster ${clusterSizeClass(count)}`;
  const countEl = el.querySelector('.ipper-cluster__count');
  if (countEl) {
    countEl.textContent = formatCount(count);
  }
}

export function buildUnlocatedSiteMarkerElement(properties?: {
  nom: string;
  label: string;
}): HTMLElement {
  const el = document.createElement('div');
  el.className = 'ipper-unlocated-site-pin';
  el.setAttribute('aria-hidden', 'true');

  if (properties?.nom) {
    const title = properties.label
      ? `${properties.nom} — ${properties.label}`
      : properties.nom;
    el.setAttribute('title', title);
  }

  el.innerHTML =
    '<span class="ipper-unlocated-site-pin__marker">' +
    '<span class="ipper-unlocated-site-pin__halo"></span>' +
    '<span class="ipper-unlocated-site-pin__dot"></span>' +
    '</span>';

  if (properties?.nom) {
    const label = document.createElement('span');
    label.className = 'ipper-unlocated-site-pin__label';
    label.textContent = properties.nom;
    el.appendChild(label);
  }

  return el;
}
