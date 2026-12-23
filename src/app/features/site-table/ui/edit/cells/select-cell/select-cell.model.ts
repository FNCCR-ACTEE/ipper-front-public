import type { IconName } from '@shared/components/icons/icon/icon-names';

export interface SelectCellOption<V> {
  value: V;
  label: string;
  icon?: IconName;
}

export interface SelectCellTemplateContext<V> {
  $implicit: V;
}
