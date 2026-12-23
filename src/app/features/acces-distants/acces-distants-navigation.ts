/** Racine `/app/:id/gestion-equipe` extraite de l'URL courante. */
export function accesDistantsTeamRoot(url: string): string {
  const path = url.split(/[?#]/)[0];
  const marker = '/gestion-equipe';
  const index = path.indexOf(marker);
  if (index === -1) {
    return path.replace(/\/acces-distants(?:\/.*)?$/, '');
  }
  return path.slice(0, index + marker.length);
}

/** Vrai sur la liste, faux sur un tiroir (`/nouvelle`, `/:cleId`). */
export function isAccesDistantsListUrl(url: string): boolean {
  const path = url.split(/[?#]/)[0];
  return /\/acces-distants\/?$/.test(path);
}
