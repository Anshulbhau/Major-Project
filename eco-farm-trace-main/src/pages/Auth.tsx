import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Sprout } from "lucide-react";
import { useTranslation, useLanguage } from "@/lib/i18n";

type UserRole = "farmer" | "distributor" | "retailer" | "consumer";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>(["farmer"]);
  const [location, setLocation] = useState("");
  const [language, setLanguage] = useState<string>("english");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const { t } = useTranslation();
  const { setLanguage: setAppLanguage } = useLanguage();

  // Show message if redirected from password recovery flow
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('type') === 'recovery') {
      toast({ title: t('auth.welcomeBack'), description: t('auth.recoveryDesc') });
    }
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        // Get user role and language to set UI language after sign in
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const profileRes = await supabase.from('profiles').select('language').eq('user_id', user.id).maybeSingle();
          const profLang = profileRes.data?.language;
          if (profLang) setAppLanguage(profLang as any);

          // After sign in, redirect to home; avoid forcing role-specific navigation
          navigate(`/`);
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              roles: selectedRoles,
              location: location || null,
              language: language || 'english',
            },
            emailRedirectTo: `${window.location.origin}/`,
          },
        });

        if (error) throw error;

        if (data.user) {
          // Role and profile insertion handled by server trigger on signup (see DB migration).
          toast({
            title: t('toast.accountCreated'),
            description: t('toast.accountCreatedDesc'),
          });

          setAppLanguage(language as any);
          navigate(`/`);
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const emailToSend = forgotEmail || email;
      if (!emailToSend) throw new Error('Please enter your email');
      const { error } = await supabase.auth.resetPasswordForEmail(emailToSend, {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (error) throw error;
      toast({
        title: 'Reset email sent',
        description: 'Check your email for password reset instructions',
      });
      setForgotMode(false);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || err, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted p-4">
      <Card className="w-full max-w-md p-8">
        <div className="flex items-center justify-center mb-8">
          <Sprout className="w-12 h-12 text-primary mr-3" />
          <h1 className="text-3xl font-bold">{t('app.name')}</h1>
        </div>

        <h2 className="text-2xl font-semibold text-center mb-6">
          {isLogin ? t('auth.welcomeBack') : t('auth.join')}
        </h2>

          {!forgotMode ? (
            <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
            <>
              <div>
                <Label htmlFor="fullName">{t('label.fullName')}</Label>
                <Input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder={t('placeholder.fullName')}
                />
              </div>

              <div>
                <Label htmlFor="role">{t('label.role')}</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {(["farmer", "distributor", "retailer", "consumer"] as UserRole[]).map((role) => {
                    const active = selectedRoles.includes(role);
                    return (
                      <Button
                        key={role}
                        type="button"
                        variant={active ? "default" : "outline"}
                        onClick={() => {
                          if (active) setSelectedRoles(selectedRoles.filter((r) => r !== role));
                          else setSelectedRoles([...selectedRoles, role]);
                        }}
                        className="capitalize"
                      >
                        {role}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <div>
                <Label htmlFor="location">{t('label.location')}</Label>
                <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('placeholder.location')} />
              </div>

              <div>
                <Label htmlFor="language">{t('label.language')}</Label>
                <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-2 block w-full border rounded px-3 py-2">
                  <option value="english">English (default)</option>
                  <option value="hindi">Hindi</option>
                  <option value="dogri">Dogri</option>
                  <option value="punjabi">Punjabi</option>
                </select>
              </div>

              {/* Pincode removed from signup form */}
            </>
          )}

          <div>
            <Label htmlFor="email">{t('label.email')}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder={t('placeholder.email')}
            />
          </div>

          <div>
            <Label htmlFor="password">{t('label.password')}</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder={t('placeholder.password')}
              minLength={6}
            />
          </div>

          {isLogin && !forgotMode && (
            <div className="text-right text-sm">
              <button type="button" className="text-primary hover:underline" onClick={() => setForgotMode(true)}>
                {t('auth.forgotPassword')}
              </button>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t('btn.loading') : isLogin ? t('auth.signIn') : t('auth.signUp')}
          </Button>
            </form>
          ) : (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <Label htmlFor="forgotEmail">Email</Label>
                <Input
                  id="forgotEmail"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  placeholder={t('placeholder.resetEmail')}
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t('btn.sending') : t('btn.sendReset') }
                </Button>
                <Button type="button" variant="ghost" onClick={() => setForgotMode(false)}>
                  {t('btn.back')}
                </Button>
              </div>
            </form>
          )}

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-primary hover:underline"
          >
            {isLogin ? t('auth.noAccount') : t('auth.haveAccount')}
          </button>
        </div>
      </Card>
    </div>
  );
};

export default Auth;
