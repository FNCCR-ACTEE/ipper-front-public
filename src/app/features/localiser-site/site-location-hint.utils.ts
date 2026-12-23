import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { Site } from '@domains/sites/sites.models';
import { getSiteParcelleReferences } from './parcelle-geocode.utils';

export function getSiteLocationHint(site: Site): string {
  if (site.adresseImport) {
    return AdressesUtils.formatAdresseFromImport(site.adresseImport);
  }
  if (site.adressePrincipale) {
    return AdressesUtils.formatAdresse(site.adressePrincipale);
  }

  const parcelles = getSiteParcelleReferences(site);
  if (parcelles.length > 0) {
    return parcelles.join(', ');
  }

  return '';
}
