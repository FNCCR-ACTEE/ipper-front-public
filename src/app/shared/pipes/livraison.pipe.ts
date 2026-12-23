import { Pipe, PipeTransform } from '@angular/core';
import { LivraisonUtils } from '@shared/tools/livraison.utils';

@Pipe({
  name: 'livraisonVolume',
})
export class LivraisonVolumePipe implements PipeTransform {
  transform(value: number | null): string {
    if (value === null) {
      return '';
    }

    return LivraisonUtils.formatVolume(value);
  }
}
