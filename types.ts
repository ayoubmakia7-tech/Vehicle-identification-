

export enum PersonType {
  VISITOR = 'VISITOR',
  RESIDENT = 'RESIDENT'
}

export interface Vehicle {
  id: string;
  type: PersonType | string;
  fullName: string;
  company: string;
  roomNumber: string;
  plateNumber: string;
  purpose: string;
  contactNumber: string;
  isBlocked?: boolean;
  hasGatePass?: boolean;
  registrationDate?: string;
  notes?: string;
  lastUpdated?: string;
  rejectionReason?: string;
}

export interface SearchResult {
  vehicle: Vehicle;
  matchType: 'plate' | 'name' | 'contact' | 'exact';
}