import React, { useState, useEffect, useRef } from 'react';
import Globe from 'react-globe.gl';
import { Play, Pause } from 'lucide-react';
import './App.css';

const START_YEAR = 1920;
const END_YEAR = 2025; // per user request

const STATUS_LEVELS = [
  { range: '0.8 - 1.0', status: 'Really good', color: '#22c55e' },
  { range: '0.6 - 0.79', status: 'Mild good', color: '#eab308' },
  { range: '0.4 - 0.59', status: 'Bad', color: '#ef4444' },
  { range: '0.2 - 0.39', status: 'Really bad', color: '#800080' },
  { range: '0.0 - 0.19', status: 'Severe situation', color: '#000000' },
  { range: 'N/A', status: 'No Data', color: 'rgba(255,255,255,0.7)' }
];

export default function App() {
  const [countries, setCountries] = useState(null);
  const [historicalData, setHistoricalData] = useState(null);
  const [currentYear, setCurrentYear] = useState(START_YEAR);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const globeRef = useRef();

  useEffect(() => {
    Promise.all([
      fetch('https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson').then(res => res.json()),
      fetch('/data.json').then(res => res.json())
    ])
    .then(([geoData, realData]) => {
      setCountries(geoData);
      setHistoricalData(realData);
    })
    .catch(err => console.error("Error loading data", err));
  }, []);

  useEffect(() => {
    let interval;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentYear(y => (y >= END_YEAR ? START_YEAR : y + 1));
      }, 500); // 500ms per year
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  useEffect(() => {
    if (globeRef.current) {
      globeRef.current.pointOfView({ lat: 20, lng: 0, altitude: 2 });
    }
  }, []);

  const getCountryColor = (feature) => {
    if (!historicalData || !historicalData[currentYear]) return 'rgba(255,255,255,0.7)';
    const iso = feature.properties.ISO_A3 || feature.properties["ISO3166-1-Alpha-3"];
    if (iso === '-99') return 'rgba(255,255,255,0.7)';
    
    const score = historicalData[currentYear][iso];
    if (score === undefined) return 'rgba(255,255,255,0.7)'; // White mesh style color for No data
    
    if (score >= 0.8) return '#22c55e'; // Green
    if (score >= 0.6) return '#eab308'; // Yellow
    if (score >= 0.4) return '#ef4444'; // Red
    if (score >= 0.2) return '#800080'; // Purple
    return '#000000'; // Black
  };

  const getCountryTooltip = (feature) => {
    const name = feature.properties.ADMIN || feature.properties.name || "Unknown Country";
    const iso = feature.properties.ISO_A3 || feature.properties["ISO3166-1-Alpha-3"];
    let status = "No Data";
    let color = 'rgba(255,255,255,0.7)';
    let scoreDisplay = "N/A";
    
    if (historicalData && historicalData[currentYear] && historicalData[currentYear][iso] !== undefined) {
      const score = historicalData[currentYear][iso];
      scoreDisplay = score.toFixed(3);
      if (score >= 0.8) { status = 'Really good'; color = '#22c55e'; }
      else if (score >= 0.6) { status = 'Mild good'; color = '#eab308'; }
      else if (score >= 0.4) { status = 'Bad'; color = '#ef4444'; }
      else if (score >= 0.2) { status = 'Really bad'; color = '#800080'; }
      else { status = 'Severe situation'; color = '#000000'; }
    }

    return `
      <div class="tooltip-container">
        <div class="tooltip-country">${name}</div>
        <div class="tooltip-status">
          <span style="display:inline-block;width:10px;height:10px;background:${color};border-radius:50%; border: 1px solid #333;"></span>
          ${status} (Score: ${scoreDisplay})
        </div>
      </div>
    `;
  };

  return (
    <div className="app-container">
      <div className="overlay">
        <div className="title-container">
          <h1 className="title">Women's Political Empowerment</h1>
          <p className="subtitle">Real Global Data: 1920 - 2025</p>
        </div>
        
        <div className="legend">
          {STATUS_LEVELS.map(level => (
            <div key={level.status} className="legend-item">
              <div className="color-box" style={{ background: level.color, border: '1px solid #ffffff33' }}></div>
              <span>{level.status} ({level.range})</span>
            </div>
          ))}
        </div>
      </div>

      <div className="globe-container">
        {countries && <Globe
          ref={globeRef}
          globeImageUrl="//unpkg.com/three-globe/example/img/earth-water.png"
          backgroundColor="#0f172a"
          polygonsData={countries ? countries.features : []}
          polygonAltitude={0.01}
          polygonCapColor={getCountryColor}
          polygonSideColor={() => 'rgba(0, 0, 0, 0.2)'}
          polygonStrokeColor={() => '#111'}
          polygonLabel={getCountryTooltip}
          polygonsTransitionDuration={300}
        />}
      </div>

      <div className="timeline-container">
        <div className="timeline-header">
          <div className="play-controls">
            <button className="play-button" onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
            </button>
            <div className="current-year">{currentYear}</div>
          </div>
        </div>
        <input 
          type="range" 
          className="slider-input" 
          min={START_YEAR} 
          max={END_YEAR} 
          value={currentYear}
          onChange={(e) => {
            setCurrentYear(Number(e.target.value));
            setIsPlaying(false);
          }}
        />
        <div className="timeline-labels">
          <span>{START_YEAR}</span>
          <span>{END_YEAR}</span>
        </div>
      </div>
    </div>
  );
}
