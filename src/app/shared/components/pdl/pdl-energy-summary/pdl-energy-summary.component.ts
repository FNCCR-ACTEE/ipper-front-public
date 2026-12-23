import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

export type PdlEnergySummarySize = 'sm' | 'md';
export type PdlEnergySummaryMode = 'energy' | 'pdl';

@Component({
  selector: 'ipper-pdl-energy-summary',
  imports: [
    BadgeComponent,
    CheckOverflowDirective,
    IconComponent,
    IconEnergyComponent,
    TooltipDirective,
  ],
  templateUrl: './pdl-energy-summary.component.html',
  styleUrl: './pdl-energy-summary.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.pdl-energy-summary--sm]': 'size() === "sm"',
  },
})
export class PdlEnergySummaryComponent {
  readonly typeEnergie = input<TypeEnergie | undefined>();
  readonly size = input<PdlEnergySummarySize>('md');
  readonly pdlIdentifier = input<string>('');
  readonly mode = input<PdlEnergySummaryMode>('energy');
  readonly pdlName = input<string>('');
  readonly isEclairagePublic = input(false);
}
