
import { Vehicle } from '../types';

export interface CompanySuggestion {
  name: string;
  frequency: number;
  lastUsed: Date;
  variations: string[];
}

export class CompanySuggestionService {
  private static instance: CompanySuggestionService;
  private companyCache: Map<string, CompanySuggestion> = new Map();
  private commonVariations: Map<string, string[]> = new Map();

  private constructor() {
    this.initializeCommonVariations();
  }

  static getInstance(): CompanySuggestionService {
    if (!CompanySuggestionService.instance) {
      CompanySuggestionService.instance = new CompanySuggestionService();
    }
    return CompanySuggestionService.instance;
  }

  private initializeCommonVariations() {
    this.commonVariations.set('ADNOC', ['ADNOC', 'A.D.N.O.C', 'ADNOC ', 'ADNOC.']);
    this.commonVariations.set('ROYAL CATERING SERVICES', [
      'ROYAL CATERING SERVICES',
      'ROYAL CATERING',
      'ROYAL CATERING SERVICE',
      'ROYAL'
    ]);
    this.commonVariations.set('NMDC', [
      'NMDC',
      'NATIONAL MARINE DREDGING COMPANY',
      'NMDC GROUP'
    ]);
    this.commonVariations.set('ROTARY ENGINEERING', [
      'ROTARY ENGINEERING',
      'ROTARY ENGG',
      'ROTARY',
      'ROTARY ENGINEERING '
    ]);
  }

  async getSuggestions(input: string, limit: number = 5): Promise<CompanySuggestion[]> {
    if (!input || input.length < 2) {
      return this.getMostFrequentCompanies(limit);
    }

    await this.refreshCacheIfNeeded();
    
    const normalizedInput = this.normalizeInput(input);
    const suggestions: CompanySuggestion[] = [];

    for (const [name, suggestion] of this.companyCache) {
      const score = this.calculateMatchScore(name, normalizedInput, suggestion);
      
      if (score > 0) {
        suggestions.push({ ...suggestion, name });
      }
    }

    return suggestions
      .sort((a, b) => this.calculateSortScore(b) - this.calculateSortScore(a))
      .slice(0, limit);
  }

  async learnCompanyUsage(companyName: string): Promise<void> {
    if (!companyName) return;
    const normalizedName = this.normalizeCompanyName(companyName);
    const now = new Date();

    if (this.companyCache.has(normalizedName)) {
      const existing = this.companyCache.get(normalizedName)!;
      existing.frequency += 1;
      existing.lastUsed = now;
    } else {
      this.companyCache.set(normalizedName, {
        name: normalizedName,
        frequency: 1,
        lastUsed: now,
        variations: this.commonVariations.get(normalizedName) || [normalizedName]
      });
    }

    await this.saveCompanyUsage();
  }

  private getMostFrequentCompanies(limit: number): CompanySuggestion[] {
    return Array.from(this.companyCache.values())
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, limit);
  }

  private calculateMatchScore(companyName: string, input: string, suggestion: CompanySuggestion): number {
    const normalizedCompany = this.normalizeInput(companyName);
    
    if (normalizedCompany === input) return 100;
    if (normalizedCompany.startsWith(input)) return 80;
    if (normalizedCompany.includes(input)) return 60;
    
    for (const variation of suggestion.variations) {
      if (this.normalizeInput(variation).includes(input)) {
        return 70;
      }
    }
    
    if (this.fuzzyMatch(normalizedCompany, input)) return 40;
    
    return 0;
  }

  private calculateSortScore(suggestion: CompanySuggestion): number {
    const frequencyWeight = 0.6;
    const recencyWeight = 0.4;
    
    const frequencyScore = Math.log(suggestion.frequency + 1);
    const recencyScore = this.calculateRecencyScore(suggestion.lastUsed);
    
    return (frequencyScore * frequencyWeight) + (recencyScore * recencyWeight);
  }

  private calculateRecencyScore(lastUsed: Date): number {
    const daysSinceUse = (Date.now() - lastUsed.getTime()) / (1000 * 60 * 60 * 24);
    return Math.max(0, 30 - daysSinceUse) / 30;
  }

  private fuzzyMatch(str1: string, str2: string): boolean {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return true;
    
    let i = 0;
    let j = 0;
    
    while (i < longer.length && j < shorter.length) {
      if (longer[i] === shorter[j]) j++;
      i++;
    }
    
    return j === shorter.length;
  }

  private normalizeInput(input: string): string {
    return input
      .toUpperCase()
      .trim()
      .replace(/[^A-Z0-9\s]/g, '')
      .replace(/\s+/g, ' ');
  }

  private normalizeCompanyName(name: string): string {
    const normalized = this.normalizeInput(name);
    for (const [standardName, variations] of this.commonVariations) {
      if (variations.includes(normalized) || this.fuzzyMatch(standardName, normalized)) {
        return standardName;
      }
    }
    return normalized;
  }

  private async refreshCacheIfNeeded(): Promise<void> {
    if (this.companyCache.size === 0) {
      await this.loadCompanyUsage();
    }
  }

  private async loadCompanyUsage(): Promise<void> {
    try {
      // Load from LocalStorage vehicle DB
      const vehiclesStr = localStorage.getItem('gatekeeper_vehicles_db_v1');
      const vehicles: Vehicle[] = vehiclesStr ? JSON.parse(vehiclesStr) : [];
      
      const companyCounts = new Map<string, { count: number; lastUsed: Date }>();
      
      for (const vehicle of vehicles) {
        if (!vehicle.company) continue;
        const normalizedName = this.normalizeCompanyName(vehicle.company);
        const existing = companyCounts.get(normalizedName);
        
        const vDate = vehicle.registrationDate ? new Date(vehicle.registrationDate) : new Date();

        if (existing) {
          existing.count += 1;
          if (vDate > existing.lastUsed) {
            existing.lastUsed = vDate;
          }
        } else {
          companyCounts.set(normalizedName, {
            count: 1,
            lastUsed: vDate
          });
        }
      }
      
      for (const [name, data] of companyCounts) {
        this.companyCache.set(name, {
          name,
          frequency: data.count,
          lastUsed: data.lastUsed,
          variations: this.commonVariations.get(name) || [name]
        });
      }
    } catch (error) {
      console.error('Failed to load company usage:', error);
    }
  }

  private async saveCompanyUsage(): Promise<void> {
    // Implicitly saved via vehicle storage in this app architecture,
    // but we could cache specific suggestion data if needed.
  }
}
