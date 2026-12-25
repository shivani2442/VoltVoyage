import { useState } from 'react';
import { Dashboard, MyTrips, Stations, CarDetails } from './sections';
import CarbonFootprint from './sections/CarbonFootprint';
import Trip from './sections/Trip';
import api from '../api';
import toast from 'react-hot-toast';
export default function MainModule({ data, user, setUser, active }) {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      await api.post('/auth/logout');
      localStorage.removeItem('activeCar');
      setUser(null); toast.success('Logged out successfully');
    } catch { toast.error('Logout failed. Check the API connection.'); }
    finally { setBusy(false); }
  }
  const sections = {
    Dashboard: <Dashboard data={data} />, Stations: <Stations />, 'Plan a Trip': <MyTrips data={data} />,
    'Car Details': <CarDetails />, 'Carbon Footprint': <CarbonFootprint />, 'My Trip': <Trip />,
  };
  return <main className="min-w-0 w-full h-screen flex flex-col p-5 gap-4">
    <header className="flex justify-between items-center gap-4 py-5">
      <h1 className="text-3xl font-semibold">{active}</h1>
      <div className="flex items-center gap-4"><span className="text-[#44DDA0]">{user?.name}</span>
        <button disabled={busy} onClick={logout} className="border border-gray-600 rounded px-3 py-2">{busy ? 'Logging out…' : 'Log out'}</button></div>
    </header>
    <div className="flex-1 overflow-y-auto">{sections[active] || sections.Dashboard}</div>
  </main>;
}
