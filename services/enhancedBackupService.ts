
import { Vehicle } from '../types';

export class EnhancedBackupService {
  private static changeCount = 0;
  private static readonly CHANGES_BEFORE_BACKUP = 25;
  private static readonly DAILY_BACKUP_KEY = 'lastDailyBackup';
  private static readonly BACKUP_STATS_KEY = 'backupStatistics';
  private static readonly AUTO_BACKUPS_KEY = 'autoBackups';
  private static readonly MIN_BACKUP_INTERVAL = 30 * 60 * 1000; // 30 minutes

  private static lastBackupTime: number = 0;

  static async trackChange(changeType: string, details: string = ''): Promise<void> {
    this.changeCount++;
    
    const now = Date.now();
    const timeSinceLastBackup = now - this.lastBackupTime;

    if (this.changeCount >= this.CHANGES_BEFORE_BACKUP && timeSinceLastBackup > this.MIN_BACKUP_INTERVAL) {
      await this.createBackup('change-based');
      this.changeCount = 0;
      this.lastBackupTime = now;
    }

    await this.checkDailyBackup();
    await this.updateBackupStatistics(changeType);
  }

  static async createBackup(reason: string = 'manual'): Promise<boolean> {
    try {
      console.log(`Creating backup: ${reason}`);
      
      const vehiclesStr = localStorage.getItem('gatekeeper_vehicles_db_v1');
      const blacklistStr = localStorage.getItem('gatekeeper_blacklist_v1');
      
      const vehicles = vehiclesStr ? JSON.parse(vehiclesStr) : [];
      const blacklist = blacklistStr ? JSON.parse(blacklistStr) : [];

      const backupData = {
        version: '2.0',
        timestamp: new Date().toISOString(),
        reason,
        metadata: {
          vehicleCount: vehicles.length,
          blacklistCount: blacklist.length,
        },
        data: {
          vehicles,
          blacklist
        }
      };

      if (reason === 'manual') {
        await this.downloadBackupFile(backupData, reason);
      }
      
      await this.saveBackupToStorage(backupData);
      return true;
    } catch (error) {
      console.error('Backup failed:', error);
      return false;
    }
  }

  private static async downloadBackupFile(backupData: any, reason: string): Promise<void> {
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gatekeeper-backup-${new Date().toISOString().split('T')[0]}-${reason}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  private static async saveBackupToStorage(backupData: any): Promise<void> {
    const backups = await this.getStoredBackups();
    
    backups.unshift({
      id: Date.now().toString(),
      timestamp: new Date(),
      reason: backupData.reason,
      vehicleCount: backupData.metadata.vehicleCount,
      data: backupData
    });

    // Keep only last 10 backups
    if (backups.length > 10) {
      backups.splice(10);
    }

    localStorage.setItem(this.AUTO_BACKUPS_KEY, JSON.stringify(backups));
  }

  static async getStoredBackups(): Promise<any[]> {
    try {
      const stored = localStorage.getItem(this.AUTO_BACKUPS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  static async restoreFromBackup(backupId: string): Promise<boolean> {
    try {
      const backups = await this.getStoredBackups();
      const backup = backups.find(b => b.id === backupId);
      
      if (!backup) throw new Error('Backup not found');

      const { data } = backup.data;

      if (data.vehicles) {
        localStorage.setItem('gatekeeper_vehicles_db_v1', JSON.stringify(data.vehicles));
      }
      if (data.blacklist) {
        localStorage.setItem('gatekeeper_blacklist_v1', JSON.stringify(data.blacklist));
      }

      return true;
    } catch (error) {
      console.error('Restore failed:', error);
      return false;
    }
  }

  private static async checkDailyBackup(): Promise<void> {
    const today = new Date().toDateString();
    const lastBackup = localStorage.getItem(this.DAILY_BACKUP_KEY);

    if (lastBackup !== today) {
      await this.createBackup('daily');
      localStorage.setItem(this.DAILY_BACKUP_KEY, today);
    }
  }

  private static async updateBackupStatistics(changeType: string): Promise<void> {
    const stats = await this.getBackupStatistics();
    stats.totalChanges++;
    stats.lastChange = new Date().toISOString();
    stats.changeTypes[changeType] = (stats.changeTypes[changeType] || 0) + 1;
    localStorage.setItem(this.BACKUP_STATS_KEY, JSON.stringify(stats));
  }

  static async getBackupStatistics(): Promise<any> {
    try {
      return JSON.parse(localStorage.getItem(this.BACKUP_STATS_KEY) || '{"totalChanges": 0, "changeTypes": {}}');
    } catch {
      return { totalChanges: 0, changeTypes: {} };
    }
  }

  static async triggerManualBackup(): Promise<boolean> {
    return await this.createBackup('manual');
  }
}
