export type FeatureFlagName =
  'siteTableInlineEdit' | 'newTagSiteEvenementsTab' | 'newTagSiteIdentiteEvenements';

export type NewTagFlagName = Extract<FeatureFlagName, `newTag${string}`>;

export interface FeatureFlagsConfiguration {
  featureFlags: string[];
}
