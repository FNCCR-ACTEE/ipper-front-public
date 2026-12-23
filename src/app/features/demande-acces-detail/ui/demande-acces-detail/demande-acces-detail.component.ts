import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { UserRole } from '@domains/authentication/authentication.models';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { OrganisationInfoComponent } from '@shared/components/organisation-info/organisation-info.component';
import { UserGeneralInfoComponent } from '@shared/components/user-general-info/user-general-info.component';
import { DemandeAccesDetailFacade } from '../../demande-acces-detail.facade';
import { DemandeRattachementView } from '../../demande-acces-detail.model';
import { DemandeRattachementCardComponent } from '../demande-rattachement-card/demande-rattachement-card.component';
import { DemandeTraiteeCardComponent } from '../demande-traitee-card/demande-traitee-card.component';
import { DemandesHistoriqueComponent } from '../demandes-historique/demandes-historique.component';

@Component({
  selector: 'ipper-demande-acces-detail',
  imports: [
    BadgeComponent,
    IconComponent,
    InfoboxComponent,
    SpinnerComponent,
    DetailsCardComponent,
    OrganisationInfoComponent,
    UserGeneralInfoComponent,
    DemandeRattachementCardComponent,
    DemandeTraiteeCardComponent,
    DemandesHistoriqueComponent,
  ],
  templateUrl: './demande-acces-detail.component.html',
  styleUrl: './demande-acces-detail.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemandeAccesDetailComponent {
  private readonly _facade = inject(DemandeAccesDetailFacade);

  protected readonly isLoading = this._facade.isLoading;
  protected readonly hasError = this._facade.hasError;
  protected readonly fullName = this._facade.fullName;
  protected readonly generalInfo = this._facade.generalInfo;
  protected readonly organisationInfo = this._facade.organisationInfo;
  protected readonly pendingDemandes = this._facade.pendingDemandes;
  protected readonly pendingCount = this._facade.pendingCount;
  protected readonly acceptedDemandes = this._facade.acceptedDemandes;
  protected readonly acceptedCount = this._facade.acceptedCount;
  protected readonly refusedDemandes = this._facade.refusedDemandes;
  protected readonly refusedCount = this._facade.refusedCount;
  protected readonly roleOptions = this._facade.roleOptions;

  protected onRoleChange(demandeId: string, role: UserRole): void {
    this._facade.selectRole(demandeId, role);
  }

  protected onValidate(demande: DemandeRattachementView): void {
    void this._facade.acceptDemande(demande);
  }

  protected onRefuse(demande: DemandeRattachementView): void {
    void this._facade.refuseDemande(demande);
  }
}
