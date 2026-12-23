# Guide de Test - IPPER

Ce guide définit les bonnes pratiques pour écrire des tests unitaires dans le projet IPPER.

## Philosophie de test

> **Tester comme un utilisateur, pas comme un développeur.**

Nos tests doivent valider le comportement observable, pas l'implémentation interne. Un bon test :
- Interagit avec le composant/service comme le ferait un consommateur
- Utilise des sélecteurs basés sur l'accessibilité pour les composants (role, aria-label, etc.)
- Ne vérifie pas les propriétés privées ou l'état interne

---

## Commandes de test

| Commande | Description |
|----------|-------------|
| `npm test` | Lancer les tests unitaires avec Vitest (mode watch) |
| `npm run ci:test` | Tests en mode CI (une passe) avec coverage |
| `npm run ci:test:e2e:scripts` | Tests des scripts de l'environnement e2e (`e2e/scripts`) |

---

## Tests de Composants

### Configuration de base

Tous les tests de composants doivent utiliser `testProviders` qui configure :
- **`provideZonelessChangeDetection()`** : Détection de changement sans Zone.js
- **`ComponentFixtureAutoDetect`** : Détection automatique des changements

```typescript
import { testProviders } from '@testing/ds-test-helpers';

beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [MonComposant],
    providers: [...testProviders],
  }).compileComponents();
});
```

### Pattern async/await avec fixture.whenStable()

| `fixture.detectChanges()` | `fixture.whenStable()` |
|---------------------------|------------------------|
| Déclenche une détection synchrone | Attend que toutes les opérations async soient terminées |
| Peut manquer des mises à jour async | Garantit un état stable du composant |
| Approche legacy | **Approche recommandée** |

```typescript
// Dans beforeEach - initialisation du composant
beforeEach(async () => {
  fixture = TestBed.createComponent(MonComposant);
  await fixture.whenStable();
});

// Dans un test - après modification d'un input
it('should update when input changes', async () => {
  hostComponent.disabled.set(true);
  await fixture.whenStable();

  const button = fixture.nativeElement.querySelector('button');
  expect(button.disabled).toBe(true);
});
```

### Pattern TestHostComponent

Simuler l'utilisation réelle du composant avec un composant hôte :

```typescript
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { MonComposant } from './mon-composant.component';

@Component({
  selector: 'test-host',
  imports: [MonComposant],
  template: `
    <mon-composant
      [disabled]="disabled()"
      [label]="label()"
      (clicked)="onClicked()">
      Contenu projeté
    </mon-composant>
  `,
})
class TestHostComponent {
  disabled = signal(false);
  label = signal('Mon label');
  clicked = false;

  onClicked() {
    this.clicked = true;
  }
}

describe('MonComposant', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should disable when parent sets disabled to true', async () => {
    hostComponent.disabled.set(true);
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector('button');
    expect(button.disabled).toBe(true);
  });
});
```

### Pattern inputBinding()

Alternative moderne pour définir les inputs de composant :

```typescript
import { inputBinding } from '@angular/core/testing';

beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [MonComposant],
    providers: [...testProviders],
  }).compileComponents();

  fixture = TestBed.createComponent(MonComposant, {
    bindings: [
      inputBinding('label', () => 'Mon label'),
      inputBinding('disabled', () => false),
    ]
  });
  await fixture.whenStable();
});
```

### Sélecteurs orientés accessibilité

Utiliser des attributs d'accessibilité comme sélecteurs :

| Attribut | Usage | Exemple |
|----------|-------|---------|
| `role` | Identifier le type d'élément | `button`, `navigation`, `dialog` |
| `aria-label` | Label accessible | Description pour lecteurs d'écran |
| `aria-pressed` | État toggle | Bouton activé/désactivé |
| `aria-expanded` | État d'expansion | Menu ouvert/fermé |
| `aria-disabled` | État désactivé | Composant non interactif |

#### Helpers disponibles

```typescript
import {
  testProviders,
  // Versions qui retournent null si non trouvé
  getByRole,
  getByAriaLabel,
  getAllByRole,
  getButton,
  getInput,
  getTextarea,
  // Versions qui throw si non trouvé (recommandées)
  getByRoleOrFail,
  getByAriaLabelOrFail,
  getButtonOrFail,
  getInputOrFail,
  getTextareaOrFail,
} from '@testing/ds-test-helpers';
```

**Préférer les versions `OrFail`** pour des messages d'erreur explicites :

```typescript
// Avec getButtonOrFail : message d'erreur clair
const button = getButtonOrFail(fixture);
// Si null → "Expected button[type="button"] to exist but it was not found"
```

### Template de base pour les composants

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { MonComposant } from './mon-composant.component';

