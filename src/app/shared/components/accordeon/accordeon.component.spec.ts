import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import {
  AccordeonComponent,
  AccordeonContent,
  AccordeonHeader,
} from '@shared/components/accordeon/accordeon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AccordeonComponent, AccordeonHeader, AccordeonContent],
  template: `
    <actee-accordeon>
      <actee-accordeon-header
        ><span class="titre">Mon titre</span></actee-accordeon-header
      >
      <actee-accordeon-content><p class="corps">Mon contenu</p></actee-accordeon-content>
    </actee-accordeon>
  `,
})
class TagHostComponent {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AccordeonComponent],
  template: `
    <actee-accordeon>
      <div slot="actee-accordeon-header" class="titre">Mon titre</div>
      <div slot="actee-accordeon-content" class="corps">Mon contenu</div>
    </actee-accordeon>
  `,
})
class SlotHostComponent {}

describe('AccordeonComponent', () => {
  async function render<T>(host: new () => T): Promise<ComponentFixture<T>> {
    await TestBed.configureTestingModule({
      imports: [host],
      providers: [...testProviders],
    }).compileComponents();

    const fixture = TestBed.createComponent(host);
    await fixture.whenStable();
    return fixture;
  }

  // Les marqueurs AccordeonHeader / AccordeonContent ont ete convertis de
  // @Directive a @Component (IS-2084) : la balise doit rester la meme et le
  // contenu doit toujours atterrir dans les deux zones de projection.
  it('projette le contenu des balises marqueurs dans les bonnes zones', async () => {
    const fixture = await render(TagHostComponent);
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('actee-accordeon-header')).not.toBeNull();
    expect(root.querySelector('.accordeon-header--content .titre')?.textContent).toBe(
      'Mon titre',
    );
    expect(root.querySelector('.accordeon-content .corps')?.textContent).toBe(
      'Mon contenu',
    );
  });

  it('projette aussi via l attribut slot, sans les marqueurs', async () => {
    const fixture = await render(SlotHostComponent);
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('.accordeon-header--content .titre')?.textContent).toBe(
      'Mon titre',
    );
    expect(root.querySelector('.accordeon-content .corps')?.textContent).toBe(
      'Mon contenu',
    );
  });

  it('bascule la classe opened sur le header et le contenu', async () => {
    const fixture = await render(TagHostComponent);
    const root: HTMLElement = fixture.nativeElement;
    const header = root.querySelector('.accordeon-header') as HTMLElement;
    const content = root.querySelector('.accordeon-content') as HTMLElement;

    expect(header.classList.contains('opened')).toBe(false);
    expect(content.classList.contains('opened')).toBe(false);

    header.click();
    await fixture.whenStable();

    expect(header.classList.contains('opened')).toBe(true);
    expect(content.classList.contains('opened')).toBe(true);
  });
});
