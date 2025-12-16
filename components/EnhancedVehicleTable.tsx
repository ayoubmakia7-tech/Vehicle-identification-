
import React, { useState, useMemo } from 'react';
import { Vehicle } from '../types';
import { Edit2, Shield, ShieldOff, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

interface EnhancedVehicleTableProps {
  vehicles: Vehicle[];
  onEdit: (vehicle: Vehicle) => void;
  onBlockToggle: (vehicle: Vehicle) => void;
}

type SortField = 'timestamp' | 'fullName' | 'plateNumber' | 'company' | 'type';
type SortDirection = 'asc' | 'desc';

export const EnhancedVehicleTable: React.FC<EnhancedVehicleTableProps> = ({
  vehicles,
  onEdit,
  onBlockToggle
}) => {
  const [sortField, setSortField] = useState<SortField>('timestamp');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const sortedVehicles = useMemo(() => {
    return [...vehicles].sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];
      
      if (sortField === 'timestamp') {
        aValue = new Date(a.registrationDate || 0).getTime();
        bValue = new Date(b.registrationDate || 0).getTime();
      } else {
        aValue = (aValue || '').toString().toLowerCase();
        bValue = (bValue || '').toString().toLowerCase();
      }
      
      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [vehicles, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-slate-300 ml-1 inline" />;
    return sortDirection === 'asc' 
      ? <ArrowUp className="w-3 h-3 text-blue-600 ml-1 inline" /> 
      : <ArrowDown className="w-3 h-3 text-blue-600 ml-1 inline" />;
  };

  return (
    <div className="overflow-x-auto bg-white rounded-lg shadow-sm border border-slate-200 h-full">
      <table className="min-w-full table-auto">
        <thead className="bg-slate-50 sticky top-0 z-10">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100" onClick={() => handleSort('timestamp')}>
              Time <SortIcon field="timestamp" />
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100" onClick={() => handleSort('plateNumber')}>
              Vehicle <SortIcon field="plateNumber" />
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100" onClick={() => handleSort('type')}>
              Type <SortIcon field="type" />
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100" onClick={() => handleSort('fullName')}>
              Name <SortIcon field="fullName" />
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100" onClick={() => handleSort('company')}>
              Company <SortIcon field="company" />
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Gate Pass</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100">
          {sortedVehicles.map((vehicle, idx) => (
            <tr key={vehicle.id || idx} className={`hover:bg-slate-50 transition-colors ${vehicle.isBlocked ? 'bg-red-50/30' : ''}`}>
              <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                {vehicle.registrationDate ? new Date(vehicle.registrationDate).toLocaleString('en-GB') : '-'}
              </td>
              <td className="px-4 py-3 text-sm font-mono font-bold text-slate-900">{vehicle.plateNumber}</td>
              <td className="px-4 py-3 text-xs">
                <span className={`px-2 py-1 rounded text-[10px] font-bold border ${vehicle.type === 'RESIDENT' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-purple-50 text-purple-700 border-purple-200'}`}>
                  {vehicle.type}
                </span>
              </td>
              <td className="px-4 py-3 text-sm text-slate-700 font-medium truncate max-w-[120px]" title={vehicle.fullName}>{vehicle.fullName}</td>
              <td className="px-4 py-3 text-xs text-slate-500 truncate max-w-[120px]" title={vehicle.company}>{vehicle.company}</td>
              <td className="px-4 py-3 text-center">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${vehicle.hasGatePass ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                  {vehicle.hasGatePass ? 'YES' : 'NO'}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${vehicle.isBlocked ? 'bg-red-100 text-red-700' : (vehicle.type === 'VISITOR' && !vehicle.hasGatePass) ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                  {vehicle.isBlocked ? 'BLOCKED' : (vehicle.type === 'VISITOR' && !vehicle.hasGatePass) ? 'NEED PERMIT' : 'ALLOWED'}
                </span>
              </td>
              <td className="px-4 py-3 text-sm space-x-2 whitespace-nowrap">
                <button
                  onClick={() => onEdit(vehicle)}
                  className="text-blue-600 hover:text-blue-900 transition-colors p-1 hover:bg-blue-50 rounded"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onBlockToggle(vehicle)}
                  className={`${
                    vehicle.isBlocked
                      ? 'text-green-600 hover:text-green-900 hover:bg-green-50' 
                      : 'text-red-600 hover:text-red-900 hover:bg-red-50'
                  } transition-colors p-1 rounded`}
                  title={vehicle.isBlocked ? 'Unblock' : 'Block'}
                >
                  {vehicle.isBlocked ? 
                    <Shield className="w-4 h-4" /> : 
                    <ShieldOff className="w-4 h-4" />
                  }
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
