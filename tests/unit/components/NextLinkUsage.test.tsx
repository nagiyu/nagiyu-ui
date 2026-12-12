import * as React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Header from '../../../src/components/layout/Header';
import type { NavigationItem } from '../../../src/components/layout/Header';
import NotFoundView, {
  NOT_FOUND_VIEW_MESSAGES,
} from '../../../src/components/feedback/NotFoundView';

// クライアント側の遷移は Next.js のルーターが要り、jsdom では起こせない。
// リンクが next/link を通って描かれることを、印を付けた差し替えで確かめる
jest.mock('next/link', () => {
  const NextLinkMock = React.forwardRef<HTMLAnchorElement, React.ComponentProps<'a'>>(
    function NextLinkMock(props, ref) {
      return <a ref={ref} data-next-link="" {...props} />;
    }
  );
  return { __esModule: true, default: NextLinkMock };
});

jest.mock('next/navigation', () => ({
  usePathname: () => null,
}));

const navigationItems: NavigationItem[] = [
  { label: 'ツール', href: '/tools' },
  {
    label: '管理',
    href: '#',
    children: [{ label: 'ユーザー', href: '/admin/users' }],
  },
];

describe('next/link でのリンクの描画', () => {
  it('Header のタイトルは next/link で描く', () => {
    render(<Header title="Tools" href="/home" />);

    const title = screen.getByRole('link', { name: 'Tools - Navigate to homepage' });
    expect(title).toHaveAttribute('data-next-link');
    expect(title).toHaveAttribute('href', '/home');
  });

  it('Header の横並びの項目と、ドロップダウンの子は next/link で描く', async () => {
    const user = userEvent.setup();
    render(<Header navigationItems={navigationItems} />);

    const item = screen.getAllByRole('link', { name: 'ツール' })[0];
    expect(item).toHaveAttribute('data-next-link');
    expect(item).toHaveAttribute('href', '/tools');

    await user.click(screen.getByRole('button', { name: '管理 メニュー' }));
    const child = screen.getByRole('menuitem', { name: 'ユーザー' });
    expect(child).toHaveAttribute('data-next-link');
    expect(child).toHaveAttribute('href', '/admin/users');
  });

  it('Header のドロワーの項目と、その子は next/link で描く', async () => {
    const user = userEvent.setup();
    render(<Header navigationItems={navigationItems} />);

    await user.click(screen.getByLabelText('メニューを開く'));
    const drawer = screen.getByRole('navigation', { name: 'ナビゲーションメニュー' });

    const item = within(drawer).getByRole('link', { name: 'ツール' });
    expect(item).toHaveAttribute('data-next-link');
    expect(item).toHaveAttribute('href', '/tools');

    await user.click(within(drawer).getByRole('button', { name: '管理' }));
    const child = within(drawer).getByRole('link', { name: 'ユーザー' });
    expect(child).toHaveAttribute('data-next-link');
    expect(child).toHaveAttribute('href', '/admin/users');
  });

  it('NotFoundView の「トップページへ戻る」は next/link で描く', () => {
    render(<NotFoundView homeHref="/articles" />);

    const link = screen.getByRole('link', { name: NOT_FOUND_VIEW_MESSAGES.HOME_BUTTON });
    expect(link).toHaveAttribute('data-next-link');
    expect(link).toHaveAttribute('href', '/articles');
  });
});
