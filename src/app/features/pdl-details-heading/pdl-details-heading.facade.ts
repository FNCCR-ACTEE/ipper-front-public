import { inject, Injectable } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { PdlDetailsHeadingStore } from '@features/pdl-details-heading/pdl-details-heading.store';

@Injectable()
export class PdlDetailsHeadingFacade {
  private readonly _store = inject(PdlDetailsHeadingStore);
  private readonly _navigation = inject(NavigationService);

  public readonly selectedPdl = this._store.selectedPdl;
  public readonly selectedPdlEnergyInfo = this._store.selectedPdlEnergyInfo;
  public readonly selectedPdlName = this._store.selectedPdlName;
  public readonly selectedPdlCaption = this._store.selectedPdlCaption;
  public readonly selectedPdlSiteNameList = this._store.selectedPdlSiteNameList;
  public readonly isOrphan = this._store.isOrphan;
  public readonly isEclairagePublic = this._store.isEclairagePublic;
  public readonly armoireName = this._store.armoireName;
  public readonly isConnectedDistributor = this._store.isConnectedDistributor;
  public readonly canDelete = this._store.canDelete;

  public goToDeletePdl(pdlId: string): void {
    this._navigation.navigate(['pdl', pdlId, 'delete-pdl']);
  }
}
