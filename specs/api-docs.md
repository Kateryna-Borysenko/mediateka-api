# API documentation

## Goal

Give API users one page where they can read how every endpoint behaves and try it with real requests. The project has no frontend, so this page is also the easiest way to explore the API by hand.

The feature has two parts: an OpenAPI description in `docs/openapi.yaml` and a Swagger UI page that shows it.

Product rules are in [PRD.md](../PRD.md). The description states them for API users and does not change them.

## Done when

### Access

- The page opens at `/api-docs`.
- Anyone can open the page without logging in.
- Endpoints that need a session still need one when called from the page.

### Content

- Every account and media list endpoint is described.
- The descriptions are in English. This is a decided exception to the rule in the root `CLAUDE.md` that documentation is in Ukrainian.
- Current behavior is stated as fact, including the behavior listed under "Open questions" in `PRD.md`:
  - a rating can be changed but not removed while the item stays completed;
  - only the system sets the completion date;
  - the list ignores unknown query parameters, so `?type=book` returns items of all types.
- Each endpoint shows every error from this table that its user can cause, with an example response:

  | Status | Cause                                                                     |
  | ------ | ------------------------------------------------------------------------- |
  | `400`  | Invalid data. The description explains the `message` and `errors` fields. |
  | `401`  | No session, an expired session, or a wrong email or password at login.    |
  | `404`  | The item does not exist or belongs to another user.                       |
  | `409`  | The email is already taken.                                               |

- The general introduction mentions `500` and rare errors, such as `413` for a body that is too large, once for the whole API.

### Trying requests

- The page warns that requests can change or delete real data and that deletion is permanent.
- A user can send a real request to every endpoint from the page, including those that create, change and delete data.
- After login on the page, requests to `/media` from the same page work with that session.
- For local use, the login form is prefilled with the demo user from `README.md`. After `npm run db:reset`, login succeeds without edits and the list shows the demo items.
- The registration form is prefilled with an email other than the demo user's.

### Availability

- A missing or broken description does not stop the API: the server starts and all other endpoints work.
- In that case, the error is written to the log and `/api-docs` returns `500`.

### Upkeep

- `README.md` links to the page and has short instructions for using it.
- The project `CLAUDE.md` has a rule: when an endpoint changes, its description changes together with the code.

## Edge cases

- **Another user's item:** the description says that the API gives the same `404` as for a missing item, so the user cannot tell the two cases apart.
- **Session ends while the page is open:** after logout or 7 days from login, requests that need a session return `401` until the user logs in again.
- **Delete from the page:** the item is deleted permanently, as with any other client.
- **No demo user in the database:** login with the prefilled data returns `401`.
- **Prefilled registration sent twice:** the second request returns `409`, because the email is already taken.

## Out of scope

- Changes to endpoint behavior, validation rules or error texts.
- Decisions on the open questions in `PRD.md`.
- Sorting by rating and filtering by type. Each is a separate task in `ROADMAP.md` and brings its own description changes.
- An automatic check that the description matches the code.
- A separate address for downloading the description file.
- Behavior in production, including whether the demo user exists there and whether the login form is prefilled. The demo user and the prefilled login are meant for the local environment.
- Deployment, API versions, client generation, a custom page design and translation.

## Open questions

None.
