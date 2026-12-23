import { Pipe, PipeTransform } from '@angular/core';
import {
  ConsommationAnnualResponse,
  ConsommationAnnualStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationAnnualStatusTag } from '@features/consommation-pdl/model/consommation-pdl.types';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';

@Pipe({
  name: 'consommationVolume',
})
export class ConsommationVolumePipe implements PipeTransform {
  transform(value: number | null, emptyValue = ''): string {
    if (value === null) {
      return emptyValue;
    }

    return ConsommationUtils.formatConsommation(value);
  }
}

@Pipe({
  name: 'consommationStatus',
})
export class ConsommationStatusPipe implements PipeTransform {
  transform(value: ConsommationAnnualStatus): ConsommationAnnualStatusTag {
    return ConsommationUtils.statusTag(value);
  }
}

@Pipe({
  name: 'consommationDetailsLabel',
})
export class ConsommationDetailsPipe implements PipeTransform {
  transform(value: ConsommationAnnualResponse | null, distributor: string): string {
    if (value === null) {
      return '';
    }

    return ConsommationUtils.detailLabel(value, distributor);
  }
}
