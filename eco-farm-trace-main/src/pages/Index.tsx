import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Scan, Users, TrendingUp } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";
import { useTranslation } from "@/lib/i18n";

const Index = () => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroBg})` }}
        >
          <div className="absolute inset-0 bg-gradient-hero opacity-90"></div>
        </div>
        
        <div className="relative z-10 container mx-auto px-4 text-center text-white">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-fade-in">
            {t('index.hero.title')}
          </h1>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto opacity-95">
            {t('index.hero.subtitle')}
          </p>
          <p className="text-lg mb-12 max-w-2xl mx-auto opacity-90">
            {t('index.hero.description')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="text-lg px-8 py-6">
                {t('index.cta.getStarted')}
              </Button>
            </Link>
            <Link to="/track">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6 bg-white/10 hover:bg-white/20 border-white/30 text-white">
                {t('index.cta.trackProduct')}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">
            {t('index.features.title')}
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="p-8 text-center hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{t('index.feature.blockchain.title')}</h3>
              <p className="text-muted-foreground">
                {t('index.feature.blockchain.desc')}
              </p>
            </Card>

            <Card className="p-8 text-center hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-gradient-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                <Scan className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{t('index.feature.qr.title')}</h3>
              <p className="text-muted-foreground">
                {t('index.feature.qr.desc')}
              </p>
            </Card>

            <Card className="p-8 text-center hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{t('index.feature.fair.title')}</h3>
              <p className="text-muted-foreground">
                {t('index.feature.fair.desc')}
              </p>
            </Card>

            <Card className="p-8 text-center hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-gradient-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{t('index.feature.quality.title')}</h3>
              <p className="text-muted-foreground">
                {t('index.feature.quality.desc')}
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">
            {t('index.how.title')}
          </h2>
          
          <div className="max-w-4xl mx-auto space-y-12">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-shrink-0 w-16 h-16 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-2xl font-bold">
                1
              </div>
              <div>
                <h3 className="text-2xl font-semibold mb-2">Farmers Register Produce</h3>
                <p className="text-muted-foreground">
                  Farmers add their produce to the platform with details like price, quality grade, and farm location. A unique QR code is generated for each batch.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-shrink-0 w-16 h-16 bg-secondary text-secondary-foreground rounded-full flex items-center justify-center text-2xl font-bold">
                2
              </div>
              <div>
                <h3 className="text-2xl font-semibold mb-2">Supply Chain Updates</h3>
                <p className="text-muted-foreground">
                  As produce moves through distributors and retailers, each stakeholder updates the product journey on the blockchain.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-shrink-0 w-16 h-16 bg-accent text-accent-foreground rounded-full flex items-center justify-center text-2xl font-bold">
                3
              </div>
              <div>
                <h3 className="text-2xl font-semibold mb-2">Consumers Verify</h3>
                <p className="text-muted-foreground">
                  Consumers scan the QR code to see the complete journey, including origin, quality certifications, and pricing history.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-hero text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">
            {t('index.cta.ready')}
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto opacity-95">
            {t('index.cta.join')}
          </p>
          <Link to="/auth">
            <Button size="lg" variant="secondary" className="text-lg px-8 py-6">
              {t('index.cta.startNow')}
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-muted">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; 2025 AgriChain. Building trust in agricultural supply chains.</p>
          <p className="text-sm mt-2">Created by Anshul, Shivam, Gokul, Abhinandan</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
