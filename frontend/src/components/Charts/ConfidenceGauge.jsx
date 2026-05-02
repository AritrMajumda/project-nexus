import { useEffect, useState } from 'react'

export default function ConfidenceGauge({ score = 0 }) {
  const [animatedScore, setAnimatedScore] = useState(0)
  const percentage = Math.round(score * 100)

  useEffect(() => {
    let frame
    const start = performance.now()
    const duration = 1500
    const animate = (now) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3) // ease-out cubic
      setAnimatedScore(eased * percentage)
      if (progress < 1) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [percentage])

  const radius = 50
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animatedScore / 100) * circumference

  const getColor = (s) => {
    if (s >= 90) return '#10b981'
    if (s >= 70) return '#f59e0b'
    return '#f43f5e'
  }

  const color = getColor(animatedScore)

  return (
    <div style={{ textAlign: 'center', width: '140px' }}>
      <svg width="130" height="130" viewBox="0 0 130 130">
        {/* Background circle */}
        <circle cx="65" cy="65" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
        {/* Progress circle */}
        <circle
          cx="65" cy="65" r={radius} fill="none"
          stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          transform="rotate(-90 65 65)"
          style={{ transition: 'stroke 0.3s', filter: `drop-shadow(0 0 8px ${color}50)` }}
        />
        {/* Center text */}
        <text x="65" y="60" textAnchor="middle" fill="var(--text-primary)" fontSize="28" fontWeight="800" fontFamily="Inter, sans-serif">
          {Math.round(animatedScore)}%
        </text>
        <text x="65" y="80" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">
          CONFIDENCE
        </text>
      </svg>
    </div>
  )
}
