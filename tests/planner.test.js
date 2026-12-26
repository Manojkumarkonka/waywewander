import test from 'node:test'
import assert from 'node:assert/strict'
import trips from '../src/data/trips.json' with {type:'json'}
import {packageStops} from '../src/data/planner.js'
import {plan} from '../src/utils/planner.js'

const fields = {start:'2027-01-30',end:'2027-02-02',pickup:'Kochi Airport',drop:'Kochi',people:'2'}
for (const trip of trips) {
  test(trip.id, () => {
    const stops = packageStops(trip.location)
    assert.ok(stops.length)
    const days = plan({...fields,pickup:stops[0],drop:stops[0]},stops)
    assert.equal(days.length,4)
    assert.equal(days.at(-1).date,fields.end)
    assert.deepEqual(new Set(days.flatMap(d=>d.visits.map(v=>v.stop))),new Set(stops))
    assert.ok(days.every(d=>d.visits.length && d.visits.every(v=>v.idea)))
  })
}
test('fixed endpoints determine direction',()=>{
  const visits = plan({...fields,drop:'Thekkady'},['Thekkady','Munnar','Kochi'])
  assert.equal(visits[0].visits[0].stop,'Kochi')
  assert.equal(visits.at(-1).visits.at(-1).stop,'Thekkady')
})
test('same-day trip with airport and alias',()=>{
  const days = plan({...fields,end:fields.start,drop:'Cochin'},['Munnar','Thekkady','Alleppey'])
  assert.equal(days.length,1)
  assert.ok(days[0].tight)
  assert.equal(days[0].path.at(-1),'Cochin')
})
test('invalid requests rejected',()=>{
  for (const change of [{end:'2026-12-01'},{end:'2027-05-01'},{pickup:'unknown'},{people:'0'},{people:'2.5'}]) {
    assert.throws(()=>plan({...fields,...change},['Munnar']))
  }
})
test('short trips suggest fewer stops with full selection still available',()=>{
  const input = {...fields,end:fields.start}
  const stops = ['Kochi','Munnar','Alleppey','Thekkady']
  assert.equal(plan(input,stops,{suggest:true})[0].visits.length,2)
  assert.equal(plan(input,stops)[0].visits.length,4)
})
