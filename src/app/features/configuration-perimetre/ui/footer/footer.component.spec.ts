import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import { ConfigurationPerimetreFooterComponent } from './footer.component';

describe('ConfigurationPerimetreFooterComponent', () => {
  let fixture: ComponentFixture<ConfigurationPerimetreFooterComponent>;
  let facadeMock: {
    hasResultatImport: ReturnType<typeof signal<boolean>>;
    nbRetenues: ReturnType<typeof signal<number>>;
    isDeclarationPending: ReturnType<typeof signal<boolean>>;
    canConfirm: ReturnType<typeof signal<boolean>>;
    openDeclarationPerimetreModal: ReturnType<typeof vi.fn>;
    abandonResultatImport: ReturnType<typeof vi.fn>;
    exit: ReturnType<typeof vi.fn>;
  };

  function confirmButton(): HTMLButtonElement {
    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    );
    return buttons.find((button) => button.textContent?.includes('Confirmer'))!;
  }

  beforeEach(async () => {
    facadeMock = {
      hasResultatImport: signal(false),
      nbRetenues: signal(0),
      isDeclarationPending: signal(false),
      canConfirm: signal(true),
      openDeclarationPerimetreModal: vi.fn(),
      abandonResultatImport: vi.fn(),
      exit: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ConfigurationPerimetreFooterComponent],
      providers: [{ provide: ConfigurationPerimetreFacade, useValue: facadeMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfigurationPerimetreFooterComponent);
  });

  it('should enable « Confirmer le périmètre » when the facade allows it', () => {
    fixture.detectChanges();

    expect(confirmButton().textContent?.trim()).toBe('Confirmer le périmètre');
    expect(confirmButton().disabled).toBe(false);
  });

  it('should disable « Confirmer le périmètre » when the facade forbids it', () => {
    facadeMock.canConfirm.set(false);
    fixture.detectChanges();

    confirmButton().click();

    expect(confirmButton().disabled).toBe(true);
    expect(facadeMock.openDeclarationPerimetreModal).not.toHaveBeenCalled();
  });

  it('should show « Confirmer N collectivités » after an import', () => {
    facadeMock.hasResultatImport.set(true);
    facadeMock.nbRetenues.set(3);
    fixture.detectChanges();

    expect(confirmButton().textContent?.trim()).toBe('Confirmer 3 collectivités');
    expect(confirmButton().disabled).toBe(false);
  });

  it('should disable « Confirmer N collectivités » when the facade forbids it', () => {
    facadeMock.hasResultatImport.set(true);
    facadeMock.canConfirm.set(false);
    fixture.detectChanges();

    expect(confirmButton().disabled).toBe(true);
  });

  it('should leave through the facade on « Annuler » (previous page in edit mode)', () => {
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();

    expect(facadeMock.exit).toHaveBeenCalled();
  });
});
