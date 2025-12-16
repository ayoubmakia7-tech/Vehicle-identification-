import { Vehicle, PersonType } from '../types';
import { DEFAULT_BLACKLIST_SEED, INITIAL_DATA_TSV, GATE_PASS_PLATES } from '../constants';

const STORAGE_KEY = 'gatekeeper_vehicles_db_v1';
const BLACKLIST_STORAGE_KEY = 'gatekeeper_blacklist_v1';

// --- SMART LOGIC: PATTERNS & CLASSIFICATION ---
const PATTERNS = {
  RESIDENT_KEYWORDS: ["RESIDENT", "STAFF", "ROYAL STAFF", "LABOUR", "TECHNICIAN", "ACCOMMODATION"],
  VISITOR_KEYWORDS: ["VISITOR", "GUEST", "DELIVERY", "MEETING"],
  
  REGEX: {
    // ENHANCED_VALIDATION_SYSTEM.ADVANCED_PHONE_VALIDATION
    PHONE_STRICT: /^05\d{8}$/,
    PHONE_DETECT: /^(05|971|00971|\+971)/,
    PLATE_CLEAN: /[^A-Za-z0-9]/g
  },

  PURPOSE_CATEGORIES: {
    MAINTENANCE: ["INSPECTION", "CALIBRATION", "MAINTENANCE", "REPAIR", "INSTALLATION", "LAUNDRY", "FORKLIFT", "AC", "PEST CONTROL", "FILTER WATER", "REPLACING", "CHECKING"],
    DELIVERY: ["DELIVERY", "COCO", "SALES", "DROP", "COLLECTION", "WATER", "GAS", "FOOD", "SUPPLY", "STOCK"],
    MEETING: ["MEETING", "MEET", "VISIT", "INTERVIEW", "HR", "SIGNATURE", "ENQUIRY", "APPOINTMENT"],
    PERSONAL: ["FRIEND", "BROTHER", "PERSONAL", "ROOM", "BANKING"]
  }
};

// --- HELPER: STRICT NORMALIZATION ---

export const normalizePlate = (plate: string): string => {
  if (!plate) return '';
  return plate.replace(PATTERNS.REGEX.PLATE_CLEAN, '').toUpperCase();
};

export const cleanPhoneNumber = (phone: string): string => {
  if (!phone) return '';
  // Remove all non-digits
  let cleaned = phone.replace(/\D/g, '');
  
  // Smart correction for common prefixes to standardize to 05XXXXXXXX
  if (cleaned.startsWith('00971')) cleaned = '0' + cleaned.substring(5);
  else if (cleaned.startsWith('971')) cleaned = '0' + cleaned.substring(3);
  
  // Auto-fix 9-digit numbers missing leading zero (e.g. 501234567 -> 0501234567)
  if (cleaned.length === 9 && cleaned.startsWith('5')) cleaned = '0' + cleaned;
  
  return cleaned;
};

export const isValidPhoneNumber = (phone: string): boolean => {
  if (!phone) return true; // Allow empty, logic elsewhere can enforce required if needed
  const cleaned = cleanPhoneNumber(phone);
  return PATTERNS.REGEX.PHONE_STRICT.test(cleaned);
};

