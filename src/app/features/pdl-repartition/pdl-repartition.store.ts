import { computed, inject } from '@angular/core';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SiteStore } from '@domains/sites/sites.store';
import { Usage } from '@shared/tools/usages.utils';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';

export const PdlRepartitionStore = signalStore(
  withProps(() => ({
    _siteStore: inject(SiteStore),
    _batimentStore: inject(BatimentStore),
    _pdlFormService: inject(PdlSignalFormService),
  })),
  withMethods((store) => ({
    getSiteList: (siteNames: string[]) => {
      const sites = store._siteStore.entities();
      const batiments = store._batimentStore.batimentsEntityMap();
      const result: Record<
        string,
        {
          surfaceTotale: number;
          usage: Usage | null;
          batiments: { id: string; surface: number }[];
        }
      > = {};
      if (sites && batiments) {
        siteNames.forEach((name) => {
          const site = sites.find((site) => site.nom === name);
          if (!site) {
            result[name] = { surfaceTotale: 0, usage: null, batiments: [] };
            return;
          }
          const siteBatiments = batiments[site.id]?.batiments ?? [];
          result[name] = {
            surfaceTotale: site.surfaceTotale ?? 0,
            usage: site.usagePrincipal || null,
            batiments: siteBatiments.map((batiment) => ({
              id: batiment.id,
              surface: batiment.surfacePlancher ?? 0,
            })),
          };
        });
      }
      return result;
    },
  })),
  withComputed((store) => ({
    siteBars: computed(() => {
      const form = store._pdlFormService.form.distribution.items().value();
      const isBatiment = store._pdlFormService.repartitionType() === 'batiment';
      const siteList = store.getSiteList(form.map((repartition) => repartition.siteName));
      return form
        .map((repartition) => ({
          siteName: repartition.siteName,
          percentage: isBatiment
            ? repartition.batiments.reduce(
                (sum, batiment) => sum + (Number(batiment.percentage) || 0),
                0,
              )
            : Number(repartition.percentage) || 0,
          usage: siteList[repartition.siteName]?.usage ?? null,
        }))
        .filter((bar) => bar.percentage > 0);
    }),
  })),
);
