import React from 'react';

interface CloudSyncProps {
  isSyncing: boolean;
  syncMeta: { lastSyncTime?: number } | null;
  startSync: () => void;
  connectionMessage: string | null;
  checkCloudConnection: () => void;
}

const CloudSync: React.FC<CloudSyncProps> = ({ isSyncing, syncMeta, startSync, connectionMessage, checkCloudConnection }) => {
  return (
    <div className="sidebar-section">
      <h3>Cloud Sync</h3>
      <div className="sync-controls">
        <button className="sync-button" onClick={startSync} disabled={isSyncing}>
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </button>
        {syncMeta?.lastSyncTime && (
          <div className="last-sync">
            Last: {new Date(syncMeta.lastSyncTime).toLocaleString()}
          </div>
        )}
        <button className="check-connection" onClick={checkCloudConnection}>
          Check Connection
        </button>
        {connectionMessage && <div className={connectionMessage.includes('Failed') ? 'error-message' : 'success-message'}>{connectionMessage}</div>}
      </div>
    </div>
  );
};

export default CloudSync;