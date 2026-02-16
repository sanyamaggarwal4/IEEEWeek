📄 FINAL PRD (React + Supabase + Hosted Qwen API)
Product Name

ZeroQuery AI Dashboard

Stack

React (Frontend)

Supabase (Auth + Postgres + Edge Functions)

Hosted Qwen 4B API

Recharts (Visualization)

1️⃣ Product Overview

ZeroQuery AI Dashboard is a web application that:

Allows users to log in with Google

Accepts CSV, Excel, or Google Sheets data

Automatically detects data structure

Generates AI-based insights

Creates interactive dashboards

Saves dashboards per user

The system requires no manual query writing or configuration.

2️⃣ System Architecture
React Frontend
     ↓
Supabase Auth (Google)
     ↓
Frontend parses file + generates metadata
     ↓
Supabase Edge Function
     ↓
Hosted Qwen API
     ↓
Validated JSON response
     ↓
Stored in Supabase DB
     ↓
Dashboard rendered in React

3️⃣ Functional Requirements
3.1 Authentication

Google OAuth via Supabase

Session persists across refresh

User-specific dashboards

3.2 Data Input
A. File Upload

CSV (.csv)

Excel (.xlsx)

Max 15MB

Parsed in frontend

B. Google Sheets Import

User pastes public Google Sheets URL

Convert to CSV export

Parse in frontend

3.3 Metadata Generation (Frontend)

Frontend must compute:

Column types (numeric, categorical, date, boolean)

Row count

Column count

Missing values

Unique value counts

Mean, median, min, max (numeric)

First 10 sample rows

This metadata object is sent to Edge Function.

3.4 AI Insight Engine (Hosted Qwen 4B)

Edge Function responsibilities:

Receive metadata

Construct strict structured prompt

Call hosted Qwen API

Enforce JSON-only response

Validate structure

Return clean JSON

Required AI Output Schema
{
  "dataset_type": "sales | student_marks | survey | other",
  "key_metrics": ["string"],
  "recommended_charts": [
    {
      "type": "bar | line | pie | histogram | scatter",
      "x": "column_name",
      "y": "column_name"
    }
  ],
  "insights": ["string"]
}

3.5 Chart Engine

System must:

Validate recommended charts

Apply fallback rules if invalid

Fallback mapping:

Data Pattern	Chart
Category + Number	Bar
Date + Number	Line
Number only	Histogram
Number vs Number	Scatter
Category only	Pie

Charts rendered with Recharts.

3.6 Dashboard View

Each dashboard includes:

Auto-generated title (from dataset_type)

Key metric summary cards

AI insights section

3–6 interactive charts

Data preview table

Created timestamp

Title is NOT editable.

3.7 Persistence (Supabase Postgres)

Table: dashboards

Column	Type
id	uuid
user_id	uuid
title	text
dataset_type	text
metadata_json	jsonb
ai_json	jsonb
chart_config	jsonb
created_at	timestamp

Users can:

View dashboard list

Open dashboard

Delete dashboard

4️⃣ Non-Functional Requirements

File size ≤ 15MB

Processing ≤ 10 seconds

LLM key stored in Edge Function only

JSON validation before DB save

Responsive UI

Stable demo performance

5️⃣ LLM Reliability Strategy (Very Important)

Because Qwen 4B is smaller than GPT-4 class models:

Edge Function must:

Use system instruction:

“Return ONLY valid JSON. No explanation.”

Wrap response parsing in try/catch

If JSON parsing fails:

Retry once

If still fails:

Use fallback chart logic only

Return default insight message

This prevents demo failure.

6️⃣ Edge Function Responsibilities

The Edge Function will:

Accept POST metadata

Validate request body

Call hosted Qwen API

Enforce JSON schema

Return clean structured response

Never expose API key

7️⃣ Out of Scope

PDF export

Editable dashboards

Real-time collaboration

Large datasets (>15MB)

Advanced ML forecasting

Self-hosted LLM

8️⃣ Success Criteria (Hackathon)

The demo succeeds if:

Works with:

Student marks dataset

Sales dataset

Survey dataset

Dashboards persist per user

AI generates relevant insights

Charts match data correctly

No crash during live demo

