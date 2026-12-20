import { describe, it, expect } from 'vitest';
import { buildPrintableRecord, childName } from './printableRecord';

const data = {
  children: [
    { id: 'c1', first_name: 'Mia', last_name: 'Ng', preferred_name: 'Mimi', allergies: 'Peanuts', photo_url: 'https://x/p.jpg' },
    { id: 'c2', first_name: 'Leo', user_id: 'u' },
  ],
  medications: [{ id: 'm1', child_id: 'c1', name: 'Ventolin <inhaler>', dose: '2 puffs', start_date: '2026-03-01' }],
  dailyLogs: [
    { id: 'd1', child_id: 'c1', log_date: '2026-11-01', mood: 'Happy' },
    { id: 'd2', child_id: 'c1', log_date: '2026-11-03', mood: 'Tired' },
  ],
  incidents: [{ id: 'i1', child_id: 'c2', occurred_at: '2026-10-10T09:00:00Z', description: 'Fell at school' }],
};

describe('printable record', () => {
  const html = buildPrintableRecord(data, { exportedBy: 'Gran', exportedAt: '20 December 2026' });

  it('has a section per child, with only that child\'s records', () => {
    expect(html).toContain('Mimi (Mia Ng)');
    expect(html).toContain('Leo');
    const mia = html.slice(html.indexOf('Mimi (Mia Ng)'), html.indexOf('<h2>Leo'));
    expect(mia).toContain('Peanuts');
    expect(mia).not.toContain('Fell at school');
  });

  it('escapes HTML and hides internal fields like ids and photo links', () => {
    expect(html).toContain('Ventolin &lt;inhaler&gt;');
    expect(html).not.toContain('photo_url');
    expect(html).not.toContain('https://x/p.jpg');
    expect(html).not.toMatch(/>Child id</);
  });

  it('lists newest daily logs first', () => {
    expect(html.indexOf('2026-11-03')).toBeLessThan(html.indexOf('2026-11-01'));
  });

  it('warns that the record is private', () => {
    expect(html).toMatch(/private information about a child in care/);
  });

  it('names children sensibly', () => {
    expect(childName({ first_name: 'Ana' })).toBe('Ana');
    expect(childName({ first_name: 'Ana', preferred_name: 'Ana', last_name: 'B' })).toBe('Ana B');
  });
});
