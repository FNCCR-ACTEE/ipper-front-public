import {
  computed,
  effect,
  inject,
  Injectable,
  linkedSignal,
  signal,
} from '@angular/core';
import { form } from '@angular/forms/signals';
import { NavigationService } from '@core/navigation/navigation.service';
import { ApiBaseService, ApiErrorDetail } from '@core/services/api-base.service';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import {
  ControleFichier,
  DECLARATION_FICHIER_EXTENSIONS,
  MODELE_SIREN_APERCU,
  MODELE_SIREN_FILE_NAME,
  MODELE_SIREN_HEADER,
} from '@domains/declarations-perimetre/declarations-perimetre.models';
import { fichierSirenValidation } from '@domains/declarations-perimetre/form/fichier-siren.schema';
import { injectModal } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { CSV_MIME_TYPE, downloadTextFile, toCsv } from '@shared/tools/export.utils';
import { Tools } from '@shared/tools/tools';
import { ConfigurationPerimetreStore } from './configuration-perimetre.store';
import { RemplacerListeComponent } from './modals/remplacer-liste/remplacer-liste.component';
import { DeclarationPerimetreComponent } from './modals/declaration-perimetre/declaration-perimetre.component';

interface RemplacerListeFormModel {
  files: File[];
}

const EMPTY_REMPLACER_LISTE_FORM_MODEL: RemplacerListeFormModel = { files: [] };

const CONTROLE_ERROR_LABEL =
  'Le contrôle du fichier a échoué. Veuillez ré-essayer ou importer un autre fichier.';

const DECLARATION_ERROR_LABEL =
  "L'enregistrement du périmètre a échoué. Veuillez ré-essayer.";

