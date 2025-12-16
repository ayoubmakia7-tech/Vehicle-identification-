
import React, { useState, useEffect, useRef } from 'react';
import { PersonType, Vehicle } from '../types';
import { useVehicle } from '../context/VehicleContext';
import { X, Save, Clock, CheckCircle, ShieldAlert, CreditCard, AlertCircle } from 'lucide-react';
import { isValidPhoneNumber } from '../services/vehicleService';

interface EditVehicleModalProps {
  vehicle: Vehicle;
  onClose: () => void;
  onUpdate: (updatedVehicle: Vehicle) => void;
}

export const EditVehicleModal: React.FC<EditVehicleModalProps> = ({ vehicle, onClose, onUpdate }) => {
  const { dispatch } = useVehicle();
  const [formData, setFormData] = useState<Vehicle>({ ...vehicle });
  const [error, setError] = useState<string | null>(null);
  
  const modalRef = useRef<HTMLDivElement>(null);

  // Focus Management Hook
  useEffect(() => {
    const previousActiveElement = document.activeElement as HTMLElement;
    
    // Focus the vehicle plate input on open
    const firstInput = modalRef.current?.querySelector('input');
    if (firstInput) {
        firstInput.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Restore focus
      if (previousActiveElement) {
          previousActiveElement.focus();
      }
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (formData.contactNumber && !isValidPhoneNumber(formData.contactNumber)) {
        setError('Invalid Phone Number. Please use the format 05XXXXXXXX (e.g., 0501234567).');
        return;
    }

    try {
      dispatch({ type: 'UPDATE_VEHICLE', payload: formData });
      onUpdate(formData);
    } catch (err) {
      console.error(err);
      setError('Failed to update vehicle');
    }
  };

  const toggleBlockStatus = () => {
    const isNowBlocked = !formData.isBlocked;
    setFormData(prev => ({ ...prev, isBlocked: isNowBlocked }));
    // Also update the blacklist
    if (isNowBlocked) {
        dispatch({ type: 'ADD_TO_BLACKLIST', payload: formData.plateNumber });
    } else {
        dispatch({ type: 'REMOVE_FROM_BLACKLIST', payload: formData.plateNumber });
    }
  };

  const toggleGatePass = () => {
      setFormData(prev => ({ ...prev, hasGatePass: !prev.hasGatePass }));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-slate-900 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div 
            ref={modalRef}
            className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl w-full"
            tabIndex={-1}
        >
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
             <h3 className="text-lg leading-6 font-bold text-slate-900" id="modal-title">Edit Vehicle Profile</h3>
             <button onClick={onClose} className="text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded p-1"><X className="w-6 h-6" /></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="px-6 py-6 max-h-[70vh] overflow-y-auto">
              {error && (<div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-sm"><AlertCircle className="w-4 h-4" />{error}</div>)}
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                    <button type="button" className={`p-3 rounded-lg border-2 flex items-center justify-between cursor-pointer transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${formData.isBlocked ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`} onClick={toggleBlockStatus}>
                        <div className="flex items-center gap-2">{formData.isBlocked ? <ShieldAlert className="w-6 h-6 text-red-600" /> : <CheckCircle className="w-6 h-6 text-green-600" />}<div className="text-sm font-bold text-slate-700">Access Status</div></div>
                        <div className={`px-2 py-1 rounded text-[10px] font-bold ${formData.isBlocked ? 'bg-red-200 text-red-800' : 'bg-green-200 text-green-800'}`}>{formData.isBlocked ? 'BLOCKED' : 'ACTIVE'}</div>
                    </button>
                    <button type="button" className={`p-3 rounded-lg border-2 flex items-center justify-between cursor-pointer transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${formData.hasGatePass ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`} onClick={toggleGatePass}>
                        <div className="flex items-center gap-2"><CreditCard className={`w-6 h-6 ${formData.hasGatePass ? 'text-emerald-600' : 'text-slate-400'}`} /><div className="text-sm font-bold text-slate-700">Gate Pass</div></div>
                        <div className={`px-2 py-1 rounded text-[10px] font-bold ${formData.hasGatePass ? 'bg-emerald-200 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>{formData.hasGatePass ? 'YES' : 'NO'}</div>
                    </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2"><label htmlFor="edit-plate" className="block text-sm font-medium text-slate-700 mb-1">VEHICLE</label><input id="edit-plate" type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 font-mono text-lg font-bold uppercase" value={formData.plateNumber} onChange={e => setFormData({...formData, plateNumber: e.target.value.toUpperCase()})} /></div>
                  <div className="col-span-2"><label htmlFor="edit-name" className="block text-sm font-medium text-slate-700 mb-1">Full Name</label><input id="edit-name" type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} /></div>
                  <div><label htmlFor="edit-type" className="block text-sm font-medium text-slate-700 mb-1">Type</label><select id="edit-type" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as PersonType})}>{Object.values(PersonType).map(t => (<option key={t} value={t}>{t}</option>))}</select></div>
                  <div>
                      <label htmlFor="edit-mobile" className="block text-sm font-medium text-slate-700 mb-1">MOBILE</label>
                      <input 
                          id="edit-mobile" 
                          type="text" 
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${error?.includes('Phone') ? 'border-red-500 bg-red-50 text-red-900 placeholder-red-300' : 'border-slate-300'}`}
                          value={formData.contactNumber} 
                          onChange={e => setFormData({...formData, contactNumber: e.target.value})} 
                          placeholder="05XXXXXXXX" 
                      />
                  </div>
                  <div className="col-span-2"><label htmlFor="edit-company" className="block text-sm font-medium text-slate-700 mb-1">Company</label><input id="edit-company" type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} /></div>
                  <div><label htmlFor="edit-room" className="block text-sm font-medium text-slate-700 mb-1">ROOM</label><input id="edit-room" type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" value={formData.roomNumber} onChange={e => setFormData({...formData, roomNumber: e.target.value})} /></div>
                  <div><label htmlFor="edit-purpose" className="block text-sm font-medium text-slate-700 mb-1">PURPOSE</label><input id="edit-purpose" type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" value={formData.purpose} onChange={e => setFormData({...formData, purpose: e.target.value})} /></div>
                </div>
                <div className="border-t border-slate-200 pt-4">
                    <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2"><Clock className="w-4 h-4" /> PROFILE HISTORY</h4>
                    <textarea aria-label="Profile History Notes" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 min-h-[120px] text-sm font-mono" placeholder="Enter notes here..." value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
              <div className="text-xs text-slate-400">ID: {vehicle.id}<br/>Last Updated: {vehicle.lastUpdated ? new Date(vehicle.lastUpdated).toLocaleString() : 'N/A'}</div>
              <div className="flex gap-3"><button type="button" onClick={onClose} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-slate-500">Cancel</button><button type="submit" className="px-6 py-2 bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-700 transition-colors flex items-center gap-2 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"><Save className="w-4 h-4" />Save Changes</button></div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
