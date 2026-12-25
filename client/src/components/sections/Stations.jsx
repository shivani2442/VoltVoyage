/* global google */
import { useEffect, useState } from 'react';
import { GoogleMap, Marker, DirectionsRenderer, InfoWindow } from '@react-google-maps/api';
import { useGoogleMaps, MapStatus } from '../../context/GoogleMapsContext';
import api from '../../api';
import toast from 'react-hot-toast';
const center = { lat: 37.7937, lng: -122.3965 };
const title = station => station.displayName?.text || 'Charging station';
export default function Stations() {
  const { isLoaded } = useGoogleMaps();
  const [stations, setStations] = useState([]);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [directions, setDirections] = useState(null);
  const [reviews, setReviews] = useState({});
  const [review, setReview] = useState('');
  const [rating, setRating] = useState(5);
  useEffect(() => {
    if (!isLoaded) return;
    let active = true;
    api.get('/places/nearby', { params: center }).then(response => {
      if (active) { setStations(response.data.places || []); setError(''); }
    }).catch(error => { if (active) setError(error.response?.data?.message || 'Unable to load stations'); });
    return () => { active = false; };
  }, [isLoaded]);
  async function route(station) {
    setDirections(null);
    try {
      const result = await new google.maps.DirectionsService().route({
        origin: center, destination: { lat: station.location.latitude, lng: station.location.longitude },
        travelMode: google.maps.TravelMode.DRIVING,
      });
      setDirections(result);
    } catch { toast.error('Unable to find directions to this station'); }
  }
  if (!isLoaded) return <MapStatus />;
  return <div className="space-y-4">
    <p className="text-gray-400">Charging stations within 5 km of the San Francisco demo location. Results follow Google Places ordering; availability is not guaranteed.</p>
    {error && <p role="alert" className="text-yellow-300">{error}</p>}
    <GoogleMap center={center} zoom={13} mapContainerStyle={{ width: '100%', height: '50vh' }}>
      {stations.filter(station => station.location).map(station => <Marker key={station.id}
        position={{ lat: station.location.latitude, lng: station.location.longitude }}
        title={title(station)} onClick={() => { setSelected(station); setReview(''); }} />)}
      {selected && <InfoWindow position={{ lat: selected.location.latitude, lng: selected.location.longitude }} onCloseClick={() => setSelected(null)}>
        <div className="text-black"><strong>{title(selected)}</strong><p>{selected.formattedAddress}</p></div>
      </InfoWindow>}
      {directions && <DirectionsRenderer directions={directions} />}
    </GoogleMap>
    {directions && <p>Distance: {directions.routes[0].legs[0].distance.text} · Duration: {directions.routes[0].legs[0].duration.text}</p>}
    {!error && !stations.length && <p>No stations loaded. Check Google Places configuration or try again later.</p>}
    <div className="grid md:grid-cols-2 gap-4">{stations.map(station => <article key={station.id} className="bg-[#141414] p-5 rounded space-y-2">
      <h2 className="text-lg text-[#44DDA0]">{title(station)}</h2><p>{station.formattedAddress}</p>
      <p>{station.currentOpeningHours?.openNow === undefined ? 'Opening hours unavailable' : station.currentOpeningHours.openNow ? 'Open now' : 'Closed now'}</p>
      <p>Connectors: {station.evChargeOptions?.connectorCount ?? 'Unavailable'}</p>
      {(station.evChargeOptions?.connectorAggregation || []).map((connector, index) =>
        <p key={index}>{connector.type?.replaceAll('_', ' ')} · {connector.maxChargeRateKw ?? 'Unknown'} kW</p>)}
      <button className="bg-[#44DDA0] text-black p-2 rounded" onClick={() => route(station)}>Get Directions</button>
      <button className="border p-2 rounded ml-2" onClick={() => { setSelected(station); setReview(''); }}>Review locally</button>
    </article>)}</div>
    {selected && <div className="bg-[#141414] p-4 rounded space-y-3">
      <h2>Reviews for {title(selected)}</h2><p className="text-gray-400">Session-only demo: reviews are not sent to Google or saved to a database.</p>
      <input aria-label="Review" value={review} onChange={event => setReview(event.target.value)} maxLength={500} placeholder="Your review" className="text-black p-2 rounded" />
      <select aria-label="Rating" value={rating} onChange={event => setRating(Number(event.target.value))} className="text-black p-2 rounded ml-2">
        {[1,2,3,4,5].map(value => <option key={value}>{value}</option>)}
      </select>
      <button className="border p-2 rounded ml-2" onClick={() => {
        if (!review.trim()) return toast.error('Enter a review');
        setReviews(previous => ({ ...previous, [selected.id]: [...(previous[selected.id] || []), { text: review.trim(), rating }] })); setReview('');
      }}>Add Review</button>
      {(reviews[selected.id] || []).map((item, index) => <p key={index}>{item.rating}/5 · {item.text}</p>)}
    </div>}
  </div>;
}
