import { signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import {
  ConfirmDeleteManualEntryComponent,
  ConfirmDeleteManualEntryData,
} from './confirm-delete-manual-entry.component';
import { ModalService } from '../../components/modal/modal.service';

describe('ConfirmDeleteManualEntryComponent', () => {
  let fixture: ComponentFixture<ConfirmDeleteManualEntryComponent>;
  let modalServiceMock: { close: ReturnType<typeof vi.fn>; data: typeof data };
  let data: ReturnType<typeof signal<unknown>>;

  const buttonLabelled = (label: string): HTMLButtonElement => {
    const host = fixture.nativeElement as HTMLElement;
    const button = Array.from(
      host.querySelectorAll<HTMLButtonElement>('.modal-footer button'),
    ).find((element) => element.textContent?.trim() === label);
    if (!button) {
      throw new Error(`Bouton « ${label} » absent de la modale`);
    }
    return button;
  };

  const DATA: ConfirmDeleteManualEntryData = { periodeLabel: 'Septembre 2025' };

  const setup = async (value: unknown): Promise<void> => {
    TestBed.resetTestingModule();

    data = signal<unknown>(value);
    modalServiceMock = { close: vi.fn().mockName('ModalService.close'), data };

    TestBed.configureTestingModule({
      imports: [ConfirmDeleteManualEntryComponent],
      providers: [
        { provide: ModalService, useValue: modalServiceMock },
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    });

    fixture = TestBed.createComponent(ConfirmDeleteManualEntryComponent);
    await fixture.whenStable();
  };

  it('should emphasize the period inside the warning message', async () => {
    await setup(DATA);

    const message = fixture.nativeElement.querySelector('.modal-content');

    expect(message.querySelector('strong')?.textContent).toBe('Septembre 2025');
    expect(message.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Êtes-vous sûr de vouloir supprimer la saisie du mois de Septembre 2025 ? ' +
        'Cette action est irréversible et les données de consommation seront ' +
        'définitivement perdues.',
    );
  });

  it('should confirm the deletion on Supprimer la saisie', async () => {
    await setup(DATA);

    buttonLabelled('Supprimer la saisie').click();

    expect(modalServiceMock.close).toHaveBeenCalledWith({ type: 'close', value: true });
  });

  it('should decline the deletion on Annuler', async () => {
    await setup(DATA);

    buttonLabelled('Annuler').click();

    expect(modalServiceMock.close).toHaveBeenCalledWith({ type: 'close', value: false });
  });

  it('should render without a period when the modal data is missing', async () => {
    await setup(undefined);

    expect(fixture.nativeElement.querySelector('strong')?.textContent).toBe('');
  });
});
