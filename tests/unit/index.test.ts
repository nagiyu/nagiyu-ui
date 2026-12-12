// next-auth/react は ESM 配布のため、jest（ts-jest, node_modules 未変換）では
// そのまま import できない。入口の export を確かめるだけなので、空のモックで足りる。
jest.mock('next-auth/react', () => ({
  SessionProvider: jest.fn(),
  useSession: jest.fn(),
}));

import * as ui from '../../src';
import * as sessionProvider from '../../src/session-provider';
import Checkbox from '../../src/components/Checkbox';
import CheckboxImpl from '../../src/components/Checkbox/Checkbox';
import Chip from '../../src/components/Chip';
import ChipImpl from '../../src/components/Chip/Chip';
import Select from '../../src/components/Select';
import SelectImpl from '../../src/components/Select/Select';
import TextField from '../../src/components/TextField';
import TextFieldImpl from '../../src/components/TextField/TextField';
import LegalSections, { CommercialTransactionsTable } from '../../src/components/legal';
import LegalSectionsImpl from '../../src/components/legal/LegalSections';
import CommercialTransactionsTableImpl from '../../src/components/legal/CommercialTransactionsTable';

describe('@nagiyu/ui', () => {
  it.each([
    'theme',
    'tokens',
    'breakpoints',
    'Button',
    'TextField',
    'Checkbox',
    'Chip',
    'Link',
    'Select',
    'Header',
    'Footer',
    'AppLayout',
    'ServiceLayout',
    'PrivacyPolicyDialog',
    'TermsOfServiceDialog',
    'LegalSections',
    'CommercialTransactionsTable',
    'ConfirmDialog',
    'AppThemeProvider',
    'ErrorAlert',
    'LoadingState',
    'privacyPolicySections',
    'termSections',
    'commercialTransactionItems',
    'buildSignOutUrl',
    'buildRefreshUrl',
    'buildSignInUrl',
    'buildPlansUrl',
    'AccessDeniedView',
    'NotFoundView',
    'NOT_FOUND_VIEW_MESSAGES',
    'ErrorView',
    'ERROR_VIEW_MESSAGES',
    'GlobalErrorView',
  ])('%s を export する', (name) => {
    expect(ui[name as keyof typeof ui]).toBeDefined();
  });

  it('next-auth に依存する部品は barrel から export しない', () => {
    expect(ui).not.toHaveProperty('SessionProviderWrapper');
    expect(ui).not.toHaveProperty('SessionHeader');
  });
});

describe('@nagiyu/ui/session-provider', () => {
  it.each(['SessionProviderWrapper', 'SessionHeader'])('%s を export する', (name) => {
    expect(sessionProvider[name as keyof typeof sessionProvider]).toBeDefined();
  });
});

describe('部品ごとの index', () => {
  it.each([
    ['Checkbox', Checkbox, CheckboxImpl],
    ['Chip', Chip, ChipImpl],
    ['Select', Select, SelectImpl],
    ['TextField', TextField, TextFieldImpl],
    ['LegalSections', LegalSections, LegalSectionsImpl],
    ['CommercialTransactionsTable', CommercialTransactionsTable, CommercialTransactionsTableImpl],
  ])('%s の実体を export する', (_name, exported, impl) => {
    expect(exported).toBe(impl);
  });
});
