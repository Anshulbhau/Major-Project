import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, MapPin, Calendar, DollarSign, Award, Sprout, Printer, Download } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useTranslation } from "@/lib/i18n";import { useToast } from "@/hooks/use-toast";import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";

const ProductJourney = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<{ [key: string]: any }>({});
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [editingOrganic, setEditingOrganic] = useState(false);
  const [organicValue, setOrganicValue] = useState<string | null>(null);
  const [migrationMissing, setMigrationMissing] = useState(false);
  const { t } = useTranslation();
  const { toast } = useToast();

  const MIGRATION_SQL = "ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_organic BOOLEAN NOT NULL DEFAULT false;\nCREATE INDEX IF NOT EXISTS idx_products_is_organic ON public.products (is_organic);";

  const copyMigrationSQL = async () => {
    try {
      await navigator.clipboard.writeText(MIGRATION_SQL);
      toast({ title: 'Copied', description: 'Migration SQL copied to clipboard' });
    } catch (e) {
      toast({ title: 'Error', description: 'Could not copy SQL to clipboard', variant: 'destructive' });
    }
  };

  // Save organic flag to DB
  const saveOrganic = async () => {
    if (!product || !product.id) return;
    try {
      const val = organicValue === 'organic';

      if (migrationMissing) {
        // Fallback: record the organic selection as a product_event so it is visible and auditable
        if (!currentUser || !currentUser.id) {
          toast({ title: 'Not signed in', description: 'You must be signed in to change organic status', variant: 'destructive' });
          return;
        }
        const ev = {
          product_id: product.id,
          event_type: 'organic_set',
          actor_id: currentUser.id,
          actor_role: 'farmer',
          notes: `is_organic:${val}`,
          timestamp: new Date().toISOString(),
        };
        const { data: evData, error: evErr } = await supabase.from('product_events').insert(ev).select().single();
        if (evErr) {
          console.error('Failed to create organic_set event:', evErr);
          toast({ title: 'Failed', description: 'Could not record organic selection: ' + (evErr.message || String(evErr)), variant: 'destructive' });
          return;
        }
        // Append event locally
        setEvents((prev) => [...(prev || []), evData]);
        setEditingOrganic(false);
        toast({ title: 'Saved', description: 'Organic selection recorded as an event (DB column missing).', });
        return;
      }

      const { data, error } = await supabase.from('products').update({ is_organic: val }).eq('id', product.id).select().single();
      if (error) {
        const msg = String(error.message || error);
        console.warn('Failed to update is_organic:', msg);
        if (msg.includes("Could not find the 'is_organic' column") || msg.includes('is_organic')) {
          setMigrationMissing(true);
          toast({ title: "DB column missing", description: "The column 'is_organic' is missing. Click 'Copy SQL' to copy the migration and run it in Supabase SQL editor.", variant: 'destructive' });
        } else {
          toast({ title: 'Failed', description: 'Failed to update organic status: ' + msg, variant: 'destructive' });
        }
        return;
      }
      setProduct(data);
      setEditingOrganic(false);
      toast({ title: 'Saved', description: 'Organic status updated' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Error', description: 'Unexpected error while saving organic status', variant: 'destructive' });
    }
  }; 

  useEffect(() => {
    loadProductData();
  }, [id]);

  const loadProductData = async () => {
    try {
      // Load product
      const { data: productData } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();

      setProduct(productData);

      // Probe whether is_organic column exists (lightweight)
      try {
        const probe = await supabase.from('products').select('is_organic').eq('id', id).maybeSingle();
        if (probe.error) {
          const msg = String(probe.error.message || probe.error);
          if (msg.includes('is_organic')) setMigrationMissing(true);
        } else {
          // column exists — set organicValue if present
          if (probe.data && typeof probe.data.is_organic !== 'undefined') {
            setOrganicValue(probe.data.is_organic ? 'organic' : 'not_organic');
          } else {
            setOrganicValue(null);
          }
        }
      } catch (e) {
        // ignore probe errors
      }

      // Get current user to determine edit permissions
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setCurrentUser(user || null);
      } catch (e) {
        setCurrentUser(null);
      }

      // Load events
      const { data: eventsData } = await supabase
        .from("product_events")
        .select("*")
        .eq("product_id", id)
        .order("timestamp", { ascending: true });

      setEvents(eventsData || []);

      // If the products table doesn't have is_organic, try to derive it from events
      if ((!productData || typeof productData.is_organic === 'undefined') && eventsData && eventsData.length > 0) {
        const lastOrganic = [...eventsData].reverse().find((e) => e.event_type === 'organic_set');
        if (lastOrganic && lastOrganic.notes) {
          const isOrg = String(lastOrganic.notes).includes('is_organic:true');
          setOrganicValue(isOrg ? 'organic' : 'not_organic');
        }
      }

      // Load profiles for all actors
      if (eventsData && eventsData.length > 0) {
        const actorIds = [...new Set(eventsData.map((e) => e.actor_id))];
        // Fetch public profiles (no pincode field used)
        const { data: profilesData } = await supabase
          .from("public_profiles")
          .select("user_id, full_name, location")
          .in("user_id", actorIds);

        const profilesMap: { [key: string]: any } = {};
        profilesData?.forEach((p) => {
          profilesMap[p.user_id] = p;
        });
        setProfiles(profilesMap);
      }
    } catch (error) {
      console.error("Error loading product:", error);
    } finally {
      setLoading(false);
    }
  };

  // Helper: escape HTML for print window
  const escapeHtml = (str: string = "") =>
    str.replace(/[&<>\"']/g, (s) => ({
      '&': '&amp;','<': '&lt;','>':'&gt;','"':'&quot;',"'":"&#039;"
    } as Record<string,string>)[s]);

  // Derive organic status from product column or fallback to latest 'organic_set' event
  const getDisplayedOrganic = () => {
    if (typeof product?.is_organic !== 'undefined') return product.is_organic;
    const last = [...(events || [])].reverse().find((e) => e.event_type === 'organic_set');
    if (!last || !last.notes) return undefined;
    return String(last.notes).includes('is_organic:true');
  };


  // Download QR as PNG
  const downloadQr = () => {
    const container = document.getElementById('product-qr');
    const svg = container?.querySelector('svg');
    if (!svg || !product) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 512;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const png = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = png;
        a.download = `${(product.name || 'product').replace(/\s+/g, '_')}-qr.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  // Print QR in a new window
  const printQr = () => {
    const container = document.getElementById('product-qr');
    const svg = container?.querySelector('svg');
    if (!svg || !product) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);

    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(
      product.name || 'Product'
    )} - QR</title><style>body{font-family:system-ui,Arial;color:#111;margin:0;padding:40px;display:flex;align-items:center;justify-content:center;height:100vh} .card{text-align:center;border:1px solid #e5e7eb;padding:20px;border-radius:8px} img, svg{max-width:100%;height:auto}</style></head><body><div class="card"><h2>${escapeHtml(
      product.name || 'Product'
    )}</h2>${svgStr}<p style="margin-top:12px;word-break:break-all">${escapeHtml(product.qr_code)}</p></div></body></html>`;

    const w = window.open('', '_blank', 'width=600,height=800');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    // Give the browser a moment to render
    setTimeout(() => {
      w.print();
      // optionally close: w.close();
    }, 250);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <Sprout className="w-12 h-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">{t('product.loading')}</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">{t('product.notFound')}</h2>
          <Button onClick={() => navigate("/")}>{t('product.goHome')}</Button>
        </Card>
      </div>
    );
  }

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case "created":
        return <Sprout className="w-5 h-5" />;
      case "shipped":
        return <MapPin className="w-5 h-5" />;
      case "received":
        return <MapPin className="w-5 h-5" />;
      case "quality_check":
        return <Award className="w-5 h-5" />;
      default:
        return <Calendar className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t('btn.back')}
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {migrationMissing && (
          <Card className="mb-6 p-4 border-amber-200 bg-amber-50">
            <div className="flex items-center justify-between gap-4">
              <div>
                <strong className="block">Database column 'is_organic' is missing.</strong>
                <div className="text-sm text-muted-foreground">Run the migration to add it so organic flags can be saved.</div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={copyMigrationSQL}>Copy SQL</Button>
                <Button onClick={() => toast({ title: 'Run migration', description: 'Open Supabase SQL editor and run the copied SQL to add the column.', })}>How to run</Button>
              </div>
            </div>
          </Card>
        )}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Product Details */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-24">
              <div className="text-center mb-6">
                <div className="w-48 h-48 mx-auto mb-4 bg-white p-4 rounded-lg" id="product-qr">
                  <QRCodeSVG value={product.qr_code} size={176} level="H" />
                </div>

                <div className="flex items-center justify-center gap-3 mb-4">
                  <Button variant="outline" onClick={downloadQr}>
                    <Download className="w-4 h-4 mr-2" />{t('btn.download')}
                  </Button>
                  <Button variant="outline" onClick={printQr}>
                    <Printer className="w-4 h-4 mr-2" />{t('btn.print')}
                  </Button>
                </div>

                <h2 className="text-2xl font-bold mb-2">{product.name}</h2>
                <p className="text-muted-foreground capitalize">{product.category}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Award className="w-4 h-4" />
                    <span className="text-sm font-medium">{t('product.qualityGrade')}</span>
                  </div>
                  <p className="font-semibold text-lg">Grade {product.quality_grade}</p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-sm font-medium">{t('product.price')}</span>
                  </div>
                  <p className="font-semibold text-lg">
                    ₹{product.price} / {product.unit}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm font-medium">{t('product.farmLocation')}</span>
                  </div>
                  <p className="font-semibold">{product.farm_location}</p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm font-medium">{t('product.harvestDate')}</span>
                  </div>
                  <p className="font-semibold">
                    {new Date(product.harvest_date).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Sprout className="w-4 h-4" />
                    <span className="text-sm font-medium">{t('product.quantity')}</span>
                  </div>
                  <p className="font-semibold">
                    {product.quantity} {product.unit}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Sprout className="w-4 h-4" />
                    <span className="text-sm font-medium">{t('label.organic')}</span>
                  </div>
                  <p className="font-semibold">
                    {(() => {
                      const s = getDisplayedOrganic();
                      if (s === true) return (
                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-emerald-100 text-emerald-800 text-sm font-medium">
                          {t('organic.option.organic')}
                        </span>
                      );
                      if (s === false) return (
                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-sm font-medium">
                          {t('organic.option.notOrganic')}
                        </span>
                      );
                      return (
                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-muted text-muted-foreground text-sm">
                          {t('organic.notSpecified')}
                        </span>
                      );
                    })()}
                  </p>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-1">{t('product.qrCode')}</p>
                  <code className="text-xs bg-muted px-2 py-1 rounded block break-all">
                    {product.qr_code}
                  </code>
                </div>
              </div>
            </Card>
          </div>

          {/* Journey Timeline */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <h2 className="text-3xl font-bold mb-2">Product Journey</h2>
              <p className="text-muted-foreground">
                Blockchain-verified supply chain transparency
              </p>
            </div>

            <div className="space-y-6">
              {events.map((event, index) => (
                <Card key={event.id} className="p-6 relative">
                  {index < events.length - 1 && (
                    <div className="absolute left-[2.75rem] top-[4.5rem] bottom-0 w-0.5 bg-border -mb-6"></div>
                  )}
                  
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center text-white relative z-10">
                        {getEventIcon(event.event_type)}
                      </div>
                    </div>

                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-lg font-semibold capitalize">
                            {event.event_type.replace(/_/g, " ")}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {new Date(event.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <span className="px-3 py-1 bg-secondary/10 text-secondary rounded-full text-sm font-medium capitalize">
                          {event.actor_role}
                        </span>
                      </div>

                      <div className="space-y-2 text-sm">
                        {profiles[event.actor_id] && (
                          <p>
                            <span className="text-muted-foreground">Actor:</span>{" "}
                            <span className="font-medium">{profiles[event.actor_id].full_name}</span>
                            {profiles[event.actor_id].location && (
                              <span className="text-muted-foreground"> — <small>{profiles[event.actor_id].location}</small></span>
                            )}
                          </p>
                        )}

                        {event.location && (
                          <p>
                            <span className="text-muted-foreground">Location:</span>{" "}
                            <span className="font-medium">{event.location}</span>
                          </p>
                        )}
                        {event.price && (
                          <p>
                            <span className="text-muted-foreground">Price:</span>{" "}
                            <span className="font-medium">₹{event.price}</span>
                          </p>
                        )}
                        {event.notes && (
                          <p className="text-muted-foreground italic mt-2">
                            "{event.notes}"
                          </p>
                        )}
                      </div>

                      {event.previous_event_id && (
                        <div className="mt-3 pt-3 border-t">
                          <p className="text-xs text-muted-foreground">
                            Previous Event ID: {event.previous_event_id.slice(0, 8)}...
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}

              {events.length === 0 && (
                <Card className="p-12 text-center">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No Journey Events</h3>
                  <p className="text-muted-foreground">
                    This product hasn't started its journey yet
                  </p>
                </Card>
              )}
            </div>

            {/* Blockchain Verification Badge */}
            <Card className="p-6 mt-8 bg-gradient-primary text-white">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                  <Award className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold mb-1">Blockchain Verified</h3>
                  <p className="text-white/90 text-sm">
                    All transactions are recorded on an immutable blockchain ledger, ensuring complete transparency and authenticity.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProductJourney;
