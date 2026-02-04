import { useState, useEffect } from 'react'

export default function Schedule() {
    const [schedule, setSchedule] = useState([])
    const [playlists, setPlaylists] = useState([])
    const [saving, setSaving] = useState(false)

    const loadData = async () => {
        const [sched, pls] = await Promise.all([
            fetch('/api/schedule').then(r => r.json()),
            fetch('/api/playlists').then(r => r.json())
        ])
        setSchedule(sched || [])
        setPlaylists(pls)
    }

    useEffect(() => { loadData() }, [])

    const addSlot = () => {
        setSchedule([...schedule, {
            id: Date.now().toString(),
            type: 'daily',
            start: '06:00',
            end: '22:00',
            playlistId: playlists[0]?.id || '',
            dateStart: '',
            dateEnd: ''
        }])
    }

    const updateSlot = (id, field, value) => {
        setSchedule(schedule.map(s => s.id === id ? { ...s, [field]: value } : s))
    }

    const removeSlot = (id) => {
        setSchedule(schedule.filter(s => s.id !== id))
    }

    const handleSave = async () => {
        setSaving(true)
        await fetch('/api/schedule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(schedule)
        })
        setSaving(false)
    }

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>Zeitplan</h1>
                    <p>Playlists zeitgesteuert abspielen</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-secondary" onClick={addSlot}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        Zeitslot hinzufügen
                    </button>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                        {saving ? 'Speichern...' : 'Speichern'}
                    </button>
                </div>
            </div>

            {playlists.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Erstelle zuerst eine Playlist, um den Zeitplan zu nutzen.
                    </p>
                </div>
            ) : schedule.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Noch keine Zeitslots vorhanden. Klicke auf "Zeitslot hinzufügen" um zu starten.
                    </p>
                </div>
            ) : (
                <div className="card">
                    {schedule.map((slot, index) => (
                        <div key={slot.id} className="schedule-slot">
                            <span style={{ fontWeight: 600, color: 'var(--text-secondary)', minWidth: '30px' }}>
                                {index + 1}.
                            </span>

                            <div className="form-group" style={{ marginBottom: 0, minWidth: '120px' }}>
                                <select
                                    value={slot.type}
                                    onChange={e => updateSlot(slot.id, 'type', e.target.value)}
                                >
                                    <option value="daily">Täglich</option>
                                    <option value="daterange">Datum</option>
                                </select>
                            </div>

                            {slot.type === 'daterange' && (
                                <>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <input
                                            type="date"
                                            value={slot.dateStart}
                                            onChange={e => updateSlot(slot.id, 'dateStart', e.target.value)}
                                            style={{ width: '150px' }}
                                        />
                                    </div>
                                    <span style={{ color: 'var(--text-secondary)' }}>bis</span>
                                    <div className="form-group" style={{ marginBottom: 0 }}>
                                        <input
                                            type="date"
                                            value={slot.dateEnd}
                                            onChange={e => updateSlot(slot.id, 'dateEnd', e.target.value)}
                                            style={{ width: '150px' }}
                                        />
                                    </div>
                                </>
                            )}

                            <div className="time-inputs">
                                <input
                                    type="time"
                                    value={slot.start}
                                    onChange={e => updateSlot(slot.id, 'start', e.target.value)}
                                />
                                <span style={{ color: 'var(--text-secondary)' }}>–</span>
                                <input
                                    type="time"
                                    value={slot.end}
                                    onChange={e => updateSlot(slot.id, 'end', e.target.value)}
                                />
                            </div>

                            <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                                <select
                                    value={slot.playlistId}
                                    onChange={e => updateSlot(slot.id, 'playlistId', e.target.value)}
                                >
                                    <option value="">Playlist wählen...</option>
                                    {playlists.map(pl => (
                                        <option key={pl.id} value={pl.id}>{pl.name}</option>
                                    ))}
                                </select>
                            </div>

                            <button
                                className="btn btn-danger"
                                onClick={() => removeSlot(slot.id)}
                                style={{ padding: '0.5rem' }}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <div className="card" style={{ marginTop: '1.5rem' }}>
                <div className="card-title" style={{ marginBottom: '1rem' }}>Hinweise</div>
                <ul style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', paddingLeft: '1.5rem' }}>
                    <li>Videos in der aktuellen Playlist werden in Schleife abgespielt</li>
                    <li>Bei Zeitslot-Wechsel startet automatisch die neue Playlist</li>
                    <li>Datumsbereiche haben Vorrang vor täglichen Zeitslots</li>
                    <li>Bei überlappenden Slots gilt der zuerst passende</li>
                </ul>
            </div>
        </div>
    )
}
