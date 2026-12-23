import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { form, readonly } from '@angular/forms/signals';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { OpStore } from '@domains/op/op.store';
import {
  MANDATE_TYPE,
  BatimentsDistribution,
  PdlPayload,
  PointDeLivraison,
  SiteDistribution,
} from '@domains/pdls/models/pdls.model';
import {
  TYPE_RATTACHEMENT,
  TypeRattachement,
} from '@domains/pdls/models/pdl-type-rattachement.model';
import { AdressesStore } from '@domains/adresses/adresses.store';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import {
  PdlVerificationData,
  PdlVerificationResult,
} from '@domains/pdls/models/pdl-verification.model';
import { formatDateWithoutTime } from '@shared/tools/tools';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { isWaterMeter } from '@domains/pdls/pdls.utils';
import { PdlsApiService } from '@domains/pdls/pdls.api';
import { SiteStore } from '@domains/sites/sites.store';
import {
  BatimentFormDistribution,
  EMPTY_PDL_FORM_MODEL,
  FULL_SITE_PERCENTAGE,
  PdlFormModel,
  SiteFormDistribution,
} from './pdl-form.model';
import { pdlFormSchema } from './pdl-form.schema';
import { toArmoireFormModel, toArmoirePayload } from './armoire-form.utils';

@Injectable()
export class PdlSignalFormService {
  private readonly _opStore = inject(OpStore);
  private readonly _siteStore = inject(SiteStore);
  private readonly _batimentStore = inject(BatimentStore);
  private readonly _pdlsStore = inject(PdlsStore);
  private readonly _pdlsApiService = inject(PdlsApiService);
  private readonly _adressesStore = inject(AdressesStore);

  public readonly model = linkedSignal({
    source: () => this._batimentStore.batimentsEntityMap(),
    computation: (
      batimentsMap,
      previous: { value: PdlFormModel } | undefined,
    ): PdlFormModel => {
      const current = previous?.value ?? EMPTY_PDL_FORM_MODEL;
      const needsUpdate = current.distribution.items.some((item) => {
        const loaded = batimentsMap[item.siteId]?.batiments ?? [];
        return item.batiments.length === 0 && loaded.length > 0;
      });
      if (!needsUpdate) return current;
      return {
        ...current,
        distribution: {
          items: current.distribution.items.map((item) => {
            const loaded = batimentsMap[item.siteId]?.batiments ?? [];
            if (item.batiments.length === 0 && loaded.length > 0) {
              return {
                ...item,
                batiments: loaded.map((b) => ({
                  batimentId: b.id,
                  batimentName: b.nom ?? '',
                  percentage: '',
                })),
              };
            }
            return item;
          }),
        },
      };
    },
  });
  private readonly _readOnly = signal(false);
  private readonly _isUpdate = signal(false);
  private readonly _originalPdlIdentifier = signal<string | null>(null);
  public readonly repartitionType = signal<'site' | 'batiment'>('site');

  private readonly _armoireAdresseSearch = signal('');
  private readonly _armoireAdresseResource = AdressesUtils.banSearchResource({
    text: this._armoireAdresseSearch,
    search: (text) => this._adressesStore.searchBanAdresses(text),
  });
  public readonly armoireAdresseSuggestions = computed(() =>
    this._armoireAdresseResource.hasValue() ? this._armoireAdresseResource.value() : [],
  );

  public readonly typeEnergieInfo = computed(() => {
    const typeEnergies = this._pdlsStore.typeEnergiesValue() ?? [];
    return typeEnergies.find((te) => te.code === this.model().typeEnergie);
  });

  public readonly isWaterMeter = computed(() => isWaterMeter(this.typeEnergieInfo()));

  public readonly withPdlNumberVerification = computed(
    () => this.typeEnergieInfo()?.withPdlNumberVerification ?? false,
  );

  public readonly form = form(this.model, (p) => {
    pdlFormSchema(p, {
      opId: this._opStore.selectedOpId,
      isUpdate: this._isUpdate,
      repartitionType: this.repartitionType,
      withPdlNumberVerification: this.withPdlNumberVerification,
      originalPdlIdentifier: this._originalPdlIdentifier.asReadonly(),
    });
    readonly(p, () => this._readOnly());
  });

  public readonly isCheckingIdentifier = computed(() =>
    this.form.pdlIdentifier().pending(),
  );

  public readonly hasSiteRepartition = computed(() => {
    return this.form.distribution
      .items()
      .value()
      .some((siteDistribution) => siteDistribution.percentage);
  });

  public readonly hasBatimentRepartition = computed(() => {
    return this.form.distribution
      .items()
      .value()
      .some((siteDistribution) =>
        siteDistribution.batiments.some(
          (batimentDistribution) => batimentDistribution.percentage,
        ),
      );
  });

