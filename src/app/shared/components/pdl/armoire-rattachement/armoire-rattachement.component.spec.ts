import { Component, input, inputBinding, output, outputBinding } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { ArmoireFormComponent } from '@shared/components/pdl/armoire-form/armoire-form.component';
import { ArmoireRattachementComponent } from './armoire-rattachement.component';

@Component({ selector: 'ipper-armoire-form', template: '' })
class ArmoireFormStubComponent {
  readonly form = input<unknown>();
  readonly adresseSuggestions = input<unknown[]>([]);
  readonly adresseSearchChange = output<string>();
}

describe('ArmoireRattachementComponent', () => {
  const searchAdresse = vi.fn();

  const setup = async (titleLevel: 1 | 2) => {
    searchAdresse.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).overrideComponent(ArmoireRattachementComponent, {
      remove: { imports: [ArmoireFormComponent] },
      add: { imports: [ArmoireFormStubComponent] },
    });
    const fixture = TestBed.createComponent(ArmoireRattachementComponent, {
      bindings: [
        inputBinding('titleLevel', () => titleLevel),
        inputBinding('typeEnergie', () => ({
          iconName: 'electricty',
          label: 'Électricité',
        })),
        inputBinding('pdlName', () => 'Mairie centre'),
        inputBinding('pdlIdentifier', () => '01234567891548'),
        inputBinding('form', () => ({})),
        outputBinding('adresseSearchChange', searchAdresse),
      ],
    });
    await fixture.whenStable();
    return fixture;
  };

  it('should recall the meter', async () => {
    const text = (await setup(1)).nativeElement.textContent;

    expect(text).toContain('Mairie centre');
    expect(text).toContain('01234567891548');
    expect(text).not.toContain('nº');
  });

  it.each([1, 2] as const)('should label the section with an h%i', async (level) => {
    const element: HTMLElement = (await setup(level)).nativeElement;
    const title = element.querySelector(`h${level}`);

    expect(title?.textContent).toContain(
      'À quelle armoire ce compteur est-il rattaché ?',
    );
    expect(element.querySelector('section')?.getAttribute('aria-labelledby')).toBe(
      title?.id,
    );
  });

  it('should emit the typed address', async () => {
    const fixture = await setup(1);
    const armoireForm = fixture.debugElement.query(
      (el) => el.componentInstance instanceof ArmoireFormStubComponent,
    ).componentInstance as ArmoireFormStubComponent;

    armoireForm.adresseSearchChange.emit('8 bd du port');

    expect(searchAdresse).toHaveBeenCalledWith('8 bd du port');
  });
});
