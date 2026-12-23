import { Signal } from '@angular/core';
import {
  applyEach,
  required,
  schema,
  validate,
  type SchemaPathTree,
} from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import {
  ConsommationEauSaisieModel,
  ConsommationEauSaisieRow,
} from './consommation-eau-saisie.model';
import { hasFilledVolume, volumeText } from './consommation-eau-saisie.utils';

const VOLUME_PATTERN = /^\d+(\.\d{0,2})?$/;

export interface ConsommationEauSaisieSchemaContext {
  enteredYears: Signal<readonly number[]>;
}

export function consommationEauSaisieSchema(
  path: SchemaPathTree<ConsommationEauSaisieModel>,
  context: ConsommationEauSaisieSchemaContext,
): void {
  const isAlreadyEntered = (annee: number | null) =>
    annee !== null && context.enteredYears().includes(annee);

  validate(path.rows, ({ value }) =>
    hasFilledVolume(value())
      ? null
      : { kind: 'noVolume', message: getMessageError('ER_049') },
  );

  applyEach(
    path.rows,
    schema<ConsommationEauSaisieRow>((row) => {
      required(row.annee, { message: getMessageError('ER_002') });
      validate(row.annee, ({ value, valueOf }) =>
        !valueOf(path.firstEntry) && isAlreadyEntered(value())
          ? { kind: 'alreadyEntered', message: getMessageError('ER_003') }
          : null,
      );

      required(row.volume, {
        message: getMessageError('ER_002'),
        when: ({ valueOf }) => !valueOf(path.firstEntry),
      });
      validate(row.volume, ({ value, valueOf }) => {
        const volume = volumeText(value());
        if (volume === '') {
          return null;
        }
        if (valueOf(path.firstEntry) && isAlreadyEntered(valueOf(row.annee))) {
          return { kind: 'alreadyEntered', message: getMessageError('ER_003') };
        }
        if (Number.isNaN(Number(volume))) {
          return { kind: 'notANumber', message: getMessageError('ER_023') };
        }
        if (Number(volume) < 0) {
          return { kind: 'negative', message: getMessageError('ER_040') };
        }
        return VOLUME_PATTERN.test(volume)
          ? null
          : { kind: 'maxDecimals', message: getMessageError('ER_011') };
      });
    }),
  );
}