  public readonly hasContrat = computed(() => {
    const c = this.form.contrat;
    return (
      !c.identifiant().hidden() ||
      !c.fournisseur().hidden() ||
      !c.consommationAnnuelleReference().hidden() ||
      !c.profilConsommation().hidden() ||
      !c.optionTarifaire().hidden() ||
      !c.puissanceSouscrite().hidden() ||
      !c.tarif().hidden() ||
      !c.prestataireReseau().hidden() ||
      !c.sousStationAssociee().hidden() ||
      !c.dateDebut().hidden() ||
      !c.dateFin().hidden()
    );
  });

  public readonly missedPercentage = computed(() => {
    const type = this.repartitionType();
    return type === 'site'
      ? this.form.distribution
          .items()
          .value()
          .filter(
            (siteDitribution) =>
              !siteDitribution.percentage || siteDitribution.percentage === '0',
          ).length
      : this.form.distribution
          .items()
          .value()
          .filter((siteDitribution) =>
            siteDitribution.batiments.every(
              (batimentDistribution) =>
                !batimentDistribution.percentage ||
                batimentDistribution.percentage === '0',
            ),
          ).length;
  });

  public readonly totalPercentage = computed(() => {
    const type = this.repartitionType();
    return type === 'site'
      ? this.form.distribution
          .items()
          .value()
          .reduce(
            (result, distribution) => (result += Number(distribution.percentage)),
            0,
          )
      : this.form.distribution
          .items()
          .value()
          .reduce((result, distribution) => {
            const totalPercentForBatiments = distribution.batiments.reduce(
              (result, batiment) => (result += Number(batiment.percentage)),
              0,
            );
            return (result += totalPercentForBatiments);
          }, 0);
  });

  public setReadOnly(readOnly: boolean): void {
    this._readOnly.set(readOnly);
  }

  public switchRepartitionType(type: 'site' | 'batiment'): void {
    this.repartitionType.set(type);
  }

  public hydrate(pdl: PointDeLivraison): void {
    this._isUpdate.set(true);
    this._originalPdlIdentifier.set(pdl.pdlIdentifier ?? '');
    const distributionItems = pdl.distribution?.items ?? [];
    this.repartitionType.set(this.inferRepartitionType(distributionItems));
    this._pdlsStore.setSelectedSiteIdList(distributionItems.map((i) => i.siteId));
    this.model.set({
      typeEnergie: pdl.typeEnergie,
      pdlIdentifier: pdl.pdlIdentifier ?? '',
      estCommunicant: pdl.estCommunicant ?? false,
      customIdentifier: pdl.customIdentifier ?? '',
      unit: pdl.unit ?? null,
      volumeDeStockage: pdl.volumeDeStockage ? `${pdl.volumeDeStockage}` : '',
      marqueModele: pdl.marqueModele ?? '',
      dateMiseEnService: pdl.dateMiseEnService ? new Date(pdl.dateMiseEnService) : null,
      position: pdl.position?.coordinates
        ? [...pdl.position.coordinates].reverse().join(', ')
        : '',
      description: pdl.description ?? null,
      descriptionEquipements: pdl.descriptionEquipements ?? '',
      distributeurEau: pdl.distributeurEau ?? '',
      contrat: {
        identifiant: pdl.contrat?.identifiant ?? '',
        fournisseur: pdl.contrat?.fournisseur ?? '',
        dateDebut: pdl.contrat?.dateDebut ? new Date(pdl.contrat.dateDebut) : null,
        dateFin: pdl.contrat?.dateFin ? new Date(pdl.contrat.dateFin) : null,
        puissanceSouscrite: pdl.contrat?.puissanceSouscrite
          ? `${pdl.contrat?.puissanceSouscrite}`
          : '',
        tarif: pdl.contrat?.tarif ?? '',
        optionTarifaire: pdl.contrat?.optionTarifaire ?? '',
        prestataireReseau: pdl.contrat?.prestataireReseau ?? '',
        sousStationAssociee: pdl.contrat?.sousStationAssociee ?? '',
        consommationAnnuelleReference: pdl.contrat?.consommationAnnuelleReference
          ? `${pdl.contrat?.consommationAnnuelleReference}`
          : '',
        profilConsommation: pdl.contrat?.profilConsommation ?? '',
      },
      distribution: pdl.distribution
        ? {
            items: pdl.distribution.items.map((siteDistribution) => ({
              siteId: siteDistribution.siteId,
              siteName: siteDistribution.siteName,
              percentage: siteDistribution.percentage
                ? `${siteDistribution.percentage}`
                : '',
              batiments: this.mapDistributionBatiments(
                siteDistribution.siteId,
                siteDistribution.batiments,
              ),
            })),
          }
        : { items: [] },
      typeRattachement: pdl.typeRattachement,
      armoire: toArmoireFormModel(pdl.armoire),
    });
  }

