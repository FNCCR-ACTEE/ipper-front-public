import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { ASK_ADMIN_NOTE, EDIT_LIST_NOTE } from '../../collectivites-adherentes.texts';
import { filterCollectivites } from '../../collectivites-adherentes.utils';

@Component({
  selector: 'ipper-collectivites-declarees',
  templateUrl: './collectivites-declarees.component.html',
  styleUrl: './collectivites-declarees.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, IconComponent, InfoboxComponent, InputComponent, SirenPipe],
})
export class CollectivitesDeclareesComponent {
  private readonly _facade = inject(CollectivitesAdherentesFacade);
  private readonly _search = signal('');

  protected readonly searchField = form(this._search);
  protected readonly lastUpdateDate = this._facade.lastUpdateDate;
  protected readonly lastUpdateAuthor = this._facade.lastUpdateAuthor;
  protected readonly filteredCollectivites = computed(() =>
    filterCollectivites(this._facade.collectivites(), this._search()),
  );
  protected readonly note = computed(() =>
    this._facade.canEditList() ? EDIT_LIST_NOTE : ASK_ADMIN_NOTE,
  );

  protected clearSearch(): void {
    this._search.set('');
  }
}
