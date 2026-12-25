import Car from '../../assets/Car.png';
export default function CarDetails() {
  let car;
  try { car = JSON.parse(localStorage.getItem('activeCar')); } catch { car = null; }
  if (!car) return <p className="p-6">Select a vehicle from My Cars.</p>;
  return <div className="p-8 bg-[#141414] rounded flex flex-wrap items-center gap-8">
    <img src={Car} alt="Electric vehicle illustration" className="w-64" />
    <div className="space-y-3"><h2 className="text-2xl">{car.car} {car.model}</h2>
      <p>Current charge: {car.battery}%</p><p>Full-charge range: {car.range} km</p>
      <p className="text-gray-400">Values entered by the vehicle owner.</p>
    </div>
  </div>;
}
