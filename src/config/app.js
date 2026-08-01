// ---------------------------------------------------------------------------
// Single source of truth for brand, legal entity, support and pricing config.
// Centralised so the same values are used across the app, legal docs, pricing
// page and landing page (and so they can be changed in one place).
//
// NOTE: entity + ABN are the owner-confirmed identity for Every Voice Pty Ltd
// (ABN 37 696 098 218). This resolves the earlier discrepancy where the legal
// pages carried a different, unverified ABN. A lawyer should still confirm the
// exact registered-name rendering on the legal pages before launch
// (see PLATFORM_STATUS.md / HUMAN_ACTIONS.md).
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
  abn: '37 696 098 218',
  governingLaw: 'Queensland, Australia',
  copyrightYear: 2026,
  // Used for the click-to-accept consent record. Bump when the Terms materially change.
  termsVersion: '2026-05-21',
  privacyVersion: '2026-05-21',
}

export const CONTACT = {
  // Owner-confirmed live mailboxes. Support/help/billing enquiries go to the
  // general inbox; security, privacy-rights, takedown and data-subject requests
  // go to the director inbox.
  supportEmail: 'voicetoaction@outlook.com',
  legalEmail: 'everyvoicedirector@outlook.com',
}

/** Full legal entity string used in notices, e.g. "Every Voice Proprietary Limited (ABN 37 696 098 218)". */
export const entityWithAbn = `${LEGAL.entity} (ABN ${LEGAL.abn})`

/** Standard copyright line. */
export const copyrightLine = `© ${LEGAL.copyrightYear} ${entityWithAbn}`
