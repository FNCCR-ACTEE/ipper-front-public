import type { Mock } from 'vitest';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OverlayStackService } from '@shared/services/overlay-stack.service';
import type { OverlayHandle } from '@shared/services/overlay-stack.service';
import { PopoverComponent } from './popover.component';
import { PopoverRequest, PopoverService } from './popover.service';

@Component({
  selector: 'ipper-mock-popover-content',
  template: '<button type="button">Action</button>',
})
class MockPopoverContentComponent {
  data = input<unknown>();
  onEmit = input<(value: unknown) => void>();
}

/**
 * Simule un composant du design system projeté dans la popover (ex. actee-dropover) :
 * il s'empile lui aussi dans l'OverlayStackService pendant sa construction.
 */
@Component({
  selector: 'ipper-mock-stacking-content',
  template: '<button type="button">Action</button>',
})
class MockStackingContentComponent {
  constructor() {
    inject(OverlayStackService).register(() => undefined);
  }
}

@Component({
  selector: 'ipper-mock-onpush-host',
  imports: [PopoverComponent],
  template: '<ipper-popover />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class OnPushHostComponent {}

describe('PopoverComponent', () => {
  let fixture: ComponentFixture<OnPushHostComponent>;
  let service: PopoverService;
  let trigger: HTMLButtonElement;
  let overlayStackSpy: { register: Mock };
  let overlayHandleSpy: OverlayHandle & { close: Mock; unregister: Mock };
  let registeredCloseCallback: (() => void) | undefined;

  function buildRequest(overrides: Partial<PopoverRequest> = {}): PopoverRequest {
    return {
      component: MockPopoverContentComponent,
      targetBoundingRect: trigger.getBoundingClientRect(),
      target: trigger,
      ...overrides,
    };
  }

  function wrapper(): HTMLElement | null {
    return fixture.nativeElement.querySelector('.popover-wrapper');
  }

  function isPositioned(): boolean {
    return wrapper()?.classList.contains('popover-wrapper--positioned') ?? false;
  }

  /**
   * `TestBed.tick()` exécute le cycle complet (rendu + phases afterRender), là où
   * `fixture.detectChanges()` ne fait que le rendu. C'est donc lui qui déclenche la
   * mesure et le positionnement.
   */
  function open(request = buildRequest()): void {
    service.open(request);
    TestBed.tick();
  }

  beforeEach(async () => {
    registeredCloseCallback = undefined;
    overlayHandleSpy = {
      close: vi.fn().mockName('OverlayHandle.close'),
      unregister: vi.fn().mockName('OverlayHandle.unregister'),
    };
    overlayStackSpy = {
      register: vi.fn((closeCallback: () => void) => {
        registeredCloseCallback = closeCallback;
        return overlayHandleSpy;
      }),
    };

    await TestBed.configureTestingModule({
      imports: [OnPushHostComponent],
      providers: [{ provide: OverlayStackService, useValue: overlayStackSpy }],
    }).compileComponents();

    trigger = document.createElement('button');
    document.body.appendChild(trigger);

    service = TestBed.inject(PopoverService);
    fixture = TestBed.createComponent(OnPushHostComponent);
    TestBed.tick();
  });

  afterEach(() => {
    service.close();
    trigger.remove();
  });

  it('should render nothing while closed', () => {
    expect(wrapper()).toBeNull();
  });

  it('should render the requested component under an OnPush host', () => {
    open();

    expect(wrapper()).not.toBeNull();
    expect(wrapper()?.querySelector('button')?.textContent).toContain('Action');
  });

  it('should position the popover in the same tick, without setTimeout', () => {
    open();

    expect(isPositioned()).toBe(true);
    expect(wrapper()?.style.top).toBe('12px');
    expect(wrapper()?.style.left).toBe('0px');
  });

  it('should hide the popover until it has been measured', () => {
    service.open(buildRequest());
    // Rendu seul, sans les phases afterRender : la mesure n'a pas encore eu lieu.
    fixture.detectChanges();

    expect(wrapper()).not.toBeNull();
    expect(isPositioned()).toBe(false);
  });

  it('should forward data and onEmit to the projected component', () => {
    const onEmit = vi.fn().mockName('onEmit');

    open(buildRequest({ data: { label: 'test' }, onEmit }));

    const content = fixture.debugElement.query(
      (node) => node.componentInstance instanceof MockPopoverContentComponent,
    ).componentInstance as MockPopoverContentComponent;

    expect(content.data()).toEqual({ label: 'test' });
    expect(content.onEmit()).toBe(onEmit);
  });

  it('should focus the first focusable element of the popover', () => {
    open();

    expect(document.activeElement).toBe(wrapper()?.querySelector('button'));
  });

  it('should give the focus back to the trigger on close', () => {
    open();

    service.close();
    TestBed.tick();

    expect(wrapper()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('should re-measure when another popover is opened', () => {
    open();
    const firstWrapper = wrapper();

    open(buildRequest({ position: 'top' }));

    expect(wrapper()).toBe(firstWrapper);
    expect(isPositioned()).toBe(true);
    // 'top' place la popover au-dessus de la cible : hauteur mesurée (0 en jsdom) + 12px.
    expect(wrapper()?.style.top).toBe('-12px');
  });

  describe('overlay stack', () => {
    it('should register the overlay on open and unregister it on close', () => {
      open();

      expect(overlayStackSpy.register).toHaveBeenCalledTimes(1);

      service.close();
      TestBed.tick();

      expect(overlayHandleSpy.unregister).toHaveBeenCalled();
    });

    it('should close through the service when the overlay stack closes it', () => {
      open();

      registeredCloseCallback?.();
      TestBed.tick();

      expect(service.request()).toBeNull();
      expect(wrapper()).toBeNull();
    });

    it('should stack the popover above the overlays registered by its content', () => {
      open(buildRequest({ component: MockStackingContentComponent }));

      // Le dernier overlay empilé est le seul à recevoir le clic extérieur : ce doit être
      // la popover, et non un overlay enregistré par le contenu projeté.
      const [closeCallback, options] = overlayStackSpy.register.mock.calls.at(-1) ?? [];
      expect(options?.clickOutsideElement).toBe(
        fixture.nativeElement.querySelector('ipper-popover'),
      );

      closeCallback?.();
      TestBed.tick();

      expect(service.request()).toBeNull();
      expect(wrapper()).toBeNull();
    });
  });
});
