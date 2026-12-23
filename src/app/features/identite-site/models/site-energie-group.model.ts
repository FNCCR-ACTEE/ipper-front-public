import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';

export interface SiteEnergieGroup {
  code: string;
  label: string;
  iconName: IconEnergyName;
  pdls: PointDeLivraison[];
}
