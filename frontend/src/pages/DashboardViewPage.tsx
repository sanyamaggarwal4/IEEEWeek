import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAIInsights, type AIResponse } from '../services/aiService';
import { generateMetadata, type DatasetMetadata } from '../utils/metadata';
import type { ParsedData } from '../utils/fileParsers';
import ChartCard from '../components/ChartCard';
import DataTable from '../components/DataTable';
import { supabase } from '../services/supabase';
import './DashboardViewPage.css';

const DashboardViewPage = () => {
    const { id } = useParams<{ id: string }>();
    const { user, signOut } = useAuth();
    const navigate = useNavigate();

    const [data, setData] = useState<ParsedData | null>(null);
    const [metadata, setMetadata] = useState<DatasetMetadata | null>(null);
    const [aiResult, setAiResult] = useState<AIResponse | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [saved, setSaved] = useState(false);

    /* ---- Load data ---- */
    useEffect(() => {
        if (id === 'new') {
            // Fresh upload — read from sessionStorage
            const rawData = sessionStorage.getItem('zq_parsed_data');
            const rawMeta = sessionStorage.getItem('zq_metadata');

            if (!rawData || !rawMeta) {
                navigate('/upload', { replace: true });
                return;
            }

            const parsedData: ParsedData = JSON.parse(rawData);
            const parsedMeta: DatasetMetadata = JSON.parse(rawMeta);
            setData(parsedData);
            setMetadata(parsedMeta);

            // Call AI
            setAnalyzing(true);
            getAIInsights(parsedMeta)
                .then((result) => setAiResult(result))
                .finally(() => setAnalyzing(false));
        } else {
            // Load saved dashboard from Supabase
            loadSavedDashboard(id!);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const loadSavedDashboard = async (dashboardId: string) => {
        const { data: row, error } = await supabase
            .from('dashboards')
            .select('*')
            .eq('id', dashboardId)
            .single();

        if (error || !row) {
            navigate('/dashboards', { replace: true });
            return;
        }

        const parsedData = row.metadata_json.sampleRows ?? [];
        setData(parsedData);
        setMetadata(row.metadata_json as DatasetMetadata);
        setAiResult(row.ai_json as AIResponse);
        setSaved(true);
    };

    /* ---- Save dashboard ---- */
    const handleSave = async () => {
        if (!user || !metadata || !aiResult) return;

        const { error } = await supabase.from('dashboards').insert({
            user_id: user.id,
            title: `${aiResult.dataset_type} Dashboard`,
            dataset_type: aiResult.dataset_type,
            metadata_json: metadata,
            ai_json: aiResult,
            chart_config: aiResult.recommended_charts,
        });

        if (!error) {
            setSaved(true);
            // Clear session data
            sessionStorage.removeItem('zq_parsed_data');
            sessionStorage.removeItem('zq_metadata');
        }
    };

    /* ---- Render: Analyzing ---- */
    if (analyzing || (!aiResult && id === 'new')) {
        return (
            <div className="dashboard-page">
                <div className="analyzing-splash">
                    <div className="spinner" />
                    <span className="analyzing-text">Analyzing your data…</span>
                    <span className="analyzing-subtext">Our AI is generating insights and recommending charts.</span>
                </div>
            </div>
        );
    }

    if (!data || !metadata || !aiResult) return null;

    const dashboardTitle = `${aiResult.dataset_type.charAt(0).toUpperCase() + aiResult.dataset_type.slice(1)} Dashboard`;

    return (
        <div className="dashboard-page">
            {/* ---- Header ---- */}
            <header className="dashboard-header">
                <div className="dashboard-header-left">
                    <div className="upload-header-logo">⚡</div>
                    <span className="dashboard-title">{dashboardTitle}</span>
                </div>
                <div className="dashboard-header-actions">
                    {id === 'new' && !saved && (
                        <button className="btn-primary" onClick={handleSave}>
                            💾 Save Dashboard
                        </button>
                    )}
                    {saved && <span style={{ color: 'var(--color-success)', fontSize: 'var(--font-size-sm)' }}>✓ Saved</span>}
                    <button className="btn-secondary" onClick={() => navigate('/upload')}>
                        New Upload
                    </button>
                    <button className="btn-secondary" onClick={() => navigate('/dashboards')}>
                        My Dashboards
                    </button>
                    <button className="btn-secondary" onClick={signOut}>
                        Sign out
                    </button>
                </div>
            </header>

            <main className="dashboard-content">
                {/* ---- Key Metrics ---- */}
                {aiResult.key_metrics.length > 0 && (
                    <div className="metrics-strip">
                        {aiResult.key_metrics.map((metric, i) => (
                            <div className="metric-card glass" key={i}>
                                <div className="metric-card-value">{metric.split(':')[1]?.trim() ?? metric}</div>
                                <div className="metric-card-label">{metric.split(':')[0]?.trim() ?? ''}</div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ---- AI Insights ---- */}
                <div className="insights-section glass">
                    <h2>💡 AI Insights</h2>
                    {aiResult.insights.map((insight, i) => (
                        <div className="insight-item" key={i}>
                            {insight}
                        </div>
                    ))}
                </div>

                {/* ---- Charts ---- */}
                <div className="charts-grid">
                    {aiResult.recommended_charts.map((chart, i) => (
                        <ChartCard key={i} config={chart} data={data} index={i} />
                    ))}
                </div>

                {/* ---- Data Preview ---- */}
                <div className="data-preview-section glass">
                    <h2>📋 Data Preview</h2>
                    <DataTable data={data} maxRows={10} />
                </div>
            </main>
        </div>
    );
};

export default DashboardViewPage;
