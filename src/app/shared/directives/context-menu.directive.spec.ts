import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import {
  ContextMenuDirective,
  MenuAction,
} from '@shared/directives/context-menu.directive';
import { OverlayStackService } from '@shared/services/overlay-stack.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContextMenuDirective],
  template: `
    <button type="button" class="trigger" [acteeContextMenu]="actions()">Menu</button>
  `,
})
class TestHostComponent {
  readonly actions = signal<MenuAction[]>([
    { label: 'Modifier', action: () => undefined },
  ]);
}

describe('ContextMenuDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let overlayStack: OverlayStackService;
  let trigger: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    overlayStack = TestBed.inject(OverlayStackService);
    await fixture.whenStable();
    trigger = fixture.nativeElement.querySelector('.trigger') as HTMLElement;
  });

  it('ne declare aucun overlay ouvert tant que le menu est ferme', () => {
    // Regression : la directive s'enregistrait dans la pile a la construction,
    // donc `hasOpenOverlays()` restait vrai et un menu ferme avalait Echap.
    expect(overlayStack.hasOpenOverlays()).toBe(false);
  });

  it('declare un overlay ouvert a l ouverture puis le retire a la fermeture', async () => {
    trigger.click();
    await fixture.whenStable();
    expect(overlayStack.hasOpenOverlays()).toBe(true);

    trigger.click();
    await fixture.whenStable();
    expect(overlayStack.hasOpenOverlays()).toBe(false);
  });

  it('desactive une action et affiche une action destructive en rouge', async () => {
    let renewed = false;
    let revoked = false;
    fixture.componentInstance.actions.set([
      {
        label: 'Renouveler',
        disabled: true,
        action: () => {
          renewed = true;
        },
      },
      {
        label: 'Révoquer',
        danger: true,
        action: () => {
          revoked = true;
        },
      },
    ]);
    await fixture.whenStable();

    trigger.click();
    await fixture.whenStable();

    const items = Array.from(
      document.querySelectorAll<HTMLButtonElement>('.actee-dropover-item__button'),
    );
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Renouveler',
      'Révoquer',
    ]);
    expect(items[0].disabled).toBe(true);
    expect(items[1].classList.contains('danger')).toBe(true);

    items[0].click();
    expect(renewed).toBe(false);
    expect(overlayStack.hasOpenOverlays()).toBe(true);

    items[1].click();
    await fixture.whenStable();
    expect(revoked).toBe(true);
    expect(document.querySelector('.actee-context-menu')).toBeNull();
  });

  it('ferme le menu avec Echap', async () => {
    trigger.click();
    await fixture.whenStable();
    expect(overlayStack.hasOpenOverlays()).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(overlayStack.hasOpenOverlays()).toBe(false);
    expect(document.querySelector('.actee-context-menu')).toBeNull();
  });
});
