import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import { ConfigurationPerimetreStore } from '@features/configuration-perimetre/configuration-perimetre.store';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { ConfigurationPerimetrePage } from './configuration-perimetre.page';

const OP_ID = '200000172';

describe('ConfigurationPerimetrePage — titre (IS-2105)', () => {
  let fixture: ComponentFixture<ConfigurationPerimetrePage>;
  let facadeMock: {
    op: ReturnType<typeof signal<{ id: string; nom: string } | null>>;
    hasResultatImport: ReturnType<typeof signal<boolean>>;
    isEditMode: ReturnType<typeof signal<boolean>>;
    isDeclarationStatusResolved: ReturnType<typeof signal<boolean>>;
    loadTree: ReturnType<typeof vi.fn>;
    leaveScreen: ReturnType<typeof vi.fn>;
    exit: ReturnType<typeof vi.fn>;
  };

  function title(): string {
    return (fixture.nativeElement.querySelector('h1')?.textContent ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  beforeEach(async () => {
    facadeMock = {
      op: signal({ id: OP_ID, nom: 'Saumur Agglomération' }),
      hasResultatImport: signal(false),
      isEditMode: signal(false),
      isDeclarationStatusResolved: signal(true),
      loadTree: vi.fn().mockResolvedValue(undefined),
      leaveScreen: vi.fn(),
      exit: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ConfigurationPerimetrePage],
    })
      .overrideComponent(ConfigurationPerimetrePage, {
        set: {
          imports: [IconComponent, ButtonDirective, InfoboxComponent, LinkComponent],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            { provide: ConfigurationPerimetreFacade, useValue: facadeMock },
            { provide: ConfigurationPerimetreStore, useValue: {} },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ConfigurationPerimetrePage);
    fixture.componentRef.setInput('id', OP_ID);
  });

  it('should keep « Déclarez » when the list is not declared yet', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    expect(title()).toBe('Déclarez les collectivités gérées par Saumur Agglomération');
    expect(facadeMock.loadTree).toHaveBeenCalledWith(OP_ID);
  });

  it('should not flash « Déclarez » while the declaration status is loading', async () => {
    facadeMock.isDeclarationStatusResolved.set(false);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(title()).toBe('');
  });

  it('should show « Modifiez » when the list is already declared (mockup A3)', async () => {
    facadeMock.isEditMode.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(title()).toBe('Modifiez les collectivités gérées par Saumur Agglomération');
  });
});
