import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Scan, Sprout, LogOut, Search, Camera } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import jsQR from "jsqr";
import { extractProductIdFromQr } from "@/lib/qr";
import { useToast } from "@/hooks/use-toast";

const Consumer = () => {
  const [user, setUser] = useState<any>(null);
  const [qrCode, setQrCode] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scanAnimationRef = useRef<number | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    checkUser();
    loadRecentProducts();

    // cleanup camera when component unmounts (always stop to ensure tracks are closed)
    return () => {
      // call stopCamera directly to stop any running streams/animations
      stopCamera();
    };
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setUser(user);
    }
  };

  const loadRecentProducts = async () => {
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(6);
    
    setProducts(data || []);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  // Accept an optional value so callers (camera/file) can pass the scanned value directly
  const handleScan = async (value?: string) => {
    const source = (value ?? qrCode ?? "").trim();
    if (!source) {
      toast({
        title: t('auth.error'),
        description: t('consumer.enterQr'),
        variant: "destructive",
      });
      return;
    }

    const cleaned = source;
    // try exact match on qr_code first
    let { data } = await supabase
      .from("products")
      .select("id")
      .eq("qr_code", cleaned)
      .maybeSingle();

    // If not found, maybe the QR contains a frontend URL like /product/{id}
    if (!data) {
      const id = extractProductIdFromQr(cleaned);
      if (id) {
        const res = await supabase.from('products').select('id').eq('id', id).maybeSingle();
        data = res.data || null;
      }
    }

    if (data) {
      navigate(`/product/${data.id}`);
    } else {
      toast({
        title: t('consumer.notFoundTitle'),
        description: t('consumer.notFoundDesc'),
        variant: "destructive",
      });
    }
  };

  const handleFileUpload = async (file?: File) => {
    try {
      const f = file;
      if (!f) return;
      setUploading(true);
      const imgData = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        const reader = new FileReader();
        reader.onload = () => (img.src = reader.result as string);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(f);
      });

      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = imgData.width;
      canvas.height = imgData.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D not supported');
      ctx.drawImage(imgData, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, canvas.width, canvas.height);
      if (code && code.data) {
        setQrCode(code.data);
        // call handleScan with the scanned value directly to avoid race with state
        await handleScan(code.data);
      } else {
        toast({ title: t('consumer.notFoundTitle'), description: t('consumer.noQrInImage'), variant: 'destructive' });
      }
    } catch (err: any) {
        toast({ title: t('auth.error'), description: err.message || String(err), variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast({ title: t('auth.error'), description: t('consumer.cameraNotSupported'), variant: 'destructive' });
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setScanning(true);
      scanLoop();
    } catch (err: any) {
      toast({ title: t('consumer.cameraError'), description: err.message || String(err), variant: 'destructive' });
    }
  };

  const stopCamera = async () => {
    setScanning(false);
    if (scanAnimationRef.current) {
      cancelAnimationFrame(scanAnimationRef.current);
      scanAnimationRef.current = null;
    }
    const _video = videoRef.current;
    if (_video && _video.srcObject) {
      const stream = _video.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      _video.srcObject = null;
    }
  };

  const scanLoop = () => {
    const vid = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    if (!vid) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    if (canvas.width === 0 || canvas.height === 0) {
      scanAnimationRef.current = requestAnimationFrame(scanLoop);
      return;
    }
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, canvas.width, canvas.height);
    if (code && code.data) {
      setQrCode(code.data);
      stopCamera();
      // call handleScan with value immediately to avoid waiting for state update
      handleScan(code.data);
      return;
    }
    scanAnimationRef.current = requestAnimationFrame(scanLoop);
  };

  return (
    <div className="min-h-screen bg-muted">
      {/* Header */}
      <header className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sprout className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">{t('consumer.trackTitle')}</h1>
          </div>
          {user && (
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              {t('profile.logout')}
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        {/* Scanner Section */}
        <div className="max-w-2xl mx-auto mb-16">
          <Card className="p-8 text-center">
            <div className="w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-6">
              <Scan className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">{t('consumer.scanTitle')}</h2>
            <p className="text-muted-foreground mb-8">{t('consumer.scanDesc')}</p>
            
            <div className="flex gap-3">
              <Input
                placeholder={t('consumer.placeholder')}
                value={qrCode}
                onChange={(e) => setQrCode(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleScan()}
                className="text-lg"
              />
              <Button onClick={handleScan} size="lg">
                <Search className="w-5 h-5 mr-2" />
                {t('consumer.trackBtn')}
              </Button>
            </div>
            <div className="mt-4 flex gap-2 items-center justify-center">
              {/* Hidden file input triggered from buttons for gallery or desktop */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
              <Button size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
                {uploading ? t('btn.processing') : t('consumer.uploadImage')}
              </Button>
              {/* Separate button for explicit gallery pick on mobile (same underlying input) */}
              <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
                {t('consumer.uploadGallery')}
              </Button>
              {!scanning ? (
                <Button size="sm" variant="outline" onClick={() => startCamera()}>
                  <Camera className="w-4 h-4 mr-2" />
                  {t('consumer.scanWithCamera')}
                </Button>
              ) : (
                <Button size="sm" variant="destructive" onClick={() => stopCamera()}>
                  {t('consumer.stopCamera')}
                </Button>
              )}
            </div>
            <div className="mt-4 flex flex-col items-center justify-center">
              <video ref={videoRef} className={`max-w-full max-h-80 ${scanning ? '' : 'hidden'}`} muted playsInline />
              {scanning && <div className="mt-2 text-sm text-muted-foreground">Scanning with camera...</div>}
              <canvas ref={canvasRef} className="hidden"></canvas>
            </div>
          </Card>
        </div>

        {/* Recent Products */}
        <div>
          <h3 className="text-2xl font-bold mb-6">Browse Recent Products</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <Card
                key={product.id}
                className="p-6 hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => navigate(`/product/${product.id}`)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="text-xl font-semibold">{product.name}</h4>
                    <p className="text-sm text-muted-foreground capitalize">
                      {product.category}
                    </p>
                  </div>
                  <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                    Grade {product.quality_grade}
                  </span>
                </div>

                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Origin:</span>
                    <span className="font-medium">{product.farm_location}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Price:</span>
                    <span className="font-medium">₹{product.price}/{product.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Harvested:</span>
                    <span className="font-medium">
                      {new Date(product.harvest_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <Button variant="outline" className="w-full">
                  View Full Journey
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Consumer;
