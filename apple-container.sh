#!/usr/bin/env bash
# Run/build cf-mailflare with Apple Container (macOS 26+, Apple silicon).
set -euo pipefail
command -v container >/dev/null || { echo "Apple Container CLI not found (macOS 26+)" >&2; exit 1; }
IMAGE="${IMAGE:-ghcr.io/coworkinc/mailflare:latest}"
if [ "${BUILD:-0}" = "1" ]; then
  container build --arch arm64 -t "$IMAGE" -f Dockerfile .
else
  container image pull --arch arm64 "$IMAGE"
fi
[ -f .env.docker ] || { echo "cp .env.docker.example .env.docker and edit it first" >&2; exit 1; }
mkdir -p "${APPDATA:-$PWD/data}"
container delete --force cf-mailflare >/dev/null 2>&1 || true
container run --rm -d --name cf-mailflare --arch arm64 \
  -p "${PORT:-3000}:3000" \
  --env-file .env.docker \
  -v "${APPDATA:-$PWD/data}:/data" \
  "$IMAGE"
echo "started cf-mailflare on http://127.0.0.1:${PORT:-3000} (SMTP 25 optional from .env.docker)"
