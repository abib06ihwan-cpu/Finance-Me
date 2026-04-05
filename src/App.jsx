import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { LayoutDashboard, CalendarClock, Wallet, Moon, Sun } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import JamKerja from './pages/JamKerja';
import MonitoringGaji from './pages/MonitoringGaji';
import { AppDataProvider } from './context/AppDataContext';
import './App.css';

function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <AppDataProvider>
      <Router>
        <div className="app-container">
          <aside className="sidebar">
            <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="sidebar-title">
                <Wallet className="text-primary" size={28} />
                <span>FinanceMe</span>
              </div>
              <button onClick={toggleTheme} style={{ background: 'none', color: 'var(--text-secondary)' }}>
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </div>
            
            <nav className="nav-links">
              <NavLink 
                to="/dashboard" 
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <LayoutDashboard size={20} />
                Dashboard
              </NavLink>
              <NavLink 
                to="/jam-kerja" 
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <CalendarClock size={20} />
                Jam Kerja
              </NavLink>
              <NavLink 
                to="/monitoring-gaji" 
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Wallet size={20} />
                Monitoring Gaji
              </NavLink>
            </nav>

            <div className="user-profile">
              <div className="user-name">Abib Raifmuaffah Ihwan</div>
              <div className="user-role">Operator Konversi - Asam Sulfat</div>
            </div>
          </aside>

          <main className="main-content">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/jam-kerja" element={<JamKerja />} />
              <Route path="/monitoring-gaji" element={<MonitoringGaji />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AppDataProvider>
  );
}

export default App;
