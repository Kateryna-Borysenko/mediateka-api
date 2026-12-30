# Architecture

## Listing media items

How the API handles `GET /media`. Line numbers go stale when code changes: if a line does not match, search for the name in the linked file.

```mermaid
sequenceDiagram
    autonumber
    participant Client as HTTP client
    participant Routes as API routes
    participant MW as Auth and validation middleware
    participant Controller as Media controller
    participant Service as Media service
    participant Prisma
    participant DB as SQLite database

    Client->>Routes: GET /media with optional type, status, sort, order, page, perPage
    Routes->>MW: authenticate, then validate

    opt Session cookie is present
        MW->>Prisma: session.findUnique by token hash
        Prisma->>DB: Read the session and its user
        DB-->>Prisma: Session data or nothing
        Prisma-->>MW: Session with user, or null
        opt Session has expired
            MW->>Prisma: session.deleteMany by session id
            Prisma->>DB: Delete the session
            DB-->>Prisma: Done
            Prisma-->>MW: Deleted count
        end
    end

    break No valid session
        MW-->>Client: 401 Unauthorized
    end
    MW->>MW: Save the user in res.locals.user
    MW->>MW: Parse the query with listMediaQuerySchema
    break Query is invalid
        MW-->>Client: 400 with message and errors
    end
    MW->>MW: Save the parsed query in res.locals.query

    MW->>Controller: list(req, res)
    Controller->>Controller: Read the user and the parsed query
    Controller->>Service: list(user.id, type, status, sort, order, page, perPage)

    par Page of items
        Service->>Prisma: mediaItem.findMany
        Prisma->>DB: Read one page of the user's items
        DB-->>Prisma: Rows
        Prisma-->>Service: items
    and Total count
        Service->>Prisma: mediaItem.count
        Prisma->>DB: Count the user's matching items
        DB-->>Prisma: Number
        Prisma-->>Service: totalItems
    end

    Service->>Service: Compute totalPages
    Service-->>Controller: items, page, perPage, totalItems, totalPages
    Controller-->>Client: 200 with the page as JSON
```

### Steps

The numbers match the arrows in the diagram.

