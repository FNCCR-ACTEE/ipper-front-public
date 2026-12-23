import { maxLength, required, type SchemaPath } from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { forbiddenSpecialChars } from '@shared/tools/signal-validators';

export const SITE_NOM_MAX_LENGTH = 50;

export function applySiteNomRules(nomPath: SchemaPath<string>): void {
  required(nomPath, { message: getMessageError('ER_002') });
  maxLength(nomPath, SITE_NOM_MAX_LENGTH, {
    message: getMessageError('ER_007', { max: SITE_NOM_MAX_LENGTH }),
  });
  forbiddenSpecialChars(nomPath);
}
