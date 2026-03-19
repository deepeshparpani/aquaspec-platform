import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Brush } from 'recharts';
import axios from 'axios';

// SKILL 4: TYPESCRIPT 
// Defining strict interfaces for the complex data objects passed between Python and React.
interface SpectralPoint {
  wavelength: number;
  raw_absorbance: number;
  smoothed_absorbance: number;
}``

interface SpectralMetadata {
  source: string;
  status: string;
  data_points: number;
}

interface ApiResponse {
  metadata: SpectralMetadata;
  spectrum: SpectralPoint[];
}

const App: React.FC = () => {
  const [rawData, setRawData] = useState<SpectralPoint[]>([]);
  const [metadata, setMetadata] = useState<SpectralMetadata | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  
  // SKILL 5: REAL-TIME UPDATES
  // State to manage continuous monitoring (simulating WebSockets/SSE)
  const [isLiveMonitoring, setIsLiveMonitoring] = useState<boolean>(false);
  const pollingRef = useRef<number | null>(null);

  // SKILL 3: ASYNCHRONOUS DATA HANDLING
  // Robust fetcher with loading states and error boundaries.
  const fetchSpectrum = useCallback(async (isBackgroundFetch = false) => {
    if (!isBackgroundFetch) setLoading(true);
    try {
      const response = await axios.get<ApiResponse>('http://localhost:8000/api/spectrum/latest');
      setRawData(response.data.spectrum);
      setMetadata(response.data.metadata);
    } catch (error) {
      console.error("Error fetching spectral data:", error);
      // In production, we would trigger a toast notification here
    } finally {
      if (!isBackgroundFetch) setLoading(false);
    }
  }, []);

  // Initial Data Load
  useEffect(() => {
    fetchSpectrum();
  }, [fetchSpectrum]);

  // SKILL 5: REAL-TIME UPDATES (Implementation)
  // Simulating a real-time hardware ingestion pipeline
  useEffect(() => {
    if (isLiveMonitoring) {
      // Poll backend every 3 seconds for new sensor data without showing the loading spinner
      pollingRef.current = window.setInterval(() => {
        fetchSpectrum(true);
      }, 3000);
    } else {
      if (pollingRef.current) clearInterval(pollingRef.current);
    }

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [isLiveMonitoring, fetchSpectrum]);

  // SKILL 2: STATE MANAGEMENT FOR LARGE ARRAYS
  // useMemo ensures we only run this expensive array sort when the underlying data actually changes.
  const topPeaks = useMemo(() => {
    if (!rawData || rawData.length === 0) return [];
    
    return [...rawData]
      .sort((a, b) => b.smoothed_absorbance - a.smoothed_absorbance)
      .slice(0, 3);
  }, [rawData]);

  // SKILL 2: useCallback prevents Recharts from constantly re-rendering these utility functions
  const formatTooltipLabel = useCallback((label: any) => {
    if (!label) return '';
    return `Wavelength: ${Number(label).toFixed(2)} nm`;
  }, []);

  const formatBrushTick = useCallback((tick: any) => {
    if (!tick) return '';
    return Number(tick).toFixed(0);
  }, []);


  if (loading && rawData.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-lg text-slate-500 font-mono animate-pulse">Establishing connection to Dottir SSRS hardware...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">AquaSpec Analytics Platform</h1>
          <p className="text-slate-500">Continuous Water Quality Monitoring</p>
        </div>
        
        <div className="flex gap-4">
          <button 
            onClick={() => fetchSpectrum()}
            disabled={isLiveMonitoring}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm ${
              isLiveMonitoring ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {loading ? 'Scanning...' : 'Manual Scan'}
          </button>

          {/* Real-time Toggle Button */}
          <button 
            onClick={() => setIsLiveMonitoring(!isLiveMonitoring)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center gap-2 ${
              isLiveMonitoring ? 'bg-rose-100 text-rose-700 border border-rose-300' : 'bg-emerald-100 text-emerald-700 border border-emerald-300'
            }`}
          >
            {isLiveMonitoring && <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-rose-400 opacity-75"></span>}
            {isLiveMonitoring ? 'Stop Live Feed' : 'Start Live Monitoring'}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* SKILL 1: DATA VISUALIZATION (Main Chart) */}
        <div className="lg:col-span-3 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-slate-800">Spectroscopic Analysis</h2>
            {metadata && (
              <span className="bg-slate-100 text-slate-600 border border-slate-200 text-xs px-3 py-1 rounded-full font-medium">
                Resolution: {metadata.data_points}pts | Engine: Python ALS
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
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  label={{ value: 'Absorbance (a.u.)', angle: -90, position: 'insideLeft', fill: '#475569' }} 
                />
                
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelFormatter={formatTooltipLabel}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                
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
                  name="Filtered Signal (Savitzky-Golay)"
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

        {/* Side Panel */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider border-b pb-2">Target Chemical Peaks</h3>
            <div className="flex flex-col gap-3">
              {topPeaks.map((peak, index) => (
                <div key={index} className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 font-semibold mb-1">Anomaly {index + 1}</span>
                    <span className="text-lg font-bold text-blue-600">{peak.wavelength.toFixed(2)} nm</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 block">Absorbance</span>
                    <span className="text-sm font-semibold text-slate-700">{peak.smoothed_absorbance.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 p-5 rounded-xl shadow-sm text-white">
            <h3 className="text-sm font-bold text-slate-300 mb-2 uppercase tracking-wider">SSRS System Status</h3>
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${isLiveMonitoring ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`}></span>
                <span className={`relative inline-flex rounded-full h-3 w-3 ${isLiveMonitoring ? 'bg-emerald-500' : 'bg-slate-500'}`}></span>
              </span>
              <span className="text-sm font-medium">{isLiveMonitoring ? 'Continuous Stream Active' : 'Stream Paused'}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default App;