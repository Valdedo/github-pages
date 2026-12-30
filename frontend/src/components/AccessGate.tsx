import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { accesoEstado, accesoEntrar, accesoConfigurar, accesoMiCodigo, describeApiError } from '../api/client';
import { CodigoInput } from './CodigoInput';
import { getToken, getRol, getPersona, setSesion, cerrarSesion, type Rol } from '../auth';
import { aplicarDiseno } from '../lib/diseno';
import { setReparto } from '../reparto';
import { guardarLanzamiento } from '../lib/version27';
import { Logo } from './Logo';
import { PegatinaDefs, CamionPegatina } from './Pegatinas';

type Fase = 'cargando' | 'crear' | 'entrar' | 'propio' | 'dentro' | 'sin-conexion';

/**
 * Pide el código de acceso antes de mostrar la app.
 * - Sin códigos creados: la primera persona que entra los crea (tienda y reparto).
 * - Con el código de reparto, el dispositivo queda en la vista de Melchor.
 */
export function AccessGate({ children }: { children: ReactNode }) {
  const [fase, setFase] = useState<Fase>('cargando');
  const [codigo, setCodigo] = useState('');
  const [entrada, setEntrada] = useState(''); // el código con el que se acaba de entrar (para poner el propio)
  const [tienda, setTienda] = useState('');
  const [reparto, setRepartoCod] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const comprobar = () => {
    setFase('cargando');
    accesoEstado()
      .then(({ data }) => {
        if (!data.configurado) setFase('crear');
        else if (data.rol && getToken()) {
          setSesion(getToken(), data.rol, data.persona);
          guardarLanzamiento(data.v27);
          aplicarDiseno();
          if (data.rol === 'reparto') setReparto(true);
          setFase('dentro');
        } else { cerrarSesion(); setFase('entrar'); }
      })
      .catch(err => {
        // Sin cobertura pero con sesión guardada: se entra igual (en el reparto se firma sin señal)
        const rol = getRol();
        if (!(err as { response?: unknown })?.response && getToken() && rol) {
          if (rol === 'reparto') setReparto(true);
          setSesion(getToken(), rol, getPersona() || null);
          aplicarDiseno();
          setFase('dentro');
        } else setFase('sin-conexion');
      });
  };

  // Si ya se había entrado con otro código en esta misma página, se recarga: cada uno tiene sus datos y sus pantallas
  const quien = useRef<string | null>(null);
  useEffect(() => {
    if (fase !== 'dentro') return;
    const yo = getPersona();
    if (quien.current !== null && quien.current !== yo) window.location.replace('/');
    quien.current = yo;
  }, [fase]);

  useEffect(() => {
    comprobar();
    const salir = () => { setCodigo(''); setFase('entrar'); };
    window.addEventListener('cf-sin-sesion', salir);
    return () => window.removeEventListener('cf-sin-sesion', salir);
  }, []);

  const entrarCon = (token: string, rol: Rol, persona?: string | null) => {
    setSesion(token, rol, persona);
    aplicarDiseno();
    setReparto(rol === 'reparto');
    if (rol === 'reparto') window.history.replaceState(null, '', '/reparto');
    setFase('dentro');
  };

  const onEntrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    setEnviando(true); setError(null);
    try {
      const { data } = await accesoEntrar(codigo.trim());
      guardarLanzamiento(data.v27);
      entrarCon(data.token, data.rol, data.persona);
      // Primera vez con el código que le dieron: se le ofrece poner el suyo
      if (!data.codigo_propio && data.persona !== 'tienda') { setEntrada(codigo.trim()); setCodigo(''); setFase('propio'); }
    } catch (err) {
      setError(describeApiError(err)); setCodigo('');
    } finally { setEnviando(false); }
  };

  const onPropio = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true); setError(null);
    try {
      const { data } = await accesoMiCodigo(entrada, codigo);
      setSesion(data.token, data.rol, data.persona);
      aplicarDiseno();
      setCodigo(''); setEntrada(''); setFase('dentro');
    } catch (err) {
      setError(describeApiError(err));
    } finally { setEnviando(false); }
  };

  const onCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true); setError(null);
    try {
      const { data } = await accesoConfigurar(tienda.trim(), reparto.trim());
      entrarCon(data.token, data.rol, data.persona);
    } catch (err) {
      setError(describeApiError(err));
    } finally { setEnviando(false); }
  };

  if (fase === 'dentro') return <><PegatinaDefs />{children}</>;
  // Mientras comprueba la sesión: el mismo logo pegatina que se ve al cargar la app
  if (fase === 'cargando') return <img className="cf-cargando-logo" src="/brand/logo-pegatina.png" alt="Casa Fonso" />;

  return (
    <div className="acceso">
      <div className="acceso-caja">
        <PegatinaDefs />
        {fase === 'sin-conexion' ? (
          <div className="peg-sinred">
            <CamionPegatina modo="pinchado" ancho={250} />
            <h1>Sin cobertura</h1>
            <p className="acceso-txt">No llego al servidor. Comprueba que tienes internet y vuelve a probar.</p>
            <button className="btn btn-primary btn-lg" onClick={comprobar}>Volver a probar</button>
          </div>
        ) : <Logo size={44} />}

        {fase === 'entrar' && (
          <form onSubmit={onEntrar} className="acceso-form">
            <h1><Lock size={26} style={{ verticalAlign: -3 }} /> Código de acceso</h1>
            <p className="acceso-txt">Escribe tu código. Este dispositivo lo recordará.</p>
            <CodigoInput value={codigo} onChange={setCodigo} autoFocus label="Código de acceso" />
            {error && <p className="acceso-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg" disabled={enviando || !codigo.trim()}>
              {enviando ? 'Comprobando…' : 'Entrar'}
            </button>
            <p className="acceso-txt acceso-ayuda">Si no sabes tu código, pídeselo a Andrés.</p>
          </form>
        )}

        {fase === 'propio' && (
          <form onSubmit={onPropio} className="acceso-form">
            <h1>Pon tu propio código</h1>
            <p className="acceso-txt">Si quieres, cambia el código que te dieron por uno tuyo de 6 a 8 números, fácil de recordar. Solo lo sabrás tú.</p>
            <CodigoInput value={codigo} onChange={v => setCodigo(v.replace(/\D/g, '').slice(0, 8))} autoFocus nuevo numerico label="Tu código nuevo" />
            {error && <p className="acceso-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg" disabled={enviando || codigo.length < 6}>
              {enviando ? 'Guardando…' : 'Guardar mi código'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => { setError(null); setCodigo(''); setFase('dentro'); }}>Ahora no, seguir con el que tengo</button>
          </form>
        )}

        {fase === 'crear' && (
          <form onSubmit={onCrear} className="acceso-form">
            <h1>Crea los códigos de acceso</h1>
            <p className="acceso-txt">Solo se hace una vez. Después, cada ordenador o móvil pedirá su código la primera vez que se abra la app.</p>
            <label className="form-label">Código de la tienda <small>(Patricia, Oscar, Andrés)</small>
              <input className="form-input acceso-codigo" type="text" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoFocus
                value={tienda} onChange={e => setTienda(e.target.value)} />
            </label>
            <label className="form-label">Código de reparto <small>(Melchor: solo ve los albaranes para firmar)</small>
              <input className="form-input acceso-codigo" type="text" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                value={reparto} onChange={e => setRepartoCod(e.target.value)} />
            </label>
            <p className="acceso-txt" style={{ fontSize: 14 }}>Mínimo 6 números o letras. Apúntalos en un sitio seguro.</p>
            {error && <p className="acceso-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg" disabled={enviando || tienda.trim().length < 6}>
              {enviando ? 'Guardando…' : 'Guardar códigos y entrar'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
