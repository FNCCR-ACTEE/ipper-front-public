import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ArmoireFormModel } from '@domains/pdls/form/armoire-form.model';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import type { ArmoireEclairage } from '@domains/pdls/models/armoire-eclairage.model';
import type { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { EditPdlArmoireStore } from './edit-pdl-armoire.store';

const ARMOIRE: ArmoireEclairage = {
  id: 'armoire-1',
  nom: 'Armoire Quai Mayaud',
  adressePrincipale: null,
};

const PDL = {
  id: 'pdl-1',
  typeEnergie: 'electricite',
  pdlIdentifier: '30001234567891',
  customIdentifier: '',
  typeRattachement: 'armoire_eclairage',
  armoire: ARMOIRE,
  distribution: { items: [] },
} as unknown as PointDeLivraison;

const ELECTRICITE = { label: 'Électricité' };

describe('EditPdlArmoireStore', () => {
  const setup = (
    pdl: PointDeLivraison | null,
    armoire: ArmoireFormModel,
    valid = true,
  ) => {
    TestBed.configureTestingModule({
      providers: [
        EditPdlArmoireStore,
        {
          provide: PdlsStore,
          useValue: {
            selectedPdl: signal(pdl),
          },
        },
        {
          provide: PdlSignalFormService,
          useValue: {
            model: signal({
              armoire,
              customIdentifier: pdl?.customIdentifier ?? '',
              pdlIdentifier: pdl?.pdlIdentifier ?? '',
            }),
            typeEnergieInfo: signal(pdl ? ELECTRICITE : undefined),
            form: { armoire: () => ({ valid: () => valid }) },
          },
        },
      ],
    });
    return TestBed.inject(EditPdlArmoireStore);
  };

  it('should only describe the PDL with its number when it has no internal identifier', () => {
    const store = setup(PDL, { nom: 'Armoire Quai Mayaud', adresse: null });

    expect(store.pdlName()).toBe('');
    expect(store.pdlIdentifier()).toBe('30001234567891');
  });

  it('should use the internal identifier as PDL name', () => {
    const store = setup(
      { ...PDL, customIdentifier: 'Compteur Mairie centre' },
      { nom: '', adresse: null },
    );

    expect(store.pdlName()).toBe('Compteur Mairie centre');
  });

  it('should expose the armoire to save', () => {
    const store = setup(PDL, { nom: 'Armoire du port', adresse: null });

    expect(store.armoirePayload()).toEqual({
      nom: 'Armoire du port',
      adressePrincipale: null,
    });
    expect(store.canSave()).toBe(true);
  });

  it('should forbid saving an existing armoire emptied of its name and address', () => {
    const store = setup(PDL, { nom: '', adresse: null });

    expect(store.isArmoireCleared()).toBe(true);
    expect(store.canSave()).toBe(false);
  });

  it('should allow closing without armoire nor input', () => {
    const store = setup({ ...PDL, armoire: null }, { nom: '', adresse: null });

    expect(store.armoirePayload()).toBeNull();
    expect(store.canSave()).toBe(true);
  });

  it('should forbid saving an invalid form', () => {
    const store = setup(PDL, { nom: 'Armoire du port', adresse: null }, false);

    expect(store.canSave()).toBe(false);
  });
});
