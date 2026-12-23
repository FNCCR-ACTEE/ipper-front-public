import { BatimentsDistribution } from '@domains/pdls/models/pdls.model';

export interface SelectedSitePdlData {
  id: string;
  pdlIdentifier: string;
  typeEnergie: string;
  site: {
    id: string;
    name?: string;
    distribution: BatimentsDistribution[];
  };
}
