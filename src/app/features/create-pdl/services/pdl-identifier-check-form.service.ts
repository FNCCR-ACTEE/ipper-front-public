import { computed, inject, Injectable, signal } from '@angular/core';
import {
  debounce,
  form,
  required,
  validate,
  type SchemaPathTree,
} from '@angular/forms/signals';
import { OpStore } from '@domains/op/op.store';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { getMessageError } from '@shared/tools/error-messages';
import { pdlIdentifierCheck } from '@shared/tools/signal-async-validators';
import {
  alphanumericWithHyphen,
  PDL_IDENTIFIER_MAX_LENGTH,
  PDL_IDENTIFIER_MIN_LENGTH,
} from '@shared/tools/signal-validators';

interface PdlIdentifierCheckFormModel {
  pdlIdentifier: string;
}

const EMPTY_MODEL: PdlIdentifierCheckFormModel = { pdlIdentifier: '' };

@Injectable()
export class PdlIdentifierCheckFormService {
  private readonly _opStore = inject(OpStore);
  private readonly _formService = inject(PdlSignalFormService);

  public readonly model = signal<PdlIdentifierCheckFormModel>(EMPTY_MODEL);
  public readonly form = form(this.model, (p) => this.buildSchema(p));

  public readonly isCheckingIdentifier = computed(() =>
    this.form.pdlIdentifier().pending(),
  );

  public reset(): void {
    this.model.set(EMPTY_MODEL);
  }

  private buildSchema(p: SchemaPathTree<PdlIdentifierCheckFormModel>): void {
    required(p.pdlIdentifier, { message: getMessageError('ER_002') });
    alphanumericWithHyphen(p.pdlIdentifier);
    validate(p.pdlIdentifier, ({ value }) => {
      const val = value();
      if (!val) return null;
      if (val.length < PDL_IDENTIFIER_MIN_LENGTH) {
        return {
          kind: 'minLength',
          message: getMessageError('ER_006', { min: PDL_IDENTIFIER_MIN_LENGTH }),
        };
      }
      if (val.length > PDL_IDENTIFIER_MAX_LENGTH) {
        return {
          kind: 'maxLength',
          message: getMessageError('ER_007', { max: PDL_IDENTIFIER_MAX_LENGTH }),
        };
      }
      return null;
    });

    debounce(p.pdlIdentifier, 300);
    pdlIdentifierCheck(p.pdlIdentifier, ({ state }) => {
      const op = this._opStore.selectedOpId();
      const type = this._formService.model().typeEnergie;
      if (!op || !type || !state.dirty()) return undefined;
      return { opId: op, typeEnergie: type };
    });
  }
}