describe('MonComposant', () => {
  let fixture: ComponentFixture<MonComposant>;
  let component: MonComposant;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MonComposant],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(MonComposant);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
```

---

## Tests de Services

### Approche mixte

| Type de service | Stratégie | Outils |
|-----------------|-----------|--------|
| Logique métier | Tests unitaires | littéraux d'objets de `vi.fn()` pour mocker les dépendances |
| Services HTTP | Tests d'intégration | `HttpTestingController` pour simuler les appels |

### Template de base pour les services (logique métier)

```typescript
import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { MonService } from './mon-service.service';
import { DependanceService } from './dependance.service';

describe('MonService', () => {
  let service: MonService;
  let dependanceSpy: { methode1: Mock; methode2: Mock };

  beforeEach(() => {
    // Créer un mock pour la dépendance
    dependanceSpy = { methode1: vi.fn(), methode2: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        MonService,
        { provide: DependanceService, useValue: dependanceSpy },
      ],
    });

    service = TestBed.inject(MonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call dependance method', () => {
    // Arrange
    dependanceSpy.methode1.mockReturnValue('résultat');

    // Act
    const result = service.maMethode();

    // Assert
    expect(dependanceSpy.methode1).toHaveBeenCalled();
    expect(result).toBe('résultat');
  });
});
```

### Template pour les services HTTP

```typescript
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { MonApiService } from './mon-api.service';

describe('MonApiService', () => {
  let service: MonApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MonApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(MonApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Vérifier qu'il n'y a pas de requêtes en attente
    httpMock.verify();
  });

  it('should fetch data', () => {
    // Arrange
    const mockData = { id: 1, name: 'Test' };

    // Act
    service.getData().subscribe(data => {
      // Assert
      expect(data).toEqual(mockData);
    });

    // Simuler la réponse HTTP
    const req = httpMock.expectOne('/api/data');
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should handle error', () => {
    // Act
    service.getData().subscribe({
      next: () => fail('should have failed'),
      error: (error) => {
        // Assert
        expect(error.status).toBe(404);
      },
    });

    // Simuler une erreur HTTP
    const req = httpMock.expectOne('/api/data');
    req.flush('Not Found', { status: 404, statusText: 'Not Found' });
  });
});
```

---

## Bonnes pratiques communes

### Pattern Arrange/Act/Assert

Structurer chaque test en trois parties clairement identifiées :

```typescript
it('should emit clicked event when button is clicked', async () => {
  // Arrange - Préparer les données et l'état initial
  const clickSpy = vi.spyOn(hostComponent, 'onClicked');
  const button = getButtonOrFail(fixture);

  // Act - Exécuter l'action à tester
  button.click();
  await fixture.whenStable();

  // Assert - Vérifier le résultat attendu
  expect(clickSpy).toHaveBeenCalled();
});
```

### Passer un message d'échec en second argument de `expect()`

```typescript
expect(button.disabled, 'Button should be disabled when disabled input is true').toBe(
  true,
);

expect(
  button.getAttribute('aria-label'),
  'aria-label should be applied when provided',
).toBe('Mon label');
```

### Organiser les tests avec describe

Grouper les tests par fonctionnalité ou comportement :

```typescript
describe('MonComposant', () => {
  // ... setup ...

  describe('content projection', () => {
    it('should project icon content', () => { ... });
    it('should project text content', () => { ... });
  });

  describe('disabled state', () => {
    it('should not be disabled by default', () => { ... });
    it('should be disabled when input is true', async () => { ... });
  });

  describe('accessibility', () => {
    it('should have aria-label when provided', async () => { ... });
    it('should have aria-pressed when active', async () => { ... });
  });
});
```

---

## Configuration et dépendances

### Fichiers de configuration

| Fichier | Description |
|---------|-------------|
| `tsconfig.spec.json` | Configuration TypeScript pour les tests |
| `angular.json` (section test) | Configuration du builder `@angular/build:unit-test` |
| `src/testing/setup-vitest.ts` | Setup global (matchers DOM `@testing-library/jest-dom`) |

### Dépendances de test

| Package | Usage |
|---------|-------|
| `vitest` | Test runner et framework d'assertions |
| `jsdom` | Environnement DOM (exécution dans Node, sans navigateur) |
| `@vitest/coverage-v8` | Couverture de code |
| `@testing-library/jest-dom` | Matchers DOM (`toBeInTheDocument`, `toHaveClass`, …) |
| `@testing-library/angular` | Rendu de composants orienté utilisateur |

Les globales (`describe`, `it`, `expect`, `vi`) sont injectées par le builder :
aucun import n'est nécessaire. Seuls les **types** (`Mock`, `Mocked`) s'importent
depuis `vitest`.

### Exclusions de coverage

Les répertoires suivants sont exclus du calcul de couverture :
- `src/app/views/**/*`
- `src/app/shared/**/*`

### Emplacement des fichiers de test

- Extension : `.spec.ts`
- Localisation : à côté du fichier source ou dans un sous-dossier `tests/`

---

## Résumé des règles

### Composants

| Règle | Faire | Ne pas faire |
|-------|-------|--------------|
| Configuration | `...testProviders` | Configuration manuelle |
| Détection | `await fixture.whenStable()` | `fixture.detectChanges()` |
| Structure | `TestHostComponent` avec signals | Test direct isolé |
| Sélecteurs | `aria-label`, `role`, etc. | Classes CSS, IDs |
| Assertions | `expect(valeur, 'message')` | Assertions sans contexte |
| Organisation | `describe` par fonctionnalité | Tests plats sans structure |
| Focus | Comportement observable | Implémentation interne |

### Services

| Règle | Faire | Ne pas faire |
|-------|-------|--------------|
| Logique métier | littéral de `vi.fn()` | Dépendances réelles |
| Services HTTP | `HttpTestingController` | Mock des méthodes HTTP |
| Vérification | `httpMock.verify()` dans afterEach | Oublier la vérification |
| Erreurs | Tester les cas d'erreur | Uniquement le happy path |
