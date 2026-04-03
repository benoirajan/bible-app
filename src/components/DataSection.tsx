import React from 'react';

interface DataSectionProps {
  importProgress: number | null;
  runImport: () => void;
  importError: string | null;
  fullImportProgress: number | null;
  runFullImport: () => void;
  fullImportError: string | null;
}

const DataSection: React.FC<DataSectionProps> = ({ importProgress, runImport, importError, fullImportProgress, runFullImport, fullImportError }) => {
  return (
    <div className="sidebar-section">
      <h3>Settings & Data</h3>
      <button className="import-button" onClick={runImport} disabled={importProgress !== null}>
        {importProgress !== null ? `Importing ${importProgress}%` : 'Import KJV Sample'}
      </button>
      {importProgress !== null && (
        <div className="progress-bar" role="progressbar" aria-valuenow={importProgress} aria-valuemin="0" aria-valuemax="100">
          <div className="progress-fill" style={{ width: `${importProgress}%` }}></div>
        </div>
      )}
      {importError && <div className="error-message">{importError}</div>}
      <button className="full-import-button" onClick={runFullImport} disabled={fullImportProgress !== null}>
        {fullImportProgress !== null ? `Importing Full Bible ${fullImportProgress}%` : 'Download Full Bible (KJV)'}
      </button>
      {fullImportProgress !== null && (
        <div className="progress-bar" role="progressbar" aria-valuenow={fullImportProgress} aria-valuemin="0" aria-valuemax="100">
          <div className="full-progress-fill" style={{ width: `${fullImportProgress}%` }}></div>
        </div>
      )}
      {fullImportError && <div className="error-message">{fullImportError}</div>}
    </div>
  );
};

export default DataSection;