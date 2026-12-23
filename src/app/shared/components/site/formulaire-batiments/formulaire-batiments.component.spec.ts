import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Component, inject, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { BUILDINGS_COLORS, LayerKey } from '@domains/sites/site-creation.models';
import { INITIAL_SITE_MODEL, SiteFormSchema } from '@domains/sites/site-creation.schema';
import {
  BatimentFormSchema,
  INITIAL_BATIMENT_MODEL,
} from '@domains/batiment/batiment.schema';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { FormulaireBatimentsComponent } from './formulaire-batiments.component';

// jsdom normalizes hex colors set via style bindings to `rgb()`/`rgba()`
function normalizeColor(hex: string): string {
  const div = document.createElement('div');
  div.style.background = hex;
  return div.style.background;
}

const BATIMENT_IDS = ['bat-1', 'bat-2', 'bat-3'];

@Component({
  imports: [FormulaireBatimentsComponent],
  providers: [SiteFormSchema, BatimentFormSchema],
  template: `
    <ipper-formulaire-batiments
      [batimentsField]="siteForm.batiments"
      [buildingColors]="buildingColors"
      [newBatimentIds]="newBatimentIds()"
      [modifiedBatimentIds]="modifiedBatimentIds()"
      [(selectedBatiment)]="selectedBatiment"
    />
  `,
})
class HostComponent {
  public readonly model = signal({
    ...INITIAL_SITE_MODEL,
    batiments: BATIMENT_IDS.map((id, index) => ({
      ...INITIAL_BATIMENT_MODEL,
      id,
      nom: `Bâtiment ${index + 1}`,
      rnbs: [`rnb-${index + 1}`],
    })),
  });
  public readonly siteForm = form(this.model, inject(SiteFormSchema).schema);
  public readonly buildingColors = BatimentFormUtils.assignColors(BATIMENT_IDS);
  public readonly selectedBatiment = signal<LayerKey | null>(null);
  public readonly newBatimentIds = signal(new Set<string>());
  public readonly modifiedBatimentIds = signal(new Set<string>());
}

describe('FormulaireBatimentsComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let component: FormulaireBatimentsComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        SiteFormSchema,
        BatimentFormSchema,
      ],
    });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    component = fixture.debugElement.children[0].componentInstance;
  });

  it('should expose the batiments from the form', () => {
    expect(component.batimentList().length).toBe(3);
  });

  it('should select the first batiment after render', () => {
    expect(host.selectedBatiment()).toBe('bat-1');
  });

  it('should emit the selected batiment', () => {
    component.selectBuilding('bat-3');

    expect(host.selectedBatiment()).toBe('bat-3');
  });

  it('should expose the sub-form of the selected batiment', () => {
    component.selectBuilding('bat-2');

    expect(component.selectedForm()?.id().value()).toBe('bat-2');
  });

  it('should write edits back to the site form', () => {
    component.selectBuilding('bat-2');
    component.selectedForm()?.nom().value.set('Mairie');

    expect(host.model().batiments[1].nom).toBe('Mairie');
  });

  it('should flag a duplicated batiment name', () => {
    component.selectBuilding('bat-2');
    component.selectedForm()?.nom().value.set('Bâtiment 1');

    expect(
      component
        .selectedForm()
        ?.nom()
        .errors()
        .some((e) => e.kind === 'duplicateBatimentName'),
    ).toBe(true);
  });

  describe('badges', () => {
    it('should flag new and modified batiments', () => {
      host.newBatimentIds.set(new Set(['bat-3']));
      host.modifiedBatimentIds.set(new Set(['bat-2', 'bat-3']));
      fixture.detectChanges();
      const steps = fixture.nativeElement.querySelectorAll('.step');

      expect(steps[0].querySelector('actee-badge')).toBeNull();
      expect(steps[1].querySelector('[data-test="badge-modified"]')).not.toBeNull();
      expect(steps[2].querySelector('[data-test="badge-new"]')).not.toBeNull();
      expect(steps[2].querySelector('[data-test="badge-modified"]')).toBeNull();
    });
  });

  describe('template rendering', () => {
    it('should display batiment names and numbers', () => {
      const titles = fixture.nativeElement.querySelectorAll('.step-title');
      expect(titles[0].textContent).toContain('Bâtiment 1');
      expect(titles[2].textContent).toContain('3');
    });

    it('should apply building colors', () => {
      const occurences = fixture.nativeElement.querySelectorAll(
        '.step .building-occurence',
      );
      expect(occurences[1].style.background).toBe(normalizeColor(BUILDINGS_COLORS[1]));
    });

    it('should apply selected class to the selected building', () => {
      host.selectedBatiment.set('bat-2');
      fixture.detectChanges();
      const steps = fixture.nativeElement.querySelectorAll('.step');
      expect(steps[1].classList.contains('selected')).toBe(true);
      expect(steps[0].classList.contains('selected')).toBe(false);
    });

    it('should select a building on click', () => {
      fixture.nativeElement.querySelectorAll('.step')[1].click();
      expect(host.selectedBatiment()).toBe('bat-2');
    });
  });
});
