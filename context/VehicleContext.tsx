
import React, { createContext, useReducer, useContext, useEffect, useMemo } from 'react';
import { Vehicle, PersonType } from '../types';
import * as VehicleUtils from '../services/vehicleService';
import { EnhancedBackupService } from '../services/enhancedBackupService';

// --- STATE AND ACTION TYPES ---

interface VehicleState {
  vehicles: Vehicle[];
  blacklist: string[];
}

type Action =
  | { type: 'LOAD_INITIAL_DATA'; payload: { vehicles: Vehicle[]; blacklist: string[] } }
  | { type: 'ADD_VEHICLE'; payload: Omit<Vehicle, 'id'> }
  | { type: 'UPDATE_VEHICLE'; payload: Partial<Vehicle> & { id: string } }
  | { type: 'ADD_TO_BLACKLIST'; payload: string }
  | { type: 'REMOVE_FROM_BLACKLIST'; payload: string }
  | { type: 'IMPORT_DATA'; payload: string }
  | { type: 'CLEAR_DATABASE' };

interface VehicleContextType extends VehicleState {
  dispatch: React.Dispatch<Action>;
  stats: {
    total: number;
    residents: number;
    visitors: number;
    blocked: number;
  };
}

// --- REDUCER ---

const vehicleReducer = (state: VehicleState, action: Action): VehicleState => {
  switch (action.type) {
    case 'LOAD_INITIAL_DATA':
      return {
        ...state,
        vehicles: action.payload.vehicles,
        blacklist: action.payload.blacklist
      };

    case 'ADD_VEHICLE': {
      const newVehicle = VehicleUtils.prepareNewVehicle(action.payload, state.blacklist);
      const updatedVehicles = VehicleUtils.addOrUpdateVehicleInList(state.vehicles, newVehicle);
      EnhancedBackupService.trackChange('add_vehicle');
      return { ...state, vehicles: updatedVehicles };
    }
    
    case 'UPDATE_VEHICLE': {
      const updatedVehicles = state.vehicles.map(v => 
        v.id === action.payload.id ? { ...v, ...action.payload, lastUpdated: new Date().toISOString() } : v
      );
      EnhancedBackupService.trackChange('update_vehicle');
      return { ...state, vehicles: updatedVehicles };
    }

    case 'ADD_TO_BLACKLIST': {
      const normalizedPlate = VehicleUtils.normalizePlate(action.payload);
      if (!normalizedPlate || state.blacklist.includes(normalizedPlate)) {
        return state;
      }
      const newBlacklist = [...state.blacklist, normalizedPlate];
      const updatedVehicles = state.vehicles.map(v => 
        VehicleUtils.normalizePlate(v.plateNumber) === normalizedPlate 
        ? { ...v, isBlocked: true } 
        : v
      );
      EnhancedBackupService.trackChange('add_blacklist');
      return { ...state, vehicles: updatedVehicles, blacklist: newBlacklist };
    }

    case 'REMOVE_FROM_BLACKLIST': {
      const normalizedPlate = VehicleUtils.normalizePlate(action.payload);
      const newBlacklist = state.blacklist.filter(p => p !== normalizedPlate);
      const updatedVehicles = state.vehicles.map(v => {
        if (VehicleUtils.normalizePlate(v.plateNumber) === normalizedPlate) {
          if (v.rejectionReason) return v;
          return { ...v, isBlocked: false };
        }
        return v;
      });
      EnhancedBackupService.trackChange('remove_blacklist');
      return { ...state, vehicles: updatedVehicles, blacklist: newBlacklist };
    }

    case 'IMPORT_DATA': {
        const { vehicles: newVehicleList } = VehicleUtils.parseImportData(action.payload, state.vehicles);
        EnhancedBackupService.trackChange('import_data', `Imported ${newVehicleList.length - state.vehicles.length} records`);
        return { ...state, vehicles: newVehicleList };
    }

    case 'CLEAR_DATABASE':
      EnhancedBackupService.trackChange('clear_database');
      return { ...state, vehicles: [], blacklist: [] };

    default:
      return state;
  }
};

// --- CONTEXT ---

const VehicleContext = createContext<VehicleContextType | undefined>(undefined);

export const VehicleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(vehicleReducer, {
    vehicles: [],
    blacklist: [],
  });

  useEffect(() => {
    const { vehicles, blacklist } = VehicleUtils.loadInitialData();
    dispatch({ type: 'LOAD_INITIAL_DATA', payload: { vehicles, blacklist } });
  }, []);

  useEffect(() => {
    VehicleUtils.saveDataToStorage(state);
  }, [state]);

  const stats = useMemo(() => {
    return {
      total: state.vehicles.length,
      residents: state.vehicles.filter(v => v.type === PersonType.RESIDENT).length,
      visitors: state.vehicles.filter(v => v.type === PersonType.VISITOR).length,
      blocked: state.vehicles.filter(v => v.isBlocked).length,
    };
  }, [state.vehicles]);

  const value = { ...state, dispatch, stats };

  return (
    <VehicleContext.Provider value={value}>
      {children}
    </VehicleContext.Provider>
  );
};

export const useVehicle = (): VehicleContextType => {
  const context = useContext(VehicleContext);
  if (context === undefined) {
    throw new Error('useVehicle must be used within a VehicleProvider');
  }
  return context;
};
