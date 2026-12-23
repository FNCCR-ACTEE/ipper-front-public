import { validate, type SchemaPathTree } from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import {
  DECLARATION_FICHIER_EXTENSIONS,
  DECLARATION_FICHIER_MAX_LABEL,
  DECLARATION_FICHIER_MAX_OCTETS,
} from '../declarations-perimetre.models';

export function hasAcceptedExtension(fileName: string): boolean {
  const name = fileName.toLowerCase();
  return DECLARATION_FICHIER_EXTENSIONS.some((extension) => name.endsWith(extension));
}

export function fichierSirenValidation(path: SchemaPathTree<File[]>): void {
  validate(path, ({ value }) => {
    const file = value()[0];
    if (!file) {
      return { kind: 'required', message: getMessageError('ER_002') };
    }
    if (!hasAcceptedExtension(file.name)) {
      return {
        kind: 'fileFormat',
        message: getMessageError('ER_041', {
          formats: DECLARATION_FICHIER_EXTENSIONS.join(', '),
        }),
      };
    }
    if (file.size > DECLARATION_FICHIER_MAX_OCTETS) {
      return {
        kind: 'fileSize',
        message: getMessageError('ER_042', { max: DECLARATION_FICHIER_MAX_LABEL }),
      };
    }
    return null;
  });
}
