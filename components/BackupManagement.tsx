
import React, { useState, useEffect } from 'react';
import { EnhancedBackupService } from '../services/enhancedBackupService';
import { Download, RefreshCw, Database, BarChart3, AlertCircle } from 'lucide-react';

export const BackupManagement: React.FC = () => {
  const [backups, setBackups] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadBackups();
    loadStatistics();
  }, []);

  const loadBackups = async () => {
    const storedBackups = await EnhancedBackupService.getStoredBackups();
    setBackups(storedBackups);
  };

  const loadStatistics = async () => {
    const stats = await EnhancedBackupService.getBackupStatistics();
    setStatistics(stats);
  };

  const handleCreateBackup = async () => {
    if (!window.confirm('Create a new backup now?')) return;
    setIsLoading(true);
    const success = await EnhancedBackupService.triggerManualBackup();
    if (success) {
      await loadBackups();
      await loadStatistics();
    }
    setIsLoading(false);
  };

  const handleRestoreBackup = async (backupId: string) => {
    const backup = backups.find(b => b.id === backupId);
    
    if (backup && window.confirm(
      `WARNING: Restore backup from ${new Date(backup.timestamp).toLocaleString()}?\n\nThis will OVERWRITE all current data with the ${backup.vehicleCount} vehicles in this backup. This cannot be undone.`
    )) {
      setIsLoading(true);
      const success = await EnhancedBackupService.restoreFromBackup(backupId);
      if (success) {
        alert('Restore successful. The page will now reload.');
        window.location.reload();
      } else {
        alert('Restore failed.');
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-600" />
            Backup & Restore
          </h3>
          <p className="text-sm text-slate-500">
            Automated backups occur every 30 mins (if changes detected).
          </p>
        </div>
        
        <button
          onClick={handleCreateBackup}
          disabled={isLoading}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-sm font-medium"
        >
          {isLoading ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Download className="w-4 h-4 mr-2" />
          )}
          Create Backup
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <div className="text-xs text-slate-500 font-bold uppercase mb-1">Total Changes</div>
          <div className="text-xl font-black text-slate-900">{statistics.totalChanges || 0}</div>
        </div>
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <div className="text-xs text-slate-500 font-bold uppercase mb-1">Stored Backups</div>
          <div className="text-xl font-black text-slate-900">{backups.length}</div>
        </div>
      </div>

      {/* List */}
      <div>
        <h4 className="text-sm font-bold text-slate-900 mb-3">Recent Backups</h4>
        {backups.length === 0 ? (
          <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
            <Database className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No backups found.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
            {backups.map((backup) => (
              <div
                key={backup.id}
                className="flex items-center justify-between p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${backup.reason === 'manual' ? 'bg-blue-500' : 'bg-green-500'}`}></span>
                    <span className="text-sm font-bold text-slate-800">
                        {new Date(backup.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 ml-4">
                    {backup.vehicleCount} vehicles • {backup.reason}
                  </p>
                </div>
                
                <button
                  onClick={() => handleRestoreBackup(backup.id)}
                  className="px-3 py-1 text-xs bg-white border border-slate-300 text-slate-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded-md transition-colors font-medium"
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
