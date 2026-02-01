import { useState, useEffect, useRef } from 'react'

export default function Library() {
    const [files, setFiles] = useState([])
    const [uploading, setUploading] = useState(false)
    const [dragOver, setDragOver] = useState(false)
    const fileInputRef = useRef()

    const loadFiles = () => {
        fetch('/api/media').then(r => r.json()).then(setFiles)
    }

    useEffect(() => { loadFiles() }, [])

    const handleUpload = async (fileList) => {
        setUploading(true)
        for (const file of fileList) {
            const formData = new FormData()
            formData.append('video', file)
            await fetch('/api/upload', { method: 'POST', body: formData })
        }
        setUploading(false)
        loadFiles()
    }

    const handleDrop = (e) => {
        e.preventDefault()
        setDragOver(false)
        handleUpload(e.dataTransfer.files)
    }

    const handleDelete = async (id) => {
        if (!confirm('Video wirklich löschen?')) return
        await fetch(`/api/media/${id}`, { method: 'DELETE' })
        loadFiles()
    }

    const formatSize = (bytes) => {
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    }

    return (
        <div>
            <div className="page-header">
                <h1>Mediathek</h1>
                <p>Videos hochladen und verwalten</p>
            </div>

            <div
                className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current.click()}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    multiple
                    hidden
                    onChange={(e) => handleUpload(e.target.files)}
                />
                {uploading ? (
                    <>
                        <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
                        <p>Videos werden hochgeladen...</p>
                    </>
                ) : (
                    <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                        <p style={{ fontWeight: 500 }}>Videos hier ablegen oder klicken zum Auswählen</p>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                            Unterstützte Formate: MP4, MKV, WebM, AVI, MOV
                        </p>
                    </>
                )}
            </div>

            {files.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>Noch keine Videos vorhanden</p>
                </div>
            ) : (
                <div className="grid grid-4" style={{ marginTop: '1.5rem' }}>
                    {files.map(file => (
                        <div key={file.id} className="media-item">
                            <div className="media-thumbnail">
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <polygon points="5 3 19 12 5 21 5 3" />
                                </svg>
                            </div>
                            <div className="media-info">
                                <div className="media-name">{file.name}</div>
                                <div className="media-size">{formatSize(file.size)}</div>
                                <div className="media-actions">
                                    <button className="btn btn-danger" onClick={() => handleDelete(file.id)} style={{ padding: '0.5rem' }}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <polyline points="3 6 5 6 21 6" />
                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
