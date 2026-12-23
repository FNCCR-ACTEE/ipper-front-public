import { WelcomeTutorialStepId } from '@domains/welcome-tutorial/welcome-tutorial.models';

export interface WelcomeTutorialStepContent {
  title: string;
  description: string | null;
  image: string;
}

export const WELCOME_TUTORIAL_STEPS: Readonly<
  Record<WelcomeTutorialStepId, WelcomeTutorialStepContent>
> = {
  sites: {
    title: 'Consulter et enrichir vos sites',
    description:
      'Vérifiez vos bâtiments, complétez les informations manquantes, ajoutez des parcelles.',
    image: '/images/welcome-tutorial-step-1.png',
  },
  consommations: {
    title: "Suivre vos consommations d'énergie",
    description:
      'Créez vos PDL. Avec votre consentement, les données de consommation seront automatiquement synchronisées.',
    image: '/images/welcome-tutorial-step-2.png',
  },
  flotte: {
    title: 'Gérer votre flotte et votre éclairage',
    description: "Renseignez vos véhicules et vos points d'éclairage public.",
    image: '/images/welcome-tutorial-step-3.png',
  },
  aide: {
    title: 'Besoin d’aide ?',
    description: null,
    image: '/images/welcome-tutorial-step-4.png',
  },
};
