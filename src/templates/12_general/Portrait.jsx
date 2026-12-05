import { formatMoney } from '../shared';
import PriceTag from '../../components/PriceTagDic';

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Quita el código del nombre (en cualquier posición) y limpia separadores sobrantes
const quitarCodigoDelNombre = (nombre, codigo) => {
  const nombreOriginal = (nombre ?? '').toString().trim();
  const codigoLimpio = (codigo ?? '').toString().trim();

  if (!nombreOriginal || !codigoLimpio) return nombreOriginal;

  // Espacios del código flexibles, resto escapado
  const patronCodigo = codigoLimpio.split(/\s+/).map(escaparRegex).join('\\s+');

  // Prefijo opcional tipo "Cod.", "Código:", "Ref.", "SKU" pegado al código
  const prefijo = '(?:(?:c[oó]d(?:igo)?|ref|sku)\\.?\\s*[:#-]?\\s*)?';

  const regex = new RegExp(
    `(^|[^\\p{L}\\d])${prefijo}${patronCodigo}(?![\\p{L}\\d])`,
    'giu'
  );

  const resultado = nombreOriginal
    .replace(regex, '$1')
    .replace(/\(\s*\)|\[\s*\]/g, '') // paréntesis/corchetes vacíos
    .replace(/\s{2,}/g, ' ') // espacios dobles
    .replace(/^[\s\-–—|:,;/]+|[\s\-–—|:,;/]+$/g, '') // separadores en los extremos
    .replace(/\s+([,;:])/g, '$1') // espacio antes de signos
    .trim();

  return resultado || nombreOriginal;
};

// Devuelve true solo si existe un "precio antes" válido (> 0)
const tienePrecioAntes = (valor) => {
  if (valor === null || valor === undefined || valor === '') return false;
  const numero = Number(String(valor).replace(/[^\d.]/g, ''));
  return Number.isFinite(numero) && numero > 0;
};

// ───────── Formateo de nombre para mostrar ─────────

// Marcas abreviadas -> nombre completo (agrega las que necesites)
const MARCAS = {
  WH: 'WESTINGHOUSE',
  SG: 'SAMSUNG',
  EL: 'ELECTROLUX',
  AM: 'AIR MONSTER',
  SY: 'SONY',
  KA: 'KARCHER',
  // LG: 'LG', SAM: 'SAMSUNG', PHI: 'PHILIPS', ...
};

// Abreviaturas de categoría / palabras sueltas
const ABREVIATURAS = {
  JGO: 'JUEGO',
  ALUM: 'ALUMINIO',
  // CAF: 'CAFETERA', LAV: 'LAVADORA', TV: 'TELEVISOR', ...
};

// Frases que se corrigen después de expandir
const FRASES = [[/\bUTENSILIOS COCINA\b/g, 'UTENSILIOS DE COCINA']];

// Códigos de modelo tipo WCCS000906AMBB, WCFP-85030MBB, WCKG0084BK
const esCodigoModelo = (t) => /^[A-Z]{2,6}-?\d{2,}[A-Z0-9-]*\+?$/i.test(t);

// Especificaciones técnicas tipo O28*,C20*,S24/28 | L12/14 | S20*/24*
const esEspecificacion = (t) =>
  t.includes('*') || /^[OCSL]{1,2}\d{2}(\/\d{2})?[,]?$/i.test(t);

const COLORES = {
  NEGRO: 'NEGRO',
  GREY: 'GRIS',
  GRIS: 'GRIS',
  SILVER: 'PLATA',
  PLATA: 'PLATA',
  AZUL: 'AZUL',
  OCEAN: 'OCEAN',
  STARRY: 'STARRY',
  MIDNIGHT: 'MIDNIGHT',
  ALPS: 'ALPS',
  SHADOW: 'SHADOW',
  CLOUDLINE: 'CLOUDLINE',
  POLARIS: 'POLARIS',
  VERDE: 'VERDE',
  VIOLETA: 'VIOLETA',
  QUIET: 'QUIET',
  FOREST: 'FOREST',
  SUNRISE: 'SUNRISE',
  CELESTE: 'CELESTE',
  SUNLIKE: 'SUNLIKE',
  CAFE: 'CAFÉ',
  CAFÉ: 'CAFÉ',
  BLANCO: 'BLANCO',
  ROJO: 'ROJO',
  BEIGE: 'BEIGE',
  DORADO: 'DORADO',
  MARRON: 'MARRÓN',
  MARRÓN: 'MARRÓN',
};

