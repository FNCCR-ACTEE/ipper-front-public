import { computed, inject, Injectable } from '@angular/core';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { Usage, UsagesUtils } from '@shared/tools/usages.utils';
import { PdlRepartitionStore } from './pdl-repartition.store';

@Injectable()
export class PdlRepartitionFacade {
  private readonly _store = inject(PdlRepartitionStore);
  private readonly _pdlFormService = inject(PdlSignalFormService);

  public readonly repartitionForm = this._pdlFormService.form.distribution.items;
  public readonly repartitionType = this._pdlFormService.repartitionType;
  public readonly hasSiteRepartition = this._pdlFormService.hasSiteRepartition;
  public readonly hasBatimentRepartition = this._pdlFormService.hasBatimentRepartition;
  public readonly totalPercent = this._pdlFormService.totalPercentage;
  public readonly visibleSites = computed(() =>
    this.repartitionForm().value().slice(0, 3),
  );
  public readonly remainingSitesCount = computed(() =>
    Math.max(0, this.repartitionForm().value().length - 3),
  );
  public readonly siteList = computed(() => {
    const repartitionForm = this.repartitionForm().value();
    return this._store.getSiteList(
      repartitionForm.map((repartition) => repartition.siteName),
    );
  });

  public readonly siteSummaries = computed(() => {
    const siteList = this.siteList();
    return this.repartitionForm()
      .value()
      .map((repartition) => {
        const site = siteList[repartition.siteName];
        return {
          surface: site?.surfaceTotale ?? 0,
          color: site?.usage ? UsagesUtils.getUsageColor(site.usage) : null,
          percentage: repartition.batiments.reduce(
            (sum, batiment) => sum + (Number(batiment.percentage) || 0),
            0,
          ),
        };
      });
  });

  public readonly siteBars = this._store.siteBars;
  public readonly remainingPercent = computed(() =>
    Math.max(0, 100 - this.totalPercent()),
  );

  public getSiteUsage(siteName: string): Usage | null {
    return this.siteList()[siteName]?.usage ?? null;
  }

  public getBatimentSurface(siteName: string, batimentId: string): number {
    const site = this.siteList()[siteName];
    const batiment = site?.batiments.find((bat) => bat.id === batimentId);
    return batiment?.surface ?? 0;
  }
}
