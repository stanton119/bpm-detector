import { useEffect } from 'react';
import { useAudioProcessor } from './hooks/useAudioProcessor';
import { useBPMHistory } from './hooks/useBPMHistory';
import { BPMGraph } from './components/BPMGraph';
import './App.css';

function App() {
  const { 
    isActive, 
    start, 
    stop, 
    currentBPM, 
    volume, 
    detectionMethod, 
    setDetectionMethod,
    windowSize,
    setWindowSize,
    isXRayMode,
    setIsXRayMode,
    acfData
  } = useAudioProcessor();
  const { history, addEntry, clearHistory } = useBPMHistory();

  useEffect(() => {
    if (currentBPM > 0) {
      addEntry(currentBPM);
    }
  }, [currentBPM, addEntry]);

  const handleToggle = () => {
    if (isActive) {
      stop();
    } else {
      clearHistory();
      start();
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>BPM Detector</h1>
        <p>Real-time tempo identification for musicians</p>
      </header>

      <main className="app-main">
        <div className="volume-meter-container">
          <div 
            className="volume-bar" 
            style={{ width: `${Math.min(volume * 100, 100)}%` }}
          />
        </div>

        <div className="bpm-readout-container">
          <div className={`bpm-value ${currentBPM > 0 ? 'active' : ''}`}>
            {currentBPM > 0 ? Math.round(currentBPM) : '--'}
          </div>
          <div className="bpm-label">BPM</div>
        </div>

        <div className="status-indicator">
          {isActive ? (
            <span className="listening">● Listening ({detectionMethod === 'peak' ? 'Peak' : 'Auto-Correlation'})...</span>
          ) : (
            <span className="idle">Press Start to Detect</span>
          )}
        </div>

        <div className="method-selector">
          <button 
            className={`method-btn ${detectionMethod === 'peak' ? 'active' : ''}`}
            onClick={() => setDetectionMethod('peak')}
          >
            Peak Detection
          </button>
          <button 
            className={`method-btn ${detectionMethod === 'autocorrelation' ? 'active' : ''}`}
            onClick={() => setDetectionMethod('autocorrelation')}
          >
            Auto-Correlation
          </button>
        </div>

        {detectionMethod === 'autocorrelation' && (
          <div className="stability-control">
            <div className="stability-header">
              <label>Detection Stability: <strong>{windowSize}s</strong></label>
              <span className="stability-tag">
                {windowSize <= 2.5 ? 'Live Tracking' : windowSize <= 5.5 ? 'Balanced' : 'Rock Solid'}
              </span>
            </div>
            <input 
              type="range" 
              min="1.0" 
              max="8.0" 
              step="0.5" 
              value={windowSize} 
              onChange={(e) => setWindowSize(parseFloat(e.target.value))}
              className="stability-slider"
            />
            <div style={{ marginTop: '15px' }}>
              <button 
                className={`method-btn ${isXRayMode ? 'active' : ''}`}
                onClick={() => setIsXRayMode(!isXRayMode)}
                style={{ fontSize: '0.8rem', padding: '6px 15px' }}
              >
                {isXRayMode ? 'Hide ACF Debug' : 'Show ACF Debug (X-Ray)'}
              </button>
            </div>
          </div>
        )}

        <BPMGraph history={history} xRayData={acfData} />

        <div className="controls">
          <button 
            className={`btn-primary ${isActive ? 'stop' : 'start'}`}
            onClick={handleToggle}
          >
            {isActive ? 'Stop Detector' : 'Start Detector'}
          </button>
        </div>
      </main>

      <footer className="app-footer">
        <p>Detecting tempo from microphone input | Dynamic session history with zoom</p>
      </footer>
    </div>
  );
}

export default App;
