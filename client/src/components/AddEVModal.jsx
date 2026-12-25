import { useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
const initial = { evName: '', evModel: '', evYear: '', evBatteryCapacity: '', evRange: '', evPowerReserve: '', evChargingConnector: '' };
const fields = [
  ['evName', 'Vehicle name', 'text'], ['evModel', 'Model', 'text'], ['evYear', 'Year', 'number', 1990, new Date().getFullYear() + 2],
  ['evBatteryCapacity', 'Current charge (%)', 'number', 0, 100], ['evRange', 'Full-charge range (km)', 'number', 1, 2000],
  ['evPowerReserve', 'Remaining range (km)', 'number', 0, 2000], ['evChargingConnector', 'Charging connector', 'text'],
];
export default function AddEVModal({ isOpen, getData, onClose }) {
  const [form, setForm] = useState(initial), [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true);
    try {
      const body = { ...form };
      for (const [name, , type] of fields) if (type === 'number') body[name] = Number(body[name]);
      await api.post('/evs', body);
      await getData(); setForm(initial); onClose(); toast.success('EV added successfully');
    } catch (error) { toast.error(error.response?.data?.message || 'Failed to add EV'); }
    finally { setBusy(false); }
  }
  if (!isOpen) return null;
  return <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="add-ev-title">
    <div className="bg-white p-6 rounded-lg text-black max-h-[90vh] overflow-auto">
      <h2 id="add-ev-title" className="text-2xl font-bold mb-4">Add New EV</h2>
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        {fields.map(([name, label, type, min, max]) => <label key={name} className="block">{label}
          <input required name={name} type={type} min={min} max={max} maxLength={type === 'text' ? 100 : undefined}
            value={form[name]} onChange={event => setForm(previous => ({ ...previous, [name]: event.target.value }))}
            className="block w-full border border-gray-300 rounded p-2" /></label>)}
        <div className="col-span-2 flex justify-end gap-3">
          <button disabled={busy} type="submit" className="bg-[#44DDA0] rounded px-4 py-2">{busy ? 'Saving…' : 'Add'}</button>
          <button disabled={busy} type="button" onClick={onClose} className="bg-gray-300 rounded px-4 py-2">Cancel</button>
        </div>
      </form>
    </div>
  </div>;
}
