import { FormControl } from '@angular/forms';
import {
  emailWithDomainValidator,
  invitationSubmitLabel,
  uniqueEmails,
} from './email.utils';

describe('uniqueEmails', () => {
  it('should drop duplicated addresses', () => {
    expect(uniqueEmails(['a@b.fr', ' a@b.fr', 'c@d.fr'])).toEqual(['a@b.fr', 'c@d.fr']);
  });

  it('should keep the first spelling of addresses that only differ by case', () => {
    expect(uniqueEmails(['Maire@b.fr', 'maire@b.fr'])).toEqual(['Maire@b.fr']);
  });
});

describe('emailWithDomainValidator', () => {
  it.each([
    ['maire@commune.fr', true],
    ['maire@mairie.commune-sur-mer.fr', true],
    ['Maire@Commune.FR', true],
    ['maire@commune.xn--p1ai', true],
    ['maire@commune', false],
    ['maire@commune.f', false],
    ['maire@192.168.0.1', false],
    ['dgs@', false],
  ])('should validate the address %s as %s', (email, isValid) => {
    expect(new FormControl(email, emailWithDomainValidator).valid).toBe(isValid);
  });
});

describe('invitationSubmitLabel', () => {
  it.each([
    [0, 'Envoyer l’invitation'],
    [1, 'Envoyer l’invitation'],
    [2, 'Envoyer les 2 invitations'],
    [10, 'Envoyer les 10 invitations'],
  ])('should label the button for %i address(es)', (count, label) => {
    expect(invitationSubmitLabel(count)).toBe(label);
  });
});
