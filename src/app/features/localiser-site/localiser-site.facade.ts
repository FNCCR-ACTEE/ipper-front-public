import { computed, inject, Injectable, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { Parcelle } from '@domains/sites/site-creation.models';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { union, feature, featureCollection } from '@turf/turf';
import { MultiPolygon } from 'geojson';
import { Tools } from '@shared/tools/tools';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ModalService } from '@shared/components/modal/modal.service';
import { ConfirmOngoingLocalisationComponent } from './ui/confirm-ongoing-localisation/confirm-ongoing-localisation.component';
import { LocaliserSiteForm } from './localiser-site.form';
import { LocaliserSiteStore } from './localiser-site.store';

@Injectable()
export class LocaliserSiteFacade {
  private readonly _store = inject(LocaliserSiteStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _localiserSiteForm = inject(LocaliserSiteForm);
  private readonly _notification = inject(NotificationService);
  private readonly _modalService = inject(ModalService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _adressesApi = inject(AdressesApiService);

  public readonly isLoading = this._store.isInitialLoading;
  public readonly siteList = this._store.siteList;
  public readonly nonLocatedSiteList = this._store.nonLocatedSiteList;
  public readonly localizedSites = this._store.localizedSites;
  public readonly selectedLocalizedEmprise = this._store.selectedLocalizedEmprise;
  public readonly nonLocatedSiteLength = this._store.nonLocatedSiteLength;
  public readonly mapCenter = this._store.mapCenter;
  public readonly selectedSiteId = this._store.selectedSiteId;
  public readonly expandedSiteId = this._store.expandedSiteId;
  public readonly form = this._localiserSiteForm.form;

  private readonly _adresseSuggestions = AdressesUtils.adresseSuggestionsResource({
    enabled: () => this.form.parcelles().value().length > 0,
    references: () => this.form.parcelles().value(),
    rnbIds: () => [],
    fetchSuggestions: (query) => this._adressesApi.getAdresseSuggestions(query),
  });

  public readonly adresseOptions = computed(() =>
    AdressesUtils.toSuggestionOptions(this._adresseSuggestions.value()),
  );
  public readonly adresseSuggestionsEmpty = computed(() =>
    AdressesUtils.isSuggestionsEmpty(
      this.form.parcelles().value().length > 0,
      this._adresseSuggestions,
    ),
  );
  public readonly importAdresse = computed(() => {
    if (this.form.parcelles().value().length === 0) {
      return null;
    }
    const siteId = this.selectedSiteId();
    const site = this.nonLocatedSiteList().find((item) => item.id === siteId);
    const importAdress = AdressesUtils.formatAdresseFromImport(
      site?.adresseImport ?? null,
    );
    return importAdress || null;
  });
  public readonly currentAdresse = computed(
    () =>
      this.nonLocatedSiteList().find((site) => site.id === this.selectedSiteId())
        ?.adressePrincipale ?? null,
  );
  public readonly justValidatedSiteId = this._store.justValidatedSiteId;
  public readonly selectedParcelle = this._store.selectedParcelle;
  public readonly initialSelectedSiteId = signal(
    this._route.snapshot.queryParamMap.get('selectedSite'),
  );

  public readonly hasOngoingLocalisationInput = computed(
    () =>
      this.selectedParcelle() !== null ||
      this.form.parcelles().value().length > 0 ||
      this.form.adressePrincipale().value() !== null,
  );

  constructor() {
    const selectedSiteId = this.initialSelectedSiteId();
    if (selectedSiteId) {
      this.startPointingOnMap(selectedSiteId);
    }
  }

  public isAbandoned(): boolean {
    return this.hasOngoingLocalisationInput();
  }

  public setSelectedParcelle(parcelle: Parcelle | null): void {
    this._store.setSelectedParcelle(parcelle);

    if (!parcelle) {
      return;
    }

    const expandedSiteId = this.expandedSiteId();
    if (expandedSiteId && this.selectedSiteId() !== expandedSiteId) {
      this.startPointingOnMap(expandedSiteId);
    }
  }

  public leaveTunnel(): void {
    this._navigation.navigate(['sites']);
  }

  private hasPendingParcelleSelection(): boolean {
    return this.selectedParcelle() !== null;
  }

  public async selectSiteFromList(siteId: string): Promise<void> {
    if (this.expandedSiteId() === siteId) {
      if (this.selectedSiteId() === siteId) {
        return;
      }
      this.collapseSite();
      return;
    }

    const currentPointingId = this.selectedSiteId();
    const isSwitchingAway = !!currentPointingId && currentPointingId !== siteId;

    if (isSwitchingAway && this.hasOngoingLocalisationInput()) {
      const confirmed = await this._modalService.open<boolean>({
        type: 'open',
        component: ConfirmOngoingLocalisationComponent,
        title: 'Vous avez une saisie en cours',
        size: 'small',
        hideCloseButton: true,
      });

      if (!confirmed) {
        return;
      }

      this.expandSite(siteId);
      return;
    }

    if (this.hasPendingParcelleSelection() && currentPointingId !== siteId) {
      this.startPointingOnMap(siteId);
      return;
    }

    this.expandSite(siteId);
  }

  public expandSite(siteId: string): void {
    if (this._store.expandedSiteId() !== siteId) {
      this._localiserSiteForm.reset();
    }
    this._store.expandSite(siteId);
  }

  public collapseSite(): void {
    this._localiserSiteForm.reset();
    this._store.collapseSite();
  }

  public startPointingOnMap(siteId: string): void {
    this._localiserSiteForm.reset(siteId);
    this._store.startPointingSite(siteId);
  }

  public syncEmpriseFromParcelles(parcelles: Parcelle[]): void {
    const parcellesWithGeometry = parcelles.filter((parcelle) => parcelle.geom);
    if (parcellesWithGeometry.length === 0) {
      return;
    }

    let emprise = parcellesWithGeometry[0].geom!;
    for (let index = 1; index < parcellesWithGeometry.length; index += 1) {
      const unionResult = union(
        featureCollection([
          feature(emprise),
          feature(parcellesWithGeometry[index].geom!),
        ]),
      );
      if (unionResult) {
        emprise = Tools.convertToMultiPolygon(unionResult.geometry as MultiPolygon);
      }
    }

    this._localiserSiteForm.setEmprise(emprise);
  }

  public addParcelle(parcelle: Parcelle | null): void {
    if (parcelle) {
      this._localiserSiteForm.setParcelles([
        ...this.form.parcelles().value(),
        parcelle.referenceCadastrale,
      ]);
      if (parcelle.geom) {
        const empriseValue = this.form.emprise().value();
        if (empriseValue !== null) {
          const unionResult = union(
            featureCollection([feature(empriseValue), feature(parcelle.geom)]),
          );
          if (unionResult) {
            this._localiserSiteForm.setEmprise(
              Tools.convertToMultiPolygon(unionResult.geometry as MultiPolygon),
            );
          }
        } else {
          this._localiserSiteForm.setEmprise(parcelle.geom);
        }
      }
    }
  }

  public setParcelles(parcelles: string[]): void {
    this._localiserSiteForm.setParcelles(parcelles);
  }

  public async validateSite(): Promise<void> {
    const result = await this._store.saveLocalisation(this.form().value());
    if (result.status === 'success') {
      this._localiserSiteForm.reset();
      this._store.setSelectedParcelle(null);
      this._notification.success({
        label: 'Site localisé avec succès !',
        description: `Votre site ${result.value.nom} a bien été localisé.`,
      });
      this._store.selectSite(null);
    }
  }

  public clearJustValidated(): void {
    this._store.clearJustValidated();
  }
}
