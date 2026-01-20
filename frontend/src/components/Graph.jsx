import { useMemo, useState } from "react";

const STATUS_COLORS = {
  pending: "#9CA3AF",
  in_progress: "#2563EB",
  completed: "#16A34A",
  blocked: "#DC2626"
};

function buildAdjacency(tasks) {
  const map = new Map();
  tasks.forEach((task) => map.set(task.id, task.dependencies || []));
  return map;
}

function computeLevels(tasks, adjacency) {
  const memo = new Map();
  const visiting = new Set();

  function dfs(taskId) {
    if (memo.has(taskId)) {
      return memo.get(taskId);
    }
    if (visiting.has(taskId)) {
      return 0;
    }
    visiting.add(taskId);
    const deps = adjacency.get(taskId) || [];
    const level = deps.length
      ? 1 + Math.max(...deps.map((depId) => dfs(depId)))
      : 0;
    visiting.delete(taskId);
    memo.set(taskId, level);
    return level;
  }

  const levels = new Map();
  tasks.forEach((task) => {
    levels.set(task.id, dfs(task.id));
  });
  return levels;
}

function computePositions(tasks, adjacency) {
  const levels = computeLevels(tasks, adjacency);
  const groups = new Map();
  tasks.forEach((task) => {
    const level = levels.get(task.id) ?? 0;
    if (!groups.has(level)) {
      groups.set(level, []);
    }
    groups.get(level).push(task.id);
  });

  const positions = new Map();
  const levelKeys = Array.from(groups.keys()).sort((a, b) => a - b);
  const rowGap = 120;
  const colGap = 160;

  levelKeys.forEach((level, rowIndex) => {
    const nodes = groups.get(level);
    const totalWidth = (nodes.length - 1) * colGap;
    nodes.forEach((id, index) => {
      const x = index * colGap - totalWidth / 2;
      const y = rowIndex * rowGap;
      positions.set(id, { x, y });
    });
  });

  return { positions, rows: levelKeys.length };
}

function getReachable(startId, adjacency) {
  const visited = new Set();
  const stack = [startId];
  while (stack.length) {
    const current = stack.pop();
    const deps = adjacency.get(current) || [];
    deps.forEach((depId) => {
      if (!visited.has(depId)) {
        visited.add(depId);
        stack.push(depId);
      }
    });
  }
  return visited;
}

export default function Graph({ tasks }) {
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState(null);

  const adjacency = useMemo(() => buildAdjacency(tasks), [tasks]);
  const { positions, rows } = useMemo(
    () => computePositions(tasks, adjacency),
    [tasks, adjacency]
  );

  const highlightedDeps = useMemo(() => {
    if (!selectedId) {
      return new Set();
    }
    return getReachable(selectedId, adjacency);
  }, [selectedId, adjacency]);

  if (!tasks.length) {
    return <div className="text-sm text-slate-500">No tasks to visualize.</div>;
  }

  const width = 700;
  const height = Math.max(rows * 140, 240);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <button
          onClick={() => setZoom((z) => Math.max(0.7, z - 0.1))}
          className="rounded border border-slate-300 px-2 py-1"
        >
          -
        </button>
        <span>Zoom</span>
        <button
          onClick={() => setZoom((z) => Math.min(1.6, z + 0.1))}
          className="rounded border border-slate-300 px-2 py-1"
        >
          +
        </button>
        {selectedId ? (
          <button
            onClick={() => setSelectedId(null)}
            className="ml-auto text-slate-500 hover:text-slate-700"
          >
            Clear selection
          </button>
        ) : null}
      </div>
      <div className="overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3">
        <svg
          width="100%"
          height={height}
          viewBox={`${-width / 2} -40 ${width} ${height}`}
        >
          <g transform={`scale(${zoom})`}>
            {tasks.flatMap((task) => {
              const source = positions.get(task.id);
              if (!source) return [];
              return (task.dependencies || []).map((depId) => {
                const target = positions.get(depId);
                if (!target) return null;
                const isHighlighted = selectedId === task.id || highlightedDeps.has(depId);
                return (
                  <line
                    key={`${task.id}-${depId}`}
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={isHighlighted ? "#0F172A" : "#CBD5F5"}
                    strokeWidth={isHighlighted ? 2 : 1}
                    markerEnd="url(#arrow)"
                  />
                );
              });
            })}
            <defs>
              <marker
                id="arrow"
                viewBox="0 0 10 10"
                refX="10"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748B" />
              </marker>
            </defs>

            {tasks.map((task) => {
              const position = positions.get(task.id);
              if (!position) return null;
              const isSelected = task.id === selectedId;
              const isHighlighted = highlightedDeps.has(task.id);
              return (
                <g
                  key={task.id}
                  transform={`translate(${position.x}, ${position.y})`}
                  onClick={() => setSelectedId(task.id)}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={-60}
                    y={-24}
                    width={120}
                    height={48}
                    rx={12}
                    fill="#FFFFFF"
                    stroke={isSelected ? "#0F172A" : "#CBD5F5"}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <circle r={8} cx={-44} cy={0} fill={STATUS_COLORS[task.status]} />
                  <text
                    x={-30}
                    y={4}
                    fontSize="10"
                    fill="#0F172A"
                    fontWeight={isHighlighted || isSelected ? 600 : 400}
                  >
                    {task.title}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
