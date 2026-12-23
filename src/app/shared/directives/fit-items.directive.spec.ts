import type { Mock } from 'vitest';
import { Component, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  computeVisibleCount,
  FitItemDirective,
  FitItemsDirective,
  FitItemsMoreDirective,
} from './fit-items.directive';

@Component({
  selector: 'ipper-test-host',
  imports: [FitItemsDirective, FitItemDirective, FitItemsMoreDirective],
  template: `
    <ul ipperFitItems #fit="ipperFitItems">
      @for (item of items(); track item) {
        <li ipperFitItem class="item" [class.hidden]="$index >= fit.visibleCount()">
          {{ item }}
        </li>
      }
      <li ipperFitItemsMore class="more" [class.hidden]="fit.hiddenCount() === 0">
        +{{ fit.hiddenCount() }}
      </li>
    </ul>
  `,
})
class TestHostComponent {
  items = signal(['A', 'B', 'C', 'D']);
}

const originalResizeObserver = window.ResizeObserver;

function mockWidth(
  el: HTMLElement,
  property: 'offsetWidth' | 'clientWidth',
  value: number,
): void {
  Object.defineProperty(el, property, { value, configurable: true });
}

describe('computeVisibleCount', () => {
  it('should return 0 for an empty list', () => {
    expect(computeVisibleCount(500, [], 30, 8)).toBe(0);
  });

  it('should show every item when they all fit, without reserving the badge', () => {
    expect(computeVisibleCount(100, [40, 40], 30, 8)).toBe(2);
    expect(computeVisibleCount(88, [40, 40], 30, 8)).toBe(2);
  });

  it('should reserve the badge width when items overflow', () => {
    expect(computeVisibleCount(120, [40, 40, 40], 30, 8)).toBe(1);
    expect(computeVisibleCount(126, [40, 40, 40], 30, 8)).toBe(2);
  });

  it('should always show at least one item', () => {
    expect(computeVisibleCount(10, [40, 40], 30, 8)).toBe(1);
  });

  it('should ignore the gap when it is zero', () => {
    expect(computeVisibleCount(110, [40, 40, 40], 30, 0)).toBe(2);
  });
});

describe('FitItemsDirective', () => {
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
      imports: [TestHostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  function getDirective(): FitItemsDirective {
    return fixture.debugElement
      .query(By.directive(FitItemsDirective))
      .injector.get(FitItemsDirective);
  }

  function getList(): HTMLElement {
    return fixture.debugElement.query(By.directive(FitItemsDirective)).nativeElement;
  }

  function getItems(): HTMLElement[] {
    return Array.from(getList().querySelectorAll<HTMLElement>('.item'));
  }

  function getMore(): HTMLElement {
    return getList().querySelector<HTMLElement>('.more')!;
  }

  function mockLayout(
    containerWidth: number,
    itemWidth: number,
    moreWidth: number,
  ): void {
    mockWidth(getList(), 'clientWidth', containerWidth);
    getItems().forEach((item) => mockWidth(item, 'offsetWidth', itemWidth));
    mockWidth(getMore(), 'offsetWidth', moreWidth);
  }

  async function resize(containerWidth: number, itemWidth: number, moreWidth: number) {
    mockLayout(containerWidth, itemWidth, moreWidth);
    triggerResize!();
    await fixture.whenStable();
  }

  it('should show every item when nothing has been measured yet', () => {
    expect(getDirective().visibleCount()).toBe(4);
    expect(getDirective().hiddenCount()).toBe(0);
    expect(getMore().classList).toContain('hidden');
  });

  it('should hide the items that do not fit and reserve the badge', async () => {
    await resize(120, 40, 30);

    expect(getDirective().visibleCount()).toBe(2);
    expect(getDirective().hiddenCount()).toBe(2);
    expect(getItems().map((item) => item.classList.contains('hidden'))).toEqual([
      false,
      false,
      true,
      true,
    ]);
    expect(getMore().classList).not.toContain('hidden');
    expect(getMore().textContent).toContain('+2');
  });

  it('should show more items when the container grows', async () => {
    await resize(120, 40, 30);
    expect(getDirective().visibleCount()).toBe(2);

    await resize(160, 40, 30);

    expect(getDirective().visibleCount()).toBe(4);
    expect(getDirective().hiddenCount()).toBe(0);
    expect(getMore().classList).toContain('hidden');
  });

  it('should always show at least one item', async () => {
    await resize(10, 40, 30);

    expect(getDirective().visibleCount()).toBe(1);
    expect(getDirective().hiddenCount()).toBe(3);
  });

  it('should recompute when the items change without a resize', async () => {
    await resize(120, 40, 30);
    expect(getDirective().visibleCount()).toBe(2);

    fixture.componentInstance.items.set(['A']);
    await fixture.whenStable();

    expect(getDirective().visibleCount()).toBe(1);
    expect(getDirective().hiddenCount()).toBe(0);
  });

  it('should register a ResizeObserver and disconnect it on destroy', () => {
    expect(triggerResize).toBeTruthy();

    fixture.destroy();

    expect(disconnectSpy).toHaveBeenCalled();
  });
});
