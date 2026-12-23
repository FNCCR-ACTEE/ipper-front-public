export const SITE_HISTORY_FIELD_LABELS: Record<string, string> = {
  nom: 'Nom du site',
  usagePrincipal: 'Usage',
  adressePrincipale: 'Adresse principale',
  adresseManuelle: 'Adresse principale',
  parcelles: 'Parcelles cadastrales',
  emprise: 'Emprise',
  estVerifie: 'Vérification',
  pdlId: 'Point de livraison',
  pdlIdentifier: 'Point de livraison',
  surfaceTotale: 'Surface totale',
  surface: 'Surface',
  surfacePlancher: 'Surface plancher',
  niveauHpe: 'Performance énergétique',
  referenceAudit: "Référence de l'audit",
  dateRealisationAudit: "Date de réalisation de l'audit",
  dateEnvisageeAtteinteHpe: "Date prévue d'amélioration de performance",
  dateAtteinteHpe: 'Date à laquelle le bâtiment a été performant',
  usage: 'Usage',
  anneeConstruction: 'Année de construction',
  sirenOccupant: 'SIREN occupant',
  sirenProprietaire: 'SIREN propriétaire',
};

export const SITE_HISTORY_BATIMENT_NOM_LABEL = 'Nom du bâtiment';

const CONSENTEMENT_FIELD_LABELS: Record<string, string> = {
  provider: 'Distributeur',
  status: 'Statut',
};

const CONSENTEMENT_DISTRIBUTOR_VALUE_LABELS: Record<string, string> = {
  enedis: 'Enedis',
  grdf: 'GRDF',
};

const CONSENTEMENT_STATUS_VALUE_LABELS: Record<string, string> = {
  active: 'Actif',
  revoked: 'Révoqué',
};

export function formatSiteHistoryConsentementValue(key: string, value: unknown): string {
  const raw = String(value);

  if (key === 'provider') {
    return CONSENTEMENT_DISTRIBUTOR_VALUE_LABELS[raw] ?? raw;
  }

  if (key === 'status') {
    return CONSENTEMENT_STATUS_VALUE_LABELS[raw] ?? raw;
  }

  return raw;
}

export function isSiteHistorySurfacePlancherKey(key: string): boolean {
  return key === 'surfacePlancher';
}

const SITE_HISTORY_DESCRIPTION_LABELS: Record<string, string> = {
  'rattachement du point de livraison': 'Point de livraison',
  'detachement du point de livraison': 'Point de livraison',
  'modification du nom du site': 'Nom du site',
  'modification du nom du batiment': SITE_HISTORY_BATIMENT_NOM_LABEL,
  "modification de l'usage principal du site": 'Usage',
  "modification de l'usage principal": 'Usage',
  "modification de l'usage": 'Usage',
  'modification de ladresse principale du site': 'Adresse principale',
  'modification de ladresse principale': 'Adresse principale',
  'modification des parcelles cadastrales': 'Parcelles cadastrales',
  'modification de lemprise': 'Emprise',
};

export function normalizeSiteHistoryDescription(description: string): string {
  return description
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function capitalizeFieldLabel(value: string): string {
  if (!value) {
    return value;
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function isSiteHistoryBatimentEntityType(entityType: string): boolean {
  return normalizeSiteHistoryDescription(entityType) === 'batiment';
}

export function isSiteHistoryConsentementEntityType(entityType: string): boolean {
  return normalizeSiteHistoryDescription(entityType) === 'consentement_collecte';
}

function resolveSiteHistoryFieldLabel(
  key: string,
  entityType?: string,
): string | undefined {
  if (key === 'nom' && entityType && isSiteHistoryBatimentEntityType(entityType)) {
    return SITE_HISTORY_BATIMENT_NOM_LABEL;
  }

  if (entityType && isSiteHistoryConsentementEntityType(entityType)) {
    const consentementLabel = CONSENTEMENT_FIELD_LABELS[key];
    if (consentementLabel) {
      return consentementLabel;
    }
  }

  return SITE_HISTORY_FIELD_LABELS[key];
}

export function getSiteHistoryFieldLabelForKey(
  key: string,
  entityType?: string,
): string | undefined {
  return resolveSiteHistoryFieldLabel(key, entityType);
}

export function getSiteHistoryFieldLabelFromKeys(
  keys: string[],
  entityType?: string,
): string | null {
  const labels: string[] = [];

  for (const key of keys) {
    const label = resolveSiteHistoryFieldLabel(key, entityType);
    if (label && !labels.includes(label)) {
      labels.push(label);
    }
  }

  return labels.length > 0 ? labels.join(', ') : null;
}

export function getSiteHistoryFieldLabelFromDescription(
  description: string,
  entityType?: string,
): string | null {
  const normalizedDescription = normalizeSiteHistoryDescription(description);
  const mappedLabel = SITE_HISTORY_DESCRIPTION_LABELS[normalizedDescription];

  if (mappedLabel) {
    if (
      mappedLabel === 'Nom du site' &&
      entityType &&
      isSiteHistoryBatimentEntityType(entityType)
    ) {
      return SITE_HISTORY_BATIMENT_NOM_LABEL;
    }

    return mappedLabel;
  }

  if (/^(?:Rattachement|Détachement) du point de livraison\b/i.test(description)) {
    return 'Point de livraison';
  }

  const modificationMatch = description.match(
    /^Modification (?:du |de la |de l'|des )(.+)$/i,
  );
  if (modificationMatch) {
    const field = modificationMatch[1].trim();
    const normalizedField = normalizeSiteHistoryDescription(field);

    if (
      normalizedField === 'site' ||
      normalizedField.startsWith("site '") ||
      normalizedField.startsWith('site ') ||
      normalizedField.startsWith("batiment '") ||
      normalizedField.startsWith('batiment ')
    ) {
      return null;
    }

    return capitalizeFieldLabel(field);
  }

  return null;
}
