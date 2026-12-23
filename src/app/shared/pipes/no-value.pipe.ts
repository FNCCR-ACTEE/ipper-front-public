import { Pipe, PipeTransform } from '@angular/core';

export const NO_VALUE = '-';

@Pipe({
  name: 'noValue',
})
export class NoValuePipe implements PipeTransform {
  transform<T>(value: T | null | undefined): T | typeof NO_VALUE {
    return value || NO_VALUE;
  }
}
