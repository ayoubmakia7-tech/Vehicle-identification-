import React, { useState, useMemo } from 'react';
import { Layout } from './components/Layout';
import { SearchInput } from './components/SearchInput';
import { VehicleCard } from './components/VehicleCard';
import { RegistrationForm } from './components/RegistrationForm';
import { UnauthorizedModal } from './components/UnauthorizedModal';
import { EditVehicleModal } from './components/EditVehicleModal';
import { AIAssistantModal } from './components/AIAssistantModal';
import { SettingsPage } from './components/SettingsPage';
import { useVehicle } from './context/VehicleContext';
import * as VehicleUtils from './services/vehicleService';
import { Vehicle } from './types';
import { PlusCircle, SearchX, ShieldAlert } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'home' | 'settings'>('home');
  const [query, setQuery] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showUnauthorizedModal, setShowUnauthorizedModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const { vehicles, dispatch } = useVehicle();
  
  const results = useMemo(() => {
    return VehicleUtils.search(query, vehicles);
  }, [query, vehicles]);

  const handleRegisterSuccess = (vehicle: Vehicle) => {
    setShowRegisterModal(false);
    setQuery(vehicle.plateNumber);
  };

  const handleUnauthorizedSuccess = (vehicle: Vehicle) => {
    setShowUnauthorizedModal(false);
    setQuery(vehicle.plateNumber);
  };

  const handleUpdateSuccess = () => {
      setEditingVehicle(null);
  };

  const handleCheckIn = (vehicle: Vehicle, note: string) => {
    const timestamp = new Date().toLocaleString();
    const logEntry = `[LOGGED ENTRY: ${timestamp}] ${note ? `- ${note}` : ''}`;
    
    const updatedNotes = vehicle.notes 
        ? `${vehicle.notes}\n\n${logEntry}`
        : logEntry;

    dispatch({ type: 'UPDATE_VEHICLE', payload: { id: vehicle.id, notes: updatedNotes } });
  };

  return (
    <Layout 
      currentView={currentView} 
      onViewChange={(view) => {
        setQuery(''); // Clear search when changing views
        setCurrentView(view);
      }}
      onOpenAI={() => setShowAIModal(true)}
    >
      {currentView === 'settings' ? (
        <SettingsPage />
      ) : (
        <div className="flex flex-col items-center space-y-8 animate-fade-in-up pt-4">
          
          <div className="text-center space-y-1 mb-2">
             <div className="flex flex-col items-center justify-center">
                <h1 className="text-4xl md:text-5xl font-serif italic text-slate-800" style={{ fontFamily: 'Playfair Display, serif' }}>Royal</h1>
                <h1 className="text-3xl md:text-4xl font-serif text-slate-700 -mt-2" style={{ fontFamily: 'Playfair Display, serif' }}>Catering</h1>
                <h1 className="text-3xl md:text-4xl font-serif text-slate-600 -mt-2 mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>Camp</h1>
                <div className="h-1 w-24 bg-gradient-to-r from-amber-300 via-amber-500 to-amber-300 rounded-full mb-2"></div>
                <p className="text-xs md:text-sm text-slate-500 font-bold uppercase tracking-[0.3em]">Security Department</p>
             </div>
          </div>

          <SearchInput value={query} onChange={setQuery} onClear={() => setQuery('')} />

          <div className="w-full max-w-2xl">
            {results.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm text-slate-500 px-1">
                  <span>Found {results.length} result{results.length !== 1 ? 's' : ''}</span>
                </div>
                {results.map(vehicle => (
                  <VehicleCard 
                    key={vehicle.id} 
                    vehicle={vehicle} 
                    onEdit={setEditingVehicle}
                    onCheckIn={handleCheckIn}
                    searchQuery={query}
                  />
                ))}
              </div>
            ) : query.length > 1 ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center space-y-6">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
                  <SearchX className="w-8 h-8 text-slate-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">No Vehicle Found</h3>
                  <p className="text-slate-500 mt-1">No records match "<strong>{query}</strong>". This vehicle is likely not registered.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  <button onClick={() => setShowRegisterModal(true)} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm hover:shadow-md">
                    <PlusCircle className="w-5 h-5" />
                    Register New Vehicle
                  </button>
                  <button onClick={() => setShowUnauthorizedModal(true)} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors font-medium shadow-sm">
                    <ShieldAlert className="w-5 h-5" />
                    Mark Unauthorized
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {showRegisterModal && <RegistrationForm initialPlate={query} onClose={() => setShowRegisterModal(false)} onSuccess={handleRegisterSuccess} />}
      {showUnauthorizedModal && <UnauthorizedModal initialPlate={query} onClose={() => setShowUnauthorizedModal(false)} onSuccess={handleUnauthorizedSuccess} />}
      {editingVehicle && <EditVehicleModal vehicle={editingVehicle} onClose={() => setEditingVehicle(null)} onUpdate={handleUpdateSuccess} />}
      {showAIModal && <AIAssistantModal onClose={() => setShowAIModal(false)} />}
    </Layout>
  );
};

export default App;
