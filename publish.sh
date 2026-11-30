#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

if [[ "$(git branch --show-current)" != main ]]; then
  echo "请切换到 main 分支后再运行发布脚本。" >&2
  exit 1
fi

git remote get-url origin >/dev/null

# 移除已跟踪的系统文件，保留本地副本。
git rm -q -f -r --cached --ignore-unmatch -- ':(top,glob)**/.DS_Store'
git add -A

if git diff --cached --quiet; then
  if ! git rev-parse --verify --quiet refs/remotes/origin/main >/dev/null ||
     git merge-base --is-ancestor HEAD refs/remotes/origin/main; then
    echo "没有需要发布的更新。"
    exit 0
  fi
else
  git commit -m "${1:-Update Color of the Day}"
fi

git push origin main
echo "已推送到 origin/main。"
