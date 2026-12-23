import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { AnalyticsEventPayload, analyticsEvents } from '@core/analytics/analytics.events';
import { Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { PdlListStore } from './pdl-list.store';

describe('PdlListStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        {
          provide: AuthenticationStore,
          useValue: {
            connectedUserId: signal(null),
            hasPermissions: () => true,
          },
        },
        {
          provide: PdlsStore,
          useValue: {
            pdlListEntities: signal([]),
            pdlListIsLoading: signal(false),
            typeEnergiesValue: signal([]),
            selectedPdlId: signal(null),
            setSelectedPdl: vi.fn(),
            exportLoading: signal(false),
          },
        },
        {
          provide: ViewFiltersStore,
          useValue: { entities: signal([]), isLoading: signal(false) },
        },
        PdlListStore,
      ],
    });

    return TestBed.inject(PdlListStore);
  };

  beforeEach(() => {
    trackedPayloads = [];
  });

  afterEach(() => {
    subscription?.unsubscribe();
  });

  describe('search analytics', () => {
    it('should track search_no_result for the pdl module', async () => {
      const store = setup();
      subscription = TestBed.inject(Events)
        .on(analyticsEvents.track)
        .subscribe(({ payload }) => trackedPayloads.push(payload));

      store.setSearchQuery('pdl introuvable');
      await vi.advanceTimersByTimeAsync(600);

      expect(trackedPayloads).toEqual([
        { event: 'search_no_result', module: 'energiesPdl' },
      ]);
    });
  });
});
