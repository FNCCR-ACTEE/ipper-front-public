import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Injector, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { FieldTree, form } from '@angular/forms/signals';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';
import { CguOptInComponent } from './cgu-opt-in.component';

describe('CguOptInComponent', () => {
  let fixture: ComponentFixture<CguOptInComponent>;
  let component: CguOptInComponent;
  const facadeStub: { cguForm?: FieldTree<boolean> } = {};

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CguOptInComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        provideRouter([]),
        { provide: FirstConnectionTunnelFacade, useValue: facadeStub },
      ],
    }).compileComponents();

    facadeStub.cguForm = form(signal(false), {
      injector: TestBed.inject(Injector),
    });

    fixture = TestBed.createComponent(CguOptInComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the opt-in checkbox', () => {
    const checkbox = fixture.debugElement.query(By.css('actee-checkbox'));
    expect(checkbox).not.toBeNull();
  });

  it('should display the consent label', () => {
    const label = fixture.debugElement.query(By.css('actee-field-label'));
    expect(label.nativeElement.textContent).toContain(
      "J'ai lu et j'accepte les conditions générales",
    );
  });

  it('should display the consent description with the CGU link', () => {
    const description = fixture.debugElement.query(By.css('[acteeFieldDescription]'));
    expect(description.nativeElement.textContent).toContain("J'ai pris connaissance des");
    expect(description.nativeElement.textContent).toContain(
      "Conditions Générales d'Utilisation",
    );
  });

  it('should associate the label with the checkbox input', () => {
    const label = fixture.debugElement.query(By.css('actee-field-label label'));
    const input = fixture.debugElement.query(By.css('actee-checkbox input'));
    expect(label.nativeElement.getAttribute('for')).toBe('cgu-opt-in-checkbox');
    expect(input.nativeElement.getAttribute('id')).toBe('cgu-opt-in-checkbox');
  });

  it('should link to the public CGU page in a new tab', () => {
    const link = fixture.debugElement.query(By.css('.cgu-opt-in__link'));
    expect(link.nativeElement.getAttribute('href')).toBe('/legal/cgu');
    expect(link.nativeElement.getAttribute('target')).toBe('_blank');
    expect(link.nativeElement.getAttribute('rel')).toBe('noopener');
  });

  it('should expose an accessible name starting with the visible label', () => {
    const link = fixture.debugElement.query(By.css('.cgu-opt-in__link'));
    expect(link.nativeElement.getAttribute('aria-label')).toBe(
      "Conditions Générales d'Utilisation (ouvre un nouvel onglet)",
    );
  });
});
