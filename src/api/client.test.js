import { describe, it, expect } from 'vitest'
import { api, parseOrder, isBackendConfigured, normalizeWrite } from './client'

describe('parseOrder', () => {
  it('returns null for no order', () => {
    expect(parseOrder()).toBeNull()
    expect(parseOrder('')).toBeNull()
  })
  it('treats a leading "-" as descending', () => {
    expect(parseOrder('-created_date')).toEqual({ col: 'created_date', ascending: false })
    expect(parseOrder('-log_date')).toEqual({ col: 'log_date', ascending: false })
  })
  it('treats a bare field as ascending', () => {
    expect(parseOrder('sort_order')).toEqual({ col: 'sort_order', ascending: true })
  })
})

describe('normalizeWrite', () => {
  it('turns empty strings into null (Postgres rejects "" for date/number cols)', () => {
    expect(normalizeWrite({ dob: '2015-06-15', placement_start_date: '', hours: '' }))
      .toEqual({ dob: '2015-06-15', placement_start_date: null, hours: null })
  })
  it('leaves non-empty values, false, 0 and null untouched', () => {
    expect(normalizeWrite({ a: 'x', b: 0, c: false, d: null, e: 'yes' }))
      .toEqual({ a: 'x', b: 0, c: false, d: null, e: 'yes' })
  })
  it('passes through non-object inputs unchanged', () => {
    expect(normalizeWrite(undefined)).toBeUndefined()
    expect(normalizeWrite(null)).toBeNull()
  })
})

describe('entities adapter surface', () => {
  const expected = [
    'Child', 'Medication', 'MedicationAdministration', 'HealthAppointment',
    'CourtDate', 'ContactVisit', 'CaseworkerNote', 'CareTeamContact',
    'DailyCareLog', 'Incident', 'LifeStoryChapter', 'MemoryBoxItem',
    'ThingsAboutMe', 'HouseholdMember', 'SupportRequest', 'CarerWellbeing',
    'AppFeedback', 'AccountDeletionRequest',
  ]

  it('exposes every entity the app uses', () => {
    for (const name of expected) {
      expect(api.entities[name], `missing entity ${name}`).toBeDefined()
    }
  })

  it('each entity exposes the CRUD methods the app calls', () => {
    for (const name of expected) {
      const e = api.entities[name]
      expect(typeof e.list).toBe('function')
      expect(typeof e.filter).toBe('function')
      expect(typeof e.create).toBe('function')
      expect(typeof e.update).toBe('function')
    }
  })
})

describe('graceful degradation when backend is not configured', () => {
  it('reports not configured in the test environment (no env keys)', () => {
    expect(isBackendConfigured()).toBe(false)
  })

  it('throws a clear, catchable error instead of crashing', async () => {
    await expect(api.entities.Child.list()).rejects.toThrow(/not configured/i)
    await expect(api.auth.me()).rejects.toThrow(/not configured/i)
  })
})
