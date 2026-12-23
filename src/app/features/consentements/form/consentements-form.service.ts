import { Injectable, signal } from '@angular/core';
import { form, required } from '@angular/forms/signals';
import { ConsentementsFormModel } from '../models/consentements-form.model';

@Injectable()
export class ConsentementsFormService {
  readonly model = signal<ConsentementsFormModel>({
    declareHolder: false,
    authorizeScope: false,
  });

  readonly consentementsForm = form(this.model, (schema) => {
    required(schema.declareHolder);
    required(schema.authorizeScope);
  });
}
