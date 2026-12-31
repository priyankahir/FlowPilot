# Contributing

## Branches

| Branch | Purpose | Updated by |
| --- | --- | --- |
| `main` | Stable, released code | Pull request from `development` when a phase is complete |
| `development` | Integration branch for the staging server | Pull requests from task branches |
| `<type>/<task>` | One task | Commits |

```mermaid
gitGraph
  commit id: "foundation"
  branch development
  checkout development
  branch feature/auth-api
  commit id: "auth work"
  checkout development
  merge feature/auth-api
  checkout main
  merge development
```

Task branches start from `development` and are deleted after merging. Nobody commits directly to `main`.

| Prefix | Use | Example |
| --- | --- | --- |
| `feature/` | New functionality | `feature/auth-api` |
| `fix/` | Bug fix | `fix/login-redirect` |
| `docs/` | Documentation only | `docs/api-examples` |
| `chore/` | Tooling and dependencies | `chore/upgrade-eslint` |
| `hotfix/` | Urgent fix, branched from `main` and merged into both `main` and `development` | `hotfix/session-cookie` |

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): what the change does`.

```text
feat(auth): add refresh token rotation
fix(billing): ignore repeated webhook events
test(audits): cover score calculation
```

Types: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`.

## Before opening a pull request

1. Run `yarn verify` in each application you changed.
2. Update the documentation if behaviour changed.
3. Describe what changed, why, and how it was tested.
