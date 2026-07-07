// ═══════════════════════════════════════════════════════════════════
//  master-sync.js  –  Puente: El Arrejuntao App → Asterisco Siete
//  Envía apuestas al backend Django master en segundo plano.
//  No bloquea la UI ni el flujo de Firestore.
// ═══════════════════════════════════════════════════════════════════

// ── Configuración ─────────────────────────────────────────────────
// Cambia BASE_URL a tu IP/dominio cuando salga a producción:
const MASTER_URL   = 'http://localhost:8000';
const SERVICE_USER = 'taquilla_online';          // username Django (no email)
const SERVICE_PASS = 'As7Online2024!';           // ← Igual que el manage.py shell

// ─────────────────────────────────────────────────────────────────
const MasterAPI = {
    _token:       localStorage.getItem('as7_master_token')  || null,
    _expiry:      parseInt(localStorage.getItem('as7_master_expiry') || '0'),
    _refreshToken: localStorage.getItem('as7_master_refresh') || null,

    // ── Token válido? ──────────────────────────────────────────────
    isValid() {
        return this._token && Date.now() < this._expiry;
    },

    // ── Login con cuenta de servicio ───────────────────────────────
    async login() {
        try {
            const resp = await fetch(`${MASTER_URL}/api/auth/token/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: SERVICE_USER, password: SERVICE_PASS }),
                signal: AbortSignal.timeout(6000)
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const data = await resp.json();
            this._token        = data.access;
            this._refreshToken = data.refresh || null;
            this._expiry       = Date.now() + 55 * 60 * 1000;  // 55 min
            localStorage.setItem('as7_master_token',   this._token);
            localStorage.setItem('as7_master_expiry',  String(this._expiry));
            if (this._refreshToken) localStorage.setItem('as7_master_refresh', this._refreshToken);
            console.log('[★ Master] Conectado a Asterisco Siete');
            return true;
        } catch (e) {
            console.warn('[★ Master] Login falló:', e.message);
            return false;
        }
    },

    // ── Refrescar JWT ──────────────────────────────────────────────
    async refresh() {
        if (!this._refreshToken) return this.login();
        try {
            const resp = await fetch(`${MASTER_URL}/api/auth/token/refresh/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh: this._refreshToken }),
                signal: AbortSignal.timeout(5000)
            });
            if (!resp.ok) return this.login();  // si falla refresh → re-login
            const data = await resp.json();
            this._token  = data.access;
            this._expiry = Date.now() + 55 * 60 * 1000;
            localStorage.setItem('as7_master_token',  this._token);
            localStorage.setItem('as7_master_expiry', String(this._expiry));
            return true;
        } catch (e) {
            return this.login();
        }
    },

    // ── Asegurar autenticación antes de cada request ───────────────
    async ensureAuth() {
        if (this.isValid()) return true;
        if (this._refreshToken) return await this.refresh();
        return await this.login();
    },

    // ── Enviar ticket al master ────────────────────────────────────
    // items: [{ lottery, number, amount, bet_type, jugada, logro_apostado, modalidad_ref }]
    // ticket_type: 'online' | 'animal' | 'lottery'
    // local_id: uid del usuario Firebase + ':' + docId de Firestore
    async postBet(items, ticket_type = 'online', local_id = '') {
        const auth = await this.ensureAuth();
        if (!auth) {
            console.warn('[★ Master] No autenticado, apuesta no enviada al master');
            return null;
        }
        try {
            const resp = await fetch(`${MASTER_URL}/api/sales/tickets/`, {
                method: 'POST',
                headers: {
                    'Content-Type':  'application/json',
                    'Authorization': `Bearer ${this._token}`
                },
                body: JSON.stringify({ items, ticket_type, local_id }),
                signal: AbortSignal.timeout(8000)
            });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const result = await resp.json();
            console.log(`[★ Master] Apuesta enviada → Ticket ID: ${result.ticket_id}`);
            return result;
        } catch (e) {
            console.warn('[★ Master] Error enviando apuesta:', e.message);
            return null;
        }
    },

    // ── keepAlive: refrescar token cada 50 min ─────────────────────
    startKeepAlive() {
        setInterval(() => this.refresh(), 50 * 60 * 1000);
    }
};

// Auto-login al cargar el módulo (silencioso, sin bloquear UI)
setTimeout(async () => {
    await MasterAPI.ensureAuth();
    MasterAPI.startKeepAlive();
}, 2000);

export { MasterAPI };
