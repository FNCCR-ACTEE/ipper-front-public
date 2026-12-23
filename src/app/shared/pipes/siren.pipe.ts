import { Pipe, PipeTransform } from '@angular/core';
import { Tools } from '@shared/tools/tools';

@Pipe({
  name: 'siren',
})
export class SirenPipe implements PipeTransform {
  transform(value: string | null): string {
    if (value === null) {
      return '-';
    }
    return Tools.formatSiren(Tools.normalizeSiren(value));
  }
}
