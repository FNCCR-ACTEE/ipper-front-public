import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { CreatePdlFacade } from '@features/create-pdl/create-pdl.facade';

@Component({
  selector: 'ipper-select-type-energie',
  imports: [
    NgOptimizedImage,
    IconEnergyComponent,
    ButtonCardComponent,
    ButtonLinkComponent,
    TooltipDirective,
    CheckOverflowDirective,
  ],
  templateUrl: './select-type-energie.component.html',
  styleUrl: './select-type-energie.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectTypeEnergieComponent {
  private readonly createPdlFacade = inject(CreatePdlFacade);

  protected readonly categoriesReseauDistribution =
    this.createPdlFacade.categoriesReseauDistribution;
  protected readonly typeEnergieSelected = this.createPdlFacade.typeEnergieSelected;
  protected displayedTypeEnergies = this.createPdlFacade.displayedTypeEnergies;
  protected showSubTypes = this.createPdlFacade.showSubTypes;

  protected selectedCategory = this.createPdlFacade.selectedCategory;

  protected onSelectTypeEnergie(typeEnergieCode: string): void {
    this.createPdlFacade.setTypeEnergieSelected(typeEnergieCode);
  }

  protected onSelectCategory(categoryCode: string): void {
    this.createPdlFacade.setTypeEnergieSelected(undefined);
    this.selectedCategory.set(categoryCode);
  }

  protected backToCategories(): void {
    this.selectedCategory.set(undefined);
    this.createPdlFacade.setTypeEnergieSelected(undefined);
  }
}
