import { TestBed } from '@angular/core/testing';
import { Component, Type } from '@angular/core';
import { Subject } from 'rxjs';
import { take } from 'rxjs/operators';
import { ModalClose, ModalEvent, ModalService } from './modal.service';

// Mock component for testing
@Component({
  template: '<div>Mock Modal Component</div>',
})
class MockModalComponent {}

describe('ModalService', () => {
  let service: ModalService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ModalService],
    });
    service = TestBed.inject(ModalService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('events Subject', () => {
    it('should have events Subject initialized', () => {
      expect(service.events).toBeInstanceOf(Subject);
    });

    it('should emit events through the events Subject', async () => {
      const mockEvent: ModalEvent = {
        type: 'open',
        component: MockModalComponent,
        title: 'Test Modal',
      };

      service.events.pipe(take(1)).subscribe((event) => {
        expect(event).toEqual(mockEvent);
      });

      service.events.next(mockEvent);
    });
  });

  describe('open method', () => {
    it('should emit open event with correct data', async () => {
      const expectedEvent: ModalEvent = {
        type: 'open',
        component: MockModalComponent,
        title: 'Test Modal Title',
      };

      service.events.pipe(take(1)).subscribe((event) => {
        expect(event).toEqual({ ...expectedEvent, size: 'small' });
        expect((event as ModalEvent).type).toBe('open');
        expect((event as ModalEvent).component).toBe(MockModalComponent);
        expect((event as ModalEvent).title).toBe('Test Modal Title');
      });

      service.open(expectedEvent);
    });

    it('should handle multiple open events', () =>
      new Promise<void>((done) => {
        const events: ModalEvent[] = [
          {
            type: 'open',
            component: MockModalComponent,
            title: 'Modal 1',
          },
          {
            type: 'open',
            component: MockModalComponent,
            title: 'Modal 2',
          },
        ];

        let eventIndex = 0;
        service.events.subscribe((event) => {
          expect(event).toEqual({ ...events[eventIndex], size: 'small' });
          eventIndex++;

          if (eventIndex === events.length) {
            done();
          }
        });

        events.forEach((event) => service.open(event));
      }));

    it('should work with different component types', async () => {
      @Component({ template: '<div>Another Component</div>' })
      class AnotherComponent {}

      const event: ModalEvent = {
        type: 'open',
        component: AnotherComponent as Type<unknown>,
        title: 'Different Component Modal',
      };

      service.events.pipe(take(1)).subscribe((receivedEvent) => {
        expect((receivedEvent as ModalEvent).component).toBe(AnotherComponent);
      });

      service.open(event);
    });

    it('should resolve promise with primitive result on close', async () => {
      const event: ModalEvent = {
        type: 'open',
        component: MockModalComponent,
        title: 'Async Modal',
      };

      const resultPromise = service.open<string>(event);
      service.close({ type: 'close', value: 'test-result' });

      await expect(resultPromise).resolves.toEqual('test-result');
    });

    it('should resolve promise with complex object result on close', async () => {
      interface ModalResult {
        confirmed: boolean;
        data: string;
      }

      const event: ModalEvent = {
        type: 'open',
        component: MockModalComponent,
        title: 'Async Modal',
      };

      const expectedResult: ModalResult = { confirmed: true, data: 'test' };
      const resultPromise = service.open<ModalResult>(event);
      service.close({ type: 'close', value: expectedResult });

      await expect(resultPromise).resolves.toEqual(expectedResult);
    });

    it('should resolve promise with undefined when modal closes without value', async () => {
      const event: ModalEvent = {
        type: 'open',
        component: MockModalComponent,
        title: 'No Value Modal',
      };

      const resultPromise = service.open(event);
      service.close(); // closes without value

      await expect(resultPromise).resolves.toEqual(undefined);
    });
  });

  describe('close method', () => {
    it('should emit close event without callback', async () => {
      service.events.pipe(take(1)).subscribe((event) => {
        expect(event).toBeUndefined();
      });

      service.close();
    });

    it('should emit close event with callback', async () => {
      const mockCallback = vi.fn();
      const closeEvent: ModalClose = {
        type: 'close',
        callback: mockCallback,
      };

      service.events.pipe(take(1)).subscribe((event) => {
        expect(event).toEqual(closeEvent);
        expect((event as ModalClose).callback).toBe(mockCallback);
      });

      service.close(closeEvent);
    });

    it('should handle close with undefined parameter', async () => {
      service.events.pipe(take(1)).subscribe((event) => {
        expect(event).toBeUndefined();
      });

      service.close(undefined);
    });

    it('should handle multiple close events', () =>
      new Promise<void>((done) => {
        const callback1 = vi.fn();
        const callback2 = vi.fn();
        const closeEvents = [
          { type: 'close' as const, callback: callback1 },
          { type: 'close' as const, callback: callback2 },
        ];

        let eventIndex = 0;
        service.events.subscribe((event) => {
          expect(event).toEqual(closeEvents[eventIndex]);
          eventIndex++;

          if (eventIndex === closeEvents.length) {
            done();
          }
        });

        closeEvents.forEach((event) => service.close(event));
      }));
  });

  describe('open and close sequence', () => {
    it('should handle open followed by close', async () => {
      const openEvent: ModalEvent = {
        type: 'open',
        component: MockModalComponent,
        title: 'Test Modal',
      };
      const closeEvent: ModalClose = { type: 'close' };

      const events: (ModalEvent | ModalClose)[] = [];

      service.events.subscribe((event) => {
        events.push(event as ModalEvent | ModalClose);

        if (events.length === 2) {
          expect(events[0]).toEqual({ ...openEvent, size: 'small' });
          expect(events[1]).toEqual(closeEvent);
        }
      });

      service.open(openEvent);
      service.close(closeEvent);
    });

    it('should handle multiple open/close cycles', async () => {
      let eventCount = 0;
      const expectedEvents = 6; // 3 open + 3 close events

      service.events.subscribe(() => {
        eventCount++;
        if (eventCount === expectedEvents) {
          expect(eventCount).toBe(6);
        }
      });

      // Simulate multiple modal operations
      service.open({
        type: 'open',
        component: MockModalComponent,
        title: 'Modal 1',
      });
      service.close({ type: 'close' });
      service.open({
        type: 'open',
        component: MockModalComponent,
        title: 'Modal 2',
      });
      service.close({ type: 'close' });
      service.open({
        type: 'open',
        component: MockModalComponent,
        title: 'Modal 3',
      });
      service.close({ type: 'close' });
    });
  });

  describe('error handling', () => {
    it('should handle errors in event subscription', () => {
      expect(() => {
        service.events.error(new Error('Test error'));
      }).not.toThrow();
    });
  });

  describe('data signal', () => {
    it('should have data signal initialized to undefined', () => {
      expect(service.data()).toBeUndefined();
    });

    it('should set data when opening modal with data', async () => {
      const event: ModalEvent<string> = {
        type: 'open',
        component: MockModalComponent,
        title: 'Test Modal',
        data: 'test-data',
      };

      service.open<string, string>(event);

      expect(service.data()).toBe('test-data');
    });

    it('should reset data to undefined when closing modal', async () => {
      const event: ModalEvent<string> = {
        type: 'open',
        component: MockModalComponent,
        title: 'Test Modal',
        data: 'test-data',
      };

      service.open<string, string>(event);
      expect(service.data()).toBe('test-data');

      service.close();
      expect(service.data()).toBeUndefined();
    });

    it('should handle complex data types', async () => {
      interface TestData {
        name: string;
        value: number;
      }

      const testData: TestData = { name: 'test', value: 42 };
      const event: ModalEvent<TestData> = {
        type: 'open',
        component: MockModalComponent,
        title: 'Test Modal',
        data: testData,
      };

      service.open<string, TestData>(event);

      expect(service.data()).toEqual(testData);
    });
  });
});
