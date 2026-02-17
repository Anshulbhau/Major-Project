import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useTranslation, useLanguage } from "@/lib/i18n";

const AVAILABLE_ROLES = ["farmer", "distributor", "retailer", "consumer"] as const;

const Profile = () => {
  type MinimalUser = { id: string; email?: string };
  type MinimalProfile = { user_id?: string; full_name?: string; location?: string; language?: string } | null;

  const [user, setUser] = useState<MinimalUser | null>(null);
  const [profile, setProfile] = useState<MinimalProfile>(null);
  const [location, setLocation] = useState("");
  const [language, setLanguage] = useState<string>("english");
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const { toast } = useToast();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    if (!currentUser) {
      navigate('/auth');
      return;
    }
    setUser(currentUser as MinimalUser);

    const profileRes = await supabase.from('profiles').select('*').eq('user_id', currentUser.id).maybeSingle();
    const profileData = profileRes.data as MinimalProfile | null;
    setProfile(profileData || null);
    setName(profileData?.full_name || '');
    setLocation(profileData?.location || '');
    setLanguage(profileData?.language || 'english');

    const { data: roleRows } = await supabase.from('user_roles').select('role').eq('user_id', currentUser.id);
    setRoles(((roleRows as { role: string }[]) || []).map((r) => r.role));
  }, [navigate]);

  const { t } = useTranslation();
  const { setLanguage: setAppLanguage } = useLanguage();

  useEffect(() => {
    load();
  }, [load]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const updateProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Use explicit insert or update rather than upsert. Upsert may perform
      // an ON CONFLICT DO UPDATE which in some edge cases interacts with
      // RLS policies and causes 'permission denied'. Doing explicit insert
      // or update is easier to reason about and works with per-row RLS.
      let res;
      if (profile?.user_id) {
        res = await supabase.from('profiles').update({ full_name: name, location, language }).eq('user_id', user.id).select();
      } else {
        res = await supabase.from('profiles').insert({ user_id: user.id, full_name: name, location, language }).select();
      }

      // Log and handle full response for easier debugging
      // (PostgREST returns additional error info in the response)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const r: any = res;
      if (r.error) {
        console.error('updateProfile response:', r);
        throw new Error(r.error.message || JSON.stringify(r.error));
      }

      toast({ title: t('toast.saved'), description: t('toast.profileUpdated') });
      // Update UI language immediately
      setAppLanguage(language as any);
      await load();
    } catch (err: unknown) {
      console.error('updateProfile error:', err);
      try {
        console.error('updateProfile error details:', JSON.stringify(err, null, 2));
      } catch (e) {
        // ignore stringify errors
      }
      const msg = err instanceof Error ? err.message : String(err);
      const l = msg.toLowerCase();
      // Specific helpful message for the new 'language' column not present in DB schema
      if (l.includes("could not find the 'language' column") || l.includes("'language' column") || l.includes('schema cache')) {
        toast({ title: "DB schema mismatch", description: "The database is missing the 'language' column. Run the migration '20260101_add_language_to_profiles.sql' in your Supabase project (SQL editor) or apply migrations with the Supabase CLI.", variant: 'destructive' });
      } else if (l.includes('row-level security') || l.includes('permission denied') || l.includes('violates')) {
        toast({ title: 'Permission denied', description: 'You do not have permission to update the profile. Check your account roles or contact an admin.', variant: 'destructive' });
      } else {
        toast({ title: 'Error', description: msg, variant: 'destructive' });
      }
    } finally {
      setLoading(false);
    }
  };

  const addRole = async (role: string) => {
    if (!user) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('user_roles').insert({ user_id: user.id, role }).select();
      if (error) throw new Error(error.message || JSON.stringify(error));
      toast({ title: t('toast.roleAdded'), description: t('toast.roleAddedDesc') });
      await load();
    } catch (err: unknown) {
      console.error('addRole error:', err);
      const msg = err instanceof Error ? err.message : String(err);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const removeRole = async (role: string) => {
    if (!user) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('user_roles').delete().match({ user_id: user.id, role });
      if (error) throw new Error(error.message || JSON.stringify(error));
      toast({ title: t('toast.roleRemoved'), description: t('toast.roleRemovedDesc') });
      load();
    } catch (err: unknown) {
      console.error('removeRole error:', err);
      const msg = err instanceof Error ? err.message : String(err);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t('nav.myProfile')}</h1>
          <div>
            <Button variant="outline" onClick={signOut}>{t('profile.logout')}</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">{t('profile.account')}</h2>
            <div className="mb-4">
              <Label>{t('profile.signedInAs')}</Label>
              <div className="text-sm mt-1">{user?.email}</div>
            </div>
            <div className="mb-4">
              <Label>{t('label.fullName')}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="mb-4">
              <Label>{t('label.location')}</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('placeholder.location')} />
            </div>

            <div className="mb-4">
              <Label>{t('label.language')}</Label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-2 block w-full border rounded px-3 py-2">
                <option value="english">English (default)</option>
                <option value="hindi">Hindi</option>
                <option value="dogri">Dogri</option>
                <option value="punjabi">Punjabi</option>
              </select>
            </div>
            {/* Pincode removed */}
            <div className="flex gap-2">
              <Button onClick={updateProfile} disabled={loading}>{t('btn.save')}</Button>
              <Button variant="outline" onClick={() => {
                setName(profile?.full_name || '');
                setLocation(profile?.location || '');
                setLanguage(profile?.language || 'english');
              }}>{t('btn.reset')}</Button>
            </div>
          </Card>

          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">{t('profile.roles')}</h2>
            <div className="mb-4">
              <div className="flex gap-2 flex-wrap">
                {roles.map((r) => (
                  <div key={r} className="bg-muted px-3 py-1 rounded flex items-center gap-2">
                    <span className="capitalize">{r}</span>
                    <Button size="sm" variant="ghost" onClick={() => removeRole(r)}>{t('btn.remove')}</Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <Label>{t('profile.addRole')}</Label>
              <div className="flex gap-2 mt-2">
                {AVAILABLE_ROLES.filter(r => !roles.includes(r)).map((r) => (
                  <Button key={r} onClick={() => addRole(r)} className="capitalize">{r}</Button>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">{t('profile.security')}</h2>
            <div className="mb-4 text-sm">
              {t('profile.securityDesc')}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={signOut}>{t('auth.signOut')}</Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Profile;
