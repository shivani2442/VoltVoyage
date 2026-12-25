import { useCallback, useEffect, useState } from 'react';
import { Sidebar, MainModule } from './components';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthModule from './components/auth/AuthModule';
import { ChakraProvider } from '@chakra-ui/react';
import { GoogleMapsProvider } from './context/GoogleMapsContext';
import api from './api';
import toast from 'react-hot-toast';

export default function App() {
  const [active, setActive] = useState('Dashboard');
  const [user, setUser] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const getData = useCallback(async () => {
    if (!user) return;
    try {
      const [profile, evs] = await Promise.all([api.get('/user/' + user.id), api.get('/evs/' + user.id)]);
      setData({ ...profile.data, evs: evs.data });
    } catch (error) {
      if (error.response?.status === 401) setUser(null);
      else toast.error('Unable to load your vehicles. Check the API connection.');
    }
  }, [user]);
  useEffect(() => {
    // Retire the prototype's client-side login flag and cached profile data.
    for (const key of ['user', 'data', 'activeCar']) localStorage.removeItem(key);
    api.get('/auth/me').then(response => setUser(response.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  useEffect(() => { setActive('Dashboard'); if (user) getData(); else setData(null); }, [user, getData]);
  if (loading) return <div className="p-8 text-white bg-[#0F0F0F] min-h-screen">Loading VoltVoyage…</div>;
  return <ChakraProvider><GoogleMapsProvider>
    <div className="h-screen w-screen overflow-hidden flex items-center justify-center bg-[#0F0F0F] text-white font-pops">
      <BrowserRouter><Routes>
        <Route path="/" element={user ? <div className="w-full h-full overflow-hidden flex items-center justify-center">
          <Sidebar active={active} getData={getData} data={data} setActive={setActive} />
          <MainModule user={user} setUser={setUser} active={active} data={data} />
        </div> : <Navigate to="/auth" replace />} />
        <Route path="/auth" element={user ? <Navigate to="/" replace /> : <AuthModule setUser={setUser} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></BrowserRouter>
    </div>
  </GoogleMapsProvider></ChakraProvider>;
}
