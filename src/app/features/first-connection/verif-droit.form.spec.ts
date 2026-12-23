import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TypeOP } from '@domains/op/op.models';
import { VerifDroitsFormService } from './verif-droit.form';

describe('VerifDroitsFormService', () => {
  let service: VerifDroitsFormService;

  const fillValid = (): void => {
    service.form.at(0).patchValue({
      contactPrenom: 'Marie',
      contactNom: 'Dupont',
      contactEmail: 'marie.dupont@collectivite.fr',
      justification: "Je réalise l'inventaire pour la commune.",
    });
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), VerifDroitsFormService],
    });
    service = TestBed.inject(VerifDroitsFormService);
    service.hydrate([
      { id: '219400801', typeOp: TypeOP.COMMUNE, nom: 'Montreuil', children: [] },
    ]);
  });

  it('should be valid when every field is filled', () => {
    fillValid();

    expect(service.form.valid).toBe(true);
  });

  it('should be invalid when the first name is empty', () => {
    fillValid();
    service.form.at(0).controls.contactPrenom.setValue('');

    expect(service.form.valid).toBe(false);
  });

  it('should be invalid when the last name is empty', () => {
    fillValid();
    service.form.at(0).controls.contactNom.setValue('');

    expect(service.form.valid).toBe(false);
  });

  it('should be invalid when the first or last name contains only spaces', () => {
    fillValid();
    service.form.at(0).controls.contactPrenom.setValue('   ');
    expect(service.form.at(0).controls.contactPrenom.hasError('required')).toBe(true);

    fillValid();
    service.form.at(0).controls.contactNom.setValue(' ');
    expect(service.form.valid).toBe(false);
  });

  it('should keep what was typed when the step is shown again', () => {
    fillValid();

    service.hydrate([
      { id: '219400801', typeOp: TypeOP.COMMUNE, nom: 'Montreuil', children: [] },
      { id: '200065597', typeOp: TypeOP.EPCI_SFP, nom: 'CU Caen la Mer', children: [] },
    ]);

    expect(service.form.length).toBe(2);
    expect(service.form.at(0).controls.contactPrenom.value).toBe('Marie');
    expect(service.form.at(1).controls.opName.value).toBe('CU Caen la Mer');
    expect(service.form.at(1).controls.contactPrenom.value).toBe('');
  });

  it('should drop the collectivities removed since the last pass', () => {
    service.hydrate([
      { id: '200065597', typeOp: TypeOP.EPCI_SFP, nom: 'CU Caen la Mer', children: [] },
    ]);

    expect(service.form.getRawValue().map((d) => d.opName)).toEqual(['CU Caen la Mer']);
  });

  it('should create a single block for a collectivity listed twice', () => {
    service.hydrate([
      { id: '219400801', typeOp: TypeOP.COMMUNE, nom: 'Montreuil', children: [] },
      { id: '219400801', typeOp: TypeOP.COMMUNE, nom: 'Montreuil', children: [] },
    ]);

    expect(service.form.length).toBe(1);
  });

  it('should not duplicate blocks when the step is shown again with the same list', () => {
    service.hydrate([
      { id: '219400801', typeOp: TypeOP.COMMUNE, nom: 'Montreuil', children: [] },
    ]);

    expect(service.form.length).toBe(1);
  });

  it('should be invalid when the email is malformed', () => {
    fillValid();
    service.form.at(0).controls.contactEmail.setValue('marie.dupont');

    expect(service.form.valid).toBe(false);
  });

  it('should expose first and last name separately in the payload', () => {
    fillValid();

    expect(service.form.getRawValue()[0]).toEqual(
      expect.objectContaining({ contactPrenom: 'Marie', contactNom: 'Dupont' }),
    );
  });
});
