import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationService } from '@core/navigation/navigation.service';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import type { ArmoireEclairagePayload } from '@domains/pdls/models/armoire-eclairage.model';
import type { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { NotificationService } from '@shared/components/notification/notification.service';
import { EditPdlArmoireFacade } from './edit-pdl-armoire.facade';
import { EditPdlArmoireStore } from './edit-pdl-armoire.store';

const PDL = { id: 'pdl-1', armoire: null } as unknown as PointDeLivraison;
const PAYLOAD: ArmoireEclairagePayload = {
  nom: 'Armoire du port',
  adressePrincipale: null,
};

describe('EditPdlArmoireFacade', () => {
  let pdl: ReturnType<typeof signal<PointDeLivraison | null>>;
  let armoirePayload: ReturnType<typeof signal<ArmoireEclairagePayload | null>>;
  let saveArmoire: Mock;
  let setSelectedPdl: Mock;
  let hydrate: Mock;
  let setReadOnly: Mock;
  let searchArmoireAdresse: Mock;
  let success: Mock;
  let navigate: Mock;
  let goToPreviousMainPage: Mock;

  const setup = (): EditPdlArmoireFacade => {
    pdl = signal<PointDeLivraison | null>(null);
    armoirePayload = signal<ArmoireEclairagePayload | null>(null);
    saveArmoire = vi.fn();
    setSelectedPdl = vi.fn();
    hydrate = vi.fn();
    setReadOnly = vi.fn();
    searchArmoireAdresse = vi.fn();
    success = vi.fn();
    navigate = vi.fn();
    goToPreviousMainPage = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        EditPdlArmoireFacade,
        {
          provide: EditPdlArmoireStore,
          useValue: {
            pdl,
            armoirePayload,
            typeEnergieInfo: signal(undefined),
            pdlName: signal('Électricité'),
            pdlIdentifier: signal('30001234567891'),
            canSave: signal(true),
            isArmoireCleared: signal(false),
          },
        },
        { provide: PdlsStore, useValue: { saveArmoire, setSelectedPdl } },
        {
          provide: PdlSignalFormService,
          useValue: {
            form: { armoire: signal({}) },
            armoireAdresseSuggestions: signal([]),
            hydrate,
            setReadOnly,
            searchArmoireAdresse,
          },
        },
        { provide: NotificationService, useValue: { success } },
        { provide: NavigationService, useValue: { navigate, goToPreviousMainPage } },
      ],
    });
    return TestBed.inject(EditPdlArmoireFacade);
  };

  it('should select the PDL to edit', () => {
    setup().init('pdl-1');

    expect(setSelectedPdl).toHaveBeenCalledWith('pdl-1');
  });

  it('should prefill the form once the PDL is loaded, only once', () => {
    setup().init('pdl-1');
    TestBed.tick();
    expect(hydrate).not.toHaveBeenCalled();

    pdl.set(PDL);
    TestBed.tick();
    pdl.set({ ...PDL });
    TestBed.tick();

    expect(setReadOnly).toHaveBeenCalledWith(false);
    expect(hydrate).toHaveBeenCalledTimes(1);
    expect(hydrate).toHaveBeenCalledWith(PDL);
  });

  it('should not prefill the form with a previously selected PDL', () => {
    const facade = setup();
    pdl.set({ ...PDL, id: 'pdl-2' });
    TestBed.tick();
    facade.init('pdl-1');
    TestBed.tick();
    expect(hydrate).not.toHaveBeenCalled();

    pdl.set(PDL);
    TestBed.tick();

    expect(hydrate).toHaveBeenCalledExactlyOnceWith(PDL);
  });

  it('should forward the address search', () => {
    setup().searchAdresse('23 rue');

    expect(searchArmoireAdresse).toHaveBeenCalledWith('23 rue');
  });

  it('should save the armoire, notify and go back to the PDL identity', async () => {
    const facade = setup();
    pdl.set(PDL);
    armoirePayload.set(PAYLOAD);
    saveArmoire.mockResolvedValue({ status: 'success', value: {} });

    await facade.save();

    expect(saveArmoire).toHaveBeenCalledWith(PDL, PAYLOAD);
    expect(success).toHaveBeenCalledWith({
      description: 'Le rattachement du compteur « 30001234567891 » a bien été modifié.',
    });
    expect(navigate).toHaveBeenCalledWith(['pdl', 'pdl-1', 'identite']);
  });

  it('should stay on the modal when the save fails', async () => {
    const facade = setup();
    pdl.set(PDL);
    armoirePayload.set(PAYLOAD);
    saveArmoire.mockResolvedValue({ status: 'error', error: new Error('422') });

    await facade.save();

    expect(success).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should close without request when there is nothing to save', async () => {
    const facade = setup();
    pdl.set(PDL);

    await facade.save();

    expect(saveArmoire).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['pdl', 'pdl-1', 'identite']);
  });

  it('should go back to the previous page when quitting', () => {
    setup().quitWithoutSaving();

    expect(goToPreviousMainPage).toHaveBeenCalled();
  });
});
