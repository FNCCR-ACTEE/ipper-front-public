import { User, LoginResponse } from './authentication.models';
import { OP } from '../op/op.models';

export const MOCK_USER: User = {
  prenom: 'Test',
  nom: 'Test',
  email: 'test@test.fr',
  proconnectSiret: '23750007900312',
  id: '1',
  isActive: true,
  isPending: false,
  created_at: 'test',
  roles: [
    {
      userId: '4fdb8210-cc95-4bc7-881a-726d249d48c6',
      opId: null,
      role: 'ipper_admin',
      opDetail: null,
    },
    {
      userId: '4fdb8210-cc95-4bc7-881a-726d249d48c6',
      opId: '30697',
      role: 'admin',
      opDetail: {
        nom: 'test',
        id: '1',
      } as OP,
    },
    {
      userId: '4fdb8210-cc95-4bc7-881a-726d249d48c6',
      opId: '30701',
      role: 'admin',
      opDetail: {
        nom: 'test 2',
        id: '2',
      } as OP,
    },
    {
      userId: '4fdb8210-cc95-4bc7-881a-726d249d48c6',
      opId: '46154',
      role: 'admin',
      opDetail: {
        nom: 'test 3',
        id: '3',
      } as OP,
    },
    {
      userId: '4fdb8210-cc95-4bc7-881a-726d249d48c6',
      opId: '55346',
      role: 'admin',
      opDetail: {
        nom: 'test 4',
        id: '4',
      } as OP,
    },
  ],
};

export const MOCK_LOGIN_RESPONSE: LoginResponse = {
  accessToken: 'test',
  refreshToken: 'test-refresh-token',
  idTokenProconnect: '1',
  expiresIn: 1,
  user: MOCK_USER,
};
