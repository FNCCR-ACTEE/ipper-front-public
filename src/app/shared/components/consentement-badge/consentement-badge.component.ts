import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import type { BadgeColor } from '@shared/components/badge/badge.component';
import type { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { MANDATE_TYPE, MandateType } from '@domains/pdls/models/pdls.model';

interface MandateConfig {
  color: BadgeColor;
  iconName: IconName;
  label: string;
}

const MANDATE_CONFIG: Record<MandateType, MandateConfig> = {
  [MANDATE_TYPE.NOT_APPLICABLE]: {
    color: 'light-grey',
    iconName: 'unplugged',
    label: 'Inactif',
  },
  [MANDATE_TYPE.PENDING]: {
    color: 'light-yellow',
    iconName: 'hourglass',
    label: 'En validation',
  },
  [MANDATE_TYPE.TERMINATED]: {
    color: 'light-green',
    iconName: 'thumb-up',
    label: 'Actif',
  },
  [MANDATE_TYPE.NOT_REQUESTED]: {
    color: 'white',
    iconName: 'unplugged',
    label: 'Inactif',
  },
  [MANDATE_TYPE.EXPIRED]: {
    color: 'light-red',
    iconName: 'warning',
    label: 'Expiré',
  },
};

const DEFAULT_CONFIG: MandateConfig = {
  color: 'light-grey',
  iconName: 'thumb-up',
  label: '',
};

@Component({
  selector: 'ipper-consentement-badge',
  imports: [BadgeComponent, IconComponent],
  templateUrl: './consentement-badge.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsentementBadgeComponent {
  status = input.required<MandateType>();

  protected config = computed(() => MANDATE_CONFIG[this.status()] ?? DEFAULT_CONFIG);
}
