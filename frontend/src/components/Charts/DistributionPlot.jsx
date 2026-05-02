import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#06b6d4', '#10b981']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'rgba(17, 24, 39, 0.95)', backdropFilter: 'blur(10px)',
      padding: '10px 14px', borderRadius: '10px',
      border: '1px solid var(--border-color)', fontSize: '12px',
    }}>
      <div style={{ fontWeight: '600', marginBottom: '4px' }}>{label}</div>
      <div style={{ color: '#6366f1' }}>Count: {payload[0].value}</div>
    </div>
  )
}

export default function DistributionPlot({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="x" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
        <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="y" radius={[6, 6, 0, 0]} maxBarSize={60}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.8} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
