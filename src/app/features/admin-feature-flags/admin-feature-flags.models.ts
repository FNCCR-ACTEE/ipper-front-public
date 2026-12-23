import { FeatureFlagDefinition } from '@domains/admin/feature-flags/feature-flag-states.models';

export interface FeatureFlagRow extends FeatureFlagDefinition {
  isEnabled: boolean;
  updatedByName: string | null;
  updatedAt: string | null;
}
