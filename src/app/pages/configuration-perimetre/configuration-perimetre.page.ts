import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { ConfigurationPerimetreStore } from '@features/configuration-perimetre/configuration-perimetre.store';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import { ChildrenListComponent } from '@features/configuration-perimetre/ui/children-list/children-list.component';
import { ConfigurationPerimetreFooterComponent } from '@features/configuration-perimetre/ui/footer/footer.component';
import { ResultatImportComponent } from '@features/configuration-perimetre/ui/resultat-import/resultat-import.component';

@Component({
  selector: 'ipper-configuration-perimetre-page',
  templateUrl: './configuration-perimetre.page.html',
  styleUrl: './configuration-perimetre.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IconComponent,
    ButtonDirective,
    InfoboxComponent,
    LinkComponent,
    ChildrenListComponent,
    ConfigurationPerimetreFooterComponent,
    ResultatImportComponent,
  ],
  providers: [ConfigurationPerimetreStore, ConfigurationPerimetreFacade],
})
export class ConfigurationPerimetrePage {
  private readonly _facade = inject(ConfigurationPerimetreFacade);
  protected readonly op = this._facade.op;
  protected readonly hasResultatImport = this._facade.hasResultatImport;
  protected readonly isEditMode = this._facade.isEditMode;
  protected readonly isDeclarationStatusResolved =
    this._facade.isDeclarationStatusResolved;
  readonly id = input.required<string>();

  constructor() {
    effect(() => {
      this._facade.loadTree(this.id());
    });
    inject(DestroyRef).onDestroy(() => this._facade.leaveScreen());
  }

  protected goToPreviousPage(): void {
    this._facade.exit();
  }
}
