# Schedule coverage visual clarification

## Purpose

Make staffing gaps noticeable without tinting the entire weekly schedule, and
show exactly when each gap occurs in the day-detail dialog.

## Scope

- Keep staffing-gap emphasis on weekday/date header controls only.
- Remove staffing-gap red or amber emphasis from the morning/afternoon count
  row and employee/date cells.
- Preserve cell-specific states such as selected, unavailable, difficult,
  preferred, assigned, and closed.
- Add a responsive timeline below the staffing-gap detail list.
- Use the selected day's business hours as the timeline range when available,
  while deriving gap bands from coverage warning start/end minutes.
- Distinguish fully unassigned and partially staffed bands with both visible
  text and color.
- Provide Korean, English, and Japanese labels.

## Exclusions

- Do not change staffing requirements, operating patterns, assignment logic,
  or coverage calculations.
- Do not change the contents of the existing staffing-gap detail list.

## User scenarios

1. A manager opens a week with staffing gaps and sees red or amber only in the
   affected weekday headers, while ordinary employee cells remain neutral.
2. A manager opens an affected weekday and compares the existing gap list with
   a horizontal time bar that shows the exact understaffed intervals and any
   neutral intervals between them.
3. On a narrow screen, timeline labels remain readable without requiring hover.

## Completion criteria

- A coverage warning never adds red or amber styling to the count row or an
  employee/date cell.
- An affected weekday header remains visibly emphasized and opens the detail
  dialog.
- The timeline appears below the warning list and spans the full business day
  when business hours are available. It falls back to the earliest warning
  start through the latest warning end.
- Every timeline band shows its exact start and end time.
- If a band is too narrow to hold that time, it uses a number linked to a
  visible label directly below the timeline that shows the segment name and
  exact start/end time.
- A legend and accessible text distinguish unassigned from partially staffed
  bands without relying on color alone.
- All new user-facing text is available in `ko`, `en`, and `ja`.

## Edge cases

- A single warning still fills a valid timeline range.
- A zero-length or malformed range does not divide by zero.
- A gap between warning segments remains visually neutral.
- A very short warning remains identifiable without truncating its exact time.

## Test method

- Run `npm run lint` and `npm run build`.
- Open a seeded demo week with coverage warnings on desktop and mobile.
- Confirm only affected weekday headers receive coverage emphasis.
- Open a header and confirm timeline band order, labels, legend, and neutral
  spaces match the warning list.
