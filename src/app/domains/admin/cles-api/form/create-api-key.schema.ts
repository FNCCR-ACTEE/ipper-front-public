import { Signal } from '@angular/core';
import {
  disabled,
  hidden,
  required,
  validate,
  SchemaPathTree,
} from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { API_KEY_PORTEE, CreateApiKeyFormModel } from './create-api-key.model';

export interface CreateApiKeyFormSchemaContext {
  canComment: Signal<boolean>;
}

export function createApiKeyFormSchema(
  path: SchemaPathTree<CreateApiKeyFormModel>,
  context: CreateApiKeyFormSchemaContext,
): void {
  required(path.name, { message: getMessageError('ER_002') });
  validate(path.name, ({ value }) =>
    value().trim().length === 0
      ? { kind: 'required', message: getMessageError('ER_002') }
      : null,
  );

  hidden(path.comment, () => !context.canComment());

  disabled(
    path.statistiques,
    ({ valueOf }) => valueOf(path.portee) === API_KEY_PORTEE.SELECTED,
  );
  disabled(
    path.importSites,
    ({ valueOf }) => valueOf(path.portee) === API_KEY_PORTEE.SELECTED,
  );

  validate(path.sitesBatiments, ({ valueOf }) => {
    const coversAll = valueOf(path.portee) === API_KEY_PORTEE.ALL;
    const anySelected =
      valueOf(path.sitesBatiments) ||
      valueOf(path.energiesPdl) ||
      valueOf(path.vehicules) ||
      valueOf(path.eclairagePublic) ||
      (coversAll && (valueOf(path.statistiques) || valueOf(path.importSites)));
    return anySelected
      ? null
      : { kind: 'dataRequired', message: 'Cochez au moins un type de données.' };
  });

  validate(path.organismes, ({ value, valueOf }) => {
    if (valueOf(path.portee) !== API_KEY_PORTEE.SELECTED) {
      return null;
    }
    return value().length > 0
      ? null
      : {
          kind: 'organismesRequired',
          message: 'Sélectionnez au moins un organisme public.',
        };
  });
}
