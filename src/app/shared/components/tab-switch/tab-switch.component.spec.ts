import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { inputBinding, signal } from '@angular/core';
import {
  TabSwitchAction,
  TabSwitchComponent,
  TabSwitchVariant,
} from './tab-switch.component';

describe('TabSwitchComponent', () => {
  let fixture: ComponentFixture<TabSwitchComponent>;
  let actions: TabSwitchAction[];
  const selectedIndex = signal(0);
  const iconOnly = signal(false);
  const variant = signal<TabSwitchVariant>('neutral');

  const setup = async (secondAction: TabSwitchAction['action']) => {
    selectedIndex.set(0);
    iconOnly.set(false);
    variant.set('neutral');
    actions = [
      { label: 'Vue tableau', icon: 'table', action: vi.fn() },
      { label: 'Vue carte', action: vi.fn(secondAction) },
    ];
    TestBed.configureTestingModule({
      imports: [TabSwitchComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    });
    fixture = TestBed.createComponent(TabSwitchComponent, {
      bindings: [
        inputBinding('actions', () => actions),
        inputBinding('selectedIndex', selectedIndex),
        inputBinding('iconOnly', iconOnly),
        inputBinding('variant', variant),
      ],
    });
    await fixture.whenStable();
  };

  const buttons = (): HTMLButtonElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('button'));
  const selection = () => fixture.componentInstance['selection']();

  it('should render one button per action and mark the selected one', async () => {
    await setup(() => undefined);

    expect(buttons().map((button) => button.textContent?.trim())).toEqual([
      'Vue tableau',
      'Vue carte',
    ]);
    expect(buttons()[0].classList).toContain('active');
  });

  it('should run the action and move the selection', async () => {
    await setup(() => undefined);

    await fixture.componentInstance.handleClick(1);

    expect(actions[1].action).toHaveBeenCalledOnce();
    expect(selection()).toBe(1);
  });

  it('should restore the selected tab when the action refuses the change', async () => {
    await setup(async () => false);

    await fixture.componentInstance.handleClick(1);

    expect(selection()).toBe(0);
  });

  it('should position the active mask from the tab count and the selection', async () => {
    await setup(() => undefined);
    const host = fixture.nativeElement as HTMLElement;

    await fixture.componentInstance.handleClick(1);
    await fixture.whenStable();

    expect(host.style.getPropertyValue('--tab-switch-count')).toBe('2');
    expect(host.style.getPropertyValue('--tab-switch-index')).toBe('1');
  });

  describe('variant', () => {
    it('should keep the neutral colors by default', async () => {
      await setup(() => undefined);

      expect(fixture.nativeElement.classList).not.toContain('tab-switch--secondary');
    });

    it('should apply the secondary colors', async () => {
      await setup(() => undefined);

      variant.set('secondary');
      await fixture.whenStable();

      expect(fixture.nativeElement.classList).toContain('tab-switch--secondary');
    });
  });

  describe('iconOnly', () => {
    it('should show the labels by default', async () => {
      await setup(() => undefined);

      expect(buttons()[0].querySelector('actee-icon')).toBeNull();
      expect(buttons()[0].getAttribute('aria-label')).toBeNull();
    });

    it('should replace the label with the icon and keep the label as accessible name', async () => {
      await setup(() => undefined);

      iconOnly.set(true);
      await fixture.whenStable();

      const icon = buttons()[0].querySelector('actee-icon');
      expect(icon?.classList).toContain('table');
      expect(buttons()[0].textContent?.trim()).toBe('');
      expect(buttons()[0].getAttribute('aria-label')).toBe('Vue tableau');
    });

    it('should keep the label of an action without icon', async () => {
      await setup(() => undefined);

      iconOnly.set(true);
      await fixture.whenStable();

      expect(buttons()[1].textContent?.trim()).toBe('Vue carte');
      expect(buttons()[1].getAttribute('aria-label')).toBeNull();
    });
  });

  it('should follow the selected index given by the host', async () => {
    await setup(() => undefined);

    selectedIndex.set(1);
    await fixture.whenStable();

    expect(selection()).toBe(1);
    expect(buttons()[1].classList).toContain('active');
  });
});
