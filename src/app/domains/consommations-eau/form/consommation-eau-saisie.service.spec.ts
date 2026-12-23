import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { getMessageError } from '@shared/tools/error-messages';
import { ConsommationsEauStore } from '../consommations-eau.store';
import { ConsommationEauSaisieFormService } from './consommation-eau-saisie.service';

describe('ConsommationEauSaisieFormService', () => {
  const enteredYears = signal<number[]>([]);
  const currentYear = new Date().getFullYear();

  const setup = () => {
    enteredYears.set([]);
    TestBed.configureTestingModule({
      providers: [
        ConsommationEauSaisieFormService,
        {
          provide: ConsommationsEauStore,
          useValue: { enteredYears },
        },
      ],
    });
    return TestBed.inject(ConsommationEauSaisieFormService);
  };

  it('is ready once the rows are built from the history', () => {
    const service = setup();
    service.markLoading();
    expect(service.isReady()).toBe(false);

    enteredYears.set([currentYear]);
    service.reset();

    expect(service.isReady()).toBe(true);
    expect(service.isFirstEntry()).toBe(false);
    expect(service.model().rows).toMatchObject([{ annee: currentYear - 1, volume: '' }]);
  });

  describe('on a first entry', () => {
    it('stays invalid until a volume is entered, empty years being allowed', () => {
      const service = setup();
      service.reset();

      expect(service.model().rows).toHaveLength(5);
      expect(service.form().invalid()).toBe(true);
      expect(service.form.rows().errors()[0].message).toBe(getMessageError('ER_049'));

      service.form.rows[1].volume().value.set('1250');

      expect(service.form().valid()).toBe(true);
      expect(service.getPayload('pdl-1').annees[1]).toEqual({
        annee: currentYear - 1,
        volume: 1250,
      });
    });

    it('accepts a volume ending with its decimal separator', () => {
      const service = setup();
      service.reset();

      service.form.rows[0].volume().value.set('12,');

      expect(service.form().valid()).toBe(true);
      expect(service.getPayload('pdl-1').annees[0].volume).toBe(12);
    });

    it('refuses a negative volume or more than two decimals', () => {
      const service = setup();
      service.reset();
      const volume = service.form.rows[0].volume;

      volume().value.set('-3');
      expect(volume().errors()[0].message).toBe(getMessageError('ER_040'));

      volume().value.set('12.345');
      expect(volume().errors()[0].message).toBe(getMessageError('ER_011'));

      volume().value.set('0');
      expect(volume().errors()).toEqual([]);
    });
  });

  describe('with a history', () => {
    it('requires the year and the volume of every row', () => {
      const service = setup();
      enteredYears.set([currentYear]);
      service.reset();
      service.addRow();
      service.form.rows[1].annee().value.set(null);

      expect(service.form.rows[0].volume().errors()[0].message).toBe(
        getMessageError('ER_002'),
      );
      expect(service.form.rows[1].annee().errors()[0].message).toBe(
        getMessageError('ER_002'),
      );
    });

    it('refuses a year already entered', () => {
      const service = setup();
      enteredYears.set([currentYear]);
      service.reset();
      service.form.rows[0].annee().value.set(currentYear);

      expect(service.form.rows[0].annee().errors()[0].message).toBe(
        getMessageError('ER_003'),
      );
    });

    it('removes a row and exposes the year options of each row', () => {
      const service = setup();
      enteredYears.set([currentYear]);
      service.reset();
      service.addRow();

      expect(service.yearOptions()).toHaveLength(2);
      expect(service.canRemoveRow()).toBe(true);

      service.removeRow(0);

      expect(service.model().rows).toMatchObject([
        { annee: currentYear - 2, volume: '' },
      ]);
      expect(service.canRemoveRow()).toBe(false);
    });
  });

  it('points the errors of the API at the rows they concern', () => {
    const service = setup();
    service.reset();

    const errors = service.toServerErrors([
      { index: 1, field: 'annee', message: 'déjà saisie' },
      { index: 9, field: 'volume', message: 'ligne absente' },
    ]);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ kind: 'server', message: 'déjà saisie' });
    expect(errors[0].fieldTree).toBe(service.form.rows[1].volume);
  });
});
