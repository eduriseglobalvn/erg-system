---
title: "Deploys switch versions without cutting connections on the single server; a permanent second backend, Kubernetes and Coolify were turned down"
author: Vuong
date: 2026-12-08
branch: ci/zero-downtime-deploy
id: l-10fc5a08
scope: repo
status: active
src: agent
touches:
  - deploy/docker/deploy.sh
  - deploy/docker/promote-release.sh
  - deploy/docker/compose.server.yml
---

## Decided
- Owner (08/12/2026) wanted deploys that students taking a quiz do not notice, on the one production server. The existing pipeline (merge -> CI -> GitHub Actions -> SSH -> server script) is kept; only the switch step changed.
- Frontend: a release only copies files into the volume the running nginx serves. That nginx also carries /api and /ws, so recreating it on every deploy cut every connection. It is recreated only when its own definition changed.
- Backend: a temporary second backend with the new image (workers off) shares the "backend" network alias while the main container is replaced, then stops.
- A commit whose new migrations drop, rename or tighten a column is switched the old way (about a minute down), because old and new code share the database for about two minutes.

## Tried and ruled out
- Scaling the compose service to 2 and removing the old container: container names stop being erg-backend-1, which ci-entry.sh, the Telegram bot and the rollback path all rely on.
- Two backends running all the time on one server: no extra capacity on 4 cores, up to 3 GB more RAM, the scheduled jobs take no cross-instance lock, and RealtimeHub keeps subscribers in one JVM.
- Kubernetes/k3s, Jenkins, Coolify: none of them makes Postgres survive on more than one machine, and they would replace the migration rehearsal, pre-deploy backup and auto rollback the scripts already do. They need a second physical server to pay off (and a third small one for automatic database failover).
- Splitting one large machine into three virtual machines: a hardware fault still takes all three down, so it adds a cluster to run without adding availability.

## Watch out
- The server runs the backend deploy.sh already on disk, so the deploy that ships a change to that script still behaves the old way; the next one uses it.
- While two backends run, a /ws client may miss events until it reconnects. Fix: Redis pub/sub behind RealtimeHub.publish.
- The backend change must reach a branch before the frontend one, or the nightly run redeploys the frontend every night.

In the code:
- erg-system: deploy/docker/deploy.sh (promote, switch, SHELL_REV, /opt/erg/fe/DEPLOYED), deploy/docker/promote-release.sh (ERG_PROMOTE_ONLY_EMPTY), deploy/docker/compose.server.yml
- erg-spring: ops/docker/deploy.sh (NEXT=erg-backend-next, ROLL, nginx recreate only on config change), ops/docker/ci-entry.sh (status reads DEPLOYED)
