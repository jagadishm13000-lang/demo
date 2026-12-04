// Dirty Dozen Firestore Rules Verification Spec
// Validates that all 12 adversarial payloads fail with PERMISSION_DENIED under firestore.rules.

export const DIRTY_DOZEN_SCENARIOS = [
  { id: 1, name: 'Shadow Field Injection on Node Create', path: 'infrastructure_nodes/BLR-TRF-99', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Self-Assigned Admin Privilege Escalation', path: 'users/attacker_uid', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Role Tampering via User Update', path: 'users/attacker_uid', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Email Spoofing Without Verification', path: 'infrastructure_nodes/BLR-TRF-01', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'PII Scraping on Contact Submissions', path: 'contact_submissions', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'PII Blanket List on Users', path: 'users', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'PII Get of Another User', path: 'users/victim_uid', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID Poisoning', path: 'infrastructure_nodes/bad$id', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Resource Exhaustion (Oversized Description)', path: 'infrastructure_nodes/BLR-TRF-01', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Value Type Poisoning on Update', path: 'infrastructure_nodes/BLR-TRF-01', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Timestamp Forgery on Contact Create', path: 'contact_submissions/sub_1', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Terminal Alert Mutation by Non-Admin', path: 'city_alerts/alert_1', expected: 'PERMISSION_DENIED' },
] as const;
