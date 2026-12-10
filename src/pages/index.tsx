import { Seo } from '@/components/Seo'
import { seo } from '@/seo'
import { ArrowDownRight, ArrowRight, CalendarDays, MapPin, Plus, Radio } from 'lucide-react'
import './landing.css'

const features = [
  { title: 'Buscar partido', text: 'Busca partidos reales por fecha, zona, modalidad y nivel.', to: '/games', Icon: Radio },
  { title: 'Explorar pistas', text: 'Encuentra pistas de tenis por toda España, con búsquedas rápidas por ciudad.', to: '/courts', Icon: MapPin },
  { title: 'Organiza un partido', text: 'Invita a tus amigos, confirma la asistencia y añade los partidos a tu calendario.', to: '/rallies?create=1', Icon: CalendarDays },
]

export default function Home() {
  return (
    <main className="tennis-landing" data-testid="static-landing">
      <Seo {...seo} path="/" />
      <a className="tennis-skip" href="#tennis-heading">Saltar al contenido</a>
      <header className="tennis-frame tennis-header">
        <a href="/" className="tennis-wordmark" aria-label="Inicio de RallyCircle España">
          <span className="tennis-mark" aria-hidden="true" /> RallyCircle España
        </a>
        <nav aria-label="Navegación pública">
          <a href="#how-it-works" className="tennis-nav-guide">Cómo funciona</a>
          <a href="/dashboard" className="tennis-account">Mi panel <ArrowDownRight size={16} absoluteStrokeWidth aria-hidden /></a>
        </nav>
      </header>

      <section className="tennis-frame tennis-hero" aria-labelledby="tennis-heading">
        <div className="tennis-intro">
          <p className="tennis-eyebrow">Tu próximo partido empieza aquí</p>
          <h1 id="tennis-heading" tabIndex={-1}>Encuentra jugadores.<br /><span>Juega al tenis.</span></h1>
          <p>Encuentra una pista en tu ciudad, invita a otros tenistas y lleva el marcador en directo.</p>
          <div className="tennis-actions">
            <a className="tennis-primary" href="/games">Buscar partido <ArrowRight size={19} absoluteStrokeWidth aria-hidden /></a>
            <a className="tennis-secondary" href="/rallies?create=1"><Plus size={18} absoluteStrokeWidth aria-hidden /> Crear partido</a>
            <a className="tennis-secondary" href="/courts"><MapPin size={18} absoluteStrokeWidth aria-hidden /> Explorar pistas</a>
          </div>
        </div>
        <div className="tennis-art">
          <img
            src="/images/rallycircle-court-800.webp"
            srcSet="/images/rallycircle-court-480.webp 480w, /images/rallycircle-court-800.webp 800w, /images/rallycircle-court-1120.webp 1120w"
            sizes="(max-width: 760px) calc(100vw - 2rem), (max-width: 1392px) 47vw, 660px"
            width={800}
            height={533}
            alt=""
            fetchPriority="high"
          />
        </div>
      </section>

      <section id="how-it-works" className="tennis-frame tennis-features" aria-labelledby="tennis-features-heading">
        <h2 id="tennis-features-heading">Del grupo de chat a la pista.</h2>
        <ul>
          {features.map(({ title, text, to, Icon }) => (
            <li key={title}>
              <a href={to}><Icon size={21} absoluteStrokeWidth aria-hidden /><h3>{title}</h3><p>{text}</p><ArrowRight className="tennis-feature-arrow" size={20} absoluteStrokeWidth aria-hidden /></a>
            </li>
          ))}
        </ul>
      </section>

      <section className="tennis-frame tennis-matchday" aria-labelledby="tennis-matchday-heading">
        <div>
          <h2 id="tennis-matchday-heading">Disfruta del partido.</h2>
          <p>Lleva el marcador de individuales o dobles. Al terminar, los jugadores registrados pueden confirmar o impugnar el resultado.</p>
        </div>
        <a className="tennis-secondary" href="/dashboard">Abrir mi panel <ArrowRight size={18} absoluteStrokeWidth aria-hidden /></a>
      </section>
      <footer className="tennis-frame tennis-footer">
        <a href="/" className="tennis-wordmark">RallyCircle España</a>
        <a href="#how-it-works">Cómo funciona</a>
        <a href="/privacy">Privacidad y ayuda</a>
      </footer>
    </main>
  )
}
