---
name: implementation-review-workflow
description: Coordinate requirement-driven implementation, checkpointing, independent Claude Code review, remediation, and revalidation in Orca. Use when a feature, bug fix, migration, authentication or authorization change, external integration, complex UI flow, or pre-deployment change needs separate Codex implementation and Claude verification in the same repository.
---

# Implementation Review Workflow

Use `../../../docs/AI_AGENT_IMPLEMENTATION_REVIEW_WORKFLOW.md` as the policy source and `../../../AGENTS.md` as the repository contract.

## Select the stage

- **Implement**: work from one SPEC, test the change, run an internal review, and create a checkpoint commit.
- **Independent review**: give Claude only the SPEC, completion criteria, checkpoint diff, run commands, and test-data notes. Do not include the implementer's reasoning.
- **Remediate**: reproduce every finding and fix only findings supported by the SPEC, code, or runtime evidence.
- **Reverify**: retest prior findings, nearby regressions, and SPEC completion criteria without reopening an unbounded review.

## Enforce ownership

- Keep one editor at a time in a shared worktree.
- Let Codex own implementation and remediation.
- Run Claude as a read-only reviewer. Do not give it `Edit`, `Write`, `MultiEdit`, or `NotebookEdit`.
- Use a separate child worktree only when concurrent edits are intentionally required.
- Preserve unrelated dirty files and stage only the current change.

## Prepare a review checkpoint

1. Confirm the SPEC states purpose, scope, exclusions, scenarios, completion criteria, edge cases, and test method.
2. Run the smallest sufficient build, lint, tests, and user-flow checks.
3. Review the actual diff and create a scoped checkpoint commit.
4. Record the base and checkpoint SHAs.
5. Validate the handoff before starting Claude:

```bash
bash .codex/skills/implementation-review-workflow/scripts/validate-review-inputs.sh \
  --spec <spec-path> --base <base-sha> --head <checkpoint-sha>
```

Stop if the validator fails. Do not substitute an unbounded working-tree review for a missing checkpoint.

When changing the Claude guard or launcher, run:

```bash
python3 .codex/skills/implementation-review-workflow/scripts/test-review-guard.py
```

## Coordinate with Orca

Create one Run per feature or checkpoint. Model the work as sequential tasks:

```text
Codex implementation -> Claude independent review -> Codex remediation -> Claude revalidation -> user decision
```

Create the Run and review task, start the guarded Claude terminal, then attach it as a supervised worker:

```bash
orca orchestration run-create --objective "<feature and completion target>" --json
orca orchestration task-create --task-title "Independent review" --spec "<review handoff>" --json
orca terminal create --worktree active --title "Claude Independent Review" \
  --command ".codex/skills/implementation-review-workflow/scripts/start-claude-review.sh" --json
orca orchestration worker-start --task <task-id> --terminal <terminal-handle> --json
```

Verify provenance with `orca orchestration task-list --json` and `orca orchestration dispatch-show --task <task-id> --json`. Wait for `worker_done`; do not infer completion from terminal idleness.

## Evaluate findings

For every Claude finding:

1. Reproduce it.
2. Compare it with the SPEC.
3. Find code or runtime evidence.
4. Classify it as valid, invalid, or blocked by missing evidence.
5. Fix only valid findings and record why rejected findings were not changed.

After source changes, run relevant checks and `graphify update .`.

## Report the result

Require each finding to contain severity, location, reproduction steps, expected result, actual result, evidence, and recommended direction. End with `PASS`, `CONDITIONAL PASS`, or `FAIL`, followed by executed tests and remaining risks.
