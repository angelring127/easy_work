#!/usr/bin/env python3

import json
import os
import re
import shlex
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
git_mutations = {
    "add",
    "am",
    "apply",
    "branch",
    "checkout",
    "cherry-pick",
    "clean",
    "commit",
    "merge",
    "rebase",
    "reset",
    "restore",
    "revert",
    "stash",
    "switch",
    "tag",
}
file_mutations = {
    "apply_patch",
    "chmod",
    "chown",
    "cp",
    "install",
    "mkdir",
    "mv",
    "rm",
    "tee",
    "touch",
}
package_mutations = {"add", "install", "remove", "update", "upgrade"}


def strip_prefixes(tokens: list[str]) -> list[str]:
    remaining = list(tokens)
    while remaining and re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*=.*", remaining[0]):
        remaining.pop(0)

    while remaining and remaining[0] in {"command", "env", "sudo"}:
        wrapper = remaining.pop(0)
        if wrapper == "sudo":
            while remaining and remaining[0].startswith("-"):
                remaining.pop(0)
        while remaining and re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*=.*", remaining[0]):
            remaining.pop(0)

    return remaining


def git_subcommand(tokens: list[str]) -> str:
    index = 1
    options_with_values = {"-C", "-c", "--git-dir", "--work-tree", "--namespace"}
    while index < len(tokens) and tokens[index].startswith("-"):
        option = tokens[index].split("=", 1)[0]
        index += 1
        if option in options_with_values and "=" not in tokens[index - 1]:
            index += 1
    return tokens[index] if index < len(tokens) else ""


def segment_mutates(segment: str) -> bool:
    try:
        tokens = strip_prefixes(shlex.split(segment, posix=True))
    except ValueError:
        return True

    if not tokens:
        return False

    executable = os.path.basename(tokens[0])
    if executable == "git":
        if any(token == "--output" or token.startswith("--output=") for token in tokens):
            return True
        return git_subcommand(tokens) in git_mutations
    if executable in file_mutations:
        return True
    if executable in {"npm", "pnpm", "yarn"} and len(tokens) > 1:
        return tokens[1] in package_mutations
    if executable == "sed" and "-i" in tokens[1:]:
        return True
    if executable == "perl" and any(token.startswith("-pi") for token in tokens[1:]):
        return True
    return any(token in {">", ">>", "1>", "1>>"} for token in tokens)


shell_substitution = "$(" in command or "`" in command or "<<" in command
segments = re.split(r"\n|;|&&|\|\||\|", command)

if shell_substitution or any(segment_mutates(segment.strip()) for segment in segments):
    deny("Mutating shell commands are disabled during independent review mode.")
