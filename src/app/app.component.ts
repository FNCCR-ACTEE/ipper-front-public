import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Notification } from '@shared/components/notification/notification.component';
import { FavoriteOpSelectionComponent } from '@features/favorite-op-selection/ui/layout/layout.component';
import { TunnelLayoutService } from '@core/services/tunnel-layout.service';
import { ZendeskService } from '@core/services/zendesk.service';
import { ModalComponent } from './shared/components/modal/modal.component';
import { PopoverComponent } from './shared/components/popover/popover.component';

const globalFeatureComponents = [FavoriteOpSelectionComponent];

@Component({
  selector: 'ipper-root',
  imports: [
    RouterOutlet,
    ModalComponent,
    PopoverComponent,
    Notification,
    ButtonDirective,
    IconComponent,
    ...globalFeatureComponents,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  private readonly _zendeskService = inject(ZendeskService);
  private readonly _tunnelLayout = inject(TunnelLayoutService);

  protected readonly widgetVisible = this._zendeskService.widgetVisible;
  protected readonly widgetOpen = this._zendeskService.isOpen;
  protected readonly unreadMessages = this._zendeskService.unreadMessages;
  protected readonly isTunnel = this._tunnelLayout.isTunnelActive;

  protected readonly widgetLabel = computed(() =>
    this.widgetOpen() ? "Fermer l'assistance" : "Ouvrir l'assistance",
  );

  protected toggleWidget(): void {
    this._zendeskService.toggle();
  }
}
