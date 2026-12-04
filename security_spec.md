# UrbanSync AI Firestore Security Specification

## 1. Data Invariants
1. **Admin Authority**: Only verified users whose UID exists in `/admins/{uid}` or whose verified email equals `jagadishm25cy@rnsit.ac.in` (`request.auth.token.email_verified == true`) may mutate city infrastructure datasets (`infrastructure_nodes`, `city_alerts`, `telemetry_series`, `ai_insights`, `site_content`, `api_integrations`) or read/list PII in `contact_submissions` and `users`.
2. **No Self-Assigned Admin Role**: During `users/{uid}` creation, a non-admin user can only create their own document (`uid == request.auth.uid`) with `role == 'operator'`. Users cannot modify `role`, `uid`, `email`, or `createdAt` on update.
3. **Strict Key & Size Enforcement**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)`. Every update begins with `isValid[Entity](incoming())` and checks `affectedKeys().hasOnly(...)` along with immutable fields (`createdAt`, `uid`).
4. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps must match `request.time`.
5. **Path Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Node Create**: Sending `{ ..., isVerified: true }` to `/infrastructure_nodes/BLR-TRF-99` -> **DENIED** by `hasOnly(...)`.
2. **Self-Assigned Admin Privilege Escalation**: Signed-in non-admin creating `/users/{uid}` with `role: "admin"` -> **DENIED** by `role == 'operator'` check.
3. **Role Tampering via User Update**: Non-admin updating `/users/{uid}` with `{ role: "admin", updatedAt: request.time }` -> **DENIED** by `affectedKeys().hasOnly(['displayName', 'updatedAt'])`.
4. **Email Spoofing Without Verification**: User with `email == "jagadishm25cy@rnsit.ac.in"` and `email_verified == false` attempting admin write -> **DENIED** by `email_verified == true`.
5. **PII Scraping on Contact Submissions**: Non-admin authenticated user attempting `get` or `list` on `/contact_submissions` -> **DENIED** by `isAdmin()`.
6. **PII Blanket List on Users**: Non-admin authenticated user attempting `list` on `/users` -> **DENIED** by `isAdmin()`.
7. **PII Get of Another User**: User A attempting `get` on `/users/userB` -> **DENIED** by `isOwner(uid) || isAdmin()`.
8. **ID Poisoning**: Creating `/infrastructure_nodes/..%2F..%2Fbad` or a >128 char document ID -> **DENIED** by `isValidId()`.
9. **Resource Exhaustion (1MB String)**: Creating a node with a 50,000-char `description` -> **DENIED** by `description.size() <= 600`.
10. **Value Type Poisoning on Update**: Updating `loadPercent` to `"ninety"` (string) or `150` (out of range) -> **DENIED** by `isValidInfrastructureNode(incoming())`.
11. **Timestamp Forgery**: Creating a `contact_submissions` doc with backdated `createdAt` -> **DENIED** by `createdAt == request.time`.
12. **Terminal Alert Reopen by Non-Admin**: Non-admin attempting to modify a `resolved` alert -> **DENIED** by `isAdmin()`.
