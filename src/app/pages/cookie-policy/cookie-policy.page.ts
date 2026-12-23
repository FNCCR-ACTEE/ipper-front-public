import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';

interface Tarteaucitron {
  userInterface?: {
    openPanel: () => void;
  };
}

@Component({
  selector: 'ipper-cookie-policy',
  imports: [RouterLink, ButtonComponent],
  templateUrl: './cookie-policy.page.html',
  styleUrl: './cookie-policy.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CookiePolicyPage {
  private readonly _window = inject(DOCUMENT).defaultView as
    (Window & { tarteaucitron?: Tarteaucitron }) | null;

  public openCookieManager(): void {
    this._window?.tarteaucitron?.userInterface?.openPanel();
  }
}
