import { NgPlural, NgPluralCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ConsommationEauPdlFacade } from '../../consommation-eau-pdl.facade';

@Component({
  selector: 'ipper-suppression-annees-eau',
  imports: [ButtonDirective, IconComponent, NgPlural, NgPluralCase],
  templateUrl: './suppression-annees-eau.component.html',
  styleUrl: './suppression-annees-eau.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuppressionAnneesEauComponent {
  private readonly _facade = inject(ConsommationEauPdlFacade);

  protected readonly selectedCount = this._facade.selectedCount;

  protected deleteSelectedYears(): void {
    void this._facade.deleteSelectedYears();
  }
}
