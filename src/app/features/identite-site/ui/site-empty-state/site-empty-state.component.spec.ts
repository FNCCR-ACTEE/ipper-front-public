import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { inputBinding, outputBinding, signal } from '@angular/core';
import {
  SiteEmptyStateComponent,
  SiteEmptyStateKind,
} from './site-empty-state.component';

describe('SiteEmptyStateComponent', () => {
  const kind = signal<SiteEmptyStateKind>('pdl');
  const canAct = signal(true);
  let actions = 0;

  const render = async () => {
    await TestBed.configureTestingModule({
      imports: [SiteEmptyStateComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();
    const fixture = TestBed.createComponent(SiteEmptyStateComponent, {
      bindings: [
        inputBinding('kind', kind),
        inputBinding('canAct', canAct),
        outputBinding('action', () => actions++),
      ],
    });
    await fixture.whenStable();
    return fixture;
  };

  beforeEach(() => {
    kind.set('pdl');
    canAct.set(true);
    actions = 0;
  });

  it('should not offer to attach a delivery point until the flow exists', async () => {
    const fixture = await render();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain(
      'Vous n’avez pas de point de livraison rattaché à ce site',
    );
    expect(element.querySelector('button')).toBeNull();
  });

  it('should invite to add a water meter when the site has none', async () => {
    kind.set('water');
    const fixture = await render();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain(
      'Vous n’avez pas de compteur d’eau rattaché à ce site',
    );
    expect(element.querySelector('button')?.textContent).toContain(
      'Ajouter un compteur d’eau',
    );
  });

  it('should emit the action on click', async () => {
    kind.set('water');
    const fixture = await render();

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();

    expect(actions).toBe(1);
  });

  it('should disable the action without write permission', async () => {
    kind.set('water');
    canAct.set(false);
    const fixture = await render();

    expect(
      (fixture.nativeElement.querySelector('button') as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});
