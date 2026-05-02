import React, { useRef } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import XAINarrative from './XAINarrative'
import AuditTrail from './AuditTrail'

// Helper to safely render ANY LLM output without crashing React
const safeRender = (val) => {
  if (!val) return ''
  if (typeof val === 'string' || typeof val === 'number') return val
  if (val.action) return val.action
  if (val.finding) return val.finding
  if (val.limitation) return val.limitation
  return JSON.stringify(val)
}

// Normalizes unpredictable LLM chart data into a format Recharts can render
const normalizeChartData = (chartDataRaw) => {
  if (!chartDataRaw) return { data: [], xKey: 'name', yKey: 'value' };

  if (Array.isArray(chartDataRaw)) {
    if (chartDataRaw.length === 0) return { data: [], xKey: 'name', yKey: 'value' };
    const keys = Object.keys(chartDataRaw[0]);
    if (keys.length >= 2) {
      let xKey = keys.find(k => typeof chartDataRaw[0][k] === 'string') || keys[0];
      let yKey = keys.find(k => typeof chartDataRaw[0][k] === 'number') || keys[1];
      return { data: chartDataRaw, xKey, yKey };
    }
    return { data: chartDataRaw, xKey: keys[0], yKey: keys[0] };
  }

  if (typeof chartDataRaw === 'object') {
    const keys = Object.keys(chartDataRaw);
    if (keys.length >= 2) {
      const xArr = chartDataRaw[keys[0]];
      const yArr = chartDataRaw[keys[1]];
      if (Array.isArray(xArr) && Array.isArray(yArr)) {
        const formattedData = [];
        const len = Math.min(xArr.length, yArr.length);
        for (let i = 0; i < len; i++) {
          formattedData.push({ [keys[0]]: xArr[i], [keys[1]]: yArr[i] });
        }
        return { data: formattedData, xKey: keys[0], yKey: keys[1] };
      }
    }
  }

  return { data: [], xKey: 'name', yKey: 'value' };
}

export default function ReportViewer({ report }) {
  const reportRef = useRef(null)

  const handlePrint = () => {
    window.print()
  }

  if (!report) return null

  // Ensure arrays exist
  const recommendations = Array.isArray(report.recommendations) ? report.recommendations : []
  const limitations = Array.isArray(report.limitations) ? report.limitations : []
  const chartDataList = Array.isArray(report.chart_data) ? report.chart_data : []

  return (
    <div className="report-container" ref={reportRef}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--accent-primary)' }}>
          📑 Final Analysis Report
        </h2>
        <button onClick={handlePrint} className="btn-primary" style={{ padding: '8px 16px', fontSize: '12px' }}>
          📄 Save as PDF
        </button>
      </div>

      <div className="glass-card" style={{ padding: '20px', marginBottom: '20px', background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.1)' }}>
        <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '10px' }}>Executive Summary</h3>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
          {report.executive_summary || "Analysis completed successfully. Summary unavailable."}
        </p>
      </div>

      {chartDataList.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', marginBottom: '20px' }}>
          {chartDataList.map((chart, idx) => {
            const { data: parsedData, xKey, yKey } = normalizeChartData(chart.data);
            return (
              <div key={idx} className="glass-card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '16px', textAlign: 'center' }}>
                  📊 {chart.title || "Data Visualization"}
                </h3>
                <div style={{ height: '300px', width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={parsedData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey={xKey} stroke="var(--text-muted)" fontSize={12} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                      <Bar dataKey={yKey} fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', marginBottom: '20px' }}>
        <XAINarrative narrative={report.xai_narrative} findings={report.key_findings || []} />
        {report.audit_summary && report.audit_summary.length > 0 && (
          <AuditTrail results={report.audit_summary} />
        )}
      </div>

      {(recommendations.length > 0 || limitations.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          {recommendations.length > 0 && (
            <div className="glass-card" style={{ padding: '16px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '12px', color: '#10b981' }}>✓ Recommendations</h3>
              <ul style={{ paddingLeft: '20px', fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                {recommendations.map((rec, i) => (
                  <li key={i} style={{ marginBottom: '6px' }}>{safeRender(rec)}</li>
                ))}
              </ul>
            </div>
          )}
          {limitations.length > 0 && (
            <div className="glass-card" style={{ padding: '16px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '12px', color: '#f43f5e' }}>⚠ Limitations</h3>
              <ul style={{ paddingLeft: '20px', fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                {limitations.map((lim, i) => (
                  <li key={i} style={{ marginBottom: '6px' }}>{safeRender(lim)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
