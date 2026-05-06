import React, { useState, useCallback, useRef } from 'react';
import SpectrogramPlayer from 'react-audio-spectrogram-player';
import AnnotationPanel from './components/AnnotationPanel';
import FileUploader from './components/FileUploader';
import ExportModal from './components/ExportModal';
import './App.css';

function App() {
  const [audioSrc, setAudioSrc] = useState(null);
  const [audioFileName, setAudioFileName] = useState('');
  const [annotationLayers, setAnnotationLayers] = useState([
    { id: 'layer-1', title: 'Layer 1', color: '#1a6b8a', annotations: [], height: 32 },
  ]);
  const [activeLayerId, setActiveLayerId] = useState('layer-1');
  const [showExport, setShowExport] = useState(false);
  const [spectrogramSettings, setSpectrogramSettings] = useState({
    colormap: 'inferno',
    specHeight: 220,
    navHeight: 60,
    dark: true,
    n_fft: 1024,
    hop_length: 160,
    n_mels: 128,
    top_db: 80,
  });
  const layerIdCounter = useRef(2);

  const builtAnnotations = annotationLayers
    .filter(l => l.annotations.length > 0)
    .map(layer => ({
      data: layer.annotations.map(a => [a.start, a.end, a.label]),
      title: layer.title + ':',
      height: layer.height,
      strokeWidth: 1,
    }));

  const handleFileLoad = useCallback((src, name) => {
    setAudioSrc(src);
    setAudioFileName(name);
  }, []);

  const addAnnotation = useCallback((annotation) => {
    setAnnotationLayers(prev =>
      prev.map(layer =>
        layer.id === activeLayerId
          ? { ...layer, annotations: [...layer.annotations, { ...annotation, id: `ann-${Date.now()}` }] }
          : layer
      )
    );
  }, [activeLayerId]);

  const updateAnnotation = useCallback((layerId, annId, changes) => {
    setAnnotationLayers(prev =>
      prev.map(layer =>
        layer.id === layerId
          ? { ...layer, annotations: layer.annotations.map(a => a.id === annId ? { ...a, ...changes } : a) }
          : layer
      )
    );
  }, []);

  const deleteAnnotation = useCallback((layerId, annId) => {
    setAnnotationLayers(prev =>
      prev.map(layer =>
        layer.id === layerId
          ? { ...layer, annotations: layer.annotations.filter(a => a.id !== annId) }
          : layer
      )
    );
  }, []);

  const addLayer = useCallback(() => {
    const id = `layer-${layerIdCounter.current++}`;
    const colors = ['#1a6b8a', '#2d7a4f', '#7a4f2d', '#4f2d7a', '#7a2d4f'];
    setAnnotationLayers(prev => [
      ...prev,
      { id, title: `Layer ${prev.length + 1}`, color: colors[prev.length % colors.length], annotations: [], height: 32 }
    ]);
    setActiveLayerId(id);
  }, []);

  const removeLayer = useCallback((layerId) => {
    setAnnotationLayers(prev => {
      const next = prev.filter(l => l.id !== layerId);
      if (next.length === 0) return prev;
      return next;
    });
    setActiveLayerId(prev => prev === layerId ? annotationLayers.find(l => l.id !== layerId)?.id : prev);
  }, [annotationLayers]);

  const updateLayer = useCallback((layerId, changes) => {
    setAnnotationLayers(prev =>
      prev.map(l => l.id === layerId ? { ...l, ...changes } : l)
    );
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <span className="media-type-badge">Audio</span>
          {audioFileName && (
            <span className="file-badge">{audioFileName}</span>
          )}
        </div>
        <div className="header-right">
          {audioSrc && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowExport(true)}>
                Export JSON
              </button>
              <div className="header-divider" />
            </>
          )}
          {!audioSrc
            ? <FileUploader onFileLoad={handleFileLoad} />
            : <button className="btn btn-ghost btn-sm" onClick={() => { setAudioSrc(null); setAudioFileName(''); }}>
                Close file
              </button>
          }
        </div>
      </header>

      <main className="app-main">
        {!audioSrc ? (
          <div className="welcome-screen">
            <div className="welcome-content">
              <div className="welcome-icon">♪</div>
              <h1 className="welcome-title">Audio Annotation</h1>
              <p className="welcome-subtitle">
                Load an audio file to begin. Use annotation layers to label time intervals
                for transcription, coding, or event marking.
              </p>
              <FileUploader onFileLoad={handleFileLoad} large />
              <div className="welcome-hint">
                <span className="tag">.wav</span>
                <span className="tag">.mp3</span>
                <span className="tag">.ogg</span>
                <span className="tag">.flac</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="workspace">
            <section className="spectrogram-section">
              <div className="section-header">
                <span className="section-label">Spectrogram</span>
                <div className="settings-row">
                  <label>Colormap
                    <select
                      value={spectrogramSettings.colormap}
                      onChange={e => setSpectrogramSettings(s => ({ ...s, colormap: e.target.value }))}
                    >
                      {['inferno', 'viridis', 'magma', 'plasma', 'cividis', 'turbo'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>Height
                    <input
                      type="range" min={120} max={400} step={20}
                      value={spectrogramSettings.specHeight}
                      onChange={e => setSpectrogramSettings(s => ({ ...s, specHeight: +e.target.value }))}
                    />
                    <span>{spectrogramSettings.specHeight}px</span>
                  </label>
                  <label>top_dB
                    <input
                      type="range" min={40} max={120} step={5}
                      value={spectrogramSettings.top_db}
                      onChange={e => setSpectrogramSettings(s => ({ ...s, top_db: +e.target.value }))}
                    />
                    <span>{spectrogramSettings.top_db}</span>
                  </label>
                </div>
              </div>
              <div className="player-wrapper">
                <SpectrogramPlayer
                  key={`${audioSrc}-${spectrogramSettings.colormap}-${spectrogramSettings.top_db}`}
                  src={audioSrc}
                  colormap={spectrogramSettings.colormap}
                  specHeight={spectrogramSettings.specHeight}
                  navHeight={spectrogramSettings.navHeight}
                  top_db={spectrogramSettings.top_db}
                  n_fft={spectrogramSettings.n_fft}
                  hop_length={spectrogramSettings.hop_length}
                  n_mels={spectrogramSettings.n_mels}
                  annotations={builtAnnotations}
                  navigator
                  settings
                  dark
                />
              </div>
            </section>

            <AnnotationPanel
              layers={annotationLayers}
              activeLayerId={activeLayerId}
              onSelectLayer={setActiveLayerId}
              onAddLayer={addLayer}
              onRemoveLayer={removeLayer}
              onUpdateLayer={updateLayer}
              onAddAnnotation={addAnnotation}
              onUpdateAnnotation={updateAnnotation}
              onDeleteAnnotation={deleteAnnotation}
            />
          </div>
        )}
      </main>

      {showExport && (
        <ExportModal
          layers={annotationLayers}
          audioFileName={audioFileName}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
}

export default App;