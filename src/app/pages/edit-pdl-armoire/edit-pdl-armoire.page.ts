import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { EditPdlArmoireFacade } from '@features/edit-pdl-armoire/edit-pdl-armoire.facade';
import { EditPdlArmoireStore } from '@features/edit-pdl-armoire/edit-pdl-armoire.store';
import { EditPdlArmoireComponent } from '@features/edit-pdl-armoire/ui/edit-pdl-armoire.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TunnelModalHeaderComponent } from '@shared/components/tunnel-modal/tunnel-modal-header.component';
import { TunnelModalComponent } from '@shared/components/tunnel-modal/tunnel-modal.component';
import { FooterTunnelDirective } from '@shared/components/tunnel/footer-tunnel.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'ipper-edit-pdl-armoire-page',
  imports: [
    ButtonDirective,
    EditPdlArmoireComponent,
    FooterTunnelDirective,
    IconComponent,
    TooltipDirective,
    TunnelModalComponent,
    TunnelModalHeaderComponent,
  ],
  templateUrl: './edit-pdl-armoire.page.html',
  styleUrl: './edit-pdl-armoire.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [PdlSignalFormService, EditPdlArmoireStore, EditPdlArmoireFacade],
})
export class EditPdlArmoirePage {
  private readonly _facade = inject(EditPdlArmoireFacade);

  readonly pdlId = input.required<string>();

  protected readonly canSave = this._facade.canSave;
  protected readonly isArmoireCleared = this._facade.isArmoireCleared;

  constructor() {
    afterNextRender({
      earlyRead: () => {
        this._facade.init(this.pdlId());
      },
    });
  }

  protected quitWithoutSaving(): void {
    this._facade.quitWithoutSaving();
  }

  protected save(): void {
    void this._facade.save();
  }
}
