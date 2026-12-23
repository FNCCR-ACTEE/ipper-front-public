import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Component, input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { provideRouter, RouterOutlet } from '@angular/router';
import { SidebarStore } from '@features/sidebar/sidebar.store';
import { PageLayoutComponent } from './page-layout.component';

@Component({
  selector: 'ipper-op-selector',
  template: '<div class="mock-op-selector"></div>',
})
class MockOpSelectorComponent {}

@Component({
  selector: 'ipper-sidebar',
  template: '<div class="mock-sidebar"></div>',
})
class MockSidebarComponent {}

@Component({
  selector: 'ipper-footer',
  template: '<div class="mock-footer"></div>',
})
class MockFooterComponent {
  minimized = input(false);
  sticky = input(false);
}

describe('PageLayoutComponent', () => {
  let component: PageLayoutComponent;
  let fixture: ComponentFixture<PageLayoutComponent>;
  let minimizedSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    minimizedSignal = signal(false);

    await TestBed.configureTestingModule({
      imports: [PageLayoutComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SidebarStore, useValue: { minimized: minimizedSignal } },
        provideRouter([]),
      ],
    })
      .overrideComponent(PageLayoutComponent, {
        set: {
          imports: [
            MockOpSelectorComponent,
            MockSidebarComponent,
            MockFooterComponent,
            RouterOutlet,
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(PageLayoutComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Template Structure', () => {
    it('should render page layout wrapper', () => {
      const pageLayout = fixture.debugElement.query(By.css('.page-layout'));
      expect(pageLayout).toBeTruthy();
    });

    it('should render op selector component', () => {
      const opSelector = fixture.debugElement.query(By.css('ipper-op-selector'));
      expect(opSelector).toBeTruthy();
    });

    it('should render sidebar component', () => {
      const sidebar = fixture.debugElement.query(By.css('ipper-sidebar'));
      expect(sidebar).toBeTruthy();
    });

    it('should render page content area', () => {
      const pageContent = fixture.debugElement.query(By.css('.page-content'));
      expect(pageContent).toBeTruthy();
    });

    it('should maintain component order in template', () => {
      const pageLayout = fixture.debugElement.query(By.css('.page-layout'));
      const children = pageLayout.children;

      expect(children[0].nativeElement.tagName.toLowerCase()).toBe('ipper-op-selector');
      expect(children[1].nativeElement.tagName.toLowerCase()).toBe('ipper-sidebar');
      expect(children[2].nativeElement.classList).toContain('page-content');
    });
  });

  describe('Sidebar minimized state', () => {
    it('should not apply nav-closed class when sidebar is expanded', () => {
      const pageContent = fixture.debugElement.query(By.css('.page-content'));
      expect(pageContent.nativeElement.classList).not.toContain('nav-closed');
    });

    it('should apply nav-closed class when sidebar is minimized', async () => {
      minimizedSignal.set(true);
      await fixture.whenStable();

      const pageContent = fixture.debugElement.query(By.css('.page-content'));
      expect(pageContent.nativeElement.classList).toContain('nav-closed');
    });

    it('should toggle nav-closed class reactively', async () => {
      const pageContent = fixture.debugElement.query(By.css('.page-content'));

      minimizedSignal.set(true);
      await fixture.whenStable();
      expect(pageContent.nativeElement.classList).toContain('nav-closed');

      minimizedSignal.set(false);
      await fixture.whenStable();
      expect(pageContent.nativeElement.classList).not.toContain('nav-closed');
    });
  });

  describe('Router outlet', () => {
    it('should render router-outlet inside page-content div', () => {
      const pageContent = fixture.debugElement.query(By.css('.page-content'));
      const routerOutlet = pageContent.query(By.directive(RouterOutlet));
      expect(routerOutlet).toBeTruthy();
    });
  });
});