const expandirToken = (token) => {
  const key = token.toUpperCase();
  if (MARCAS[key]) return MARCAS[key];
  if (ABREVIATURAS[key]) return ABREVIATURAS[key];

  const m = key.match(/^([CSP])\/(.+)$/);
  if (m) {
    const [, prefijo, resto] = m;
    if (prefijo === 'C' && COLORES[resto]) {
      return `COLOR ${COLORES[resto]}`;
    }
    const prep = { C: 'CON', S: 'SIN', P: 'PARA' }[prefijo];
    return `${prep} ${resto}`;
  }

  return token;
};

const formatearNombreProducto = (nombre) => {
  const base = (nombre ?? '').toString().trim();
  if (!base) return base;

  let tokens = base
    .split(/\s+/)
    .filter((t) => !esCodigoModelo(t) && !esEspecificacion(t))
    .map(expandirToken);

  // "JUEGO OLLAS" -> "JUEGO DE OLLAS" (si aún no trae "DE")
  const idx = tokens.findIndex((t) => t.toUpperCase() === 'JUEGO');
  if (idx !== -1 && tokens[idx + 1] && tokens[idx + 1].toUpperCase() !== 'DE') {
    tokens.splice(idx + 1, 0, 'DE');
  }

  let resultado = tokens.join(' ');
  FRASES.forEach(([regex, reemplazo]) => {
    resultado = resultado.replace(regex, reemplazo);
  });

  resultado = resultado 
    .replace(/\s{2,}/g, ' ')
    .trim();

  return resultado || base; // si todo falla, devuelve el original
};

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');

const getTextWidth = (text, fontSize, fontWeight = 700) => {
  ctx.font = `${fontWeight} ${fontSize}px Outfit, sans-serif`;
  return ctx.measureText(text).width;
};

// Reduce el tamaño hasta que el texto quepa
const fitFontSize = (text, startSize, maxWidth, minSize = 10) => {
  let size = startSize;
  while (size > minSize && getTextWidth(text, size) > maxWidth) {
    size -= 1;
  }
  return size;
};

// Devuelve la línea y cuántas palabras consumió (mínimo 1)
const buildLine = (words, maxWidth, fontSize) => {
  if (!words.length) return { line: '', count: 0 };

  let line = words[0];
  let count = 1;

  for (let i = 1; i < words.length; i++) {
    const candidate = `${line} ${words[i]}`;
    if (getTextWidth(candidate, fontSize) <= maxWidth) {
      line = candidate;
      count++;
    } else {
      break;
    }
  }

  return { line, count };
};

