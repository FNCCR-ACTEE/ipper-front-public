import { NgPlural, NgPluralCase } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { LocaliserSiteFacade } from '../../localiser-site.facade';

@Component({
  selector: 'ipper-localized-sites',
  imports: [LinkComponent, IconComponent, NgPlural, NgPluralCase],
  templateUrl: './localized-sites.component.html',
  styleUrl: './localized-sites.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.localized-sites--panel]': 'isPanel()',
  },
})
export class LocalizedSitesComponent {
  private readonly _facade = inject(LocaliserSiteFacade);

  protected readonly localizedSites = this._facade.localizedSites;
  protected readonly isPanel = computed(() => this._facade.nonLocatedSiteLength() === 0);
  protected readonly expanded = signal(true);
  protected readonly isExpanded = computed(() => this.isPanel() || this.expanded());

  protected toggleExpanded(): void {
    this.expanded.update((value) => !value);
  }
}
