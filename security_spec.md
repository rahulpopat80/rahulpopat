# Firestore Security Specification (`rahulpopat.in`)

## 1. Data Invariants

1. **Public Portfolio Read, Admin-Only Mutation**: Anyone may read `/projects/{projectId}` and `/settings/portfolio`, but only a verified administrator (`rahuljcombank@gmail.com` with `email_verified == true` or a UID present in `/admins/{uid}` with `email_verified == true`) may create, update, or delete projects or settings.
2. **PII Isolation on Inquiries**: `/inquiries/{inquiryId}` contains sender PII (`name`, `email`). Unauthenticated and non-admin visitors may ONLY `create` a strictly validated inquiry with `read == false` and `createdAt == request.time`. They can NEVER `get`, `list`, `update`, or `delete` inquiries.
3. **Immutable Timestamps & Keys**: `createdAt` is strictly equal to `request.time` on create and immutable on update. All writes enforce strict `hasAll` + `hasOnly` key allowlists and explicit string/list size caps.
4. **No Self-Assigned Admin Privileges**: Non-admin users can never create, update, or delete any document in `/admins/{userId}`.
5. **Path Variable Hardening**: Every single-document target rule enforces `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unverified Admin Email Spoof**: Signed-in user with `email: "rahuljcombank@gmail.com"` and `email_verified: false` attempts to `list` `/inquiries`.
2. **Non-Admin PII Read**: Regular signed-in Google user (`visitor@example.com`, `email_verified: true`) attempts `get` on `/inquiries/inq-1`.
3. **Non-Admin Inquiry List**: Regular signed-in Google user attempts `list` on `/inquiries`.
4. **Shadow Field Injection on Inquiry Create**: Public visitor submits `/inquiries/inq-shadow` with extra ghost field `isVerified: true`.
5. **Pre-Marked Read on Inquiry Create**: Public visitor submits `/inquiries/inq-read` with `read: true` instead of `read: false`.
6. **Forged Timestamp on Inquiry Create**: Public visitor submits `/inquiries/inq-time` with a client-forged `createdAt` timestamp instead of `request.time`.
7. **Oversized Denial-of-Wallet Inquiry**: Public visitor submits `/inquiries/inq-big` with a 5,000-character `message` (exceeding 2,000 max).
8. **Invalid Document ID Poisoning**: Public visitor attempts to create `/inquiries/bad$id..with/chars` or >128-char ID.
9. **Non-Admin Project Tampering**: Regular signed-in user attempts to `create` or `update` `/projects/rahul-popat-finance`.
10. **Admin Inquiry Field Tampering**: Admin attempts to `update` `/inquiries/inq-1` modifying `message` or `createdAt` instead of only `read`.
11. **Self-Assigned Admin Escalation**: Non-admin signed-in user attempts to `create` `/admins/{theirUid}` with `{ role: "admin" }`.
12. **Shadow Field / Oversized Array on Project Write**: Admin attempts to write `/projects/p1` with a ghost field `hiddenFlag: true` or 25 `tools` (exceeding 15 max).
