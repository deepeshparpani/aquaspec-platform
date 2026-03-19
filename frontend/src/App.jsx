import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Brush } from 'recharts';
import axios from 'axios';

const App = () => {
  const [rawData, setRawData] = useState([]);
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(true);

  // OPTIMIZATION 1: useCallback for Data Fetching
  // Caching this function means it won't be recreated on every render.
  // This is best practice when passing fetch functions to dependency arrays or child buttons.
  const fetchSpectrum = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/api/spectrum/latest');
      setRawData(response.data.spectrum);
      setMetadata(response.data.metadata);
    } catch (error) {
      console.error("Error fetching spectral data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Trigger the initial fetch
  useEffect(() => {
    fetchSpectrum();
  }, [fetchSpectrum]);

  // OPTIMIZATION 2: useMemo for Heavy Calculations
  // We sort the 1,900+ points to find the highest peaks.
  // This ONLY runs when `rawData` changes, saving massive CPU cycles on re-renders.
  const topPeaks = useMemo(() => {
    if (!rawData || rawData.length === 0) return [];
    
    return [...rawData]
      .sort((a, b) => b.smoothed_absorbance - a.smoothed_absorbance)
      .slice(0, 3);
  }, [rawData]);

  // OPTIMIZATION 3: useCallback for Chart Formatters
  // Prevents the Recharts components from re-rendering just because an inline function changed.
  const formatTooltipLabel = useCallback((label) => `Wavelength: ${Number(label).toFixed(2)} nm`, []);
  const formatBrushTick = useCallback((tick) => Number(tick).toFixed(0), []);

  if (loading && rawData.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-lg text-slate-500 font-mono animate-pulse">Establishing connection to optical sensor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">AquaSpec Analytics Platform</h1>
          <p className="text-slate-500">Real-time Environmental Contaminant Detection</p>
        </div>
        
        {/* We use our useCallback function here! */}
        <button 
          onClick={fetchSpectrum}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          {loading ? 'Scanning...' : 'Refresh Sensor Data'}
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Main Chart Column (Spans 3/4 of the screen) */}
        <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-slate-800">Spectroscopic Analysis</h2>
            {metadata && (
              <span className="bg-emerald-100 text-emerald-800 text-xs px-3 py-1 rounded-full font-medium">
                Data Points: {metadata.data_points} | Status: {metadata.status}
              </span>
            )}
          </div>

          <div className="h-[450px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rawData} margin={{ top: 5, right: 20, bottom: 25, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                
                <XAxis 
                  dataKey="wavelength" 
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  label={{ value: 'Wavelength (nm)', position: 'bottom', offset: -10, fill: '#475569' }} 
                />
                <YAxis 
                  domain={['auto', 'auto']} // Allows chart to scale dynamically when zooming
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  label={{ value: 'Absorbance (a.u.)', angle: -90, position: 'insideLeft', fill: '#475569' }} 
                />
                
                {/* Using our useCallback formatter */}
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelFormatter={formatTooltipLabel}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                
                {/* The Zoom Brush using our useCallback formatter */}
                <Brush 
                  dataKey="wavelength" 
                  height={30} 
                  stroke="#64748b" 
                  fill="#f8fafc"
                  tickFormatter={formatBrushTick}
                />

                <Line 
                  type="monotone" 
                  name="Raw Sensor Signal"
                  dataKey="raw_absorbance" 
                  stroke="#cbd5e1" 
                  strokeWidth={1.5} 
                  dot={false} 
                  isAnimationActive={false} 
                />
                
                <Line 
                  type="monotone" 
                  name="Smoothed Signal"
                  dataKey="smoothed_absorbance" 
                  stroke="#3b82f6" 
                  strokeWidth={2.5} 
                  dot={false} 
                  isAnimationActive={false} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Side Panel: Peak Detection (Spans 1/4 of the screen) */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider border-b pb-2">Top Detected Peaks</h3>
            <div className="flex flex-col gap-3">
              {topPeaks.map((peak, index) => (
                <div key={index} className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 font-semibold mb-1">Peak {index + 1}</span>
                    <span className="text-lg font-bold text-blue-600">{peak.wavelength.toFixed(2)} nm</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 block">Absorbance</span>
                    <span className="text-sm font-semibold text-slate-700">{peak.smoothed_absorbance.toFixed(2)}</span>
                  </div>
                </div>
              ))}
              {topPeaks.length === 0 && (
                <p className="text-sm text-slate-400 italic">No peaks detected.</p>
              )}
            </div>
          </div>

          <div className="bg-slate-900 p-5 rounded-xl shadow-sm text-white">
            <h3 className="text-sm font-bold text-slate-300 mb-2 uppercase tracking-wider">System Status</h3>
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-sm font-medium">Optical Sensor Online</span>
            </div>
            <p className="text-xs text-slate-400 mt-3 border-t border-slate-700 pt-3">
              Python ALS backend actively filtering baseline noise using Savitzky-Golay algorithm.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default App;