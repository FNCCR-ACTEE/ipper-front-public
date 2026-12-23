import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { PdlRepartitionFacade } from '@features/pdl-repartition/pdl-repartition.facade';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { UsageColorPipe, UsageIconPipe } from '@shared/pipes/usage.pipe';

@Component({
  selector: 'ipper-repartition-site-name',
  imports: [IconComponent, UsageColorPipe, UsageIconPipe],
  templateUrl: './repartition-site-name.component.html',
  styleUrl: './repartition-site-name.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepartitionSiteNameComponent {
  private readonly _facade = inject(PdlRepartitionFacade);

  readonly siteName = input.required<string>();

  protected readonly usage = computed(() => this._facade.getSiteUsage(this.siteName()));
}
