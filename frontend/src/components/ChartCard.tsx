import {
    BarChart, Bar,
    LineChart, Line,
    PieChart, Pie, Cell,
    ScatterChart, Scatter,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { ChartRecommendation } from '../services/aiService';
import type { ParsedData } from '../utils/fileParsers';

/* ---- Color palette for charts ---- */
const COLORS = ['#6C5CE7', '#00CEC9', '#FDCB6E', '#FF6B6B', '#55EFC4', '#A29BFE', '#fab1a0', '#74b9ff'];

interface ChartCardProps {
    config: ChartRecommendation;
    data: ParsedData;
    index: number;
}

/**
 * Render a frequency-based histogram using a BarChart with binned data.
 */
function buildHistogramData(data: ParsedData, col: string) {
    const nums = data
        .map((r) => Number(r[col]))
        .filter((n) => !isNaN(n));

    if (nums.length === 0) return [];

    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const binCount = Math.min(10, Math.ceil(Math.sqrt(nums.length)));
    const binSize = (max - min) / binCount || 1;

    const bins = Array.from({ length: binCount }, (_, i) => ({
        label: `${Math.round(min + i * binSize)}–${Math.round(min + (i + 1) * binSize)}`,
        count: 0,
    }));

    nums.forEach((n) => {
        const idx = Math.min(Math.floor((n - min) / binSize), binCount - 1);
        bins[idx].count++;
    });

    return bins;
}

/**
 * Build frequency data for a Pie chart (count of each category).
 */
function buildPieData(data: ParsedData, col: string) {
    const freq: Record<string, number> = {};
    data.forEach((r) => {
        const key = String(r[col] ?? 'Unknown');
        freq[key] = (freq[key] || 0) + 1;
    });
    return Object.entries(freq)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
}

const ChartCard = ({ config, data, index }: ChartCardProps) => {
    const { type, x, y } = config;
    const title = type === 'histogram' ? `${x} Distribution` : `${y} by ${x}`;

    const chartContent = (() => {
        switch (type) {
            case 'bar':
                return (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey={x} tick={{ fill: '#A0A0B8', fontSize: 12 }} />
                            <YAxis tick={{ fill: '#A0A0B8', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                                labelStyle={{ color: '#EAEAEA' }}
                            />
                            <Legend />
                            <Bar dataKey={y} fill={COLORS[index % COLORS.length]} radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                );

            case 'line':
                return (
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey={x} tick={{ fill: '#A0A0B8', fontSize: 12 }} />
                            <YAxis tick={{ fill: '#A0A0B8', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                                labelStyle={{ color: '#EAEAEA' }}
                            />
                            <Legend />
                            <Line type="monotone" dataKey={y} stroke={COLORS[index % COLORS.length]} strokeWidth={2} dot={{ r: 3 }} />
                        </LineChart>
                    </ResponsiveContainer>
                );

            case 'pie': {
                const pieData = buildPieData(data, x);
                return (
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                {pieData.map((_, i) => (
                                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                            />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                );
            }

            case 'histogram': {
                const histData = buildHistogramData(data, x);
                return (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={histData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="label" tick={{ fill: '#A0A0B8', fontSize: 11 }} />
                            <YAxis tick={{ fill: '#A0A0B8', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                                labelStyle={{ color: '#EAEAEA' }}
                            />
                            <Bar dataKey="count" fill={COLORS[index % COLORS.length]} radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                );
            }

            case 'scatter':
                return (
                    <ResponsiveContainer width="100%" height={300}>
                        <ScatterChart>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey={x} name={x} tick={{ fill: '#A0A0B8', fontSize: 12 }} />
                            <YAxis dataKey={y} name={y} tick={{ fill: '#A0A0B8', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                                cursor={{ strokeDasharray: '3 3' }}
                            />
                            <Scatter data={data} fill={COLORS[index % COLORS.length]} />
                        </ScatterChart>
                    </ResponsiveContainer>
                );

            default:
                return <p>Unsupported chart type: {type}</p>;
        }
    })();

    return (
        <div className="chart-card glass">
            <h3 className="chart-card-title">{title}</h3>
            {chartContent}
        </div>
    );
};

export default ChartCard;
