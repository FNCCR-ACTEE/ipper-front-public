import { Injectable, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import {
  CreateOpApiKeyFormModel,
  EMPTY_CREATE_OP_API_KEY_MODEL,
  OpApiKeyDuration,
} from './create-op-api-key.model';
import { createOpApiKeyFormSchema } from './create-op-api-key.schema';

@Injectable()
export class CreateOpApiKeyFormService {
  readonly model = signal<CreateOpApiKeyFormModel>({ ...EMPTY_CREATE_OP_API_KEY_MODEL });
  readonly form = form(this.model, (path) => createOpApiKeyFormSchema(path));

  setDuration(duration: OpApiKeyDuration): void {
    this.model.update((model) => ({ ...model, duration }));
  }

  replace(model: CreateOpApiKeyFormModel): void {
    this.model.set({ ...model });
  }
}
