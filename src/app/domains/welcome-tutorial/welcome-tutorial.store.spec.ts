import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { WelcomeTutorialStore } from './welcome-tutorial.store';

describe('WelcomeTutorialStore', () => {
  const user = signal<{ id: string; preferences: Record<string, boolean> } | null>(null);

  beforeEach(() => {
    user.set({ id: 'user-1', preferences: {} });

    TestBed.configureTestingModule({
      providers: [{ provide: AuthenticationStore, useValue: { user } }],
    });
  });

  it('should show the tutorial to a user who never saw it', () => {
    expect(TestBed.inject(WelcomeTutorialStore).shouldShow()).toBe(true);
  });

  it('should not show the tutorial without a connected user', () => {
    user.set(null);
    expect(TestBed.inject(WelcomeTutorialStore).shouldShow()).toBe(false);
  });

  it('should not show the tutorial once recorded on the account', () => {
    user.set({ id: 'user-1', preferences: { tutoBienvenueVu: true } });
    expect(TestBed.inject(WelcomeTutorialStore).shouldShow()).toBe(false);
  });

  it('should not show the tutorial to a user already seen in the session', () => {
    const store = TestBed.inject(WelcomeTutorialStore);
    store.addSeenUser('user-1');
    expect(store.shouldShow()).toBe(false);
  });

  it('should still show the tutorial to another user of the same tab', () => {
    const store = TestBed.inject(WelcomeTutorialStore);
    store.addSeenUser('user-1');
    user.set({ id: 'user-2', preferences: {} });
    expect(store.shouldShow()).toBe(true);
  });

  it('should move between the steps within the bounds', () => {
    const store = TestBed.inject(WelcomeTutorialStore);
    store.goToPreviousStep();
    expect(store.stepIndex()).toBe(0);
    for (let i = 0; i < 10; i++) store.goToNextStep();
    expect(store.stepIndex()).toBe(3);
    store.goToPreviousStep();
    expect(store.stepIndex()).toBe(2);
  });

  it('should restart on the first step when opened again', () => {
    const store = TestBed.inject(WelcomeTutorialStore);
    store.open('first-visit');
    store.goToNextStep();
    store.close();
    store.open('home');
    expect(store.stepIndex()).toBe(0);
  });

  it('should expose the opening mode until closed', () => {
    const store = TestBed.inject(WelcomeTutorialStore);
    expect(store.mode()).toBeNull();
    store.open('home');
    expect(store.mode()).toBe('home');
    store.close();
    expect(store.mode()).toBeNull();
  });
});
