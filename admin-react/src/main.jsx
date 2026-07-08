import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// ─── Error Boundary: evita pantalla en blanco ante errores críticos ───────────
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, info) { console.error('App crash:', error, info); }

  limpiarYRecargar() {
    try { localStorage.clear(); } catch(e) {}
    window.location.reload();
  }

  render() {
    if (this.state.hasError) return (
      <div style={{
        display:'flex', flexDirection:'column', alignItems:'center',
        justifyContent:'center', height:'100vh', gap:'1.5rem', padding:'2rem',
        textAlign:'center', background:'linear-gradient(135deg,#1e1b4b,#312e81)', color:'white'
      }}>
        <div style={{fontSize:'3.5rem'}}>⚠️</div>
        <h1 style={{fontWeight:900, fontSize:'1.4rem', margin:0}}>
          CRM El Arrejuntao — Error al cargar
        </h1>
        <p style={{color:'rgba(255,255,255,0.7)', fontSize:'0.9rem', maxWidth:420, margin:0, lineHeight:1.6}}>
          {String(this.state.error?.message || 'Error inesperado')}
        </p>
        <button
          onClick={() => this.limpiarYRecargar()}
          style={{
            background:'white', color:'#312e81', border:'none',
            padding:'0.85rem 2.5rem', borderRadius:'14px',
            fontWeight:900, cursor:'pointer', fontSize:'1rem',
            boxShadow:'0 8px 24px rgba(0,0,0,0.3)'
          }}>
          🔄 Limpiar caché y recargar
        </button>
        <p style={{color:'rgba(255,255,255,0.45)', fontSize:'0.75rem'}}>
          Esto limpia el almacenamiento local y recarga la aplicación
        </p>
      </div>
    );
    return this.props.children;
  }
}

// ─── Montar aplicación ────────────────────────────────────────────────────────
createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)
