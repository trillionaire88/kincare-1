// ---------------------------------------------------------------------------
// Single source of truth for brand, legal entity, support and pricing config.
// Centralised so the same values are used across the app, legal docs, pricing
// page and landing page (and so they can be changed in one place).
//
// NOTE: the legal entity below is the one already wired through this app and
// carries a real ABN. A fleet-wide CONFIG block supplied later used the
// un-customised default "EveryVoice Pty Ltd" with an unfilled ABN/email — that
// is intentionally NOT used here; see BLOCKERS in PRODUCTION_READINESS_REPORT.md.
// ---------------------------------------------------------------------------

export const APP = {
  name: 'KinCare',
  tagline: 'Every child deserves a record that travels with them',
  description:
    'A secure record-keeping and coordination app for foster and kinship carers — daily care logs, health, medications, court dates, life story and care network, all in one portable place.',
  version: '1.0.0',
}

export const LEGAL = {
  entity: 'Every Voice Proprietary Limited',
  abn: '86 768 265 615',
  governingLaw: 'Queensland, Australia',
  copyrightYear: 2026,
  // Used for the click-to-accept consent record. Bump when the Terms materially change.
  termsVersion: '2026-05-21',
  privacyVersion: '2026-05-21',
}

export const CONTACT = {
  // Existing verified address. A dedicated support@ alias can be substituted later.
  supportEmail: 'legal@everyvoice.com.au',
  legalEmail: 'legal@everyvoice.com.au',
}

/** Full legal entity string used in notices, e.g. "Every Voice Proprietary Limited (ABN 86 768 265 615)". */
export const entityWithAbn = `${LEGAL.entity} (ABN ${LEGAL.abn})`

/** Standard copyright line. */
export const copyrightLine = `© ${LEGAL.copyrightYear} ${entityWithAbn}`
