import { Provider } from '@angular/core';
import { BatimentFormSchema } from '@domains/batiment/batiment.schema';
import { SiteFormSchema } from '@domains/sites/site-creation.schema';
import { ReconfigurationParcellesFacade } from '@features/reconfiguration-parcelles/reconfiguration-parcelles.facade';
import { ReconfigurationParcellesFormService } from '@features/reconfiguration-parcelles/reconfiguration-parcelles.form';
import { ReconfigurationParcellesStore } from '@features/reconfiguration-parcelles/reconfiguration-parcelles.store';

export function provideConfigurerParcellePage(): Provider[] {
  return [
    ReconfigurationParcellesStore,
    ReconfigurationParcellesFacade,
    ReconfigurationParcellesFormService,
    SiteFormSchema,
    BatimentFormSchema,
  ];
}
