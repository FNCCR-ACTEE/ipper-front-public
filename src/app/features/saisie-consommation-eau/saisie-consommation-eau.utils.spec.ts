import { saisieSuccessMessage } from './saisie-consommation-eau.utils';

describe('saisie-consommation-eau utils', () => {
  it('announces the saved years', () => {
    expect(saisieSuccessMessage([2025])).toBe(
      'La consommation 2025 a été ajoutée avec succès.',
    );
    expect(saisieSuccessMessage([2024, 2025])).toBe(
      'Les consommations 2024 et 2025 ont été ajoutées avec succès.',
    );
    expect(saisieSuccessMessage([2023, 2024, 2025])).toBe(
      'Les consommations 2023, 2024 et 2025 ont été ajoutées avec succès.',
    );
  });
});
