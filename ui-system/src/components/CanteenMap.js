"use client";

import React from 'react';

const TABLE_STATUS = {
  AVAILABLE: 'available',
  OCCUPIED: 'occupied',
};

const TABLE_LAYOUT = [
  { id: '1', x: 48, y: 56, width: 64, height: 44 },
  { id: '2', x: 148, y: 56, width: 64, height: 44 },
  { id: '3', x: 248, y: 56, width: 64, height: 44 },
  { id: '4', x: 48, y: 148, width: 64, height: 44 },
  { id: '5', x: 148, y: 148, width: 64, height: 44 },
  { id: '6', x: 248, y: 148, width: 64, height: 44 },
  { id: '7', x: 48, y: 240, width: 64, height: 44 },
  { id: '8', x: 148, y: 240, width: 64, height: 44 },
  { id: '9', x: 248, y: 240, width: 64, height: 44 },
  { id: '10', x: 356, y: 56, width: 44, height: 228, type: 'long' },
];

export default function CanteenMap({ selectedTableId, onTableSelect, dynamicStatuses = [] }) {
  const tables = TABLE_LAYOUT.map(layout => {
    const dynamic = dynamicStatuses.find(d => d.id === layout.id) || {};
    return { ...layout, status: dynamic.status || 'unavailable' };
  });

  const getTableColor = (table) => {
    if (table.id === selectedTableId) return 'fill-primary stroke-primary';
    if (table.status !== TABLE_STATUS.AVAILABLE) return 'fill-text-muted/20 stroke-border';
    return 'fill-surface stroke-border hover:stroke-primary/60';
  };

  const getTextColor = (table) => {
    if (table.id === selectedTableId) return 'fill-white';
    if (table.status !== TABLE_STATUS.AVAILABLE) return 'fill-text-muted';
    return 'fill-text-main';
  };

  return (
    <div className="w-full aspect-[450/350] max-w-[520px] bg-surface rounded-2xl p-4 sm:p-5 border border-border relative overflow-hidden">
      <svg
        viewBox="0 0 450 350"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-border" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" rx="12" />

        {/* Pick-up Counter */}
        <rect x="0" y="0" width="450" height="24" className="fill-secondary stroke-border" />
        <text x="225" y="15" textAnchor="middle" className="fill-text-muted text-[10px] font-medium">
          Pick-up counter
        </text>

        {/* Entrance */}
        <text x="20" y="330" className="fill-text-muted text-[11px] font-medium">
          Main entrance
        </text>
        <rect x="20" y="336" width="56" height="3" className="fill-primary/30" rx="1.5" />

        {/* Tables */}
        {tables.map((table) => (
          <g
            key={table.id}
            onClick={() => table.status === TABLE_STATUS.AVAILABLE && onTableSelect(table.id)}
            className={table.status === TABLE_STATUS.AVAILABLE ? 'cursor-pointer' : 'cursor-not-allowed'}
          >
            <rect
              x={table.x}
              y={table.y}
              width={table.width}
              height={table.height}
              rx="8"
              className={`transition-colors duration-150 stroke-[1.5] ${getTableColor(table)}`}
            />

            <text
              x={table.x + table.width / 2}
              y={table.y + table.height / 2 + 4}
              textAnchor="middle"
              className={`text-xs font-medium select-none tabular-nums ${getTextColor(table)}`}
            >
              T{table.id}
            </text>

            {!table.type && (
              <>
                <circle cx={table.x + table.width / 2} cy={table.y - 8} r="5" className="fill-secondary stroke-border" />
                <circle cx={table.x + table.width / 2} cy={table.y + table.height + 8} r="5" className="fill-secondary stroke-border" />
              </>
            )}
          </g>
        ))}
      </svg>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-center gap-5 text-xs text-text-muted">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-surface border border-border" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-text-muted/25 border border-border" />
          <span>Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
          <span>Selected</span>
        </div>
      </div>
    </div>
  );
}
