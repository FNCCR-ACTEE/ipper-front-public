import { Pipe, PipeTransform } from '@angular/core';
import { Tools } from '@shared/tools/tools';

@Pipe({
  name: 'siret',
})
export class SiretPipe implements PipeTransform {
  transform(value: string | null): string {
    return value ? Tools.formatSiret(value) : '-';
  }
}
