import { HttpContextToken } from '@angular/common/http';

/**
 * HttpContext token to skip 401 error handling (no refresh, no redirect).
 * Used by tryLogin (getCurrentUser) to let the error propagate to the NgRx effect.
 *
 * Déclaré à part de l'intercepteur : le placer dans `auth.interceptor.ts` créait
 * un cycle d'imports avec `authentication.api.ts`, qui déstabilise l'ordre
 * d'initialisation des modules au bundling.
 */
export const SKIP_AUTH_ERROR_HANDLING = new HttpContextToken<boolean>(() => false);
