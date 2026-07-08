import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase.js';
import {
  JUEGOS, ANIMALITOS, HORARIOS, MONEDAS,
  horarioAbierto, crearTicket, pagarTicket, obtenerResultados,
  RETAILER_DEFAULT,
} from '../api/triple7.js';

// ─── Emojis por animalito ─────────────────────────────────────────────────────
const EMOJI_MAP = ['🐬','🐋','🐏','🐂','🐛','🦂','🦁','🐸','🦜','🐭','🦅','🐯','🐱','🐴','🐒','🕊️','🦊','🐻','🦃','🫏','🐐','🐷','🐓','🐪','🦓','🦎','🐔','🐄','🐕','🦅','🐘','🐊','🦫','🐿️','🐟','🦌','🦒','🐍','🐢','🦬','🦉','🐝','🦘','🦜','🦋','🦔','🪶','🦁','🦚','🦔','🦥','🐤','🦩','🐙','🐌','🦗','🐜','🦈','🦆','🐜','🐆','🦎','🐼','🦔','🦀','🦅','🕷️','🐺','🦤','🐆','🐇','🦬','🦜','🦍','🦛','🐦','🏆'];

// ─── Colores por estado ───────────────────────────────────────────────────────
const STATUS_COLORS = {
  PENDING: 'bg-amber-100 text-amber-700',
  WINNER:  'bg-emerald-100 text-emerald-700',
  PAID:    'bg-blue-100 text-blue-700',
  EXPIRED: 'bg-slate-100 text-slate-500',
  ERROR:   'bg-red-100 text-red-700',
};
const STATUS_LABELS = {
  PENDING: '⏳ Pendiente', WINNER: '🏆 Ganador', PAID: '✅ Pagado',
  EXPIRED: '⌛ Expirado', ERROR: '❌ Error',
};

