# Contributing to AidFlow

AidFlow is a Stellar testnet donation and aid-distribution platform. It is not production-ready. Do not use real donations, mainnet funds, wallet secret keys, or beneficiary personal data in development or tests.

## Setup

Requirements: Node.js 20.9+, npm, MongoDB. Rust and Stellar CLI 28.1.0+ for contract work.

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI`, `STELLAR_NETWORK=testnet`, and `STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org`.
3. Set separate `AIDFLOW_CAMPAIGN_ADMIN_TOKEN` and `AIDFLOW_REVIEW_TOKEN` values, each at least 32 random characters, server-side only.
4. `npm install`
5. `npm run dev`, then check `http://localhost:3000/api/health`.

See `docs/DEVELOPMENT.md` for the API workflow and `docs/SECURITY.md` before touching auth, payments, distributions, or the Soroban contract.

## Claiming work

- Comment on an open issue before starting so work is not duplicated.
- Keep changes focused on one issue. Note out-of-scope findings in a new issue instead of expanding the PR.
- For security-sensitive bugs, do not open a public issue with exploit details. Use GitHub private security advisory reporting.

## Checks

Run before opening a PR:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Contract changes also need:

```bash
cargo fmt --manifest-path contract/Cargo.toml --all -- --check
cargo clippy --manifest-path contract/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path contract/Cargo.toml
```

## Pull requests

- Branch from `main`, use a clear title, link the issue.
- Describe what changed, why, and how you tested it.
- Add or update tests for behaviour changes, especially payment verification, privacy of public responses, auth, and distribution review.
- Never commit secrets, `.env.local`, production connection strings, or personal data.
- Public contribution and distribution responses must not expose donor public keys, evidence references, or review notes.

## Licence

By contributing, you agree your contributions are licensed under Apache-2.0, the licence in `LICENSE`.
