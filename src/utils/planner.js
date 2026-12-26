import { places } from '../data/planner.js'

const aliases = { Bangalore:'Bengaluru', Mysore:'Mysuru', Cochin:'Kochi', Alappuzha:'Alleppey',
  Madikeri:'Coorg', Mangalore:'Mangaluru', Chikkamagaluru:'Chikmagalur', Calicut:'Kozhikode',
  Thiruvananthapuram:'Trivandrum', Hubli:'Hubballi', Ernakulam:'Kochi' }

function resolve(value) {
  const key = [...Object.keys(places), ...Object.keys(aliases)].find(name =>
    new RegExp('\\b' + name + '\\b','i').test(value))
  return aliases[key] ?? key
}

const dayMs = 86400000
export function plan({start, end, pickup, drop, people}, stops, {suggest = false} = {}) {
  const count = 1 + (Date.parse(end) - Date.parse(start)) / dayMs
  if (!Number.isInteger(count) || count < 1 || count > 31) throw Error('Choose a trip of 1–31 days.')
  if (!Number.isInteger(+people) || +people < 1) throw Error('Enter a whole number of travellers.')
  const from = resolve(pickup), to = resolve(drop)
  if (!from || !to) throw Error('Include a suggested town in your ' + (!from ? 'pickup' : 'drop') + ' location.')
  if (!stops.length) throw Error('Select at least one stop.')
  const distance = (a,b) => {
    const [x,y] = places[a], [u,v] = places[b]
    return 111 * Math.hypot(x-u, (y-v)*Math.cos((x+u)*Math.PI/360))
  }
  // Shortest open path for the selected stops, with fixed endpoints.
  const memo = new Map()
  function route(at, remaining) {
    if (!remaining.length) return {km:distance(at,to), order:[]}
    const key = [at,...remaining].join('|')
    if (!memo.has(key)) {
      let best = {km:Infinity}
      for (const next of remaining) {
        const tail = route(next,remaining.filter(s => s !== next))
        const km = distance(at,next) + tail.km
        if (km < best.km) best = {km, order:[next,...tail.order]}
      }
      memo.set(key,best)
    }
    return memo.get(key)
  }
  // For short stays, start with a smaller set. These stops remain editable.
  let candidates = stops
  if (suggest && stops.length > 2 * count) {
    const detour = stop => distance(from,stop) + distance(stop,to)
    candidates = [...stops].sort((a,b) => detour(a)-detour(b)).slice(0,2*count)
  }
  const {order} = route(from,candidates)
  // Budget more of the day for longer transfers. Weights are planning heuristics, not ETAs.
  let last = from
  const weights = order.map(stop => {
    const weight = 1 + distance(last,stop)/120
    last = stop
    return weight
  })
  weights[weights.length-1] += distance(last,to)/120
  const days = order.map(() => 1)
  for (let i=order.length; i<count; i++) {
    const scores = weights.map((w,j) => w/days[j])
    days[scores.indexOf(Math.max(...scores))]++
  }
  const result = Array.from({length:count}, (_,i) => ({
    date:new Date(Date.parse(start)+i*dayMs).toISOString().slice(0,10), visits:[]
  }))
  let index = 0
  order.forEach((stop,i) => {
    for (let j=0; j<days[i]; j++) {
      const day = result[Math.floor(index++ * count / Math.max(count,order.length))]
      day.visits.push({stop, idea:places[stop][2+j] ?? 'Free time to explore at your own pace'})
    }
  })
  return result.map((day,i) => {
    const origin = i ? result[i-1].visits.at(-1).stop : pickup
    const path = [origin,...day.visits.map(v => v.stop)]
    if (i === count-1) path.push(drop)
    const km = path.slice(1).reduce((sum,s,k) => sum + distance(resolve(path[k]),resolve(s)),0)
    return {...day, path:path.filter((s,k) => s !== path[k-1]), tight:km>180 || day.visits.length>2}
  })
}
