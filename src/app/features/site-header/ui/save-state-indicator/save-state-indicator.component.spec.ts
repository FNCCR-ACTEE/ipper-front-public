import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { SaveState } from '@features/site-table/edit/site-table-edit.model';
import { SaveStateIndicatorComponent } from './save-state-indicator.component';

describe('SaveStateIndicatorComponent', () => {
  let fixture: ComponentFixture<SaveStateIndicatorComponent>;
  const saveState = {
    set: (state: SaveState) => fixture.componentRef.setInput('saveState', state),
  };
  const minutesSinceLastSave = {
    set: (minutes: number | null) =>
      fixture.componentRef.setInput('minutesSinceLastSave', minutes),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SaveStateIndicatorComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(SaveStateIndicatorComponent);
    saveState.set('idle');
    await fixture.whenStable();
  });

  const host = (): HTMLElement => fixture.nativeElement;
  const label = () => host().querySelector('.save-state-label')?.textContent?.trim();
  const liveRegion = () => host().querySelector<HTMLElement>('[role="status"]');
  const announcedText = () => {
    const region = liveRegion()?.cloneNode(true) as HTMLElement | undefined;
    region?.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove());
    return region?.textContent?.trim();
  };
  const setState = async (state: SaveState) => {
    saveState.set(state);
    await fixture.whenStable();
  };

  it('should display "Aucun changement enregistré." when idle', () => {
    expect(label()).toBe('Aucun changement enregistré.');
    expect(host().classList).toContain('save-state--idle');
    expect(host().querySelector('.save-state-icon')).toBeNull();
  });

  it('should display "Modification en cours" when dirty', async () => {
    await setState('dirty');

    expect(label()).toBe('Modification en cours');
    expect(host().classList).toContain('save-state--dirty');
    expect(host().querySelector('.save-state-icon')).toBeNull();
  });

  it('should display a hidden spinner with "Sauvegarde en cours" when saving', async () => {
    await setState('saving');

    const spinnerContainer = host().querySelector('span.save-state-icon');
    expect(label()).toBe('Sauvegarde en cours');
    expect(host().classList).toContain('save-state--saving');
    expect(spinnerContainer?.getAttribute('aria-hidden')).toBe('true');
    expect(spinnerContainer?.querySelector('actee-spinner')).not.toBeNull();
  });

  it('should display the elapsed minutes with the done icon when saved', async () => {
    minutesSinceLastSave.set(3);
    await setState('saved');

    const icon = host().querySelector('actee-icon.save-state-icon');
    expect(label()).toBe('Sauvegardé il y a 3 min');
    expect(host().classList).toContain('save-state--saved');
    expect(icon?.getAttribute('name')).toBe('done');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(host().querySelector('actee-spinner')).toBeNull();
  });

  it('should display the failure with the error icon', async () => {
    minutesSinceLastSave.set(3);
    await setState('error');

    const icon = host().querySelector('actee-icon.save-state-icon');
    expect(label()).toBe('Échec de la sauvegarde');
    expect(host().classList).toContain('save-state--error');
    expect(icon?.getAttribute('name')).toBe('warning-round');
  });

  it('should use the visible label as the status live region', () => {
    expect(liveRegion()?.classList).toContain('save-state-label');
    expect(host().querySelectorAll('[role="status"]').length).toBe(1);
  });

  it('should expose only the state in the live region, without the minutes', async () => {
    await setState('dirty');
    expect(announcedText()).toBe('Modification en cours');

    await setState('saving');
    expect(announcedText()).toBe('Sauvegarde en cours');

    minutesSinceLastSave.set(2);
    await setState('saved');
    expect(label()).toBe('Sauvegardé il y a 2 min');
    expect(announcedText()).toBe('Sauvegardé');
  });

  it('should only change hidden content when the elapsed minutes change', async () => {
    minutesSinceLastSave.set(0);
    await setState('saved');

    minutesSinceLastSave.set(1);
    await fixture.whenStable();

    expect(label()).toBe('Sauvegardé il y a 1 min');
    expect(announcedText()).toBe('Sauvegardé');
  });
});
