import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { BatimentsDistribution, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import {
  getPdlTypeEnergieInfo,
  getSiteDistributionPercentage,
  isWaterMeter,
  sortByTypeEnergie,
} from '@domains/pdls/pdls.utils';
import { SiteEnergieGroup } from './models/site-energie-group.model';

const FALLBACK_ENERGY_ICON = 'electricty' as const;

export function groupPdlsByEnergie(
  pdls: PointDeLivraison[],
  typeEnergies: TypeEnergie[],
): SiteEnergieGroup[] {
  const sortedPdls = [...pdls].sort((a, b) =>
    sortByTypeEnergie(a.typeEnergie, b.typeEnergie),
  );

  const groups: SiteEnergieGroup[] = [];

  for (const pdl of sortedPdls) {
    const lastGroup = groups.at(-1);
    if (lastGroup && lastGroup.code === pdl.typeEnergie) {
      lastGroup.pdls.push(pdl);
      continue;
    }

    const typeEnergie = typeEnergies.find((energy) => energy.code === pdl.typeEnergie);
    groups.push({
      code: pdl.typeEnergie,
      label: typeEnergie?.label ?? pdl.typeEnergie,
      iconName: typeEnergie?.iconName ?? FALLBACK_ENERGY_ICON,
      pdls: [pdl],
    });
  }

  return groups;
}

export function partitionWaterMeters(
  pdls: PointDeLivraison[],
  typeEnergies: TypeEnergie[],
): { energyPdls: PointDeLivraison[]; waterMeters: PointDeLivraison[] } {
  const energyPdls: PointDeLivraison[] = [];
  const waterMeters: PointDeLivraison[] = [];
  for (const pdl of pdls) {
    if (isWaterMeter(getPdlTypeEnergieInfo(pdl, typeEnergies))) {
      waterMeters.push(pdl);
    } else {
      energyPdls.push(pdl);
    }
  }
  return { energyPdls, waterMeters };
}

export interface SitePdlAllocation {
  sitePercentage: number;
  remainingPercentage: number;
  otherSitesCount: number;
  batiments: BatimentsDistribution[];
  isVentileParBatiment: boolean;
}

export function getSitePdlAllocation(
  pdl: PointDeLivraison,
  siteId: string | undefined,
): SitePdlAllocation {
  const siteDistribution = pdl.distribution.items.find((item) => item.siteId === siteId);
  const isVentileParBatiment = !!siteDistribution && siteDistribution.percentage === null;
  const batiments = isVentileParBatiment
    ? siteDistribution.batiments.filter((batiment) => (batiment.percentage ?? 0) > 0)
    : [];
  const sitePercentage = siteDistribution
    ? getSiteDistributionPercentage(siteDistribution)
    : 0;

  return {
    sitePercentage,
    remainingPercentage: Math.max(100 - sitePercentage, 0),
    otherSitesCount: Math.max(pdl.distribution.items.length - 1, 0),
    batiments,
    isVentileParBatiment: batiments.length > 0,
  };
}

export function getSitePdlAllocationText(allocation: SitePdlAllocation): {
  title: string;
  description: string;
} {
  if (allocation.otherSitesCount === 0) {
    return {
      title: '100 % attribué à ce site, ventilé par bâtiment.',
      description: 'Entièrement dédié à ce site.',
    };
  }

  const otherSitesLabel =
    allocation.otherSitesCount > 1
      ? `${allocation.otherSitesCount} autres sites`
      : `${allocation.otherSitesCount} autre site`;

  if (allocation.batiments.length > 0) {
    return {
      title: `${allocation.sitePercentage} % attribué à ce site`,
      description: `Ventilé par bâtiment, le reste (${allocation.remainingPercentage} %) est réparti sur ${otherSitesLabel}.`,
    };
  }

  return {
    title: `${allocation.sitePercentage} % attribué à ce site`,
    description: `Ventilé au site, le reste (${allocation.remainingPercentage} %) est réparti sur ${otherSitesLabel}.`,
  };
}
