import { useState } from 'react'
import { FaWhatsapp, FaMapMarkerAlt } from 'react-icons/fa'
import { brand } from '../../data/siteContent.js'
import { places, packageStops } from '../../data/planner.js'
import { plan } from '../../utils/planner.js'
import './TripPlanner.css'

function mapLink(path) {
  const coordinates = path.map(p => encodeURIComponent(p + ', India'))
  return path.length === 1
    ? 'https://www.google.com/maps/search/?api=1&query=' + coordinates[0]
    : 'https://www.google.com/maps/dir/?api=1&origin=' + coordinates[0] +
      '&destination=' + coordinates.at(-1) + '&travelmode=driving' +
      (path.length > 2 ? '&waypoints=' + coordinates.slice(1,-1).join('%7C') : '')
}

export default function TripPlanner({trip}) {
  const options = packageStops(trip.location)
  const [selected,setSelected] = useState(options)
  const [request,setRequest] = useState(null)
  const [error,setError] = useState('')
  const [start,setStart] = useState('')
  const today = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
  if (!options.length) return null

  function generate(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    try {
      const draft = plan(fields,options,{suggest:true})
      setSelected([...new Set(draft.flatMap(day => day.visits.map(v => v.stop)))])
      setRequest(fields)
    } catch (e) {
      setError(e.message)
    }
  }
  const days = request ? plan(request,selected) : []
  const message = request && [
    'Hi WayWeWander! Please quote for my customised ' + trip.title,
    request.start + ' to ' + request.end + ' · ' + request.people + ' travellers',
    'Pickup: ' + request.pickup, 'Drop: ' + request.drop,
    ...days.map((d,i) => 'Day ' + (i+1) + ': ' + d.visits.map(v => v.stop).join(' → '))
  ].join('\n')

  return <section className="container planner" id="planner">
    <span className="eyebrow">Custom trip</span>
    <h2>Plan your own route</h2>
    <p>{trip.location}</p>
    <form onSubmit={generate} onChange={() => {setRequest(null); setError('')}}>
      <fieldset>
        <legend>Travel dates</legend>
        <input type="date" aria-label="Start date" required name="start" min={today}
          onChange={e => setStart(e.target.value)}/>
        <input type="date" aria-label="End date" required name="end" min={start || today}/>
      </fieldset>
      {['pickup','drop'].map(name => <label key={name}>
        {name === 'pickup' ? 'Pickup' : 'Drop'}
        <input name={name} list="planner-towns" required maxLength={90} placeholder="Town or airport"/>
      </label>)}
      <datalist id="planner-towns">{Object.keys(places).sort().map(p => <option value={p} key={p}/>)}</datalist>
      <label>Travellers<input required name="people" type="number" min="1" defaultValue="2"/></label>
      <button className="btn btn--primary">Generate itinerary</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {request && <div className="planner-result">
      <div aria-live="polite">
        <h3>{days.length} {days.length === 1 ? 'day' : 'days'} · {request.people} {+request.people === 1 ? 'traveller' : 'travellers'}</h3>
        <p>{+request.people <= 3 ? 'Sedan' : +request.people <= 6 ? 'MPV' : 'Group transport'} suggested, subject to luggage and availability.</p>
      </div>
      {options.length > 1 && <>
        <strong>Choose stops to include</strong>
        {options.length > 2 * days.length && <p>We’ve suggested fewer stops for your dates. You can adjust them below.</p>}
        <div className="planner-options">{options.map(p => {
          const active = selected.includes(p)
          return <button key={p} aria-pressed={active} disabled={active && selected.length===1}
            onClick={() => setSelected(active ? selected.filter(s => s !== p) : [...selected,p])}>
            {active ? '✓ ' : '+ '}{p}
          </button>
        })}</div>
      </>}
      <p>Draft based on town centres and straight-line distances. Check driving routes, permits, seasonal access and opening hours before booking.</p>
      <ol>{days.map((day,i) => <li key={day.date}>
        <span>Day {i+1} · {new Date(day.date).toLocaleDateString('en-IN',{timeZone:'UTC',month:'short',day:'numeric'})}</span>
        <div>
          <strong>{day.path.join(' → ')}</strong>
          {day.tight && <p className="planner-warning">Tight schedule. Allow for travel first and consider more days or fewer stops.</p>}
          {day.visits.map(v => <p key={v.stop}>{v.stop} · {v.idea}</p>)}
        </div>
        <a href={mapLink(day.path)} target="_blank" rel="noreferrer"><FaMapMarkerAlt/> Google Maps</a>
      </li>)}</ol>
      <a className="btn btn--primary" href={brand.whatsappUrls[0]+'?text='+encodeURIComponent(message)}
        target="_blank" rel="noreferrer"><FaWhatsapp/> Request a quote on WhatsApp</a>
    </div>}
  </section>
}
