import { BatimentListPerSite } from '@domains/batiment/batiment.model';
import { SiteFormDistribution } from './pdl-form.model';

export function enrichDistributionWithBatimentsFromStore(
  items: SiteFormDistribution[],
  batimentsEntityMap: Record<string, BatimentListPerSite | undefined>,
): SiteFormDistribution[] {
  return items.map((item) => {
    const loaded = batimentsEntityMap[item.siteId]?.batiments ?? [];
    if (item.batiments.length === 0 && loaded.length > 0) {
      return {
        ...item,
        batiments: loaded.map((batiment) => ({
          batimentId: batiment.id,
          batimentName: batiment.nom ?? '',
          percentage: '',
        })),
      };
    }
    return item;
  });
}
