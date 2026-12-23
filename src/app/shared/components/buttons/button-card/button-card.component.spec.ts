import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  getButtonOrFail,
  getTextContent,
  getTextContentOrFail,
  testProviders,
} from '@testing/ds-test-helpers';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';

// Helpers spécifiques au composant ButtonCard
function getIconSlot(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement.querySelector('.icon-slot');
}

function getDescriptionSlot(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement.querySelector('.description-slot');
}

// Test host component with signals for reactive binding
@Component({
  selector: 'actee-test-host',
  imports: [ButtonCardComponent],
  template: `
    <actee-button-card
      [disabled]="disabled()"
      [active]="active()"
      [ariaLabel]="ariaLabel()"
      [topAligned]="topAligned()"
    >
      <svg slot="acteeIcon" width="24" height="24" viewBox="0 0 24 24">
        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" fill="currentColor" />
      </svg>
      {{ text }}
    </actee-button-card>
  `,
})
class TestHostComponent {
  readonly disabled = signal(false);
  readonly active = signal(false);
  readonly ariaLabel = signal<string | undefined>(undefined);
  readonly topAligned = signal(false);
  text = 'Électricité';
}

@Component({
  selector: 'actee-test-host-with-description',
  imports: [ButtonCardComponent],
  template: `
    <actee-button-card [disabled]="disabled()" [active]="active()">
      <svg slot="acteeIcon" width="24" height="24" viewBox="0 0 24 24">
        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" fill="currentColor" />
      </svg>
      {{ text }}
      <span slot="acteeDescription">{{ description }}</span>
    </actee-button-card>
  `,
})
class TestHostWithDescriptionComponent {
  readonly disabled = signal(false);
  readonly active = signal(false);
  text = "Je me connecte en tant qu'utilisateur";
  description =
    "Vous aurez accès à l'outil et à ses fonctionnalités selon les droits attribués par votre collectivité.";
}

@Component({
  selector: 'actee-test-host-bare-top-aligned',
  imports: [ButtonCardComponent],
  template: `
    <actee-button-card topAligned>
      {{ text }}
    </actee-button-card>
  `,
})
class TestHostBareTopAlignedComponent {
  text = 'Électricité';
}