| Step  | What happens                                                                                                                                                                                                                                                                                                                                                | Source                                                                                                                                                                                                                   |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | The client requests the list. `type`, `status`, `sort`, `order`, `page` and `perPage` are optional. The app sends `/media` requests to the media router.                                                                                                                                                                                                    | [src/app.ts:31](../src/app.ts#L31)                                                                                                                                                                                       |
| 2     | The router runs `authenticate` for every media route. For `GET /` it then runs `validate` and the controller.                                                                                                                                                                                                                                               | [src/media/media.router.ts:14](../src/media/media.router.ts#L14), [16](../src/media/media.router.ts#L16)                                                                                                                 |
| 3     | `authenticate` reads the `session` cookie. If it is present, the token is hashed with SHA-256 and the session is looked up by that hash. Without a cookie, there is no lookup and the flow goes to step 11.                                                                                                                                                 | [src/middleware/authenticate.ts:40-41](../src/middleware/authenticate.ts#L40-L41), [src/auth/auth.service.ts:80-87](../src/auth/auth.service.ts#L80-L87), [src/helpers/hash-token.ts:3](../src/helpers/hash-token.ts#L3) |
| 4-6   | Prisma reads the session and its user from the database. It returns `null` if no session has this hash.                                                                                                                                                                                                                                                     | [src/auth/auth.service.ts:80-90](../src/auth/auth.service.ts#L80-L90), [prisma/schema.prisma:33](../prisma/schema.prisma#L33)                                                                                            |
| 7-10  | If the session has expired, it is deleted and treated as missing.                                                                                                                                                                                                                                                                                           | [src/auth/auth.service.ts:91-94](../src/auth/auth.service.ts#L91-L94)                                                                                                                                                    |
| 11    | If there is no valid session, `authenticate` throws a 401 error and the request ends.                                                                                                                                                                                                                                                                       | [src/middleware/authenticate.ts:42-44](../src/middleware/authenticate.ts#L42-L44)                                                                                                                                        |
| 12    | Otherwise the user (`id` and `email`) is saved in `res.locals.user`.                                                                                                                                                                                                                                                                                        | [src/middleware/authenticate.ts:45-46](../src/middleware/authenticate.ts#L45-L46)                                                                                                                                        |
| 13    | `validate` parses the query. `type` must be one known type, `status` must be a known status, `sort` can only be `rating`, `order` is `asc` or `desc` and needs `sort`, `page` is at least 1 (default 1), and `perPage` is from 1 to 100 (default 20). Unknown parameters are dropped.                                                                       | [src/middleware/validate.ts:15-16](../src/middleware/validate.ts#L15-L16), [src/media/media.schema.ts:31-50](../src/media/media.schema.ts#L31-L50)                                                                       |
| 14    | If the query is invalid, `parse` throws a `ZodError`. The client gets a 400 response with `message` and `errors` by field, and the request ends.                                                                                                                                                                                                            | [src/middleware/error-handler.ts:52-55](../src/middleware/error-handler.ts#L52-L55)                                                                                                                                      |
| 15    | The parsed query is saved in `res.locals.query`. `req.query` keeps the raw strings.                                                                                                                                                                                                                                                                         | [src/middleware/validate.ts:16](../src/middleware/validate.ts#L16)                                                                                                                                                       |
| 16    | `validate` calls `next()`, and Express runs the `list` controller.                                                                                                                                                                                                                                                                                          | [src/middleware/validate.ts:21](../src/middleware/validate.ts#L21), [src/media/media.router.ts:16](../src/media/media.router.ts#L16)                                                                                     |
| 17    | The controller gets the user with `getAuthUser` and takes the parsed query from `res.locals`.                                                                                                                                                                                                                                                               | [src/media/media.controller.ts:18-19](../src/media/media.controller.ts#L18-L19)                                                                                                                                          |
| 18    | The controller calls the service with the user's `id` and the query values.                                                                                                                                                                                                                                                                                 | [src/media/media.controller.ts:20-29](../src/media/media.controller.ts#L20-L29)                                                                                                                                          |
| 19-22 | The service requests one page of items. It filters by `userId` and, if given, by `type` and `status`. Newest items come first, and `id` breaks ties. With `sort=rating`, the rating comes before this order: `desc` unless `order` says otherwise, with unrated items last. Only the `mediaSelect` fields are returned, so `userId` is not in the response. | [src/media/media.service.ts:45-56](../src/media/media.service.ts#L45-L56), [36-39](../src/media/media.service.ts#L36-L39), [13-22](../src/media/media.service.ts#L13-L22)                                                |
| 23-26 | The service counts all items that match the same filter. `Promise.all` starts this query together with the page query. They do not share a transaction.                                                                                                                                                                                                     | [src/media/media.service.ts:46](../src/media/media.service.ts#L46), [57](../src/media/media.service.ts#L57)                                                                                                              |
| 27    | The service computes `totalPages`: `totalItems / perPage`, rounded up. It is 0 for an empty list.                                                                                                                                                                                                                                                           | [src/media/media.service.ts:64](../src/media/media.service.ts#L64)                                                                                                                                                       |
| 28    | The service returns the items and the pagination data.                                                                                                                                                                                                                                                                                                      | [src/media/media.service.ts:59-65](../src/media/media.service.ts#L59-L65)                                                                                                                                                |
| 29    | The controller sends the result as JSON with the default status 200.                                                                                                                                                                                                                                                                                        | [src/media/media.controller.ts:20-29](../src/media/media.controller.ts#L20-L29)                                                                                                                                          |

### Not shown in the diagram

These parts exist in the code but are left out to keep the diagram readable:

- **Auth service.** `authenticate` does not call Prisma itself. Steps 3-10 go through `findUserBySessionToken` ([src/auth/auth.service.ts:77](../src/auth/auth.service.ts#L77)).
- **Error handler.** The middleware throws errors, and `errorHandler` sends the 401 and 400 responses ([src/middleware/error-handler.ts:41](../src/middleware/error-handler.ts#L41)). Unexpected errors at any step, such as a database failure, become a 500 response ([lines 69-70](../src/middleware/error-handler.ts#L69-L70)).
- **App-level middleware.** Request logging, JSON body parsing and cookie parsing run before the router ([src/app.ts:13-28](../src/app.ts#L13-L28)).
- **Database adapter.** Prisma connects to SQLite through `PrismaBetterSqlite3` ([src/db/prisma.ts:5-7](../src/db/prisma.ts#L5-L7)).

### Not in the code

All participants in the diagram exist in the code. These parts do not:

- **Repository layer.** The service calls Prisma directly ([src/media/media.service.ts:47](../src/media/media.service.ts#L47)).
- **Cache.** Every valid request reads the list from the database.
- **Other filters, search and sort options.** The query schema has only `type`, `status`, `sort`, `order`, `page` and `perPage` ([src/media/media.schema.ts:31-50](../src/media/media.schema.ts#L31-L50)). Rating is the only sort field.
