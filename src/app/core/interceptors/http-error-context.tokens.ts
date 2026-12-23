import { HttpContextToken } from '@angular/common/http';

/**
 * Déclaré à part de l'intercepteur, comme `auth-context.tokens.ts` : le placer
 * dans l'intercepteur créerait un cycle d'imports avec les services `domains/*`.
 */
export const SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION = new HttpContextToken<boolean>(
  () => false,
);
