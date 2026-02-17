import { Link, NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

const Header = () => {
  const { t } = useTranslation();
  const [user, setUser] = useState<any | null>(null);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user ?? null);
      try {
        if (data.user) {
          const { data: roleRows, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", data.user.id);
          if (roleError) throw roleError;
          setRoles(roleRows?.map((r: any) => r.role) || []);
        } else {
          setRoles([]);
        }
      } catch (err) {
        console.error('Failed to get roles', err);
      }
    };
    fetchUser();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      fetchUser();
    });
    return () => {
      try { sub?.subscription?.unsubscribe?.(); } catch (_) { /* ignore */ }
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setRoles([]);
  };

  const NavItem = ({ to, label }: { to: string; label: string }) => (
    <NavLink to={to} className={({ isActive }) => cn("px-3 py-2 rounded-md text-sm font-medium", isActive ? "bg-accent/80 text-white" : "text-muted-foreground hover:bg-muted/50")}>
      {label}
    </NavLink>
  );

  return (
    <header className="bg-card border-b sticky top-0 z-20">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center text-xl font-bold">
            <img src="/favicon.ico" alt={t('app.name')} className="w-8 h-8 mr-3 rounded" />
            <span>{t('app.name')}</span>
          </Link>
          <nav className="flex items-center gap-2">
            <NavItem to="/" label={t('nav.home')} />
            <NavItem to="/track" label={t('nav.track')} />
            <NavItem to="/farmer" label={t('nav.farmer')} />
            <NavItem to="/distributor" label={t('nav.distributor')} />
            <NavItem to="/retailer" label={t('nav.retailer')} />
            <NavItem to="/consumer" label={t('nav.consumer')} />
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="text-sm text-muted-foreground mr-2">{user.email}</div>
              <div className="flex items-center gap-2">
                {roles.map((r) => (
                  <span className="bg-muted px-2 py-1 rounded text-xs" key={r}>{r}</span>
                ))}
              </div>
              <Button variant="ghost" onClick={() => window.location.href = '/profile'}>{t('nav.myProfile')}</Button>
              <Button variant="ghost" onClick={handleSignOut}>{t('auth.signOut')}</Button>
            </>
          ) : (
            <Link to="/auth"><Button>{t('auth.signIn')}</Button></Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
