
import React, { useState, useEffect, useRef } from 'react';
import { PersonType, Vehicle } from '../types';
import { useVehicle } from '../context/VehicleContext';
import { X, Save, AlertCircle, TrendingUp } from 'lucide-react';
import { normalizePlate, cleanPhoneNumber, isValidPhoneNumber } from '../services/vehicleService';
import { CompanySuggestionService } from '../services/companySuggestionService';

interface RegistrationFormProps {
  initialPlate?: string;
  onClose: () => void;
  onSuccess: (vehicle: Vehicle) => void;
}

export const RegistrationForm: React.FC<RegistrationFormProps> = ({ initialPlate, onClose, onSuccess }) => {
  const { dispatch, vehicles, blacklist } = useVehicle();
  const [formData, setFormData] = useState({
    fullName: '',
    plateNumber: initialPlate || '',
    contactNumber: '',
    type: PersonType.VISITOR,
    company: '',
    roomNumber: '',
    purpose: '',
  });
  const [error, setError] = useState<string | null>(null);
  
  // Autocomplete State
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionService = CompanySuggestionService.getInstance();
  
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousActiveElement = document.activeElement as HTMLElement;
    const firstInput = modalRef.current?.querySelector('input');
    if (firstInput) firstInput.focus();

    // Init suggestions service
    suggestionService.getSuggestions('', 5).then(setSuggestions);

    return () => {
      if (previousActiveElement) previousActiveElement.focus();
    };
  }, []);

  const handleCompanyChange = async (value: string) => {
    setFormData(prev => ({ ...prev, company: value }));
    
    if (value.length >= 1) {
      const newSuggestions = await suggestionService.getSuggestions(value);
      setSuggestions(newSuggestions);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSuggestionSelect = (suggestion: any) => {
    setFormData(prev => ({ ...prev, company: suggestion.name }));
    setShowSuggestions(false);
    suggestionService.learnCompanyUsage(suggestion.name);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Learn company usage
    if (formData.company) {
        suggestionService.learnCompanyUsage(formData.company);
    }

    const cleanPlate = normalizePlate(formData.plateNumber);
    const cleanPhone = cleanPhoneNumber(formData.contactNumber);

    if (!formData.fullName || !cleanPlate) {
      setError('Name and Vehicle Number are required.');
      return;
    }

    if (blacklist.includes(cleanPlate)) {
        setError('Cannot register this vehicle. Plate number is on the Restricted/Blocked list.');
        return;
    }

    const existing = vehicles.find(v => normalizePlate(v.plateNumber) === cleanPlate);
    if (existing) {
       setError(`Vehicle ${cleanPlate} is already registered as a ${existing.type}.`);
       return;
    }
    
    if (formData.contactNumber && !isValidPhoneNumber(formData.contactNumber)) {
        setError('Invalid Phone Number. Please use the format 05XXXXXXXX (e.g., 0501234567).');
        return;
    }

    try {
      const vehicleData: Omit<Vehicle, 'id'> = {
        ...formData,
        plateNumber: cleanPlate,
        contactNumber: cleanPhone,
        fullName: formData.fullName.toUpperCase(),
        company: formData.company.toUpperCase(),
        purpose: formData.purpose.toUpperCase(),
      };
      
      dispatch({ type: 'ADD_VEHICLE', payload: vehicleData });
      onSuccess({ ...vehicleData, id: '' });
    } catch (err) {
      setError('Failed to register vehicle.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-slate-900 bg-opacity-75 transition-opacity" onClick={onClose}></div>
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
        <div ref={modalRef} className="inline-block align-bottom bg-white rounded-2xl text-left overflow-visible shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
             <h3 className="text-lg leading-6 font-bold text-slate-900">Register New Vehicle</h3>
             <button onClick={onClose} className="text-slate-400 hover:text-slate-600 rounded p-1"><X className="w-6 h-6" /></button>
          </div>
          <div className="px-6 py-6">
            {error && (<div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-sm"><AlertCircle className="w-4 h-4" />{error}</div>)}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">VEHICLE *</label>
                    <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-lg font-bold uppercase" value={formData.plateNumber} onChange={e => setFormData({...formData, plateNumber: e.target.value.toUpperCase()})} placeholder="Vehicle Number" />
                </div>
                <div className="col-span-2"><label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label><input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} placeholder="John Doe" /></div>
                
                {/* Enhanced Company Input with Autocomplete */}
                <div className="col-span-2 relative">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
                    <input 
                        type="text" 
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg" 
                        value={formData.company} 
                        onChange={e => handleCompanyChange(e.target.value)} 
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        placeholder="Company Name" 
                        autoComplete="off"
                    />
                    {showSuggestions && suggestions.length > 0 && (
                        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-48 overflow-auto">
                            {suggestions.map((s, i) => (
                                <div key={i} className="px-4 py-2 hover:bg-blue-50 cursor-pointer flex justify-between items-center text-sm" onClick={() => handleSuggestionSelect(s)}>
                                    <span className="font-medium text-slate-700">{s.name}</span>
                                    {s.frequency > 5 && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded flex items-center gap-1"><TrendingUp className="w-3 h-3"/> Popular</span>}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div><label className="block text-sm font-medium text-slate-700 mb-1">Type</label><select className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as PersonType})}><option value={PersonType.VISITOR}>VISITOR</option><option value={PersonType.RESIDENT}>RESIDENT</option></select></div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">MOBILE</label>
                    <input 
                        type="text" 
                        className={`w-full px-3 py-2 border rounded-lg ${error?.includes('Phone') ? 'border-red-500 bg-red-50 text-red-900 placeholder-red-300' : 'border-slate-300'}`} 
                        value={formData.contactNumber} 
                        onChange={e => setFormData({...formData, contactNumber: e.target.value})} 
                        placeholder="05XXXXXXXX" 
                    />
                </div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">ROOM</label><input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg" value={formData.roomNumber} onChange={e => setFormData({...formData, roomNumber: e.target.value})} placeholder="Room / Location" /></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Purpose</label><input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg" value={formData.purpose} onChange={e => setFormData({...formData, purpose: e.target.value})} placeholder="Meeting..." /></div>
              </div>
              <div className="pt-4 flex items-center justify-end gap-3">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit" className="px-6 py-2 bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"><Save className="w-4 h-4" />Register Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
