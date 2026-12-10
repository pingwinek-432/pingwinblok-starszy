import PropTypes from 'prop-types';
import React from 'react';
import VM from 'scratch-vm';

const DEFAULT_SERVER = 'https://18a22ee0-9ea2-4139-8f2e-cf7e8d6b3b12.sandbox.floot.app';

const buttonStyle = {
    border: 0,
    borderRadius: 9,
    padding: '9px 12px',
    fontWeight: 700,
    cursor: 'pointer',
    background: '#ff6b3d',
    color: '#fff'
};

const secondaryButtonStyle = {
    ...buttonStyle,
    background: '#34364d'
};

class PingwinAI extends React.Component {
    constructor (props) {
        super(props);
        let savedServer = DEFAULT_SERVER;
        try {
            savedServer = window.localStorage.getItem('pingwinblok-mcp-server') || DEFAULT_SERVER;
        } catch (e) {
            // Private browsing may disable localStorage; the default still works.
        }
        this.state = {
            open: false,
            serverUrl: savedServer,
            code: '',
            pairingId: '',
            browserSecret: '',
            status: 'idle',
            error: '',
            busy: false
        };
        this.pollTimer = null;
        this.snapshotTimer = null;
        this.lastSnapshotPayload = null;
        this.pollBusy = false;
        this.snapshotBusy = false;
    }

    componentWillUnmount () {
        this.stopTimers();
    }

    stopTimers () {
        if (this.pollTimer) clearInterval(this.pollTimer);
        if (this.snapshotTimer) clearInterval(this.snapshotTimer);
        this.pollTimer = null;
        this.snapshotTimer = null;
    }

    apiUrl (route) {
        return this.state.serverUrl.replace(/\/+$/, '') + '/_api/' + route;
    }

