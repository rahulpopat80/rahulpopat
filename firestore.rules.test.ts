/**
 * Static and structural verification suite for Firestore Security Rules invariants
 * against the Dirty Dozen payloads in security_spec.md.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(import.meta.dirname, 'firestore.rules');
const blueprintPath = path.resolve(import.meta.dirname, 'firebase-blueprint.json');

test('firestore.rules enforces default-deny catch-all, email_verified admin gate, and all blueprint collections', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
    firestore: Record<string, unknown>;
  };

  // Global safety net & rules v2
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);

  // Dirty Dozen #1: Email spoofing guard (must require email_verified == true)
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /rahuljcombank@gmail\.com/);

  // Dirty Dozen #2 & #3: Inquiries PII read/list restricted strictly to isAdmin()
  assert.match(rules, /match \/inquiries\/\{inquiryId\}[\s\S]*?allow get:\s*if\s*isVerifiedUser\(\)\s*&&\s*isValidId\(inquiryId\)\s*&&\s*isAdmin\(\);/);
  assert.match(rules, /match \/inquiries\/\{inquiryId\}[\s\S]*?allow list:\s*if\s*isAdmin\(\);/);

  // Dirty Dozen #4, #5, #6, #7: Strict inquiry create validation (hasOnly, read == false, createdAt == request.time, size caps)
  assert.match(rules, /isValidInquiryCreate\(incoming\(\)\)/);
  assert.match(rules, /data\.read\s*==\s*false/);
  assert.match(rules, /data\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /isNonEmptyString\(data\.message,\s*5,\s*2000\)/);

  // Dirty Dozen #8: Path variable hardening
  assert.match(rules, /function isValidId\(id\)/);

  // Dirty Dozen #9 & #12: Projects mutation restricted to isVerifiedUser() + isValidProject() + isAdmin() + strict array limits
  assert.match(rules, /match \/projects\/\{projectId\}[\s\S]*?allow create:\s*if\s*isVerifiedUser\(\)[\s\S]*?isValidId\(projectId\)[\s\S]*?isValidProject\(incoming\(\)\)[\s\S]*?isAdmin\(\);/);
  assert.match(rules, /isBoundedStringList\(data\.tools,\s*15,\s*60\)/);

  // Dirty Dozen #10: Admin inquiry update locked to 'read' key only + immutable createdAt
  assert.match(rules, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['read'\]\)/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*existing\(\)\.createdAt/);

  // Dirty Dozen #11: Admins collection blocks self-assignment
  assert.match(rules, /match \/admins\/\{userId\}[\s\S]*?allow create:\s*if\s*isVerifiedUser\(\)[\s\S]*?isAdmin\(\);/);

  // Every collection in firebase-blueprint.json has a matching rule block
  for (const collectionPath of Object.keys(blueprint.firestore)) {
    const rootSegment = collectionPath.split('/').filter(Boolean)[0];
    assert.ok(
      rules.includes(`match /${rootSegment}/`),
      `Expected firestore.rules to secure /${rootSegment}/`,
    );
  }
});
