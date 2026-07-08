// ─── API Servicios Integrados Triple 7, C.A. ──────────────────────────────────
const BASE_URL = 'https://serviciosintegradostriple7.com';
const API_KEY  = 'baAltSLL9vj7jYgXJ3GfrPPpAayAIvuUf5qC894mcBCRwxHr7shXbd1yvEOzAzWb';

const HEADERS = {
  'Authorization': `ApiKey ${API_KEY}`,
  'Content-Type': 'application/json',
};

// Retailer por defecto — actualiza code con tu código de comercializador
export const RETAILER_DEFAULT = {
  code: 'EL-GORDO-01',
  name: 'EL GORDO MILLONARIO',
  type: 'BANCA',
};

// ── Juegos disponibles ────────────────────────────────────────────────────────
export const JUEGOS = [
  {
    slug: 'triple-a', label: 'Triple A',
    formato: '3 dígitos (000-999)', regex: /^\d{3}$/,
    subJuegos: [{ slug: 'terminal-a', label: 'Terminal A', formato: '2 dígitos (00-99)', regex: /^\d{2}$/ }],
  },
  {
    slug: 'triple-b', label: 'Triple B',
    formato: '3 dígitos (000-999)', regex: /^\d{3}$/,
    subJuegos: [{ slug: 'terminal-b', label: 'Terminal B', formato: '2 dígitos (00-99)', regex: /^\d{2}$/ }],
  },
  {
    slug: 'triple-signo', label: 'Triple + Signo',
    formato: '3 dígitos + 3 letras zodiacal (Ej: 123 ACU)', regex: /^\d{3} [A-Z]{3}$/,
    subJuegos: [
      { slug: 'triple-c',      label: 'Triple C',       formato: '3 dígitos (000-999)',              regex: /^\d{3}$/ },
      { slug: 'terminal-c',    label: 'Terminal C',     formato: '2 dígitos (00-99)',                regex: /^\d{2}$/ },
      { slug: 'terminal-signo',label: 'Terminal+Signo', formato: '2 dígitos + 3 letras (Ej: 23 ACU)',regex: /^\d{2} [A-Z]{3}$/ },
    ],
  },
  {
    slug: 'animalito', label: 'Animalito',
    formato: '2 dígitos (00-75)', regex: /^\d{2}$/,
    subJuegos: [],
  },
];

// ── Tabla de animalitos ───────────────────────────────────────────────────────
export const ANIMALITOS = [
  { num: '0',  nombre: 'Delfín' },    { num: '00', nombre: 'Ballena' },
  { num: '1',  nombre: 'Carnero' },   { num: '2',  nombre: 'Toro' },
  { num: '3',  nombre: 'Ciempiés' },  { num: '4',  nombre: 'Alacrán' },
  { num: '5',  nombre: 'León' },      { num: '6',  nombre: 'Rana' },
  { num: '7',  nombre: 'Perico' },    { num: '8',  nombre: 'Ratón' },
  { num: '9',  nombre: 'Águila' },    { num: '10', nombre: 'Tigre' },
  { num: '11', nombre: 'Gato' },      { num: '12', nombre: 'Caballo' },
  { num: '13', nombre: 'Mono' },      { num: '14', nombre: 'Paloma' },
  { num: '15', nombre: 'Zorro' },     { num: '16', nombre: 'Oso' },
  { num: '17', nombre: 'Pavo' },      { num: '18', nombre: 'Burro' },
  { num: '19', nombre: 'Chivo' },     { num: '20', nombre: 'Cochino' },
  { num: '21', nombre: 'Gallo' },     { num: '22', nombre: 'Camello' },
  { num: '23', nombre: 'Cebra' },     { num: '24', nombre: 'Iguana' },
  { num: '25', nombre: 'Gallina' },   { num: '26', nombre: 'Vaca' },
  { num: '27', nombre: 'Perro' },     { num: '28', nombre: 'Zamuro' },
  { num: '29', nombre: 'Elefante' },  { num: '30', nombre: 'Caimán' },
  { num: '31', nombre: 'Lapa' },      { num: '32', nombre: 'Ardilla' },
  { num: '33', nombre: 'Pez' },       { num: '34', nombre: 'Venado' },
  { num: '35', nombre: 'Jirafa' },    { num: '36', nombre: 'Culebra' },
  { num: '37', nombre: 'Tortuga' },   { num: '38', nombre: 'Búfalo' },
  { num: '39', nombre: 'Lechuza' },   { num: '40', nombre: 'Avispa' },
  { num: '41', nombre: 'Canguro' },   { num: '42', nombre: 'Tucán' },
  { num: '43', nombre: 'Mariposa' },  { num: '44', nombre: 'Chigüire' },
  { num: '45', nombre: 'Garza' },     { num: '46', nombre: 'Puma' },
  { num: '47', nombre: 'Pavoreal' },  { num: '48', nombre: 'Puercoespín' },
  { num: '49', nombre: 'Pereza' },    { num: '50', nombre: 'Canario' },
  { num: '51', nombre: 'Pelícano' },  { num: '52', nombre: 'Pulpo' },
  { num: '53', nombre: 'Caracol' },   { num: '54', nombre: 'Grillo' },
  { num: '55', nombre: 'Oso Hormiguero' }, { num: '56', nombre: 'Tiburón' },
  { num: '57', nombre: 'Pato' },      { num: '58', nombre: 'Hormiga' },
  { num: '59', nombre: 'Pantera' },   { num: '60', nombre: 'Camaleón' },
  { num: '61', nombre: 'Panda' },     { num: '62', nombre: 'Cachicamo' },
  { num: '63', nombre: 'Cangrejo' },  { num: '64', nombre: 'Gavilán' },
  { num: '65', nombre: 'Araña' },     { num: '66', nombre: 'Lobo' },
  { num: '67', nombre: 'Avestruz' },  { num: '68', nombre: 'Jaguar' },
  { num: '69', nombre: 'Conejo' },    { num: '70', nombre: 'Bisonte' },
  { num: '71', nombre: 'Guacamaya' }, { num: '72', nombre: 'Gorila' },
  { num: '73', nombre: 'Hipopótamo' },{ num: '74', nombre: 'Turpial' },
  { num: '75', nombre: 'Bestia Ganadora' },
];

