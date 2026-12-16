import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ClipboardList, PackageCheck, Sprout } from 'lucide-react';
import { Ilustracion } from './Pegatinas';

/**
 * Aviso de novedades: sale una sola vez en cada dispositivo al abrir la app.
 * Para avisar de otras novedades, cambiar VERSION y la lista.
 */
const VERSION = '2026-12-16';
const CLAVE = 'cfNovedadesVistas';

const COSAS: { icono: typeof Sprout; titulo: string; texto: string; ir?: string; boton?: string }[] = [
  { icono: Sprout, titulo: 'Apuntar lo que encarga cada cliente',
    texto: 'En Pedidos, pestaña «Patatas de siembra». Pones el cliente y los sacos de cada variedad.' },
  { icono: ClipboardList, titulo: 'Lo que hay que pedir se suma solo',
    texto: 'Ves los sacos de cada variedad y copias la lista para mandársela al proveedor.' },
  { icono: PackageCheck, titulo: 'Cuando vienen a por ellas',
    texto: 'Busca al cliente y toca «Se las lleva». Puedes marcar si paga o si queda sin pagar. El cobro se sigue haciendo en TreyFACT.' },
];

export const hayNovedades = () => { try { return localStorage.getItem(CLAVE) !== VERSION; } catch { return false; } };

export function Novedades({ onCerrar }: { onCerrar: () => void }) {
  const navigate = useNavigate();
  const [saliendo, setSaliendo] = useState(false);
  const cerrar = (ir?: string) => {
    try { localStorage.setItem(CLAVE, VERSION); } catch { /* nada */ }
    setSaliendo(true);
    if (ir) navigate(ir);
    setTimeout(onCerrar, 180);
  };
  return (
    <div className={`modal-overlay novedades-fondo${saliendo ? ' fuera' : ''}`} onClick={() => cerrar()}>
      <div className="modal novedades" role="dialog" aria-labelledby="novedades-titulo" onClick={e => e.stopPropagation()}>
        <div className="novedades-cab">
          <Ilustracion dibujo="patatas" tam={92} />
          <div>
            <h2 id="novedades-titulo">Novedades en la app</h2>
            <p>Las patatas de siembra ya se apuntan aquí.</p>
          </div>
        </div>
        <ul className="novedades-lista">
          {COSAS.map(({ icono: Icono, titulo, texto, ir, boton }) => (
            <li key={titulo}>
              <span className="novedades-icono"><Icono size={20} /></span>
              <span>
                <b>{titulo}</b>
                <span>{texto}</span>
                {ir && <button className="turnos-link" onClick={() => cerrar(ir)}>{boton}</button>}
              </span>
            </li>
          ))}
        </ul>
        <div className="novedades-pie">
          <button className="btn btn-ghost" onClick={() => cerrar()}>Ahora no</button>
          <button className="btn btn-primary btn-lg" onClick={() => cerrar('/pedidos/patatas')} autoFocus>
            Ver las patatas <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
