import { NiveauHpe } from '@domains/batiment/batiment.model';

export class HpeUtils {
  public static getHpeTooltip(niveau: NiveauHpe): string {
    switch (niveau) {
      case NiveauHpe.Atteint:
        return 'Ce bâtiment respecte le standard RT 2012 (construit après 2013 ou rénové selon les exigences RT 2012 ou niveau équivalent).';
      case NiveauHpe.EnCours:
        return 'Un audit énergétique a été réalisé et/ou des travaux sont planifiés pour améliorer la performance.';
      case NiveauHpe.NonAtteint:
        return "Ce bâtiment n'est pas performant et aucun audit ou rénovation thermique n'ont été réalisés ou planifiés.";
      case NiveauHpe.NonRenseigne:
      default:
        return "La performance énergétique n'est pas renseignée";
    }
  }

  public static getHpeTooltipTitle(niveau: NiveauHpe): string {
    switch (niveau) {
      case NiveauHpe.Atteint:
        return 'Bâtiment performant';
      case NiveauHpe.EnCours:
        return 'Bâtiment non-performant - démarche en cours';
      case NiveauHpe.NonAtteint:
        return 'Bâtiment non-performant';
      case NiveauHpe.NonRenseigne:
      default:
        return '';
    }
  }
}
