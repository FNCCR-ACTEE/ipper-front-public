import { TabComponent } from '@shared/components/tabs/tab.component';
import { TabsBarComponent } from '@shared/components/tabs/tabs-bar.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { FooterComponent } from '@shared/components/footer/footer.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';

@Component({
  selector: 'ipper-legal-page',
  templateUrl: './legal.page.html',
  styleUrl: './legal.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    RouterOutlet,
    TabsBarComponent,
    TabComponent,
    FooterComponent,
  ],
})
export class LegalPage {
  private readonly _router = inject(Router);

  public isActive(page: string): boolean {
    return this._router.url.includes(page);
  }

  public goTo(page: string): void {
    this._router.navigate(['legal', page]);
  }
}
