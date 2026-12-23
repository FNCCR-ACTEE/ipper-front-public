import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { catchError, map, of, switchMap, tap } from 'rxjs';

export interface AdresseResponse {
  country: string;
  city: string;
  x: number;
  y: number;
  zipcode: string;
  street: string;
  classification: number;
  kind: string;
  fulltext: string;
}

@Injectable()
export class DefinitionParcelleAutoComplete {
  private _httpClient = inject(HttpClient);
  public adresseFound = signal(false);
  public readonly searchQuery = new FormControl('');
  public readonly searchResult = toSignal(
    this.searchQuery.valueChanges.pipe(
      tap(() => this.adresseFound.set(false)),
      switchMap((value) => {
        if (value === null || value === undefined || value === '') {
          return of({ results: [] });
        }
        if (value?.length > 3) {
          return this._httpClient
            .get<{ results: AdresseResponse[] }>(
              'https://data.geopf.fr/geocodage/completion',
              {
                params: {
                  text: value,
                },
              },
            )
            .pipe(
              catchError(() => {
                return of({ results: [] });
              }),
            );
        }
        return of({ results: [] });
      }),
      map((response) => {
        return response.results;
      }),
    ),
    { initialValue: [] },
  );

  public setAdresseFound(): void {
    this.adresseFound.set(true);
  }
}
