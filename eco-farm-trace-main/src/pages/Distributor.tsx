import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Truck, LogOut, Sprout } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

const Distributor = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: roleRows } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);
    const rs = roleRows?.map((r: any) => r.role) || [];
    setRoles(rs);

    setUser(user);
    
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();
    
    setProfile(profileData);
    loadProducts();
  };

  const loadProducts = async () => {
    const { data } = await supabase
      .from("products")
      .select("*")
      .in("status", ["at_farm", "in_transit"])
      .order("created_at", { ascending: false });
    
    setProducts(data || []);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const handlePickup = async (productId: string) => {
    try {
      const { error: updateError } = await supabase
        .from("products")
        .update({ status: "in_transit" })
        .eq("id", productId);

      if (updateError) throw updateError;

      await supabase.from("product_events").insert({
        product_id: productId,
        event_type: "picked_up",
        actor_id: user.id,
        actor_role: "distributor",
        notes: "Product picked up by distributor",
      });

      toast({
        title: "Success!",
        description: "Product marked as in transit",
      });

      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Truck className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">{t('distributor.title')}</h1>
              <p className="text-sm text-muted-foreground">
                {t('distributor.welcome')}, {profile?.full_name}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            {t('profile.logout')}
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <h2 className="text-3xl font-bold mb-6">{t('distributor.availableProducts')}</h2>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <Card key={product.id} className="p-6">
              <h3 className="text-xl font-semibold mb-2">{product.name}</h3>
              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('product.quantity')}:</span>
                  <span>{product.quantity} {product.unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('product.farmLocation')}:</span>
                  <span>{product.farm_location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('product.status')}:</span>
                  <span className="capitalize">{t(`status.${product.status}`) ?? product.status.replace(/_/g, " ")}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => navigate(`/product/${product.id}`)}
                  variant="outline"
                >
                  {t('btn.view')}
                </Button>
                  {product.status === "at_farm" && roles.includes("distributor") && (
                    <Button
                      className="flex-1"
                      onClick={() => handlePickup(product.id)}
                    >
                      {t('btn.pickup')}
                    </Button>
                  )}
              </div>
            </Card>
          ))}
        </div>

        {products.length === 0 && (
          <Card className="p-12 text-center">
            <Sprout className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">{t('distributor.noProducts')}</h3>
            <p className="text-muted-foreground">
              {t('distributor.checkLater')}
            </p>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Distributor;
