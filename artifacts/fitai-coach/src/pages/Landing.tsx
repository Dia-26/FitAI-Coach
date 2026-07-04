import { Activity, ArrowRight, Zap, Target, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export function LandingPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background selection:bg-primary/30">
      <header className="flex items-center justify-between px-6 py-4 md:px-12 md:py-6 border-b border-white/5 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Activity className="w-7 h-7 text-primary" />
          <span className="font-bold text-xl tracking-tight text-foreground">FitAI Coach</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/sign-in">
            <Button variant="ghost" className="hidden sm:inline-flex" data-testid="link-sign-in">
              Sign In
            </Button>
          </Link>
          <Link href="/sign-up">
            <Button className="rounded-full shadow-lg shadow-primary/25" data-testid="button-get-started-nav">
              Get Started
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center">
        {/* Hero Section */}
        <section className="w-full px-6 py-20 md:py-32 flex flex-col items-center text-center relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/10 blur-[120px] rounded-full pointer-events-none -z-10" />
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-sm font-medium mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Zap className="w-4 h-4 text-primary fill-primary" />
            <span>Smarter training, faster results.</span>
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tighter max-w-4xl leading-[1.1] mb-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-150">
            Your Personal <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">AI Trainer</span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
            Intelligent workout planning, personalized guidance, and relentless motivation. FitAI Coach adapts to your body, your goals, and your life.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-500">
            <Link href="/sign-up">
              <Button size="lg" className="rounded-full h-14 px-8 text-lg font-semibold shadow-xl shadow-primary/20 w-full sm:w-auto group" data-testid="button-get-started-hero">
                Start Training Free
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button size="lg" variant="outline" className="rounded-full h-14 px-8 text-lg font-semibold w-full sm:w-auto" data-testid="button-login-hero">
                I already have an account
              </Button>
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="w-full px-6 py-24 bg-secondary/30">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
            <div className="bg-card p-8 rounded-3xl border shadow-sm">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Hyper-Personalized</h3>
              <p className="text-muted-foreground leading-relaxed">
                Workouts generated uniquely for your body type, fitness level, and available equipment. No cookie-cutter plans.
              </p>
            </div>
            
            <div className="bg-card p-8 rounded-3xl border shadow-sm">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Adaptive Progression</h3>
              <p className="text-muted-foreground leading-relaxed">
                As you get stronger, the AI pushes you harder. Dynamic progressive overload to ensure you never plateau.
              </p>
            </div>
            
            <div className="bg-card p-8 rounded-3xl border shadow-sm">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
                <Activity className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Instant Feedback</h3>
              <p className="text-muted-foreground leading-relaxed">
                Log your sets, track your streaks, and see your progress in real-time. Your coach is always watching.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-12 px-6 bg-card">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            <span className="font-bold text-lg">FitAI Coach</span>
          </div>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} FitAI Coach. Built for serious progress.</p>
        </div>
      </footer>
    </div>
  );
}
