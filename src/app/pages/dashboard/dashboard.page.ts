import { Component, inject } from '@angular/core';
import { NeedHelpCardComponent } from '@features/contact/ui/need-help-card/need-help-card.component';
import { DashboardCtasComponent } from '@features/dashboard/ui/dashboard-ctas/ui/dashboard-ctas.component';
import { DashboardKpisComponent } from '@features/dashboard/ui/dashboard-kpis/ui/dashboard-kpis.component';
import { DashboardTodoFacade } from '@features/dashboard/ui/dashboard-todo/dashboard-todo.facade';
import { DashboardTodoComponent } from '@features/dashboard/ui/dashboard-todo/ui/dashboard-todo.component';
import { WelcomeTutorialStepsStore } from '@features/welcome-tutorial/welcome-tutorial-steps.store';
import { WelcomeTutorialFacade } from '@features/welcome-tutorial/welcome-tutorial.facade';
import { WelcomeTutorialButtonComponent } from '@features/welcome-tutorial/ui/welcome-tutorial-button/welcome-tutorial-button.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { BandeauConsentementComponent } from '@features/bandeau-consentement/ui/bandeau-consentement.component';
import { BandeauConsentementFacade } from '@features/bandeau-consentement/bandeau-consentement.facade';
import { BandeauConsentementStore } from '@features/bandeau-consentement/bandeau-consentement.store';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { provideCollectivitesAdherentes } from '@features/collectivites-adherentes/collectivites-adherentes.providers';
import { EncartCollectivitesAdherentesComponent } from '@features/collectivites-adherentes/ui/encart-collectivites-adherentes/encart-collectivites-adherentes.component';

@Component({
  selector: 'ipper-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.less'],
  imports: [
    PageHeaderComponent,
    DashboardCtasComponent,
    DashboardKpisComponent,
    NeedHelpCardComponent,
    DashboardTodoComponent,
    BandeauConsentementComponent,
    EncartCollectivitesAdherentesComponent,
    WelcomeTutorialButtonComponent,
  ],
  providers: [
    BandeauConsentementFacade,
    BandeauConsentementStore,
    ProposerAdministrateurFacade,
    provideCollectivitesAdherentes(),
    WelcomeTutorialFacade,
    WelcomeTutorialStepsStore,
  ],
})
export class DashboardPage {
  private readonly _facade = inject(DashboardTodoFacade);
  protected readonly hasTodo = this._facade.hasTodo;
}
