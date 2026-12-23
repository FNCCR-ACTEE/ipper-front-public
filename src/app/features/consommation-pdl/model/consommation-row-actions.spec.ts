import { describe, expect, it } from 'vitest';
import { CONSOMMATION_STATUS } from '@domains/consommations-pdl/consommations-pdl-types';
import {
  buildRowActions,
  CONSOMMATION_ROW_ACTION,
  ConsommationRowActionContext,
} from './consommation-row-actions';

const CONNECTED_DISTRIBUTOR: ConsommationRowActionContext = {
  isConnectedDistributor: true,
  canWrite: true,
  canDelete: true,
};

const labels = (
  status: (typeof CONSOMMATION_STATUS)[keyof typeof CONSOMMATION_STATUS],
  context: ConsommationRowActionContext = CONNECTED_DISTRIBUTOR,
  distributor = 'Enedis',
) => buildRowActions(status, distributor, context).map((action) => action.label);

describe('buildRowActions', () => {
  describe('pdl with a connected distributor', () => {
    it('should offer a correction on a telemetered value', () => {
      expect(labels(CONSOMMATION_STATUS.API)).toEqual(['Saisir une correction']);
    });

    it('should offer editing and deleting a manual entry', () => {
      expect(labels(CONSOMMATION_STATUS.MANUAL)).toEqual([
        'Modifier la saisie',
        'Supprimer la saisie',
      ]);
    });

    it('should offer a manual entry while awaiting the distributor', () => {
      expect(labels(CONSOMMATION_STATUS.PENDING)).toEqual(['Saisir une valeur manuelle']);
    });

    it('should offer editing or reverting a manual correction', () => {
      expect(labels(CONSOMMATION_STATUS.MANUAL_CORRECTION)).toEqual([
        'Modifier la correction',
        'Rétablir la valeur Enedis',
      ]);
    });

    it('should name the distributor in the revert action', () => {
      expect(
        labels(CONSOMMATION_STATUS.MANUAL_CORRECTION, CONNECTED_DISTRIBUTOR, 'GRDF'),
      ).toEqual(['Modifier la correction', 'Rétablir la valeur GRDF']);
    });

    it('should leave the conflict row to its dedicated Résoudre button', () => {
      expect(labels(CONSOMMATION_STATUS.CONFLICT)).toEqual([]);
    });
  });

  describe('pdl without a connected distributor', () => {
    const context: ConsommationRowActionContext = {
      ...CONNECTED_DISTRIBUTOR,
      isConnectedDistributor: false,
    };

    it('should offer the same actions whatever the status', () => {
      for (const status of Object.values(CONSOMMATION_STATUS)) {
        expect(labels(status, context)).toEqual(['Modifier', 'Supprimer']);
      }
    });
  });

  describe('permissions', () => {
    it('should drop write actions without the write permission', () => {
      const context = { ...CONNECTED_DISTRIBUTOR, canWrite: false };

      expect(labels(CONSOMMATION_STATUS.MANUAL, context)).toEqual([
        'Supprimer la saisie',
      ]);
      expect(labels(CONSOMMATION_STATUS.API, context)).toEqual([]);
    });

    it('should drop delete actions without the delete permission', () => {
      const context = { ...CONNECTED_DISTRIBUTOR, canDelete: false };

      expect(labels(CONSOMMATION_STATUS.MANUAL, context)).toEqual(['Modifier la saisie']);
    });

    it('should leave no action at all to a read-only user', () => {
      const context = { ...CONNECTED_DISTRIBUTOR, canWrite: false, canDelete: false };

      for (const status of Object.values(CONSOMMATION_STATUS)) {
        expect(labels(status, context)).toEqual([]);
      }
    });
  });

  it('should carry the kind and the icon of each action', () => {
    expect(
      buildRowActions(
        CONSOMMATION_STATUS.MANUAL_CORRECTION,
        'Enedis',
        CONNECTED_DISTRIBUTOR,
      ),
    ).toEqual([
      {
        kind: CONSOMMATION_ROW_ACTION.EDIT_CORRECTION,
        label: 'Modifier la correction',
        icon: 'edit',
      },
      {
        kind: CONSOMMATION_ROW_ACTION.RESTORE_API_VALUE,
        label: 'Rétablir la valeur Enedis',
        icon: 'refresh',
      },
    ]);
  });
});
