import {
  buildClusterElement,
  buildUnlocatedSiteMarkerElement,
  clusterSizeClass,
  updateClusterElement,
} from './cluster-element';

describe('clusterSizeClass', () => {
  it('maps count ranges to size classes', () => {
    expect(clusterSizeClass(1)).toBe('ipper-cluster--s');
    expect(clusterSizeClass(9)).toBe('ipper-cluster--s');
    expect(clusterSizeClass(10)).toBe('ipper-cluster--m');
    expect(clusterSizeClass(49)).toBe('ipper-cluster--m');
    expect(clusterSizeClass(50)).toBe('ipper-cluster--l');
    expect(clusterSizeClass(99)).toBe('ipper-cluster--l');
    expect(clusterSizeClass(100)).toBe('ipper-cluster--xl');
    expect(clusterSizeClass(999)).toBe('ipper-cluster--xl');
    expect(clusterSizeClass(1000)).toBe('ipper-cluster--xxl');
    expect(clusterSizeClass(50000)).toBe('ipper-cluster--xxl');
  });
});

describe('buildClusterElement', () => {
  it('builds the halo, bubble and count nested structure with the size class', () => {
    const el = buildClusterElement(42, (n) => String(n));

    expect(el.classList.contains('ipper-cluster')).toBe(true);
    expect(el.classList.contains('ipper-cluster--m')).toBe(true);
    expect(el.querySelector('.ipper-cluster__halo')).not.toBeNull();
    expect(
      el.querySelector('.ipper-cluster__bubble .ipper-cluster__count'),
    ).not.toBeNull();
    expect(el.querySelector('.ipper-cluster__count')?.textContent).toBe('42');
  });

  it('formats the count with the provided formatter', () => {
    const fr = new Intl.NumberFormat('fr-FR');
    const el = buildClusterElement(999999, (n) => fr.format(n));

    expect(el.querySelector('.ipper-cluster__count')?.textContent).toBe(
      fr.format(999999),
    );
  });
});

describe('updateClusterElement', () => {
  it('updates the count in place', () => {
    const el = buildClusterElement(3, (n) => String(n));

    updateClusterElement(el, 4, (n) => String(n));

    expect(el.querySelector('.ipper-cluster__count')?.textContent).toBe('4');
  });

  it('replaces the size class instead of stacking it', () => {
    const el = buildClusterElement(3, (n) => String(n));

    updateClusterElement(el, 120, (n) => String(n));

    expect(el.classList.contains('ipper-cluster')).toBe(true);
    expect(el.classList.contains('ipper-cluster--xl')).toBe(true);
    expect(el.classList.contains('ipper-cluster--s')).toBe(false);
  });

  it('keeps the halo, bubble and count structure', () => {
    const el = buildClusterElement(3, (n) => String(n));

    updateClusterElement(el, 12, (n) => String(n));

    expect(el.querySelector('.ipper-cluster__halo')).not.toBeNull();
    expect(
      el.querySelector('.ipper-cluster__bubble .ipper-cluster__count'),
    ).not.toBeNull();
  });
});

describe('buildUnlocatedSiteMarkerElement', () => {
  it('builds the halo and dot structure', () => {
    const el = buildUnlocatedSiteMarkerElement();

    expect(el.classList.contains('ipper-unlocated-site-pin')).toBe(true);
    expect(el.querySelector('.ipper-unlocated-site-pin__halo')).not.toBeNull();
    expect(el.querySelector('.ipper-unlocated-site-pin__dot')).not.toBeNull();
  });

  it('includes site name when provided', () => {
    const el = buildUnlocatedSiteMarkerElement({
      nom: 'STADE FOOT A7',
      label: 'RUE LUIGI AMADIO 31470 Fonsorbes',
    });

    expect(el.getAttribute('title')).toContain('STADE FOOT A7');
    expect(el.querySelector('.ipper-unlocated-site-pin__label')?.textContent).toBe(
      'STADE FOOT A7',
    );
  });
});
