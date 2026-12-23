import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';

export function uniqueEmails(emails: string[]): string[] {
  const emailsByKey = new Map<string, string>();
  for (const email of emails.map((value) => value.trim())) {
    const key = email.toLowerCase();
    if (!emailsByKey.has(key)) {
      emailsByKey.set(key, email);
    }
  }
  return [...emailsByKey.values()];
}

export function emailWithDomainValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const hasTopLevelDomain = /@.+\.[a-z][a-z0-9-]*[a-z0-9]$/i;
  return Validators.email(control) ?? Validators.pattern(hasTopLevelDomain)(control);
}

export function invitationSubmitLabel(emailCount: number): string {
  if (emailCount >= 2) {
    return `Envoyer les ${emailCount} invitations`;
  }
  return 'Envoyer l’invitation';
}
