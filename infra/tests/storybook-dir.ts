import * as fs from 'fs';
import * as path from 'path';

/**
 * BucketDeployment は Source.asset() のパスが存在しないと synth で失敗するため、
 * テストの間だけ、無ければ空の storybook-static を作る。実物があるときは触らない
 */
const STORYBOOK_STATIC_DIR = path.join(__dirname, '../../storybook-static');

export function useStorybookStaticDir(): void {
  let created = false;

  beforeAll(() => {
    if (!fs.existsSync(STORYBOOK_STATIC_DIR)) {
      fs.mkdirSync(STORYBOOK_STATIC_DIR, { recursive: true });
      created = true;
    }
  });

  afterAll(() => {
    if (created) {
      fs.rmdirSync(STORYBOOK_STATIC_DIR);
    }
  });
}
