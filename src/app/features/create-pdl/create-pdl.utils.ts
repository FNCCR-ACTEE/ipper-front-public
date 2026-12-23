import type { SiteFormDistribution } from '@domains/pdls/form/pdl-form.model';

export function buildWaterMeterSuccessDescription(
  pdlIdentifier: string,
  sites: readonly SiteFormDistribution[],
  totalPercentage: number,
): string {
  if (sites.length === 1) {
    const percentage = totalPercentage.toLocaleString('fr-FR', {
      maximumFractionDigits: 2,
    });
    return `Le compteur d’eau ${pdlIdentifier} est rattaché à ${percentage} % au site ${sites[0].siteName}. Il apparaît maintenant dans « Points de livraison » et dans l’onglet Consommation du site (sous-onglet Eau).`;
  }
  return `Le compteur d’eau ${pdlIdentifier} est rattaché à ${sites.length} sites. Il apparaît maintenant dans « Points de livraison » et dans l’onglet Consommation de chaque site (sous-onglet Eau).`;
}

export function buildPdlSuccessDescription(
  pdlIdentifier: string,
  sites: readonly SiteFormDistribution[],
  totalPercentage: number,
): string {
  const siteCount = sites.length > 1 ? `${sites.length} sites` : `${sites.length} site`;
  const percentage = totalPercentage.toLocaleString('fr-FR', {
    maximumFractionDigits: 2,
  });
  return `Le PDL ${pdlIdentifier} est rattaché à ${siteCount}. ${percentage} % de sa consommation est répartie.`;
}
