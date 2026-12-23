import { Component } from '@angular/core';
import { OrganismesPublicsFacade } from '@features/organismes-publics/organismes-publics.facade';
import { OrganismesPublicsStore } from '@features/organismes-publics/organismes-publics.store';
import { OpSelectionListComponent } from '@features/organismes-publics/ui/op-selection-list/op-selection-list.component';

@Component({
  selector: 'ipper-organismes-publics',
  imports: [OpSelectionListComponent],
  providers: [OrganismesPublicsStore, OrganismesPublicsFacade],
  template: '<ipper-op-selection-list />',
})
export class OrganismesPublicsPage {}
