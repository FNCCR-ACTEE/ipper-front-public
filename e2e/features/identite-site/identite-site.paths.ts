import * as path from 'path';

export const TEST_DATA_PATH = path.resolve(__dirname, '.test-data.json');

export interface IdentiteSiteTestData {
  siteId: string;
  siteVerifieId: string;
  siteEditionId: string;
}
