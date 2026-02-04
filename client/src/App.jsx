import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { io } from 'socket.io-client'
import Dashboard from './pages/Dashboard'
import Library from './pages/Library'
import Playlists from './pages/Playlists'
import Schedule from './pages/Schedule'

const socket = io()

function App() {
    const [status, setStatus] = useState({ isPlaying: false })

    useEffect(() => {
        socket.on('status', (data) => setStatus(data))
        return () => socket.off('status')
    }, [])

    return (
        <BrowserRouter>
            <div className="app">
                <aside className="sidebar">
                    <div className="logo">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                            <line x1="8" y1="21" x2="16" y2="21" />
                            <line x1="12" y1="17" x2="12" y2="21" />
                        </svg>
                        SignagePi
                    </div>

                    <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        Dashboard
                    </NavLink>

                    <NavLink to="/library" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polygon points="23 7 16 12 23 17 23 7" />
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        </svg>
                        Mediathek
                    </NavLink>

                    <NavLink to="/playlists" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="8" y1="6" x2="21" y2="6" />
                            <line x1="8" y1="12" x2="21" y2="12" />
                            <line x1="8" y1="18" x2="21" y2="18" />
                            <line x1="3" y1="6" x2="3.01" y2="6" />
                            <line x1="3" y1="12" x2="3.01" y2="12" />
                            <line x1="3" y1="18" x2="3.01" y2="18" />
                        </svg>
                        Playlists
                    </NavLink>

                    <NavLink to="/schedule" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        Zeitplan
                    </NavLink>

                    <div style={{ marginTop: 'auto', padding: '1rem 0' }}>
                        <div className={`status ${status.isPlaying ? 'status-playing' : 'status-stopped'}`}>
                            {status.isPlaying ? '● Läuft' : '○ Gestoppt'}
                        </div>
                    </div>
                </aside>

                <main className="main-content">
                    <Routes>
                        <Route path="/" element={<Dashboard status={status} />} />
                        <Route path="/library" element={<Library />} />
                        <Route path="/playlists" element={<Playlists />} />
                        <Route path="/schedule" element={<Schedule />} />
                    </Routes>
                </main>
            </div>
        </BrowserRouter>
    )
}

export default App
