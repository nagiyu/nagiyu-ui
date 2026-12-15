---
sources:
  - src/components/error/ErrorAlert.tsx
sources_hash: 33784eb748d2071cd1cc9f9db2e6bb7e80ec3b5da434edc12828e3b8e6ed841f
---

# ErrorAlert

エラーを知らせるアラート。文字列・`Error`・[APIError](https://github.com/nagiyu/nagiyu-common/blob/develop/docs/api-client.md) のどれからでも表示を組み立て、再試行のボタンを添えられる。MUI の `Alert` で描く。`@nagiyu/ui` から `ErrorAlert` を import する。

## 使い方

```tsx
<ErrorAlert error={error} title="取得に失敗しました" onRetry={reload} />
```

| Props | 型 | 既定値 | 内容 |
|---|---|---|---|
| `message` | string | なし | メッセージ。`error` より優先する |
| `error` | string / `Error` / `APIError` / null / undefined | なし | エラー |
| `title` | string | なし | タイトル |
| `details` | string[] | なし | 詳細の箇条書き。`APIError` の詳細より優先する |
| `onRetry` | `() => void` | なし | 指定すると再試行のボタンを出す |
| `retryLabel` | string | `再試行` | 再試行ボタンの表示名 |
| `onClose` | `() => void` | なし | 指定すると閉じるボタン (✕) を出す |
| `severity` | `error` / `warning` / `info` | `error` | 重大度 |

## 振る舞い

### 表示するメッセージ

| 入力 | メッセージ | 詳細 | 再試行 |
|---|---|---|---|
| `message` がある | `message` (`error` は見ない) | `details` | できる |
| `error` が文字列 | その文字列 | `details` | できる |
| `error` が `APIError` | `errorInfo.message`、なければ `error.message`、それもなければ `エラーが発生しました` | `details` があればそれ、なければ `errorInfo.details` | `errorInfo.shouldRetry` が `false` でなければできる |
| `error` が `Error` | `error.message`、なければ `エラーが発生しました` | `details` | できる |
| どちらもない | 何も描かない | | |

- 詳細が空でなければ、メッセージの下に箇条書きで出す
- 再試行のボタンは、`onRetry` があり、かつ再試行できるときだけ、アラートの下の中央に出す
- 空白の無い長い文言 (パスや URL など) も、どこでも折り返して、アラートの幅に収める (`overflow-wrap: anywhere`)
- `role="alert"` と `aria-live="assertive"` を付け、出た時点で読み上げさせる
- 部品は `sx` を受け取らない。`Alert` には下の余白 (`mb: 2`) が当たっているので、配置と、それ以外の余白は呼び出し側の親要素で決める
