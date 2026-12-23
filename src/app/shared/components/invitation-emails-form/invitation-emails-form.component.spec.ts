import {
  inputBinding,
  outputBinding,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { screen, waitFor } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { InvitationEmailsFormComponent } from './invitation-emails-form.component';

describe('InvitationEmailsFormComponent', () => {
  let fixture: ComponentFixture<InvitationEmailsFormComponent>;
  let user: UserEvent;
  const emails = signal<string[]>([]);
  const submitting = signal(false);
  const submitError = signal<string | null>(null);
  const submitted = vi.fn();
  const cancelled = vi.fn();

  const emailInput = (): HTMLElement =>
    screen.getByRole('textbox', { name: 'Saisissez une adresse e-mail' });
  const submitButton = (): HTMLElement =>
    screen.getByRole('button', { name: /^Envoyer/ });

  async function addEmails(...values: string[]): Promise<void> {
    for (const value of values) {
      await user.type(emailInput(), `${value}{Enter}`);
    }
    await fixture.whenStable();
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    emails.set([]);
    submitting.set(false);
    submitError.set(null);
    user = userEvent.setup();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    });
    fixture = TestBed.createComponent(InvitationEmailsFormComponent, {
      bindings: [
        inputBinding('inputId', () => 'emails'),
        inputBinding('label', () => 'Adresses e-mail'),
        inputBinding('placeholder', () => 'Saisissez une adresse e-mail'),
        inputBinding('description', () => 'Séparez les adresses par une virgule.'),
        inputBinding('maxEmails', () => 2),
        inputBinding('emails', emails),
        inputBinding('submitting', submitting),
        inputBinding('submitError', submitError),
        outputBinding('submitted', submitted),
        outputBinding('cancelled', cancelled),
      ],
    });
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('should show the label, its description and a disabled submit button', () => {
    expect(screen.getByText('Adresses e-mail')).toBeInTheDocument();
    expect(screen.getByText('Séparez les adresses par une virgule.')).toBeInTheDocument();
    expect(submitButton()).toHaveTextContent('Envoyer l’invitation');
    expect(submitButton()).toBeDisabled();
  });

  it('should emit the addresses on submit', async () => {
    await addEmails('a@commune.fr', 'b@commune.fr');

    expect(submitButton()).toHaveTextContent('Envoyer les 2 invitations');
    await user.click(submitButton());

    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith(['a@commune.fr', 'b@commune.fr']),
    );
  });

  it('should block more addresses than the maximum', async () => {
    await addEmails('a@commune.fr', 'b@commune.fr', 'c@commune.fr');

    expect(screen.getByRole('alert')).toHaveTextContent('2 adresses au maximum.');
    expect(submitButton()).toBeDisabled();
  });

  it('should emit on cancel', async () => {
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(cancelled).toHaveBeenCalledOnce();
  });

  it('should lock the field and the buttons while submitting', async () => {
    await addEmails('a@commune.fr');

    submitting.set(true);
    await fixture.whenStable();

    expect(emailInput()).toBeDisabled();
    expect(submitButton()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
  });

  it('should replace the field content when the given addresses change', async () => {
    await addEmails('a@commune.fr');

    emails.set(['b@commune.fr']);
    await fixture.whenStable();

    expect(screen.queryByText('a@commune.fr')).not.toBeInTheDocument();
    expect(screen.getByText('b@commune.fr')).toBeInTheDocument();
  });

  it('should show the send error', async () => {
    submitError.set('L’invitation n’a pas pu être envoyée. Merci de réessayer.');
    await fixture.whenStable();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'L’invitation n’a pas pu être envoyée. Merci de réessayer.',
    );
  });
});
