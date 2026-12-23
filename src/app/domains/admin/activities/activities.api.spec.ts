import { mapAuditActivityFromApi } from './activities.api';

describe('mapAuditActivityFromApi', () => {
  it('should map camelCase API fields', () => {
    const activity = mapAuditActivityFromApi({
      id: 'activity-1',
      userId: 'user-1',
      userName: 'Jean Dupont',
      action: 'CREATE',
      entityType: 'site',
      entityId: 'site-1',
      description: "Création du site 'Mon site'",
      oldValues: null,
      newValues: { nom: 'Mon site' },
      requestId: 'req-1',
      opId: '219400801',
      opName: 'VINCENNES',
      entityName: 'Mon site',
      createdAt: '2026-06-17T09:24:12.400424Z',
    });

    expect(activity).toEqual({
      id: 'activity-1',
      userId: 'user-1',
      userName: 'Jean Dupont',
      action: 'CREATE',
      entityType: 'site',
      entityId: 'site-1',
      description: "Création du site 'Mon site'",
      oldValues: undefined,
      newValues: { nom: 'Mon site' },
      reason: undefined,
      requestId: 'req-1',
      opId: '219400801',
      opName: 'VINCENNES',
      entityName: 'Mon site',
      parentEntityType: undefined,
      parentEntityId: undefined,
      parentEntityName: undefined,
      createdAt: '2026-06-17T09:24:12.400424Z',
    });
  });

  it('should map snake_case API fields as fallback', () => {
    const activity = mapAuditActivityFromApi({
      id: 'activity-1',
      user_id: 'user-1',
      user_name: 'Jean Dupont',
      action: 'LINK',
      entity_type: 'pdl',
      entity_id: 'pdl-1',
      description: 'Rattachement du point de livraison',
      old_values: null,
      new_values: {
        pdlId: 'pdl-1',
        pdlIdentifier: 'PRM123',
      },
      request_id: 'req-1',
      op_name: 'VINCENNES',
      created_at: '2026-06-17T12:47:34.149124Z',
    });

    expect(activity.userId).toBe('user-1');
    expect(activity.userName).toBe('Jean Dupont');
    expect(activity.entityType).toBe('pdl');
    expect(activity.newValues).toEqual({
      pdlId: 'pdl-1',
      pdlIdentifier: 'PRM123',
    });
    expect(activity.createdAt).toBe('2026-06-17T12:47:34.149124Z');
  });
});
