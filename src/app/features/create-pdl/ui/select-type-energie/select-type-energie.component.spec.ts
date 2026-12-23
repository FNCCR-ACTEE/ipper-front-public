import type { Mock } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { computed, signal, WritableSignal } from '@angular/core';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import {
  ENERGIE_CATEGORY,
  TypeEnergie,
} from '@domains/pdls/models/pdl-type-energie.model';
import { CreatePdlFacade } from '../../create-pdl.facade';
import { SelectTypeEnergieComponent } from './select-type-energie.component';

describe('SelectTypeEnergieComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  let component: SelectTypeEnergieComponent;
  let fixture: ComponentFixture<SelectTypeEnergieComponent>;
  let mockCreatePdlFacade: Record<string, unknown> & {
    setTypeEnergieSelected: Mock;
  };
  let typeEnergieSelectedSignal: WritableSignal<string | undefined>;

  const mockTypeEnergies: TypeEnergie[] = [
    // Réseau de distribution
    {
      id: 'electricite',
      category: ENERGIE_CATEGORY.ELECTRICITE,
      canBeCommunicating: true,
      withPdlNumberVerification: true,
      code: 'electricite',
      label: 'Électricité',
      typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
      iconName: 'electricty',
      units: [{ value: 'kwh', label: 'kWh' }],
      defaultUnit: 'kwh',
    },
    {
      id: 'gaz',
      category: ENERGIE_CATEGORY.GAZ_NATUREL,
      canBeCommunicating: true,
      withPdlNumberVerification: false,
      code: 'gaz_naturel',
      label: 'Gaz naturel',
      typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
      iconName: 'gaz-generic',
      units: [{ value: 'm3', label: 'm³' }],
      defaultUnit: 'm3',
    },
    {
      id: 'rcu',
      category: ENERGIE_CATEGORY.RCU,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'rcu',
      label: 'Réseau de chaleur urbain',
      typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
      iconName: 'district-heating',
      units: [{ value: 'kwh', label: 'kWh' }],
      defaultUnit: 'kwh',
    },
    {
      id: 'rfu',
      category: ENERGIE_CATEGORY.RFU,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'rfu',
      label: 'Réseau de froid urbain',
      typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
      iconName: 'district-cooling',
      units: [{ value: 'kwh', label: 'kWh' }],
      defaultUnit: 'kwh',
    },
    // Hors-réseau - Bois
    {
      id: 'plaquettes_industrie',
      category: ENERGIE_CATEGORY.BOIS,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'plaquettes_industrie',
      label: "Bois - plaquettes d'industrie",
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'wood-chips-industry',
      units: [
        { value: 'kg', label: 'kg' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'kg',
    },
    {
      id: 'plaquettes_forestieres',
      category: ENERGIE_CATEGORY.BOIS,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'plaquettes_forestieres',
      label: 'Bois - plaquettes forestières',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'wood-chips-forest',
      units: [
        { value: 'kg', label: 'kg' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'kg',
    },
    {
      id: 'pellets',
      category: ENERGIE_CATEGORY.BOIS,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'pellets',
      label: 'Bois - Granulés (pellets) ou briquettes',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'wood-pellets',
      units: [
        { value: 'kg', label: 'kg' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'kg',
    },
    {
      id: 'bois_buches',
      category: ENERGIE_CATEGORY.BOIS,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'bois_buches',
      label: 'Bois - Bûches',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'wood-logs',
      units: [
        { value: 'stere', label: 'Stères' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'stere',
    },
    // Hors-réseau - Gaz
    {
      id: 'gaz_naturel_liquefie',
      category: ENERGIE_CATEGORY.GAZ_HORS_RESEAU,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'gaz_naturel_liquefie',
      label: 'Gaz naturel liquéfié',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'gaz-generic',
      units: [
        { value: 'm3', label: 'm³' },
        { value: 'kg', label: 'kg' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'm3',
    },
    {
      id: 'propane',
      category: ENERGIE_CATEGORY.GAZ_HORS_RESEAU,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'propane',
      label: 'Gaz propane',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'gaz-propane',
      units: [
        { value: 'm3', label: 'm³' },
        { value: 'kg', label: 'kg' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'm3',
    },
    {
      id: 'butane',
      category: ENERGIE_CATEGORY.GAZ_HORS_RESEAU,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'butane',
      label: 'Gaz butane',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'gaz-butane',
      units: [
        { value: 'm3', label: 'm³' },
        { value: 'kg', label: 'kg' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'm3',
    },
    // Hors-réseau - Fioul/Charbon
    {
      id: 'fioul_domestique',
      category: ENERGIE_CATEGORY.FIOUL_CHARBON,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'fioul_domestique',
      label: 'Fioul domestique',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'fuel-generic',
      units: [
        { value: 'litre', label: 'L' },
        { value: 'kwh', label: 'kWh' },
      ],
      defaultUnit: 'litre',
    },
    {
      id: 'charbon_agglomeres_briquettes',
      category: ENERGIE_CATEGORY.FIOUL_CHARBON,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'charbon_agglomeres_briquettes',
      label: 'Charbon - Agglomérés et briquettes',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'coal',
      units: [{ value: 'kwh', label: 'kWh' }],
      defaultUnit: 'kwh',
    },
    {
      id: 'autres_combustibles_fossiles',
      category: ENERGIE_CATEGORY.FIOUL_CHARBON,
      canBeCommunicating: false,
      withPdlNumberVerification: false,
      code: 'autres_combustibles_fossiles',
      label: 'Autres combustibles fossiles',
      typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
      iconName: 'fuel-others',
      units: [{ value: 'kwh', label: 'kWh' }],
      defaultUnit: 'kwh',
    },
  ];

  const reseauDistribution = mockTypeEnergies.filter(
    (t) => t.typeReseau === TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
  );

  beforeEach(() => {
    // Créer un signal mocké pour typeEnergieSelected
    typeEnergieSelectedSignal = signal<string | undefined>(undefined);

    // Mock du CreatePdlFacade avec les signaux utilisés par le composant
    const selectedCategorySignal = signal<string | undefined>(undefined);
    mockCreatePdlFacade = {
      pdls: signal([]),
      pdlIsLoading: signal(false),
      typeEnergies: signal(mockTypeEnergies),
      categoriesReseauDistribution: signal(reseauDistribution),
      showSubTypes: computed(() => selectedCategorySignal() !== undefined),
      typeEnergieSelected: typeEnergieSelectedSignal,
      displayedTypeEnergies: computed(() => {
        const cat = selectedCategorySignal();
        if (!cat) return [];
        return mockTypeEnergies.filter((t) => t.category === cat);
      }),
      selectedCategory: selectedCategorySignal,
      setTypeEnergieSelected: vi
        .fn()
        .mockImplementation((code: string | undefined) =>
          typeEnergieSelectedSignal.set(code),
        ),
    };

    TestBed.configureTestingModule({
      imports: [SelectTypeEnergieComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: CreatePdlFacade,
          useValue: mockCreatePdlFacade,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectTypeEnergieComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Étape 1 - Affichage des catégories principales', () => {
    it('should display section "Réseau de distribution"', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const section = compiled.querySelector(
        '[role="region"][aria-label="Réseau de distribution"]',
      );
      expect(section).toBeTruthy();
    });

    it('should display the title', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('h1')?.textContent?.trim()).toBe(
        'Sélectionnez un type d’énergie',
      );
    });

    it('should display section "Énergie livrée"', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const section = compiled.querySelector(
        '[role="region"][aria-label="Énergie livrée"]',
      );
      expect(section).toBeTruthy();
    });

    it('should display the title, the description and the visual of each family', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const families = Array.from(compiled.querySelectorAll('.family-card'));

      expect(
        families.map((family) => family.querySelector('h2')?.textContent?.trim()),
      ).toEqual(['Réseau de distribution', 'Énergie livrée', 'Compteur d’eau']);
      families.forEach((family) => {
        expect(
          family.querySelector('.family-description')?.textContent?.trim(),
        ).toBeTruthy();
        expect(family.querySelector('img')).toBeTruthy();
      });
    });

    it('should display 4 energy types  in "Réseau de distribution" section', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const onGridSection = compiled.querySelector(
        '[role="region"][aria-label="Réseau de distribution"]',
      );
      const categoryButtons = onGridSection?.querySelectorAll('button');
      expect(categoryButtons?.length).toBe(4);
    });

    it('should display 3 categories in "Énergie livrée" section', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const offGridSection = compiled.querySelector(
        '[role="region"][aria-label="Énergie livrée"]',
      );
      const categoryButtons = offGridSection?.querySelectorAll('button');
      expect(categoryButtons?.length).toBe(3);
    });

    it('should display category "Électricité" with icon', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Électricité"]',
      );
      expect(button).toBeTruthy();

      const icon = button?.querySelector('actee-icon-energy');
      expect(icon).toBeTruthy();
    });

    it('should display category "Gaz naturel" with icon', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz naturel"]',
      );
      expect(button).toBeTruthy();
    });

    it('should display category "Réseau de chaleur urbain" with icon', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Réseau de chaleur urbain"]',
      );
      expect(button).toBeTruthy();
    });

    it('should display category "Réseau de froid urbain" with icon', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Réseau de froid urbain"]',
      );
      expect(button).toBeTruthy();
    });

    it('should display category "Bois (plaquettes, bûches, granulés)" with icon', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      );
      expect(button).toBeTruthy();
    });

    it('should display category "Gaz (propane, butane, GNL)" with icon', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz (propane, butane, GNL)"]',
      );
      expect(button).toBeTruthy();
    });

    it('should display category "Fioul, charbon et autres" with icon', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Fioul, charbon et autres"]',
      );
      expect(button).toBeTruthy();
    });
  });

  describe('Étape 2 - Sélection catégorie Bois (affichage des types)', () => {
    it('should display 4 wood energy types when clicking on Bois category', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      button.click();
      await vi.runAllTimersAsync();

      const woodTypes = compiled.querySelectorAll('button[aria-label*="Bois -"]');
      expect(woodTypes.length).toBe(4);
    });

    it('should display "Bois - plaquettes d\'industrie" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois - plaquettes d\'industrie"]',
      );
      expect(typeButton).toBeTruthy();
    });

    it('should display "Bois - plaquettes forestières" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois - plaquettes forestières"]',
      );
      expect(typeButton).toBeTruthy();
    });

    it('should display "Bois - Granulés (pellets) ou briquettes" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois - Granulés (pellets) ou briquettes"]',
      );
      expect(typeButton).toBeTruthy();
    });

    it('should display "Bois - Bûches" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois - Bûches"]',
      );
      expect(typeButton).toBeTruthy();
    });
  });

  describe('Étape 2 - Sélection catégorie Gaz (affichage des types)', () => {
    it('should display 3 gas energy types when clicking on Gaz category', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz (propane, butane, GNL)"]',
      ) as HTMLElement;
      button.click();
      await vi.runAllTimersAsync();

      const gasTypes = compiled.querySelectorAll(
        'button[aria-label*="Gaz "][aria-label*="Sélectionnez"]',
      );
      const offGridGasTypes = Array.from(gasTypes).filter(
        (btn) =>
          btn.getAttribute('aria-label')?.includes('propane') ||
          btn.getAttribute('aria-label')?.includes('butane') ||
          btn.getAttribute('aria-label')?.includes('liquéfié'),
      );
      expect(offGridGasTypes.length).toBe(3);
    });

    it('should display "Gaz naturel liquéfié" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz (propane, butane, GNL)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz naturel liquéfié"]',
      );
      expect(typeButton).toBeTruthy();
    });

    it('should display "Gaz propane" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz (propane, butane, GNL)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz propane"]',
      );
      expect(typeButton).toBeTruthy();
    });

    it('should display "Gaz butane" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz (propane, butane, GNL)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz butane"]',
      );
      expect(typeButton).toBeTruthy();
    });
  });

  describe('Étape 2 - Sélection catégorie Fioul/Charbon (affichage des types)', () => {
    it('should display 3 fuel/coal energy types when clicking on Fioul/Charbon category', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Fioul, charbon et autres"]',
      ) as HTMLElement;
      button.click();
      await vi.runAllTimersAsync();

      const fuelTypes = compiled.querySelectorAll(
        'button[aria-label*="Fioul"], button[aria-label*="Charbon"], button[aria-label*="Autres combustibles"]',
      );
      expect(fuelTypes.length).toBe(3);
    });

    it('should display "Fioul domestique" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Fioul, charbon et autres"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Fioul domestique"]',
      );
      expect(typeButton).toBeTruthy();
    });

    it('should display "Charbon - Agglomérés et briquettes" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Fioul, charbon et autres"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Charbon - Agglomérés et briquettes"]',
      );
      expect(typeButton).toBeTruthy();
    });

    it('should display "Autres combustibles fossiles" type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Fioul, charbon et autres"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Autres combustibles fossiles"]',
      );
      expect(typeButton).toBeTruthy();
    });
  });

  describe('Navigation - Retour aux catégories', () => {
    it('should display back button when viewing energy types', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const backButton = compiled.querySelector(
        'button[aria-label="Retour aux catégories"]',
      );
      expect(backButton).toBeTruthy();
    });

    it('should return to categories view when clicking back button', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const backButton = compiled.querySelector(
        'button[aria-label="Retour aux catégories"]',
      ) as HTMLElement;
      backButton.click();
      await vi.runAllTimersAsync();

      const categoryButtons = compiled.querySelectorAll(
        'button[aria-label*="Sélectionnez"]',
      );
      expect(categoryButtons.length).toBeGreaterThanOrEqual(7);
    });
  });

  describe('Sélection directe - Énergies réseau de distribution', () => {
    it('should update typeEnergieSelected when clicking on Électricité', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Électricité"]',
      ) as HTMLElement;
      button.click();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith(
        'electricite',
      );
    });

    it('should update typeEnergieSelected when clicking on Gaz naturel', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz naturel"]',
      ) as HTMLElement;
      button.click();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith(
        'gaz_naturel',
      );
    });

    it('should update typeEnergieSelected when clicking on Réseau de chaleur urbain', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Réseau de chaleur urbain"]',
      ) as HTMLElement;
      button.click();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith('rcu');
    });

    it('should update typeEnergieSelected when clicking on Réseau de froid urbain', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Réseau de froid urbain"]',
      ) as HTMLElement;
      button.click();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith('rfu');
    });
  });

  describe('Sélection avec navigation - Catégories hors-réseau', () => {
    it('should set typeEnergieSelected to undefined when selecting Bois category', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      button.click();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith(undefined);
    });

    it('should update typeEnergieSelected when selecting a wood energy type', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const typeButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois - plaquettes d\'industrie"]',
      ) as HTMLElement;
      typeButton.click();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith(
        'plaquettes_industrie',
      );
    });

    it('should set typeEnergieSelected to undefined when clicking back button', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const categoryButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Bois (plaquettes, bûches, granulés)"]',
      ) as HTMLElement;
      categoryButton.click();
      await vi.runAllTimersAsync();

      const backButton = compiled.querySelector(
        'button[aria-label="Retour aux catégories"]',
      ) as HTMLElement;
      backButton.click();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith(undefined);
    });
  });

  describe('État actif des boutons', () => {
    it('should set active class on button when typeEnergieSelected matches energy code', () => {
      const compiled = fixture.nativeElement as HTMLElement;

      // Cliquer sur le bouton Électricité pour mettre à jour le signal
      const electriciteButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Électricité"]',
      ) as HTMLElement;
      electriciteButton.click();

      // Vérifier que le bouton Électricité a la classe active
      expect(electriciteButton.classList.contains('active')).toBe(true);
    });

    it('should not set active class on buttons when typeEnergieSelected does not match their code', () => {
      const compiled = fixture.nativeElement as HTMLElement;

      // Cliquer sur le bouton Électricité pour mettre à jour le signal
      const electriciteButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Électricité"]',
      ) as HTMLElement;
      electriciteButton.click();

      // Vérifier que les autres boutons n'ont pas la classe active
      const gazNaturelButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Gaz naturel"]',
      );
      const rcuButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Réseau de chaleur urbain"]',
      );
      const rfuButton = compiled.querySelector(
        'button[aria-label="Sélectionnez Réseau de froid urbain"]',
      );

      expect(gazNaturelButton?.classList.contains('active')).toBe(false);
      expect(rcuButton?.classList.contains('active')).toBe(false);
      expect(rfuButton?.classList.contains('active')).toBe(false);
    });
  });
  describe('Carte Compteur d’eau', () => {
    const waterSectionSelector = '[role="region"][aria-label="Compteur d’eau"]';

    it('should display the water card with its title and description', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const section = compiled.querySelector(waterSectionSelector);

      expect(section?.querySelector('h2')?.textContent?.trim()).toBe('Compteur d’eau');
      expect(section?.querySelector('.family-description')?.textContent?.trim()).toBe(
        'Compteur d’eau général d’un site. Consommation en m³, saisie à l’année.',
      );
    });

    it('should select the water energy when clicking on Eau', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const button = compiled.querySelector(
        'button[aria-label="Sélectionnez Eau"]',
      ) as HTMLElement;
      expect(button.classList.contains('active')).toBe(false);

      button.click();
      await vi.runAllTimersAsync();

      expect(mockCreatePdlFacade.setTypeEnergieSelected).toHaveBeenCalledWith('eau');
      expect(button.classList.contains('active')).toBe(true);
    });
  });
});
