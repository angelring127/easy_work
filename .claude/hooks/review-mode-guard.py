#!/usr/bin/env python3

import json
import os
import re
import sys


def deny(reason: str) -> None:
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": "deny",
                    "permissionDecisionReason": reason,
                }
            }
        )
    )


if os.environ.get("EASY_WORK_REVIEW_MODE") != "1":
    raise SystemExit(0)

try:
    payload = json.load(sys.stdin)
except (json.JSONDecodeError, OSError):
    raise SystemExit(0)

tool_name = payload.get("tool_name") or payload.get("toolName") or ""
tool_input = payload.get("tool_input") or payload.get("toolInput") or {}

if tool_name in {"Edit", "MultiEdit", "Write", "NotebookEdit"}:
    deny(f"{tool_name} is disabled during independent review mode.")
    raise SystemExit(0)

if tool_name != "Bash":
    raise SystemExit(0)

command = str(tool_input.get("command", ""))
mutation_patterns = [
    r"(?:^|[;&|]\s*)git\s+(?:add|commit|reset|restore|checkout|switch|clean|merge|rebase|cherry-pick|am|apply|stash|tag)\b",
    r"(?:^|[;&|]\s*)(?:rm|mv|cp|mkdir|touch|chmod|chown|install|apply_patch)\b",
    r"\b(?:npm|pnpm|yarn)\s+(?:install|add|remove|update|upgrade)\b",
    r"\b(?:sed\s+-i|perl\s+-pi|tee\b)",
    r"(?:^|[;&|]\s*)(?:cat|printf|echo)\b[^\n]*(?:>>|>)",
]

if any(re.search(pattern, command) for pattern in mutation_patterns):
    deny("Mutating shell commands are disabled during independent review mode.")
