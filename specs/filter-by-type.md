# Filter the list by type

## Goal

Let users see only one type of item in their media list, for example only books.

Product rules are in [PRD.md](../PRD.md). This feature adds a filter to the list and keeps those rules unchanged.

## Done when

### Filter

- `type` accepts one of the item types: `book`, `movie`, `series` or `game`.
- With `type`, the list has only the user's own items of that type.
- Without `type`, the list has items of all types.

### With the status filter, sorting and pages

- `type` can be used together with the status filter, sorting by rating and pages, in any combination.
- With both filters, an item must match both. For example, `type=book&status=completed&sort=rating` returns only completed books, sorted by rating.
- The filtered list keeps the order rules from `PRD.md`: newest first by default, or by rating when the user asks for it.
- `totalItems` and `totalPages` count only the items that match the filters.
- A page after the last one returns `200` with an empty list and the actual `totalItems` and `totalPages`.

### Invalid type

- An unknown, empty or differently cased value returns `400`. The response explains what is wrong and names the allowed types.
- `type` can be sent only once. Several values return `400` with an explanation of what is wrong, whether they are different or the same.
- When several parameters are invalid, the `400` response explains all the validation errors found.

## Edge cases

- **Nothing matches:** the response is `200` with an empty list, and `totalItems` and `totalPages` are 0.
- **Unknown type:** `type=podcast` returns `400`.
- **Empty value:** `type=` returns `400`. It does not mean "all types".
- **Different letter case:** `type=Book` returns `400`.
- **Same type sent twice:** `type=book&type=book` returns `400`, the same as `type=book&type=movie`.
- **Several invalid parameters:** `type=podcast&page=0` returns `400` that explains both problems.
- **Page after the last one:** when the books fill 2 pages, `type=book&page=5` returns `200` with an empty list, and `totalPages` is 2.
- **Misspelled parameter name:** `typ=book` is an unknown parameter, so it is ignored and the list has items of all types.

## Out of scope

- Filtering by several types in one request.
- Excluding a type, for example everything except games.
- Filtering by rating or title.
- Sorting by type.
- Showing the number of items of each type.
- Remembering the chosen filter between requests.
- Changing the set of item types.
- Changing the status filter.
- Rejecting unknown query parameters. It is open question 3 in `PRD.md`.

## Open questions

None.
