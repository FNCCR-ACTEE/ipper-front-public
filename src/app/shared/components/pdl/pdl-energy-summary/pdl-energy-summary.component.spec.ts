import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { inputBinding, signal, WritableSignal } from '@angular/core';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import {
  PdlEnergySummaryComponent,
  PdlEnergySummaryMode,
  PdlEnergySummarySize,
} from './pdl-energy-summary.component';

describe('PdlEnergySummaryComponent', () => {
  let fixture: ComponentFixture<PdlEnergySummaryComponent>;
  let size: WritableSignal<PdlEnergySummarySize>;
  let pdlIdentifier: WritableSignal<string>;
  let isEclairagePublic: WritableSignal<boolean>;
  let mode: WritableSignal<PdlEnergySummaryMode>;
  let pdlName: WritableSignal<string>;

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    size = signal<PdlEnergySummarySize>('md');
    pdlIdentifier = signal('');
    isEclairagePublic = signal(false);
    mode = signal<PdlEnergySummaryMode>('energy');
    pdlName = signal('');

    await TestBed.configureTestingModule({
      imports: [PdlEnergySummaryComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(PdlEnergySummaryComponent, {
      bindings: [
        inputBinding(
          'typeEnergie',
          () => ({ label: 'Électricité', iconName: 'electricty' }) as TypeEnergie,
        ),
        inputBinding('size', size),
        inputBinding('pdlIdentifier', pdlIdentifier),
        inputBinding('isEclairagePublic', isEclairagePublic),
        inputBinding('mode', mode),
        inputBinding('pdlName', pdlName),
      ],
    });
    await fixture.whenStable();
  });

  it('shows the energy type only by default', () => {
    expect(element().textContent).toContain('Électricité');
    expect(element().querySelector('.pdl-identifier')).toBeNull();
    expect(element().querySelector('[data-test="badge-eclairage-public"]')).toBeNull();
    expect(element().classList).not.toContain('pdl-energy-summary--sm');
  });

  it('supports the small size', async () => {
    size.set('sm');
    await fixture.whenStable();

    expect(element().classList).toContain('pdl-energy-summary--sm');
  });

  it('flags a public lighting meter', async () => {
    isEclairagePublic.set(true);
    await fixture.whenStable();

    expect(
      element().querySelector('[data-test="badge-eclairage-public"]')?.textContent,
    ).toContain('Éclairage public');
  });

  describe('pdl mode', () => {
    beforeEach(async () => {
      size.set('sm');
      mode.set('pdl');
      pdlIdentifier.set('30001796984178');
      await fixture.whenStable();
    });

    it('shows the identifier followed by the PDL name', async () => {
      pdlName.set('Compteur Mairie centre');
      await fixture.whenStable();

      expect(element().querySelector('.energy-label')?.textContent?.trim()).toBe(
        '30001796984178',
      );
      expect(element().querySelector('.pdl-name')?.textContent?.trim()).toBe(
        'Compteur Mairie centre',
      );
      expect(element().textContent).not.toContain('Électricité');
      expect(element().textContent).not.toContain('nº');
    });

    it('shows the identifier alone when the PDL has no name', () => {
      expect(element().querySelector('.energy-label')?.textContent?.trim()).toBe(
        '30001796984178',
      );
      expect(element().querySelector('.pdl-name')).toBeNull();
      expect(element().textContent).not.toContain('nº');
    });
  });
});
