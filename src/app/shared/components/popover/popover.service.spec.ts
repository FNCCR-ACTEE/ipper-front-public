import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { PopoverRequest, PopoverService } from './popover.service';
import { ElementPosition } from '../../tools/element-positionning';

// Mock component for testing
@Component({
  template: '<div>Mock Popover Component</div>',
})
class MockPopoverComponent {}

describe('PopoverService', () => {
  let service: PopoverService;
  let mockElement: HTMLElement;
  let mockDOMRect: DOMRect;

  function buildRequest(overrides: Partial<PopoverRequest> = {}): PopoverRequest {
    return {
      component: MockPopoverComponent,
      targetBoundingRect: mockDOMRect,
      target: mockElement,
      ...overrides,
    };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PopoverService],
    });
    service = TestBed.inject(PopoverService);

    // Create mock HTML element and DOMRect
    mockElement = document.createElement('div');
    mockDOMRect = {
      bottom: 100,
      height: 50,
      left: 10,
      right: 110,
      top: 50,
      width: 100,
      x: 10,
      y: 50,
      toJSON: () => ({}),
    } as DOMRect;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start closed', () => {
    expect(service.request()).toBeNull();
    expect(service.openedTarget()).toBeNull();
  });

  describe('open method', () => {
    it('should expose the request through the signal', () => {
      const request = buildRequest();

      service.open(request);

      expect(service.request()).toBe(request);
      expect(service.request()?.component).toBe(MockPopoverComponent);
      expect(service.request()?.targetBoundingRect).toBe(mockDOMRect);
      expect(service.request()?.position).toBeUndefined();
    });

    it('should expose the position when provided', () => {
      const position: ElementPosition = 'top';

      service.open(buildRequest({ position }));

      expect(service.request()?.position).toEqual(position);
    });

    it('should expose the target of the opened popover', () => {
      service.open(buildRequest());

      expect(service.openedTarget()).toBe(mockElement);
    });

    it('should replace the current request when opened again', () => {
      const otherElement = document.createElement('span');

      service.open(buildRequest());
      service.open(buildRequest({ target: otherElement }));

      expect(service.openedTarget()).toBe(otherElement);
    });
  });

  describe('close method', () => {
    it('should reset the request', () => {
      service.open(buildRequest());

      service.close();

      expect(service.request()).toBeNull();
      expect(service.openedTarget()).toBeNull();
    });

    it('should be idempotent', () => {
      service.close();
      service.close();

      expect(service.request()).toBeNull();
    });
  });

  describe('open and close sequence', () => {
    it('should handle multiple open/close cycles', () => {
      for (let i = 0; i < 3; i++) {
        service.open(buildRequest());
        expect(service.openedTarget()).toBe(mockElement);

        service.close();
        expect(service.openedTarget()).toBeNull();
      }
    });
  });
});
