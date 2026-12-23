import { describe, expect, it } from 'vitest';
import {
  RESOLUTION_REASON,
  correctionReasonOptions,
  REASON_LABEL,
} from './consommation-reasons';
import { CONSOMMATION_REASON, CONSOMMATION_SOURCE } from './consommations-pdl-types';

describe('correctionReasonOptions', () => {
  it('should list the five replacement reasons in order', () => {
    expect(correctionReasonOptions('Enedis').map((option) => option.label)).toEqual([
      'Valeur Enedis erronée',
      'Compteur défaillant',
      'Compteur remplacé/changé',
      'Écart avec relevé physique',
      "Incohérence avec l'historique",
    ]);
  });

  it('should name the distributor in the first reason', () => {
    expect(correctionReasonOptions('GRDF')[0].label).toBe('Valeur GRDF erronée');
  });

  // Ces valeurs partent telles quelles dans le PATCH : elles sont le contrat avec l'API.
  it('should carry the api enum codes as option values', () => {
    expect(correctionReasonOptions('Enedis').map((option) => option.value)).toEqual([
      'erreur_compteur',
      'compteur_defaillant',
      'compteur_remplace',
      'ecart_releve_physique',
      'incoherence_historique',
    ]);
  });

  it('should keep the two arbitration reasons out of the dropdown', () => {
    const values = correctionReasonOptions('Enedis').map((option) => option.value);

    expect(values).not.toContain(CONSOMMATION_REASON.MANUAL_ENTRY_SELECTED);
    expect(values).not.toContain(CONSOMMATION_REASON.TELEMETRY_SELECTED);
  });
});

describe('REASON_LABEL', () => {
  it('should name the distributor in the telemetered reason', () => {
    const label = REASON_LABEL[CONSOMMATION_REASON.TELEMETRY_SELECTED];

    expect(label('Enedis')).toBe('Télérelevé Enedis retenu');
    expect(label('GRDF')).toBe('Télérelevé GRDF retenu');
  });
});

describe('RESOLUTION_REASON', () => {
  it('should derive the reason from the retained source', () => {
    expect(RESOLUTION_REASON[CONSOMMATION_SOURCE.MANUAL]).toBe(
      'saisie_manuelle_selectionnee',
    );
    expect(RESOLUTION_REASON[CONSOMMATION_SOURCE.API]).toBe('telereleve_selectionne');
  });
});
