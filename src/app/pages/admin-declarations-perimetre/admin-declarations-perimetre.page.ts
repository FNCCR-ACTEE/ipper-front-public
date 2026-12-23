import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DeclarationsPerimetreComponent } from '@features/declarations-perimetre/ui/declarations-perimetre.component';

@Component({
  selector: 'ipper-admin-declarations-perimetre-page',
  imports: [DeclarationsPerimetreComponent],
  template: `<ipper-declarations-perimetre />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDeclarationsPerimetrePage {}
