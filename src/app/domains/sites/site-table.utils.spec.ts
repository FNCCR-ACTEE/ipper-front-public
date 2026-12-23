import { NiveauHpe } from '@domains/batiment/batiment.model';
import { BatimentListPerSite } from '@domains/batiment/batiment.model';
import { AdressePrincipale, Site } from '@domains/sites/sites.models';
import {
  buildBatimentRowsBySiteId,
  mapSiteToTableRow,
} from '@domains/sites/site-table.utils';

const adresseBan: AdressePrincipale = {
  cleInteropBan: '69382_1234_00012',
  numero: 12,
  rep: null,
  nomVoie: 'Rue de la Paix',
  codePostal: '69002',
  codeInsee: '69382',
  nomCommune: 'Lyon',
};

const buildSite = (overrides: Partial<Site> = {}): Site =>
  ({
    id: 'site-1',
    nom: 'Site 1',
    opId: 'op-1',
    emprise: { type: 'MultiPolygon', coordinates: [] },
    estIncomplet: false,
    estVerifie: true,
    usagePrincipal: 'autres',
    surfaceTotale: 0,
    surfacesManquantes: 0,
    niveauHpe: NiveauHpe.NonRenseigne,
    parcelles: [],
    pdls: [],
    adressePrincipale: null,
    adresseManuelle: null,
    adresseImport: null,
    estNonLocalise: false,
    parcellesImport: null,
    ...overrides,
  }) as Site;

describe('mapSiteToTableRow', () => {
  it('uses the BAN address and commune when present', () => {
    const row = mapSiteToTableRow(
      buildSite({
        adressePrincipale: adresseBan,
        adresseManuelle: '1 chemin manuel',
        adresseImport: { label: 'Import', codePostal: '75001', nomCommune: 'Paris' },
      }),
      new Set(),
    );

    expect(row.adresse).toBe('12, Rue de la Paix');
    expect(row.commune).toBe('Lyon (69002)');
    expect(row.adresseManquante).toBe(false);
  });

  it('uses the manual address without commune when no BAN address', () => {
    const row = mapSiteToTableRow(
      buildSite({
        adresseManuelle: '1 chemin manuel 06300 Nice',
        adresseImport: { label: 'Import', codePostal: '75001', nomCommune: 'Paris' },
      }),
      new Set(),
    );

    expect(row.adresse).toBe('1 chemin manuel 06300 Nice');
    expect(row.commune).toBeNull();
    expect(row.adresseManquante).toBe(false);
  });

  it('uses the import address when no BAN nor manual address', () => {
    const row = mapSiteToTableRow(
      buildSite({
        adresseImport: { label: '2, Rue B', codePostal: '69002', nomCommune: 'Lyon' },
      }),
      new Set(),
    );

    expect(row.adresse).toBe('2, Rue B');
    expect(row.commune).toBe('Lyon (69002)');
    expect(row.adresseManquante).toBe(false);
  });

  it('flags the address as missing when no address is filled', () => {
    const row = mapSiteToTableRow(buildSite(), new Set());

    expect(row.adresse).toBeNull();
    expect(row.commune).toBeNull();
    expect(row.adresseManquante).toBe(true);
  });

  it('keeps the BAN address for a non-localised site', () => {
    const row = mapSiteToTableRow(
      buildSite({
        estNonLocalise: true,
        adressePrincipale: adresseBan,
        adresseImport: { label: 'Import', codePostal: '75001', nomCommune: 'Paris' },
      }),
      new Set(),
    );

    expect(row.adresse).toBe('12, Rue de la Paix');
    expect(row.commune).toBe('Lyon (69002)');
    expect(row.notLocated).toBe(true);
  });
});

describe('buildBatimentRowsBySiteId', () => {
  const buildBatiments = (
    overrides: Partial<BatimentListPerSite['batiments'][number]>,
  ): BatimentListPerSite => ({
    id: 'site-1',
    batiments: [
      {
        id: 'bat-1',
        nom: 'Bat 1',
        siteId: 'site-1',
        adressePrincipale: null as unknown as AdressePrincipale,
        adresseManuelle: null,
        adresseImport: null,
        anneeConstruction: 2000,
        estChauffeRefroidi: false,
        occupantPrincipal: '',
        estOccupationTotale: false,
        sirenProprietaire: 0,
        raisonSocialeProprietaire: null,
        raisonSocialeOccupant: null,
        rnbs: [],
        surfacePlancher: 100,
        surfaceChauffee: 0,
        usagePrincipal: 'autres',
        ...overrides,
      },
    ],
  });

  it('uses the manual address of a batiment when no BAN address', () => {
    const rows = buildBatimentRowsBySiteId(
      [buildBatiments({ adresseManuelle: '3 allée des Tilleuls' })],
      [buildSite()],
    );

    expect(rows['site-1'][0].adresse).toBe('3 allée des Tilleuls');
    expect(rows['site-1'][0].commune).toBeNull();
    expect(rows['site-1'][0].adresseManquante).toBe(false);
  });

  it('flags the address as missing for a batiment without any address', () => {
    const rows = buildBatimentRowsBySiteId([buildBatiments({})], [buildSite()]);

    expect(rows['site-1'][0].adresse).toBeNull();
    expect(rows['site-1'][0].adresseManquante).toBe(true);
  });
});
