import { computed, inject, Injectable, signal } from '@angular/core';
import { form, type ValidationError } from '@angular/forms/signals';
import { ConsommationsEauStore } from '../consommations-eau.store';
import { ConsommationsEauSaisie } from '../consommations-eau.models';
import { ConsommationEauLineError } from '../consommations-eau.utils';
import {
  ConsommationEauSaisieModel,
  EMPTY_CONSOMMATION_EAU_SAISIE_MODEL,
} from './consommation-eau-saisie.model';
import { consommationEauSaisieSchema } from './consommation-eau-saisie.schema';
import {
  addRow,
  availableYearCount,
  buildSaisieModel,
  buildSaisiePayload,
  buildYearOptions,
  canAddRow,
  canRemoveRow,
  removeRow,
  savedYears,
} from './consommation-eau-saisie.utils';

@Injectable()
export class ConsommationEauSaisieFormService {
  private readonly _consommationsEauStore = inject(ConsommationsEauStore);
  private readonly _enteredYears = this._consommationsEauStore.enteredYears;
  private readonly _currentYear = signal(new Date().getFullYear());
  private readonly _isReady = signal(false);

  readonly model = signal<ConsommationEauSaisieModel>(
    EMPTY_CONSOMMATION_EAU_SAISIE_MODEL,
  );
  readonly form = form(this.model, (path) =>
    consommationEauSaisieSchema(path, { enteredYears: this._enteredYears }),
  );

  readonly isReady = this._isReady.asReadonly();
  readonly isFirstEntry = computed(() => this.model().firstEntry);
  readonly allYearsEntered = computed(
    () => availableYearCount(this._enteredYears(), this._currentYear()) === 0,
  );
  readonly canAddRow = computed(() =>
    canAddRow(this.model(), this._enteredYears(), this._currentYear()),
  );
  readonly canRemoveRow = computed(() => canRemoveRow(this.model()));
  readonly yearOptions = computed(() => {
    const rows = this.model().rows;
    return rows.map((_, index) =>
      buildYearOptions(this._currentYear(), this._enteredYears(), rows, index),
    );
  });

  markLoading(): void {
    this._isReady.set(false);
  }

  reset(): void {
    this.model.set(buildSaisieModel(this._enteredYears(), this._currentYear()));
    this.form().reset();
    this._isReady.set(true);
  }

  addRow(): void {
    this.model.update((model) =>
      addRow(model, this._enteredYears(), this._currentYear()),
    );
  }

  removeRow(index: number): void {
    this.model.update((model) => removeRow(model, index));
  }

  getPayload(pdlId: string): ConsommationsEauSaisie {
    return buildSaisiePayload(pdlId, this.model());
  }

  savedYears(): number[] {
    return savedYears(this.model());
  }

  toServerErrors(
    errors: readonly ConsommationEauLineError[],
  ): ValidationError.WithFieldTree[] {
    return errors.flatMap(({ index, field, message }) => {
      const row = this.form.rows[index];
      const target = this.isFirstEntry() ? 'volume' : field;
      return row ? [{ kind: 'server', message, fieldTree: row[target] }] : [];
    });
  }
}
