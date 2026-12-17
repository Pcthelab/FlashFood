import { useState, type FC, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UtensilsCrossed,
} from 'lucide-react'

export interface AuthSuccessPayload {
  token: string
  email: string
  fullName: string
  role: string
}

interface AuthScreenProps {
  isBackendConnected: boolean
  onSuccess: (authData: AuthSuccessPayload) => void
  onDemoOffline?: () => void
}

export const AuthScreen: FC<AuthScreenProps> = ({
  isBackendConnected,
  onSuccess,
  onDemoOffline,
}) => {
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login'
    const payload = isRegister ? { email, password, fullName } : { email, password }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        throw new Error(data.message || 'Falha na autenticação. Verifique seus dados.')
      }

      localStorage.setItem('flashfood_jwt', data.token)
      localStorage.setItem('flashfood_user', JSON.stringify(data))
      onSuccess(data)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Não foi possível concluir o acesso.'
      setError(
        msg === 'Failed to fetch'
          ? 'Serviço indisponível no momento. Tente novamente em instantes.'
          : msg
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-stone-900 flex flex-col justify-center px-4 py-10 selection:bg-amber-200 selection:text-stone-950">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 text-stone-950 shadow-sm">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">FlashFood</h1>
          <p className="mt-1 text-sm text-stone-500">
            Controle de Cozinha, Salão e Pedidos
          </p>
          <span
            className={`mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
              isBackendConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isBackendConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {isBackendConnected
              ? 'Sistema disponível'
              : 'Serviço temporariamente indisponível'}
          </span>
        </div>

        {/* Auth Card */}
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg">
          <div className="p-6">
            <div className="mb-5">
              <h2 className="text-base font-bold text-stone-900">
                {isRegister ? 'Criar nova conta' : 'Entrar na operação'}
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                {isRegister
                  ? 'Cadastre seus dados para acessar o painel do restaurante.'
                  : 'Informe seu e-mail e senha para acessar o turno.'}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="mb-5 flex rounded-xl border border-stone-200 bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false)
                  setError(null)
                }}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  !isRegister
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true)
                  setError(null)
                }}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  isRegister
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                Cadastrar
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="on" className="space-y-4">
              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-stone-700"
                  >
                    <User className="h-3.5 w-3.5 text-stone-500" /> Nome completo
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    placeholder="Seu nome"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 focus:border-amber-500 focus:bg-white"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-stone-700"
                >
                  <Mail className="h-3.5 w-3.5 text-stone-500" /> E-mail
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  placeholder="operador@flashfood.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-stone-700"
                >
                  <Lock className="h-3.5 w-3.5 text-stone-500" /> Senha
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={isPasswordVisible ? 'text' : 'password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 pr-11 text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 focus:border-amber-500 focus:bg-white"
                  />
                  <button
                    type="button"
                    aria-label={isPasswordVisible ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={isPasswordVisible}
                    onClick={() => setIsPasswordVisible((visible) => !visible)}
                    className="absolute inset-y-0 right-0 flex items-center rounded-r-xl px-3 text-stone-500 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-amber-600"
                  >
                    {isPasswordVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 transition-colors hover:bg-amber-400 disabled:opacity-50"
              >
                <span>
                  {loading ? 'Autenticando...' : isRegister ? 'Criar conta e entrar' : 'Entrar no simulador'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {!isBackendConnected && onDemoOffline && (
              <div className="mt-4 border-t border-stone-100 pt-4 text-center">
                <button
                  type="button"
                  onClick={onDemoOffline}
                  className="text-xs font-medium text-stone-500 underline underline-offset-2 hover:text-stone-800"
                >
                  Continuar em modo de demonstração local
                </button>
              </div>
            )}

            <div className="mt-5 border-t border-stone-100 pt-4 text-[11px] text-stone-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Acesso restrito a operadores autorizados.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
