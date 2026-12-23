import * as path from 'path';

export const TEST_DATA_PATH = path.resolve(__dirname, '.test-data.json');

export interface CreationSiteEntry {
  siteId: string;
  siteName: string;
}

export interface CreationSiteTestData {
  sites: CreationSiteEntry[];
}
