import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { isValidEmail } from './checkoutValidation'
import AppIcon from '../components/AppIcon'

/** Credenciales ficticias del prototipo académico. Se comparan en memoria y nunca se guardan. */
export const DEMO_ACCOUNT = { email: 'cliente@example.test', password: 'Demo2026', name: 'Cliente de prueba' }

const HELP=[['about','Sobre este prototipo','GraduationCap'],['acc','Declaración de accesibilidad','Accessibility'],['priv','Datos personales y privacidad','ShieldCheck'],['terms','Términos y condiciones','ReceiptText'],['reclamos','Libro de Reclamaciones','Info']]

/** Accesos secundarios del pie de página para móvil y tablet, donde el pie no se muestra. */
function HelpLinks({setM}){
  return <nav className="account-help" aria-label="Ayuda e información">
    <h2 className="login-card__title">Ayuda e información</h2>
    <ul>{HELP.map(([k,label,icon])=><li key={k}><button type="button" onClick={()=>setM({t:'info',k})}><AppIcon name={icon} size={18}/><span>{label}</span><AppIcon name="ChevronRight" size={16}/></button></li>)}</ul>
  </nav>
}

export default function Login(){
  const { user, setUser, go, toast, setM } = useStore()
  const [login, setLogin] = useState({ email: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [profile, setProfile] = useState({ name: '', email: '' })
  const [profileError, setProfileError] = useState('')

  const enter = (account, message) => {
    setUser(account)
    setLogin({ email: '', password: '' })
    toast(message)
    go('home')
  }
  const startDemo = () => enter({ n: DEMO_ACCOUNT.name, e: DEMO_ACCOUNT.email }, '✔ Sesión demostrativa iniciada.')
  const submitLogin = event => {
    event.preventDefault()
    const valid = login.email.trim().toLowerCase() === DEMO_ACCOUNT.email && login.password === DEMO_ACCOUNT.password
    setLogin(current => ({ ...current, password: '' }))
    if (!valid) { setLoginError('Correo o contraseña incorrectos. Usa las credenciales de prueba indicadas.'); return }
    setLoginError('')
    startDemo()
  }
  const submitProfile = event => {
    event.preventDefault()
    if (profile.name.trim().length < 2) { setProfileError('Escribe un nombre ficticio de al menos 2 letras.'); return }
    if (!isValidEmail(profile.email)) { setProfileError('Escribe un correo ficticio válido, por ejemplo nombre@example.test.'); return }
    setProfileError('')
    enter({ n: profile.name.trim(), e: profile.email.trim() }, '✔ Perfil de prueba creado para esta visita.')
    setProfile({ name: '', email: '' })
  }
  const endDemo = () => {
    setUser(null)
    toast('Sesión demostrativa cerrada.', { type: 'info' })
  }

  if (user) return <div className="login-page">
    <h1 className="login-page__title">{`Hola, ${user.n}`}</h1>
    <section className="login-card login-card--session" aria-label="Sesión demostrativa">
      <p className="text-sm text-muted">Estás usando un perfil ficticio durante esta visita. Al recargar, la sesión se cierra.</p>
      <p className="mt-2 font-bold">{user.e}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="ghost min-h-12" onClick={() => setM({ t: 'track' })}>Mis pedidos</button>
        <button type="button" className="ghost min-h-12" onClick={() => go('loy')}>Programa Lealtad</button>
        <button type="button" className="btn min-h-12 inline-flex items-center gap-2" onClick={endDemo}><AppIcon name="LogOut" size={18}/>Cerrar sesión</button>
      </div>
    </section>
    <HelpLinks setM={setM}/>
  </div>

  return <div className="login-page">
    <h1 className="login-page__title">Cuenta demostrativa</h1>
    <p className="login-page__notice"><AppIcon name="GraduationCap" size={20}/><span><b>Prototipo académico.</b> Usa solo datos ficticios. Las contraseñas no se envían ni se guardan.</span></p>
    <div className="login-grid">
      <section className="login-card" aria-labelledby="login-title">
        <h2 id="login-title" className="login-card__title"><AppIcon name="LogIn" size={22}/>Iniciar sesión</h2>
        <div className="login-demo" role="group" aria-label="Credenciales de prueba">
          <p className="font-extrabold">Credenciales de prueba</p>
          <p>Correo: <code>{DEMO_ACCOUNT.email}</code></p>
          <p>Contraseña: <code>{DEMO_ACCOUNT.password}</code></p>
          <button type="button" className="link text-brand mt-1 min-h-11" onClick={() => { setLogin({ email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password }); setLoginError('') }}>Completar con credenciales de prueba</button>
        </div>
        <form className="login-form" onSubmit={submitLogin} noValidate>
          <label htmlFor="login-email">Correo electrónico</label>
          <input id="login-email" className="field" type="email" autoComplete="off" value={login.email} onChange={event => setLogin(current => ({ ...current, email: event.target.value }))} aria-invalid={Boolean(loginError)} aria-describedby="login-error"/>
          <label htmlFor="login-password">Contraseña</label>
          <input id="login-password" className="field" type="password" autoComplete="off" value={login.password} onChange={event => setLogin(current => ({ ...current, password: event.target.value }))} aria-invalid={Boolean(loginError)} aria-describedby="login-error"/>
          <p id="login-error" className="err" role="alert">{loginError}</p>
          <button type="submit" className="btn btn-sun min-h-12">Iniciar sesión</button>
        </form>
        <button type="button" className="ghost mt-3 min-h-12 w-full" onClick={startDemo}>Entrar como cliente de prueba</button>
      </section>
      <section className="login-card" aria-labelledby="profile-title">
        <h2 id="profile-title" className="login-card__title"><AppIcon name="UserPlus" size={22}/>Crear perfil de prueba</h2>
        <p className="text-sm text-muted">Crea un perfil ficticio solo para esta visita. No se solicita contraseña.</p>
        <form className="login-form" onSubmit={submitProfile} noValidate>
          <label htmlFor="profile-name">Nombre</label>
          <input id="profile-name" className="field" autoComplete="off" value={profile.name} onChange={event => setProfile(current => ({ ...current, name: event.target.value }))} placeholder="Nombre de prueba" aria-describedby="profile-error"/>
          <label htmlFor="profile-email">Correo ficticio</label>
          <input id="profile-email" className="field" type="email" autoComplete="off" value={profile.email} onChange={event => setProfile(current => ({ ...current, email: event.target.value }))} placeholder="nombre@example.test" aria-describedby="profile-error"/>
          <p id="profile-error" className="err" role="alert">{profileError}</p>
          <button type="submit" className="btn min-h-12">Crear perfil</button>
        </form>
      </section>
    </div>
    <HelpLinks setM={setM}/>
  </div>
}
