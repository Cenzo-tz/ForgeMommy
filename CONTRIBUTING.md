# Contributing to ForgeMommy 🎀

Thanks for helping mommy raise more servers.

## Setup

```bash
git clone https://github.com/Cenzo-tz/ForgeMommy.git
cd ForgeMommy
npm install
npm test
```

Node.js >= 18 required. `npm test` builds the TypeScript sources into
`dist/` and runs the test suite — it must pass before and after your change.

## Guidelines

- Keep the meme tone in user-facing lines, but keep code and docs clear.
- New voice functions go in `src/native/` as `NativeFunction` files, with
  lines per personality mode in `src/lines.ts`. No contractions in spoken
  lines — the Japanese voice drops them ("Who is", not "Who's").
- Names must speak correctly for **any** custom name, not just examples:
  pronunciation resolution lives in `src/pronounce.ts` / `src/katakana.ts`.
- Add or update tests in `test/` for behaviour changes.
- Never commit tokens, `.env` files, or personal server/user IDs.

## Pull requests

Small, focused PRs with a clear description of what mommy learned to do.
By contributing you agree your work is licensed under the MIT license.
