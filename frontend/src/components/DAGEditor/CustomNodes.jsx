import { Handle, Position } from '@xyflow/react'

const nodeColors = {
  treatment: { bg: 'rgba(99, 102, 241, 0.15)', border: '#6366f1', icon: '💊' },
  outcome: { bg: 'rgba(16, 185, 129, 0.15)', border: '#10b981', icon: '🎯' },
  confounder: { bg: 'rgba(245, 158, 11, 0.15)', border: '#f59e0b', icon: '⚠️' },
  mediator: { bg: 'rgba(139, 92, 246, 0.15)', border: '#8b5cf6', icon: '↔️' },
  instrument: { bg: 'rgba(6, 182, 212, 0.15)', border: '#06b6d4', icon: '🔧' },
}

function CausalNode({ data, type }) {
  const colors = nodeColors[type] || nodeColors.confounder
  const label = type ? type.charAt(0).toUpperCase() + type.slice(1) : 'Variable'

  return (
    <div style={{
      padding: '12px 20px', borderRadius: '12px', minWidth: '160px',
      background: colors.bg, border: `2px solid ${colors.border}`,
      backdropFilter: 'blur(10px)', textAlign: 'center',
      boxShadow: `0 4px 20px ${colors.border}30`,
      transition: 'all 0.2s',
    }}>
      <Handle type="target" position={Position.Top} style={{ background: colors.border, width: '8px', height: '8px', border: 'none' }} />
      <div style={{ fontSize: '10px', fontWeight: '600', color: colors.border, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>
        {colors.icon} {label}
      </div>
      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>
        {data.label}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: colors.border, width: '8px', height: '8px', border: 'none' }} />
    </div>
  )
}

function TreatmentNode(props) { return <CausalNode {...props} type="treatment" /> }
function OutcomeNode(props) { return <CausalNode {...props} type="outcome" /> }
function ConfounderNode(props) { return <CausalNode {...props} type="confounder" /> }
function MediatorNode(props) { return <CausalNode {...props} type="mediator" /> }
function InstrumentNode(props) { return <CausalNode {...props} type="instrument" /> }

const CustomNodes = {
  treatment: TreatmentNode,
  outcome: OutcomeNode,
  confounder: ConfounderNode,
  mediator: MediatorNode,
  instrument: InstrumentNode,
}

export default CustomNodes
