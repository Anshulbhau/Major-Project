import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Sprout, LogOut, Plus } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/lib/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Farmer = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    name: "",
    category: "vegetables",
    quantity: "",
    unit: "kg",
    price: "",
    quality_grade: "A",
    farm_location: "",
    harvest_date: "",
    is_organic: 'not_organic',
  });

  useEffect(() => {
    checkUser();
  }, []);

  // When profile with a saved location is loaded, prefill farm_location in the add form
  useEffect(() => {
    if (profile?.location) {
      setFormData((prev) => ({ ...prev, farm_location: prev.farm_location || profile.location }));
    }
    // no farm_pincode handling (pincode option removed)
  }, [profile]);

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
    loadProducts(user.id);
  };

  const loadProducts = async (userId: string) => {
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("farmer_id", userId)
      .order("created_at", { ascending: false });
    
    setProducts(data || []);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // guard: ensure current user has farmer role
    if (!roles.includes("farmer")) {
      toast({
        title: "Permission denied",
        description: "You must have the farmer role to add products. Please sign up as a farmer or ask an admin to grant the role.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      // farm_pincode removed — no validation required
      const qrCode = `AGRI-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const payload: any = {
        farmer_id: user.id,
        name: formData.name,
        category: formData.category,
        quantity: parseFloat(formData.quantity),
        unit: formData.unit,
        price: parseFloat(formData.price),
        quality_grade: formData.quality_grade,
        farm_location: formData.farm_location,
        harvest_date: formData.harvest_date,
        is_organic: formData.is_organic === 'organic',
        qr_code: qrCode,
        status: "at_farm",
      };

      // Try inserting with is_organic; if the column does not exist in the DB, retry without it
      let product: any = null;
      const insertRes = await supabase.from("products").insert(payload).select().single();
      if (insertRes.error) {
        const msg = String(insertRes.error.message || insertRes.error);
        console.warn('Initial insert failed:', msg);
        if (msg.includes("Could not find the 'is_organic' column") || msg.includes('is_organic')) {
          // Retry without is_organic
          const fallback = { ...payload };
          delete fallback.is_organic;
          const { data: fallbackData, error: fallbackErr } = await supabase.from('products').insert(fallback).select().single();
          if (fallbackErr) {
            console.error('add product response error after fallback:', fallbackErr);
            throw fallbackErr;
          }
          product = fallbackData;
          // Record organic selection in product_events as a fallback when column is missing
          try {
            const isOrg = payload.is_organic === true;
            await supabase.from('product_events').insert({
              product_id: product.id,
              event_type: 'organic_set',
              actor_id: user.id,
              actor_role: 'farmer',
              notes: `is_organic:${isOrg}`,
              timestamp: new Date().toISOString(),
            });
          } catch (evErr) {
            console.warn('Failed to insert fallback organic event', evErr);
          }
          toast({ title: t('toast.partialSuccess'), description: "'is_organic' column not found; product saved without organic flag.", variant: 'destructive' });
        } else {
          console.error('add product response error:', insertRes.error);
          throw insertRes.error;
        }
      } else {
        product = insertRes.data;
      }

      // Create initial event
      const { error: eventError } = await supabase.from("product_events").insert({
        product_id: product.id,
        event_type: "created",
        actor_id: user.id,
        actor_role: "farmer",
        location: formData.farm_location,
        price: parseFloat(formData.price),
        notes: "Product registered on AgriChain",
      });
      if (eventError) {
        console.error('product_events insert error:', eventError);
        // Not throwing here to avoid losing the created product record; show a warning instead
        toast({ title: t('toast.partialSuccess'), description: t('toast.partialSuccessDesc'), variant: 'destructive' });
      }

      toast({
        title: t('toast.success'),
        description: t('farmer.addedSuccess'),
      });

      setFormData({
        name: "",
        category: "vegetables",
        quantity: "",
        unit: "kg",
        price: "",
        quality_grade: "A",
        farm_location: "",
        harvest_date: "",
        is_organic: 'not_organic',
      });
      setShowAddForm(false);
      loadProducts(user.id);
    } catch (error: any) {
      // Friendly message for RLS insert denial
      const msg = (error && error.message) || String(error);
      if (msg.includes('row-level security') || msg.includes('new row violates')) {
        toast({
        title: t('toast.permissionDenied'),
        description: t('toast.permissionDeniedDesc'),
          variant: 'destructive',
        });
      } else {
        toast({
          title: "Error",
          description: msg,
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sprout className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Farmer Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                Welcome, {profile?.full_name}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            {t('profile.logout')}
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
            <h2 className="text-3xl font-bold">My Products</h2>
          {roles.includes("farmer") && (
            <Button onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
            </Button>
          )}
        </div>

        {/* Add Product Form */}
        {showAddForm && (
          <Card className="p-6 mb-8">
            <h3 className="text-xl font-semibold mb-4">Register New Product</h3>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Product Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Organic Tomatoes"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vegetables">Vegetables</SelectItem>
                      <SelectItem value="fruits">Fruits</SelectItem>
                      <SelectItem value="grains">Grains</SelectItem>
                      <SelectItem value="dairy">Dairy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    step="0.01"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="unit">Unit</Label>
                  <Select
                    value={formData.unit}
                    onValueChange={(value) => setFormData({ ...formData, unit: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="kg">Kilograms (kg)</SelectItem>
                      <SelectItem value="ton">Tons</SelectItem>
                      <SelectItem value="box">Boxes</SelectItem>
                      <SelectItem value="unit">Units</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="price">Price per Unit (₹)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="quality">Quality Grade</Label>
                  <Select
                    value={formData.quality_grade}
                    onValueChange={(value) => setFormData({ ...formData, quality_grade: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">Grade A (Premium)</SelectItem>
                      <SelectItem value="B">Grade B (Good)</SelectItem>
                      <SelectItem value="C">Grade C (Standard)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="harvest_date">Harvest Date</Label>
                  <Input
                    id="harvest_date"
                    type="date"
                    value={formData.harvest_date}
                    onChange={(e) => setFormData({ ...formData, harvest_date: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="farm_location">{t('label.location')}</Label>
                  <Input
                    id="farm_location"
                    value={formData.farm_location}
                    onChange={(e) => setFormData({ ...formData, farm_location: e.target.value })}
                    placeholder={t('placeholder.location')}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="is_organic">{t('label.organic')}</Label>
                  <Select
                    value={formData.is_organic}
                    onValueChange={(value) => setFormData({ ...formData, is_organic: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="organic">{t('organic.option.organic')}</SelectItem>
                      <SelectItem value="not_organic">{t('organic.option.notOrganic')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Farm pincode input removed */}
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? t('btn.adding') : t('farmer.addToBlockchain')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddForm(false)}
                >
                  {t('btn.cancel')}
                </Button>
              </div> 
            </form>
          </Card>
        )}

        {/* Products Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <Card key={product.id} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold">{product.name}</h3>
                  <p className="text-sm text-muted-foreground capitalize">
                    {product.category}
                  </p>
                </div>
                <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                  Grade {product.quality_grade}
                </span>
                {product.is_organic && (
                  <span className="ml-2 px-2 py-1 bg-emerald-100 text-emerald-800 rounded-full text-sm font-medium">
                    {t('label.organic')}
                  </span>
                )}
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantity:</span>
                  <span className="font-medium">
                    {product.quantity} {product.unit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('product.price')}:</span>
                  <span className="font-medium">₹{product.price}/{product.unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('product.farmLocation')}:</span>
                  <span className="font-medium">{product.farm_location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('product.harvestDate')}:</span>
                  <span className="font-medium">
                    {new Date(product.harvest_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('product.status')}:</span>
                  <span className="font-medium capitalize">
                    {t(`status.${product.status}`) ?? product.status.replace(/_/g, " ")}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-muted-foreground mb-2">QR Code:</p>
                <code className="text-xs bg-muted px-2 py-1 rounded">
                  {product.qr_code}
                </code>
              </div>

              <Button
                variant="outline"
                className="w-full mt-4"
                onClick={() => navigate(`/product/${product.id}`)}
              >
                {t('product.viewJourney')}
              </Button>
            </Card>
          ))}
        </div>

        {products.length === 0 && !showAddForm && (
          <Card className="p-12 text-center">
            <Sprout className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No products yet</h3>
            <p className="text-muted-foreground mb-6">
              Start by adding your first product to the blockchain
            </p>
            <Button onClick={() => setShowAddForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Product
            </Button>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Farmer;