// --- ALGORITHMS: LEVENSHTEIN DISTANCE (For Fuzzy Search) ---
const levenshteinDistance = (a: string, b: string): number => {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = Array.from({ length: b.length + 1 }, (_, i) => [i]);
  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = b[i - 1] === a[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[b.length][a.length];
};

// --- SMART CLASSIFICATION & RULE ENFORCEMENT ---

const deducePersonType = (rawType: string, purpose: string, company: string): PersonType => {
  const t = rawType.toUpperCase();
  const p = purpose.toUpperCase();
  const c = company.toUpperCase();
  if (PATTERNS.RESIDENT_KEYWORDS.some(k => t.includes(k) || p.includes(k))) return PersonType.RESIDENT;
  if (c.includes("ROYAL CATERING") && !p.includes("VISIT")) return PersonType.RESIDENT;
  if (p.includes("RESIDENT") || p.includes("ROOM")) return PersonType.RESIDENT;
  return PersonType.VISITOR;
};

const determineGatePassStatus = (plate: string, type: PersonType, rawGatePass: boolean | string): boolean => {
  if (rawGatePass === true || String(rawGatePass).toUpperCase() === 'YES') return true;
  if (GATE_PASS_PLATES.includes(normalizePlate(plate))) return true; 
  if (type === PersonType.RESIDENT) return true;
  return false;
};

export const enforceBusinessRules = (vehicle: Vehicle): Vehicle => {
  const v = { ...vehicle };
  v.plateNumber = normalizePlate(v.plateNumber);
  v.contactNumber = cleanPhoneNumber(v.contactNumber);
  v.fullName = v.fullName.trim().toUpperCase();
  v.company = v.company.trim().toUpperCase();
  v.purpose = v.purpose.trim().toUpperCase();
  v.type = deducePersonType(v.type, v.purpose, v.company);
  v.hasGatePass = determineGatePassStatus(v.plateNumber, v.type as PersonType, v.hasGatePass || false);

  if (v.type === 'UNAUTHORIZED' || v.isBlocked) {
      v.isBlocked = true;
      v.hasGatePass = false;
  }
  if (v.type === PersonType.VISITOR && !v.purpose) {
      v.purpose = "VISIT (AUTO-ASSIGNED)";
  }
  return v;
};

// --- DATA PERSISTENCE & INITIALIZATION ---

export const loadInitialData = (): { vehicles: Vehicle[]; blacklist: string[] } => {
  try {
    const storedVehicles = localStorage.getItem(STORAGE_KEY);
    const storedBlacklist = localStorage.getItem(BLACKLIST_STORAGE_KEY);
    
    // Parse vehicles. If storage is empty or invalid, fallback to initial data
    let vehicles: Vehicle[] = [];
    if (storedVehicles) {
       try {
         vehicles = JSON.parse(storedVehicles);
       } catch {
         vehicles = parseInitialData();
       }
    } else {
       vehicles = parseInitialData();
    }
    
    // Apply rules to loaded data to ensure consistency
    vehicles = vehicles.map(enforceBusinessRules);

    let rawBlacklist: string[] = storedBlacklist ? JSON.parse(storedBlacklist) : DEFAULT_BLACKLIST_SEED;
    const blacklist = [...new Set(rawBlacklist.map(normalizePlate).filter(p => p.length > 0))];
    
    return { vehicles, blacklist };
  } catch (e) {
    console.error("Failed to load data from storage", e);
    const blacklist = [...new Set(DEFAULT_BLACKLIST_SEED.map(normalizePlate))];
    return { vehicles: parseInitialData().map(enforceBusinessRules), blacklist };
  }
};

export const saveDataToStorage = (state: { vehicles: Vehicle[]; blacklist: string[] }) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.vehicles));
    localStorage.setItem(BLACKLIST_STORAGE_KEY, JSON.stringify(state.blacklist));
  } catch (e) {
    console.error("Failed to save data to storage (Quota Exceeded?)", e);
  }
};

// --- EXPORT / IMPORT ---

