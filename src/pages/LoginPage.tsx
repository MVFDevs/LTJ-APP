import {
  ArrowRight,
  CheckCircle,
  Desktop,
  DeviceMobile,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  LockKey,
} from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { InstallAppButton } from '@/components/InstallAppButton'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Field } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/lib/use-auth'

const benefits = [
  'Reports en terreno, sin planillas',
  'HES, plazos y pagos parciales',
  'EDP en PDF listo para enviar',
]

function mapAuthError(message: string) {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (lower.includes('email not confirmed')) return 'Debes confirmar tu correo antes de ingresar.'
  if (lower.includes('invalid api key')) return 'La publishable key de Supabase no es válida.'
  if (lower.includes('too many requests')) return 'Demasiados intentos. Espera un momento.'
  return message
}

export function LoginPage() {
  const navigate = useNavigate()
  const { signIn, configured } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!configured) {
      setError('Falta configurar Supabase en .env.local.')
      return
    }

    setError(null)
    setSubmitting(true)

    const result = await signIn(email.trim(), password)

    if (result.error) {
      setError(mapAuthError(result.error))
      setSubmitting(false)
      return
    }

    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-line bg-surface/40 p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative">
          <img
            src="/brand/logo-edp.png"
            alt="León Tribu Judá"
            width={96}
            height={96}
            className="h-24 w-24 rounded-2xl"
          />
          <p className="mt-8 text-[11px] font-medium tracking-[0.18em] text-gold uppercase">
            León Tribu Juda
          </p>
          <h1 className="mt-3 max-w-md text-4xl font-medium tracking-tight text-ink">
            El cierre de mes, sin perseguir planillas.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-ink-secondary">
            Registra los viajes en terreno, controla la HES y los plazos de pago, y emite el
            Estado de Pago en PDF desde el mismo lugar.
          </p>
        </div>

        <div className="relative space-y-3">
          {benefits.map((benefit) => (
            <div key={benefit} className="flex items-center gap-3 text-sm text-ink-secondary">
              <CheckCircle size={18} weight="fill" className="text-gold" />
              {benefit}
            </div>
          ))}
          <div className="flex flex-wrap gap-2 pt-4">
            <Chip tone="gold" icon={<DeviceMobile size={13} />}>
              Android
            </Chip>
            <Chip tone="gold" icon={<Desktop size={13} />}>
              Desktop
            </Chip>
            <Chip tone="neutral">PWA instalable</Chip>
          </div>
        </div>
      </section>

      <section className="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo size={40} />
            <div>
              <p className="text-sm font-medium tracking-[0.12em] text-ink uppercase">LTJ APP</p>
              <p className="text-[11px] text-ink-muted">León Tribu Juda</p>
            </div>
          </div>

          <Card className="p-6 sm:p-8">
            <p className="text-[11px] font-medium tracking-[0.14em] text-gold uppercase">
              Acceso socios y administración
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-ink">
              Ingresar a LTJ APP
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Usa tu correo y contraseña para continuar.
            </p>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Field
                id="email"
                label="Correo"
                type="email"
                autoComplete="username"
                placeholder="tucorreo@leontribujuda.cl"
                leading={<EnvelopeSimple size={18} />}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={submitting}
                required
              />
              <Field
                id="password"
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                leading={<LockKey size={18} />}
                trailing={
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
                required
              />

              <div className="flex justify-end text-xs">
                <button
                  type="button"
                  className="font-medium text-gold transition-colors hover:text-gold-soft"
                  onClick={() =>
                    toast.info('Recuperación de contraseña', {
                      description:
                        'Configura el correo de recuperación en Supabase para habilitar este flujo.',
                    })
                  }
                >
                  ¿Olvidaste tu clave?
                </button>
              </div>

              {!configured ? (
                <p
                  role="alert"
                  className="rounded-xl border border-warning/30 bg-warning-container px-3 py-2 text-xs leading-5 text-warning"
                >
                  Supabase no está configurado. Revisa <code>.env.local</code>.
                </p>
              ) : null}

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-danger/30 bg-danger-container px-3 py-2 text-xs leading-5 text-danger"
                >
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting || !configured}
              >
                {submitting ? 'Ingresando…' : 'Ingresar a LTJ APP'}
                {!submitting ? <ArrowRight size={18} /> : null}
              </Button>
            </form>

            <p className="mt-4 text-center text-[11px] leading-4 text-ink-muted">
              Acceso exclusivo socios y administración.
            </p>
          </Card>

          <div className="mt-6 flex flex-col items-center gap-2">
            <InstallAppButton />
            <p className="text-center text-[11px] leading-4 text-ink-muted">
              PWA instalable en Android y PC · León Tribu Judá
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
