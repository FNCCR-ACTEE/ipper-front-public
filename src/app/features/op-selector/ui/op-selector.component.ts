import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideCollectivitesAdherentes } from '@features/collectivites-adherentes/collectivites-adherentes.providers';
import { BarreCollectivitesAdherentesComponent } from '@features/collectivites-adherentes/ui/barre-collectivites-adherentes/barre-collectivites-adherentes.component';
import { EncartCollectivitesAdherentesComponent } from '@features/collectivites-adherentes/ui/encart-collectivites-adherentes/encart-collectivites-adherentes.component';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DropoverItemComponent } from '@shared/components/dropovers/dropover-item/dropover-item.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { OpSelectorFacade } from '../op-selector.facade';

@Component({
  selector: 'ipper-op-selector',
  imports: [
    FormsModule,
    IconComponent,
    ButtonComponent,
    InputComponent,
    DropoverItemComponent,
    BarreCollectivitesAdherentesComponent,
    EncartCollectivitesAdherentesComponent,
  ],
  templateUrl: './op-selector.component.html',
  styleUrl: './op-selector.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    OpSelectorFacade,
    ProposerAdministrateurFacade,
    provideCollectivitesAdherentes(),
  ],
  host: {
    '(document:click)': 'onDocumentClick($event.target)',
  },
})
export class OpSelectorComponent {
  private readonly _facade = inject(OpSelectorFacade);
  private readonly _elementRef = inject(ElementRef);

  protected readonly isOpened = this._facade.isOpened;
  protected readonly isNavigationMinimized = this._facade.isNavigationMinimized;
  protected readonly searchQuery = this._facade.searchQuery;
  protected readonly selectedOpId = this._facade.selectedOpId;
  protected readonly opFavoriteListLength = this._facade.opFavoriteListLength;
  protected readonly opList = this._facade.opList;

  onDocumentClick(target: EventTarget | null): void {
    const leftPosition = this._elementRef.nativeElement
      .querySelector('.op-selector')
      .getBoundingClientRect().left;
    const clickedInside = this._elementRef.nativeElement.contains(target);
    if (!clickedInside && !this._isInsideModal(target) && leftPosition > 0) {
      this.close();
    }
  }

  close(): void {
    this._facade.close();
  }

  setSearchQuery(query: string): void {
    this._facade.setSearchQuery(query);
  }

  clearSearch(): void {
    this._facade.clearSearch();
  }

  openFavoriteSelection(): void {
    this._facade.openFavoriteSelection();
  }

  selectOp(opId: string): void {
    this._facade.selectOp(opId);
  }

  private _isInsideModal(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest('ipper-modal') !== null;
  }
}
