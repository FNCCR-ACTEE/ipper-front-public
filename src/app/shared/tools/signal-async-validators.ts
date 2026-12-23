import { inject, resource } from '@angular/core';
import {
  debounce,
  validateAsync,
  validateHttp,
  type FieldContext,
  type SchemaPath,
} from '@angular/forms/signals';
import { ApiBaseService } from '@core/services/api-base.service';
import { PdlCheckIdentifierResult } from '@domains/pdls/models/pdl-verification.model';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { getMessageError } from './error-messages';
import { siren } from './signal-validators';
import { Tools } from './tools';

export interface PdlIdentifierCheckParams {
  opId: string;
  typeEnergie: string;
}

export type PdlIdentifierCheckResolver = (
  ctx: FieldContext<string>,
) => PdlIdentifierCheckParams | undefined;

interface CheckIdentifierRequest {
  url: string;
  params: Record<string, string>;
}

function isSameRequest(a: CheckIdentifierRequest, b: CheckIdentifierRequest): boolean {
  return (
    a.params['opId'] === b.params['opId'] &&
    a.params['typeEnergie'] === b.params['typeEnergie'] &&
    a.params['pdlIdentifier'] === b.params['pdlIdentifier']
  );
}

export function pdlIdentifierCheck(
  path: SchemaPath<string>,
  resolveParams: PdlIdentifierCheckResolver,
): void {
  // Le wrapper validateAsync ré-exécute ce `request` à chaque changement du
  // formulaire (il lit syncValid(), qui remonte les erreurs jusqu'à la racine).
  // On renvoie la MÊME référence de requête tant que ses paramètres sont
  // inchangés : httpResource ne relance alors pas l'appel, et l'état de
  // validation déjà calculé (erreur/succès/pending) est préservé.
  let lastRequest: CheckIdentifierRequest | undefined;

  validateHttp<string, PdlCheckIdentifierResult>(path, {
    request: (ctx) => {
      const params = resolveParams(ctx);
      if (!params) {
        lastRequest = undefined;
        return undefined;
      }
      const request: CheckIdentifierRequest = {
        url: ApiBaseService.buildApiUrl('pdls/check-identifier'),
        params: {
          opId: params.opId,
          pdlIdentifier: ctx.value(),
          typeEnergie: params.typeEnergie,
        },
      };
      if (lastRequest && isSameRequest(lastRequest, request)) {
        return lastRequest;
      }
      lastRequest = request;
      return lastRequest;
    },
    onSuccess: (result) => {
      if (!result || result.valid) return null;
      if (!result.checks.formatValid)
        return { kind: 'invalidFormat', message: getMessageError('ER_027') };
      if (!result.checks.unique)
        return { kind: 'alreadyExists', message: getMessageError('ER_029') };
      return null;
    },
    onError: () => ({ kind: 'verificationError', message: getMessageError('ER_028') }),
  });
}

/** Kind de l'erreur remontée quand le SIREN saisi est introuvable. */
export const SIREN_UNKNOWN_ERROR = 'sirenNonReconnu';

const SIREN_LOOKUP_DEBOUNCE_MS = 300;

export interface SirenFieldOptions {
  debounceMs?: number;
  message?: string;
  lookupOnlyWhenDirty?: boolean;
}

export function sirenField(path: SchemaPath<string>, options?: SirenFieldOptions): void {
  siren(path);
  debounce(path, options?.debounceMs ?? SIREN_LOOKUP_DEBOUNCE_MS);
  validateAsync(path, {
    params: ({ value, state }) =>
      options?.lookupOnlyWhenDirty && !state.dirty()
        ? undefined
        : Tools.normalizeSiren(value()) || undefined,
    factory: (sirenSignal) => {
      const lookup = inject(SirenLookupService);
      return resource({
        params: () => sirenSignal(),
        loader: ({ params }) => lookup.resolve(params),
      });
    },
    onSuccess: () => null,
    onError: () => ({
      kind: SIREN_UNKNOWN_ERROR,
      message: options?.message ?? getMessageError('ER_036'),
    }),
  });
}
