import type { SiteFormDistribution } from '@domains/pdls/form/pdl-form.model';
import {
  buildPdlSuccessDescription,
  buildWaterMeterSuccessDescription,
} from './create-pdl.utils';

const site = (siteName: string): SiteFormDistribution => ({
  siteId: siteName,
  siteName,
  percentage: '',
  batiments: [],
});

describe('buildWaterMeterSuccessDescription', () => {
  it('names the single site and its share', () => {
    expect(
      buildWaterMeterSuccessDescription(
        '01234567891548',
        [site('Médiathèque Jean Berlioz')],
        100,
      ),
    ).toBe(
      'Le compteur d’eau 01234567891548 est rattaché à 100 % au site Médiathèque Jean Berlioz. Il apparaît maintenant dans « Points de livraison » et dans l’onglet Consommation du site (sous-onglet Eau).',
    );
  });

  it('formats a decimal share the French way', () => {
    expect(buildWaterMeterSuccessDescription('CPT-1', [site('Mairie')], 50.5)).toContain(
      'est rattaché à 50,5 % au site Mairie.',
    );
  });

  it('counts the sites when the meter is split over several', () => {
    expect(
      buildWaterMeterSuccessDescription('CPT-1', [site('Mairie'), site('École')], 100),
    ).toBe(
      'Le compteur d’eau CPT-1 est rattaché à 2 sites. Il apparaît maintenant dans « Points de livraison » et dans l’onglet Consommation de chaque site (sous-onglet Eau).',
    );
  });
});

describe('buildPdlSuccessDescription', () => {
  it('counts the sites and the distributed share', () => {
    expect(
      buildPdlSuccessDescription(
        '01234567891548',
        [site('Mairie'), site('École'), site('Gymnase')],
        90,
      ),
    ).toBe(
      'Le PDL 01234567891548 est rattaché à 3 sites. 90 % de sa consommation est répartie.',
    );
  });

  it('keeps a single site in the singular', () => {
    expect(buildPdlSuccessDescription('PDL-1', [site('Mairie')], 100)).toBe(
      'Le PDL PDL-1 est rattaché à 1 site. 100 % de sa consommation est répartie.',
    );
  });

  it('formats a decimal share the French way', () => {
    expect(buildPdlSuccessDescription('PDL-1', [site('Mairie')], 50.5)).toContain(
      '50,5 % de sa consommation est répartie.',
    );
  });
});