const renderTextoSoloSiEsLargo = (texto) => {
  if (!texto) return null;

  const MAX_WIDTH = 444;
  const limpio = texto.trim();

  if (getTextWidth(limpio, 70) <= MAX_WIDTH) {
    return (
      <span
        style={{
          fontSize: '70px',
          lineHeight: 1,
          display: 'block',
          whiteSpace: 'nowrap',
        }}
      >
        {limpio}
      </span>
    );
  }

  let palabras = limpio.split(/\s+/);

  // Línea 1: si la primera palabra no cabe a 70px, se reduce la fuente
  const size1 = fitFontSize(palabras[0], 70, MAX_WIDTH);
  const l1 = buildLine(palabras, MAX_WIDTH, size1);
  palabras = palabras.slice(l1.count);

  // Línea 2
  const size2 = palabras.length ? fitFontSize(palabras[0], 35, MAX_WIDTH) : 35;
  const l2 = buildLine(palabras, MAX_WIDTH, size2);
  palabras = palabras.slice(l2.count);

  // Línea 3: lo que sobre
  const linea3 = palabras.join(' ');

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      {l1.line && (
        <span
          style={{
            fontSize: `${size1}px`,
            lineHeight: 1,
            whiteSpace: 'nowrap',
          }}
        >
          {l1.line}
        </span>
      )}
      {l2.line && (
        <span
          style={{
            fontSize: `${size2}px`,
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
          }}
        >
          {l2.line}
        </span>
      )}
      {linea3 && (
        <span
          style={{
            fontSize: '17.5px',
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {linea3}
        </span>
      )}
    </div>
  );
};

// ───────── REGALOS PARA REFRIGERADORES ─────────

// Nombres sin código de modelo: quitarCodigoDelNombre() elimina ese código
// antes de ejecutar la detección del regalo.
const REFRIGERADORES_CON_MICROONDAS = [
  'REFRIGERADOR SG 457LT RT48A6640B1/ZS C/DISP NO FROST NEGRO',
  'REFRIGERADOR TCL 425LT P425TMG C/DISP NO FROST SILVER',
  'REFRIGERADOR TCL 557LT C575SBIMG C/DISP NO FROST SILVER',
  'REFRIGERADOR LG GS-51MPD 509 LTS C/NEGRO',
  'REFRIGERADOR TCL 470LT P470CDG DOBLE CUERPO NO FROST',
  'REFRIGERADOR HOVA 400LT HVD-420NF NX NO FROST BLACK INOX',
  'REFRIGERADOR TCL 420LT P420BFS INOX MODELO EUROPEO',
  'REFRIGERADOR EL 590LT IM8B FROST INVERTER NEGRO',
  'REFRIGERADOR SG 560LT C/DISP 2 PUERTAS RS57DG4100B4ZS',
  'REFRIGERADOR SG RS-58T5561B1/ZS 585 LTS',
];

const normalizarNombre = (nombre) =>
  (nombre ?? '')
    .toString()
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');

const obtenerRegaloRefrigerador = (nombre) => {
  const nombreLimpio = normalizarNombre(nombre);

  if (!nombreLimpio.startsWith('REFRIGERADOR')) {
    return null;
  }

  const tieneMicroondas = REFRIGERADORES_CON_MICROONDAS.some(
    (modelo) => normalizarNombre(modelo) === nombreLimpio
  );

  if (tieneMicroondas) {
    return {
      tipo: 'microondas',
      imagen: '/templates/12_general/microondas.png',
      mensaje: '¡Incluye un microondas digital Westinghouse de 20 L!',
    };
  }

  return {
    tipo: 'soporte',
    imagen: '/templates/12_general/soporte.png',
    mensaje: 'Incluye un organizador magnético de regalo ',
  };
};

// ───────── REGALOS PARA LAVADORAS ─────────

const LAVADORA_SIN_PLANCHA = 
  'LAVADORA TCL 9KG F709TLG C/S BLANCO';

const obtenerRegaloLavadora = (nombre) => {
  const nombreLimpio = normalizarNombre(nombre);

  if (!nombreLimpio.startsWith('LAVADORA')) {
    return null;
  }

  // Excepción: lavadora TCL 9KG F709TLG
  if (
    nombreLimpio.includes('LAVADORA TCL 9KG') &&
    nombreLimpio.includes('C/S BLANCO')
  ) {
    return null;
  }

  return {
    tipo: 'plancha',
    imagen: '/templates/12_general/plancha.png',
    mensaje: '¡Plancha Westinghouse de regalo! En lavadoras de 12 kg o más.',
  };
};

const PRODUCTOS_SIN_MENSAJE = [
  'PARLANTE JBL FLIP 7 C/AZUL',
];

const obtenerTextoRegalo = (codigo, nombre) => {
  const codigoLimpio = codigo?.trim().toUpperCase() || '';
  const nombreLimpio = nombre?.trim().toUpperCase() || '';

  // Excluir productos específicos
  if (
    PRODUCTOS_SIN_MENSAJE.some(
      (prod) => normalizarNombre(prod) === nombreLimpio
    )
  ) {
    return null;
  }

  //BARRA DE SONIDO || POLTRONA 
  if (nombreLimpio.startsWith('POLTRONA ') || nombreLimpio.startsWith('BARRA DE SONIDO')) {
    return '¡PRECIO ESPECIAL EXCLUSIVO POR LA COMPRA DE TU TV!';
  } 

  //CAJA CHINA || PARRILLA
  if (nombreLimpio.startsWith('CAJA CHINA') || nombreLimpio.startsWith('PARRILLA')) {
    return '¡CHURRASQUERIA HASTA EL 30% DE DESCUENTO!';
  }

  //MICROFONO
  if (nombreLimpio.startsWith('MICROFONO')) {
    return '¡Precio especial al comprar un equipo de sonido que supere los Bs 3.000!';
  }

  //EQUIPO DE SONIDO || EQUIPOS DE SONIDO || PARLANTE
  if (nombreLimpio.startsWith('EQUIPO DE SONIDO') || nombreLimpio.startsWith('EQUIPOS DE SONIDO') || nombreLimpio.startsWith('PARLANTE') || nombreLimpio.startsWith('EQUIPO SONY')) {
    return '¡Llévate un micrófono a precio especial con la compra de tu equipo de sonido!';
  }

  //COLCHON
  if (nombreLimpio.startsWith('COLCHON')) {
    return 'Compra tu colchón y llévate tu somier y/o respaldar a un precio especial';
  } 

  //RESPALDAR
  if (nombreLimpio.startsWith('RESPALDAR')) {
    return 'Descuento válido solo por la compra de tu colchón';
  }

  // REFRIGERADORES CON REGALO
  if (nombreLimpio.startsWith('REFRIGERADOR')) {
    const regalo = obtenerRegaloRefrigerador(nombreLimpio);
    return regalo?.mensaje || null;
  }

  //BICICLETA 
  if (nombreLimpio.startsWith('BICICLETA')) {
    return 'Bicicletas hasta el 30% de descuento';
  }

  //SOMIER
  if (nombreLimpio.startsWith('SOMIER')) {
    return 'Descuento válido solo por la compra de tu colchón';
  }

  //TELEVISOR
  if (nombreLimpio.startsWith('TELEVISORs')) {
    return 'Compra tu TV y llévate un sofá o barra de sonido a precio especial';
  } 

  //COMPUTADORA 
  if (nombreLimpio.startsWith('COMPUTADORA')) {
    return 'Por la compra de tu computadora llévate una funda y un audifono de regalo';
  }

  //COCINA
  if (nombreLimpio.startsWith('COCINA')) {
    return 'Por la compra de tu cocina llévate una bandeja de regalo';
  }

  //JEEP || CUADRATRAC || MERCEDES
  if (nombreLimpio.startsWith('JEEP') || nombreLimpio.startsWith('CUADRATRAC') || nombreLimpio.startsWith('MERCEDES')) {
    return 'Autos a batería con 50% de descuento';
  }

  //PICINA
  if (nombreLimpio.startsWith('ALETAS') || nombreLimpio.startsWith('CESTO INFLABLE') || nombreLimpio.startsWith('FLOTADOR') || nombreLimpio.startsWith('GAFAS') || nombreLimpio.startsWith('GORRO') || nombreLimpio.startsWith('MASCARA') || nombreLimpio.startsWith('MUÑECO INFLABLE') || nombreLimpio.startsWith('PISCINA INFLABLE') || nombreLimpio.startsWith('CENTRO DE JUEGO')) {
    return '30% OFF EN ARTICULOS PARA PISCINA';
  }

  // LAVADORAS CON PLANCHA DE REGALO
  if (nombreLimpio.startsWith('LAVADORA')) {
    const regalo = obtenerRegaloLavadora(nombre);
    return regalo?.mensaje || null;
  }

  //CAFETERA
  if (nombreLimpio.startsWith('CAFETERA')) {
    return '¡Por la compra de tu cafetera llévate una taza de regalo!';
  } 

  // OTROS PRODUCTOS
  return null;
};

export default function Portrait({ product, image }) {
  const codigo = product?.codigoMostrar?.toString().trim() || '';
  const nombreSinCodigo = quitarCodigoDelNombre(product?.nombre, codigo); // para lógica (regalos)
  const nombreFormateado = formatearNombreProducto(nombreSinCodigo); // para mostrar
  const textoRegalo = obtenerTextoRegalo(codigo, nombreSinCodigo);
  const regaloRefrigerador = obtenerRegaloRefrigerador(nombreSinCodigo);
  const regaloLavadora = obtenerRegaloLavadora(nombreSinCodigo);

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        position: 'relative',
        overflow: 'hidden',
        fontFamily: "'Outfit', sans-serif",
      }}
    >
      <img
        src="/templates/12_general/instagram.png"
        alt=""
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
        }}
      />

      {image && (
        <img
          src={image}
          alt={nombreFormateado}
          style={{
            position: 'absolute',
            left: 500,
            top: 280,
            width: 550,
            height: 870, 
            objectFit: 'contain',
          }}
        />
      )}

      {/* Regalo dinámico para refrigeradores: soporte o microondas */}
      {regaloRefrigerador && (
        <div
          style={{
            position: 'absolute',
            left: 450,
            top: 1050,
            width: 350,
            height: 180,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 4,
            zIndex: 2,
          }}
        >
          {/* Distintivo visible sobre el fondo azul */}
          <div
            style={{
              padding: '6px 24px',
              borderRadius: 30,
              backgroundColor: '#F3E4CD',
              color: '#123B64',
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 2,
              lineHeight: 1,
            }}
          >
            REGALO
          </div>

          <img
            src={regaloRefrigerador.imagen}
            alt={`${regaloRefrigerador.tipo} de regalo`}
            style={{
              width: '100%',
              height: 150,
              objectFit: 'contain',
            }}
          />
        </div>
      )}

      {/* Regalo dinámico para lavadoras: plancha */}
      {regaloLavadora && (
        <div
          style={{
            position: 'absolute',
            left: 410,
            top: 1000,
            width: 350,
            height: 180,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 4,
            zIndex: 2,
          }}
        >
          <div
            style={{
              padding: '6px 24px',
              borderRadius: 30,
              backgroundColor: '#F3E4CD',
              color: '#123B64',
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 2,
              lineHeight: 1,
            }}
          >
            REGALO
          </div>

          <img
            src={regaloLavadora.imagen}
            alt={`${regaloLavadora.tipo} de regalo`}
            style={{
              width: '100%',
              height: 150,
              objectFit: 'contain',
            }}
          />
        </div>
      )}

      {/* Descripción del producto */}
      <div
        style={{
          position: 'absolute',
          left: 50,
          top: 480,
          width: 444,
          height: 220,
          fontSize: 70,
          fontWeight: 700,
          color: '#F3E4CD',
          lineHeight: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {renderTextoSoloSiEsLargo(nombreFormateado)}
      </div>

      {/* Codigo opcional del producto, si no hay codigo no mostrar el div */}
      {product?.codigoMostrar && (
        <div
          style={{
            position: 'absolute',
            left: 50,
            top: 750,
            maxWidth: 444,
            height: 50,
            fontSize: 30,
            fontWeight: 400,
            border: '3px solid #F3E4CD',
            borderRadius: 50,
            color: '#F3E4CD',

            // Agrega espacio interno a los lados (ej. 20px izquierda y derecha)
            padding: '0 20px',
            // Evita que el padding haga que el div mida más de 444px de ancho
            boxSizing: 'border-box',

            // 1. Centrado vertical y horizontal perfecto
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',

            // 2. Forzar una sola línea
            whiteSpace: 'nowrap',

            // 3. Ocultar el texto que se sale del div
            overflow: 'hidden',
            textOverflow: 'ellipsis' /* Agrega "..." al final si se corta */,
          }}
        >
          {product.codigoMostrar}
        </div>
      )}

      <PriceTag
        before={product?.precioAntes}
        price={product?.precio}
        installments={product?.cuotas}
        width={400}
        style={{
          position: 'absolute',
          left: 50,
          top: 850,
        }}
      />

      {/* Tag de promoción dinamizado por codigoMostrar */}
      {obtenerTextoRegalo(product?.codigoMostrar, product?.nombre) && (
        <div
          style={{
            position: 'absolute',
            left: 250,
            top: 1250,
            width: 900,
            fontSize: 20,
            fontWeight: 700,
            color: '#F3E4CD',
            lineHeight: 1.2,
          }}
        >
          <span>
            {textoRegalo}
          </span>
        </div>
      )}

      {/* Tag pequeño fijo */}
      <div
        style={{
          position: 'absolute',
          left: 250,
          top: 1280,
          width: 500,
          fontSize: 18,
          fontWeight: 400,
          color: '#F3E4CD',
          lineHeight: 1,
        }}
      >
        *Precio sujeto a variación
      </div>

    </div>
  );
}
