import { Component } from '@angular/core';
import { BackToTopComponent } from '@shared/components/back-to-top/back-to-top.component';
import { PdlListFacade } from '@features/pdls/pdl-list.facade';
import { PdlListStore } from '@features/pdls/pdl-list.store';
import { providePdlsManageFilterViews } from '@features/pdls/pdl-list.providers';
import { RouterOutlet } from '@angular/router';
import { PdlTableComponent } from '../../features/pdls/ui/pdl-table/pdl-table.component';
import { PdlHeaderComponent } from '../../features/pdls/ui/pdl-header/pdl-header.component';

@Component({
  selector: 'ipper-pdl',
  imports: [PdlTableComponent, BackToTopComponent, PdlHeaderComponent, RouterOutlet],
  providers: [PdlListStore, providePdlsManageFilterViews(), PdlListFacade],
  templateUrl: './pdl-list.page.html',
  styleUrl: './pdl-list.page.less',
})
export class PdlListPage {}
