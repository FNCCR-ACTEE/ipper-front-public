import { injectModal } from '@shared/components/modal/modal.service';
import { TutorielRnbComponent } from './tutoriel-rnb.component';

/**
 * Retourne une fonction ouvrant le tutoriel RNB. Sans `force`, le tutoriel
 * n'est affiché que s'il n'a jamais été vu (clé `tuto-rnb` du localStorage).
 */
export function injectRnbTutorial(): (force?: boolean) => void {
  const modal = injectModal();
  return (force = false) => {
    if (!window.localStorage.getItem('tuto-rnb') || force) {
      modal.open({ type: 'open', component: TutorielRnbComponent, size: 'large' });
    }
  };
}
