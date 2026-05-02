import { useCallback, useMemo } from 'react'
import {
  ReactFlow,
  Controls,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import CustomNodes from './CustomNodes'

export default function DAGEditor({ initialNodes = [], initialEdges = [], readOnly = false, onUpdate }) {
  const nodeTypes = useMemo(() => CustomNodes, [])

  // Process nodes to add default styles
  const processedNodes = useMemo(() => initialNodes.map((n) => ({
    ...n,
    type: n.type || 'default',
    style: {
      ...n.style,
    },
  })), [initialNodes])

  // Process edges to add styles
  const processedEdges = useMemo(() => initialEdges.map((e) => ({
    ...e,
    style: { stroke: e.animated ? '#6366f1' : '#4b5563', strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: e.animated ? '#6366f1' : '#4b5563' },
    animated: e.animated || false,
  })), [initialEdges])

  const [nodes, setNodes, onNodesChange] = useNodesState(processedNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(processedEdges)

  const onConnect = useCallback((params) => {
    if (readOnly) return
    // Validate: prevent cycles (basic check)
    if (params.source === params.target) return
    setEdges((eds) => addEdge({
      ...params,
      style: { stroke: '#6366f1', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#6366f1' },
      animated: true,
    }, eds))
  }, [readOnly, setEdges])

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={readOnly ? undefined : onNodesChange}
      onEdgesChange={readOnly ? undefined : onEdgesChange}
      onConnect={onConnect}
      nodeTypes={nodeTypes}
      fitView
      minZoom={0.5}
      maxZoom={2}
      nodesDraggable={!readOnly}
      nodesConnectable={!readOnly}
      elementsSelectable={!readOnly}
      proOptions={{ hideAttribution: true }}
      style={{ background: 'var(--bg-primary)' }}
    >
      <Background color="#1e293b" gap={20} size={1} />
      <Controls showInteractive={!readOnly} />
      <MiniMap
        nodeColor={(n) => {
          if (n.type === 'treatment') return '#6366f1'
          if (n.type === 'outcome') return '#10b981'
          if (n.type === 'confounder') return '#f59e0b'
          return '#64748b'
        }}
        maskColor="rgba(10, 14, 26, 0.7)"
      />
    </ReactFlow>
  )
}
