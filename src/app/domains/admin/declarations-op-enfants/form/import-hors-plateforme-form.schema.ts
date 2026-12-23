import {
  maxLength,
  required,
  validate,
  type SchemaPathTree,
} from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { sirenField } from '@shared/tools/signal-async-validators';
import { fichierSirenValidation } from '@domains/declarations-perimetre/form/fichier-siren.schema';
import {
  COMMENTAIRE_MAX_LENGTH,
  EXPEDITEUR_MAX_LENGTH,
  ImportHorsPlateformeFormModel,
} from './import-hors-plateforme-form.model';

export function importHorsPlateformeFormSchema(
  p: SchemaPathTree<ImportHorsPlateformeFormModel>,
): void {
  required(p.opId, { message: getMessageError('ER_002') });
  sirenField(p.opId);

  // Même contrôle que le back avant lecture : présence, extension, taille.
  fichierSirenValidation(p.files);

  // Le back retire les espaces et refuse un texte vide.
  for (const path of [p.expediteur, p.commentaire]) {
    required(path, { message: getMessageError('ER_002') });
    validate(path, ({ value }) =>
      value() && !value().trim()
        ? { kind: 'blank', message: getMessageError('ER_002') }
        : null,
    );
  }
  maxLength(p.expediteur, EXPEDITEUR_MAX_LENGTH, {
    message: getMessageError('ER_007', { max: EXPEDITEUR_MAX_LENGTH }),
  });
  maxLength(p.commentaire, COMMENTAIRE_MAX_LENGTH, {
    message: getMessageError('ER_007', { max: COMMENTAIRE_MAX_LENGTH }),
  });
}
