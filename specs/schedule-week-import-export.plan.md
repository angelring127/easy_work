# Schedule Week Import and Multi-Week Apply SPEC

## Purpose

Make weekly schedule reuse understandable without exposing the implementation term
"copy week". Managers should be able to bring another week's schedule into the
currently viewed week, or apply the currently viewed schedule to several future
weeks.

## Scope

- Replace the source-week select in the schedule import dialog with a calendar
  whose interactive unit is one Monday-Sunday week row.
- Keep the currently viewed week visible as the import destination and preview the
  selected source week's assignments before confirmation.
- Add a schedule apply action beside schedule import. It uses the currently viewed
  week as the source and permits selecting multiple future week rows.
- Distinguish schedule-to-week actions from the existing file download export.
- Update all Korean, English, and Japanese user-facing text together.
- Preserve the existing manager-only authorization and copy API contract.

## Exclusions

- Day-level schedule copying.
- Applying the current schedule to the current or past week.
- Recurring rules or automatic future schedule generation.
- Changing assignment conflict policy or adding a database migration.
- Replacing the existing XLSX, CSV, or PNG file export behavior.

## User Scenarios

1. A manager opens `Schedule Import`, selects one week row in a month calendar,
   checks the preview, and replaces the currently viewed week's assignments after
   acknowledging the warning.
2. A manager opens `Apply to Future Weeks`, selects several future week rows across
   months, reviews the selected ranges, and applies the current week's assignments
   to every selected target week.
3. A manager cannot select the current/past week as a future target.
4. If one or more future-week requests fail, successful and failed counts are
   reported and failed weeks remain selected for retry.
5. An empty or invalid source week never deletes assignments in a target week.

## Completion Criteria

- Week calendar rows are keyboard-accessible buttons with at least 44px height,
  localized weekday/month labels, visible selected state, and previous/next month
  navigation.
- Schedule import allows exactly one non-current source week.
- Future-week apply allows multiple selections and only weeks after the current
  week.
- Confirmation text explicitly states that existing assignments in target weeks
  will be replaced.
- File export is labeled distinctly from schedule-to-week apply.
- Loading, disabled, empty, success, complete failure, and partial failure states
  are handled.
- `npm run lint` and `npm run build` pass.
- The manager flow is checked in a real browser at desktop and mobile widths when
  local authenticated test data is available.

## Test Method

- Static: lint and production build.
- API: verify an empty source returns before target deletion.
- Browser: open import/apply dialogs, navigate calendar months, select whole week
  rows, verify single/multiple selection constraints, and inspect mobile layout.
- Regression: verify the existing file export controls remain available.
