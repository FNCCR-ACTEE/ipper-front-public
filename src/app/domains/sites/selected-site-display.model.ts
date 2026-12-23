import { Site } from '@domains/sites/sites.models';
import { SelectedSitePdlData } from './selected-site-pdl-data.model';

export type SelectedSiteDisplay = Site & {
  pdlData: SelectedSitePdlData[];
};
