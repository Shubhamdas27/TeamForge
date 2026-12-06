# Identity migration rehearsal

Gemini Hydrogen drafted these scenarios. Astra accepted the rehearsal design with two corrections. External identity-provider revocation happens after the local database commit, and existing users and newly created users need different rollback paths. The live checks below remain pending.

## Fixture

Create two synthetic users using valid generated UUIDs and save their IDs. Give user A an admin membership in workspace One and a member membership in Two. User B is a distinct incumbent. Seed two messages and one payroll row for A's first membership and one review for A's second. Record the IDs, foreign keys, dates, counts and roles before migration. Use two Keycloak subjects from one test issuer. Use independent fixtures for expiration, replay and race cases.

## Activation

Verify the new Keycloak session and require proof of the incumbent TeamForge user through either a fresh Clerk sign-in or a one-use activation link delivered to an administrator-verified incumbent over a trusted channel. Matching email is insufficient. Verify and consume the proof for the intended User ID and bind that ID to the exact issuer and subject. Store only a hash of the random link secret and expire it after 15 minutes. Never grant an existing workspace membership to a new identity based solely on email.

In one PostgreSQL transaction consume the valid proof, insert the unique identity mapping and record the cutover state and a durable revocation job. Once committed, the application must deny superseded sessions on both REST and socket paths even if the external provider is unavailable. Process external revocation after commit with retry. An interrupted transaction leaves both mapping and proof consumption unapplied.

| Case | Expected evidence |
| --- | --- |
| Both workspaces | REST resolves the original User UUID. Check one admin-only operation in each workspace: allowed in One, denied in Two. Socket delivery follows channel membership. Compare the exact message, payroll and review IDs and their foreign keys. |
| Subject already bound to B or email collision | A conflicting binding is rejected. A matching email without incumbent proof cannot obtain A's memberships. Neither request changes the existing mapping or grants. |
| Expired or used activation | An expired proof creates zero mappings. Replaying a consumed proof cannot add or replace a mapping. The original user's membership IDs stay stable. |
| Two redemptions race | Concurrent claims for the same proof have exactly one successful commit. One proof is consumed and exactly one mapping exists for its winning subject. |
| Membership deactivated while online | Remove A from One. A's existing socket stops receiving protected events for One, REST denies One, and a newly authenticated session can still access permitted data in Two. Verify actual delivery using another browser session. |
| Revocation job interrupted | Stop the worker after local commit. Old sessions remain denied. Restart the worker and verify one logical provider revocation and a completed job after retry. |
| Cutover interrupted after new writes | Add a new message and review. Re-authenticate legacy-linked users against the old provider during the controlled fallback window. Keep the new rows, their original member IDs and both identity mappings. Verify counts of three messages and two reviews plus the original payroll record. |
| Account created only after cutover | A Keycloak-only user has no Clerk subject. Keep Keycloak login available for that cohort during rollback, or block reversal until operator-assisted recovery is rehearsed. Never invent a Clerk identity or restore an old database over newer writes. |

## Execution evidence

Run these cases on disposable PostgreSQL, Keycloak, and a representative old-provider integration before removing legacy columns or disabling the fallback. Collect redacted request outcomes, fixture ID comparisons, socket delivery observations, and persisted job states. A mocked Clerk fixture supports development but does not establish real provider cutover or rollback readiness.
