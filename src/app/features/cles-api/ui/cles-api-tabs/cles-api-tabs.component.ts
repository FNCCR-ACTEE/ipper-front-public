import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ClesApiFacade } from '../../cles-api.facade';
import { CLES_API_TABS, ClesApiTab } from '../../cles-api.model';

@Component({
  selector: 'ipper-cles-api-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  templateUrl: './cles-api-tabs.component.html',
  styleUrl: './cles-api-tabs.component.less',
})
export class ClesApiTabsComponent {
  private readonly _facade = inject(ClesApiFacade);
  private readonly _internesTab =
    viewChild.required<ElementRef<HTMLButtonElement>>('internesTab');
  private readonly _collectivitesTab =
    viewChild.required<ElementRef<HTMLButtonElement>>('collectivitesTab');

  protected readonly isInternesActive = computed(
    () => this._facade.activeTab() === CLES_API_TABS.INTERNES,
  );
  protected readonly tabs = CLES_API_TABS;

  protected goTo(tab: ClesApiTab): void {
    this._facade.goTo(tab);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return;
    }
    event.preventDefault();
    const next = this.isInternesActive()
      ? CLES_API_TABS.COLLECTIVITES
      : CLES_API_TABS.INTERNES;
    this.goTo(next);
    const tab =
      next === CLES_API_TABS.INTERNES ? this._internesTab() : this._collectivitesTab();
    tab.nativeElement.focus();
  }
}
