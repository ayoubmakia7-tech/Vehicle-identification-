
import React, { useState, useMemo } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { useWindowSize } from '../hooks/useWindowSize';
import { Vehicle, PersonType } from '../types';
import * as VehicleUtils from '../services/vehicleService';
import { Download, Upload, Search, Car, UserCheck, Users, ShieldAlert, List, Grid, Database, AlertTriangle } from 'lucide-react';
import { EnhancedVehicleTable } from './EnhancedVehicleTable';
import { MobileVehicleCard } from './MobileVehicleCard';
import { BackupManagement } from './BackupManagement';
import { EditVehicleModal } from './EditVehicleModal';

export const SettingsPage: React.FC = () => {
  const { vehicles, stats, dispatch } = useVehicle();
  const { width } = useWindowSize();
  const isMobile = width < 768;

  const [activeTab, setActiveTab] = useState<'vehicles' | 'backup'>('vehicles');
  const [filter, setFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(isMobile ? 'cards' : 'table');
  
  // Modals
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  
  // Import State
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{msg: string, type: 'success' | 'error'} | null>(null);

  // Auto-switch to cards on mobile
  React.useEffect(() => {
    if (isMobile && viewMode === 'table') {
      setViewMode('cards');
    }
  }, [isMobile]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter(v => {
      const lowerFilter = filter.toLowerCase();
      const matchesSearch = 
        v.plateNumber.toLowerCase().includes(lowerFilter) ||
        v.fullName.toLowerCase().includes(lowerFilter) ||
        v.company.toLowerCase().includes(lowerFilter) ||
        v.contactNumber.toLowerCase().includes(lowerFilter);
      const matchesType = typeFilter === 'ALL' || v.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [vehicles, filter, typeFilter]);

  const handleExport = () => {
    const csvContent = VehicleUtils.exportToCSV(vehicles);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `gatekeeper_db_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    const { added, errors } = VehicleUtils.parseImportData(importText, vehicles);
    dispatch({ type: 'IMPORT_DATA', payload: importText });
    setImportStatus({ msg: `Successfully processed ${added} new records. ${errors} lines had errors.`, type: 'success' });
    setImportText('');
    setTimeout(() => setImportStatus(null), 5000);
  };

  const handleClearDatabase = () => {
    if(confirm('Are you sure you want to delete ALL vehicle data? This cannot be undone.')) {
      dispatch({ type: 'CLEAR_DATABASE' });
    }
  };

  const handleBlockToggle = (vehicle: Vehicle) => {
    if (vehicle.isBlocked) {
        if(confirm(`Unblock vehicle ${vehicle.plateNumber}?`)) {
            dispatch({ type: 'REMOVE_FROM_BLACKLIST', payload: vehicle.plateNumber });
        }
    } else {
        if(confirm(`Block vehicle ${vehicle.plateNumber}? This will add it to the blacklist.`)) {
            dispatch({ type: 'ADD_TO_BLACKLIST', payload: vehicle.plateNumber });
        }
    }
  };

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      
      {/* Header & Tabs */}
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold text-slate-900">System Management</h2>
        <div className="flex overflow-x-auto gap-2 pb-2 border-b border-slate-200">
            <button onClick={() => setActiveTab('vehicles')} className={`px-4 py-2 text-sm font-bold whitespace-nowrap transition-all border-b-2 ${activeTab === 'vehicles' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
                Database
            </button>
            <button onClick={() => setActiveTab('backup')} className={`px-4 py-2 text-sm font-bold whitespace-nowrap transition-all border-b-2 ${activeTab === 'backup' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
                Backups & Import
            </button>
        </div>
      </div>

      {activeTab === 'vehicles' && (
        <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Total" value={stats.total} icon={<Car className="w-4 h-4 text-blue-600" />} color="bg-blue-50" />
                <StatCard label="Residents" value={stats.residents} icon={<UserCheck className="w-4 h-4 text-green-600" />} color="bg-green-50" />
                <StatCard label="Visitors" value={stats.visitors} icon={<Users className="w-4 h-4 text-purple-600" />} color="bg-purple-50" />
                <StatCard label="Blocked" value={stats.blocked} icon={<ShieldAlert className="w-4 h-4 text-red-600" />} color="bg-red-50" />
            </div>

            {/* Controls */}
            <div className="flex flex-col md:flex-row justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <div className="relative flex-grow md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input type="text" placeholder="Search..." className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" value={filter} onChange={e => setFilter(e.target.value)} />
                    </div>
                    <select className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                        <option value="ALL">All</option>
                        <option value={PersonType.RESIDENT}>Residents</option>
                        <option value={PersonType.VISITOR}>Visitors</option>
                    </select>
                </div>
                
                <div className="flex items-center gap-2">
                    {!isMobile && (
                        <div className="flex bg-slate-100 rounded-lg p-1">
                            <button onClick={() => setViewMode('table')} className={`p-1.5 rounded ${viewMode === 'table' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400'}`}><List className="w-4 h-4" /></button>
                            <button onClick={() => setViewMode('cards')} className={`p-1.5 rounded ${viewMode === 'cards' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400'}`}><Grid className="w-4 h-4" /></button>
                        </div>
                    )}
                    <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors text-xs font-bold uppercase tracking-wider shadow-sm">
                        <Download className="w-4 h-4" /> Export CSV
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="min-h-[400px]">
                {viewMode === 'table' && !isMobile ? (
                    <EnhancedVehicleTable 
                        vehicles={filteredVehicles} 
                        onEdit={setEditingVehicle} 
                        onBlockToggle={handleBlockToggle} 
                    />
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {filteredVehicles.map(vehicle => (
                            <MobileVehicleCard 
                                key={vehicle.id} 
                                vehicle={vehicle} 
                                onEdit={setEditingVehicle} 
                                onBlockToggle={handleBlockToggle} 
                            />
                        ))}
                        {filteredVehicles.length === 0 && <div className="col-span-full text-center py-12 text-slate-400">No vehicles found matching filters.</div>}
                    </div>
                )}
            </div>
        </div>
      )}

      {activeTab === 'backup' && (
        <div className="space-y-6">
            <BackupManagement />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><Upload className="w-4 h-4 text-blue-600" /> Import Data</h3>
                    <textarea className="w-full h-32 p-3 text-xs font-mono border border-slate-300 rounded-lg mb-3 bg-slate-50" placeholder="Paste CSV data..." value={importText} onChange={e => setImportText(e.target.value)}></textarea>
                    <button onClick={handleImport} className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-bold shadow-sm">Process Import</button>
                    {importStatus && (<div className={`mt-3 p-2 rounded text-xs ${importStatus.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{importStatus.msg}</div>)}
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2 text-red-600"><AlertTriangle className="w-4 h-4" /> Danger Zone</h3>
                    <p className="text-sm text-slate-500 mb-4">Irreversible actions for database management.</p>
                    <button onClick={handleClearDatabase} className="w-full py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 text-sm font-bold">Clear Entire Database</button>
                </div>
            </div>
        </div>
      )}

      {editingVehicle && <EditVehicleModal vehicle={editingVehicle} onClose={() => setEditingVehicle(null)} onUpdate={() => setEditingVehicle(null)} />}
    </div>
  );
};

const StatCard = ({ label, value, icon, color }: { label: string, value: number, icon: React.ReactNode, color: string }) => (
  <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
    <div className={`p-2 rounded-full ${color} mb-1`}>{icon}</div>
    <div className="text-xl font-black text-slate-900">{value}</div>
    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{label}</div>
  </div>
);
