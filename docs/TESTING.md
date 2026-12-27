# Verification

Use Node 26.15.1 and Yarn 4.18.1. Run from the repository root.

- yarn install --immutable
- yarn check (strict TypeScript, source ESLint and repository formatting)
- yarn test (build plus Node tests, including a temporary loopback SSH listener)
- yarn companion-module-check
- yarn package
- TEST_PACKAGE=1 node --test tests/module.test.mjs

controller.test.mjs uses fake time and independent mock clients. protocol.test.mjs covers parsing and framing. ssh.test.mjs exercises real local SSH with synthetic PTP responses. module.test.mjs runs the host wrapper with a test context. No test accesses camera hardware. Follow [hardware acceptance](HARDWARE-TEST.md) separately.

The official builder creates a prerelease .tgz. CI uploads it with SHA256SUMS and the changelog. Matching vX.Y.Z-alpha.N and beta tags can create GitHub prereleases. Stable releases are deliberately disabled pending hardware review.
