import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'capitalize',
})
export class CapitalizePipe implements PipeTransform {
  transform(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    if (value.length === 0) return value;

    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}
