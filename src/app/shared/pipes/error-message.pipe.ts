import { Pipe, PipeTransform } from '@angular/core';
import { getMessageError } from '@shared/tools/error-messages';

@Pipe({
  name: 'errorMessage',
})
export class ErrorMessagePipe implements PipeTransform {
  transform(
    code: string | null | undefined,
    params?: Record<string, string | number>,
  ): string | null {
    const message = getMessageError(code, params);
    return message === '' ? null : message;
  }
}
