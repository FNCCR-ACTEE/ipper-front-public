import { SchemaPathTree, validate } from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { CreateOpApiKeyFormModel } from './create-op-api-key.model';

export function createOpApiKeyFormSchema(
  path: SchemaPathTree<CreateOpApiKeyFormModel>,
): void {
  validate(path.name, ({ value }) =>
    value().trim().length === 0
      ? { kind: 'required', message: getMessageError('ER_002') }
      : null,
  );

  validate(path.sitesBatiments, ({ valueOf }) => {
    const anySelected =
      valueOf(path.sitesBatiments) ||
      valueOf(path.energiesPdl) ||
      valueOf(path.vehicules) ||
      valueOf(path.eclairagePublic);
    return anySelected
      ? null
      : { kind: 'dataRequired', message: getMessageError('ER_046') };
  });
}
