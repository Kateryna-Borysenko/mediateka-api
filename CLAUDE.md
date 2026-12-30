# mediateka-api

## Docs

- `PRD.md`: product behavior, business rules and open questions. Read it before you add or change an endpoint, a validation rule, or how statuses, ratings, completion dates or item ownership work.
- `docs/code-reference.md`: file and line for each business rule, endpoint, helper and schema. Read it when you need to find where one of them lives. Update it when you add, move or remove one.
- `docs/architecture.md`: sequence diagram of `GET /media` with an explanation of each step. Read it when you need to understand or change how a list request passes through the layers.
- `docs/openapi.yaml`: OpenAPI description of every endpoint, shown at `/api-docs`. When an endpoint changes, update its description in the same change. Restart the server to see an edit: it is read once at startup.
- `ROADMAP.md`: planned tasks in priority order. Read it when you choose the next task or start one from the list.
- `specs/`: one spec per feature: done-when behavior, edge cases, scope and open questions. Read the feature's spec before you plan, implement, test or review that feature.
- English documentation is authoritative.
  Files ending in `.uk.md` are personal Ukrainian translations.
  Do not read them unless explicitly requested.

## Reuse first

Extend these before you write a new helper or schema.

| Need                                      | Use                                                                         | Where                             |
| ----------------------------------------- | --------------------------------------------------------------------------- | --------------------------------- |
| Validate a body, query or params          | `validate({ body, query, params })`                                         | `src/middleware/validate.ts`      |
| Require a logged-in user                  | `authenticate` on the route, then `getAuthUser(res)` in the controller      | `src/middleware/authenticate.ts`  |
| Read, set or clear the session cookie     | `readSessionToken`, `setSessionCookie`, `clearSessionCookie`                | `src/middleware/authenticate.ts`  |
| Hash a session token                      | `hashToken`                                                                 | `src/helpers/hash-token.ts`       |
| Compute `status`, `rating`, `completedAt` | `applyCompletionRule(current, changes, now)`; `current` is `null` on create | `src/media/completion-rule.ts`    |
| Shape a media item for a response         | `mediaSelect` (private to the service)                                      | `src/media/media.service.ts`      |
| Return an error                           | Throw `createError(status, message)`, or a `ZodError` for a 400 on a field  | `src/middleware/error-handler.ts` |
| Read an environment variable in `src/`    | `env`                                                                       | `src/config/env.ts`               |

Schemas:

- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema` (type and status filters, sorting and pagination), `mediaIdParamsSchema`. Title rules are in `titleSchema`, which is private: export it when another file needs it.
- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`. Email rules are in the private `emailSchema`.
- Take input types from the schemas with `z.infer`, as both files do.

## Checks

Run all of these after a change:

```sh
npm run lint
npm run typecheck
npm run format:check
```

## Pitfalls

- **Validated input:** `validate` puts the parsed query and params in `res.locals.query` and `res.locals.params`. `req.query` and `req.params` stay raw strings. Only `req.body` is replaced with the parsed value.
- **Unknown query parameters:** `listMediaQuerySchema` drops them silently, while body schemas reject unknown fields. A new filter has no effect until you add it to the schema, to the `list` controller and to the service.
- **Completion rule:** the database does not enforce it, nor the title and rating limits. Pass every write of `status`, `rating` or `completedAt` through `applyCompletionRule`.
- **Ownership:** put `userId` in the `where` of every media query. Another user's item must look missing (404).
- **New item fields:** a column added to `MediaItem` reaches responses only after you add it to `mediaSelect`.
- **TypeScript runs directly in Node, without a build:** use `.ts` extensions in relative imports, `import type` for types, and only erasable syntax (union types or `as const` objects in place of `enum`).
- **Prisma client:** import it from `generated/prisma/client.ts`, not `@prisma/client`. The folder is generated and gitignored, so change `prisma/schema.prisma` and regenerate.
- **Data loss:** `npm run db:reset` deletes everything in `dev.db`. The Vitest global setup deletes and recreates `test.db`.

## Git Workflow

- Always work directly on the `main` branch.
- Commit and push changes to `main` when explicitly requested.
- Do not create new branches or pull requests unless explicitly requested.
- Never force-push or rewrite Git history.
