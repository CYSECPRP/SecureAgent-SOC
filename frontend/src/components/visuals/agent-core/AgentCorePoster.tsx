/** Still picture of the agent core: shown while the 3D scene loads, and instead of it without WebGL. */
export default function AgentCorePoster({ className }: { className?: string }) {
  const orbits = [
    { rx: 92, ry: 30, rotate: -18 },
    { rx: 128, ry: 46, rotate: 24 },
    { rx: 158, ry: 34, rotate: 62 },
  ];
  const agents = [
    { x: 290, y: 176 },
    { x: 118, y: 232 },
    { x: 236, y: 286 },
    { x: 158, y: 92 },
    { x: 120, y: 166 },
  ];

  return (
    <svg className={className} viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id="agent-core-glow">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="60%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle
        cx="200"
        cy="200"
        r="176"
        fill="none"
        stroke="rgba(255,255,255,0.32)"
        strokeWidth="2"
        strokeDasharray="0.5 9"
        strokeLinecap="round"
      />
      {orbits.map((orbit) => (
        <ellipse
          key={orbit.rotate}
          cx="200"
          cy="200"
          rx={orbit.rx}
          ry={orbit.ry}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          transform={`rotate(${orbit.rotate} 200 200)`}
        />
      ))}
      <circle cx="200" cy="200" r="70" fill="url(#agent-core-glow)" />
      <circle cx="200" cy="200" r="36" fill="none" stroke="rgba(255,255,255,0.4)" />
      <circle cx="200" cy="200" r="7" fill="#ffffff" />
      {agents.map((agent) => (
        <circle key={`${agent.x}-${agent.y}`} cx={agent.x} cy={agent.y} r="4" fill="#ffffff" />
      ))}
    </svg>
  );
}