describe('ButtonCardComponent', () => {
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

  it('should create', () => {
    expect(hostComponent).toBeTruthy();
  });

  describe('content projection', () => {
    it('should project icon content', () => {
      // Arrange
      const iconSlot = getIconSlot(fixture);

      // Assert
      expect(iconSlot, 'Icon slot should exist').toBeTruthy();
      const svg = iconSlot.querySelector('svg');
      expect(svg, 'SVG icon should be projected into the icon slot').toBeTruthy();
    });

    it('should project text content', () => {
      // Arrange
      const textContent = getTextContentOrFail(fixture);

      // Assert
      expect(
        textContent.textContent?.trim(),
        'Text should be projected into the content',
      ).toBe('Électricité');
    });
  });

  describe('disabled state', () => {
    it('should not be disabled by default', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(button.disabled, 'Button should not be disabled by default').toBe(false);
    });

    it('should be disabled when disabled input is true', async () => {
      // Arrange
      hostComponent.disabled.set(true);
      await fixture.whenStable();

      // Act
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.disabled,
        'Button should be disabled when disabled input is true',
      ).toBe(true);
    });

    it('should apply disabled class to host when disabled', async () => {
      // Arrange
      hostComponent.disabled.set(true);
      await fixture.whenStable();

      // Act
      const host = fixture.nativeElement.querySelector('actee-button-card');

      // Assert
      expect(
        host.classList.contains('disabled'),
        'Disabled class should be applied to host when disabled',
      ).toBe(true);
    });
  });

  describe('styling', () => {
    it('should have button-card class', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.classList.contains('button-card'),
        'Button should have button-card class',
      ).toBe(true);
    });

    it('should not have top-aligned class by default', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(button.classList.contains('top-aligned')).toBe(false);
    });

    it('should apply top-aligned class when topAligned input is true', async () => {
      // Arrange
      hostComponent.topAligned.set(true);
      await fixture.whenStable();

      // Act
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.classList.contains('top-aligned'),
        'Button should have top-aligned class when topAligned input is true',
      ).toBe(true);
    });

    it('should render with proper structure for styling', () => {
      // Arrange
      const button = getButtonOrFail(fixture);
      const iconSlot = getIconSlot(fixture);
      const textContent = getTextContent(fixture);

      // Assert
      expect(button, 'Button should be present').toBeTruthy();
      expect(iconSlot, 'Icon slot should be present for styling').toBeTruthy();
      expect(
        textContent,
        'Text content container should be present for styling',
      ).toBeTruthy();
    });
  });

  describe('accessibility', () => {
    it('should have button type', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(button.type, 'Button should have type "button"').toBe('button');
    });

    it('should have accessible text content', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.textContent.trim(),
        'Button text should be readable by screen readers',
      ).toContain('Électricité');
    });

    it('should not have aria-label by default', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.getAttribute('aria-label'),
        'Button should not have aria-label by default',
      ).toBeNull();
    });

    it('should apply aria-label when provided', async () => {
      // Arrange
      hostComponent.ariaLabel.set("Sélectionner l'électricité");
      await fixture.whenStable();

      // Act
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.getAttribute('aria-label'),
        'aria-label should be applied when provided',
      ).toBe("Sélectionner l'électricité");
    });

    it('should have disabled attribute when disabled', async () => {
      // Arrange
      hostComponent.disabled.set(true);
      await fixture.whenStable();

      // Act
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.hasAttribute('disabled'),
        'Button should have disabled attribute when disabled',
      ).toBe(true);
    });

    it('should not have aria-pressed by default', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.getAttribute('aria-pressed'),
        'Button should have aria-pressed="false" by default',
      ).toBe('false');
    });

    it('should have aria-pressed="true" when active', async () => {
      // Arrange
      hostComponent.active.set(true);
      await fixture.whenStable();

      // Act
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.getAttribute('aria-pressed'),
        'Button should have aria-pressed="true" when active',
      ).toBe('true');
    });
  });

  describe('active state', () => {
    it('should not be active by default', () => {
      // Arrange
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.classList.contains('active'),
        'Button should not be active by default',
      ).toBe(false);
    });

    it('should apply active class when active input is true', async () => {
      // Arrange
      hostComponent.active.set(true);
      await fixture.whenStable();

      // Act
      const button = getButtonOrFail(fixture);

      // Assert
      expect(
        button.classList.contains('active'),
        'Button should have active class when active input is true',
      ).toBe(true);
    });

    it('should apply active class to host when active', async () => {
      // Arrange
      hostComponent.active.set(true);
      await fixture.whenStable();

      // Act
      const host = fixture.nativeElement.querySelector('actee-button-card');

      // Assert
      expect(
        host.classList.contains('active'),
        'Active class should be applied to host when active',
      ).toBe(true);
    });
  });
});

describe('ButtonCardComponent with description', () => {
  let fixture: ComponentFixture<TestHostWithDescriptionComponent>;
  let hostComponent: TestHostWithDescriptionComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostWithDescriptionComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostWithDescriptionComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(hostComponent).toBeTruthy();
  });

  describe('description projection', () => {
    it('should project description content', () => {
      // Arrange
      const descriptionSlot = getDescriptionSlot(fixture);

      // Assert
      expect(descriptionSlot, 'Description slot should exist').toBeTruthy();
      expect(
        descriptionSlot.textContent?.trim(),
        'Description should be projected',
      ).toContain("Vous aurez accès à l'outil");
    });

    it('should project both title and description', () => {
      // Arrange
      const textContent = getTextContentOrFail(fixture);
      const descriptionSlot = getDescriptionSlot(fixture);

      // Assert
      expect(textContent.textContent?.trim(), 'Title should be projected').toContain(
        'Je me connecte',
      );
      expect(
        descriptionSlot.textContent?.trim(),
        'Description should be projected',
      ).toContain('Vous aurez accès');
    });

    it('should have proper structure with header and description', () => {
      // Arrange
      const button = getButtonOrFail(fixture);
      const header = button.querySelector('.header');
      const descriptionSlot = getDescriptionSlot(fixture);

      // Assert
      expect(header, 'Header should exist').toBeTruthy();
      expect(descriptionSlot, 'Description slot should exist').toBeTruthy();
    });
  });
});

describe('ButtonCardComponent with bare topAligned attribute', () => {
  let fixture: ComponentFixture<TestHostBareTopAlignedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostBareTopAlignedComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostBareTopAlignedComponent);
    await fixture.whenStable();
  });

  it('should apply top-aligned class when topAligned is used as a bare boolean attribute', () => {
    // Arrange
    const button = getButtonOrFail(fixture);

    // Assert
    expect(
      button.classList.contains('top-aligned'),
      'Button should have top-aligned class when topAligned is used as a bare attribute',
    ).toBe(true);
  });
});
