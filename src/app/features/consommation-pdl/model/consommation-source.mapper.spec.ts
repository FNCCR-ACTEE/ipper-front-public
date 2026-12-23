import { describe, expect, it } from 'vitest';
import {
  CONSOMMATION_STATUS,
  ConsommationReason,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { consommationResponseMock } from '@domains/consommations-pdl/consommations-pdl.mock';
import {
  buildConsommationMensuelleRow,
  ConsommationRowContext,
} from './consommation-source.mapper';

const CONTEXT: ConsommationRowContext = {
  unit: 'kWh',
  isConnectedDistributor: true,
  connectedDistributorLabel: 'Enedis',
  canWrite: true,
  canDelete: true,
};

const build = (
  overrides: Parameters<typeof consommationResponseMock>[0] = {},
  context: ConsommationRowContext = CONTEXT,
) =>
  buildConsommationMensuelleRow(
    { kind: 'consommation', item: consommationResponseMock(overrides) },
    context,
  );

const buildEnAttente = (
  period = { annee: 2024, mois: 3 },
  context: ConsommationRowContext = CONTEXT,
) => buildConsommationMensuelleRow({ kind: 'enAttente', period }, context);

describe('buildConsommationMensuelleRow', () => {
  describe('api status', () => {
    const apiOnly = {
      statut: CONSOMMATION_STATUS.API,
      consommation: null,
      consommationApi: 3450,
      apiUpdatedAt: '2025-03-12T04:00:00Z',
    } as const;

    it('should show the telemetered value alone, with no secondary line', () => {
      const row = build(apiOnly);

      expect(row.values).toEqual([
        { label: null, value: 3450, unit: 'kWh', style: 'retenue', srPrefix: null },
      ]);
    });

    it('should tag the row with the distributor name and its tooltip', () => {
      const row = build(apiOnly);

      expect(row.source).toEqual({
        label: 'Enedis',
        tooltip: 'Valeur télérelevée transmise par Enedis.',
        badgeColor: 'var(--signal-success-alpha-20)',
        icon: 'remote',
      });
    });

    it('should detail the telemetering date', () => {
      expect(build(apiOnly).details).toEqual([
        { text: 'Télérelevé · 12/03/2025', italic: false },
      ]);
    });

    it('should strike the manual value when it was discarded by an arbitration', () => {
      const row = build({
        ...apiOnly,
        consommation: 3450,
        motif: 'saisie_manuelle_selectionnee',
        selectionUserName: 'A. Kostanov',
        selectionAt: '2026-05-08T09:00:00Z',
      });

      expect(row.values).toEqual([
        {
          label: null,
          value: 3450,
          unit: 'kWh',
          style: 'retenue',
          srPrefix: 'Valeur retenue : ',
        },
        {
          label: 'Saisie manuelle',
          value: 3450,
          unit: 'kWh',
          style: 'ecartee',
          srPrefix: 'Valeur écartée : ',
        },
      ]);
      expect(row.details).toEqual([
        { text: 'Sélectionné par A. Kostanov · 08/05/2026', italic: false },
        { text: 'Motif : Saisie manuelle sélectionnée', italic: true },
      ]);
    });

    it('should spell out the reason once a conflict was arbitrated for the distributor', () => {
      const row = build({
        ...apiOnly,
        consommation: 6430,
        consommationApi: 6500,
        motif: 'telereleve_selectionne',
        selectionUserName: 'A. Kostanov',
        selectionAt: '2026-05-08T09:00:00Z',
      });

      expect(row.source.label).toBe('Enedis');
      expect(row.values.map((line) => [line.value, line.style])).toEqual([
        [6500, 'retenue'],
        [6430, 'ecartee'],
      ]);
      expect(row.details).toEqual([
        { text: 'Sélectionné par A. Kostanov · 08/05/2026', italic: false },
        { text: 'Motif : Télérelevé Enedis retenu', italic: true },
      ]);
    });
  });

  describe('conflict status', () => {
    const conflit = {
      statut: CONSOMMATION_STATUS.CONFLICT,
      consommation: 6430,
      consommationApi: 6500,
      saisieUserName: 'A. Kostanov',
      conflit: { valeurManuelle: 6430, valeurApi: 6500 },
    } as const;

    it('should show both values, neither struck through', () => {
      const row = build(conflit);

      expect(row.values.map((line) => line.style)).toEqual([
        'concurrente',
        'concurrente',
      ]);
      expect(row.values[0]).toMatchObject({ label: null, value: 6430 });
      expect(row.values[1]).toMatchObject({ label: 'Enedis', value: 6500 });
    });

    it('should state that no value is retained and compare both values', () => {
      expect(build(conflit).details).toEqual([
        { text: 'Aucune valeur retenue', italic: false },
        { text: '6 500 kWh Enedis vs 6 430 kWh par A. Kostanov', italic: true },
      ]);
    });

    it('should flag the row so the template can highlight it', () => {
      expect(build(conflit).isConflict).toBe(true);
      expect(build({ statut: CONSOMMATION_STATUS.MANUAL }).isConflict).toBe(false);
    });

    it('should tag the row as a conflict', () => {
      expect(build(conflit).source).toMatchObject({
        label: 'Conflit',
        badgeColor: 'var(--signal-warning-75)',
        icon: 'warning-round',
      });
    });
  });

  describe('manual status', () => {
    const manuelle = {
      statut: CONSOMMATION_STATUS.MANUAL,
      consommation: 4660,
      saisieUserName: 'A. Kostanov',
      saisieAt: '2026-05-08T09:00:00Z',
    } as const;

    it('should show the entered value and spell out the missing telemetering', () => {
      const row = build(manuelle);

      expect(row.values).toEqual([
        { label: null, value: 4660, unit: 'kWh', style: 'retenue', srPrefix: null },
        { label: 'Enedis', value: null, unit: 'kWh', style: 'absente', srPrefix: null },
      ]);
    });

    it('should explain the missing telemetering in the tooltip', () => {
      expect(build(manuelle).source.tooltip).toBe(
        "Valeur entrée manuellement, en l'absence de donnée Enedis.",
      );
    });

    it('should show the entered value alone and drop the tooltip on a pdl without a connected distributor', () => {
      const row = build(manuelle, {
        ...CONTEXT,
        isConnectedDistributor: false,
        connectedDistributorLabel: '',
      });

      expect(row.values).toEqual([
        { label: null, value: 4660, unit: 'kWh', style: 'retenue', srPrefix: null },
      ]);
      expect(row.source.tooltip).toBeNull();
      expect(row.source.label).toBe('Saisie manuelle');
    });

    it('should detail who entered the value and when', () => {
      expect(build(manuelle).details).toEqual([
        { text: 'Saisi par A. Kostanov · 08/05/2026', italic: false },
      ]);
    });

    it('should append the motif when one is set', () => {
      const row = build({ ...manuelle, motif: 'erreur_compteur' });

      expect(row.details[1]).toEqual({
        text: 'Motif : Valeur Enedis erronée',
        italic: true,
      });
    });

    it('should label a motif that carries no distributor name', () => {
      const row = build({ ...manuelle, motif: 'compteur_defaillant' });

      expect(row.details[1]).toEqual({
        text: 'Motif : Compteur défaillant',
        italic: true,
      });
    });

    // Motifs enregistres avant que l'enum du back ne porte les quatre motifs metier :
    // leur libelle vit dans `motifPrecision`, on continue de les restituer.
    it('should use the free-text precision for the "autre" motif', () => {
      const row = build({
        ...manuelle,
        motif: 'autre',
        motifPrecision: 'Relevé physique du 12/04',
      });

      expect(row.details[1]).toEqual({
        text: 'Motif : Relevé physique du 12/04',
        italic: true,
      });
    });

    it('should fall back to the raw code for a motif the front does not know yet', () => {
      // Hors du type `ConsommationReason` : on simule un motif ajoute cote back avant
      // que le front ne le connaisse.
      const row = build({
        ...manuelle,
        motif: 'motif_a_venir' as ConsommationReason,
      });

      expect(row.details[1]).toEqual({ text: 'Motif : motif_a_venir', italic: true });
    });
  });

  describe('periode en attente', () => {
    it('should leave both cells empty so the template renders a dash', () => {
      const row = buildEnAttente();

      expect(row.values).toEqual([]);
      expect(row.details).toEqual([]);
    });

    it('should carry no entity since the period does not exist in database', () => {
      expect(buildEnAttente().entity).toBeNull();
    });

    it('should expose the period so the manual entry can target it', () => {
      const row = buildEnAttente({ annee: 2025, mois: 11 });

      expect(row.annee).toBe(2025);
      expect(row.mois).toBe(11);
      expect(row.moisLabel).toBe('Novembre');
    });

    it('should tag the row as awaiting the distributor', () => {
      expect(buildEnAttente().source).toEqual({
        label: 'En attente Enedis',
        tooltip: 'Aucune donnée Enedis reçue pour cette période.',
        badgeColor: 'var(--neutral-alpha-10)',
        icon: 'refresh',
      });
    });

    it('should offer the manual entry as the only action', () => {
      expect(buildEnAttente().actions.map((action) => action.label)).toEqual([
        'Saisir une valeur manuelle',
      ]);
    });
  });

  describe('manual correction status', () => {
    const correction = {
      statut: CONSOMMATION_STATUS.MANUAL_CORRECTION,
      consommation: 2430,
      consommationApi: 5100,
      motif: 'saisie_manuelle_selectionnee',
      selectionUserName: 'A. Kostanov',
      selectionAt: '2026-05-08T09:00:00Z',
    } as const;

    it('should show the retained value first and strike the original one', () => {
      expect(build(correction).values).toEqual([
        {
          label: null,
          value: 2430,
          unit: 'kWh',
          style: 'retenue',
          srPrefix: 'Valeur retenue : ',
        },
        {
          label: 'Enedis',
          value: 5100,
          unit: 'kWh',
          style: 'ecartee',
          srPrefix: 'Valeur écartée : ',
        },
      ]);
    });

    it('should detail the correction and its motif', () => {
      expect(build(correction).details).toEqual([
        { text: 'Corrigé par A. Kostanov · 08/05/2026', italic: false },
        { text: 'Motif : Saisie manuelle sélectionnée', italic: true },
      ]);
    });

    it('should tag the row as a manual correction', () => {
      expect(build(correction).source).toMatchObject({
        label: 'Correction manuelle',
        badgeColor: 'var(--surface-background-light-main)',
        icon: 'keyboard',
      });
    });
  });

  describe('connected distributor wording', () => {
    const GRDF_CONTEXT: ConsommationRowContext = {
      ...CONTEXT,
      connectedDistributorLabel: 'GRDF',
    };

    it('should say GRDF everywhere the distributor is named', () => {
      const row = build(
        {
          statut: CONSOMMATION_STATUS.MANUAL_CORRECTION,
          consommation: 2430,
          consommationApi: 5100,
          motif: 'erreur_compteur',
        },
        GRDF_CONTEXT,
      );

      expect(row.source.tooltip).toBe('Valeur GRDF corrigée manuellement par un membre.');
      expect(row.values[1].label).toBe('GRDF');
      expect(row.details.at(-1)).toEqual({
        text: 'Motif : Valeur GRDF erronée',
        italic: true,
      });
    });

    it('should name GRDF on a pending period', () => {
      expect(buildEnAttente({ annee: 2024, mois: 3 }, GRDF_CONTEXT).source.label).toBe(
        'En attente GRDF',
      );
    });

    it('should name GRDF on telemetered, conflicting and manual rows', () => {
      expect(
        build({ statut: CONSOMMATION_STATUS.API, consommationApi: 5100 }, GRDF_CONTEXT)
          .source.label,
      ).toBe('GRDF');
      expect(
        build(
          {
            statut: CONSOMMATION_STATUS.CONFLICT,
            conflit: { valeurManuelle: 2430, valeurApi: 5100 },
          },
          GRDF_CONTEXT,
        ).values[1].label,
      ).toBe('GRDF');
      expect(
        build({ statut: CONSOMMATION_STATUS.MANUAL }, GRDF_CONTEXT).source.tooltip,
      ).toBe("Valeur entrée manuellement, en l'absence de donnée GRDF.");
    });
  });

  describe('missing traceability', () => {
    it('should drop the author segment when the API sends no user name', () => {
      const row = build({
        statut: CONSOMMATION_STATUS.MANUAL,
        saisieUserName: null,
        saisieAt: '2026-05-08T09:00:00Z',
      });

      expect(row.details).toEqual([{ text: 'Saisi le 08/05/2026', italic: false }]);
    });

    it('should render no detail line at all when neither author nor date is known', () => {
      const row = build({ statut: CONSOMMATION_STATUS.MANUAL });

      expect(row.details).toEqual([]);
    });

    it('should omit the date when apiUpdatedAt is missing', () => {
      const row = build({
        statut: CONSOMMATION_STATUS.API,
        consommation: null,
        consommationApi: 3450,
        apiUpdatedAt: null,
      });

      expect(row.details).toEqual([{ text: 'Télérelevé', italic: false }]);
    });
  });

  describe('accessibility data', () => {
    it('should carry a discriminating accessible name for each row action', () => {
      const row = build({ annee: 2025, mois: 11 });

      expect(row.resolveAriaLabel).toBe('Résoudre le conflit de Novembre 2025');
      expect(row.actionsAriaLabel).toBe('Actions sur la consommation de Novembre 2025');
    });

    it('should not prefix a single-value cell, the strike-through being what needs qualifying', () => {
      const row = build({
        statut: CONSOMMATION_STATUS.API,
        consommation: null,
        consommationApi: 3450,
      });

      expect(row.values[0].srPrefix).toBeNull();
    });
  });
});
