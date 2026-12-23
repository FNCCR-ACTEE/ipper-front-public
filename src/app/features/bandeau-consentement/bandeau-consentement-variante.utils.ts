import {
  BANDEAU_CONSENTEMENT_VARIANTE,
  BandeauConsentement,
  BandeauConsentementVariante,
  BandeauConsentementVarianteVisible,
} from '@domains/consentements/consentements.models';

const KNOWN_VARIANTES = new Set<string>(Object.values(BANDEAU_CONSENTEMENT_VARIANTE));

function isKnownVariante(value: string): value is BandeauConsentementVariante {
  return KNOWN_VARIANTES.has(value);
}

function isVisibleVariante(
  value: BandeauConsentementVariante,
): value is BandeauConsentementVarianteVisible {
  return value !== BANDEAU_CONSENTEMENT_VARIANTE.AUCUN;
}

export function resolveBandeauVariante(
  bandeau: BandeauConsentement | undefined,
): BandeauConsentementVarianteVisible | null {
  if (!bandeau || bandeau.consentementEnedisActif) {
    return null;
  }

  const variante = bandeau.variante?.toLowerCase();
  if (variante && isKnownVariante(variante)) {
    return isVisibleVariante(variante) ? variante : null;
  }

  if (bandeau.isAdmin) {
    return BANDEAU_CONSENTEMENT_VARIANTE.ADMIN;
  }
  if (bandeau.hasAdmin) {
    return BANDEAU_CONSENTEMENT_VARIANTE.RELANCER_ADMIN;
  }
  return BANDEAU_CONSENTEMENT_VARIANTE.PROPOSER_ADMIN;
}
