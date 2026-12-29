# Sort the list by rating

## Goal

Let users order their media list by rating, so they can find their best or worst rated items.

Product rules are in [PRD.md](../PRD.md). This feature adds an order to the list and keeps those rules unchanged.

## Done when

### Order

- `sort=rating` sorts the list by rating.
- `order=desc` sorts from the highest rating to the lowest, and `order=asc` from the lowest to the highest.
- `sort=rating` without `order` sorts as `desc`.
- Items without a rating come after all rated items in both directions.
- Items with the same rating are ordered newest added first in both directions. Items without a rating follow the same rule among themselves.
- Without `sort`, the list keeps its current order: newest added first.

### With pages and the status filter

- The order applies to the whole list, which is then split into pages.
- Sorting keeps every item in the list, so the totals are the same with and without it.
- Sorting and the status filter work independently and can be used together.

### Invalid sorting

- A `sort` or `order` value that does not exist returns `400` with an explanation of what is wrong.
- `order` is allowed only together with `sort=rating`. `order` without `sort` returns `400` with an explanation of what is wrong, whatever the value of `order`.

## Edge cases

- **Completed but not rated:** the rating is optional, so the item is placed with the other items without a rating.
- **Item leaves `completed`:** its rating is erased, so it moves to the items without a rating.
- **Filter by `planned` or `in_progress`:** no item has a rating, so the list is returned newest added first, without an error.
- **`order` without `sort`:** the request returns `400`, even when the `order` value is `asc` or `desc`.
- **No rated items at all:** the list is returned newest added first.

## Out of scope

- Sorting by other fields, such as title, completion date or type.
- Sorting by several fields chosen by the user.
- Filtering by rating, for example only 4 and higher.
- Filtering by type. It is a separate task in `ROADMAP.md`.
- Changing the default order.
- Remembering the chosen sorting between requests.
- Rejecting unknown query parameters. It is open question 3 in `PRD.md`.
- Changing the rating rules, including removing a rating. That is open question 1 in `PRD.md`.

## Open questions

None.
