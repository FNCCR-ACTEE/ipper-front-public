import { Component, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { AnalyticsModule } from './analytics.event-names';
import { AnalyticsEventPayload, analyticsEvents } from './analytics.events';
import { TrackEventDirective } from './track-event.directive';

@Component({
  selector: 'ipper-test-host',
  imports: [TrackEventDirective],
  template: `
    <button
      type="button"
      ipperTrackEvent="contact_clicked"
      [trackModule]="module()"
      [trackParams]="params()"
    >
      Nous contacter
    </button>
  `,
})
class TestHostComponent {
  readonly module = signal<AnalyticsModule | undefined>(undefined);
  readonly params = signal<Record<string, unknown> | undefined>(undefined);
}

describe('TrackEventDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  function getCta(): HTMLElement {
    return fixture.nativeElement.querySelector('button');
  }

  async function createHost(): Promise<void> {
    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TrackEventDirective, TestHostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    });

    trackedPayloads = [];
    subscription = TestBed.inject(Events)
      .on(analyticsEvents.track)
      .subscribe(({ payload }) => trackedPayloads.push(payload));
  });

  afterEach(() => {
    subscription.unsubscribe();
  });

  it('should not track anything before a click', async () => {
    await createHost();

    expect(trackedPayloads).toEqual([]);
  });

  it('should track the event name on click', async () => {
    await createHost();

    getCta().click();

    expect(trackedPayloads).toEqual([
      { event: 'contact_clicked', module: undefined, params: undefined },
    ]);
  });

  it('should track the module and the params when provided', async () => {
    await createHost();
    fixture.componentInstance.module.set('sitesBatiments');
    fixture.componentInstance.params.set({ origin: 'header' });
    await fixture.whenStable();

    getCta().click();

    expect(trackedPayloads).toEqual([
      {
        event: 'contact_clicked',
        module: 'sitesBatiments',
        params: { origin: 'header' },
      },
    ]);
  });

  it('should track one event per click', async () => {
    await createHost();

    getCta().click();
    getCta().click();

    expect(trackedPayloads.length).toBe(2);
  });
});