@Injectable()
export class ConfigurationPerimetreFacade {
  private readonly _store = inject(ConfigurationPerimetreStore);
  private readonly _declarationsStore = inject(DeclarationsPerimetreStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _notification = inject(NotificationService);
  private readonly _modal = injectModal();

  private readonly _isDeclarationPending = signal(false);
  public readonly isDeclarationPending = this._isDeclarationPending.asReadonly();

  public readonly searchQuery = this._store.searchQuery;
  public readonly op = this._store.op;
  public readonly isEditMode = computed(() => this._store.declaree() === true);
  public readonly isDeclarationStatusResolved = this._store.isDeclarationStatusResolved;
  public readonly children = this._store.children;
  public readonly enfantsCibles = this._store.enfantsCibles;

  public readonly lastControle = this._declarationsStore.lastControle;
  public readonly hasResultatImport = computed(() => this.lastControle() !== null);
  public readonly nbRetenues = computed(() => this.lastControle()?.nbLignesRetenues ?? 0);
  public readonly canConfirm = computed(() => {
    if (!this.isDeclarationStatusResolved()) return false;
    return this.hasResultatImport()
      ? this.nbRetenues() > 0
      : this.enfantsCibles().length > 0;
  });
  public readonly lignesRetenues = computed(
    () => this.lastControle()?.lignesRetenues ?? [],
  );
  public readonly lignesIgnorees = computed(
    () => this.lastControle()?.lignesIgnorees ?? [],
  );
  public readonly hasLignesIgnorees = computed(() => this.lignesIgnorees().length > 0);
  public readonly doublons = computed(() => this.lastControle()?.doublons ?? []);
  public readonly lignesRetenuesFiltrees = computed(() => {
    const query = this._store.searchQuery();
    const lignes = this.lignesRetenues();
    if (query === '') return lignes;
    return lignes.filter(
      (ligne) =>
        Tools.valueIncludesTerm(ligne.raisonSociale, query) ||
        Tools.valueIncludesTerm(ligne.siren, query),
    );
  });

  private readonly _remplacerListeModel = signal<RemplacerListeFormModel>(
    EMPTY_REMPLACER_LISTE_FORM_MODEL,
  );

  public readonly remplacerListeForm = form(
    this._remplacerListeModel,
    (p) => fichierSirenValidation(p.files),
    {
      submission: {
        action: async () => {
          await this._controlerFichier();
        },
      },
    },
  );

  public readonly acceptedExtensions = DECLARATION_FICHIER_EXTENSIONS.join(',');
  public readonly apercuSiren = MODELE_SIREN_APERCU;
  public readonly modeleHeader = MODELE_SIREN_HEADER;

  public readonly isControleEnCours = this._declarationsStore.controleFichierIsPending;

  public readonly fichier = computed(() => this._remplacerListeModel().files[0] ?? null);

  private readonly _controleError = linkedSignal<File | null, string | null>({
    source: this.fichier,
    computation: () => null,
  });

  private readonly _lectureProgress = linkedSignal<File | null, number>({
    source: this.fichier,
    computation: (fichier) => (fichier ? 0 : 100),
  });

  public readonly lectureProgress = this._lectureProgress.asReadonly();
  public readonly controleError = this._controleError.asReadonly();

  constructor() {
    effect(() => {
      const fichier = this.fichier();
      if (fichier) {
        this._lireFichier(fichier);
      }
    });
  }

  loadTree(opId: string): Promise<void> {
    this._declarationsStore.reloadStatut();
    return this._store.loadTree(opId);
  }

  leaveScreen(): void {
    this._declarationsStore.clearLastControle();
    this._resetRemplacerListe();
  }

  setSearchQuery(query: string): void {
    this._store.setSearchQuery(query);
  }

  goToDashboard(): void {
    this._navigation.navigate(['accueil']);
  }

  exit(): void {
    this._declarationsStore.clearLastControle();
    this._leave();
  }

  /** Abandonne l'import en cours : on reste sur la page, qui réaffiche la liste normale. */
  abandonResultatImport(): void {
    this._declarationsStore.clearLastControle();
    this._resetRemplacerListe();
  }

  openRemplacerListeModal(): void {
    this._resetRemplacerListe();
    this._modal.open({
      type: 'open',
      component: RemplacerListeComponent,
      title: 'Remplacer la liste des collectivités',
    });
  }

  closeRemplacerListeModal(): void {
    this._modal.close();
  }

  downloadModeleSiren(): void {
    downloadTextFile(
      toCsv([[MODELE_SIREN_HEADER]]),
      MODELE_SIREN_FILE_NAME,
      CSV_MIME_TYPE,
    );
  }

  removeFichier(): void {
    this._remplacerListeModel.set(EMPTY_REMPLACER_LISTE_FORM_MODEL);
  }

  openDeclarationPerimetreModal(): void {
    this._modal.open({
      type: 'open',
      component: DeclarationPerimetreComponent,
      title: "Déclaration sur l'honneur",
      size: 'xsmall',
    });
  }

  closeDeclarationPerimetreModal(): void {
    this._modal.close();
  }

  async confirmDeclarationPerimetre(): Promise<void> {
    if (this._isDeclarationPending() || !this.canConfirm()) return;

    const controle = this.lastControle();
    const cibles = controle
      ? controle.lignesRetenues.map((ligne) => ligne.siren)
      : this.enfantsCibles();

    this._isDeclarationPending.set(true);
    const nomOp = this.op()?.nom;
    const isEditMode = this.isEditMode();

    try {
      const response = await this._store.validateDeclarationEnfants(cibles);
      if (response.status !== 'success') {
        this._notification.error({ description: DECLARATION_ERROR_LABEL });
        return;
      }
    } finally {
      this._isDeclarationPending.set(false);
    }

    // La liste d'OP de la sidebar n'est chargée qu'à l'ouverture de session :
    // un échec ici ne doit pas faire échouer la confirmation.
    await this._store.reloadOpList().catch(() => undefined);

    this._declarationsStore.clearLastControle();
    this._declarationsStore.reloadStatut();
    this._modal.close();

    if (isEditMode) {
      const plural = cibles.length > 1 ? 's' : '';
      this._notification.success({
        label: 'Périmètre mis à jour',
        description: `${cibles.length} collectivité${plural} adhérente${plural}. Les utilisateurs de ${nomOp} y ont désormais accès.`,
      });
    } else {
      this._notification.success({
        description: `Votre habilitation a bien été enregistrée pour ${nomOp}.`,
      });
    }
    this._leave(isEditMode);
  }

  private _leave(isEditMode = this.isEditMode()): void {
    if (isEditMode) {
      this._navigation.goToPreviousMainPage();
    } else {
      this.goToDashboard();
    }
  }

  private async _controlerFichier(): Promise<void> {
    const file = this.fichier();
    if (!file) return;

    const opId = this._store.selectedOpId();
    if (!opId) {
      this._controleError.set(CONTROLE_ERROR_LABEL);
      return;
    }

    this._controleError.set(null);
    const response = await this._declarationsStore.controleFichier({ opId, file });

    if (response.status === 'success') {
      this._closeWithControle(response.value);
    } else if (response.status === 'error') {
      this._controleError.set(this._errorDescription(response.error));
    }
  }

  private _closeWithControle(controle: ControleFichier): void {
    this._modal.close({ type: 'close', value: controle });
    this._resetRemplacerListe();
  }

  private _resetRemplacerListe(): void {
    this._remplacerListeModel.set(EMPTY_REMPLACER_LISTE_FORM_MODEL);
    this._store.setSearchQuery('');
  }

  private _errorDescription(error: unknown): string {
    if (ApiBaseService.isHttpError<ApiErrorDetail>(error)) {
      const message = error.error?.message;
      if (typeof message === 'string' && message) return message;
    }
    return CONTROLE_ERROR_LABEL;
  }

  private _lireFichier(file: File): void {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        this._lectureProgress.set(Math.round((event.loaded / event.total) * 100));
      }
    };
    reader.onloadend = () => this._lectureProgress.set(100);
    reader.readAsArrayBuffer(file);
  }
}
