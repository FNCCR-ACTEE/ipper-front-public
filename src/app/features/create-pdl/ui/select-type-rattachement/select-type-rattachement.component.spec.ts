import { signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { TypeRattachement } from '@domains/pdls/models/pdl-type-rattachement.model';
import { CreatePdlFacade } from '../../create-pdl.facade';
import { SelectTypeRattachementComponent } from './select-type-rattachement.component';

describe('SelectTypeRattachementComponent', () => {
  let fixture: ComponentFixture<SelectTypeRattachementComponent>;
  const typeRattachement = signal<TypeRattachement | null>(null);
  const setTypeRattachement = vi.fn((value: TypeRattachement) =>
    typeRattachement.set(value),
  );

  beforeEach(async () => {
    typeRattachement.set(null);
    setTypeRattachement.mockClear();

    await TestBed.configureTestingModule({
      imports: [SelectTypeRattachementComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: CreatePdlFacade, useValue: { typeRattachement, setTypeRattachement } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectTypeRattachementComponent);
    await fixture.whenStable();
  });

  const card = (name: string): HTMLButtonElement =>
    fixture.nativeElement.querySelector(`[data-test="rattachement-${name}"]`);

  it('should offer sites and buildings or public lighting, none selected', () => {
    expect(card('sites-batiments').textContent).toContain('Des sites et bâtiments');
    expect(card('eclairage-public').textContent).toContain('De l’éclairage public');
    expect(card('sites-batiments').getAttribute('aria-pressed')).toBe('false');
    expect(card('eclairage-public').getAttribute('aria-pressed')).toBe('false');
  });

  it('should select public lighting', async () => {
    card('eclairage-public').click();
    await fixture.whenStable();

    expect(setTypeRattachement).toHaveBeenCalledWith('armoire_eclairage');
    expect(card('eclairage-public').getAttribute('aria-pressed')).toBe('true');
    expect(card('sites-batiments').getAttribute('aria-pressed')).toBe('false');
  });

  it('should select sites and buildings', async () => {
    card('sites-batiments').click();
    await fixture.whenStable();

    expect(setTypeRattachement).toHaveBeenCalledWith('sites_batiments');
    expect(card('sites-batiments').getAttribute('aria-pressed')).toBe('true');
  });
});
