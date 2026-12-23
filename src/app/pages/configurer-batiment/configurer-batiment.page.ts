import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReconfigurationBatimentComponent } from '@features/reconfiguration-batiment/ui/reconfiguration-batiment.component';

@Component({
  selector: 'ipper-configurer-batiment-page',
  imports: [ReconfigurationBatimentComponent],
  templateUrl: './configurer-batiment.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurerBatimentPage {
  public siteId = input.required<string>();
}
