import { useState, useEffect } from 'react'

export default function Dashboard({ status }) {
    const [playlists, setPlaylists] = useState([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        fetch('/api/playlists').then(r => r.json()).then(setPlaylists)
    }, [])

    const handlePlay = async (playlistId) => {
        setLoading(true)
        await fetch('/api/player/play', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ playlistId })
        })
        setLoading(false)
    }

    const handleStop = async () => {
        await fetch('/api/player/stop', { method: 'POST' })
    }

    return (
        <div>
            <div className="page-header">
                <h1>Dashboard</h1>
                <p>Übersicht und Steuerung des Signage Players</p>
            </div>

            <div className="grid grid-2">
                <div className="card">
                    <div className="card-header">
                        <span className="card-title">Player Status</span>
                        <span className={`status ${status.isPlaying ? 'status-playing' : 'status-stopped'}`}>
                            {status.isPlaying ? '● Wiedergabe' : '○ Gestoppt'}
                        </span>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn btn-danger" onClick={handleStop} disabled={!status.isPlaying}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <rect x="6" y="6" width="12" height="12" rx="2" />
                            </svg>
                            Stoppen
                        </button>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <span className="card-title">Schnellstart</span>
                    </div>
                    {playlists.length === 0 ? (
                        <p style={{ color: 'var(--text-secondary)' }}>Keine Playlists vorhanden. Erstelle zuerst eine Playlist.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {playlists.map(pl => (
                                <button
                                    key={pl.id}
                                    className="btn btn-secondary"
                                    onClick={() => handlePlay(pl.id)}
                                    disabled={loading}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                        <polygon points="5 3 19 12 5 21 5 3" />
                                    </svg>
                                    {pl.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="card" style={{ marginTop: '1.5rem' }}>
                <div className="card-header">
                    <span className="card-title">System Info</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                    <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Server</div>
                        <div style={{ fontWeight: '600', color: 'var(--accent)' }}>Online</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Player</div>
                        <div style={{ fontWeight: '600' }}>{status.isPlaying ? 'Aktiv' : 'Bereit'}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Playlists</div>
                        <div style={{ fontWeight: '600' }}>{playlists.length}</div>
                    </div>
                </div>
            </div>
        </div>
    )
}
