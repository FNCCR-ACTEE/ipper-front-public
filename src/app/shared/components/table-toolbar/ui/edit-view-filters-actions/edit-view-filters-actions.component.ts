import { Component } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { DropoverItemComponent } from '@shared/components/dropovers/dropover-item/dropover-item.component';
import { DropoverComponent } from '@shared/components/dropovers/dropover/dropover.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CommonPopoverComponent } from '@shared/components/popover/common-popover.component';

@Component({
  selector: 'ipper-view-filters-actions',
  imports: [A11yModule, IconComponent, DropoverComponent, DropoverItemComponent],
  templateUrl: './edit-view-filters-actions.component.html',
})
export class EditViewFiltersActionsComponent extends CommonPopoverComponent {
  public save(): void {
    this.emit('save');
  }

  public createAnotherOne(): void {
    this.emit('createAnotherOne');
  }
}
