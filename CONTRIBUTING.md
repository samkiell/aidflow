# Contributing to AidFlow

AidFlow is a transparent donation and aid-distribution platform on Stellar,
with Horizon payment verification and a Soroban campaign-custody contract.
Live demo: https://aidflow-stellar.vercel.app

## Setup

1. Copy `.env.example` to `.env.local` and fill the required values.
2. Install dependencies with `npm ci`.
3. Run `npm run dev` and open http://localhost:3000.

## Checks before opening a PR

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

For contract changes also run:

```bash
cargo fmt --manifest-path contract/Cargo.toml --all -- --check
cargo clippy --manifest-path contract/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path contract/Cargo.toml
```

## Pull requests

- Keep PRs small and scoped to one issue.
- Link the issue you are fixing and describe how you tested the change.
- Do not commit secrets, wallet keys, or beneficiary personal data.
- Keep the app on Stellar testnet until production controls are reviewed.

## Issues

Well-scoped issues carry acceptance criteria and labels for area and
difficulty. Comment on an issue before starting work so effort is not
duplicated. Maintainer reviews contributor PRs during active waves.