  public setTypeEnergie(typeEnergie: string): void {
    const typeEnergieInfo = this._pdlsStore
      .typeEnergiesValue()
      ?.find((te) => te.code === typeEnergie);
    this.model.update((m) => ({
      ...EMPTY_PDL_FORM_MODEL,
      typeEnergie,
      unit: typeEnergieInfo?.defaultUnit ?? null,
      distribution: m.distribution,
    }));
  }

  public setTypeRattachement(typeRattachement: TypeRattachement): void {
    this.model.update((m) => ({ ...m, typeRattachement }));
  }

  public searchArmoireAdresse(text: string): void {
    this._armoireAdresseSearch.set(text);
  }

  public addSiteToDistribution(siteId: string): void {
    const site = this._siteStore.entityMap()[siteId];
    const batiments = this._batimentStore.batimentsEntityMap()[siteId]?.batiments ?? [];
    const newSiteDistribution: SiteFormDistribution = {
      siteId,
      siteName: site?.nom ?? '',
      percentage: '',
      batiments: batiments.map((b) => ({
        batimentId: b.id,
        batimentName: b.nom ?? '',
        percentage: '',
      })),
    };
    this._pdlsStore.setSelectedSiteIdList([
      ...this._pdlsStore.selectedSiteIdList(),
      siteId,
    ]);
    this.model.update((m) => ({
      ...m,
      distribution: {
        items: [...m.distribution.items, newSiteDistribution],
      },
    }));
  }

  public removeSiteFromDistribution(siteId: string): void {
    this._pdlsStore.setSelectedSiteIdList(
      this._pdlsStore.selectedSiteIdList().filter((id) => id !== siteId),
    );
    this.model.update((m) => ({
      ...m,
      distribution: {
        items: m.distribution.items.filter((item) => item.siteId !== siteId),
      },
    }));
  }

  public prefillSingleSiteDistribution(): void {
    const items = this.model().distribution.items;
    const isPrefillable =
      this.repartitionType() === 'site' &&
      items.length === 1 &&
      !items[0].percentage &&
      !this.hasBatimentRepartition();
    if (!isPrefillable) return;
    this.model.update((m) => ({
      ...m,
      distribution: {
        items: [{ ...m.distribution.items[0], percentage: FULL_SITE_PERCENTAGE }],
      },
    }));
  }

  public updateBatimentPercentage(batimentId: string, percentage: string): void {
    this.model.update((m) => ({
      ...m,
      distribution: {
        items: m.distribution.items.map((item) => ({
          ...item,
          batiments: item.batiments.map((b) =>
            b.batimentId === batimentId ? { ...b, percentage } : b,
          ),
        })),
      },
    }));
  }

  public async verifyPdlIdentifier(value: string): Promise<PdlVerificationResult> {
    const typeEnergie = this.typeEnergieInfo()?.category;
    if (!typeEnergie) throw new Error('No type energie selected');
    return this._pdlsApiService.verifyPdlIdentifier(value, typeEnergie);
  }

  public prefillFromVerification(value: string, data?: PdlVerificationData): void {
    this.model.update((m) => {
      const updated: PdlFormModel = { ...m, pdlIdentifier: value };
      if (!data) return updated;
      return {
        ...updated,
        estCommunicant: data.estCommunicant ?? EMPTY_PDL_FORM_MODEL.estCommunicant,
        marqueModele: data.marqueModele ?? EMPTY_PDL_FORM_MODEL.marqueModele,
        description: data.description ?? EMPTY_PDL_FORM_MODEL.description,
        contrat: {
          ...m.contrat,
          puissanceSouscrite:
            data.puissanceSouscrite !== null && data.puissanceSouscrite !== undefined
              ? String(data.puissanceSouscrite)
              : EMPTY_PDL_FORM_MODEL.contrat.puissanceSouscrite,
          tarif: data.tarif ?? EMPTY_PDL_FORM_MODEL.contrat.tarif,
        },
      };
    });
  }

  public clearPrefilledFields(): void {
    this.model.update((m) => ({
      ...m,
      pdlIdentifier: EMPTY_PDL_FORM_MODEL.pdlIdentifier,
      estCommunicant: EMPTY_PDL_FORM_MODEL.estCommunicant,
      marqueModele: EMPTY_PDL_FORM_MODEL.marqueModele,
      description: EMPTY_PDL_FORM_MODEL.description,
      contrat: {
        ...m.contrat,
        puissanceSouscrite: EMPTY_PDL_FORM_MODEL.contrat.puissanceSouscrite,
        tarif: EMPTY_PDL_FORM_MODEL.contrat.tarif,
      },
    }));
  }

