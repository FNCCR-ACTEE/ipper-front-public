import type { Batiment } from '@domains/batiment/batiment.model';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import type { AdressePrincipale } from '@domains/sites/sites.models';
import type { SiteTableRow } from '@features/site-table/site-table.model';
import { Usage } from '@shared/tools/usages.utils';
import {
  adresseSuggestionSource,
  buildEditRows,
  haveSameIds,
  indexBatimentsById,
  toCellPayload,
} from './site-table-edit.utils';

const buildRow = (id: string, overrides: Partial<SiteTableRow> = {}): SiteTableRow => ({
  op: 'op-1',
  id,
  nom: id,
  commune: 'Allonnes',
  adresse: '45 avenue des Champs',
  adresseManquante: false,
  notLocated: false,
  usage: 'MAIRIE',
  niveauHpe: NiveauHpe.NonRenseigne,
  surface: 400,
  consommation: null,
  isExpanded: true,
  isSubRow: false,
  ...overrides,
});

const buildBatiment = (id: string, overrides: Partial<Batiment> = {}): Batiment => ({
  id,
  siteId: 'site-1',
  nom: id,
  anneeConstruction: 1984,
  estChauffeRefroidi: true,
  occupantPrincipal: '',
  estOccupationTotale: true,
  sirenProprietaire: 219400801,
  raisonSocialeProprietaire: 'Commune de Vincennes',
  sirenOccupant: 219400802,
  raisonSocialeOccupant: null,
  rnbs: [],
  surfacePlancher: 400,
  surfaceChauffee: 280,
  usagePrincipal: 'MAIRIE' as Usage,
  adressePrincipale: { cleInteropBan: '1' } as AdressePrincipale,
  adresseManuelle: null,
  adresseImport: null,
  ...overrides,
});

describe('indexBatimentsById', () => {
  it('indexes the batiments of every site by their id', () => {
    const bat1 = buildBatiment('bat-1');
    const bat2 = buildBatiment('bat-2', { siteId: 'site-2' });

    expect(
      indexBatimentsById([
        { id: 'site-1', batiments: [bat1] },
        { id: 'site-2', batiments: [bat2] },
      ]),
    ).toEqual({ 'bat-1': bat1, 'bat-2': bat2 });
  });
});

describe('buildEditRows', () => {
  it('leaves the batiment fields empty on a site row', () => {
    const [row] = buildEditRows([buildRow('site-1')], {});

    expect(row).toEqual({
      ...buildRow('site-1'),
      estChauffeRefroidi: null,
      surfaceChauffee: null,
      sirenProprietaire: null,
      raisonSocialeProprietaire: null,
      sirenOccupant: null,
      raisonSocialeOccupant: null,
      anneeConstruction: null,
      adresseSelection: null,
      adresseImportLabel: null,
      adresseCourante: null,
    });
  });

  it('fills a sub-row from its batiment', () => {
    const subRow = buildRow('bat-1', { isSubRow: true, siteId: 'site-1' });

    const [row] = buildEditRows([subRow], { 'bat-1': buildBatiment('bat-1') });

    expect(row).toEqual({
      ...subRow,
      estChauffeRefroidi: true,
      surfaceChauffee: 280,
      sirenProprietaire: '219400801',
      raisonSocialeProprietaire: 'Commune de Vincennes',
      sirenOccupant: '219400802',
      raisonSocialeOccupant: null,
      anneeConstruction: 1984,
      adresseSelection: { source: 'suggeree', valeur: '1' },
      adresseImportLabel: null,
      adresseCourante: { cleInteropBan: '1' },
    });
  });

  it('maps a missing SIREN and an unknown construction year to null', () => {
    const subRow = buildRow('bat-1', { isSubRow: true });
    const batiment = buildBatiment('bat-1', {
      sirenProprietaire: 0,
      sirenOccupant: undefined,
      anneeConstruction: 0,
    });

    const [row] = buildEditRows([subRow], { 'bat-1': batiment });

    expect(row.sirenProprietaire).toBeNull();
    expect(row.sirenOccupant).toBeNull();
    expect(row.anneeConstruction).toBeNull();
  });

  it('keeps a zero heated surface', () => {
    const subRow = buildRow('bat-1', { isSubRow: true });
    const batiment = buildBatiment('bat-1', {
      estChauffeRefroidi: false,
      surfaceChauffee: 0,
    });

    const [row] = buildEditRows([subRow], { 'bat-1': batiment });

    expect(row.estChauffeRefroidi).toBe(false);
    expect(row.surfaceChauffee).toBe(0);
  });

  it('leaves the batiment fields empty when the batiment is not indexed', () => {
    const [row] = buildEditRows([buildRow('bat-1', { isSubRow: true })], {});

    expect(row.estChauffeRefroidi).toBeNull();
    expect(row.sirenProprietaire).toBeNull();
  });

  it('keeps the row order', () => {
    const rows = [
      buildRow('site-1'),
      buildRow('bat-1', { isSubRow: true }),
      buildRow('site-2'),
    ];

    expect(buildEditRows(rows, {}).map((row) => row.id)).toEqual([
      'site-1',
      'bat-1',
      'site-2',
    ]);
  });
});

