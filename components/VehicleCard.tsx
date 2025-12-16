
import React, { useState } from 'react';
import { Vehicle, PersonType } from '../types';
import { User, Phone, Briefcase, MapPin, AlertTriangle, CheckCircle, CarFront, Info, Edit, Clock, CreditCard } from 'lucide-react';

interface VehicleCardProps {
  vehicle: Vehicle;
  onEdit?: (vehicle: Vehicle) => void;
  onCheckIn?: (vehicle: Vehicle, note: string) => void;
  searchQuery?: string;
}

const Highlight: React.FC<{ text: string; highlight?: string }> = ({ text, highlight }) => {
  if (!highlight || !text) return <>{text}</>;
  const escapedHighlight = highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escapedHighlight})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) => 
        regex.test(part) ? (
          <span key={i} className="bg-yellow-300 text-slate-900 rounded-sm px-0.5 shadow-sm">{part}</span>
        ) : ( part )
      )}
    </>
  );
};

export const VehicleCard: React.FC<VehicleCardProps> = ({ vehicle, onEdit, onCheckIn, searchQuery }) => {
  const [showLogInput, setShowLogInput] = useState(false);
  const [logNote, setLogNote] = useState('');
  
  const isBlocked = vehicle.isBlocked;
  const hasGatePass = vehicle.hasGatePass;
  
  let allowedStatusText = 'ALLOWED';
  let bannerClass = 'bg-slate-100 text-slate-600';
  let bannerIcon = <CheckCircle className="w-3.5 h-3.5 text-green-600" />;

  if (isBlocked) {
    allowedStatusText = 'ACCESS DENIED';
    bannerClass = 'bg-red-500 text-white';
    bannerIcon = <AlertTriangle className="w-3.5 h-3.5" />;
  } else if (hasGatePass) {
    allowedStatusText = 'GATE PASS';
    bannerClass = 'bg-emerald-600 text-white';
    bannerIcon = <CreditCard className="w-3.5 h-3.5" />;
  } else if (vehicle.type === PersonType.VISITOR) {
    allowedStatusText = 'CHECK REQUIRED';
    bannerClass = 'bg-yellow-500 text-white';
    bannerIcon = <Info className="w-3.5 h-3.5" />;
  }

  let borderColor = 'border-slate-200';
  let bgColor = 'bg-white';
  
  if (isBlocked) { borderColor = 'border-red-500'; bgColor = 'bg-red-50'; } 
  else if (hasGatePass) { borderColor = 'border-emerald-500'; bgColor = 'bg-emerald-50'; }

  const handleCheckInSubmit = () => {
    if (onCheckIn) {
      onCheckIn(vehicle, logNote);
      setLogNote('');
      setShowLogInput(false);
    }
  };

  return (
    <div className={`relative overflow-hidden rounded-xl border shadow-sm transition-all duration-300 hover:shadow-md ${borderColor} ${bgColor}`}>
      {/* Compact Status Banner */}
      <div className={`px-3 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider ${bannerClass}`}>
        <span className="flex items-center gap-1.5">{bannerIcon}{allowedStatusText}</span>
        <span className={`px-1.5 py-0.5 rounded ${vehicle.type === PersonType.RESIDENT ? 'bg-white/20' : 'bg-black/10'}`}>{vehicle.type}</span>
      </div>

      <div className="p-4">
        {/* Header */}
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase font-bold mb-0.5">
               <CarFront className="w-3 h-3" /> VEHICLE
            </div>
            <h3 className={`text-xl font-black font-mono tracking-tight ${isBlocked ? 'text-red-700' : 'text-slate-900'}`}>
              <Highlight text={vehicle.plateNumber} highlight={searchQuery} />
            </h3>
          </div>
          <div className="flex flex-col items-end gap-1">
            {vehicle.roomNumber && vehicle.roomNumber !== '___' && (
                <div className="text-right">
                    <div className="flex items-center justify-end gap-1 text-slate-400 text-[10px] uppercase font-bold">
                        <MapPin className="w-3 h-3" /> ROOM
                    </div>
                    <div className="font-bold text-sm text-slate-700">{vehicle.roomNumber}</div>
                </div>
            )}
             <button onClick={() => onEdit && onEdit(vehicle)} className="text-blue-600 bg-blue-50 hover:bg-blue-100 p-1.5 rounded transition-colors"><Edit className="w-3.5 h-3.5" /></button>
          </div>
        </div>

        <div className="h-px bg-black/5 w-full my-2"></div>

        {/* Details Compact Grid */}
        <div className="space-y-2">
          {isBlocked && vehicle.purpose && (
             <div className="bg-red-100/50 border border-red-200 rounded p-2 text-xs">
               <span className="font-bold text-red-700 uppercase block text-[10px]">Reason:</span>
               <span className="text-red-900 font-medium">{vehicle.purpose}</span>
             </div>
          )}

          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0"><User className="w-3 h-3 text-slate-500" /></div>
            <div className="overflow-hidden min-w-0">
              <p className="text-[10px] text-slate-500 font-bold uppercase">Name</p>
              <p className="text-sm font-semibold text-slate-900 truncate"><Highlight text={vehicle.fullName} highlight={searchQuery} /></p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0"><Briefcase className="w-3 h-3 text-slate-500" /></div>
            <div className="overflow-hidden min-w-0">
              <p className="text-[10px] text-slate-500 font-bold uppercase">Company / Purpose</p>
              <p className="text-sm text-slate-700 truncate">
                <Highlight text={vehicle.company} highlight={searchQuery} />
                {vehicle.company && vehicle.purpose && !isBlocked ? ' • ' : ''} 
                {!isBlocked && <span className="text-slate-500 font-normal italic">{vehicle.purpose}</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0"><Phone className="w-3 h-3 text-slate-500" /></div>
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase">Mobile</p>
              <a href={`tel:${vehicle.contactNumber}`} className="text-sm text-blue-600 hover:underline font-mono font-medium"><Highlight text={vehicle.contactNumber} highlight={searchQuery} /></a>
            </div>
          </div>

          {vehicle.notes && (
             <div className="mt-2 pt-2 border-t border-dashed border-slate-200">
                <p className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1 mb-1"><Clock className="w-3 h-3" /> History</p>
                <div className="text-[10px] text-slate-600 leading-tight line-clamp-3">{vehicle.notes}</div>
             </div>
          )}
        </div>
      </div>
      
      {/* Footer Action */}
      {!isBlocked && (
         <div className="bg-slate-50 px-4 py-2 border-t border-slate-100">
            {!showLogInput ? (
                <div className="flex justify-end">
                    <button onClick={() => setShowLogInput(true)} className="text-[10px] font-bold text-blue-600 hover:text-blue-800 uppercase tracking-wide">Log Entry +</button>
                </div>
            ) : (
                <div className="flex flex-col gap-2 animate-fade-in">
                    <input type="text" value={logNote} onChange={(e) => setLogNote(e.target.value)} placeholder="Entry note..." className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 outline-none" autoFocus onKeyDown={(e) => e.key === 'Enter' && handleCheckInSubmit()} />
                    <div className="flex justify-end gap-2">
                        <button onClick={() => setShowLogInput(false)} className="text-xs text-slate-500">Cancel</button>
                        <button onClick={handleCheckInSubmit} className="px-2 py-1 bg-blue-600 text-white text-xs font-bold rounded hover:bg-blue-700">Confirm</button>
                    </div>
                </div>
            )}
         </div>
      )}
    </div>
  );
};
