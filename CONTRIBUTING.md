# Contributing

## Branches

| Branch | Purpose | Updated by |
| --- | --- | --- |
| `main` | Stable code. Every task branch starts here | Pull request from a task branch, after it was tested on staging |
| `development` | Staging server, where tasks are tested together | Pull request from a task branch |
| `<type>/<task>` | One task | Commits |

```mermaid
gitGraph
  commit id: "foundation"
  branch development
  checkout main
  branch feature/auth-api
  commit id: "auth work"
  checkout development
  merge feature/auth-api id: "test on staging"
  checkout main
  merge feature/auth-api id: "release"
```

1. Create the task branch from an up-to-date `main`.
2. Open a pull request into `development` and test the task on staging.
3. When it works, open a pull request from the same branch into `main`.
4. Delete the task branch after it is merged into `main`.

Nobody commits directly to `main`, and `development` is never merged into a task branch, because that would bring in unfinished work from other tasks. A task that depends on another one starts after that one has reached `main`.

| Prefix | Use | Example |
| --- | --- | --- |
| `feature/` | New functionality | `feature/auth-api` |
| `fix/` | Bug fix | `fix/login-redirect` |
| `docs/` | Documentation only | `docs/api-examples` |
| `chore/` | Tooling and dependencies | `chore/upgrade-eslint` |
| `hotfix/` | Urgent production fix | `hotfix/session-cookie` |

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): what the change does`.

```text
feat(auth): add refresh token rotation
fix(billing): ignore repeated webhook events
test(audits): cover score calculation
```

Types: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`.

## Before opening a pull request

1. Run `yarn verify` in the main folder, and `yarn e2e` if a page, a form or the sign-in changed.
2. Update the documentation if behaviour changed.
3. Describe what changed, why, and how it was tested.
