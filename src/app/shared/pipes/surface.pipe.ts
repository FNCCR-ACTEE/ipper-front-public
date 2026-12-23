import { Pipe, PipeTransform, inject, LOCALE_ID } from '@angular/core';
import { formatNumber } from '@angular/common';

const FORMAT = '1.0-0';
const UNIT = 'm²';
@Pipe({
  name: 'surface',
})
export class SurfacePipe implements PipeTransform {
  private locale = inject(LOCALE_ID);

  transform(value: number | string | null | undefined): string | null {
    if (value === null || value === undefined) return null;

    const numericValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numericValue)) return null;

    const formattedNumber = formatNumber(numericValue, this.locale, FORMAT);

    if (formattedNumber === null) return null;

    return `${formattedNumber} ${UNIT}`;
  }
}
