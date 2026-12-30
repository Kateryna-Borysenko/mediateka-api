# Code reference

A map of the codebase. Line numbers go stale when code changes: if a line does not match, search for the name in the linked file.

## Business Rules

| Rule                                                                               | File                                                            | Line                                      |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------- |
| An email belongs to one account only                                               | [prisma/schema.prisma](../prisma/schema.prisma)                 | [26](../prisma/schema.prisma#L26)         |
| Registering a taken email returns 409                                              | [src/auth/auth.service.ts](../src/auth/auth.service.ts)         | [52](../src/auth/auth.service.ts#L52)     |
| Email letter case does not matter                                                  | [src/auth/auth.schema.ts](../src/auth/auth.schema.ts)           | [3](../src/auth/auth.schema.ts#L3)        |
| A password has at least 8 characters                                               | [src/auth/auth.schema.ts](../src/auth/auth.schema.ts)           | [7](../src/auth/auth.schema.ts#L7)        |
| Registration also logs the user in                                                 | [src/auth/auth.controller.ts](../src/auth/auth.controller.ts)   | [16](../src/auth/auth.controller.ts#L16)  |
| A session lasts 7 days                                                             | [src/auth/auth.service.ts](../src/auth/auth.service.ts)         | [9](../src/auth/auth.service.ts#L9)       |
| An expired session is rejected and deleted; use does not extend a session          | [src/auth/auth.service.ts](../src/auth/auth.service.ts)         | [91](../src/auth/auth.service.ts#L91)     |
| A user can have several sessions                                                   | [prisma/schema.prisma](../prisma/schema.prisma)                 | [29](../prisma/schema.prisma#L29)         |
| Logging out ends only the current session                                          | [src/auth/auth.service.ts](../src/auth/auth.service.ts)         | [74](../src/auth/auth.service.ts#L74)     |
| Only logged-in users can use the media list                                        | [src/media/media.router.ts](../src/media/media.router.ts)       | [14](../src/media/media.router.ts#L14)    |
| The list contains only the user's own items                                        | [src/media/media.service.ts](../src/media/media.service.ts)     | [45](../src/media/media.service.ts#L45)   |
| Another user's item returns 404 on read                                            | [src/media/media.service.ts](../src/media/media.service.ts)     | [70](../src/media/media.service.ts#L70)   |
| Another user's item returns 404 on update                                          | [src/media/media.service.ts](../src/media/media.service.ts)     | [102](../src/media/media.service.ts#L102) |
| Another user's item returns 404 on delete                                          | [src/media/media.service.ts](../src/media/media.service.ts)     | [123](../src/media/media.service.ts#L123) |
| A title has 1 to 100 characters after trimming                                     | [src/media/media.schema.ts](../src/media/media.schema.ts)       | [7](../src/media/media.schema.ts#L7)      |
| An item type is `book`, `movie`, `series` or `game`                                | [prisma/schema.prisma](../prisma/schema.prisma)                 | [11](../prisma/schema.prisma#L11)         |
| An item status is `planned`, `in_progress` or `completed`                          | [prisma/schema.prisma](../prisma/schema.prisma)                 | [18](../prisma/schema.prisma#L18)         |
| A new item is `planned` by default                                                 | [src/media/media.schema.ts](../src/media/media.schema.ts)       | [14](../src/media/media.schema.ts#L14)    |
| An item can move from any status to any other (no transition check)                | [src/media/completion-rule.ts](../src/media/completion-rule.ts) | [20](../src/media/completion-rule.ts#L20) |
| Duplicate titles are allowed (the model has no unique constraint on them)          | [prisma/schema.prisma](../prisma/schema.prisma)                 | [42](../prisma/schema.prisma#L42)         |
| Deletion is permanent                                                              | [src/media/media.service.ts](../src/media/media.service.ts)     | [122](../src/media/media.service.ts#L122) |
| A rating is a whole number from 1 to 5                                             | [src/media/media.schema.ts](../src/media/media.schema.ts)       | [9](../src/media/media.schema.ts#L9)      |
| Only a completed item can have a rating                                            | [src/media/completion-rule.ts](../src/media/completion-rule.ts) | [23](../src/media/completion-rule.ts#L23) |
| Leaving `completed` erases the rating and the completion date                      | [src/media/completion-rule.ts](../src/media/completion-rule.ts) | [32](../src/media/completion-rule.ts#L32) |
| The completion date does not change while the item stays completed                 | [src/media/completion-rule.ts](../src/media/completion-rule.ts) | [39](../src/media/completion-rule.ts#L39) |
| The system sets the completion date when an item becomes completed                 | [src/media/completion-rule.ts](../src/media/completion-rule.ts) | [43](../src/media/completion-rule.ts#L43) |
| Newest items come first by default                                                 | [src/media/media.service.ts](../src/media/media.service.ts)     | [36](../src/media/media.service.ts#L36)   |
| Sorting by rating: highest first by default, unrated items last, then newest first | [src/media/media.service.ts](../src/media/media.service.ts)     | [50](../src/media/media.service.ts#L50)   |
| The type and status filters work together; the totals count only matching items    | [src/media/media.service.ts](../src/media/media.service.ts)     | [45](../src/media/media.service.ts#L45)   |
| The type filter accepts only one type                                              | [src/media/media.schema.ts](../src/media/media.schema.ts)       | [34](../src/media/media.schema.ts#L34)    |
| `order` is allowed only together with `sort`                                       | [src/media/media.schema.ts](../src/media/media.schema.ts)       | [45](../src/media/media.schema.ts#L45)    |
| A page has 20 items by default and 100 at most                                     | [src/media/media.schema.ts](../src/media/media.schema.ts)       | [43](../src/media/media.schema.ts#L43)    |

## API Endpoints

The routers are mounted in [src/app.ts](../src/app.ts#L30). Authorization means a valid `session` cookie. The Swagger UI page at `/api-docs` needs no authorization. It is served by [src/api-docs/api-docs.router.ts](../src/api-docs/api-docs.router.ts) from [openapi.yaml](openapi.yaml).

| Method | URL              | Purpose                                                                              | Authorization | File                                                      | Line                                   |
| ------ | ---------------- | ------------------------------------------------------------------------------------ | ------------- | --------------------------------------------------------- | -------------------------------------- |
| POST   | `/auth/register` | Create an account and start a session                                                | No            | [src/auth/auth.router.ts](../src/auth/auth.router.ts)     | [9](../src/auth/auth.router.ts#L9)     |
| POST   | `/auth/login`    | Start a session                                                                      | No            | [src/auth/auth.router.ts](../src/auth/auth.router.ts)     | [10](../src/auth/auth.router.ts#L10)   |
| POST   | `/auth/logout`   | End the current session, if there is one                                             | No            | [src/auth/auth.router.ts](../src/auth/auth.router.ts)     | [11](../src/auth/auth.router.ts#L11)   |
| GET    | `/auth/me`       | Get the current user                                                                 | Yes           | [src/auth/auth.router.ts](../src/auth/auth.router.ts)     | [12](../src/auth/auth.router.ts#L12)   |
| GET    | `/media`         | List the user's items; optional `type`, `status`, `sort`, `order`, `page`, `perPage` | Yes           | [src/media/media.router.ts](../src/media/media.router.ts) | [16](../src/media/media.router.ts#L16) |
| POST   | `/media`         | Add an item                                                                          | Yes           | [src/media/media.router.ts](../src/media/media.router.ts) | [17](../src/media/media.router.ts#L17) |
| GET    | `/media/:id`     | Get one item                                                                         | Yes           | [src/media/media.router.ts](../src/media/media.router.ts) | [18](../src/media/media.router.ts#L18) |
| PATCH  | `/media/:id`     | Change the title, type, status or rating of an item                                  | Yes           | [src/media/media.router.ts](../src/media/media.router.ts) | [19](../src/media/media.router.ts#L19) |
| DELETE | `/media/:id`     | Delete an item                                                                       | Yes           | [src/media/media.router.ts](../src/media/media.router.ts) | [24](../src/media/media.router.ts#L24) |

## Helpers & Validation

### Helpers

| Name                     | Purpose                                                       | File                                                                  | Line                                         |
| ------------------------ | ------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| `validate`               | Middleware: parse the body, query and params with Zod schemas | [src/middleware/validate.ts](../src/middleware/validate.ts)           | [10](../src/middleware/validate.ts#L10)      |
| `authenticate`           | Middleware: require a valid session, otherwise 401            | [src/middleware/authenticate.ts](../src/middleware/authenticate.ts)   | [35](../src/middleware/authenticate.ts#L35)  |
| `getAuthUser`            | Get the current user after `authenticate`                     | [src/middleware/authenticate.ts](../src/middleware/authenticate.ts)   | [49](../src/middleware/authenticate.ts#L49)  |
| `readSessionToken`       | Read the session token from the cookie                        | [src/middleware/authenticate.ts](../src/middleware/authenticate.ts)   | [19](../src/middleware/authenticate.ts#L19)  |
| `setSessionCookie`       | Set the session cookie                                        | [src/middleware/authenticate.ts](../src/middleware/authenticate.ts)   | [24](../src/middleware/authenticate.ts#L24)  |
| `clearSessionCookie`     | Clear the session cookie                                      | [src/middleware/authenticate.ts](../src/middleware/authenticate.ts)   | [31](../src/middleware/authenticate.ts#L31)  |
| `findUserBySessionToken` | Find the user of a valid session                              | [src/auth/auth.service.ts](../src/auth/auth.service.ts)               | [77](../src/auth/auth.service.ts#L77)        |
| `hashToken`              | Hash a session token with SHA-256                             | [src/helpers/hash-token.ts](../src/helpers/hash-token.ts)             | [3](../src/helpers/hash-token.ts#L3)         |
| `applyCompletionRule`    | Compute the status, rating and completion date of an item     | [src/media/completion-rule.ts](../src/media/completion-rule.ts)       | [15](../src/media/completion-rule.ts#L15)    |
| `mediaSelect`            | Item fields returned in responses (private to the file)       | [src/media/media.service.ts](../src/media/media.service.ts)           | [13](../src/media/media.service.ts#L13)      |
| `errorHandler`           | Middleware: turn errors into JSON responses                   | [src/middleware/error-handler.ts](../src/middleware/error-handler.ts) | [41](../src/middleware/error-handler.ts#L41) |
| `notFound`               | Middleware: return 404 for unknown routes                     | [src/middleware/not-found.ts](../src/middleware/not-found.ts)         | [3](../src/middleware/not-found.ts#L3)       |
| `env`                    | Validated environment variables                               | [src/config/env.ts](../src/config/env.ts)                             | [25](../src/config/env.ts#L25)               |

### Validation schemas

| Name                   | Purpose                                                   | File                                                      | Line                                   |
| ---------------------- | --------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------- |
| `emailSchema`          | Valid email, converted to lowercase (private to the file) | [src/auth/auth.schema.ts](../src/auth/auth.schema.ts)     | [3](../src/auth/auth.schema.ts#L3)     |
| `registerSchema`       | Registration body                                         | [src/auth/auth.schema.ts](../src/auth/auth.schema.ts)     | [5](../src/auth/auth.schema.ts#L5)     |
| `loginSchema`          | Login body                                                | [src/auth/auth.schema.ts](../src/auth/auth.schema.ts)     | [10](../src/auth/auth.schema.ts#L10)   |
| `mediaTypeSchema`      | Item type                                                 | [src/media/media.schema.ts](../src/media/media.schema.ts) | [4](../src/media/media.schema.ts#L4)   |
| `mediaStatusSchema`    | Item status                                               | [src/media/media.schema.ts](../src/media/media.schema.ts) | [5](../src/media/media.schema.ts#L5)   |
| `titleSchema`          | Item title (private to the file)                          | [src/media/media.schema.ts](../src/media/media.schema.ts) | [7](../src/media/media.schema.ts#L7)   |
| `ratingSchema`         | Item rating                                               | [src/media/media.schema.ts](../src/media/media.schema.ts) | [9](../src/media/media.schema.ts#L9)   |
| `createMediaSchema`    | Body for a new item                                       | [src/media/media.schema.ts](../src/media/media.schema.ts) | [11](../src/media/media.schema.ts#L11) |
| `updateMediaSchema`    | Body for an item update; at least one field               | [src/media/media.schema.ts](../src/media/media.schema.ts) | [18](../src/media/media.schema.ts#L18) |
| `listMediaQuerySchema` | Type and status filters, sorting and pagination query     | [src/media/media.schema.ts](../src/media/media.schema.ts) | [31](../src/media/media.schema.ts#L31) |
| `mediaIdParamsSchema`  | Item `id` in the URL                                      | [src/media/media.schema.ts](../src/media/media.schema.ts) | [52](../src/media/media.schema.ts#L52) |
| `envSchema`            | Environment variables (private to the file)               | [src/config/env.ts](../src/config/env.ts)                 | [3](../src/config/env.ts#L3)           |
