#!/usr/bin/env bash

set -euo pipefail

usage() {
  echo "usage: $0 --spec <path> --base <sha> --head <sha>" >&2
  exit 2
}

spec_path=""
base_ref=""
head_ref=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --spec)
      [[ $# -ge 2 ]] || usage
      spec_path="$2"
      shift 2
      ;;
    --base)
      [[ $# -ge 2 ]] || usage
      base_ref="$2"
      shift 2
      ;;
    --head)
      [[ $# -ge 2 ]] || usage
      head_ref="$2"
      shift 2
      ;;
    *)
      usage
      ;;
  esac
done

[[ -n "$spec_path" && -n "$base_ref" && -n "$head_ref" ]] || usage

repo_root="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "error: not inside a Git worktree" >&2
  exit 1
}

if [[ "$spec_path" = /* ]]; then
  spec_candidate="$spec_path"
else
  spec_candidate="$repo_root/$spec_path"
fi

[[ -f "$spec_candidate" ]] || {
  echo "error: SPEC not found: $spec_path" >&2
  exit 1
}

spec_dir="$(cd "$(dirname "$spec_candidate")" && pwd -P)"
spec_abs="$spec_dir/$(basename "$spec_candidate")"
case "$spec_abs" in
  "$repo_root"/*) ;;
  *)
    echo "error: SPEC must be inside the repository: $spec_abs" >&2
    exit 1
    ;;
esac

base_sha="$(git rev-parse --verify "${base_ref}^{commit}" 2>/dev/null)" || {
  echo "error: invalid base commit: $base_ref" >&2
  exit 1
}
head_sha="$(git rev-parse --verify "${head_ref}^{commit}" 2>/dev/null)" || {
  echo "error: invalid head commit: $head_ref" >&2
  exit 1
}

[[ "$base_sha" != "$head_sha" ]] || {
  echo "error: base and head resolve to the same commit" >&2
  exit 1
}

git merge-base --is-ancestor "$base_sha" "$head_sha" || {
  echo "error: base is not an ancestor of head" >&2
  exit 1
}

changed_files="$(git diff --name-only "$base_sha" "$head_sha" | sed '/^$/d' | wc -l | tr -d ' ')"
[[ "$changed_files" -gt 0 ]] || {
  echo "error: checkpoint diff is empty" >&2
  exit 1
}

relative_spec="${spec_abs#"$repo_root"/}"

echo "review_input_valid=true"
echo "repo_root=$repo_root"
echo "spec=$relative_spec"
echo "base_sha=$base_sha"
echo "head_sha=$head_sha"
echo "changed_files=$changed_files"
