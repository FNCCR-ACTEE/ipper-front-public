import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, take } from 'rxjs';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { NgPlural, NgPluralCase } from '@angular/common';
import {
  AdresseResponse,
  DefinitionParcelleAutoComplete,
} from './definition-parcelle.autocomplete';

@Component({
  selector: 'ipper-definition-parcelles',
  imports: [
    ReactiveFormsModule,
    ListboxComponent,
    ListboxItemComponent,
    NgPlural,
    NgPluralCase,
    ButtonLinkComponent,
    IconComponent,
    InputComponent,
    BadgeComponent,
  ],
  providers: [DefinitionParcelleAutoComplete],
  templateUrl: './definition-parcelles.component.html',
  styleUrl: './definition-parcelles.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DefinitionParcellesComponent implements OnInit {
  readonly parcelles = input.required<string[]>();
  /** Valeur initiale de la recherche d'adresse (ex : adresse d'un site existant). */
  readonly initialSearch = input<string>('');
  readonly initialParcelles = input<string[]>([]);

  readonly addressSet = output<[number, number]>();
  readonly parcelleRemoved = output<string>();
  readonly parcelleRestored = output<string>();
  /** Émis à la première saisie dans la recherche d'adresse. */
  readonly searchStarted = output<void>();

  private readonly _searchListbox = viewChild('searchListbox', {
    read: ElementRef,
  });

  private _autoCompleteService = inject(DefinitionParcelleAutoComplete);

  /**
   * Parcelles initiales (conservées ou supprimées) à leur place, puis les ajoutées.
   * Sans parcelles initiales (création de site), aucune n'est marquée comme ajoutée.
   */
  protected readonly parcelleItems = computed(() => {
    const parcelles = this.parcelles();
    const initialParcelles = this.initialParcelles();
    const current = new Set(parcelles);
    const initial = new Set(initialParcelles);
    const hasInitialParcelles = initialParcelles.length > 0;
    return [
      ...initialParcelles.map((reference) => ({
        reference,
        removed: !current.has(reference),
        added: false,
      })),
      ...parcelles
        .filter((reference) => !initial.has(reference))
        .map((reference) => ({ reference, removed: false, added: hasInitialParcelles })),
    ];
  });

  private _lastSelectedAdressCoordinates = signal<[number, number] | null>(null);
  public adresseSearch = this._autoCompleteService.searchQuery;
  public adressesResponse = this._autoCompleteService.searchResult;
  public adresseFound = this._autoCompleteService.adresseFound;

  constructor() {
    this.adresseSearch.valueChanges
      .pipe(
        filter((value) => !!value),
        take(1),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.searchStarted.emit());
  }

  ngOnInit(): void {
    const search = this.initialSearch();
    if (search) {
      // Sans émettre : ni recherche d'autocomplétion, ni `searchStarted`.
      this.adresseSearch.setValue(search, { emitEvent: false });
      this._autoCompleteService.setAdresseFound();
    }
  }

  /**
   * Applique l'adresse trouvée à la barre de recherche et trigger le centrage de la map
   */
  public setAddress(adresse: AdresseResponse): void {
    this.adresseSearch.patchValue(adresse.fulltext);
    this._lastSelectedAdressCoordinates.set([adresse.x, adresse.y]);
    this._autoCompleteService.setAdresseFound();
    this.addressSet.emit([adresse.x, adresse.y]);
  }

  public deleteParcelleFromSelection(parcelle: string): void {
    this.parcelleRemoved.emit(parcelle);
  }

  public restoreParcelle(parcelle: string): void {
    this.parcelleRestored.emit(parcelle);
  }

  public onEnterKey(e: Event): void {
    e.preventDefault();
    const lastSelectedAdressCoordinates = this._lastSelectedAdressCoordinates();
    if (this.adressesResponse()?.length > 0 && !this.adresseFound()) {
      this.focusFirstResult();
    } else if (lastSelectedAdressCoordinates !== null) {
      this.addressSet.emit([
        lastSelectedAdressCoordinates[0],
        lastSelectedAdressCoordinates[1],
      ]);
    }
  }

  public onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && this.adressesResponse()?.length > 0) {
      event.preventDefault();
      this.focusFirstResult();
    }
  }

  private focusFirstResult(): void {
    const listbox = this._searchListbox()?.nativeElement as HTMLElement | undefined;
    listbox?.querySelector<HTMLElement>('.actee-listbox-item')?.focus();
  }

  clearSearch(): void {
    this.adresseSearch.reset();
  }
}
