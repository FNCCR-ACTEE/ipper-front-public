import { signal } from '@angular/core';

export const CONSENT_BANNER_DISMISSED_PDLS_KEY =
  'ipper.bandeau-consentement.dismissed-pdls';

const revision = signal(0);

function readDismissedPdlIds(): ReadonlySet<string> {
  try {
    const raw = sessionStorage.getItem(CONSENT_BANNER_DISMISSED_PDLS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

/** Identifiants de PDL dont le bandeau a été fermé pendant la session courante. */
export function dismissedConsentBannerPdlIds(): ReadonlySet<string> {
  revision();
  return readDismissedPdlIds();
}

export function dismissConsentBanner(pdlId: string): void {
  const next = new Set(dismissedConsentBannerPdlIds());
  next.add(pdlId);
  sessionStorage.setItem(CONSENT_BANNER_DISMISSED_PDLS_KEY, JSON.stringify([...next]));
  revision.update((value) => value + 1);
}

/** À appeler à la fin de session (déconnexion ou expiration du token). */
export function clearConsentBannerDismissals(): void {
  sessionStorage.removeItem(CONSENT_BANNER_DISMISSED_PDLS_KEY);
  revision.update((value) => value + 1);
}
