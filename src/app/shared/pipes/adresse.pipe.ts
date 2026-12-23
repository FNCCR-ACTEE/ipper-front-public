import { Pipe, PipeTransform } from '@angular/core';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { AdressePrincipale } from '@domains/sites/sites.models';

export type AdresseFormat = 'full' | 'rue';

@Pipe({
  name: 'adresse',
})
export class AdressePipe implements PipeTransform {
  transform(
    value: AdressePrincipale | AdresseBan | null | undefined,
    format: AdresseFormat = 'full',
  ): string {
    if (value === null || value === undefined) {
      return '-';
    }
    switch (format) {
      case 'rue':
        return AdressesUtils.formatRue(value);
      case 'full':
      default:
        return AdressesUtils.formatAdresse(value);
    }
  }
}
