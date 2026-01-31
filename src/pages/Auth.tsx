import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dumbbell, Flame, Target, Mail, CheckCircle } from 'lucide-react';
import { z } from 'zod';
import { getZodErrorMessage } from '@/lib/errorUtils';
import { ForgotPasswordForm } from '@/components/account';
import { Badge } from '@/components/ui/badge';

const emailSchema = z.string().email('Email inválido');
const passwordSchema = z.string().min(6, 'Senha deve ter pelo menos 6 caracteres');

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, signIn, signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('login');

  // Invite state
  const inviteToken = searchParams.get('invite');
  const [inviteData, setInviteData] = useState<{ email: string; name: string | null; isValid: boolean } | null>(null);
  const [inviteLoading, setInviteLoading] = useState(!!inviteToken);

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup form
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  // Validate invite token
  useEffect(() => {
    async function validateInvite() {
      if (!inviteToken) return;
      
      try {
        setInviteLoading(true);
        const { data, error } = await supabase.rpc('validate_invitation', { _token: inviteToken });
        
        if (error) {
          console.error('Error validating invite:', error);
          setInviteData(null);
          return;
        }

        if (data && data.length > 0 && data[0].is_valid) {
          setInviteData({
            email: data[0].email,
            name: data[0].invited_name,
            isValid: true,
          });
          setSignupEmail(data[0].email);
          setSignupName(data[0].invited_name || '');
          setActiveTab('signup');
        } else {
          setInviteData({ email: '', name: null, isValid: false });
        }
      } catch (err) {
        console.error('Invite validation error:', err);
      } finally {
        setInviteLoading(false);
      }
    }

    validateInvite();
  }, [inviteToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      emailSchema.parse(loginEmail);
      passwordSchema.parse(loginPassword);
    } catch (err: unknown) {
      setError(getZodErrorMessage(err) || 'Dados inválidos');
      return;
    }

    setLoading(true);
    const { error } = await signIn(loginEmail, loginPassword);
    setLoading(false);

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        setError('Email ou senha incorretos');
      } else {
        setError(error.message);
      }
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      emailSchema.parse(signupEmail);
      passwordSchema.parse(signupPassword);
    } catch (err: unknown) {
      setError(getZodErrorMessage(err) || 'Dados inválidos');
      return;
    }

    setLoading(true);
    const { error } = await signUp(signupEmail, signupPassword, signupName);
    setLoading(false);

    if (error) {
      if (error.message.includes('already registered')) {
        setError('Este email já está cadastrado');
      } else {
        setError(error.message);
      }
    } else if (inviteToken) {
      // Mark invite as accepted after successful signup
      // Note: This will be handled by a trigger or the user manually
      // The accept_invitation function requires the new user_id which we don't have yet
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Hero */}
      <div className="hidden lg:flex lg:w-1/2 gradient-dark relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 rounded-full bg-primary blur-[100px]" />
          <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-accent blur-[120px]" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-center p-12 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center glow-primary">
              <Dumbbell className="w-6 h-6" />
            </div>
            <h1 className="font-display text-4xl tracking-wide">NutriSuit</h1>
          </div>
          
          <h2 className="font-display text-5xl leading-tight mb-6">
            Controle Total<br />
            <span className="text-gradient-primary">Da Sua Nutrição</span>
          </h2>
          
          <p className="text-lg text-white/70 mb-10 max-w-md">
            Acompanhe seus macros, monitore sua evolução e alcance seus objetivos de forma simples e eficiente.
          </p>

          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <Target className="w-5 h-5 text-primary" />
              </div>
              <span className="text-white/80">Metas personalizadas para Perda, Manter ou Ganho de peso</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <Flame className="w-5 h-5 text-accent" />
              </div>
              <span className="text-white/80">Acompanhamento de calorias e macros em tempo real</span>
            </div>
          </div>

          <Link 
            to="/pricing" 
            className="inline-flex items-center gap-2 mt-8 text-white/80 hover:text-white transition-colors group"
          >
            Ver planos
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
        </div>
      </div>

      {/* Right side - Auth forms */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile header */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-display text-3xl tracking-wide">NutriSuit</h1>
          </div>

          <Card className="border-0 shadow-lg">
            <CardHeader className="text-center pb-2">
              <CardTitle className="font-display text-3xl">
                {inviteData?.isValid ? 'Bem-vindo!' : 'Bem-vindo!'}
              </CardTitle>
              <CardDescription>
                {inviteData?.isValid 
                  ? 'Complete seu cadastro com o convite recebido'
                  : 'Entre ou crie sua conta para continuar'
                }
              </CardDescription>
              {inviteData?.isValid && (
                <Badge variant="secondary" className="mt-2 gap-1">
                  <Mail className="h-3 w-3" />
                  Convite válido para {inviteData.email}
                </Badge>
              )}
              {inviteData && !inviteData.isValid && inviteToken && (
                <Badge variant="destructive" className="mt-2">
                  Convite expirado ou inválido
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {inviteLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-pulse text-muted-foreground">Validando convite...</div>
                </div>
              ) : showForgotPassword ? (
                <ForgotPasswordForm onBack={() => setShowForgotPassword(false)} />
              ) : (
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="login">Entrar</TabsTrigger>
                    <TabsTrigger value="signup">Criar Conta</TabsTrigger>
                  </TabsList>

                  <TabsContent value="login">
                    <form onSubmit={handleLogin} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="login-email">Email</Label>
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="seu@email.com"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="login-password">Senha</Label>
                        <Input
                          id="login-password"
                          type="password"
                          placeholder="••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          required
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-sm text-primary hover:underline"
                      >
                        Esqueceu sua senha?
                      </button>

                      {error && (
                        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                          {error}
                        </p>
                      )}

                      <Button type="submit" className="w-full gradient-primary glow-primary" disabled={loading}>
                        {loading ? 'Entrando...' : 'Entrar'}
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="signup">
                    <form onSubmit={handleSignup} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="signup-name">Nome</Label>
                        <Input
                          id="signup-name"
                          type="text"
                          placeholder="Seu nome"
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-email">Email</Label>
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="seu@email.com"
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          required
                          disabled={inviteData?.isValid}
                        />
                        {inviteData?.isValid && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <CheckCircle className="h-3 w-3 text-green-500" />
                            Email pré-preenchido pelo convite
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-password">Senha</Label>
                        <Input
                          id="signup-password"
                          type="password"
                          placeholder="Mínimo 6 caracteres"
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          required
                        />
                      </div>

                      {error && (
                        <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                          {error}
                        </p>
                      )}

                      <Button type="submit" className="w-full gradient-primary glow-primary" disabled={loading}>
                        {loading ? 'Criando conta...' : 'Criar Conta'}
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Quer conhecer nossos planos?{' '}
            <Link to="/pricing" className="text-primary hover:underline">
              Ver preços
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
