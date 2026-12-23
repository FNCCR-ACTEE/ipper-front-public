import { ApplicationRef, provideZonelessChangeDetection, resource } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { signalStore } from '@ngrx/signals';
import { withResource } from './signal-store-features';

describe('withResource', () => {
  const loader = vi.fn<() => Promise<string[]>>();

  const TestStore = signalStore(
    withResource(() => resource({ loader, defaultValue: [] }), { name: 'items' }),
  );

  const createStore = async (): Promise<InstanceType<typeof TestStore>> => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), TestStore],
    });
    const store = TestBed.inject(TestStore);
    await TestBed.inject(ApplicationRef).whenStable();
    return store;
  };

  beforeEach(() => {
    loader.mockReset();
  });

  it('exposes the loaded value', async () => {
    loader.mockResolvedValue(['a', 'b']);

    const store = await createStore();

    expect(store.itemsValue()).toEqual(['a', 'b']);
    expect(store.itemsError()).toBeUndefined();
  });

  it('does not throw when the resource is in error', async () => {
    loader.mockRejectedValue(new Error('404'));

    const store = await createStore();

    expect(() => store.itemsValue()).not.toThrow();
    expect(store.itemsValue()).toBeUndefined();
    expect(store.itemsError()).toBeInstanceOf(Error);
  });
});
