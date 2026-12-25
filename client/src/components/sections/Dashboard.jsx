import { useState } from 'react';
import Car from '../../assets/Car.png';
import StackedBar from '../../charts/StackedBar';
export default function Dashboard({ data }) {
  const [selectedId, setSelectedId] = useState(null);
  const cars = data?.evs || [];
  const selected = cars.find(car => car.id === selectedId) || cars[0];
  return <div className="space-y-6">
    <section className="p-6 bg-[#141414] rounded-xl space-y-5">
      <h2 className="text-xl">Your electric vehicles</h2>
      {!cars.length ? <p className="text-gray-400">No vehicles yet. Use the + beside My Cars to add your first EV.</p> : <>
        <div className="flex gap-3">{cars.map(car => <button key={car.id} onClick={() => setSelectedId(car.id)}
          className={'p-2 rounded ' + (car.id === selected?.id ? 'bg-[#44DDA0] text-black' : 'bg-[#252525]')}>{car.evName}</button>)}</div>
        <div className="flex flex-wrap items-center gap-8">
          <img src={Car} alt="Electric vehicle illustration" className="w-52" />
          <div><p className="text-2xl">{selected.evName} {selected.evModel}</p><p className="text-gray-400">{selected.evYear} · {selected.evChargingConnector}</p></div>
          <div><p className="text-gray-400">Current charge</p><p className="text-3xl text-[#44DDA0]">{selected.evBatteryCapacity}%</p></div>
          <div><p className="text-gray-400">Full-charge range</p><p className="text-3xl">{selected.evRange} km</p></div>
          <div><p className="text-gray-400">Entered remaining range</p><p className="text-3xl">{selected.evPowerReserve} km</p></div>
        </div>
        <p className="text-sm text-gray-400">Vehicle values are entered by you; this prototype does not connect to live vehicle telemetry.</p>
      </>}
    </section>
    <section className="p-6 bg-[#141414] rounded-xl space-y-4">
      <h2 className="text-xl">Explore VoltVoyage</h2>
      <p>Use Stations to discover chargers near the San Francisco demo location. Use Plan a Trip for driving directions and a simple range estimate.</p>
      <p className="text-gray-400">Station reservations, booking emails, reward balances, and trip history are planned features.</p>
    </section>
    <section className="p-6 bg-[#141414] rounded-xl">
      <h2 className="text-xl">Sample charging distribution</h2>
      <p className="text-gray-400 text-sm">Illustrative values to demonstrate the chart; these are not your charging records.</p>
      <StackedBar />
    </section>
  </div>;
}
