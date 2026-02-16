import { supabase } from './supabase';
import type { DatasetMetadata } from '../utils/metadata';

/* ============================================
   AI Response Schema
   ============================================ */
export interface ChartRecommendation {
    type: 'bar' | 'line' | 'pie' | 'histogram' | 'scatter';
    x: string;
    y: string;
}

export interface AIResponse {
    dataset_type: string;
    key_metrics: string[];
    recommended_charts: ChartRecommendation[];
    insights: string[];
}

/**
 * Call the Supabase Edge Function with metadata and get AI insights.
 * Includes one automatic retry on failure.
 */
export async function getAIInsights(metadata: DatasetMetadata): Promise<AIResponse> {
    const call = async (): Promise<AIResponse> => {
        const { data, error } = await supabase.functions.invoke('analyze', {
            body: { metadata },
        });

        if (error) throw error;
        return data as AIResponse;
    };

    try {
        return await call();
    } catch {
        // Retry once
        try {
            return await call();
        } catch {
            // Return fallback
            return buildFallbackResponse(metadata);
        }
    }
}

/* ============================================
   Fallback Logic
   ============================================ */
function buildFallbackResponse(metadata: DatasetMetadata): AIResponse {
    const charts: ChartRecommendation[] = [];
    const numericCols = metadata.columns.filter((c) => c.type === 'numeric');
    const categoricalCols = metadata.columns.filter((c) => c.type === 'categorical');
    const dateCols = metadata.columns.filter((c) => c.type === 'date');

    // Category + Number → Bar
    if (categoricalCols.length > 0 && numericCols.length > 0) {
        charts.push({ type: 'bar', x: categoricalCols[0].name, y: numericCols[0].name });
    }

    // Date + Number → Line
    if (dateCols.length > 0 && numericCols.length > 0) {
        charts.push({ type: 'line', x: dateCols[0].name, y: numericCols[0].name });
    }

    // Number vs Number → Scatter
    if (numericCols.length >= 2) {
        charts.push({ type: 'scatter', x: numericCols[0].name, y: numericCols[1].name });
    }

    // Number only → Histogram (we'll use bar with frequency bins)
    if (numericCols.length > 0 && categoricalCols.length === 0 && dateCols.length === 0) {
        charts.push({ type: 'histogram', x: numericCols[0].name, y: numericCols[0].name });
    }

    // Category only → Pie
    if (categoricalCols.length > 0 && numericCols.length === 0) {
        charts.push({ type: 'pie', x: categoricalCols[0].name, y: categoricalCols[0].name });
    }

    // Ensure at least one chart
    if (charts.length === 0 && metadata.columns.length >= 2) {
        charts.push({ type: 'bar', x: metadata.columns[0].name, y: metadata.columns[1].name });
    }

    return {
        dataset_type: 'other',
        key_metrics: numericCols.slice(0, 4).map((c) => `${c.name}: avg ${c.mean ?? 'N/A'}`),
        recommended_charts: charts.slice(0, 6),
        insights: ['AI analysis was unavailable — charts generated using automatic fallback rules.'],
    };
}
