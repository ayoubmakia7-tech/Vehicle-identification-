
import React from 'react';
import { Vehicle } from '../types';
import { Edit2, Shield, ShieldOff, Phone, Building, User, CheckCircle, AlertTriangle, Clock } from 'lucide-react';

interface MobileVehicleCardProps {
  vehicle: Vehicle;
  onEdit: (vehicle: Vehicle) => void;
  onBlockToggle: (vehicle: Vehicle) => void;
}

export const MobileVehicleCard: React.FC<MobileVehicleCardProps> = ({
  vehicle,
  onEdit,
  onBlockToggle
}) => {
  const isBlocked = vehicle.isBlocked;
  
  const statusColor = isBlocked ? 'bg-red-50 border-red-100' : vehicle.hasGatePass ? 'bg-emerald-50 border-emerald-100' : 'bg-white border-slate-100';
  const textColor = isBlocked ? 'text-red-900' : 'text-slate-900';

  return (
    <div className={`rounded-lg shadow-sm border ${statusColor} mb-2 relative overflow-hidden`}>
      {/* Left Color Strip */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${isBlocked ? 'bg-red-500' : vehicle.hasGatePass ? 'bg-emerald-500' : 'bg-yellow-400'}`}></div>
      
      <div className="pl-3 pr-3 py-3">
        <div className="flex justify-between items-start mb-2">
          <div>
            <div className="flex items-center gap-2">
               <span className={`font-mono font-black text-base ${isBlocked ? 'text-red-700' : 'text-slate-800'}`}>{vehicle.plateNumber}</span>
               <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${isBlocked ? 'bg-red-100 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                 {vehicle.type}
               </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
               <User className="w-3 h-3 text-slate-400" />
               <span className={`text-xs font-semibold ${textColor} truncate max-w-[180px]`}>{vehicle.fullName}</span>
            </div>
          </div>
          
          <div className="flex gap-1">
            <button onClick={() => onEdit(vehicle)} className="p-1.5 bg-white border border-slate-200 rounded text-slate-500 hover:text-blue-600 shadow-sm"><Edit2 className="w-3.5 h-3.5" /></button>
            <button onClick={() => onBlockToggle(vehicle)} className={`p-1.5 bg-white border border-slate-200 rounded shadow-sm ${isBlocked ? 'text-green-600' : 'text-red-500'}`}>
               {isBlocked ? <Shield className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-xs text-slate-500">
           <div className="flex items-center gap-1.5 truncate">
              <Building className="w-3 h-3" />
              <span>{vehicle.company || '-'}</span>
           </div>
           <div className="flex items-center gap-1.5 truncate">
              <Phone className="w-3 h-3" />
              <span className="font-mono">{vehicle.contactNumber || '-'}</span>
           </div>
           {vehicle.roomNumber && (
             <div className="flex items-center gap-1.5 col-span-2">
                <span className="font-bold text-[10px] uppercase bg-slate-100 px-1 rounded">Room</span>
                <span className="text-slate-700 font-medium">{vehicle.roomNumber}</span>
             </div>
           )}
        </div>
        
        <div className="mt-2 pt-2 border-t border-black/5 flex justify-between items-center">
           <div className="flex items-center gap-1 text-[10px] font-medium">
              {isBlocked ? <AlertTriangle className="w-3 h-3 text-red-500" /> : <CheckCircle className={`w-3 h-3 ${vehicle.hasGatePass ? 'text-emerald-500' : 'text-yellow-500'}`} />}
              <span className={isBlocked ? 'text-red-600' : vehicle.hasGatePass ? 'text-emerald-600' : 'text-yellow-600'}>
                 {isBlocked ? 'BLOCKED' : vehicle.hasGatePass ? 'GATE PASS' : 'CHECK REQ.'}
              </span>
           </div>
           <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Clock className="w-3 h-3" />
              <span>{vehicle.registrationDate ? new Date(vehicle.registrationDate).toLocaleDateString() : ''}</span>
           </div>
        </div>
      </div>
    </div>
  );
};
