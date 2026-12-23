import { inject, Injectable, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { CreateApiKeyPayload, UpdateApiKeyPayload } from '../cles-api.models';
import {
  API_KEY_PORTEE,
  ApiKeyDuration,
  ApiKeyPortee,
  CreateApiKeyFormModel,
  EMPTY_CREATE_API_KEY_MODEL,
  SelectedOrganisme,
} from './create-api-key.model';
import {
  buildCreateApiKeyPayload,
  buildUpdateApiKeyPayload,
} from './create-api-key.payload';
import { createApiKeyFormSchema } from './create-api-key.schema';

@Injectable()
export class CreateApiKeyFormService {
  private readonly _canComment = inject(AuthenticationStore).canWriteAdministration;

  readonly model = signal<CreateApiKeyFormModel>({ ...EMPTY_CREATE_API_KEY_MODEL });
  readonly canComment = this._canComment;
  readonly form = form(this.model, (path) =>
    createApiKeyFormSchema(path, { canComment: this._canComment }),
  );

  replace(model: CreateApiKeyFormModel): void {
    this.model.set({
      ...model,
      organismes: model.organismes.map((organisme) => ({ ...organisme })),
    });
  }

  setPortee(portee: ApiKeyPortee): void {
    const selectedOnly = portee === API_KEY_PORTEE.SELECTED;
    this.model.update((model) => ({
      ...model,
      portee,
      statistiques: selectedOnly ? false : model.statistiques,
      importSites: selectedOnly ? false : model.importSites,
    }));
  }

  setDuration(duration: ApiKeyDuration): void {
    this.model.update((model) => ({ ...model, duration }));
  }

  addOrganisme(organisme: SelectedOrganisme): void {
    this.model.update((model) => {
      if (model.organismes.some((item) => item.siren === organisme.siren)) {
        return model;
      }
      return { ...model, organismes: [...model.organismes, organisme] };
    });
  }

  removeOrganisme(siren: string): void {
    this.model.update((model) => ({
      ...model,
      organismes: model.organismes.filter((item) => item.siren !== siren),
    }));
  }

  payload(now = new Date()): CreateApiKeyPayload {
    return buildCreateApiKeyPayload(this.model(), {
      now,
      includeComment: this._canComment(),
    });
  }

  updatePayload(): UpdateApiKeyPayload {
    return buildUpdateApiKeyPayload(this.model(), {
      includeComment: this._canComment(),
    });
  }
}
