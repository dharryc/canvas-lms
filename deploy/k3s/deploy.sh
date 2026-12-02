#!/usr/bin/env bash
# Build the Canvas image from this checkout, push it to the in-cluster
# registry, and (re)deploy the shared instance on the `snow` k3s cluster.
# Usage: deploy/k3s/deploy.sh [--no-build]
set -euo pipefail

CTX=${KUBE_CONTEXT:-snow}
K="kubectl --context $CTX"
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
IMAGE=localhost:5000/canvas-k3s:latest

$K apply -f "$HERE/00-namespaces.yaml" -f "$HERE/10-registry.yaml"
$K -n canvas-registry rollout status deploy/registry --timeout=180s

if [[ "${1:-}" != "--no-build" ]]; then
  # --network=host: hosts that only resolve via Tailscale MagicDNS (100.100.100.100)
  # can't resolve names from the default bridge network during the build.
  docker build --network=host -f "$HERE/Dockerfile" -t "$IMAGE" "$ROOT"
fi

# Push through a temporary port-forward (docker allows plain HTTP on localhost).
$K -n canvas-registry port-forward svc/registry 5000:5000 >/dev/null &
PF=$!
trap 'kill $PF 2>/dev/null || true' EXIT
for _ in $(seq 30); do curl -sf localhost:5000/v2/ >/dev/null && break; sleep 1; done
docker push "$IMAGE"
kill $PF; trap - EXIT

$K apply -f "$HERE/20-postgres.yaml" -f "$HERE/30-redis.yaml"
$K -n canvas rollout status sts/postgres --timeout=300s
$K -n canvas rollout status deploy/redis --timeout=120s

# One-time DB setup (skipped once it has completed).
if ! $K -n canvas get job canvas-db-setup -o jsonpath='{.status.succeeded}' 2>/dev/null | grep -q 1; then
  $K -n canvas delete job canvas-db-setup --ignore-not-found
  $K apply -f "$HERE/40-db-setup-job.yaml"
  $K -n canvas wait --for=condition=complete job/canvas-db-setup --timeout=1800s
fi

$K apply -f "$HERE/50-canvas.yaml" -f "$HERE/60-ingress.yaml"
$K -n canvas rollout restart deploy/canvas
$K -n canvas rollout status deploy/canvas --timeout=900s
# Demo users/courses (idempotent). A seed problem shouldn't fail the deploy.
"$HERE/seed.sh" || echo "WARNING: seeding failed; re-run deploy/k3s/seed.sh"
echo "Deployed: https://canvas.velociraptor-arcturus.ts.net"
