import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimations } from '@angular/platform-browser/animations';
import { testProviders } from '@testing/ds-test-helpers';
import { DrawerStackService } from '@shared/components/drawers/drawer-stack.service';
import { DrawerComponent } from '@shared/components/drawers/drawer/drawer.component';

describe('DrawerComponent', () => {
  let fixture: ComponentFixture<DrawerComponent>;
  let component: DrawerComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [DrawerComponent],
      providers: [...testProviders, provideAnimations()],
    });
    fixture = TestBed.createComponent(DrawerComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    // Reset body overflow after each test
    document.body.style.overflow = 'auto';
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('default values', () => {
    it('should have default position left', () => {
      expect(component.position()).toBe('left');
    });

    it('should have default mode over', () => {
      expect(component.mode()).toBe('over');
    });

    it('should have default isOpen false', () => {
      expect(component.isOpen()).toBe(false);
    });

    it('should have default drawerWidth 300px', () => {
      expect(component.drawerWidth()).toBe('300px');
    });
  });

  describe('isOpen model', () => {
    it('should toggle isOpen', () => {
      expect(component.isOpen()).toBe(false);
      component.isOpen.set(true);
      expect(component.isOpen()).toBe(true);
      component.isOpen.set(false);
      expect(component.isOpen()).toBe(false);
    });
  });

  describe('position input', () => {
    it('should apply is-right class when position is right', async () => {
      fixture.componentRef.setInput('position', 'right');
      await fixture.whenStable();

      expect(fixture.nativeElement.classList.contains('is-right')).toBe(true);
    });

    it('should not have is-right class when position is left', async () => {
      fixture.componentRef.setInput('position', 'left');
      await fixture.whenStable();

      expect(fixture.nativeElement.classList.contains('is-right')).toBe(false);
    });
  });

  describe('backdrop in over mode', () => {
    it('should show backdrop when mode is over and isOpen is true', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.drawer-backdrop');
      expect(backdrop).not.toBeNull();
    });

    it('should not show backdrop when mode is over and isOpen is false', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(false);
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.drawer-backdrop');
      expect(backdrop).toBeNull();
    });

    it('should not show backdrop when mode is push', async () => {
      fixture.componentRef.setInput('mode', 'push');
      component.isOpen.set(true);
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.drawer-backdrop');
      expect(backdrop).toBeNull();
    });
  });

  describe('closeOverDrawer', () => {
    it('should close drawer when mode is over', () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);

      component.closeOverDrawer();

      expect(component.isOpen()).toBe(false);
    });

    it('should not close drawer when mode is push', () => {
      fixture.componentRef.setInput('mode', 'push');
      component.isOpen.set(true);

      component.closeOverDrawer();

      expect(component.isOpen()).toBe(true);
    });
  });

  describe('backdrop click', () => {
    it('should close drawer when backdrop is clicked', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.drawer-backdrop');
      backdrop?.click();
      await fixture.whenStable();

      expect(component.isOpen()).toBe(false);
    });
  });

  describe('escape key', () => {
    it('should close drawer on escape key in over mode', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      window.dispatchEvent(event);
      await fixture.whenStable();

      expect(component.isOpen()).toBe(false);
    });

    it('should not close drawer on escape key in push mode', async () => {
      fixture.componentRef.setInput('mode', 'push');
      component.isOpen.set(true);
      await fixture.whenStable();

      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      window.dispatchEvent(event);
      await fixture.whenStable();

      expect(component.isOpen()).toBe(true);
    });
  });

  describe('drawer element', () => {
    it('should show drawer element when isOpen is true', async () => {
      component.isOpen.set(true);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer');
      expect(drawer).not.toBeNull();
    });

    it('should not show drawer element when isOpen is false', async () => {
      component.isOpen.set(false);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer');
      expect(drawer?.classList.contains('opened')).toBe(false);
    });

    it('should apply drawer-left class for left position', async () => {
      fixture.componentRef.setInput('position', 'left');
      component.isOpen.set(true);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer');
      expect(drawer?.classList.contains('drawer-left')).toBe(true);
    });

    it('should apply drawer-right class for right position', async () => {
      fixture.componentRef.setInput('position', 'right');
      component.isOpen.set(true);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer');
      expect(drawer?.classList.contains('drawer-right')).toBe(true);
    });

    it('should apply drawer-over class for over mode', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer');
      expect(drawer?.classList.contains('drawer-over')).toBe(true);
    });

    it('should apply drawer-push class for push mode', async () => {
      fixture.componentRef.setInput('mode', 'push');
      component.isOpen.set(true);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer');
      expect(drawer?.classList.contains('drawer-push')).toBe(true);
    });

    it('should apply custom drawer width', async () => {
      fixture.componentRef.setInput('drawerWidth', '500px');
      component.isOpen.set(true);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer') as HTMLElement;
      expect(drawer?.style.getPropertyValue('--drawer-width')).toBe('500px');
    });
  });

  describe('stack integration', () => {
    let stackService: DrawerStackService;

    beforeEach(() => {
      stackService = TestBed.inject(DrawerStackService);
    });

    it('should register with stack when opened in over mode', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      expect(stackService.stack().length).toBe(1);
    });

    it('should unregister from stack when closed', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      component.isOpen.set(false);
      await fixture.whenStable();

      expect(stackService.stack().length).toBe(0);
    });

    it('should not register in push mode', async () => {
      fixture.componentRef.setInput('mode', 'push');
      component.isOpen.set(true);
      await fixture.whenStable();

      expect(stackService.stack().length).toBe(0);
    });

    it('should apply dynamic z-index from stack', async () => {
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      const drawer = fixture.nativeElement.querySelector('.drawer') as HTMLElement;
      expect(drawer?.style.zIndex).toBeTruthy();
    });

    it('should show backdrop for each drawer', async () => {
      // First drawer
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.drawer-backdrop');
      expect(backdrop).not.toBeNull();

      // Second drawer in separate fixture
      const fixture2 = TestBed.createComponent(DrawerComponent);
      fixture2.componentRef.setInput('mode', 'over');
      fixture2.componentInstance.isOpen.set(true);
      await fixture2.whenStable();

      const backdrop2 = fixture2.nativeElement.querySelector('.drawer-backdrop');
      expect(backdrop2).not.toBeNull();
    });

    it('should close only top drawer on escape (LIFO)', async () => {
      // First drawer
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      // Second drawer
      const fixture2 = TestBed.createComponent(DrawerComponent);
      fixture2.componentRef.setInput('mode', 'over');
      fixture2.componentInstance.isOpen.set(true);
      await fixture2.whenStable();

      expect(stackService.stack().length).toBe(2);

      // Press Escape
      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      window.dispatchEvent(event);
      await fixture.whenStable();
      await fixture2.whenStable();

      // First drawer should still be open
      expect(component.isOpen()).toBe(true);
      // Second drawer should be closed
      expect(fixture2.componentInstance.isOpen()).toBe(false);
      expect(stackService.stack().length).toBe(1);
    });

    it('should close top drawer when any backdrop is clicked (LIFO)', async () => {
      // First drawer
      fixture.componentRef.setInput('mode', 'over');
      component.isOpen.set(true);
      await fixture.whenStable();

      // Second drawer
      const fixture2 = TestBed.createComponent(DrawerComponent);
      fixture2.componentRef.setInput('mode', 'over');
      fixture2.componentInstance.isOpen.set(true);
      await fixture2.whenStable();

      expect(stackService.stack().length).toBe(2);

      // Click on first drawer's backdrop
      const backdrop1 = fixture.nativeElement.querySelector('.drawer-backdrop');
      backdrop1?.click();
      await fixture.whenStable();
      await fixture2.whenStable();

      // Top drawer (second) should be closed, first should remain open
      expect(fixture2.componentInstance.isOpen()).toBe(false);
      expect(component.isOpen()).toBe(true);
      expect(stackService.stack().length).toBe(1);
    });
  });
});
