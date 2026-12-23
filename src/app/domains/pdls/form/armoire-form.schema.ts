import { maxLength, type SchemaPathTree } from '@angular/forms/signals';
import { ARMOIRE_NOM_MAX_LENGTH } from '@domains/pdls/models/armoire-eclairage.model';
import { getMessageError } from '@shared/tools/error-messages';
import { forbiddenSpecialChars } from '@shared/tools/signal-validators';
import { ArmoireFormModel } from './armoire-form.model';

export function armoireFormSchema(armoire: SchemaPathTree<ArmoireFormModel>): void {
  forbiddenSpecialChars(armoire.nom);
  maxLength(armoire.nom, ARMOIRE_NOM_MAX_LENGTH, {
    message: getMessageError('ER_007', { max: ARMOIRE_NOM_MAX_LENGTH }),
  });
}
