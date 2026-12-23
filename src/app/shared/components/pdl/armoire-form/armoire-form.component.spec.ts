import { Component, input, inputBinding, outputBinding, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import {
  ArmoireFormModel,
  EMPTY_ARMOIRE_FORM_MODEL,
} from '@domains/pdls/form/armoire-form.model';
import { armoireFormSchema } from '@domains/pdls/form/armoire-form.schema';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { MapComponent } from '@shared/components/map/map.component';
import {
  ADRESSE_ZOOM,
  FRANCE_CENTER_COORDINATES,
  FRANCE_ZOOM,
  MapView,
} from '@shared/components/map/map.service';
import { ArmoireFormComponent } from './armoire-form.component';

@Component({ selector: 'ipper-map', template: '' })
class MapStubComponent {
  readonly showMap = input(false);
  readonly view = input<MapView | null>(null);
}

const ADRESSE: AdresseBan = {
  cleInteropBan: '49328_1234_00023',
  numero: 23,
  rep: null,
  nomVoie: 'rue d’Orléans',
  codePostal: '49400',
  codeInsee: '49328',
  nomCommune: 'Saumur',
  position: { type: 'Point', coordinates: [-0.0761, 47.2597] },
};

describe('ArmoireFormComponent', () => {
  let fixture: ComponentFixture<ArmoireFormComponent>;
  let model: ReturnType<typeof signal<ArmoireFormModel>>;
  let armoireForm: FieldTree<ArmoireFormModel>;
  let suggestions: ReturnType<typeof signal<AdresseBan[]>>;
  let searches: string[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArmoireFormComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    })
      .overrideComponent(ArmoireFormComponent, {
        remove: { imports: [MapComponent] },
        add: { imports: [MapStubComponent] },
      })
      .compileComponents();

    model = signal<ArmoireFormModel>(EMPTY_ARMOIRE_FORM_MODEL);
    armoireForm = TestBed.runInInjectionContext(() => form(model, armoireFormSchema));
    suggestions = signal<AdresseBan[]>([]);
    searches = [];

    fixture = TestBed.createComponent(ArmoireFormComponent, {
      bindings: [
        inputBinding('form', () => armoireForm),
        inputBinding('adresseSuggestions', suggestions),
        outputBinding<string>('adresseSearchChange', (text) => searches.push(text)),
      ],
    });
    await fixture.whenStable();
  });

  const query = <T extends HTMLElement>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector);

  const searchInput = (): HTMLInputElement =>
    query<HTMLInputElement>('[data-test="armoire-adresse-search"] input')!;

  const mapView = (): MapView | null =>
    fixture.debugElement
      .query((el) => el.componentInstance instanceof MapStubComponent)
      .componentInstance.view();

  const FRANCE_VIEW: MapView = { center: FRANCE_CENTER_COORDINATES, zoom: FRANCE_ZOOM };

  const typeAdresse = async (text: string): Promise<void> => {
    const inputElement = searchInput();
    inputElement.value = text;
    inputElement.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  const selectFirstSuggestion = async (): Promise<void> => {
    suggestions.set([ADRESSE]);
    await typeAdresse('23 rue');
    query<HTMLButtonElement>('[data-test="armoire-adresse-suggestion"]')!.click();
    await fixture.whenStable();
  };

  it('should be valid with both fields empty', () => {
    expect(armoireForm().valid()).toBe(true);
    expect(query('[data-test="armoire-map-point"]')).toBeNull();
  });

  it('should show the whole of France with the empty preview before any address', () => {
    expect(mapView()).toEqual(FRANCE_VIEW);
    expect(query('[data-test="armoire-map-empty"]')?.textContent).toContain(
      'Aperçu de l’emplacement',
    );
  });

  it('should bind the armoire name to the form', async () => {
    const nomInput = query<HTMLInputElement>('[data-test="armoire-nom"] input')!;
    nomInput.value = 'Armoire de la plage';
    nomInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(model().nom).toBe('Armoire de la plage');
  });

  it('should emit the typed address search without saving it', async () => {
    await typeAdresse('23 rue');

    expect(searches).toEqual(['23 rue']);
    expect(model().adresse).toBeNull();
  });

  it('should list the suggestions of the typed search', async () => {
    suggestions.set([
      ADRESSE,
      { ...ADRESSE, cleInteropBan: '49328_1234_00025', numero: 25 },
    ]);
    await typeAdresse('rue d’Orléans');

    expect(
      fixture.nativeElement.querySelectorAll('[data-test="armoire-adresse-suggestion"]'),
    ).toHaveLength(2);
  });

  it('should not list suggestions before anything is typed', async () => {
    suggestions.set([ADRESSE]);
    await fixture.whenStable();

    expect(query('[data-test="armoire-adresse-suggestions"]')).toBeNull();
  });

  it('should save the chosen suggestion and place the point on the map', async () => {
    await selectFirstSuggestion();

    expect(model().adresse).toEqual(ADRESSE);
    expect(searchInput().value).toBe('23, rue d’Orléans 49400 Saumur');
    expect(query('[data-test="armoire-adresse-suggestions"]')).toBeNull();
    expect(query('[data-test="armoire-map-point"]')?.textContent).toContain(
      '23, rue d’Orléans 49400 Saumur',
    );
    expect(mapView()).toEqual({ center: [-0.0761, 47.2597], zoom: ADRESSE_ZOOM });
    expect(query('[data-test="armoire-map-empty"]')).toBeNull();
  });

  it('should empty the address and remove the point with the clear button', async () => {
    await selectFirstSuggestion();

    query<HTMLButtonElement>('[data-test="armoire-adresse-clear"]')!.click();
    await fixture.whenStable();

    expect(model().adresse).toBeNull();
    expect(searchInput().value).toBe('');
    expect(query('[data-test="armoire-map-point"]')).toBeNull();
    expect(query('[data-test="armoire-adresse-clear"]')).toBeNull();
    expect(mapView()).toEqual(FRANCE_VIEW);
  });

  it('should drop the chosen address as soon as the search text is changed', async () => {
    await selectFirstSuggestion();

    await typeAdresse('25 rue');

    expect(model().adresse).toBeNull();
    expect(query('[data-test="armoire-map-point"]')).toBeNull();
  });

  it('should discard a text typed without choosing a suggestion when leaving the field', async () => {
    await typeAdresse('23 rue');

    searchInput().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await fixture.whenStable();

    expect(searchInput().value).toBe('');
    expect(model().adresse).toBeNull();
    expect(searches).toEqual(['23 rue', '']);
  });

  it('should explain how to correct the point once an address is chosen', async () => {
    expect(query('.armoire-form__helper')?.textContent).toContain(
      'Sans adresse, l’armoire pourra être localisée plus tard',
    );

    await selectFirstSuggestion();

    expect(query('.armoire-form__helper')?.textContent).toContain(
      'Point placé sur l’adresse',
    );
  });
});
