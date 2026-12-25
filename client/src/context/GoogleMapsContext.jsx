import { createContext, useContext } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';
const Context = createContext({ isLoaded: false, configured: false });
const libraries = ['places'];
function ConfiguredProvider({ children, apiKey }) {
  const { isLoaded, loadError } = useJsApiLoader({ id: 'voltvoyage-maps', googleMapsApiKey: apiKey, libraries });
  return <Context.Provider value={{ isLoaded, loadError, configured: true }}>{children}</Context.Provider>;
}
export function GoogleMapsProvider({ children }) {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  return key ? <ConfiguredProvider apiKey={key}>{children}</ConfiguredProvider> :
    <Context.Provider value={{ isLoaded: false, configured: false }}>{children}</Context.Provider>;
}
export const useGoogleMaps = () => useContext(Context);
export function MapStatus() {
  const { configured, loadError } = useGoogleMaps();
  return <p className="p-6 text-gray-300">{!configured ? 'Maps are not configured. Add your Google Maps browser key to client/.env (see README).' :
    loadError ? 'Google Maps could not load. Check your key, API access, and network connection.' : 'Loading Google Maps…'}</p>;
}
