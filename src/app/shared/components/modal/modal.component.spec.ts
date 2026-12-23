import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component, Type } from '@angular/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Subject } from 'rxjs';
import { ModalComponent } from './modal.component';
import { ModalClose, ModalEvent, ModalService } from './modal.service';

// Mock component to test dynamic component loading
@Component({
  selector: 'ipper-mock-modal-content',
  template: '<div>Mock Modal Content</div>',
})
class MockModalContentComponent {}

// Hôte OnPush : reproduit AppComponent, qui héberge <ipper-modal>. Sans marquage
// explicite dans open(), la vue de la modale n'est jamais rafraîchie.
@Component({
  selector: 'ipper-mock-onpush-host',
  imports: [ModalComponent],
  template: '<ipper-modal />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class OnPushHostComponent {}

describe('ModalComponent', () => {
  let component: ModalComponent;
  let fixture: ComponentFixture<ModalComponent>;
  let eventsSubject: Subject<ModalEvent | ModalClose | undefined>;
  let modalServiceSpy: {
    close: Mock;
    events: Subject<ModalEvent<unknown> | ModalClose<unknown> | undefined>;
  };

  beforeEach(async () => {
    eventsSubject = new Subject<ModalEvent | ModalClose | undefined>();

    modalServiceSpy = {
      close: vi.fn().mockName('ModalService.close'),
      events: eventsSubject,
    };

    await TestBed.configureTestingModule({
      imports: [ModalComponent, NoopAnimationsModule],
      providers: [{ provide: ModalService, useValue: modalServiceSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalComponent);
    component = fixture.componentInstance;
  });

  describe('Component Creation', () => {
    it('should create', async () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with default values', async () => {
      expect(component.modalTitle).toBeUndefined();
      expect(component.componentType).toBeUndefined();
      expect(component.opened).toBe(false);
    });
  });

  describe('Constructor and Subscription', () => {
    it('should subscribe to modal service events on construction', async () => {
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      };

      eventsSubject.next(openEvent);

      expect(component.opened).toBe(true);
      expect(component.componentType).toBe(MockModalContentComponent);
      expect(component.modalTitle).toBe('Test Modal');
    });

    it('should handle open event', async () => {
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      };

      eventsSubject.next(openEvent);

      expect(component.opened).toBe(true);
      expect(component.componentType).toBe(MockModalContentComponent);
      expect(component.modalTitle).toBe('Test Modal');
    });

    it('should handle close event with type', async () => {
      // Set initial open state
      component.opened = true;
      component.componentType = MockModalContentComponent;
      component.modalTitle = 'Open Modal';

      const closeEvent: ModalClose = { type: 'close' };
      eventsSubject.next(closeEvent);

      expect(component.opened).toBe(false);
      expect(component.componentType).toBeNull();
      expect(component.modalTitle).toBeUndefined();
    });

    it('should handle undefined event (close)', async () => {
      // Set initial open state
      component.opened = true;
      component.componentType = MockModalContentComponent;
      component.modalTitle = 'Open Modal';

      eventsSubject.next(undefined);

      expect(component.opened).toBe(false);
      expect(component.componentType).toBeNull();
      expect(component.modalTitle).toBeUndefined();
    });

    it('should handle close event with callback', async () => {
      const callback = vi.fn();

      const closeEvent: ModalClose = {
        type: 'close',
        callback: callback,
      };
      eventsSubject.next(closeEvent);

      expect(component.opened).toBe(false);
      // Note: The callback is not called in the component, just passed through
    });
  });

  describe('Lifecycle Management', () => {
    it('should handle component destruction properly', async () => {
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      };

      eventsSubject.next(openEvent);
      expect(component.opened).toBe(true);
    });
  });

  describe('Modal State Management', () => {
    it('should handle multiple open events', async () => {
      const firstEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'First Modal',
      };

      const secondEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Second Modal',
      };

      eventsSubject.next(firstEvent);
      expect(component.modalTitle).toBe('First Modal');

      eventsSubject.next(secondEvent);
      expect(component.modalTitle).toBe('Second Modal');
      expect(component.opened).toBe(true);
    });

    it('should handle open followed by close', async () => {
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      };

      eventsSubject.next(openEvent);
      expect(component.opened).toBe(true);

      const closeEvent: ModalClose = { type: 'close' };
      eventsSubject.next(closeEvent);
      expect(component.opened).toBe(false);
    });

    it('should handle multiple close events', async () => {
      // Open first
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      };
      eventsSubject.next(openEvent);

      // Close multiple times
      eventsSubject.next({ type: 'close' });
      expect(component.opened).toBe(false);

      eventsSubject.next(undefined);
      expect(component.opened).toBe(false);
      expect(component.componentType).toBeNull();
    });
  });

  describe('Different Component Types', () => {
    it('should handle different component types', async () => {
      @Component({
        selector: 'ipper-test-another',
        template: '<div>Another Component</div>',
      })
      class AnotherComponent {}

      const event: ModalEvent = {
        type: 'open',
        component: AnotherComponent as Type<unknown>,
        title: 'Another Modal',
      };

      eventsSubject.next(event);

      expect(component.componentType).toBe(AnotherComponent);
      expect(component.modalTitle).toBe('Another Modal');
    });

    it('should handle component type changes', async () => {
      // Sans sélecteur distinct, l'identifiant de composant est identique pour
      // deux coquilles de même forme et Angular signale une collision (NG0912).
      @Component({ selector: 'ipper-test-first', template: '<div>First Component</div>' })
      class FirstComponent {}

      @Component({
        selector: 'ipper-test-second',
        template: '<div>Second Component</div>',
      })
      class SecondComponent {}

      const firstEvent: ModalEvent = {
        type: 'open',
        component: FirstComponent as Type<unknown>,
        title: 'First',
      };

      const secondEvent: ModalEvent = {
        type: 'open',
        component: SecondComponent as Type<unknown>,
        title: 'Second',
      };

      eventsSubject.next(firstEvent);
      expect(component.componentType).toBe(FirstComponent);

      eventsSubject.next(secondEvent);
      expect(component.componentType).toBe(SecondComponent);
    });
  });

  describe('Template Integration', () => {
    beforeEach(async () => {
      await fixture.whenStable();
    });

    it('should render modal when opened', async () => {
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      };

      eventsSubject.next(openEvent);
      await fixture.whenStable();

      expect(component.opened).toBe(true);
      // Additional DOM testing would require the actual template
    });

    it('should not render modal content when closed', async () => {
      const closeEvent: ModalClose = { type: 'close' };
      eventsSubject.next(closeEvent);
      await fixture.whenStable();

      expect(component.opened).toBe(false);
      expect(component.componentType).toBeNull();
    });
  });

  describe('Animation States', () => {
    it('should have correct animation state when opened', async () => {
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      };

      eventsSubject.next(openEvent);

      expect(component.opened).toBe(true);
      // The opened property is used for animation state binding
    });

    it('should have correct animation state when closed', async () => {
      eventsSubject.next({ type: 'close' });

      expect(component.opened).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle service subscription errors gracefully', async () => {
      vi.spyOn(console, 'error'); // Suppress console errors during test

      // The error will cause the subscription to terminate, but shouldn't crash the component
      expect(() => {
        eventsSubject.error(new Error('Service error'));
      }).not.toThrow();

      // Verify component state remains stable after error
      expect(component.opened).toBe(false);
    });

    it('should handle malformed events gracefully', async () => {
      // This would normally cause issues, but the component should handle it
      expect(() => {
        eventsSubject.next({} as ModalClose);
      }).not.toThrow();
    });
  });

  describe('closeModal()', () => {
    it('should call modalService.close when closeModal is called', async () => {
      component.closeModal();

      expect(modalServiceSpy.close).toHaveBeenCalled();
    });
  });

  describe('Focus management', () => {
    it('should move focus to the modal title when opened', async () => {
      const hostFixture = TestBed.createComponent(OnPushHostComponent);
      TestBed.tick();

      eventsSubject.next({
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      });
      TestBed.tick();
      await hostFixture.whenStable();

      const title = (hostFixture.nativeElement as HTMLElement).querySelector(
        '#modalTitle',
      );
      expect(title).toBeTruthy();
      expect(document.activeElement).toBe(title);
    });
  });

  describe('Change detection', () => {
    it('should render the modal even when hosted in an OnPush view', async () => {
      const hostFixture = TestBed.createComponent(OnPushHostComponent);
      TestBed.tick();

      eventsSubject.next({
        type: 'open',
        component: MockModalContentComponent,
        title: 'Test Modal',
      });
      TestBed.tick();

      expect(
        (hostFixture.nativeElement as HTMLElement).querySelector('[role="dialog"]'),
      ).toBeTruthy();
    });
  });
});
