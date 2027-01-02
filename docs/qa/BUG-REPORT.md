# Bug report

| Severity | Finding | Resolution and evidence |
| --- | --- | --- |
| High, defense in depth | An unpinned security-definer function could resolve a temporary relation under direct SQL access. No arbitrary SQL HTTP path was found. | Local migration pins search paths and qualifies relations. A role-based regression reproduces the original risk and passes with the migration. See [security review](./SECURITY-REPORT.md). |
| Medium, defense in depth | Legacy XP and session write policies survived after client grants were removed, leaving fragile authorization boundaries. | Local migration removes obsolete policies and explicitly revokes client writes. Role and pgTAP tests check denied operations. |
| Medium | Game mutation routes accepted malformed JSON and cross-origin submissions inconsistently. | Validate JSON, origin and request shape before game actions. Focused API and mutation tests cover rejection and retries. |
| Medium | Logout, login, registration, profile and admin question mutations lacked consistent cross-origin checks. | Added shared origin validation and regression tests. Authentication still verifies the server-side session. |
| Medium | History pagination applied offsets separately to quiz and matching records, producing gaps and duplicates. | Merge the two ordered streams with bounded offset handling, stable tie breaks and explicit database error handling. Unit tests cover deep offsets, ties and null timestamps. Concurrent inserts can still shift offset pages between requests. |
| Medium | Fixed-level requests silently ignored unsupported question or pair counts. | Reject invalid API counts and normalize game page links to published sizes. Fixed-route tests cover rejection before writes. |
| Medium | Daily login XP was missing from weekly and monthly rankings. | A local migration adds the daily claim ledger to rolling totals. SQL tests cover repeated claims and period totals. Historical claim times are approximated to UTC midnight. |
| Medium | Admin question creation accepted duplicate answers and invalid fill-blank indexes. | Type-specific validation now rejects ambiguous options and out-of-range indexes, with focused tests. |
| Medium | Authentication throttling trusted arbitrary forwarded headers on untrusted hosts. | Only the Vercel edge address is used on Vercel. Other hosts share a fallback bucket until a trusted proxy is configured. |
| Medium | Several badges and loading elements had invalid accessible names. | Corrected semantics and landing navigation naming. Automated axe and keyboard regression cover the affected UI. |
| Low | Regression fixtures omitted JSON content types and a matching test selected an ambiguous status element. | Updated the fixtures and scoped the status assertion to its feedback container. The original failures remain documented here. |

The hardening migration and application fixes are local. Applying migrations or publishing the changes requires separate authorization. Remaining risks include hosted authentication and email flows, full manual accessibility review and live edge configuration validation.
