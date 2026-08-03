#!/usr/bin/env bash

set -euo pipefail

repo_root="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "error: run this command inside the project Git worktree" >&2
  exit 1
}

cd "$repo_root"
export EASY_WORK_REVIEW_MODE=1

exec claude \
  --agent independent-reviewer \
  --permission-mode dontAsk \
  --allowedTools "Read,Glob,Grep,LS,Bash(git status:*),Bash(git diff:*),Bash(git show:*),Bash(git rev-parse:*),Bash(git log:*),Bash(bash .codex/skills/implementation-review-workflow/scripts/validate-review-inputs.sh:*),Bash(npm run lint:*),Bash(npm run build:*),Bash(npx playwright test:*)" \
  --name "Independent Review"