export const exportToCSV = (vehicles: Vehicle[]): string => {
  // Enhanced headers for complete data audit
  const headers = [
    'SR', 'TIMESTAMP', 'VEHICLE', 'TYPE', 'FULL NAME', 'COMPANY', 
    'ROOM', 'PURPOSE', 'MOBILE', 'GATE PASS', 'STATUS', 'NOTES', 
    'LAST UPDATED', 'BLOCKED REASON'
  ];
  
  // Sort by date descending
  const sortedVehicles = [...vehicles].sort((a, b) => new Date(b.registrationDate || 0).getTime() - new Date(a.registrationDate || 0).getTime());
  
  const rows = sortedVehicles.map((v, index) => {
    let allowedStatus = 'ALLOWED';
    if (v.isBlocked) allowedStatus = 'BLOCKED';
    else if (v.type === PersonType.VISITOR && !v.hasGatePass) allowedStatus = 'NEED PERMISSION';

    const formatDate = (dateString?: string) => {
        if (!dateString) return '';
        const d = new Date(dateString);
        if (isNaN(d.getTime())) return dateString;
        const pad = (num: number) => num.toString().padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    };

    // Clean data for CSV safety (Escape quotes)
    const clean = (val: any) => {
        if (val === null || val === undefined) return '';
        return String(val).replace(/"/g, '""');
    };

    const rowData = [
        index + 1, 
        formatDate(v.registrationDate), 
        clean(v.plateNumber), 
        clean(v.type), 
        clean(v.fullName), 
        clean(v.company), 
        clean(v.roomNumber), 
        clean(v.purpose), 
        clean(v.contactNumber), 
        v.hasGatePass ? 'YES' : 'NO', 
        allowedStatus, 
        clean(v.notes),
        formatDate(v.lastUpdated),
        clean(v.rejectionReason)
    ];
    
    // Wrap all fields in quotes for safety
    return rowData.map(field => `"${field}"`).join(',');
  });

  // Add BOM (Byte Order Mark) \uFEFF to ensure Excel opens the file as UTF-8 (Critical for Arabic names)
  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
};

const parseInitialData = (): Vehicle[] => {
  return parseImportData(INITIAL_DATA_TSV, []).vehicles;
};

export const parseImportData = (text: string, currentVehicles: Vehicle[]): { vehicles: Vehicle[], added: number, errors: number } => {
    // IMPORTANT: Trim input to avoid empty first line if template literal has leading newline
    const lines = text.trim().split('\n');
    let addedCount = 0;
    let errorCount = 0;
    const newVehicles: Vehicle[] = [];

    if (lines.length === 0) return { vehicles: currentVehicles, added: 0, errors: 0 };
    
    // Detect separator based on header
    const headerLine = lines[0];
    let separator = headerLine.includes('\t') ? '\t' : ',';
    
    const headers = headerLine.toUpperCase().split(separator).map(h => h.trim());
    
    // Create column map to handle both TSV initial data and CSV export format
    // INITIAL_DATA_TSV: TIMESTAMP, VEHICLE, TYPE, GATEPASS, PROCEDURE, FULL NAME, COMPANY, ROOM, PURPOSE, MOBILE, PROFILE HISTORY
    // CSV EXPORT: SR, TIMESTAMP, VEHICLE, TYPE, FULL NAME, COMPANY, ROOM, PURPOSE, MOBILE, GATE PASS, STATUS, NOTES...
    const colMap = {
        timestamp: headers.findIndex(h => h.includes('TIMESTAMP')),
        vehicle: headers.findIndex(h => h.includes('VEHICLE') || h.includes('PLATE')),
        type: headers.findIndex(h => h.includes('TYPE')),
        fullName: headers.findIndex(h => h.includes('FULL NAME') || h.includes('NAME')),
        company: headers.findIndex(h => h.includes('COMPANY')),
        room: headers.findIndex(h => h.includes('ROOM')),
        purpose: headers.findIndex(h => h.includes('PURPOSE')),
        mobile: headers.findIndex(h => h.includes('MOBILE') || h.includes('CONTACT') || h.includes('PHONE')),
        gatePass: headers.findIndex(h => h.includes('GATEPASS') || h.includes('GATE PASS')),
        allowed: headers.findIndex(h => h.includes('ALLOWED') || h.includes('STATUS')),
        history: headers.findIndex(h => h.includes('HISTORY') || h.includes('NOTES')),
        blockedReason: headers.findIndex(h => h.includes('BLOCKED REASON') || h.includes('REJECTION'))
    };

    // Fallback: If map failed (e.g. no header), assume INITIAL_DATA_TSV format indices
    const useFallback = colMap.vehicle === -1;

    // Start from 1 to skip header
    for (let i = 1; i < lines.length; i++) {
        try {
            let parts: string[];
            if (separator === '\t') {
                parts = lines[i].split('\t');
            } else {
                // CSV regex to ignore commas inside quotes
                const regex = /,(?=(?:(?:[^"]*"){2})*[^"]*$)/;
                parts = lines[i].split(regex).map(p => p.trim().replace(/^"|"$/g, ''));
            }

            const getValue = (idx: number) => (idx !== -1 && parts[idx]) ? parts[idx].trim() : '';

            let vehicle = '', type = '', fullName = '', company = '', room = '', purpose = '', mobile = '', gatePass = '', allowed = '', history = '', timestamp = '';

            if (useFallback && separator === '\t' && parts.length >= 10) {
                 // Hardcoded indices for INITIAL_DATA_TSV format
                 timestamp = parts[0]; vehicle = parts[1]; type = parts[2]; 
                 gatePass = parts[3]; /* procedure=parts[4] */ fullName = parts[5];
                 company = parts[6]; room = parts[7]; purpose = parts[8];
                 mobile = parts[9]; history = parts[10];
            } else {
                 timestamp = getValue(colMap.timestamp);
                 vehicle = getValue(colMap.vehicle);
                 type = getValue(colMap.type);
                 fullName = getValue(colMap.fullName);
                 company = getValue(colMap.company);
                 room = getValue(colMap.room);
                 purpose = getValue(colMap.purpose);
                 mobile = getValue(colMap.mobile);
                 gatePass = getValue(colMap.gatePass);
                 allowed = getValue(colMap.allowed);
                 history = getValue(colMap.history);
            }

            if (!vehicle) continue;

            let registrationDate = new Date().toISOString();
            if (timestamp) {
                try {
                    // Try to parse DD/MM/YYYY HH:MM:SS
                    const [datePart, timePart] = timestamp.split(' ');
                    if (datePart && timePart) {
                        const [day, month, year] = datePart.split('/');
                        const isoStr = `${year}-${month}-${day}T${timePart}`;
                        const date = new Date(isoStr);
                        if (!isNaN(date.getTime())) registrationDate = date.toISOString();
                    } else if (!isNaN(Date.parse(timestamp))) {
                        registrationDate = new Date(timestamp).toISOString();
                    }
                } catch (e) { /* use default */ }
            }
            
            const rawVehicle: Vehicle = {
                id: `import-${Date.now()}-${i}`,
                plateNumber: vehicle,
                type: type || PersonType.VISITOR,
                fullName: fullName || '',
                company: company || '',
                roomNumber: (room === '___' || room === 'V' || room === 'NO') ? '' : room,
                purpose: purpose || '',
                contactNumber: mobile || '',
                hasGatePass: (gatePass && (gatePass.toUpperCase() === 'YES' || gatePass.toUpperCase() === 'TRUE')),
                isBlocked: (type === 'UNAUTHORIZED' || (allowed && allowed.includes('NOT ALLOWED')) || (allowed && allowed.includes('BLOCKED'))),
                notes: history || '',
                registrationDate,
                lastUpdated: new Date().toISOString(),
            };

            const processedVehicle = enforceBusinessRules(rawVehicle);
            newVehicles.push(processedVehicle);
            addedCount++;
        } catch (e) {
            console.error("Error parsing line:", lines[i], e);
            errorCount++;
        }
    }
    
    // Merge strategy: Newest data wins for duplicates
    const all = [...currentVehicles, ...newVehicles];
    const uniqueMap = new Map<string, Vehicle>();
    
    all.forEach(v => {
        const key = normalizePlate(v.plateNumber);
        if (!uniqueMap.has(key)) {
            uniqueMap.set(key, v);
        } else {
            const existing = uniqueMap.get(key)!;
            // Prefer the one with a newer timestamp
            if (new Date(v.registrationDate || 0) > new Date(existing.registrationDate || 0)) {
                uniqueMap.set(key, v);
            }
        }
    });

    return { vehicles: Array.from(uniqueMap.values()), added: addedCount, errors: errorCount };
};

export const prepareNewVehicle = (vehicleData: Omit<Vehicle, 'id'>, blacklist: string[]): Vehicle => {
    let vehicle: Vehicle = {
      ...vehicleData,
      id: `new-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      registrationDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };
    vehicle = enforceBusinessRules(vehicle);
    const normalizedPlate = normalizePlate(vehicle.plateNumber);
    if (blacklist.includes(normalizedPlate)) {
        vehicle.isBlocked = true;
        vehicle.hasGatePass = false;
        if (!vehicle.notes?.includes("BLACKLISTED")) {
            vehicle.notes = (vehicle.notes || "") + " [AUTO-BLOCKED: On Blacklist]";
        }
    }
    return vehicle;
};

export const addOrUpdateVehicleInList = (list: Vehicle[], newVehicle: Vehicle): Vehicle[] => {
    const normNewPlate = normalizePlate(newVehicle.plateNumber);
    const existingIndex = list.findIndex(v => normalizePlate(v.plateNumber) === normNewPlate);
    if (existingIndex > -1) {
        const updatedList = [...list];
        updatedList[existingIndex] = { ...list[existingIndex], ...newVehicle, id: list[existingIndex].id };
        return updatedList;
    }
    return [newVehicle, ...list];
};

// --- ENHANCED SEARCH (FUZZY LOGIC) ---

export const search = (query: string, vehicles: Vehicle[]): Vehicle[] => {
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) return [];
  const normQuery = normalizePlate(query);

  return vehicles
    .map(v => {
      let score = 0;
      const normPlate = normalizePlate(v.plateNumber);
      const name = v.fullName ? v.fullName.toLowerCase() : '';
      const company = v.company ? v.company.toLowerCase() : '';
      const contact = cleanPhoneNumber(v.contactNumber);

      // 1. Plate Matches (Highest Priority)
      if (normPlate === normQuery) score += 100; // Exact Plate
      else if (normPlate.startsWith(normQuery)) score += 80; // Plate starts with
      else if (normPlate.includes(normQuery)) score += 60; // Plate contains
      
      // 2. Name Matches
      if (name === lowerQuery) score += 100; // Exact Name
      else if (name.startsWith(lowerQuery)) score += 80; // Name starts with
      else if (name.includes(lowerQuery)) score += 60; // Name contains
      else if (levenshteinDistance(name, lowerQuery) <= 2 && lowerQuery.length > 2) score += 40; // Fuzzy Name
      
      // 3. Company Matches
      if (company === lowerQuery) score += 100;
      else if (company.startsWith(lowerQuery)) score += 80;
      else if (company.includes(lowerQuery)) score += 60;
      else if (levenshteinDistance(company, lowerQuery) <= 2 && lowerQuery.length > 2) score += 40;

      // 4. Contact Matches
      if (contact === lowerQuery) score += 100;
      else if (contact.includes(lowerQuery)) score += 80;

      return { vehicle: v, score };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score) // Sort by score DESC
    .map(item => item.vehicle);
};