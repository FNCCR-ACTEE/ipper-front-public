import { inject } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { signalStore, withMethods } from '@ngrx/signals';
import { catchError, EMPTY, filter, from, Observable, switchMap, tap } from 'rxjs';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { ModalService } from '@shared/components/modal/modal.service';
import {
  ConfirmDeleteEntityComponent,
  ConfirmDeleteEntityData,
} from '@shared/modals/confirm-delete-entity/confirm-delete-entity.component';
import { LivraisonCreationComponent } from '@shared/modals/livraison-creation/livraison-creation.component';
import {
  LivraisonModalAction,
  LivraisonModalInput,
  LivraisonModalOutput,
} from '@shared/modals/livraison-creation/livraison-form.types';
import { withResource } from '@shared/tools/signal-store-features';
import { formatDateWithoutTime } from '@shared/tools/tools';
import { PdlLivraisonsApiService } from './livraisons-pdl-api.service';
import { LivraisonCreate, LivraisonResponse } from './livraisons-pdl-types';

export const PdlLivraisonsStore = signalStore(
  withResource(() => inject(PdlLivraisonsApiService).pdlLivraisonsResources, {
    name: 'livraisons',
  }),
  withResource(() => inject(PdlLivraisonsApiService).pdlLivraisonsKpiResource, {
    name: 'livraisonsKpi',
  }),
  withResource(() => inject(PdlLivraisonsApiService).pdlAnnualLivraisonsResource, {
    name: 'annualLivraisons',
  }),
  withMethods(
    (
      _store,
      api = inject(PdlLivraisonsApiService),
      modalService = inject(ModalService),
      pdlStore = inject(PdlsStore),
      notificationService = inject(NotificationService),
    ) => ({
      addLivraison(data: LivraisonCreate): Observable<LivraisonResponse> {
        return api.createLivraison(data).pipe(tap(() => modalService.close()));
      },

      editLivraison(
        livraisonId: string,
        data: LivraisonCreate,
      ): Observable<LivraisonResponse> {
        return api.editLivraison(livraisonId, data).pipe(tap(() => modalService.close()));
      },

      enterLivraison(pdl: PointDeLivraison): void {
        const typeEnergie = pdlStore
          .typeEnergiesValue()
          ?.find((t) => t.code === pdl.typeEnergie);

        from(
          modalService.open<LivraisonModalOutput, LivraisonModalInput>({
            type: 'open',
            component: LivraisonCreationComponent,
            title: 'Ajouter une livraison',
            size: 'small',
            data: {
              typeEnergie: pdl.typeEnergie,
              defaultUnit: pdl.unit ?? typeEnergie?.defaultUnit ?? '',
              unitOptions: typeEnergie?.units ?? [],
              editMode: false,
            },
          }),
        )
          .pipe(
            filter((result): result is LivraisonModalOutput => !!result),
            switchMap((result) => {
              const livraisonData: LivraisonCreate = {
                pdlId: pdl.id!,
                dateLivraison: formatDateWithoutTime(result.data.dateLivraison!),
                quantiteLivree: result.data.quantiteLivree!,
                unit: result.data.unite,
                cout: result.data.coutTTC ?? null,
                stockAvantLivraison: result.data.stockAvantLivraison ?? null,
              };
              return this.addLivraison(livraisonData).pipe(
                tap(() => {
                  if (result.action === LivraisonModalAction.ValidateAndAdd) {
                    this.enterLivraison(pdl);
                  }
                }),
              );
            }),
          )
          .subscribe();
      },

      editEnterLivraison(livraison: LivraisonResponse, pdl: PointDeLivraison): void {
        const typeEnergie = pdlStore
          .typeEnergiesValue()
          ?.find((t) => t.code === pdl.typeEnergie);

        const modalInput: LivraisonModalInput = {
          typeEnergie: pdl.typeEnergie,
          defaultUnit: pdl.unit ?? typeEnergie?.defaultUnit ?? '',
          unitOptions: typeEnergie?.units ?? [],
          livraison: {
            dateLivraison: new Date(livraison.dateLivraison),
            quantiteLivree: livraison.quantiteLivree,
            unite: livraison.unit,
            coutTTC: livraison.cout,
            stockAvantLivraison: livraison.stockAvantLivraison,
          },
          editMode: true,
        };

        from(
          modalService.open<LivraisonModalOutput, LivraisonModalInput>({
            type: 'open',
            component: LivraisonCreationComponent,
            title: 'Modifier une livraison',
            size: 'small',
            data: modalInput,
          }),
        )
          .pipe(
            filter((result): result is LivraisonModalOutput => !!result),
            switchMap((result) => {
              const livraisonData: LivraisonCreate = {
                pdlId: pdl.id!,
                dateLivraison: formatDateWithoutTime(result.data.dateLivraison!),
                quantiteLivree: result.data.quantiteLivree!,
                unit: result.data.unite,
                cout: result.data.coutTTC ?? null,
                stockAvantLivraison: result.data.stockAvantLivraison ?? null,
              };

              return this.editLivraison(livraison.id, livraisonData);
            }),
          )
          .subscribe();
      },

      deleteLivraison(livraisonId: string): void {
        from(
          modalService.open<boolean, ConfirmDeleteEntityData>({
            type: 'open',
            component: ConfirmDeleteEntityComponent,
            title: 'Supprimer la livraison',
            size: 'small',
            data: {
              message:
                'Êtes-vous sûr(e) de vouloir supprimer cette livraison ? Cette action est irréversible.',
            },
          }),
        )
          .pipe(
            filter((confirmed): confirmed is true => confirmed === true),
            switchMap(() => api.deleteLivraison(livraisonId)),
            tap(() => {
              notificationService.success({
                description: 'La livraison a été supprimée avec succès.',
              });
            }),
            catchError(() => {
              notificationService.error({
                description:
                  'Une erreur est survenue lors de la suppression. Veuillez réessayer.',
              });
              return EMPTY;
            }),
          )
          .subscribe();
      },
    }),
  ),
);