  public reset(fromSite = false): void {
    const siteIds = fromSite ? this._pdlsStore.selectedSiteIdList() : [];
    if (!fromSite) {
      this._pdlsStore.setSelectedSiteIdList([]);
    }
    this.model.set({
      ...EMPTY_PDL_FORM_MODEL,
      distribution: {
        items: siteIds.map((siteId) => {
          const site = this._siteStore.entityMap()[siteId];
          const batiments =
            this._batimentStore.batimentsEntityMap()[siteId]?.batiments ?? [];
          return {
            siteId,
            siteName: site?.nom ?? '',
            percentage: '',
            batiments: batiments.map((b) => ({
              batimentId: b.id,
              batimentName: b.nom ?? '',
              percentage: '',
            })),
          };
        }),
      },
    });
    this._armoireAdresseSearch.set('');
  }

  public getPayload(): PdlPayload {
    const m = this.model();
    const isEclairagePublic = m.typeRattachement === TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE;
    const position = m.position
      ? {
          coordinates: m.position.split(',').map(Number).reverse() as [number, number],
          type: 'Point',
        }
      : null;
    const payload: PdlPayload = {
      id: '',
      opId: this._opStore.selectedOpId() ?? '',
      lastDataUpdate: null,
      typeEnergie: m.typeEnergie,
      customIdentifier: m.customIdentifier,
      position,
      description: m.description ?? '',
      estCommunicant: m.estCommunicant,
      distributeur: null,
      distributeurEau: this.isWaterMeter() ? m.distributeurEau || null : null,
      contrat: {
        identifiant: m.contrat.identifiant,
        fournisseur: m.contrat.fournisseur,
        dateDebut: m.contrat.dateDebut
          ? formatDateWithoutTime(m.contrat.dateDebut)
          : null,
        dateFin: m.contrat.dateFin ? formatDateWithoutTime(m.contrat.dateFin) : null,
        puissanceSouscrite: m.contrat.puissanceSouscrite
          ? Number(m.contrat.puissanceSouscrite)
          : null,
        optionTarifaire: m.contrat.optionTarifaire,
        tarif: m.contrat.tarif,
        prestataireReseau: m.contrat.prestataireReseau,
        sousStationAssociee: m.contrat.sousStationAssociee,
        consommationAnnuelleReference: m.contrat.consommationAnnuelleReference
          ? Number(m.contrat.consommationAnnuelleReference)
          : null,
        profilConsommation: m.contrat.profilConsommation,
      },
      distribution: {
        items: (isEclairagePublic ? [] : m.distribution.items).map(
          (siteDistribution) => ({
            siteId: siteDistribution.siteId,
            siteName: siteDistribution.siteName,
            percentage:
              this.repartitionType() === 'site'
                ? Number(siteDistribution.percentage ?? 0)
                : null,
            batiments:
              this.repartitionType() === 'batiment'
                ? siteDistribution.batiments.map((batimentDistribution) => ({
                    batimentName: batimentDistribution.batimentName,
                    batimentId: batimentDistribution.batimentId,
                    percentage: Number(batimentDistribution.percentage ?? 0),
                  }))
                : [],
          }),
        ),
      },
      typeRattachement: m.typeRattachement ?? TYPE_RATTACHEMENT.SITES_BATIMENTS,
      armoire: isEclairagePublic ? toArmoirePayload(m.armoire) : null,
      unit: m.unit ?? '',
      pdlIdentifier: m.pdlIdentifier,
      marqueModele: m.marqueModele,
      dateMiseEnService: m.dateMiseEnService
        ? formatDateWithoutTime(m.dateMiseEnService)
        : null,
      volumeDeStockage: m.volumeDeStockage ? Number(m.volumeDeStockage) : null,
      mandatStatus: m.estCommunicant ? MANDATE_TYPE.PENDING : MANDATE_TYPE.NOT_APPLICABLE,
      descriptionEquipements: m.descriptionEquipements,
    };
    return this.isWaterMeter() ? { ...payload, contrat: null } : payload;
  }

  private inferRepartitionType(items: SiteDistribution[]): 'site' | 'batiment' {
    if (items.length === 0) {
      return 'site';
    }
    return items.some((item) => item.percentage !== null) ? 'site' : 'batiment';
  }

  private mapDistributionBatiments(
    siteId: string,
    apiBatiments: BatimentsDistribution[],
  ): BatimentFormDistribution[] {
    if (apiBatiments.length > 0) {
      return apiBatiments.map((batimentDistribution) => ({
        batimentName: batimentDistribution.batimentName,
        batimentId: batimentDistribution.batimentId,
        percentage: batimentDistribution.percentage
          ? `${batimentDistribution.percentage}`
          : '',
      }));
    }

    const loaded = this._batimentStore.batimentsEntityMap()[siteId]?.batiments ?? [];
    return loaded.map((batiment) => ({
      batimentId: batiment.id,
      batimentName: batiment.nom ?? '',
      percentage: '',
    }));
  }
}
