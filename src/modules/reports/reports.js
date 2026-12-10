import { Radio, TrendingUp, Trophy, Megaphone  } from 'lucide-react'
import TikTokResultadosReport from './tiktok-resultados/TikTokResultadosReport'
import BenchmarksReport from './benchmarks/BenchmarksReport'
import CrecimientoRedesReport from './crecimiento/CrecimientoRedesReport'
import LeadsMetaReport from './leads-meta/LeadsMetaReport'

/**
 * REGISTRO DE REPORTES de HauSSuite.
 *
 * Para agregar un reporte nuevo:
 *  1) Crea su carpeta en src/modules/reports/<nombre>/ con un componente que
 *     se encargue de cargar sus datos y mostrarlos (usa <ReportShell> y los
 *     bloques de ./components para mantener el mismo estilo).
 *  2) Impórtalo arriba y suma una entrada acá.
 * El índice de reportes y la ruta (#/reportes/<id>) se generan solos.
 */
export const REPORTS = [
  {
    id: 'pauta-tiktok',
    title: 'Resultados de TikTok',
    description: 'Cómo nos fue cada mes con los videos y lives que impulsamos en TikTok, comparado con el mes anterior.',
    icon: Radio,
    Component: TikTokResultadosReport,
  },
  {
    id: 'benchmarks',
    title: 'Benchmarks',
    description: 'Cómo está Hauscenter frente a los demás retails en seguidores de Facebook, Instagram y TikTok.',
    icon: Trophy,
    Component: BenchmarksReport,
  },
  {
    id: 'crecimiento-redes',
    title: 'Crecimiento de redes',
    description: 'Seguidores, visualizaciones, interacciones y visitas de cada red, comparados con el mes anterior.',
    icon: TrendingUp,
    Component: CrecimientoRedesReport,
  },
  {
    id: 'leads-meta',
    title: 'Leads diarios de Meta Ads',
    description: 'Cuántos leads trajeron los anuncios de Meta cada día, cuánto costó cada uno y qué sucursal rindió mejor.',
    icon: Megaphone,
    Component: LeadsMetaReport,
  },
]
