import { FeatureFlagName } from '@domains/feature-flags/feature-flags.models';

export interface FeatureFlagDefinition {
  name: FeatureFlagName;
  label: string;
  description: string;
}

export const FEATURE_FLAG_CATALOG: readonly FeatureFlagDefinition[] = [
  {
    name: 'siteTableInlineEdit',
    label: 'Édition inline du tableau des sites',
    description:
      'Affiche le switch Lecture / Édition de la toolbar des sites et permet la modification des cellules (#IS-1913).',
  },
  {
    name: 'newTagSiteEvenementsTab',
    label: 'Tag Nouveau : onglet Événements',
    description:
      "Affiche le tag « Nouveau » sur l'onglet Événements de la fiche site (#IS-2361). Sans effet avant la livraison de l'onglet (#IS-2351).",
  },
  {
    name: 'newTagSiteIdentiteEvenements',
    label: 'Tag Nouveau : encart Événements et documents',
    description:
      "Affiche le tag « Nouveau » sur l'encart Événements et documents de la fiche Identité du site (#IS-2361). Sans effet avant la livraison de l'encart (#IS-2359).",
  },
];

export interface FeatureFlagState {
  name: string;
  isEnabled: boolean;
  updatedByName: string | null;
  updatedAt: string | null;
}

export interface FeatureFlagListResponse {
  items: FeatureFlagState[];
}

export interface ReplaceFeatureFlagPayload {
  name: FeatureFlagName;
  isEnabled: boolean;
}
