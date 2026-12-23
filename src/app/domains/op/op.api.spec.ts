import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';

import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpApiService, readOpSearchHits, readVerifiedOrganisme } from './op.api';
import {
  GetOpListResponse,
  OP,
  OrganizationVerificationResponse,
  TypeOP,
} from './op.models';

describe('OpApiService', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(null) },
        },
      ],
    });

    return TestBed.inject(OpApiService);
  };

  const makeOp = (id: string, children: OP[] = []): OP => ({
    id,
    typeOp: TypeOP.COMMUNE,
    nom: `OP ${id}`,
    children,
  });

  describe('flatOpList', () => {
    it('should return an empty array when organismes is empty', () => {
      const service = setup();
      const input: GetOpListResponse = { organismes: [] };

      expect(service.flatOpList(input)).toEqual([]);
    });

    it('should return the op itself when it has no children', () => {
      const service = setup();
      const op = makeOp('A');
      const input: GetOpListResponse = { organismes: [op] };

      expect(service.flatOpList(input)).toEqual([op]);
    });

    it('should include the parent and its children', () => {
      const service = setup();
      const child1 = makeOp('child-1');
      const child2 = makeOp('child-2');
      const parent = makeOp('parent', [child1, child2]);
      const input: GetOpListResponse = { organismes: [parent] };

      expect(service.flatOpList(input)).toEqual([parent, child1, child2]);
    });

    it('should include grandchildren after their parent child', () => {
      const service = setup();
      const grandchild1 = makeOp('grandchild-1');
      const grandchild2 = makeOp('grandchild-2');
      const child = makeOp('child', [grandchild1, grandchild2]);
      const parent = makeOp('parent', [child]);
      const input: GetOpListResponse = { organismes: [parent] };

      expect(service.flatOpList(input)).toEqual([
        parent,
        child,
        grandchild1,
        grandchild2,
      ]);
    });

    it('should handle multiple root ops', () => {
      const service = setup();
      const opA = makeOp('A');
      const opB = makeOp('B');
      const input: GetOpListResponse = { organismes: [opA, opB] };

      expect(service.flatOpList(input)).toEqual([opA, opB]);
    });

    it('should flatten multiple root ops each with their own children', () => {
      const service = setup();
      const child1 = makeOp('child-1');
      const child2 = makeOp('child-2');
      const opA = makeOp('A', [child1]);
      const opB = makeOp('B', [child2]);
      const input: GetOpListResponse = { organismes: [opA, opB] };

      expect(service.flatOpList(input)).toEqual([opA, child1, opB, child2]);
    });
  });
});

describe('readOpSearchHits', () => {
  it('lit le tableau nom et siren renvoyé par la recherche', () => {
    expect(
      readOpSearchHits([
        {
          id: '217702844',
          nom: 'Meaux',
          typeOp: 'commune',
          siren: '217702844',
        },
        {
          id: '200072130',
          nom: 'CA du Pays de Meaux',
          typeOp: 'ca',
          siren: '200072130',
        },
      ]),
    ).toEqual([
      { siren: '217702844', nom: 'Meaux' },
      { siren: '200072130', nom: 'CA du Pays de Meaux' },
    ]);
  });

  it('utilise id quand siren est absent, car id porte le SIREN', () => {
    expect(
      readOpSearchHits([
        {
          id: 'U25884473',
          nom: 'PERLES ET CASTELET|SAVIGNAC LES ORMEAUX',
          typeOp: 'commune',
        },
      ]),
    ).toEqual([{ siren: 'U25884473', nom: 'PERLES ET CASTELET|SAVIGNAC LES ORMEAUX' }]);
  });

  it('rejette une ligne incomplète, un id différent du siren, ou une enveloppe inattendue', () => {
    expect(() => readOpSearchHits([{ id: '217702844', typeOp: 'commune' }])).toThrow(
      /organismes-publics\/search/,
    );
    expect(() =>
      readOpSearchHits([{ id: '111111111', siren: '222222222', nom: 'Meaux' }]),
    ).toThrow(/organismes-publics\/search/);
    expect(() => readOpSearchHits({ results: [] })).toThrow(/organismes-publics\/search/);
  });
});

describe('readVerifiedOrganisme', () => {
  const verification = (
    overrides: Partial<OrganizationVerificationResponse>,
  ): OrganizationVerificationResponse => ({
    status: 'known_op',
    opName: 'Ville de Saumur',
    type: 'public',
    source: 'database',
    siren: '219400801',
    ...overrides,
  });

  it('retourne le SIREN vérifié', () => {
    expect(readVerifiedOrganisme(verification({}), '219400801')).toEqual([
      { siren: '219400801', nom: 'Ville de Saumur' },
    ]);
  });

  it('ignore un SIREN introuvable ou privé', () => {
    expect(
      readVerifiedOrganisme(
        verification({ status: 'not_found', opName: '' }),
        '219400801',
      ),
    ).toEqual([]);
    expect(
      readVerifiedOrganisme(
        verification({ status: 'private_entity', type: 'private' }),
        '219400801',
      ),
    ).toEqual([]);
  });

  it('rejette un organisme public sans nom', () => {
    expect(() =>
      readVerifiedOrganisme(verification({ opName: '  ' }), '219400801'),
    ).toThrow(/organismes-publics\/verify/);
  });
});
