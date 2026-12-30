# Mediateka API: product requirements

## Product

Mediateka is a REST API for keeping a personal list of books, movies, series and games. Users track what they plan to start, what is in progress and what they have completed, and rate completed items.

It is a learning project. It runs locally now; deployment to a cloud environment is planned for the future. It has no frontend: users call it with an HTTP client. Each user keeps their own private list.

## Main features

- **Account:** register, log in, log out, and view the current user.
- **Media list:** add, view, edit and delete items.
- **Browsing:** list items page by page, optionally filtered by type and status or sorted by rating.

## Business rules

### Accounts and sessions

- An email belongs to one account only. Letter case does not matter.
- A password has at least 8 characters.
- Registration also logs the user in.
- A session lasts 7 days from login and is not extended by use.
- A user can have several sessions. Logging out ends only the current one.

### Privacy

- Only logged-in users can use the media list.
- Users never see or change each other's items. Another user's item behaves as if it does not exist.

### Media items

- An item has a title of 1 to 100 characters, without leading or trailing spaces.
- An item has one type: `book`, `movie`, `series` or `game`.
- An item has one status: `planned`, `in_progress` or `completed`. A new item is `planned` unless the user sets another status.
- An item can move from any status to any other.
- Duplicates are allowed: a user can have several items with the same title and type.
- Deletion is permanent.

### Rating and completion date

- Only a completed item can have a rating. The rating is optional: a whole number from 1 to 5.
- The system sets the completion date when an item becomes completed. The date does not change while the item stays completed.
- When an item leaves `completed`, its rating and completion date are erased. Completing it again sets a new date.

### List

- Newest items come first by default.
- Users can filter the list by one type, by one status or by both. With both filters, an item must match both.
- Sorting, filters and pages can be used together. The totals count only the items that match the filters.
- Users can sort the list by rating, from the highest (the default) or from the lowest. Items without a rating always come last, and items with the same rating are ordered newest first.
- A sort direction without sorting is an error.
- A page has 20 items by default and 100 at most.

## Scope

Deployment is out of scope for the current tasks. No other features or business rules are defined now. New tasks are defined separately.

## Open questions

These have no product decision yet. The current behavior comes from the code.

1. Should users be able to remove a rating while the item stays completed? Now they can only change it.
2. Should users be able to set or correct the completion date, for example for a book finished last year? Now only the system sets it.
3. Should the list reject unknown query parameters? Now it ignores them, so `?typ=book` returns items of all types.