// ─── Comprobante Digital ──────────────────────────────────────────────────────
function Comprobante({ ticket, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = `🎫 TICKET EL ARREJUNTAO\n──────────────────\nN° Ticket: ${ticket.ticket_number || ticket.id}\nSerial: ${ticket.serial_number || '—'}\nCódigo: ${ticket.validation_code || '—'}\nJuego: ${ticket.game_label}\nApuesta: ${ticket.bet_value}\nMonto: ${ticket.currency} ${ticket.amount}\nHorarios: ${(ticket.schedules || []).join(', ')}\nFecha: ${new Date(ticket.created_at).toLocaleString('es-VE')}\n──────────────────\n✅ Ticket válido — EL GORDO MILLONARIO`;

  const copy = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm z-10 overflow-hidden">
        {/* Header dorado */}
        <div className="bg-gradient-to-r from-yellow-400 to-amber-500 px-6 py-5 text-center">
          <div className="text-4xl mb-1">🎰</div>
          <h3 className="font-black text-white text-lg tracking-wide">EL ARREJUNTAO</h3>
          <p className="text-yellow-100 text-xs">EL GORDO MILLONARIO</p>
        </div>

        {/* Datos del ticket */}
        <div className="px-6 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              ['N° Ticket', ticket.ticket_number || ticket.id?.slice(0,8)+'...'],
              ['Serial', ticket.serial_number || '—'],
              ['Código Val.', ticket.validation_code || '—'],
              ['Juego', ticket.game_label || ticket.game_slug],
              ['Apuesta', ticket.bet_value],
              ['Monto', `${ticket.currency} ${ticket.amount}`],
            ].map(([k, v]) => (
              <div key={k} className="bg-slate-50 rounded-lg p-2">
                <p className="text-slate-400 font-medium mb-0.5">{k}</p>
                <p className="font-bold text-slate-700 truncate">{v}</p>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 rounded-lg p-2 text-xs">
            <p className="text-slate-400 font-medium mb-1">Horarios</p>
            <div className="flex flex-wrap gap-1">
              {(ticket.schedules || []).map(s => (
                <span key={s} className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded font-bold">{s}</span>
              ))}
            </div>
          </div>

          <p className="text-[10px] text-center text-slate-400">
            {new Date(ticket.created_at || Date.now()).toLocaleString('es-VE')}
          </p>
        </div>

        {/* Línea punteada */}
        <div className="mx-6 border-t-2 border-dashed border-slate-200"/>

        {/* Footer */}
        <div className="px-6 py-4 flex gap-2">
          <button onClick={copy}
            className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all ${copied ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-white hover:bg-slate-700'}`}>
            {copied ? '✅ Copiado' : '📋 Copiar Comprobante'}
          </button>
          <button onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-50">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Nueva Apuesta ───────────────────────────────────────────────────────
function TabNuevaApuesta({ onTicketCreado, showToast }) {
  const [juego, setJuego]         = useState(JUEGOS[0]);
  const [subJuego, setSubJuego]   = useState(null);
  const [betValue, setBetValue]   = useState('');
  const [horarios, setHorarios]   = useState([]);
  const [moneda, setMoneda]       = useState('USD');
  const [monto, setMonto]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [showAnimals, setShowAnimals] = useState(false);

  // Signos zodiacales
  const SIGNOS = ['ARI','TAU','GEM','CAN','LEO','VIR','LIB','ESC','SAG','CAP','ACU','PIS'];

  const toggleHorario = (slug) => {
    setHorarios(prev => prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]);
  };

  const validarApuesta = () => {
    const regexActivo = subJuego ? subJuego.regex : juego.regex;
    if (!regexActivo.test(betValue)) return `Formato incorrecto. Esperado: ${subJuego ? subJuego.formato : juego.formato}`;
    if (!horarios.length) return 'Selecciona al menos un horario.';
    if (!monto || isNaN(parseFloat(monto)) || parseFloat(monto) <= 0) return 'Monto inválido.';
    const horariosValidos = horarios.filter(s => horarioAbierto(HORARIOS.find(h => h.slug === s)));
    if (!horariosValidos.length) return 'Todos los horarios seleccionados ya cerraron (5 min antes).';
    return null;
  };

  const enviar = async () => {
    const err = validarApuesta();
    if (err) { showToast(err, 'bg-red-600'); return; }

    setLoading(true);
    const bet = {
      product_slug: 'el-arrejuntao',
      game_slug: juego.slug,
      ...(subJuego ? { sub_game_slug: subJuego.slug } : {}),
      bet_value: betValue,
      amount: parseFloat(monto),
    };

    try {
      const resp = await crearTicket({
        bets: [bet],
        scheduleSlugs: horarios.filter(s => horarioAbierto(HORARIOS.find(h => h.slug === s))),
        currency: moneda,
      });

      // Guardar en Supabase (PostgreSQL)
      // Guardamos game_label en raw_response para no necesitar columna extra
      const row = {
        ticket_number:   resp.ticket_id || resp.ticket_number || null,
        serial_number:   resp.serial_number || null,
        validation_code: resp.validation_code || null,
        game_slug:       juego.slug,
        sub_game_slug:   subJuego?.slug || null,
        bet_value:       betValue,
        amount:          parseFloat(monto),
        currency:        moneda,
        schedules:       horarios,
        status:          'PENDING',
        raw_response:    { ...resp, game_label: juego.label + (subJuego ? ' / ' + subJuego.label : '') },
      };

      let saved = null;
      try {
        const { data, error } = await supabase.from('tickets').insert(row).select().single();
        if (error) throw error;
        saved = data;
      } catch(e) {
        // Tabla no existe aun — usar memoria local
        saved = { ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() };
        console.warn('Tickets guardados en memoria (crea la tabla en Supabase para persistir):', e.message);
      }
      onTicketCreado(saved);
      showToast('🎫 Ticket creado correctamente', 'bg-emerald-600');

      // Reset form
      setBetValue(''); setHorarios([]); setMonto('');
    } catch (e) {
      showToast(e.msg || 'Error al crear ticket', 'bg-red-600');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Juego */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-bold text-slate-700 text-sm mb-3">🎮 Juego</h3>
        <div className="grid grid-cols-2 gap-2">
          {JUEGOS.map(j => (
            <button key={j.slug} onClick={() => { setJuego(j); setSubJuego(null); setBetValue(''); setShowAnimals(j.slug === 'animalito'); }}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold border-2 transition-all text-left ${juego.slug === j.slug ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
              {j.slug === 'triple-a' && '🅰️ '}
              {j.slug === 'triple-b' && '🅱️ '}
              {j.slug === 'triple-signo' && '⭐ '}
              {j.slug === 'animalito' && '🐾 '}
              {j.label}
              <span className="block text-[10px] font-normal text-slate-400 mt-0.5">{j.formato}</span>
            </button>
          ))}
        </div>

        {/* Sub-juego si existe */}
        {juego.subJuegos.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-slate-500 mb-2 font-semibold">Sub-juego (opcional)</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setSubJuego(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${!subJuego ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500'}`}>
                Sin sub-juego
              </button>
              {juego.subJuegos.map(s => (
                <button key={s.slug} onClick={() => setSubJuego(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${subJuego?.slug === s.slug ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500'}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tabla de animalitos */}
      {juego.slug === 'animalito' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-700 text-sm">🐾 Tabla de Animalitos</h3>
            <button onClick={() => setShowAnimals(s => !s)} className="text-xs text-indigo-600 font-bold">
              {showAnimals ? 'Ocultar' : 'Ver tabla'}
            </button>
          </div>
          {showAnimals && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-64 overflow-y-auto pr-1">
              {ANIMALITOS.map((a, i) => (
                <button key={a.num} onClick={() => setBetValue(a.num.padStart(2, '0'))}
                  className={`p-1.5 rounded-lg text-center text-[10px] border transition-all ${betValue === a.num.padStart(2,'0') ? 'bg-indigo-500 text-white border-indigo-500 font-bold' : 'bg-slate-50 border-slate-200 hover:border-indigo-300 text-slate-600'}`}>
                  <div className="text-lg leading-none">{EMOJI_MAP[i] || '🐾'}</div>
                  <div className="font-bold">{a.num.padStart(2,'0')}</div>
                  <div className="truncate">{a.nombre}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Signos zodiacales (para Triple+Signo) */}
      {(juego.slug === 'triple-signo' && !subJuego) && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-700 text-sm mb-3">♑ Signos Zodiacales</h3>
          <div className="flex flex-wrap gap-2">
            {SIGNOS.map(s => (
              <button key={s} onClick={() => { const num = betValue.split(' ')[0] || ''; setBetValue(num + ' ' + s); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${betValue.includes(s) ? 'bg-indigo-500 text-white border-indigo-500' : 'border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Valor de apuesta */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-bold text-slate-700 text-sm mb-3">🔢 Número / Valor de Apuesta</h3>
        <input value={betValue} onChange={e => setBetValue(e.target.value.toUpperCase())}
          placeholder={subJuego ? subJuego.formato : juego.formato}
          className="w-full text-2xl font-mono font-bold text-center rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none py-3 px-4 tracking-widest text-slate-700"/>
        <p className="text-xs text-slate-400 text-center mt-2">Formato: {subJuego ? subJuego.formato : juego.formato}</p>
      </div>

      {/* Horarios */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-bold text-slate-700 text-sm mb-3">🕐 Horarios</h3>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {HORARIOS.map(h => {
            const abierto = horarioAbierto(h);
            const sel = horarios.includes(h.slug);
            return (
              <button key={h.slug} onClick={() => abierto && toggleHorario(h.slug)} disabled={!abierto}
                className={`py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${!abierto ? 'opacity-40 cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400' : sel ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
                {h.label}
                {!abierto && <span className="block text-[9px] text-red-400 font-normal">Cerrado</span>}
                {abierto && sel && <span className="block text-[9px] text-indigo-500">✓ Sel.</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Moneda y monto */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="font-bold text-slate-700 text-sm mb-3">💵 Moneda y Monto</h3>
        <div className="flex gap-3">
          <div className="w-32">
            <label className="text-xs text-slate-500 font-semibold block mb-1">Moneda</label>
            <select value={moneda} onChange={e => setMoneda(e.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2.5 px-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {MONEDAS.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="text-xs text-slate-500 font-semibold block mb-1">Monto</label>
            <input type="number" value={monto} onChange={e => setMonto(e.target.value)}
              placeholder="0.00" min="0.01" step="0.01"
              className="w-full rounded-lg border border-slate-200 py-2.5 px-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
          </div>
        </div>
        {horarios.length > 1 && (
          <p className="text-xs text-amber-600 mt-2 bg-amber-50 rounded-lg px-3 py-1.5">
            ⚠️ El monto {moneda} {monto} se aplicará <strong>por separado</strong> a cada horario ({horarios.length} sorteos = {moneda} {(parseFloat(monto || 0) * horarios.length).toFixed(2)} total)
          </p>
        )}
      </div>

      {/* Botón enviar */}
      <button onClick={enviar} disabled={loading}
        className={`w-full py-4 rounded-2xl font-black text-base shadow-xl transition-all ${loading ? 'bg-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-white shadow-amber-200'}`}>
        {loading ? '⏳ Procesando ticket...' : '🎰 Enviar Apuesta'}
      </button>
    </div>
  );
}

// ─── Tab: Mis Tickets ─────────────────────────────────────────────────────────
function TabMisTickets({ tickets, loading, onVerComprobante, onRefresh }) {
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [buscar, setBuscar] = useState('');

  const filtrados = tickets.filter(t => {
    if (filtroEstado !== 'TODOS' && t.status !== filtroEstado) return false;
    if (buscar && !t.ticket_number?.includes(buscar) && !t.bet_value?.includes(buscar)) return false;
    return true;
  });

  return (
    <div>
      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex gap-2 flex-wrap">
          {['TODOS','PENDING','WINNER','PAID','EXPIRED'].map(s => (
            <button key={s} onClick={() => setFiltroEstado(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${filtroEstado === s ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'}`}>
              {s === 'TODOS' ? '📋 Todos' : STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <input value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar ticket o apuesta..."
          className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
        <button onClick={onRefresh} className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 font-bold">
          🔄
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Cargando tickets...</div>
      ) : filtrados.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-4xl mb-3">🎫</p>
          <p className="text-slate-500 font-medium">No hay tickets</p>
          <p className="text-slate-400 text-xs mt-1">Crea tu primera apuesta en la pestaña "Nueva Apuesta"</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map(t => (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${STATUS_COLORS[t.status] || STATUS_COLORS.PENDING}`}>
                      {STATUS_LABELS[t.status] || t.status}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">#{t.ticket_number || t.id?.slice(0,8)}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
                    <span>🎮 {t.raw_response?.game_label || t.game_slug}</span>
                    <span>🔢 <strong className="font-mono">{t.bet_value}</strong></span>
                    <span>💵 {t.currency} {t.amount}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(t.schedules || []).map(s => (
                      <span key={s} className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[10px] font-mono">{s}</span>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2">{new Date(t.created_at).toLocaleString('es-VE')}</p>
                </div>
                <button onClick={() => onVerComprobante(t)}
                  className="flex-shrink-0 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-colors">
                  Ver 🎫
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab: Resultados ──────────────────────────────────────────────────────────
function TabResultados({ tickets, showToast }) {
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ganadores, setGanadores] = useState([]);

  const consultar = async () => {
    setLoading(true);
    try {
      const data = await obtenerResultados();
      setResultados(Array.isArray(data) ? data : []);

      // Detectar ganadores comparando con tickets locales
      const winners = [];
      tickets.forEach(t => {
        if (t.status !== 'PENDING') return;
        data.forEach(r => {
          if (r.result_value === t.bet_value && (t.schedules || []).includes(r.schedule_slug)) {
            winners.push({ ticket: t, resultado: r });
          }
        });
      });
      setGanadores(winners);
      if (winners.length) showToast(`🏆 ${winners.length} ticket(s) GANADORES detectados`, 'bg-emerald-600');
      else showToast('Resultados consultados', 'bg-indigo-600');
    } catch (e) {
      showToast('Error consultando resultados: ' + (e.message || e.msg), 'bg-red-600');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="font-bold text-slate-700">🏆 Resultados del Día</h3>
          <p className="text-xs text-slate-400">Endpoint público — sin API key</p>
        </div>
        <button onClick={consultar} disabled={loading}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-200 disabled:opacity-50">
          {loading ? '⏳ Consultando...' : '🔄 Consultar Resultados'}
        </button>
      </div>

      {ganadores.length > 0 && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4 mb-5">
          <h4 className="font-black text-emerald-700 mb-3">🎉 ¡TICKETS GANADORES DETECTADOS!</h4>
          {ganadores.map(({ ticket, resultado }) => (
            <div key={ticket.id} className="bg-white rounded-lg p-3 mb-2 shadow-sm border border-emerald-200">
              <p className="font-bold text-slate-700">Ticket #{ticket.ticket_number || ticket.id?.slice(0,8)}</p>
              <p className="text-sm text-slate-600">Apuesta: <strong>{ticket.bet_value}</strong> | Resultado: <strong>{resultado.result_value}</strong></p>
            </div>
          ))}
        </div>
      )}

      {resultados.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-4xl mb-3">📊</p>
          <p className="text-slate-500 font-medium">Haz clic en "Consultar Resultados" para ver los sorteos del día</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {resultados.map((r, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-700">{r.schedule_slug || r.hora || `Sorteo ${i+1}`}</p>
                  <p className="text-xs text-slate-400">{r.game_slug || r.game}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-indigo-600 font-mono">{r.result_value || r.value || '—'}</p>
                  {r.symbol && <p className="text-xs text-slate-500">{r.symbol}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab: Pagar Premios ───────────────────────────────────────────────────────
function TabPagarPremios({ tickets, onRefresh, showToast }) {
  const ganadores = tickets.filter(t => t.status === 'WINNER');
  const [pagando, setPagando] = useState(null);
  const [metodo, setMetodo]   = useState('EFECTIVO');
  const [cajero, setCajero]   = useState('');
  const [loading, setLoading] = useState(false);

  const pagar = async (t) => {
    if (!cajero.trim()) { showToast('Ingresa el nombre del cajero', 'bg-red-600'); return; }
    setLoading(true);
    try {
      await pagarTicket({ ticketNumber: t.ticket_number, amount: t.amount, paymentMethod: metodo, cashierName: cajero });
      await supabase.from('tickets').update({ status: 'PAID' }).eq('id', t.id);
      showToast(`💰 Premio pagado: ${t.currency} ${t.amount}`, 'bg-emerald-600');
      setPagando(null);
      onRefresh();
    } catch (e) {
      showToast(e.msg || 'Error al pagar', 'bg-red-600');
    } finally {
      setLoading(false);
    }
  };

  if (ganadores.length === 0) return (
    <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
      <p className="text-4xl mb-3">💰</p>
      <p className="text-slate-500 font-medium">No hay tickets ganadores pendientes de pago</p>
      <p className="text-slate-400 text-xs mt-1">Consulta los resultados para detectar ganadores</p>
    </div>
  );

  return (
    <div className="space-y-4">
      {ganadores.map(t => (
        <div key={t.id} className="bg-white rounded-xl border-2 border-emerald-200 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-black">🏆 GANADOR</span>
                <span className="font-mono text-sm text-slate-500">#{t.ticket_number}</span>
              </div>
              <p className="text-slate-700 font-bold">{t.raw_response?.game_label || t.game_slug} — {t.bet_value}</p>
              <p className="text-emerald-600 text-xl font-black mt-1">{t.currency} {t.amount}</p>
            </div>
            <button onClick={() => setPagando(t.id === pagando ? null : t.id)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm">
              💰 Pagar
            </button>
          </div>
          {pagando === t.id && (
            <div className="mt-4 pt-4 border-t border-emerald-100 grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Método de Pago</label>
                <select value={metodo} onChange={e => setMetodo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
                  {['EFECTIVO','TRANSFERENCIA','ZELLE','BINANCE','OTRO'].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Nombre del Cajero</label>
                <input value={cajero} onChange={e => setCajero(e.target.value)} placeholder="Tu nombre..."
                  className="w-full rounded-lg border border-slate-200 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"/>
              </div>
              <button onClick={() => pagar(t)} disabled={loading}
                className="col-span-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-sm disabled:opacity-50">
                {loading ? 'Procesando...' : `Confirmar Pago ${t.currency} ${t.amount}`}
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Vista Principal: Agente de Ventas ────────────────────────────────────────
export default function ViewAgente() {
  const [tab, setTab]               = useState('nueva');
  const [tickets, setTickets]       = useState([]);
  const [loadingTk, setLoadingTk]   = useState(true);
  const [comprobante, setComprobante] = useState(null);
  const [toast, setToast]           = useState(null);

  const showToast = useCallback((msg, color = 'bg-indigo-600') => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const cargarTickets = async () => {
    setLoadingTk(true);
    try {
      const { data, error } = await supabase.from('tickets').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setTickets(data || []);
    } catch(e) {
      console.warn('Tabla tickets no disponible aún:', e.message);
      setTickets([]);
    }
    setLoadingTk(false);
  };

  useEffect(() => { cargarTickets(); }, []);

  const onTicketCreado = (t) => {
    setTickets(prev => [t, ...prev]);
    setComprobante(t);
    setTab('tickets');
  };

  const TABS = [
    { id: 'nueva',     label: '📝 Nueva Apuesta' },
    { id: 'tickets',   label: `🎫 Mis Tickets (${tickets.length})` },
    { id: 'resultados',label: '🏆 Resultados' },
    { id: 'premios',   label: `💰 Pagar (${tickets.filter(t => t.status === 'WINNER').length})` },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-800">🎰 Agente de Ventas</h2>
          <p className="text-sm text-slate-500">EL GORDO MILLONARIO · API Triple 7</p>
        </div>
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"/>
          <span className="text-xs font-bold text-amber-700">EL ARREJUNTAO Activo</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-6 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex-1 min-w-max px-4 py-2.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${tab === t.id ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Contenido */}
      {tab === 'nueva'      && <TabNuevaApuesta onTicketCreado={onTicketCreado} showToast={showToast}/>}
      {tab === 'tickets'    && <TabMisTickets tickets={tickets} loading={loadingTk} onVerComprobante={setComprobante} onRefresh={cargarTickets}/>}
      {tab === 'resultados' && <TabResultados tickets={tickets} showToast={showToast}/>}
      {tab === 'premios'    && <TabPagarPremios tickets={tickets} onRefresh={cargarTickets} showToast={showToast}/>}

      {/* Comprobante modal */}
      {comprobante && <Comprobante ticket={comprobante} onClose={() => setComprobante(null)}/>}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] px-6 py-3 rounded-xl shadow-2xl text-white font-bold text-sm ${toast.color}`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
