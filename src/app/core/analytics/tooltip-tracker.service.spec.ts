import { TestBed } from '@angular/core/testing';
import { Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { AnalyticsEventPayload, analyticsEvents } from './analytics.events';
import { TooltipTracker } from './tooltip-tracker.service';

describe('TooltipTracker', () => {
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;
  let addedNodes: HTMLElement[];

  function flushObserver(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve));
  }

  function appendToBody(element: HTMLElement): void {
    addedNodes.push(element);
    document.body.appendChild(element);
  }

  function createTooltip(content: string, title?: string): HTMLElement {
    const tooltip = document.createElement('div');
    tooltip.classList.add('actee-tooltip');
    tooltip.setAttribute('role', 'tooltip');

    const contentWrapper = document.createElement('div');
    contentWrapper.classList.add('actee-tooltip__content');

    if (title) {
      const titleElement = document.createElement('div');
      titleElement.classList.add('actee-tooltip__title');
      titleElement.textContent = title;
      contentWrapper.appendChild(titleElement);
    }

    const body = document.createElement('div');
    body.classList.add('actee-tooltip__body');
    body.innerHTML = content;
    contentWrapper.appendChild(body);
    tooltip.appendChild(contentWrapper);

    return tooltip;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({});

    trackedPayloads = [];
    addedNodes = [];
    subscription = TestBed.inject(Events)
      .on(analyticsEvents.track)
      .subscribe(({ payload }) => trackedPayloads.push(payload));

    TestBed.inject(TooltipTracker);
  });

  afterEach(() => {
    subscription.unsubscribe();
    addedNodes.forEach((node) => node.remove());
  });

  it('should track tooltip_opened with the tooltip content', async () => {
    appendToBody(createTooltip('Surface chauffée du bâtiment'));
    await flushObserver();

    expect(trackedPayloads).toEqual([
      { event: 'tooltip_opened', params: { content: 'Surface chauffée du bâtiment' } },
    ]);
  });

  it('should track the title and the content as two separate params', async () => {
    appendToBody(createTooltip('Corps du tooltip', 'Titre du tooltip'));
    await flushObserver();

    expect(trackedPayloads).toEqual([
      {
        event: 'tooltip_opened',
        params: { title: 'Titre du tooltip', content: 'Corps du tooltip' },
      },
    ]);
  });

  it('should flatten the markup and the whitespace of a rich content', async () => {
    appendToBody(createTooltip('<strong>Niveau HPE</strong>\n   non atteint'));
    await flushObserver();

    expect(trackedPayloads).toEqual([
      { event: 'tooltip_opened', params: { content: 'Niveau HPE non atteint' } },
    ]);
  });

  it('should fall back on the whole tooltip when the body markup is missing', async () => {
    const tooltip = document.createElement('div');
    tooltip.setAttribute('role', 'tooltip');
    tooltip.textContent = 'Contenu sans balisage';
    appendToBody(tooltip);
    await flushObserver();

    expect(trackedPayloads).toEqual([
      { event: 'tooltip_opened', params: { content: 'Contenu sans balisage' } },
    ]);
  });

  it('should not track anything for a node that is not a tooltip', async () => {
    appendToBody(document.createElement('div'));
    await flushObserver();

    expect(trackedPayloads).toEqual([]);
  });

  it('should track each successive tooltip opening', async () => {
    appendToBody(createTooltip('Premier'));
    await flushObserver();
    appendToBody(createTooltip('Second'));
    await flushObserver();

    expect(trackedPayloads.map(({ params }) => params?.['content'])).toEqual([
      'Premier',
      'Second',
    ]);
  });
});
