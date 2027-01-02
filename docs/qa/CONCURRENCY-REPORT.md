# Concurrency report

## Environment

The workloads used a production Next.js build on loopback, a disposable PostgreSQL 16.14 cluster and 40 synthetic accounts. A local HTTP adapter supplied synthetic Auth sessions and ran the real migrated game SQL under database roles. It does not reproduce hosted Supabase, Vercel, WAN latency or full PostgREST behavior.

## Browser workload

Ten independent Chromium contexts were logged in with distinct accounts and released from one barrier per scenario. The mixed scenario used three trivia players, three matching players, two daily players, one practice player and one navigation player. The other scenarios used ten trivia players and ten matching players. The UI's three-second reading timer remained enabled. Results are in [browser-load.json](./evidence/browser-load.json).

The final production browser retest completed all 30 player workflows with no recorded errors. It verified account identity, saved rounds, answer counts, result scores, XP and progression. Each player also claimed a daily login reward twice, with XP awarded only once. The mixed, trivia and matching scenarios took 39.65 s, 37.83 s and 13.81 s respectively, excluding login setup. The browser-only integrity query found 307 quest rewards, 30 daily claims, 29 completed rounds and zero duplicate rewards or XP mismatches. See [database-browser-audit.json](./evidence/database-browser-audit.json).

## API workload

The k6 constant-VU scenario ran 10 virtual users for five minutes, followed by 6.3 seconds of graceful completion. Each user had a distinct synthetic identity. Requests exercised progression, game start, answer submission, completion, results and leaderboard. The run completed 526 iterations and 6,860 requests at approximately 22.40 requests per second.

| Endpoint group | p95 |
| --- | --- |
| All requests | 32.79 ms |
| Overview | 30.66 ms |
| Start | 32.76 ms |
| Answer | 34.86 ms |
| Complete | 29.86 ms |
| Results | 19.63 ms |
| Leaderboard | 17.39 ms |

Overall p50 was 15.70 ms and p99 was 71.76 ms. There were zero failed HTTP requests and zero failed business checks out of 15,796. All configured thresholds passed. The final measurement ran without competing test workloads. These timings apply to the local adapter and database.

The combined integrity query found 577 quest reward rows, 30 daily login claims, zero duplicate reward keys, zero XP mismatches against the combined ledgers and 555 completed rounds. See [k6-summary.json](./evidence/k6-summary.json) and [database-load-audit.json](./evidence/database-load-audit.json).

## Reproduce

~~~sh
PG_BIN=/path/to/postgresql/bin npm run test:browser-load
PG_BIN=/path/to/postgresql/bin npm run test:load
# Run both with one fresh database
PG_BIN=/path/to/postgresql/bin npm run test:qa
~~~

The scripts reject non-loopback targets. Do not use shortened smoke durations as evidence for the five-minute target.
