import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, provideZonelessChangeDetection, resource } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ClesApiApiService } from './cles-api.api';
import { ApiKeyList } from './cles-api.models';
import { ClesApiStore } from './cles-api.store';

describe('ClesApiStore', () => {
  it('should expose no key instead of throwing when the API is in error', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ClesApiApiService,
          useFactory: () => ({
            internalKeysResource: resource<ApiKeyList, unknown>({
              loader: () => Promise.reject(new Error('500')),
              defaultValue: { items: [], total: 0, nombreActives: 0 },
            }),
            loadAllKeys: vi.fn().mockName('ClesApiApiService.loadAllKeys'),
          }),
        },
      ],
    });
    const store = TestBed.inject(ClesApiStore);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.error()).toBeDefined();
    expect(store.keys()).toEqual([]);
    expect(store.internalKeys()).toEqual([]);
    expect(store.collectiviteKeys()).toEqual([]);
  });
});
