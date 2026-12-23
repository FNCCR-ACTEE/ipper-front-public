import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { submit } from '@angular/forms/signals';
import { NotificationService } from '@shared/components/notification/notification.service';
import { OpStore } from '@domains/op/op.store';
import {
  CONSENTEMENT_COLLECTE_STATUS,
  ConsentementCollecteCreate,
  DISTRIBUTOR,
} from '@domains/consentements/consentements.models';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { defaultPage } from '@core/navigation/default-page';
import { ApiBaseService, ApiErrorDetail } from '@core/services/api-base.service';
import { ConsentementsStore } from '@domains/consentements/consentements.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { ConsentementsFormService } from './form/consentements-form.service';
import { PartnersModalComponent } from './modals/partners-modal/partners-modal.component';

@Injectable()
export class ConsentementsFacade {
  private readonly _formService = inject(ConsentementsFormService);
  private readonly _opStore = inject(OpStore);
  private readonly _document = inject(DOCUMENT);
  private readonly _consentementStore = inject(ConsentementsStore);
  private readonly _notification = inject(NotificationService);
  private readonly _navigation = inject(NavigationService);
  private readonly _modal = injectModal();

  readonly form = this._formService.consentementsForm;

  leavePage(): void {
    this._navigation.goToPreviousMainPage();
  }

  scrollToConditions(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this._document.getElementById('consentements-conditions-anchor')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  viewConcernedPdls(): void {
    this._navigation.navigate([IpperRoutes.CONSENTEMENTS, 'points-de-livraison']);
  }

  viewPartners(): void {
    this._modal.open({
      type: 'open',
      component: PartnersModalComponent,
      title: 'Partenaires autorisés',
    });
  }

  closePartnersModal(): void {
    this._modal.close();
  }

  submitAuthorize(): void {
    const form = this._formService.consentementsForm;
    submit(form, {
      action: async () => {
        const consentement: ConsentementCollecteCreate = {
          opId: this._opStore.selectedOpId() ?? '',
          privacyNoticeAcknowledged: form.declareHolder().value(),
          dataCollectionAccepted: form.authorizeScope().value(),
        };
        const response = await this._consentementStore.collecte({
          distributor: DISTRIBUTOR.ENEDIS,
          consentement: consentement,
        });
        if (response.status === 'success') {
          if (response.value.status === CONSENTEMENT_COLLECTE_STATUS.ACTIVE) {
            this._notification.success({ label: 'Consentement donné avec succès.' });
            this._navigation.goTo(defaultPage);
          } else {
            this._notification.error({
              label:
                'La collecte de votre consentement a échoué. Veuillez essayer à nouveau.',
            });
          }
        } else if (response.status === 'error') {
          this._notification.error({
            label: 'La collecte de votre consentement a échoué.',
            description: ApiBaseService.isHttpError<ApiErrorDetail>(response.error)
              ? response.error.error.message
              : undefined,
          });
        }
      },
    });
  }
}