    async post (route, body) {
        const response = await fetch(this.apiUrl(route), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(body)
        });
        let result = {};
        try {
            result = await response.json();
        } catch (e) {
            throw new Error('Serwer zwrócił nieprawidłową odpowiedź.');
        }
        if (!response.ok) {
            throw new Error(result.error || ('Błąd serwera: ' + response.status));
        }
        return result;
    }

    saveServerUrl (value) {
        const serverUrl = value.trim().replace(/\/+$/, '');
        this.setState({serverUrl});
        try {
            window.localStorage.setItem('pingwinblok-mcp-server', serverUrl);
        } catch (e) {
            // The address remains available for this editor session.
        }
    }

    async createPairing () {
        if (this.state.busy) return;
        this.stopTimers();
        this.setState({busy: true, error: '', code: '', status: 'creating'});
        try {
            const result = await this.post('pairing-create', {});
            this.setState({
                code: result.code,
                pairingId: result.pairingId,
                browserSecret: result.browserSecret,
                status: 'waiting',
                busy: false
            });
            this.pollTimer = setInterval(() => this.pollStatus(), 2000);
        } catch (error) {
            this.setState({busy: false, status: 'idle', error: error.message});
        }
    }

    async pollStatus () {
        if (this.pollBusy || !this.state.pairingId || !this.state.browserSecret) return;
        this.pollBusy = true;
        try {
            const result = await this.post('pairing-status', {
                pairingId: this.state.pairingId,
                browserSecret: this.state.browserSecret
            });
            if (result.status === 'approved') {
                this.setState({status: 'approved', error: ''});
                if (!this.snapshotTimer) {
                    this.pushSnapshot();
                    this.snapshotTimer = setInterval(() => this.pushSnapshot(), 3000);
                }
            } else if (result.status === 'approval_requested') {
                this.setState({status: 'approval_requested'});
            } else if (result.status === 'expired' || result.status === 'revoked') {
                this.stopTimers();
                this.setState({status: result.status});
            }
        } catch (error) {
            this.setState({error: error.message});
        } finally {
            this.pollBusy = false;
        }
    }

    snapshotValue (value) {
        try {
            return JSON.parse(JSON.stringify(value));
        } catch (e) {
            return null;
        }
    }

    makeSnapshot () {
        const runtime = this.props.vm.runtime;
        const targets = (runtime.targets || []).filter(target => target.isStage || target.isOriginal);
        let remainingBlocks = 1500;
        const snapshotTargets = targets.slice(0, 20).map(target => {
            const blockStore = target.blocks && target.blocks._blocks ? target.blocks._blocks : {};
            const blockIds = Object.keys(blockStore).slice(0, Math.min(300, remainingBlocks));
            remainingBlocks -= blockIds.length;
            const blocks = blockIds.map(id => {
                const block = blockStore[id] || {};
                return {
                    id,
                    opcode: block.opcode || '',
                    next: block.next || null,
                    parent: block.parent || null,
                    topLevel: !!block.topLevel,
                    x: typeof block.x === 'number' ? block.x : null,
                    y: typeof block.y === 'number' ? block.y : null,
                    inputs: Object.keys(block.inputs || {}).slice(0, 40).map(name => ({
                        name,
                        value: this.snapshotValue(block.inputs[name])
                    })),
                    fields: Object.keys(block.fields || {}).slice(0, 40).map(name => ({
                        name,
                        value: this.snapshotValue(block.fields[name])
                    }))
                };
            });
            const sprite = target.sprite || {};
            const variables = Object.keys(target.variables || {}).slice(0, 100).map(id => {
                const variable = target.variables[id];
                return {
                    id,
                    name: variable && variable.name,
                    type: variable && variable.type,
                    value: variable && this.snapshotValue(variable.value)
                };
            });
            return {
                id: target.id,
                name: sprite.name || (target.isStage ? 'Scena' : 'Duszek'),
                isStage: !!target.isStage,
                costumes: (sprite.costumes || []).slice(0, 100).map(costume => ({
                    name: costume.name,
                    assetId: costume.assetId,
                    dataFormat: costume.dataFormat
                })),
                sounds: (sprite.sounds || []).slice(0, 100).map(sound => ({
                    name: sound.name,
                    assetId: sound.assetId,
                    dataFormat: sound.dataFormat
                })),
                variables,
                blocks
            };
        });
        let editingTargetId = null;
        try {
            const editingTarget = runtime.getEditingTarget && runtime.getEditingTarget();
            editingTargetId = editingTarget ? editingTarget.id : null;
        } catch (e) {
            editingTargetId = null;
        }
        return {
            editor: 'PingwinBlok',
            projectName: runtime.projectName || 'Mój projekt',
            editingTargetId,
            targets: snapshotTargets,
            limits: {targets: 20, totalBlocks: 1500, blocksPerTarget: 300}
        };
    }

    async pushSnapshot () {
        if (this.snapshotBusy || this.state.status !== 'approved') return;
        this.snapshotBusy = true;
        try {
            const snapshot = this.makeSnapshot();
            const payload = JSON.stringify(snapshot);
            if (payload === this.lastSnapshotPayload) return;
            await this.post('project-snapshot', {
                pairingId: this.state.pairingId,
                browserSecret: this.state.browserSecret,
                snapshot
            });
            this.lastSnapshotPayload = payload;
            this.setState({error: ''});
        } catch (error) {
            this.setState({error: 'Migawka: ' + error.message});
        } finally {
            this.snapshotBusy = false;
        }
    }

    async decidePairing (approve) {
        if (this.state.busy) return;
        this.setState({busy: true, error: ''});
        try {
            await this.post('pairing-approve', {
                pairingId: this.state.pairingId,
                browserSecret: this.state.browserSecret,
                approve
            });
            if (!approve) {
                this.stopTimers();
                this.setState({status: 'revoked', busy: false});
            } else {
                this.setState({status: 'approved', busy: false});
                this.pushSnapshot();
                if (!this.snapshotTimer) this.snapshotTimer = setInterval(() => this.pushSnapshot(), 3000);
            }
        } catch (error) {
            this.setState({busy: false, error: error.message});
        }
    }

    async disconnect () {
        this.stopTimers();
        this.lastSnapshotPayload = null;
        try {
            if (this.state.pairingId && this.state.browserSecret) {
                await this.post('pairing-revoke', {
                    pairingId: this.state.pairingId,
                    browserSecret: this.state.browserSecret
                });
            }
        } catch (error) {
            this.setState({error: error.message});
        }
        this.setState({
            code: '',
            pairingId: '',
            browserSecret: '',
            status: 'idle'
        });
    }

    render () {
        const {open, code, status, busy, error, serverUrl} = this.state;
        const statusText = {
            creating: 'Tworzę kod parowania…',
            waiting: 'Czekam na kod w ChatGPT…',
            approval_requested: 'ChatGPT prosi o dostęp do projektu.',
            approved: 'Połączono. Migawka projektu jest wysyłana.',
            expired: 'Kod lub sesja wygasły. Wygeneruj nowy kod.',
            revoked: 'Połączenie zostało odrzucone lub odłączone.'
        };
        return (
            <div style={{position: 'fixed', right: 18, bottom: 18, zIndex: 1000000, fontFamily: 'Arial, sans-serif'}}>
                {open ? (
                    <section style={{
                        width: 350,
                        maxWidth: 'calc(100vw - 36px)',
                        marginBottom: 10,
                        padding: 18,
                        borderRadius: 16,
                        color: '#f5f5ff',
                        background: '#191a2b',
                        border: '1px solid rgba(0,245,255,.25)',
                        boxShadow: '0 12px 40px rgba(0,0,0,.4)'
                    }}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12}}>
                            <strong style={{fontSize: 16}}>🐧 PingwinBlok ↔ ChatGPT</strong>
                            <button type="button" onClick={() => this.setState({open: false})} style={secondaryButtonStyle}>×</button>
                        </div>
                        <label style={{display: 'block', fontSize: 12, color: '#b8bad0', marginBottom: 5}}>
                            Adres serwera
                        </label>
                        <input
                            value={serverUrl}
                            onChange={event => this.setState({serverUrl: event.target.value})}
                            onBlur={event => this.saveServerUrl(event.target.value)}
                            spellCheck={false}
                            style={{width: '100%', boxSizing: 'border-box', padding: 9, borderRadius: 8, border: '1px solid #44465f', background: '#10111d', color: '#fff', marginBottom: 12}}
                        />
                        {code ? (
                            <div style={{textAlign: 'center', padding: 14, borderRadius: 12, background: '#25263b', marginBottom: 12}}>
                                <div style={{fontSize: 12, color: '#b8bad0', marginBottom: 5}}>TWÓJ JEDNORAZOWY KOD</div>
                                <div style={{fontSize: 28, fontWeight: 800, letterSpacing: 4, color: '#00f5ff'}}>{code}</div>
                                <div style={{fontSize: 11, color: '#b8bad0', marginTop: 6}}>Ważny przez 2 minuty</div>
                            </div>
                        ) : null}
                        <div style={{fontSize: 13, lineHeight: 1.5, marginBottom: 12}}>
                            {statusText[status] || 'Połącz edytor z ChatGPT, aby udostępnić podgląd projektu.'}
                        </div>
                        {status === 'approval_requested' ? (
                            <div style={{display: 'flex', gap: 8, marginBottom: 12}}>
                                <button type="button" disabled={busy} onClick={() => this.decidePairing(true)} style={buttonStyle}>Zezwól</button>
                                <button type="button" disabled={busy} onClick={() => this.decidePairing(false)} style={secondaryButtonStyle}>Odrzuć</button>
                            </div>
                        ) : null}
                        {status === 'approved' ? (
                            <button type="button" disabled={busy} onClick={() => this.disconnect()} style={secondaryButtonStyle}>Odłącz ChatGPT</button>
                        ) : (
                            <button type="button" disabled={busy} onClick={() => this.createPairing()} style={buttonStyle}>
                                {code && status === 'waiting' ? 'Wygeneruj nowy kod' : 'Połącz z ChatGPT'}
                            </button>
                        )}
                        {error ? <div role="alert" style={{color: '#ff9b9b', fontSize: 12, marginTop: 10}}>{error}</div> : null}
                        <p style={{fontSize: 11, color: '#aeb0c4', margin: '12px 0 0', lineHeight: 1.45}}>
                            ChatGPT otrzymuje tylko odczyt projektu. Zmiany w edytorze nie są jeszcze dostępne.
                        </p>
                    </section>
                ) : null}
                <button
                    type="button"
                    onClick={() => this.setState({open: !open})}
                    style={{...buttonStyle, borderRadius: 999, padding: '12px 17px', boxShadow: '0 5px 20px rgba(0,0,0,.3)'}}
                >
                    🐧 {open ? 'Zamknij panel AI' : 'Połącz z ChatGPT'}
                </button>
            </div>
        );
    }
}

PingwinAI.propTypes = {
    vm: PropTypes.instanceOf(VM).isRequired
};

export default PingwinAI;
