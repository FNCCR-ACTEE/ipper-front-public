/**
 * Pipe pour afficher des dates en format relatif ("il y a 2 heures", "il y a 3 jours")
 * Utilise date-fns pour la manipulation des dates
 */

import { Pipe, PipeTransform } from '@angular/core';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

@Pipe({
  name: 'timeAgo',
})
export class TimeAgoPipe implements PipeTransform {
  /**
   * Transforme une date ISO ou Date en format "il y a X..."
   * @param value Date en format ISO 8601 ou objet Date
   * @returns Chaîne formatée (ex: "il y a 2 heures")
   */
  transform(value: string | Date | null | undefined): string {
    if (!value) {
      return '';
    }

    const date = typeof value === 'string' ? parseISO(value) : value;

    return formatDistanceToNow(date, {
      addSuffix: true,
      locale: fr,
    });
  }
}
