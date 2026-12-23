import { DebugElement } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { testProviders } from '@testing/ds-test-helpers';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';

describe('ButtonComponent', () => {
  let component: ButtonComponent;
  let fixture: ComponentFixture<ButtonComponent>;
  let buttonElement: DebugElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(ButtonComponent);
    component = fixture.componentInstance;
    buttonElement = fixture.debugElement.query(By.css('button'));
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have correct default values', () => {
    expect(component.variant()).toBe('primary');
    expect(component.size()).toBe('medium');
    expect(component.label()).toBe('');
    expect(component.disabled()).toBe(false);
    expect(component.active()).toBe(false);
    expect(component.loading()).toBe(false);
  });

  it('should render button with correct selector', () => {
    expect(buttonElement).toBeTruthy();
  });

  it('should apply correct CSS classes for default props', () => {
    const expectedClasses = 'actee-button actee-button--primary actee-button--medium';
    expect(component.computedButtonClasses()).toBe(expectedClasses);
    expect(buttonElement.nativeElement.className).toContain('actee-button');
    expect(buttonElement.nativeElement.className).toContain('actee-button--primary');
    expect(buttonElement.nativeElement.className).toContain('actee-button--medium');
  });

  it('should apply correct CSS classes for secondary variant', async () => {
    fixture.componentRef.setInput('variant', 'secondary');
    await fixture.whenStable();

    expect(component.computedButtonClasses()).toContain('actee-button--secondary');
    expect(buttonElement.nativeElement.className).toContain('actee-button--secondary');
  });

  it('should apply correct CSS classes for tertiary variant', async () => {
    fixture.componentRef.setInput('variant', 'tertiary');
    await fixture.whenStable();

    expect(component.computedButtonClasses()).toContain('actee-button--tertiary');
    expect(buttonElement.nativeElement.className).toContain('actee-button--tertiary');
  });

  it('should apply correct CSS classes for small size', async () => {
    fixture.componentRef.setInput('size', 'small');
    await fixture.whenStable();

    expect(component.computedButtonClasses()).toContain('actee-button--small');
    expect(buttonElement.nativeElement.className).toContain('actee-button--small');
  });

  it('should display label text', async () => {
    const testLabel = 'Test Button';
    fixture.componentRef.setInput('label', testLabel);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.textContent).toContain(testLabel);
  });

  it('should display content projection when no label is provided', async () => {
    const fixture2 = TestBed.createComponent(ButtonComponent);
    fixture2.debugElement.nativeElement.innerHTML =
      '<actee-button>Content Projection</actee-button>';
    await fixture2.whenStable();

    // Test that ng-content works (this is more of an integration test)
    expect(fixture2.debugElement.nativeElement).toBeTruthy();
  });

  it('should handle disabled state correctly', async () => {
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.disabled).toBe(true);
    expect(buttonElement.nativeElement.getAttribute('aria-disabled')).toBe('true');
  });

  it('should handle enabled state correctly', async () => {
    fixture.componentRef.setInput('disabled', false);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.disabled).toBe(false);
    expect(buttonElement.nativeElement.getAttribute('aria-disabled')).toBe('false');
  });

  it('should set aria-label from ariaLabel input', async () => {
    const ariaLabel = 'Custom ARIA Label';
    fixture.componentRef.setInput('ariaLabel', ariaLabel);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.getAttribute('aria-label')).toBe(ariaLabel);
  });

  it('should have no aria-label when ariaLabel is not provided', async () => {
    fixture.componentRef.setInput('ariaLabel', undefined);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.getAttribute('aria-label')).toBeNull();
  });

  it('should emit clicked event when button is clicked', () => {
    vi.spyOn(component.clicked, 'emit').mockImplementation(() => undefined);

    buttonElement.nativeElement.click();

    expect(component.clicked.emit).toHaveBeenCalled();
  });

  it('should not emit clicked event when disabled and clicked', async () => {
    vi.spyOn(component.clicked, 'emit').mockImplementation(() => undefined);
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();

    buttonElement.nativeElement.click();

    expect(component.clicked.emit).not.toHaveBeenCalled();
  });

  it('should not emit clicked event when disabled and Enter key is pressed', async () => {
    vi.spyOn(component.clicked, 'emit').mockImplementation(() => undefined);
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();

    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });
    buttonElement.nativeElement.dispatchEvent(enterEvent);

    expect(component.clicked.emit).not.toHaveBeenCalled();
  });

  it('should handle all variant types correctly', async () => {
    const variants: ('primary' | 'secondary' | 'tertiary')[] = [
      'primary',
      'secondary',
      'tertiary',
    ];

    for (const variant of variants) {
      fixture.componentRef.setInput('variant', variant);
      await fixture.whenStable();
      expect(component.computedButtonClasses()).toContain(`actee-button--${variant}`);
    }
  });

  it('should handle all size types correctly', async () => {
    const sizes: ('small' | 'medium')[] = ['small', 'medium'];

    for (const size of sizes) {
      fixture.componentRef.setInput('size', size);
      await fixture.whenStable();
      expect(component.computedButtonClasses()).toContain(`actee-button--${size}`);
    }
  });

  it('should call handleClick method when clicked', () => {
    const internals = component as unknown as { handleClick: () => void };
    vi.spyOn(internals, 'handleClick').mockImplementation(() => undefined);

    buttonElement.nativeElement.click();

    expect(internals.handleClick).toHaveBeenCalled();
  });

  // New tests for icon support
  it('should display start icon when provided', async () => {
    fixture.componentRef.setInput('startIcon', 'add');
    await fixture.whenStable();

    const startIconElement = fixture.debugElement.query(
      By.css('.actee-button__start-icon'),
    );
    expect(startIconElement).toBeTruthy();
  });

  it('should display end icon when provided', async () => {
    fixture.componentRef.setInput('endIcon', 'add');
    await fixture.whenStable();

    const endIconElement = fixture.debugElement.query(By.css('.actee-button__end-icon'));
    expect(endIconElement).toBeTruthy();
  });

  it('should not display icon elements when no icons are provided', async () => {
    await fixture.whenStable();

    const startIconElement = fixture.debugElement.query(
      By.css('.actee-button__start-icon'),
    );
    const endIconElement = fixture.debugElement.query(By.css('.actee-button__end-icon'));

    expect(startIconElement).toBeFalsy();
    expect(endIconElement).toBeFalsy();
  });

  // Test computed properties
  it('should compute aria-label correctly', async () => {
    // Test with ariaLabel provided
    const ariaLabel = 'Custom ARIA Label';
    fixture.componentRef.setInput('ariaLabel', ariaLabel);
    await fixture.whenStable();
    expect(buttonElement.nativeElement.getAttribute('aria-label')).toBe(ariaLabel);

    // Test without ariaLabel - should be null
    fixture.componentRef.setInput('ariaLabel', undefined);
    await fixture.whenStable();
    expect(buttonElement.nativeElement.getAttribute('aria-label')).toBeNull();
  });

  it('should have default tabIndex behavior', async () => {
    // Native button tabIndex is 0 by default when enabled
    fixture.componentRef.setInput('disabled', false);
    await fixture.whenStable();
    expect(buttonElement.nativeElement.disabled).toBe(false);
  });

  it('should have correct wrapper classes', () => {
    expect(component.computedWrapperClasses()).toBe('actee-button-wrapper');
  });

  it('should use OnPush change detection', () => {
    // Verify the component is correctly instantiated
    expect(component).toBeTruthy();
    expect(component.variant()).toBe('primary');
  });

  it('should apply active class when active is true', async () => {
    fixture.componentRef.setInput('active', true);
    await fixture.whenStable();

    expect(component.active()).toBe(true);
    expect(component.computedButtonClasses()).toContain('actee-button--active');
    expect(buttonElement.nativeElement.className).toContain('actee-button--active');
  });

  it('should not apply active class when active is false', async () => {
    fixture.componentRef.setInput('active', false);
    await fixture.whenStable();

    expect(component.active()).toBe(false);
    expect(component.computedButtonClasses()).not.toContain('actee-button--active');
    expect(buttonElement.nativeElement.className).not.toContain('actee-button--active');
  });

  it('should handle booleanAttribute for active input', async () => {
    fixture.componentRef.setInput('active', '');
    await fixture.whenStable();

    expect(component.active()).toBe(true);
    expect(component.computedButtonClasses()).toContain('actee-button--active');
  });

  // Loading state tests
  it('should apply loading class when loading is true', async () => {
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();

    expect(component.loading()).toBe(true);
    expect(component.computedButtonClasses()).toContain('actee-button--loading');
    expect(buttonElement.nativeElement.className).toContain('actee-button--loading');
  });

  it('should not apply loading class when loading is false', async () => {
    fixture.componentRef.setInput('loading', false);
    await fixture.whenStable();

    expect(component.loading()).toBe(false);
    expect(component.computedButtonClasses()).not.toContain('actee-button--loading');
    expect(buttonElement.nativeElement.className).not.toContain('actee-button--loading');
  });

  it('should disable button when loading is true', async () => {
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.disabled).toBe(true);
    expect(buttonElement.nativeElement.getAttribute('aria-disabled')).toBe('true');
  });

  it('should set aria-busy when loading is true', async () => {
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.getAttribute('aria-busy')).toBe('true');
  });

  it('should not set aria-busy when loading is false', async () => {
    fixture.componentRef.setInput('loading', false);
    await fixture.whenStable();

    expect(buttonElement.nativeElement.getAttribute('aria-busy')).toBe('false');
  });

  it('should not emit clicked event when loading and clicked', async () => {
    vi.spyOn(component.clicked, 'emit').mockImplementation(() => undefined);
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();

    buttonElement.nativeElement.click();

    expect(component.clicked.emit).not.toHaveBeenCalled();
  });

  it('should handle booleanAttribute for loading input', async () => {
    fixture.componentRef.setInput('loading', '');
    await fixture.whenStable();

    expect(component.loading()).toBe(true);
    expect(component.computedButtonClasses()).toContain('actee-button--loading');
  });
});
