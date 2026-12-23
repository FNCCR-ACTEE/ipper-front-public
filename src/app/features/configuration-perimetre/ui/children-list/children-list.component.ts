import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  linkedSignal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';

@Component({
  selector: 'ipper-children-list',
  templateUrl: './children-list.component.html',
  styleUrl: './children-list.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
    InputComponent,
    FormField,
    FieldLabelComponent,
  ],
})
export class ChildrenListComponent {
  private readonly _facade = inject(ConfigurationPerimetreFacade);
  private readonly _searchModel = linkedSignal<string, string>({
    source: this._facade.searchQuery,
    computation: (query, previous) => (query === '' ? '' : (previous?.value ?? query)),
  });

  protected readonly searchField = form(this._searchModel);
  protected readonly op = this._facade.op;
  protected readonly children = this._facade.children;

  constructor() {
    effect(() => {
      this._facade.setSearchQuery(this._searchModel());
    });
  }

  protected clearSearchQuery(): void {
    this._searchModel.set('');
  }

  protected openRemplacerListe(): void {
    this._facade.openRemplacerListeModal();
  }
}
