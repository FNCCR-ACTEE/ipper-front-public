import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';

interface Tarteaucitron {
  userInterface?: {
    openPanel: () => void;
  };
}

@Component({
  selector: 'ipper-cookies',
  imports: [ButtonComponent, InfoboxComponent],
  templateUrl: './cookies.page.html',
  styleUrls: ['../../legal.page.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CookiesPage {
  private readonly _window = inject(DOCUMENT).defaultView as
    (Window & { tarteaucitron?: Tarteaucitron }) | null;

  public openCookieManager(): void {
    this._window?.tarteaucitron?.userInterface?.openPanel();
  }
}
