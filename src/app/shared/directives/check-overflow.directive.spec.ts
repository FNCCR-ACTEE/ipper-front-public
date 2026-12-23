import type { Mock } from 'vitest';
import { Component, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CheckOverflowDirective } from './check-overflow.directive';

@Component({
  selector: 'ipper-test-host',
  imports: [CheckOverflowDirective],
  template: `
    <span
      class="truncated-text"
      ipperCheckOverflow
      #overflow="ipperCheckOverflow"
      [style.display]="'block'"
      [style.overflow]="'hidden'"
      [style.text-overflow]="'ellipsis'"
      [style.white-space]="'nowrap'"
      [style.width.px]="containerWidth()"
    >
      {{ displayText() }}
    </span>
  `,
})
class TestHostComponent {
  containerWidth = signal(200);
  displayText = signal(
    'This is a very long text that will be truncated when container is narrow',
  );
}

@Component({
  selector: 'ipper-test-host-nested',
  imports: [CheckOverflowDirective],
  template: `
    <div ipperCheckOverflow #overflow="ipperCheckOverflow">
      <button>
        <span
          [style.display]="'block'"
          [style.overflow]="'hidden'"
          [style.text-overflow]="'ellipsis'"
          [style.white-space]="'nowrap'"
          [style.width.px]="containerWidth()"
          >{{ displayText() }}</span
        >
      </button>
    </div>
  `,
})
class TestHostNestedComponent {
  containerWidth = signal(200);
  displayText = signal(
    'This is a very long text that will be truncated when container is narrow',
  );
}

const originalResizeObserver = window.ResizeObserver;

function mockDimensions(el: HTMLElement, scrollWidth: number, clientWidth: number): void {
  Object.defineProperty(el, 'scrollWidth', {
    value: scrollWidth,
    configurable: true,
  });
  Object.defineProperty(el, 'clientWidth', {
    value: clientWidth,
    configurable: true,
  });
}

describe('CheckOverflowDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let triggerResize: (() => void) | null;
  let disconnectSpy: Mock;

  beforeEach(async () => {
    triggerResize = null;
    disconnectSpy = vi.fn();

    window.ResizeObserver = class MockResizeObserver {
      private cb: ResizeObserverCallback;

      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }

      observe() {
        triggerResize = () => this.cb([], this as unknown as ResizeObserver);
      }

      /* eslint-disable @typescript-eslint/no-empty-function */
      unobserve() {}

      disconnect() {
        disconnectSpy();
      }
    } as unknown as typeof ResizeObserver;

    await TestBed.configureTestingModule({
      imports: [CheckOverflowDirective, TestHostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  function getDirective(): CheckOverflowDirective {
    return fixture.debugElement
      .query(By.directive(CheckOverflowDirective))
      .injector.get(CheckOverflowDirective);
  }

  function getHostElement(): HTMLElement {
    return fixture.debugElement.query(By.directive(CheckOverflowDirective)).nativeElement;
  }

  describe('creation', () => {
    it('should create the directive', () => {
      const element = fixture.debugElement.query(By.directive(CheckOverflowDirective));
      expect(element).toBeTruthy();
    });

    it('should be exported as ipperCheckOverflow', () => {
      const directive = getDirective();
      expect(directive).toBeTruthy();
      expect(directive.isOverflowing).toBeDefined();
    });
  });

  describe('isOverflowing signal', () => {
    it('should expose a readonly signal returning a boolean', () => {
      const directive = getDirective();
      expect(typeof directive.isOverflowing).toBe('function');
      expect(typeof directive.isOverflowing()).toBe('boolean');
    });

    it('should detect overflow when scrollWidth exceeds clientWidth', () => {
      const el = getHostElement();
      mockDimensions(el, 300, 200);

      triggerResize!();

      expect(getDirective().isOverflowing()).toBe(true);
    });

    it('should not detect overflow when content fits', () => {
      const el = getHostElement();
      mockDimensions(el, 100, 200);

      triggerResize!();

      expect(getDirective().isOverflowing()).toBe(false);
    });
  });

  describe('ResizeObserver lifecycle', () => {
    it('should register a ResizeObserver on the host element', () => {
      expect(triggerResize).toBeTruthy();
    });

    it('should disconnect the observer on destroy', () => {
      fixture.destroy();
      expect(disconnectSpy).toHaveBeenCalled();
    });
  });
});

describe('CheckOverflowDirective (nested elements)', () => {
  let fixture: ComponentFixture<TestHostNestedComponent>;
  let triggerResize: (() => void) | null;

  beforeEach(async () => {
    triggerResize = null;

    window.ResizeObserver = class MockResizeObserver {
      private cb: ResizeObserverCallback;

      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }

      observe() {
        triggerResize = () => this.cb([], this as unknown as ResizeObserver);
      }

      /* eslint-disable @typescript-eslint/no-empty-function */
      unobserve() {}
      /* eslint-disable @typescript-eslint/no-empty-function */
      disconnect() {}
    } as unknown as typeof ResizeObserver;

    await TestBed.configureTestingModule({
      imports: [CheckOverflowDirective, TestHostNestedComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostNestedComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  function getDirective(): CheckOverflowDirective {
    return fixture.debugElement
      .query(By.directive(CheckOverflowDirective))
      .injector.get(CheckOverflowDirective);
  }

  function getHostElement(): HTMLElement {
    return fixture.debugElement.query(By.directive(CheckOverflowDirective)).nativeElement;
  }

  it('should detect overflow on a nested child element', () => {
    const hostEl = getHostElement();
    const spanEl = hostEl.querySelector('span')!;

    mockDimensions(spanEl, 400, 200);

    triggerResize!();

    expect(getDirective().isOverflowing()).toBe(true);
  });

  it('should not detect overflow when nested child content fits', () => {
    const hostEl = getHostElement();

    // Mock all elements in the tree to ensure no overflow is detected
    mockDimensions(hostEl, 200, 200);
    hostEl.querySelectorAll('*').forEach((child) => {
      if (child instanceof HTMLElement) {
        mockDimensions(child, 100, 200);
      }
    });

    triggerResize!();

    expect(getDirective().isOverflowing()).toBe(false);
  });
});
