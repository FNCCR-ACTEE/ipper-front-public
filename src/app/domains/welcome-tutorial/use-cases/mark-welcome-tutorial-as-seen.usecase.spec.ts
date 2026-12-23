import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { WelcomeTutorialStore } from '../welcome-tutorial.store';
import { MarkWelcomeTutorialAsSeenUseCase } from './mark-welcome-tutorial-as-seen.usecase';

describe('MarkWelcomeTutorialAsSeenUseCase', () => {
  const user = signal<{ id: string; preferences: Record<string, boolean> } | null>(null);
  const updatePreferences = vi.fn();
  let useCase: MarkWelcomeTutorialAsSeenUseCase;
  let tutorialStore: InstanceType<typeof WelcomeTutorialStore>;

  beforeEach(() => {
    user.set({ id: 'user-1', preferences: {} });
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthenticationStore, useValue: { user, updatePreferences } },
      ],
    });
    useCase = TestBed.inject(MarkWelcomeTutorialAsSeenUseCase);
    tutorialStore = TestBed.inject(WelcomeTutorialStore);
  });

  it('should record the tutorial as seen on the account', () => {
    useCase.execute();
    expect(updatePreferences).toHaveBeenCalledExactlyOnceWith({ tutoBienvenueVu: true });
  });

  it('should not show the tutorial again in the session before the account is updated', () => {
    useCase.execute();
    expect(tutorialStore.shouldShow()).toBe(false);
  });

  it('should record the tutorial only once', () => {
    useCase.execute();
    useCase.execute();
    expect(updatePreferences).toHaveBeenCalledOnce();
  });

  it('should not record anything when the account already says it was seen', () => {
    user.set({ id: 'user-1', preferences: { tutoBienvenueVu: true } });
    useCase.execute();
    expect(updatePreferences).not.toHaveBeenCalled();
  });

  it('should not record anything without a connected user', () => {
    user.set(null);
    useCase.execute();
    expect(updatePreferences).not.toHaveBeenCalled();
  });

  it('should still show the tutorial to another user of the same tab', () => {
    useCase.execute();
    user.set({ id: 'user-2', preferences: {} });
    expect(tutorialStore.shouldShow()).toBe(true);
  });
});
