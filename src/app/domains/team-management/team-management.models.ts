export interface OpTeamMember {
  prenom: string | null;
  nom: string | null;
  isAdmin: boolean;
}

export interface OpTeam {
  items: OpTeamMember[];
  total: number;
  adminCount: number;
}