// ── Horarios disponibles ──────────────────────────────────────────────────────
export const HORARIOS = [
  { slug: '10-00-am', label: '10:00 AM', hora: 10, min: 0  },
  { slug: '01-00-pm', label: '01:00 PM', hora: 13, min: 0  },
  { slug: '04-00-pm', label: '04:00 PM', hora: 16, min: 0  },
  { slug: '07-00-pm', label: '07:00 PM', hora: 19, min: 0  },
  { slug: '11-00-pm', label: '11:00 PM', hora: 23, min: 0  },
];

export function horarioAbierto(horario) {
  const now   = new Date();
  const cierre= new Date();
  cierre.setHours(horario.hora, horario.min - 5, 0, 0);
  return now < cierre;
}

export const MONEDAS = ['USD', 'EUR', 'COP', 'VEF'];

// ── Crear ticket ──────────────────────────────────────────────────────────────
export async function crearTicket({ bets, scheduleSlugs, currency, retailer }) {
  const body = {
    product_slug: 'el-arrejuntao',
    currency,
    schedule_slugs: scheduleSlugs,
    retailer: retailer || RETAILER_DEFAULT,
    bets,
  };

  const res = await fetch(`${BASE_URL}/api/v1/tickets/`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Manejo de errores según doc
    if (res.status === 401) throw { code: 401, msg: 'API Key inválida. Contacta al administrador.' };
    if (res.status === 400 && data?.detail?.includes('duplicate')) throw { code: 400, tipo: 'duplicado', msg: 'Ticket duplicado. Se regenerará.' };
    if (res.status === 400 && data?.detail?.includes('schedule')) throw { code: 400, tipo: 'horario', msg: 'El sorteo para ese horario ya cerró.' };
    throw { code: res.status, msg: data?.detail || data?.message || 'Error al crear el ticket.' };
  }

  return data; // { ticket_id, validation_code, serial_number, ... }
}

// ── Pagar ticket ganador ──────────────────────────────────────────────────────
export async function pagarTicket({ ticketNumber, amount, paymentMethod, cashierName }) {
  const res = await fetch(`${BASE_URL}/api/v1/tickets/${ticketNumber}/pay/`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({ amount, payment_method: paymentMethod, cashier_name: cashierName }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { code: res.status, msg: data?.detail || 'Error al procesar el pago.' };
  return data;
}

// ── Obtener resultados (endpoint público, sin API key) ────────────────────────
export async function obtenerResultados() {
  const res = await fetch(`${BASE_URL}/api/v1/results/?product_slug=el-arrejuntao`, {
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => ({ results: [] }));
  return data?.results || data || [];
}
