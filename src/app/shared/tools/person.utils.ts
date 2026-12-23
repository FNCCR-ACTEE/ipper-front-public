export interface PersonName {
  prenom?: string | null;
  nom?: string | null;
}

export function personFullName(person: PersonName | null | undefined): string {
  return [person?.prenom, person?.nom]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
}
