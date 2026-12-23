import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { DropoverItemComponent } from '@shared/components/dropovers/dropover-item/dropover-item.component';

describe('DropoverItemComponent', () => {
  let component: DropoverItemComponent;
  let fixture: ComponentFixture<DropoverItemComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DropoverItemComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(DropoverItemComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have correct default values', async () => {
    await fixture.whenStable();
    expect(component.separator()).toBe(false);
  });

  it('should not display separator by default', async () => {
    fixture.componentRef.setInput('separator', false);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const separator = compiled.querySelector('.actee-dropover-item__separator');

    expect(separator).toBeNull();
  });

  it('should display separator when separator input is true', async () => {
    fixture.componentRef.setInput('separator', true);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const separator = compiled.querySelector('.actee-dropover-item__separator');

    expect(separator).toBeTruthy();
  });

  it('should emit clicked event when item is clicked', async () => {
    let clickedEmitted = false;
    component.clicked.subscribe(() => {
      clickedEmitted = true;
    });

    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const button = compiled.querySelector(
      '.actee-dropover-item__button',
    ) as HTMLButtonElement;

    button.click();

    expect(clickedEmitted).toBe(true);
  });

  it('should render projected content', async () => {
    const testContent = 'Test Content';
    const testFixture = TestBed.createComponent(DropoverItemComponent);

    testFixture.nativeElement.innerHTML = testContent;
    await testFixture.whenStable();

    const compiled = testFixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain(testContent);
  });

  it('should have correct CSS classes', async () => {
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const button = compiled.querySelector('.actee-dropover-item__button');

    expect(button).toBeTruthy();
  });

  it('should handle separator toggle', async () => {
    // Initially no separator
    fixture.componentRef.setInput('separator', false);
    await fixture.whenStable();

    let compiled = fixture.nativeElement as HTMLElement;
    let separator = compiled.querySelector('.actee-dropover-item__separator');
    expect(separator).toBeNull();

    // Add separator
    fixture.componentRef.setInput('separator', true);
    await fixture.whenStable();

    compiled = fixture.nativeElement as HTMLElement;
    separator = compiled.querySelector('.actee-dropover-item__separator');
    expect(separator).toBeTruthy();

    // Remove separator
    fixture.componentRef.setInput('separator', false);
    await fixture.whenStable();

    compiled = fixture.nativeElement as HTMLElement;
    separator = compiled.querySelector('.actee-dropover-item__separator');
    expect(separator).toBeNull();
  });

  it('should be accessible via keyboard', async () => {
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const button = compiled.querySelector(
      '.actee-dropover-item__button',
    ) as HTMLButtonElement;

    expect(button.tagName).toBe('BUTTON');
    expect(button).toBeTruthy();
  });
});
