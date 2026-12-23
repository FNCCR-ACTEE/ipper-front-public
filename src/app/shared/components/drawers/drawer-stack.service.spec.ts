import { TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { DrawerStackService } from '@shared/components/drawers/drawer-stack.service';

describe('DrawerStackService', () => {
  let service: DrawerStackService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...testProviders, DrawerStackService],
    });
    service = TestBed.inject(DrawerStackService);
  });

  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initial state', () => {
    it('should have empty stack', () => {
      expect(service.stack().length).toBe(0);
    });

    it('should have hasOpenDrawers false', () => {
      expect(service.hasOpenDrawers()).toBe(false);
    });

    it('should have topDrawerId null', () => {
      expect(service.topDrawerId()).toBeNull();
    });
  });

  describe('register', () => {
    it('should add drawer to stack', () => {
      const closeCallback = vi.fn();
      service.register(closeCallback);

      expect(service.stack().length).toBe(1);
      expect(service.hasOpenDrawers()).toBe(true);
    });

    it('should return unique id and z-index', () => {
      const closeCallback1 = vi.fn();
      const closeCallback2 = vi.fn();

      const reg1 = service.register(closeCallback1);
      const reg2 = service.register(closeCallback2);

      expect(reg1.id, 'Each drawer should have a unique id').not.toBe(reg2.id);
      expect(reg1.zIndex, 'Each drawer should have a different zIndex').not.toBe(
        reg2.zIndex,
      );
    });

    it('should return backdropZIndex in registration', () => {
      const closeCallback = vi.fn();

      const reg = service.register(closeCallback);

      expect(reg.backdropZIndex).toBeTruthy();
    });

    it('should have different z-index for stacked drawers', () => {
      const closeCallback1 = vi.fn();
      const closeCallback2 = vi.fn();

      const reg1 = service.register(closeCallback1);
      const reg2 = service.register(closeCallback2);

      // zIndex is a CSS calc string, just check they are different
      expect(reg1.zIndex).not.toBe(reg2.zIndex);
    });
  });

  describe('unregister', () => {
    it('should remove drawer from stack', () => {
      const closeCallback = vi.fn();
      const reg = service.register(closeCallback);

      service.unregister(reg.id);

      expect(service.stack().length).toBe(0);
      expect(service.hasOpenDrawers()).toBe(false);
    });

    it('should keep other drawers when one is unregistered', () => {
      const closeCallback1 = vi.fn();
      const closeCallback2 = vi.fn();

      const reg1 = service.register(closeCallback1);
      service.register(closeCallback2);

      service.unregister(reg1.id);

      expect(service.stack().length).toBe(1);
    });
  });

  describe('closeTopDrawer', () => {
    it('should call closeCallback of top drawer (LIFO)', () => {
      const closeCallback1 = vi.fn();
      const closeCallback2 = vi.fn();

      service.register(closeCallback1);
      service.register(closeCallback2);

      service.closeTopDrawer();

      expect(closeCallback1).not.toHaveBeenCalled();
      expect(closeCallback2).toHaveBeenCalled();
    });

    it('should return true when drawer was closed', () => {
      const closeCallback = vi.fn();
      service.register(closeCallback);

      const result = service.closeTopDrawer();

      expect(result).toBe(true);
    });

    it('should return false when no drawers are open', () => {
      const result = service.closeTopDrawer();

      expect(result).toBe(false);
    });
  });

  describe('isTopDrawer', () => {
    it('should return true for top drawer', () => {
      const closeCallback1 = vi.fn();
      const closeCallback2 = vi.fn();

      const reg1 = service.register(closeCallback1);
      const reg2 = service.register(closeCallback2);

      expect(service.isTopDrawer(reg1.id)).toBe(false);
      expect(service.isTopDrawer(reg2.id)).toBe(true);
    });
  });

  describe('getZIndexById', () => {
    it('should return z-index for registered drawer', () => {
      const closeCallback = vi.fn();
      const reg = service.register(closeCallback);

      expect(service.getZIndexById(reg.id)).toBe(reg.zIndex);
    });

    it('should return null for unknown id', () => {
      expect(service.getZIndexById('unknown-id')).toBeNull();
    });
  });

  describe('getBackdropZIndexById', () => {
    it('should return backdrop z-index for registered drawer', () => {
      const closeCallback = vi.fn();
      const reg = service.register(closeCallback);

      expect(service.getBackdropZIndexById(reg.id)).toBe(reg.backdropZIndex);
    });

    it('should return null for unknown id', () => {
      expect(service.getBackdropZIndexById('unknown-id')).toBeNull();
    });
  });

  describe('topDrawerId', () => {
    it('should return id of last registered drawer', () => {
      const closeCallback1 = vi.fn();
      const closeCallback2 = vi.fn();

      service.register(closeCallback1);
      const reg2 = service.register(closeCallback2);

      expect(service.topDrawerId()).toBe(reg2.id);
    });
  });
});
