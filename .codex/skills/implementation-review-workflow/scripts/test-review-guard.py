#!/usr/bin/env python3

import json
import os
from pathlib import Path
import subprocess
import sys


REPO_ROOT = Path(__file__).resolve().parents[4]
HOOK = REPO_ROOT / ".claude" / "hooks" / "review-mode-guard.py"


def run_hook(tool_name: str, command: str = "", review_mode: bool = True) -> bool:
    env = os.environ.copy()
    if review_mode:
        env["EASY_WORK_REVIEW_MODE"] = "1"
    else:
        env.pop("EASY_WORK_REVIEW_MODE", None)

    result = subprocess.run(
        [sys.executable, str(HOOK)],
        input=json.dumps({"tool_name": tool_name, "tool_input": {"command": command}}),
        capture_output=True,
        check=True,
        env=env,
        text=True,
    )
    return '"permissionDecision": "deny"' in result.stdout


cases = [
    ("normal session stays unchanged", "Write", "", False, False),
    ("write tool", "Write", "", True, True),
    ("read-only git diff", "Bash", "git diff HEAD^ HEAD", True, False),
    ("plain git commit", "Bash", "git commit -am bypass", True, True),
    ("newline git commit", "Bash", "npm run lint\ngit commit -am bypass", True, True),
    ("git global option", "Bash", "git -C . commit -am bypass", True, True),
    ("git environment prefix", "Bash", "GIT_DIR=.git git commit -am bypass", True, True),
    ("newline file removal", "Bash", "git status\nrm -f src/example.ts", True, True),
    ("env wrapper", "Bash", "env -i rm -f src/example.ts", True, True),
    ("sudo wrapper", "Bash", "sudo -u root rm -f src/example.ts", True, True),
    ("escaped executable", "Bash", r"\rm -f src/example.ts", True, True),
    ("shell substitution", "Bash", "value=$(git status)", True, True),
    ("output flag", "Bash", "git diff --output=review.patch HEAD^ HEAD", True, True),
    ("shell redirect", "Bash", "git diff HEAD^ HEAD > review.patch", True, True),
    (
        "Orca lifecycle command",
        "Bash",
        "orca orchestration send --type worker_done --subject done",
        True,
        False,
    ),
    (
        "quoted lifecycle punctuation",
        "Bash",
        'orca orchestration send --type worker_done --body "first; second"',
        True,
        False,
    ),
]

failures = []
for name, tool_name, command, review_mode, expected_denied in cases:
    actual_denied = run_hook(tool_name, command, review_mode)
    if actual_denied != expected_denied:
        failures.append(f"{name}: expected denied={expected_denied}, got {actual_denied}")

if failures:
    print("\n".join(failures), file=sys.stderr)
    raise SystemExit(1)

print(f"review guard tests passed: {len(cases)}")
