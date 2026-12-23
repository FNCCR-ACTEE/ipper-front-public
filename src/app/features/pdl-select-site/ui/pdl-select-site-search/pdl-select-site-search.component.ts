import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, tap } from 'rxjs';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PdlSelectSiteFacade } from '../../pdl-select-site.facade';

@Component({
  selector: 'ipper-pdl-select-site-search',
  imports: [ReactiveFormsModule, InputComponent, IconComponent],
  templateUrl: './pdl-select-site-search.component.html',
  styleUrl: './pdl-select-site-search.component.less',
})
export class PdlSelectSiteSearchComponent {
  private readonly _pdlSelectSiteFacade = inject(PdlSelectSiteFacade);

  protected readonly searchQuery = new FormControl<string>(
    this._pdlSelectSiteFacade.searchQuery() || '',
    { nonNullable: true },
  );
  protected readonly resultsCount = this._pdlSelectSiteFacade.resultsCount;

  constructor() {
    this.searchQuery.valueChanges
      .pipe(
        debounceTime(200),
        tap((value) => this._pdlSelectSiteFacade.setSearchQuery(value)),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  public clearSearch(): void {
    this.searchQuery.patchValue('');
  }
}
