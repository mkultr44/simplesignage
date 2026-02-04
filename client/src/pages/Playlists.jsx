import { useState, useEffect } from 'react'

export default function Playlists() {
    const [playlists, setPlaylists] = useState([])
    const [media, setMedia] = useState([])
    const [editing, setEditing] = useState(null)
    const [name, setName] = useState('')
    const [selectedFiles, setSelectedFiles] = useState([])

    const loadData = async () => {
        const [pls, m] = await Promise.all([
            fetch('/api/playlists').then(r => r.json()),
            fetch('/api/media').then(r => r.json())
        ])
        setPlaylists(pls)
        setMedia(m)
    }

    useEffect(() => { loadData() }, [])

    const handleNew = () => {
        setEditing('new')
        setName('')
        setSelectedFiles([])
    }

    const handleEdit = (pl) => {
        setEditing(pl.id)
        setName(pl.name)
        setSelectedFiles(pl.files || [])
    }

    const handleSave = async () => {
        await fetch('/api/playlists', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: editing === 'new' ? undefined : editing,
                name,
                files: selectedFiles
            })
        })
        setEditing(null)
        loadData()
    }

    const handleDelete = async (id) => {
        if (!confirm('Playlist wirklich löschen?')) return
        await fetch(`/api/playlists/${id}`, { method: 'DELETE' })
        loadData()
    }

    const toggleFile = (fileId) => {
        setSelectedFiles(prev =>
            prev.includes(fileId)
                ? prev.filter(f => f !== fileId)
                : [...prev, fileId]
        )
    }

    const moveFile = (index, direction) => {
        const newFiles = [...selectedFiles]
        const [item] = newFiles.splice(index, 1)
        newFiles.splice(index + direction, 0, item)
        setSelectedFiles(newFiles)
    }

    if (editing !== null) {
        return (
            <div>
                <div className="page-header">
                    <h1>{editing === 'new' ? 'Neue Playlist' : 'Playlist bearbeiten'}</h1>
                </div>

                <div className="card">
                    <div className="form-group">
                        <label>Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Playlist Name"
                        />
                    </div>

                    <div className="form-group">
                        <label>Ausgewählte Videos ({selectedFiles.length})</label>
                        <div style={{ marginBottom: '1rem' }}>
                            {selectedFiles.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)' }}>Keine Videos ausgewählt</p>
                            ) : (
                                selectedFiles.map((fileId, index) => (
                                    <div key={fileId} className="playlist-item">
                                        <span className="drag-handle">☰</span>
                                        <span style={{ flex: 1 }}>{media.find(m => m.id === fileId)?.name || fileId}</span>
                                        <button className="btn btn-secondary" onClick={() => moveFile(index, -1)} disabled={index === 0} style={{ padding: '0.25rem 0.5rem' }}>↑</button>
                                        <button className="btn btn-secondary" onClick={() => moveFile(index, 1)} disabled={index === selectedFiles.length - 1} style={{ padding: '0.25rem 0.5rem' }}>↓</button>
                                        <button className="btn btn-danger" onClick={() => toggleFile(fileId)} style={{ padding: '0.25rem 0.5rem' }}>✕</button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Verfügbare Videos</label>
                        <div className="grid grid-3" style={{ gap: '0.5rem' }}>
                            {media.filter(m => !selectedFiles.includes(m.id)).map(file => (
                                <button
                                    key={file.id}
                                    className="btn btn-secondary"
                                    onClick={() => toggleFile(file.id)}
                                    style={{ justifyContent: 'flex-start' }}
                                >
                                    + {file.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                        <button className="btn btn-primary" onClick={handleSave} disabled={!name || selectedFiles.length === 0}>
                            Speichern
                        </button>
                        <button className="btn btn-secondary" onClick={() => setEditing(null)}>
                            Abbrechen
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>Playlists</h1>
                    <p>Video-Playlists erstellen und verwalten</p>
                </div>
                <button className="btn btn-primary" onClick={handleNew}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Neue Playlist
                </button>
            </div>

            {playlists.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>Noch keine Playlists vorhanden</p>
                </div>
            ) : (
                <div className="grid grid-2">
                    {playlists.map(pl => (
                        <div key={pl.id} className="card">
                            <div className="card-header">
                                <span className="card-title">{pl.name}</span>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                    {pl.files?.length || 0} Videos
                                </span>
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button className="btn btn-secondary" onClick={() => handleEdit(pl)}>Bearbeiten</button>
                                <button className="btn btn-danger" onClick={() => handleDelete(pl.id)}>Löschen</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
