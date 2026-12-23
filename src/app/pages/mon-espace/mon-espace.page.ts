import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MonEspaceComponent } from '@features/mon-espace/ui/mon-espace.component';

@Component({
  selector: 'ipper-mon-espace-page',
  imports: [MonEspaceComponent],
  templateUrl: './mon-espace.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonEspacePage {}
