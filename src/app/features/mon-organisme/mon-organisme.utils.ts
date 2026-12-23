import { OP, TYPE_OP_LABELS } from '@domains/op/op.models';
import { OpTeamMember } from '@domains/team-management/team-management.models';
import { personFullName } from '@shared/tools/person.utils';

export interface TeamMemberAvatar {
  initials: string;
  fullName: string;
  isAdmin: boolean;
}

export interface OrganismeTypeLabel {
  prefix: string;
  type: string;
}

export function organismeTypeLabel(op: OP | null | undefined): OrganismeTypeLabel | null {
  if (!op) {
    return null;
  }
  return {
    prefix: op.children?.length ? 'Organisme parent (OP) :' : 'Organisme public (OP) :',
    type: TYPE_OP_LABELS[op.typeOp] ?? op.typeOp,
  };
}

export function administratorNames(members: OpTeamMember[]): string {
  return members
    .filter((member) => member.isAdmin)
    .map(personFullName)
    .filter(Boolean)
    .join(', ');
}

export function toTeamMemberAvatar(member: OpTeamMember): TeamMemberAvatar {
  const initials = [member.prenom, member.nom]
    .map((part) => part?.charAt(0) ?? '')
    .join('');
  return {
    initials: initials.toUpperCase() || '?',
    fullName: personFullName(member) || 'Nom non renseigné',
    isAdmin: member.isAdmin,
  };
}

export function teamSummary(usersCount: number, adminsCount: number): string {
  const users = `${usersCount} utilisateur${usersCount > 1 ? 's' : ''}`;
  const admins = `${adminsCount} administrateur${adminsCount > 1 ? 's' : ''}`;
  return `${users} dont ${admins}.`;
}
