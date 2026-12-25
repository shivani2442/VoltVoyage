/* global google */
import { useRef, useState } from 'react';
import { GoogleMap, Autocomplete, DirectionsRenderer } from '@react-google-maps/api';
import { useGoogleMaps, MapStatus } from '../../context/GoogleMapsContext';
import toast from 'react-hot-toast';

const center = { lat: 37.7937, lng: -122.3965 };
export default function MyTrips({ data }) {
  const { isLoaded } = useGoogleMaps();
  const origin = useRef(null), destination = useRef(null);
  const [directions, setDirections] = useState(null);
  const [leg, setLeg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [vehicleId, setVehicleId] = useState('');
  const cars = data?.evs || [];
  const vehicle = cars.find(car => String(car.id) === vehicleId) || cars[0];
  async function calculate() {
    if (!origin.current?.value.trim() || !destination.current?.value.trim())
      return toast.error('Enter an origin and destination');
    setBusy(true);
    setDirections(null); setLeg(null);
    try {
      const result = await new google.maps.DirectionsService().route({
        origin: origin.current.value, destination: destination.current.value, travelMode: google.maps.TravelMode.DRIVING,
      });
      if (!result.routes[0]?.legs[0]) throw new Error('No route');
      setDirections(result); setLeg(result.routes[0].legs[0]);
    } catch { toast.error('No route found. Check your locations and Directions API access.'); }
    finally { setBusy(false); }
  }
  if (!isLoaded) return <MapStatus />;
  const distanceKm = leg?.distance?.value / 1000;
  // Legacy evBatteryCapacity is the current charge percentage, not kWh.
  const availableKm = vehicle ? Math.min(vehicle.evPowerReserve, vehicle.evRange * vehicle.evBatteryCapacity / 100) : 0;
  return <div className="space-y-4">
    <p className="text-gray-400">Driving directions with a simple range estimate. Charging stops are not planned automatically.</p>
    <div className="flex flex-wrap gap-3 text-black">
      <Autocomplete><input aria-label="Origin" ref={origin} placeholder="Origin" className="p-3 rounded" /></Autocomplete>
      <Autocomplete><input aria-label="Destination" ref={destination} placeholder="Destination" className="p-3 rounded" /></Autocomplete>
      <select aria-label="Vehicle" value={vehicleId || String(cars[0]?.id || '')} onChange={event => setVehicleId(event.target.value)} className="p-3 rounded">
        {cars.length ? cars.map(car => <option key={car.id} value={car.id}>{car.evName} {car.evModel}</option>) : <option>No saved vehicle</option>}
      </select>
      <button disabled={busy} onClick={calculate} className="bg-[#44DDA0] p-3 rounded disabled:opacity-50">{busy ? 'Calculating…' : 'Calculate Route'}</button>
      <button onClick={() => { setDirections(null); setLeg(null); origin.current.value = ''; destination.current.value = ''; }} className="bg-gray-300 p-3 rounded">Clear</button>
    </div>
    {leg && <div className="p-4 bg-[#141414] rounded">
      <p>Distance: {leg.distance.text} · Duration: {leg.duration.text}</p>
      <p>{vehicle ? 'Estimated available range: ' + availableKm.toFixed(1) + ' km. ' +
        (distanceKm <= availableKm ? 'Within entered range.' : 'Charging required; this route exceeds entered range.') : 'Add a vehicle to estimate route feasibility.'}</p>
      <p className="text-sm text-gray-400">Estimate only; weather, terrain, traffic, and charger availability are not modeled.</p>
    </div>}
    <GoogleMap center={center} zoom={12} mapContainerStyle={{ width: '100%', height: '60vh' }}>
      {directions && <DirectionsRenderer directions={directions} />}
    </GoogleMap>
  </div>;
}
