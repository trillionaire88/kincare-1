/**
 * LegalDisclaimer — persistent disclaimer for court/legal content.
 * Shown on the Court & Case tab per Section 6 (TAG: LEGAL).
 */
export default function LegalDisclaimer() {
  return (
    <div
      role="note"
      aria-label="Legal information disclaimer"
      className="mx-4 mt-3 bg-blue-50 border border-blue-200 rounded-xl p-3"
    >
      <p className="text-[11px] text-blue-900 leading-relaxed">
        <strong>General information only.</strong> Court and legal records stored here do not constitute legal advice. Laws vary by jurisdiction. Always consult a qualified lawyer about your specific situation.
      </p>
    </div>
  );
}