import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DrawerTopBarComponent } from '@shared/components/drawers/drawer-top-bar/drawer-top-bar.component';
import { testProviders } from '@testing/ds-test-helpers';

describe('DrawerTopBarComponent', () => {
  let fixture: ComponentFixture<DrawerTopBarComponent>;
  let component: DrawerTopBarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DrawerTopBarComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(DrawerTopBarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should default to dark color', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.classList).toContain('actee-drawer-top-bar--color-dark');
  });

  it('should apply the color class when color is set', () => {
    fixture.componentRef.setInput('color', 'light');
    fixture.detectChanges();
    expect(fixture.nativeElement.classList).toContain(
      'actee-drawer-top-bar--color-light',
    );
  });
});
