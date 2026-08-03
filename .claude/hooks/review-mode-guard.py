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


def consume_wrapper_options(tokens: list[str], wrapper: str) -> list[str]:
    remaining = list(tokens)
    options_with_values = {
        "env": {"-u", "--unset", "-C", "--chdir", "-S", "--split-string"},
        "sudo": {
            "-C",
            "-g",
            "-h",
            "-p",
            "-r",
            "-t",
            "-T",
            "-u",
            "--chdir",
            "--group",
            "--host",
            "--prompt",
            "--role",
            "--type",
            "--user",
        },
    }

    while remaining and remaining[0].startswith("-"):
        option_token = remaining.pop(0)
        if option_token == "--":
            break
        option = option_token.split("=", 1)[0]
        if option in options_with_values.get(wrapper, set()) and "=" not in option_token:
            if remaining:
                remaining.pop(0)
    return remaining


def strip_prefixes(tokens: list[str]) -> list[str]:
    remaining = list(tokens)
    while remaining:
        while remaining and re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*=.*", remaining[0]):
            remaining.pop(0)

        if not remaining or remaining[0] not in {"command", "env", "sudo"}:
            break

        wrapper = remaining.pop(0)
        remaining = consume_wrapper_options(remaining, wrapper)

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


def segment_mutates(segment: list[str]) -> bool:
    tokens = strip_prefixes(segment)
    if not tokens:
        return False

    if any(token and set(token) <= {"<", ">", "&"} for token in tokens):
        return True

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
    return False


def shell_segments(shell_command: str) -> list[list[str]]:
    lexer = shlex.shlex(shell_command, posix=True, punctuation_chars=";&|<>\n")
    lexer.whitespace = " \t\r"
    lexer.whitespace_split = True
    lexer.commenters = ""

    segments: list[list[str]] = [[]]
    for token in lexer:
        if token in {"\n", ";", "&&", "||", "|"}:
            segments.append([])
        else:
            segments[-1].append(token)
    return segments


shell_substitution = "$(" in command or "`" in command or "<<" in command
try:
    segments = shell_segments(command)
except ValueError:
    segments = [["apply_patch"]]

if shell_substitution or any(segment_mutates(segment) for segment in segments):
    deny("Mutating shell commands are disabled during independent review mode.")
