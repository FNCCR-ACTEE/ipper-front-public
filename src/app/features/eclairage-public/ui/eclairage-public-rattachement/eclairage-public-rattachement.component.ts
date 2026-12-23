import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-eclairage-public-rattachement',
  imports: [ButtonDirective, IconComponent, NgOptimizedImage],
  templateUrl: './eclairage-public-rattachement.component.html',
  styleUrl: './eclairage-public-rattachement.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EclairagePublicRattachementComponent {
  private readonly _facade = inject(EclairagePublicFacade);

  protected readonly metersCount = this._facade.metersCount;

  protected goToMeters(): void {
    this._facade.goToMeters();
  }
}
