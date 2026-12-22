import assert from 'node:assert/strict'
import test from 'node:test'
import { validateSession, summarizeAttendance, formatSessionTime, buildSessionUrl } from '../src/lib/rally.ts'
import { courts, distanceMiles, findCourt } from '../src/lib/courts.ts'

const future = new Date(Date.now() + 86400000).toISOString()
const base = {title:'Saturday doubles',court:'Schenley Park',location:'Pittsburgh, PA',startsAt:future,durationMinutes:90,targetPlayers:4,level:'Intermediate',notes:'Bring balls'}

test('valid session passes input validation',()=>assert.equal(validateSession(base),null))
test('past session rejected',()=>assert.match(validateSession({...base,startsAt:'2025-01-01T00:00:00Z'}),/future/))
test('empty title rejected',()=>assert.match(validateSession({...base,title:'   '}),/title/))
test('invalid target rejected',()=>assert.match(validateSession({...base,targetPlayers:1}),/2–12/))
test('malformed date rejected',()=>assert.match(validateSession({...base,startsAt:'never'}),/future/))
test('unsafe long notes rejected',()=>assert.match(validateSession({...base,notes:'x'.repeat(401)}),/400/))
test('attendance counts exclude another session',()=>assert.deepEqual(summarizeAttendance([
  {sessionId:'a',userId:'1',status:'going'}, {sessionId:'a',userId:'2',status:'maybe'},
  {sessionId:'a',userId:'3',status:'going'}, {sessionId:'b',userId:'4',status:'going'}
], 'a'), {going:2,maybe:1}))
test('invalid date shows safe fallback',()=>assert.equal(formatSessionTime('invalid'), 'Time unavailable'))

test('share link preserves opaque IDs', () => {
  assert.equal(buildSessionUrl('https://rallycircle.app.space', 'a+b/2'), 'https://rallycircle.app.space/rallies?session=a%2Bb%2F2')
})
test('share link uses canonical origin', () => {
  assert.equal(buildSessionUrl('https://rallycircle.app.space/old?x=y', 'id'), 'https://rallycircle.app.space/rallies?session=id')
})
test('duration outside offered options is rejected', () => {
  assert.match(validateSession({...base, durationMinutes:45}), /duration/)
})
test('invalid skill level is rejected', () => {
  assert.match(validateSession({...base, level:'Professional'}), /skill level/)
})

// Court finder (src/lib/courts.ts): distance sorting and the ?court= handoff
// into session creation both depend on this logic, previously untested.
test('distance to the same point is zero', () => {
  const [schenley] = courts
  assert.equal(distanceMiles(schenley, schenley), 0)
})
test('one degree of latitude is about 69.1 miles', () => {
  const [schenley] = courts
  const miles = distanceMiles({ lat: schenley.lat + 1, lng: schenley.lng }, schenley)
  assert.ok(Math.abs(miles - 69.09) < 0.05, `got ${miles}`)
})
test('nearest-court ordering from Schenley is Schenley, Frick, Highland', () => {
  const [schenley] = courts
  const ordered = [...courts]
    .sort((a, b) => distanceMiles(schenley, a) - distanceMiles(schenley, b))
    .map(court => court.id)
  assert.deepEqual(ordered, ['schenley', 'frick', 'highland'])
})
test('antipodal distance stays finite (haversine term is clamped)', () => {
  const [schenley] = courts
  const miles = distanceMiles({ lat: -schenley.lat, lng: schenley.lng + 180 }, schenley)
  assert.ok(Number.isFinite(miles) && miles > 12000, `got ${miles}`)
})
test('findCourt resolves a known id and rejects unknown or missing ids', () => {
  assert.equal(findCourt('frick')?.name, 'Frick Park Clay Courts')
  assert.equal(findCourt('not-a-court'), undefined)
  assert.equal(findCourt(null), undefined)
})
test('court data has unique ids, Pittsburgh coordinates and official booking links', () => {
  assert.equal(new Set(courts.map(court => court.id)).size, courts.length)
  for (const court of courts) {
    assert.ok(court.lat > 40.3 && court.lat < 40.6, `${court.id} latitude`)
    assert.ok(court.lng > -80.1 && court.lng < -79.8, `${court.id} longitude`)
    assert.ok(court.bookingUrl.startsWith('https://pittsburgh.recdesk.com/'), `${court.id} booking URL`)
  }
})
