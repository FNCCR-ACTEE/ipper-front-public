import { Pipe, PipeTransform } from '@angular/core';
import type { IconName } from '@shared/components/icons/icon/icon-names';
import { Usage, UsagesUtils } from '@shared/tools/usages.utils';

@Pipe({
  name: 'usage',
})
export class UsagePipe implements PipeTransform {
  transform(value: string | null): string {
    return value === null ? '' : UsagesUtils.getUsageLabel(value);
  }
}

@Pipe({
  name: 'usageColor',
})
export class UsageColorPipe implements PipeTransform {
  transform(value: Usage | null): string {
    return value === null
      ? 'var(--surface-table-row-hover)'
      : UsagesUtils.getUsageColor(value);
  }
}

@Pipe({
  name: 'usageIcon',
})
export class UsageIconPipe implements PipeTransform {
  transform(value: Usage | null): IconName {
    return value === null ? ('help' as IconName) : UsagesUtils.getUsageIcon(value);
  }
}
