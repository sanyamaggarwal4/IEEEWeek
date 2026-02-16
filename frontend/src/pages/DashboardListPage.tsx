import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabase';
import './DashboardListPage.css';

interface DashboardRow {
    id: string;
    title: string;
    dataset_type: string;
    created_at: string;
}

const DashboardListPage = () => {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const [dashboards, setDashboards] = useState<DashboardRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        fetchDashboards();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const fetchDashboards = async () => {
        const { data, error } = await supabase
            .from('dashboards')
            .select('id, title, dataset_type, created_at')
            .eq('user_id', user!.id)
            .order('created_at', { ascending: false });

        if (!error && data) {
            setDashboards(data);
        }
        setLoading(false);
    };

    const handleDelete = async (e: React.MouseEvent, dashboardId: string) => {
        e.stopPropagation();
        if (!confirm('Delete this dashboard?')) return;

        const { error } = await supabase.from('dashboards').delete().eq('id', dashboardId);
        if (!error) {
            setDashboards((prev) => prev.filter((d) => d.id !== dashboardId));
        }
    };

    const formatDate = (iso: string) => {
        return new Date(iso).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="spinner" />
            </div>
        );
    }

    return (
        <div className="dashboards-page">
            {/* Header */}
            <header className="upload-header">
                <div className="upload-header-left">
                    <div className="upload-header-logo">⚡</div>
                    <span className="upload-header-title">ZeroQuery</span>
                </div>
                <div className="upload-header-actions">
                    <button className="btn-primary" onClick={() => navigate('/upload')}>
                        + New Upload
                    </button>
                    <button className="btn-secondary" onClick={signOut}>
                        Sign out
                    </button>
                </div>
            </header>

            <main className="dashboards-content">
                <h1>My Dashboards</h1>

                {dashboards.length === 0 ? (
                    <div className="dashboards-empty glass">
                        <p>You haven't saved any dashboards yet.</p>
                        <button className="btn-primary" onClick={() => navigate('/upload')}>
                            Upload your first dataset
                        </button>
                    </div>
                ) : (
                    <div className="dashboard-list">
                        {dashboards.map((d) => (
                            <div
                                key={d.id}
                                className="dashboard-item glass"
                                onClick={() => navigate(`/dashboard/${d.id}`)}
                            >
                                <div className="dashboard-item-info">
                                    <div className="dashboard-item-title">{d.title}</div>
                                    <div className="dashboard-item-meta">
                                        {d.dataset_type} • {formatDate(d.created_at)}
                                    </div>
                                </div>
                                <div className="dashboard-item-actions">
                                    <button className="btn-danger" onClick={(e) => handleDelete(e, d.id)}>
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default DashboardListPage;
