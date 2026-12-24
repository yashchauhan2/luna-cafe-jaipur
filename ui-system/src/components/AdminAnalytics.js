"use client";

import { useState, useEffect } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import cafeConfig from "@/config/cafe.json";

function CountUp({ value, prefix = "", suffix = "", decimals = 0 }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = displayValue;
    const end = parseFloat(value) || 0;
    if (start === end) return;

    const duration = 600;
    const frames = Math.max(1, duration / 16);
    const increment = (end - start) / frames;

    const timer = setInterval(() => {
      start += increment;
      if ((increment > 0 && start >= end) || (increment < 0 && start <= end)) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(start);
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}
      {displayValue.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      })}
      {suffix}
    </span>
  );
}

export default function AdminAnalytics({ totalRevenue, orders, menuItems, pendingCount, peakHoursData, topItems, categoryData }) {
  const maxTopCount = topItems.length > 0 ? Math.max(...topItems.map(([, c]) => c)) : 1;
  const maxCatCount = categoryData.length > 0 ? Math.max(...categoryData.map((c) => c.value)) : 1;

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total revenue", val: totalRevenue, prefix: "₹", decimals: 2, accent: "text-text-main" },
          { label: "Active orders", val: orders.length, prefix: "", decimals: 0, accent: "text-text-main" },
          { label: "Menu items", val: menuItems.length, prefix: "", decimals: 0, accent: "text-text-main" },
          { label: "Pending queue", val: pendingCount, prefix: "", decimals: 0, accent: "text-primary" }
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-surface border border-border rounded-2xl p-5 shadow-soft"
          >
            <p className="text-xs text-text-muted mb-2">{stat.label}</p>
            <p className={`text-2xl sm:text-3xl font-medium tracking-tight tabular-nums ${stat.accent}`}>
              <CountUp value={stat.val} prefix={stat.prefix} decimals={stat.decimals} />
            </p>
          </div>
        ))}
      </div>

      {/* Primary Chart (2/3) + Bestsellers Ranked List (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-soft min-w-0">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-medium text-text-main">Hourly revenue</h3>
              <p className="text-xs text-text-muted mt-0.5">Sales distribution across active hours</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <span className="w-2 h-2 rounded-full bg-primary" />
              <span>Revenue (₹)</span>
            </div>
          </div>
          <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer minWidth={0} minHeight={0} width="100%" height="100%">
              <AreaChart data={peakHoursData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="hour" fontSize={11} axisLine={false} tickLine={false} stroke="var(--color-text-muted)" />
                <YAxis fontSize={11} axisLine={false} tickLine={false} stroke="var(--color-text-muted)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: 'var(--color-text-main)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bestsellers */}
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-soft flex flex-col">
          <h3 className="text-base font-medium text-text-main mb-1">Top dishes</h3>
          <p className="text-xs text-text-muted mb-5">Most ordered items</p>
          {topItems.length === 0 ? (
            <p className="text-sm text-text-muted my-auto">No sales data yet</p>
          ) : (
            <div className="space-y-4">
              {topItems.map(([name, count], i) => (
                <div key={name} className="space-y-1.5">
                  <div className="flex justify-between items-center gap-3 text-sm">
                    <span className="text-text-main truncate">
                      <span className="text-text-muted tabular-nums mr-2">{i + 1}.</span>
                      {name}
                    </span>
                    <span className="text-xs font-medium text-text-muted tabular-nums shrink-0">{count} sold</span>
                  </div>
                  <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${Math.round((count / maxTopCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category Distribution */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-soft">
        <div className="flex justify-between items-baseline mb-5">
          <div>
            <h3 className="text-base font-medium text-text-main">Menu coverage by category</h3>
            <p className="text-xs text-text-muted mt-0.5">Active dishes across {cafeConfig.name} sections</p>
          </div>
          <span className="text-xs text-text-muted tabular-nums">{menuItems.length} total items</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3.5">
          {categoryData.map((entry) => (
            <div key={entry.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-main truncate">{entry.name}</span>
                <span className="text-xs font-medium text-text-muted tabular-nums">{entry.value}</span>
              </div>
              <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-text-main/70 rounded-full"
                  style={{ width: `${Math.round((entry.value / maxCatCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
