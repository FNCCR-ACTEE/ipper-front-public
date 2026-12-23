import { HttpErrorResponse } from '@angular/common/http';
import {
  enteredYears,
  extractLineErrors,
  isStaleHistoryError,
} from './consommations-eau.utils';

const httpError = (status: number, error: unknown) =>
  new HttpErrorResponse({ status, error });

describe('consommations-eau utils', () => {
  it('keeps the years holding a volume, zero included', () => {
    expect(
      enteredYears([
        { annee: 2024, id: 'a', volume: 0, saisieUserName: null, saisieAt: null },
        { annee: 2025, id: null, volume: null, saisieUserName: null, saisieAt: null },
        { annee: 2026, id: 'b', volume: 12, saisieUserName: null, saisieAt: null },
      ]),
    ).toEqual([2024, 2026]);
  });

  describe('extractLineErrors', () => {
    it('points every refused line at its position and field', () => {
      const error = httpError(422, {
        message: 'Saisie refusée',
        detail: [
          {
            type: 'annee_deja_saisie',
            loc: ['body', 'annees', 2, 'annee'],
            msg: 'L’année 2024 est déjà saisie.',
            input: 2024,
          },
          {
            type: 'greater_than_equal',
            loc: ['body', 'annees', 0, 'volume'],
            msg: 'Input should be greater than or equal to 0',
            input: -1,
          },
          { type: 'missing', loc: ['body', 'pdlId'], msg: 'Field required' },
        ],
      });

      expect(extractLineErrors(error)).toEqual([
        { index: 2, field: 'annee', message: 'L’année 2024 est déjà saisie.' },
        {
          index: 0,
          field: 'volume',
          message: 'Input should be greater than or equal to 0',
        },
      ]);
    });

    it('returns nothing for another error', () => {
      expect(extractLineErrors(httpError(409, { message: 'conflit' }))).toEqual([]);
      expect(extractLineErrors(httpError(422, { message: 'sans détail' }))).toEqual([]);
      expect(extractLineErrors(new Error('réseau'))).toEqual([]);
    });
  });

  it('treats a conflict or a refused entry as a stale history', () => {
    expect(isStaleHistoryError(httpError(409, {}))).toBe(true);
    expect(isStaleHistoryError(httpError(422, {}))).toBe(true);
    expect(isStaleHistoryError(httpError(500, {}))).toBe(false);
  });
});
