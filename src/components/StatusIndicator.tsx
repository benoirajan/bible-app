import React from 'react';

interface StatusIndicatorProps {
  isOnline: boolean;
  db: any; // Dexie instance
  setupComplete: boolean;
}

const StatusIndicator: React.FC<StatusIndicatorProps> = ({ isOnline, db, setupComplete }) => {
  return (
    <div className={`status-indicator ${!isOnline ? 'offline' : ''}`}>
      <div>Status: {isOnline ? 'Online' : 'Offline'}</div>
      <div className="status-text">DB Version: {db.verno}</div>
      <div className="status-text">Setup: {setupComplete ? 'Complete' : 'Initializing...'}</div>
    </div>
  );
};

export default StatusIndicator;