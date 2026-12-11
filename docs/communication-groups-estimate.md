# Communication groups: build estimate (Round 1, Track E)

Status today: no backend. The staff app's Messages / Communication / Community pages are prototype sample data (design `CGR` and `GROUPS` arrays); in live mode they now show "Coming soon" for every role.

## Scope assumed

Text-only groups (design v2): default groups (All Staff, Whole School), custom groups created by Principal/VP/Admin, members = staff and students (parents later), per-group "who can send" (admins only / everyone / selected), read receipts out of scope for V1.

## Estimate: 13 to 18 working days, one developer

| Part                                                                                                 | Days   |
| ---------------------------------------------------------------------------------------------------- | ------ |
| Data model, migration, RLS, seed/default groups                                                      | 2      |
| API (CRUD groups, members, messages, unread counts, rate limits), OpenAPI, permissions               | 3 to 4 |
| Realtime delivery (SSE or WebSocket) plus push notifications (Expo push, device tokens, quiet hours) | 3 to 4 |
| Moderation and child-safety tooling                                                                  | 2 to 3 |
| Staff web wiring (bridge + patches, replacing sample data), Student App screens, Expo WebView        | 2 to 3 |
| Tests (API, RLS, journeys, bridge, proofs) and hardening                                             | 2 to 3 |

Parents' app and file/photo attachments are not included (add 4 to 6 days; attachments also raise the safety bar a lot).

## Backend

Tables (all school-scoped, `school_id` + RLS like the rest):

- `comm_groups` (id, school_id, name, kind default|custom, send_policy admin|all|selected, created_by, archived_at)
- `comm_group_members` (group_id, user_id/student_id, role member|sender|admin, added_by, removed_at); default-group membership computed or synced on user create/deactivate
- `comm_messages` (id, group_id, sender_id, body text <= 1000, created_at, deleted_at, deleted_by, delete_reason)
- `comm_read_state` (group_id, user_id, last_read_message_id) for unread badges
- `comm_reports` (message_id, reporter_id, reason, status, resolved_by)
- `device_tokens` (user_id, token, platform) if push is built
  Endpoints: `GET/POST /groups`, `PATCH/DELETE /groups/:id`, `PUT/DELETE /groups/:id/members`, `GET /groups/:id/messages?cursor`, `POST /groups/:id/messages`, `DELETE /messages/:id` (moderator), `POST /messages/:id/report`, `POST /groups/:id/read`, `GET /groups/unread`, plus an event stream `GET /groups/stream`. All writes audited.

## Realtime and push

SSE per user is the cheapest start (single API instance; Redis pub/sub or Postgres LISTEN/NOTIFY once more than one instance runs on Render). Push via Expo for staff/student apps with token registration, per-group mute, and no message text in the push for students (generic "New message"). Polling every 15 to 30 s is an acceptable V1 fallback and saves about 3 days.

## Moderation and safety

- Students are minors: no student-to-student or student-to-staff direct messages; student send rights only in groups a teacher/admin created with send_policy that allows it; default "students read only".
- Staff can delete any message in their groups; Principal/VP can delete anywhere; soft delete keeps the body for the audit trail for a retention period.
- Report button, profanity/phone-number/link filter (text only, no attachments, no links rendered), rate limit (e.g. 20 msgs/min), mute/remove member, group archive.
- Immutable audit of create/add/remove/delete/report; Principal moderation queue screen.

## DPDP Act 2023 and child-safety

- Students under 18: verifiable parental consent before processing a child's data in a chat feature, no tracking/behavioural ads, no processing detrimental to the child. Consent must be recorded and revocable; confirm with the school's DPA whether existing admission consent covers messaging.
- Data minimisation and purpose limitation: school-only groups, no external members, no export of chats by members.
- Retention and erasure: defined retention (e.g. end of academic year + N months), delete on student exit/withdrawal of consent, honour correction/erasure requests; breach notification path covers message content.
- Notice to data principals (privacy notice update), data-processor terms with push provider (Expo/FCM) and hosting.
- Message bodies encrypted at rest (platform level) and never logged; pushes carry no content for students.
- Legal/policy review needed before enabling student participation: this is a product decision, not only an engineering one.

## Tests

API unit + e2e per endpoint, RLS tests (cross-school and non-member isolation; the project's rule is never to weaken RLS), permission matrix per role and send_policy, rate limit and moderation flows, an extra multi-role journey (admin creates group, teacher sends, student reads, report and delete), bridge tests, proof:off (pixel identical) and proof:live structure, push token and realtime reconnect tests, load check at one school (about 1,500 users, 50 groups).

## Order of work

1. Schema + RLS + API for staff-only groups, polling. 2. Staff web wiring. 3. Push and SSE. 4. Moderation/reporting. 5. Student read-only groups after consent flow is approved. 6. Parents later.
