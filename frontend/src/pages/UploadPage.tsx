import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { parseFile, parseGoogleSheet, type ParsedData } from '../utils/fileParsers';
import { generateMetadata, type DatasetMetadata } from '../utils/metadata';
import './UploadPage.css';

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

const UploadPage = () => {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [dragActive, setDragActive] = useState(false);
    const [sheetsUrl, setSheetsUrl] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [processing, setProcessing] = useState(false);

    /** Shared handler after data is parsed */
    const handleParsedData = useCallback(
        (data: ParsedData) => {
            const metadata: DatasetMetadata = generateMetadata(data);
            // Store in sessionStorage so dashboard page can read it
            sessionStorage.setItem('zq_parsed_data', JSON.stringify(data));
            sessionStorage.setItem('zq_metadata', JSON.stringify(metadata));
            navigate('/dashboard/new');
        },
        [navigate],
    );

    /** Validate & process a File */
    const processFile = useCallback(
        async (file: File) => {
            setError(null);

            if (file.size > MAX_FILE_SIZE) {
                setError('File exceeds 15 MB limit.');
                return;
            }

            const ext = file.name.split('.').pop()?.toLowerCase();
            if (!['csv', 'xlsx', 'xls'].includes(ext ?? '')) {
                setError('Unsupported file type. Please upload a CSV or Excel file.');
                return;
            }

            setProcessing(true);
            try {
                const data = await parseFile(file);
                handleParsedData(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to parse file.');
            } finally {
                setProcessing(false);
            }
        },
        [handleParsedData],
    );

    /* ---- Drag & Drop ---- */
    const handleDrag = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
        else if (e.type === 'dragleave') setDragActive(false);
    };

    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files?.[0]) {
            processFile(e.dataTransfer.files[0]);
        }
    };

    const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            processFile(e.target.files[0]);
        }
    };

    /* ---- Google Sheets ---- */
    const handleSheetsImport = async () => {
        if (!sheetsUrl.trim()) return;
        setError(null);
        setProcessing(true);
        try {
            const data = await parseGoogleSheet(sheetsUrl);
            handleParsedData(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch Google Sheet.');
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="upload-page">
            {/* ---- Header ---- */}
            <header className="upload-header">
                <div className="upload-header-left">
                    <div className="upload-header-logo">⚡</div>
                    <span className="upload-header-title">ZeroQuery</span>
                </div>
                <div className="upload-header-actions">
                    <button className="btn-secondary" onClick={() => navigate('/dashboards')}>
                        My Dashboards
                    </button>
                    <button className="btn-secondary" onClick={signOut}>
                        Sign out
                    </button>
                </div>
            </header>

            {/* ---- Content ---- */}
            <main className="upload-content">
                <div className="upload-card">
                    <h2>Upload your data</h2>
                    <p>Drop a CSV / Excel file or paste a public Google Sheets link.</p>

                    {/* Dropzone */}
                    <div
                        className={`dropzone${dragActive ? ' active' : ''}`}
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <span className="dropzone-icon">📂</span>
                        <span className="dropzone-label">
                            Drag & drop here, or <strong>click to browse</strong>
                        </span>
                        <span className="dropzone-hint">CSV or XLSX • Max 15 MB</span>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv,.xlsx,.xls"
                            style={{ display: 'none' }}
                            onChange={handleFileSelect}
                        />
                    </div>

                    {/* Divider */}
                    <div className="upload-divider">or</div>

                    {/* Google Sheets */}
                    <div className="sheets-input-group">
                        <input
                            type="url"
                            placeholder="Paste public Google Sheets URL…"
                            value={sheetsUrl}
                            onChange={(e) => setSheetsUrl(e.target.value)}
                        />
                        <button
                            className="btn-primary"
                            disabled={processing || !sheetsUrl.trim()}
                            onClick={handleSheetsImport}
                        >
                            Import
                        </button>
                    </div>

                    {/* Error */}
                    {error && <div className="upload-error">{error}</div>}

                    {/* Processing */}
                    {processing && (
                        <div className="upload-processing">
                            <div className="spinner" />
                            <span>Parsing your data…</span>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default UploadPage;
