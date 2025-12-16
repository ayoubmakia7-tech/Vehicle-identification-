import React, { useState, useEffect, useRef } from 'react';
import { PersonType, Vehicle } from '../types';
import { useVehicle } from '../context/VehicleContext';
import { X, ShieldAlert, AlertTriangle } from 'lucide-react';

interface UnauthorizedModalProps {
  initialPlate: string;
  onClose: () => void;
  onSuccess: (vehicle: Vehicle) => void;
}

export const UnauthorizedModal: React.FC<UnauthorizedModalProps> = ({ initialPlate, onClose, onSuccess }) => {
  const [plateNumber] = useState(initialPlate || '');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { dispatch, vehicles } = useVehicle();
  
  const modalRef = useRef<HTMLDivElement>(null);

  // Focus Management Hook
  useEffect(() => {
    const previousActiveElement = document.activeElement as HTMLElement;
    
    // Focus the textarea initially as the plate is read-only
    const firstInput = modalRef.current?.querySelector('textarea');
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
    if (!plateNumber) {
      setError('Plate Number is required.');
      return;
    }
    if (!comment) {
      setError('Please add a comment/reason for marking as unauthorized.');
      return;
    }

    const existing = vehicles.find(v => v.plateNumber.replace(/\s+/g, '') === plateNumber.replace(/\s+/g, ''));
    if (existing && !existing.isBlocked) {
       if(!window.confirm(`Vehicle ${plateNumber} is already registered as ${existing.type}. Do you want to overwrite it and mark it as Blocked?`)) {
         return;
       }
    }

    try {
      const vehicleData: Omit<Vehicle, 'id'> = {
        plateNumber: plateNumber.toUpperCase(),
        fullName: 'Unknown / Unauthorized',
        company: 'Blocked Entry',
        type: PersonType.VISITOR,
        roomNumber: '___',
        contactNumber: '-',
        purpose: 'Unauthorized Entry Attempt',
        isBlocked: true,
        rejectionReason: comment,
        hasGatePass: false,
        notes: `Entry blocked on ${new Date().toLocaleString()}. Reason: ${comment}`,
      };

      dispatch({ type: 'ADD_VEHICLE', payload: vehicleData });
      dispatch({ type: 'ADD_TO_BLACKLIST', payload: plateNumber });
      
      // We don't have the final vehicle object here, but we can pass back the plate
      onSuccess({ ...vehicleData, id: '' });
    } catch (err) {
      console.error(err);
      setError('Failed to record unauthorized vehicle.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-slate-900 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div 
            ref={modalRef}
            className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full"
            tabIndex={-1}
        >
          <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex justify-between items-center">
             <div className="flex items-center gap-2 text-red-700">
                <ShieldAlert className="w-6 h-6" />
                <h3 className="text-lg leading-6 font-bold" id="modal-title">Mark as Unauthorized</h3>
             </div>
             <button onClick={onClose} className="text-red-400 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 rounded p-1"><X className="w-6 h-6" /></button>
          </div>
          <div className="px-6 py-6">
            <p className="text-sm text-slate-500 mb-6">This will create a <strong>BLOCKED</strong> record for the vehicle and add it to the global blacklist. The comment will be stored as the reason.</p>
            {error && (<div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-sm" role="alert"><AlertTriangle className="w-4 h-4" />{error}</div>)}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Plate Number</label>
                 <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 font-mono text-lg font-bold uppercase text-slate-600" value={plateNumber} readOnly />
              </div>
              <div>
                 <label htmlFor="comment" className="block text-sm font-medium text-slate-700 mb-1">Reason / Comment *</label>
                 <textarea id="comment" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 min-h-[100px]" value={comment} onChange={e => setComment(e.target.value)} placeholder="e.g., No ID presented, Rude behavior..." />
              </div>
              <div className="pt-4 flex items-center justify-end gap-3">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-slate-500">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-red-600 rounded-lg text-white font-medium hover:bg-red-700 transition-colors flex items-center gap-2 focus:ring-2 focus:ring-offset-2 focus:ring-red-500"><ShieldAlert className="w-4 h-4" />Block & Save</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};