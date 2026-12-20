// Builds a readable, printable record for each child from the carer's data.
//
// KinCare's promise is "a record that travels with the child", but the only
// export was a raw JSON file, which a caseworker, new carer or GP can't read.
// This turns the same data into one plain HTML document, a section per child,
// that can be opened in any browser and printed or saved as a PDF. Every value
// is printed as stored; nothing is summarised.

export const SECTIONS = [
  { key: 'medications', title: 'Medications', date: 'start_date' },
  { key: 'medicationAdministrations', title: 'Medication given', date: 'administered_at' },
  { key: 'appointments', title: 'Health appointments', date: 'appointment_date' },
  { key: 'dailyLogs', title: 'Daily care logs', date: 'log_date' },
  { key: 'incidents', title: 'Incidents', date: 'occurred_at' },
  { key: 'courtDates', title: 'Court dates', date: 'hearing_date' },
  { key: 'visits', title: 'Contact visits', date: 'visit_date' },
  { key: 'caseworkerNotes', title: 'Caseworker notes', date: 'communication_date' },
  { key: 'thingsAboutMe', title: 'Things about me', date: null },
  { key: 'chapters', title: 'Life story', date: null },
  { key: 'memories', title: 'Memory box', date: null },
  { key: 'careTeamContacts', title: 'Care network', date: null },
];

const HIDDEN = new Set([
  'id', 'child_id', 'user_id', 'owner_id', 'created_by', 'created_by_id', 'created_date', 'updated_date',
  'created_at', 'updated_at', 'is_sample', 'photo_url', 'photo_path', 'file_url', 'file_path', 'storage_path',
]);

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const label = (field) => {
  const s = field.replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

function format(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(', ') : null;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function childName(child) {
  const preferred = child?.preferred_name;
  const full = [child?.first_name, child?.last_name].filter(Boolean).join(' ');
  if (preferred && full && preferred !== child.first_name) return `${preferred} (${full})`;
  return full || preferred || 'Unnamed child';
}

function recordTable(record, dateField) {
  const rows = Object.keys(record)
    .filter((k) => !HIDDEN.has(k) && k !== dateField)
    .map((k) => [k, format(record[k])])
    .filter(([, v]) => v !== null)
    .map(([k, v]) => `<tr><th>${escapeHtml(label(k))}</th><td>${escapeHtml(v)}</td></tr>`)
    .join('');
  const heading = dateField && record[dateField] ? `<h4>${escapeHtml(record[dateField])}</h4>` : '';
  return `<div class="rec">${heading}<table>${rows}</table></div>`;
}

function sortRows(rows, dateField) {
  if (!dateField) return rows;
  return [...rows].sort((a, b) => String(b[dateField] ?? '').localeCompare(String(a[dateField] ?? '')));
}

function childSection(child, data) {
  const parts = SECTIONS.map((s) => {
    const rows = (data[s.key] || []).filter((r) => r.child_id === child.id);
    if (rows.length === 0) return '';
    return `<section><h3>${escapeHtml(s.title)} (${rows.length})</h3>${sortRows(rows, s.date).map((r) => recordTable(r, s.date)).join('')}</section>`;
  }).join('');
  return `<article class="child"><h2>${escapeHtml(childName(child))}</h2>${recordTable(child, null)}${parts || '<p class="none">No records yet for this child.</p>'}</article>`;
}

export function buildPrintableRecord(data, { exportedBy, exportedAt }) {
  const children = data.children || [];
  const body = children.length
    ? children.map((c) => childSection(c, data)).join('')
    : '<p class="none">There are no children in this account yet.</p>';
  return `<!doctype html>
<html lang="en-AU"><head><meta charset="utf-8" />
<title>KinCare record</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; max-width: 820px; margin: 40px auto; padding: 0 24px; color: #1a1a1a; line-height: 1.45; }
  header { border-bottom: 2px solid #1a1a1a; padding-bottom: 12px; margin-bottom: 18px; }
  h1 { font-size: 22px; margin: 0 0 6px; } h2 { font-size: 20px; margin: 32px 0 8px; }
  h3 { font-size: 16px; margin: 22px 0 6px; border-bottom: 1px solid #999; padding-bottom: 3px; }
  h4 { font-size: 13px; margin: 10px 0 2px; }
  .meta, .note { font-size: 12px; color: #444; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; }
  th { text-align: left; vertical-align: top; width: 32%; padding: 2px 8px 2px 0; color: #444; font-weight: normal; }
  td { padding: 2px 0; white-space: pre-wrap; word-break: break-word; }
  .rec { page-break-inside: avoid; border-bottom: 1px dotted #ccc; padding-bottom: 4px; }
  .child { page-break-before: always; } .child:first-of-type { page-break-before: auto; }
  .none { color: #666; font-style: italic; }
  @media print { body { margin: 0; } }
</style></head>
<body>
  <header>
    <h1>KinCare record</h1>
    <div class="meta">Prepared by ${escapeHtml(exportedBy || 'the carer')} on ${escapeHtml(exportedAt)}</div>
  </header>
  <p class="note">This record contains private information about a child in care. Share it only with people
  who are entitled to see it, such as the child's caseworker, a new carer or a health professional, and
  follow your agency's rules on sharing case information. Entries are copied exactly as the carer recorded them.</p>
  ${body}
</body></html>`;
}
