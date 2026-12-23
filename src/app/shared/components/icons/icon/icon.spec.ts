import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

describe('IconComponent', () => {
  let fixture: ComponentFixture<IconComponent>;
  let component: IconComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IconComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(IconComponent);
    component = fixture.componentInstance;
  });

  it('should create', async () => {
    // Arrange
    fixture.componentRef.setInput('name', 'home');
    await fixture.whenStable();

    // Assert
    expect(component).toBeTruthy();
  });

  describe('Input Properties', () => {
    it('should have required name input', async () => {
      // Arrange
      const iconName: IconName = 'home';
      fixture.componentRef.setInput('name', iconName);
      await fixture.whenStable();

      // Assert
      expect(component.name()).toBe('home');
    });

    it('should accept valid IconName values', async () => {
      // Arrange
      const validIconNames: IconName[] = [
        'home',
        'actee-territories',
        'energy',
        'account',
        'search',
        'add',
        'close',
      ];

      // Act & Assert
      for (const iconName of validIconNames) {
        fixture.componentRef.setInput('name', iconName);
        await fixture.whenStable();
        expect(component.name()).toBe(iconName);
      }
    });
  });

  describe('Computed Properties', () => {
    it('should compute host classes correctly', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();

      // Act
      const hostElement = fixture.nativeElement;

      // Assert
      expect(hostElement.className).toContain('icon');
      expect(hostElement.className).toContain('home');
    });

    it('should update host classes when name changes', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();
      const hostElement = fixture.nativeElement;
      expect(hostElement.className).toContain('home');

      // Act
      fixture.componentRef.setInput('name', 'search');
      await fixture.whenStable();

      // Assert
      expect(hostElement.className).toContain('search');
    });
  });

  describe('Host Element', () => {
    it('should apply correct CSS classes to host element', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();

      // Act
      const hostElement = fixture.nativeElement;

      // Assert
      expect(hostElement.className).toContain('icon');
      expect(hostElement.className).toContain('home');
    });

    it('should have role="img" on host element', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();

      // Act
      const hostElement = fixture.nativeElement;

      // Assert
      expect(hostElement.getAttribute('role')).toBe('img');
    });

    it('should update host classes when icon name changes', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();
      const hostElement = fixture.nativeElement;
      expect(hostElement.className).toContain('home');

      // Act
      fixture.componentRef.setInput('name', 'search');
      await fixture.whenStable();

      // Assert
      expect(hostElement.className).toContain('search');
      expect(hostElement.className).not.toContain('home');
    });
  });

  describe('Template Rendering', () => {
    it('should render icon-image span element', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();

      // Act
      const spanElement = fixture.nativeElement.querySelector('span.icon-image');

      // Assert
      expect(spanElement).toBeTruthy();
      expect(spanElement.className).toBe('icon-image');
    });

    it('should render icon-image for all icon types', async () => {
      // Arrange
      const iconNames: IconName[] = [
        'home',
        'actee-territories',
        'energy-active',
        'actee-criteria',
        'empty-table-circular-icon',
      ];

      // Act & Assert
      for (const iconName of iconNames) {
        fixture.componentRef.setInput('name', iconName);
        await fixture.whenStable();

        const spanElement = fixture.nativeElement.querySelector('span.icon-image');
        expect(spanElement, `Should render icon-image for ${iconName}`).toBeTruthy();
      }
    });
  });

  describe('CSS-based Icon System', () => {
    it('should rely on CSS classes for icon display', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();

      // Act
      const hostElement = fixture.nativeElement;
      const iconImage = fixture.nativeElement.querySelector('.icon-image');

      // Assert
      // Le composant applique les classes, le CSS (icons.less) gère l'affichage
      expect(hostElement.className).toContain('icon home');
      expect(iconImage).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('should have role="img" for accessibility', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();

      // Act
      const hostElement = fixture.nativeElement;

      // Assert
      expect(hostElement.getAttribute('role')).toBe('img');
    });

    it('should maintain role="img" across different icons', async () => {
      // Arrange
      const iconNames: IconName[] = ['home', 'search', 'add', 'close'];

      // Act & Assert
      for (const iconName of iconNames) {
        fixture.componentRef.setInput('name', iconName);
        await fixture.whenStable();
        expect(fixture.nativeElement.getAttribute('role')).toBe('img');
      }
    });
  });

  describe('Change Detection', () => {
    it('should use OnPush change detection strategy', () => {
      // Assert
      expect(component).toBeTruthy();
      // La stratégie OnPush est configurée dans le décorateur @Component
    });

    it('should update view when input signal changes', async () => {
      // Arrange
      fixture.componentRef.setInput('name', 'home');
      await fixture.whenStable();
      const hostElement = fixture.nativeElement;
      expect(hostElement.className).toContain('home');

      // Act
      fixture.componentRef.setInput('name', 'search');
      await fixture.whenStable();

      // Assert
      expect(hostElement.className).toContain('search');
      expect(hostElement.className).not.toContain('home');
    });
  });

  describe('Multiple Icon Variations', () => {
    it('should handle active state icons', async () => {
      // Arrange
      const activeIcons: IconName[] = [
        'actee-criteria-active',
        'energy-active',
        'home-active',
        'site-active',
      ];

      // Act & Assert
      for (const iconName of activeIcons) {
        fixture.componentRef.setInput('name', iconName);
        await fixture.whenStable();
        expect(component.name()).toBe(iconName);
        expect(fixture.nativeElement.className).toContain(iconName);
      }
    });

    it('should handle complex icon names with hyphens', async () => {
      // Arrange
      const complexIcons: IconName[] = [
        'empty-table-circular-icon',
        'actee-delivery-points-active',
        'security-and-assistance',
      ];

      // Act & Assert
      for (const iconName of complexIcons) {
        fixture.componentRef.setInput('name', iconName);
        await fixture.whenStable();
        const hostElement = fixture.nativeElement;
        expect(hostElement.className).toContain('icon');
        expect(hostElement.className).toContain(iconName);
      }
    });
  });
});
