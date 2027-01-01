import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SAMPLE_NOTES } from './data/samples';
import { extractLatexFromFile } from './utils/extractor';
import { renderLatexToHtml } from './utils/latexRenderer';

const SUBJECTS = [
  'Auto',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Computer Science',
  'General Notes',
];

function getInitialTheme() {
  const saved = localStorage.getItem('fastx_theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function isSupportedFile(file) {
  if (!file) return false;
  const name = file.name.toLowerCase();
  return (
    file.type === 'image/png' ||
    file.type === 'application/pdf' ||
    name.endsWith('.png') ||
    name.endsWith('.pdf')
  );
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewName, setPreviewName] = useState('');
  const [isPdf, setIsPdf] = useState(false);

  const [subject, setSubject] = useState('Auto');
  const [fullDocument, setFullDocument] = useState(false);
  const [latex, setLatex] = useState(SAMPLE_NOTES[0].latex);
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'code' | 'preview'

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('fastx_gemini_key') || '');
  const [backendUrl, setBackendUrl] = useState(() => localStorage.getItem('fastx_backend_url') || '');

  const fileInputRef = useRef(null);

  // Apply light/dark theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fastx_theme', theme);
  }, [theme]);

  // Revoke object URLs when preview changes
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Global Ctrl+V / Cmd+V clipboard paste support for PNG screenshots
  useEffect(() => {
    const handlePaste = (event) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type === 'image/png' || item.type === 'application/pdf') {
          const pastedFile = item.getAsFile();
          if (pastedFile) {
            loadFile(pastedFile);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const renderedHtml = useMemo(() => renderLatexToHtml(latex), [latex]);

  function loadFile(selected) {
    setError('');
    if (!isSupportedFile(selected)) {
      setError('Unsupported file type. Please upload a .png image or a .pdf document.');
      return;
    }
    const url = URL.createObjectURL(selected);
    const pdf = selected.type === 'application/pdf' || selected.name.toLowerCase().endsWith('.pdf');
    setFile(selected);
    setPreviewUrl(url);
    setPreviewName(selected.name);
    setIsPdf(pdf);
  }

  function clearFile() {
    setFile(null);
    setPreviewUrl('');
    setPreviewName('');
    setIsPdf(false);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function loadSample(sample) {
    setError('');
    setFile(null);
    setPreviewUrl(sample.previewUrl);
    setPreviewName(sample.fileName);
    setIsPdf(false);
    setSubject(sample.subject);
    setLatex(sample.latex);
  }

  async function handleConvert() {
    if (!file) {
      setError('Upload a PDF or PNG note first, or click a Sample Note below.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const result = await extractLatexFromFile({
        file,
        apiKey,
        backendUrl,
        subject,
        fullDocument,
      });
      setLatex(result);
    } catch (err) {
      setError(err.message || 'Conversion failed.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopy() {
    if (!latex) return;
    await navigator.clipboard.writeText(latex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!latex) return;
    const blob = new Blob([latex], { type: 'application/x-tex;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = previewName ? previewName.replace(/\.(png|pdf)$/i, '.tex') : 'notes.tex';
    a.click();
    URL.revokeObjectURL(url);
  }

  function saveSettings(e) {
    e.preventDefault();
    localStorage.setItem('fastx_gemini_key', apiKey.trim());
    localStorage.setItem('fastx_backend_url', backendUrl.trim());
    setShowSettings(false);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">FX</div>
          <div>
            <div className="brand-title">FaStX</div>
            <div className="brand-sub">Notes (PDF / PNG) to LaTeX</div>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle light and dark mode"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button type="button" className="btn" onClick={() => setShowSettings(true)}>
            <Settings size={16} />
            <span>Settings</span>
          </button>
        </div>
      </header>

      <main className="workspace">
        {/* Left Pane: Note Upload & Controls */}
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">
              <Upload size={15} />
              Input Note (PDF or PNG)
            </span>
            {previewUrl && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={clearFile}>
                <Trash2 size={14} />
                Clear
              </button>
            )}
          </div>

          <div className="panel-body">
            {!previewUrl ? (
              <div
                className={`dropzone ${isDragging ? 'dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) loadFile(dropped);
                }}
              >
                <Upload size={26} color="var(--accent)" />
                <div className="dropzone-title">Drop your PDF or PNG note here</div>
                <div className="dropzone-hint">
                  Click to browse, or press <span className="kbd">Ctrl+V</span> to paste a screenshot
                </div>
              </div>
            ) : (
              <div className="file-preview-box">
                <div className="file-preview-bar">
                  <span className="file-name">{previewName}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace
                  </button>
                </div>
                <div className="file-preview-content">
                  {isPdf ? (
                    <iframe src={previewUrl} title="PDF Preview" />
                  ) : (
                    <img src={previewUrl} alt="Uploaded note preview" />
                  )}
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,application/pdf,image/png"
              hidden
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                if (chosen) loadFile(chosen);
              }}
            />

            <div className="samples-row">
              <span className="samples-label">Try sample:</span>
              {SAMPLE_NOTES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => loadSample(sample)}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="controls-row">
              <select
                className="select-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                aria-label="Subject"
              >
                {SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    Subject: {subj}
                  </option>
                ))}
              </select>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={fullDocument}
                  onChange={(e) => setFullDocument(e.target.checked)}
                />
                Full .tex document
              </label>

              <button
                type="button"
                className="btn btn-primary"
                style={{ marginLeft: 'auto' }}
                disabled={isLoading || !file}
                onClick={handleConvert}
              >
                {isLoading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                <span>{isLoading ? 'Converting...' : 'Convert to LaTeX'}</span>
              </button>
            </div>

            {error && <div className="error-banner">{error}</div>}
          </div>
        </section>

        {/* Right Pane: LaTeX Code + Live Preview */}
        <section className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <FileText size={15} />
              Output
            </div>

            <div className="tabs" role="tablist">
              <button
                type="button"
                className={`tab-btn ${viewMode === 'split' ? 'active' : ''}`}
                onClick={() => setViewMode('split')}
              >
                Split
              </button>
              <button
                type="button"
                className={`tab-btn ${viewMode === 'code' ? 'active' : ''}`}
                onClick={() => setViewMode('code')}
              >
                LaTeX
              </button>
              <button
                type="button"
                className={`tab-btn ${viewMode === 'preview' ? 'active' : ''}`}
                onClick={() => setViewMode('preview')}
              >
                Preview
              </button>
            </div>

            <div className="topbar-actions">
              <button type="button" className="btn btn-sm" onClick={handleCopy} disabled={!latex}>
                {copied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button type="button" className="btn btn-sm" onClick={handleDownload} disabled={!latex}>
                <Download size={14} />
                <span>.tex</span>
              </button>
            </div>
          </div>

          <div className={viewMode === 'split' ? 'output-split' : 'output-single'}>
            {(viewMode === 'split' || viewMode === 'code') && (
              <div className="code-pane">
                <textarea
                  className="latex-textarea"
                  value={latex}
                  onChange={(e) => setLatex(e.target.value)}
                  placeholder="Generated LaTeX code will appear here..."
                  spellCheck={false}
                />
              </div>
            )}

            {(viewMode === 'split' || viewMode === 'preview') && (
              <div className="preview-pane">
                {renderedHtml ? (
                  <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
                ) : (
                  <div className="preview-empty">
                    Upload a PDF or PNG note, or edit the LaTeX code to see the live preview.
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {showSettings && (
        <div className="modal-backdrop" onClick={() => setShowSettings(false)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveSettings}
          >
            <div className="modal-header">
              <h2 className="modal-title">FaStX Settings</h2>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setShowSettings(false)}
                aria-label="Close settings"
              >
                <X size={16} />
              </button>
            </div>

            <div className="field">
              <label htmlFor="gemini-key">Gemini API Key</label>
              <input
                id="gemini-key"
                type="password"
                className="text-input"
                placeholder="AIza..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <span className="field-help">
                Stored only in your browser (localStorage). Used to convert PDF and PNG notes via
                Gemini 3.5 Flash Lite.
              </span>
            </div>

            <div className="field">
              <label htmlFor="backend-url">Custom Backend URL (Optional)</label>
              <input
                id="backend-url"
                type="url"
                className="text-input"
                placeholder="http://localhost:8000/extract"
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
              />
              <span className="field-help">
                Leave blank to call Gemini directly from the browser. Set this if you run your own
                FastAPI + OpenCV backend.
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn" onClick={() => setShowSettings(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