describe('toCellPayload', () => {
  it('sends the edited field only', () => {
    expect(toCellPayload({ rowId: 'bat-1', field: 'usagePrincipal' }, 'mairie')).toEqual({
      id: 'bat-1',
      usagePrincipal: 'mairie',
    });
    expect(toCellPayload({ rowId: 'bat-1', field: 'estChauffeRefroidi' }, true)).toEqual({
      id: 'bat-1',
      estChauffeRefroidi: true,
    });
  });

  it('resets the heated surface of a batiment that is neither heated nor cooled', () => {
    expect(toCellPayload({ rowId: 'bat-1', field: 'estChauffeRefroidi' }, false)).toEqual(
      {
        id: 'bat-1',
        estChauffeRefroidi: false,
        surfaceChauffee: 0,
      },
    );
  });

  it('sends the HPE level as the hpe data of the fiche, without details', () => {
    expect(toCellPayload({ rowId: 'bat-1', field: 'niveauHpe' }, 'atteint')).toEqual({
      id: 'bat-1',
      hpe: { niveauHpe: 'atteint', dateAtteinteHpe: null },
    });
    expect(toCellPayload({ rowId: 'bat-1', field: 'niveauHpe' }, 'en_cours')).toEqual({
      id: 'bat-1',
      hpe: {
        niveauHpe: 'en_cours',
        referenceAudit: null,
        dateRealisationAudit: null,
        dateEnvisageeAtteinteHpe: null,
      },
    });
    expect(toCellPayload({ rowId: 'bat-1', field: 'niveauHpe' }, 'non_atteint')).toEqual({
      id: 'bat-1',
      hpe: { niveauHpe: 'non_atteint' },
    });
  });

  it('sends a numeric cell as a number', () => {
    expect(toCellPayload({ rowId: 'bat-1', field: 'surfacePlancher' }, '1250')).toEqual({
      id: 'bat-1',
      surfacePlancher: 1250,
    });
  });

  it('sends an empty year or heated surface as null', () => {
    expect(toCellPayload({ rowId: 'bat-1', field: 'anneeConstruction' }, '')).toEqual({
      id: 'bat-1',
      anneeConstruction: null,
    });
    expect(toCellPayload({ rowId: 'bat-1', field: 'surfaceChauffee' }, '')).toEqual({
      id: 'bat-1',
      surfaceChauffee: null,
    });
  });

  it('sends a zero heated surface as zero', () => {
    expect(toCellPayload({ rowId: 'bat-1', field: 'surfaceChauffee' }, '0')).toEqual({
      id: 'bat-1',
      surfaceChauffee: 0,
    });
  });

  it('sends a SIREN without spaces', () => {
    expect(
      toCellPayload({ rowId: 'bat-1', field: 'sirenProprietaire' }, '219 400 801'),
    ).toEqual({ id: 'bat-1', sirenProprietaire: '219400801' });
  });

  it('sends an empty SIREN as null', () => {
    expect(toCellPayload({ rowId: 'bat-1', field: 'sirenOccupant' }, '')).toEqual({
      id: 'bat-1',
      sirenOccupant: null,
    });
  });

  it('sends a chosen suggestion as a BAN id and clears the manual address', () => {
    expect(
      toCellPayload(
        { rowId: 'site-1', field: 'adresse' },
        { source: 'suggeree', valeur: 'ban-1' },
      ),
    ).toEqual({
      id: 'site-1',
      adressePrincipale: 'ban-1',
      adresseManuelle: null,
    });
  });

  it('sends a manual address, including a reselected import, as adresse manuelle', () => {
    expect(
      toCellPayload(
        { rowId: 'bat-1', field: 'adresse' },
        { source: 'manuelle', valeur: '1 chemin import' },
      ),
    ).toEqual({
      id: 'bat-1',
      adressePrincipale: null,
      adresseManuelle: '1 chemin import',
    });
  });
});

describe('adresseSuggestionSource', () => {
  const batiment = buildBatiment('bat-1', { rnbs: [{ rnbId: 'rnb-bat' }] });

  it('uses the site parcels and the RNB of its buildings', () => {
    expect(
      adresseSuggestionSource(
        'site-1',
        { 'site-1': { parcelles: [{ referenceCadastrale: 'parcelle-1' }] } },
        {},
        [{ id: 'site-1', batiments: [batiment] }],
      ),
    ).toEqual({
      references: ['parcelle-1'],
      rnbIds: ['rnb-bat'],
    });
  });

  it('uses only the building RNB', () => {
    expect(
      adresseSuggestionSource(
        'bat-1',
        { 'site-1': { parcelles: [{ referenceCadastrale: 'parcelle-1' }] } },
        { 'bat-1': batiment },
        [{ id: 'site-1', batiments: [batiment] }],
      ),
    ).toEqual({ references: [], rnbIds: ['rnb-bat'] });
  });
});

describe('haveSameIds', () => {
  it('should compare the ids regardless of their order', () => {
    expect(haveSameIds(new Set(['a', 'b']), new Set(['b', 'a']))).toBe(true);
    expect(haveSameIds(new Set(['a']), new Set(['a', 'b']))).toBe(false);
    expect(haveSameIds(new Set(['a', 'b']), new Set(['a', 'c']))).toBe(false);
  });
});
