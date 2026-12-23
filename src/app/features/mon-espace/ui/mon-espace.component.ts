import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { MonEspaceFacade } from '../mon-espace.facade';
import { MonEspaceTabsComponent } from './mon-espace-tabs/mon-espace-tabs.component';

@Component({
  selector: 'ipper-mon-espace',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MonEspaceFacade],
  imports: [PageHeaderComponent, MonEspaceTabsComponent, RouterOutlet],
  templateUrl: './mon-espace.component.html',
  styleUrl: './mon-espace.component.less',
})
export class MonEspaceComponent {}
