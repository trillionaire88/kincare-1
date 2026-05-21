/**
 * HealthDisclaimer — persistent, non-dismissible disclaimer for health content.
 * Shown on the Care tab health and medications screens per Section 6 (TAG: HEALTH).
 */
export default function HealthDisclaimer() {
  return (
    <div
      role="note"
      aria-label="Health information disclaimer"
      className="mx-4 mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3"
    >
      <p className="text-[11px] text-amber-900 leading-relaxed">
        <strong>Health information only.</strong> Records stored here are for organisational purposes. They are not medical advice and do not replace the guidance of a qualified health professional. In an emergency, call <strong>000</strong>.
      </p>
    </div>
  );
}