import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReconfigurationParcellesComponent } from '@features/reconfiguration-parcelles/ui/reconfiguration-parcelles.component';
import { provideConfigurerParcellePage } from './configurer-parcelles.providers';

@Component({
  selector: 'ipper-configurer-parcelles-page',
  imports: [ReconfigurationParcellesComponent],
  providers: provideConfigurerParcellePage(),
  templateUrl: './configurer-parcelles.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurerParcellesPage {
  public siteId = input.required<string>();
}
