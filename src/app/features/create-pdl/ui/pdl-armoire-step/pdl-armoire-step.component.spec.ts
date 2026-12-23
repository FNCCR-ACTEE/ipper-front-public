import { Component, input, output, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { ArmoireFormComponent } from '@shared/components/pdl/armoire-form/armoire-form.component';
import { ArmoireRattachementComponent } from '@shared/components/pdl/armoire-rattachement/armoire-rattachement.component';
import { CreatePdlFacade } from '../../create-pdl.facade';
import { PdlArmoireStepComponent } from './pdl-armoire-step.component';

@Component({ selector: 'ipper-armoire-form', template: '' })
class ArmoireFormStubComponent {
  readonly form = input<unknown>();
  readonly adresseSuggestions = input<unknown[]>([]);
  readonly adresseSearchChange = output<string>();
}

describe('PdlArmoireStepComponent', () => {
  let fixture: ComponentFixture<PdlArmoireStepComponent>;
  const searchArmoireAdresse = vi.fn();

  beforeEach(async () => {
    searchArmoireAdresse.mockClear();

    await TestBed.configureTestingModule({
      imports: [PdlArmoireStepComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: CreatePdlFacade,
          useValue: {
            armoireForm: {},
            armoireAdresseSuggestions: signal([]),
            typeEnergieSelectedInfo: signal({
              iconName: 'electricty',
              label: 'Électricité',
            }),
            pdlIdentifier: signal('01234567891548'),
            pdlName: signal('Armoire Mairie'),
            searchArmoireAdresse,
          },
        },
      ],
    })
      .overrideComponent(ArmoireRattachementComponent, {
        remove: { imports: [ArmoireFormComponent] },
        add: { imports: [ArmoireFormStubComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(PdlArmoireStepComponent);
    await fixture.whenStable();
  });

  it('should recall the meter and ask for its armoire', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Armoire Mairie');
    expect(text).not.toContain('Électricité');
    expect(text).toContain('01234567891548');
    expect(text).toContain('À quelle armoire ce compteur est-il rattaché ?');
  });

  it('should forward the typed address to the facade', () => {
    const armoireForm = fixture.debugElement.query(
      (el) => el.componentInstance instanceof ArmoireFormStubComponent,
    ).componentInstance as ArmoireFormStubComponent;

    armoireForm.adresseSearchChange.emit('8 bd du port');

    expect(searchArmoireAdresse).toHaveBeenCalledWith('8 bd du port');
  });
});
