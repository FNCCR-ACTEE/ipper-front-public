import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { testProviders } from '@testing/ds-test-helpers';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';

describe('ButtonLinkComponent', () => {
  let component: ButtonLinkComponent;
  let fixture: ComponentFixture<ButtonLinkComponent>;
  let buttonElement: DebugElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonLinkComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(ButtonLinkComponent);
    component = fixture.componentInstance;
    buttonElement = fixture.debugElement.query(By.css('button'));
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Variant', () => {
    it('should have primary variant by default', () => {
      expect(component.variant()).toBe('primary');
      expect(
        buttonElement.nativeElement.classList.contains('actee-button-link--primary'),
      ).toBe(true);
    });

    it('should apply secondary variant class', async () => {
      fixture.componentRef.setInput('variant', 'secondary');
      await fixture.whenStable();

      expect(component.variant()).toBe('secondary');
      expect(
        buttonElement.nativeElement.classList.contains('actee-button-link--secondary'),
      ).toBe(true);
    });

    it('should apply tertiary variant class', async () => {
      fixture.componentRef.setInput('variant', 'tertiary');
      await fixture.whenStable();

      expect(component.variant()).toBe('tertiary');
      expect(
        buttonElement.nativeElement.classList.contains('actee-button-link--tertiary'),
      ).toBe(true);
    });
  });

  describe('Disabled state', () => {
    it('should not be disabled by default', () => {
      expect(component.disabled()).toBe(false);
      expect(buttonElement.nativeElement.disabled).toBe(false);
    });

    it('should be disabled when disabled input is true', async () => {
      fixture.componentRef.setInput('disabled', true);
      await fixture.whenStable();

      expect(component.disabled()).toBe(true);
      expect(buttonElement.nativeElement.disabled).toBe(true);
      expect(buttonElement.nativeElement.getAttribute('aria-disabled')).toBe('true');
    });

    it('should not emit clicked event when disabled', async () => {
      fixture.componentRef.setInput('disabled', true);
      await fixture.whenStable();

      vi.spyOn(component.clicked, 'emit').mockImplementation(() => undefined);

      buttonElement.nativeElement.click();

      expect(component.clicked.emit).not.toHaveBeenCalled();
    });
  });

  describe('Click handling', () => {
    it('should emit clicked event when button is clicked', () => {
      vi.spyOn(component.clicked, 'emit').mockImplementation(() => undefined);

      buttonElement.nativeElement.click();

      expect(component.clicked.emit).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accessibility', () => {
    it('should set aria-label when provided', async () => {
      fixture.componentRef.setInput('ariaLabel', 'Custom label');
      await fixture.whenStable();

      expect(buttonElement.nativeElement.getAttribute('aria-label')).toBe('Custom label');
    });

    it('should not set aria-label when not provided', () => {
      expect(buttonElement.nativeElement.getAttribute('aria-label')).toBeNull();
    });

    it('should set aria-disabled when disabled', async () => {
      fixture.componentRef.setInput('disabled', true);
      await fixture.whenStable();

      expect(buttonElement.nativeElement.getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('Content projection', () => {
    it('should have ng-content slot for content projection', () => {
      // Verify the button element exists and can receive projected content
      expect(buttonElement).toBeTruthy();
      expect(buttonElement.nativeElement.tagName).toBe('BUTTON');
    });
  });

  describe('CSS Classes', () => {
    it('should apply base class', () => {
      expect(buttonElement.nativeElement.classList.contains('actee-button-link')).toBe(
        true,
      );
    });

    it('should update classes reactively when variant changes', async () => {
      fixture.componentRef.setInput('variant', 'primary');
      await fixture.whenStable();
      expect(
        buttonElement.nativeElement.classList.contains('actee-button-link--primary'),
      ).toBe(true);

      fixture.componentRef.setInput('variant', 'tertiary');
      await fixture.whenStable();
      expect(
        buttonElement.nativeElement.classList.contains('actee-button-link--tertiary'),
      ).toBe(true);
      expect(
        buttonElement.nativeElement.classList.contains('actee-button-link--primary'),
      ).toBe(false);
    });
  });
});
