import { Link } from 'react-router-dom'
import {
  Heart, BookHeart, Activity, Scale, Users, ShieldCheck, Download, ArrowRight, Check,
} from 'lucide-react'
import { PLANS } from '@/lib/plans'
import { APP, copyrightLine, entityWithAbn } from '@/config/app'

const FEATURES = [
  { icon: Activity, title: 'Daily care logs', body: 'Capture wellbeing, sleep, eating, mood and school in under two minutes a day.' },
  { icon: Heart, title: 'Health & medications', body: 'Keep the medication record, stock levels, appointments and incidents in one place.' },
  { icon: Scale, title: 'Court & case', body: 'Keep hearing dates, orders, contact visits and caseworker notes organised.' },
  { icon: BookHeart, title: 'Life story & memory box', body: 'Preserve the moments that matter so a child’s story travels with them.' },
  { icon: Users, title: 'Care network', body: 'One contact list for caseworkers, therapists, GPs, teachers and support workers.' },
  { icon: Download, title: 'Your data, exportable', body: 'Export everything to a portable file at any time — the record belongs to the child.' },
]

const STEPS = [
  { n: '1', title: 'Add a child to your care', body: 'Create a profile with the essentials — only for a child you are authorised to support.' },
  { n: '2', title: 'Log as you go', body: 'A couple of taps a day keeps a complete, time-stamped record.' },
  { n: '3', title: 'Travels with them', body: 'Export and hand over a clear record whenever a placement changes.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="px-5 py-4 flex items-center justify-between max-w-5xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Heart className="w-4 h-4 text-primary-foreground fill-current" />
          </div>
          <span className="font-semibold text-foreground">{APP.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/pricing" className="text-sm text-muted-foreground hover:text-foreground px-3 py-2">Pricing</Link>
          <Link to="/login" className="text-sm font-medium text-primary-foreground bg-primary rounded-xl px-4 py-2">Sign in</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="px-5 pt-10 pb-14 text-center max-w-2xl mx-auto">
        <span className="inline-block text-xs font-medium text-primary bg-primary/10 rounded-full px-3 py-1 mb-4">
          For foster &amp; kinship carers
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground font-merriweather leading-tight">
          Every child deserves a record that travels with them
        </h1>
        <p className="text-base text-muted-foreground mt-4 max-w-xl mx-auto">
          {APP.description}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-7">
          <Link to="/login" className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl px-6 py-3 font-medium">
            Get started free <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/pricing" className="inline-flex items-center justify-center gap-2 border border-border rounded-xl px-6 py-3 font-medium text-foreground">
            See pricing
          </Link>
        </div>
        <p className="text-xs text-muted-foreground mt-3">Free forever for one child. No credit card required.</p>
      </section>

      {/* Features */}
      <section className="px-5 py-12 bg-card/50 border-y border-border">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground text-center font-merriweather">Everything in one portable record</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-card rounded-2xl border border-border p-5">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground">{f.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-5 py-14 max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-foreground text-center font-merriweather">How it works</h2>
        <div className="grid sm:grid-cols-3 gap-6 mt-8">
          {STEPS.map((s) => (
            <div key={s.n} className="text-center">
              <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center mx-auto mb-3">{s.n}</div>
              <h3 className="font-semibold text-foreground">{s.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="px-5 py-12 bg-card/50 border-y border-border">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground text-center font-merriweather">Simple pricing</h2>
          <p className="text-sm text-muted-foreground text-center mt-1">In Australian dollars. Free forever for one child.</p>
          <div className="grid sm:grid-cols-3 gap-4 mt-8">
            {PLANS.map((p) => (
              <div key={p.id} className={`bg-card rounded-2xl border p-5 ${p.highlighted ? 'border-primary' : 'border-border'}`}>
                <h3 className="font-bold text-foreground">{p.name}</h3>
                <p className="text-2xl font-bold text-foreground mt-1">{p.priceLabel}<span className="text-sm font-normal text-muted-foreground">{p.priceSuffix || ''}</span></p>
                <ul className="mt-3 space-y-1.5">
                  {p.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="text-center mt-6">
            <Link to="/pricing" className="text-sm text-primary underline">Full pricing details</Link>
          </div>
        </div>
      </section>

      {/* Trust — testimonials are placeholders; do not present as real */}
      <section className="px-5 py-14 max-w-3xl mx-auto text-center">
        <ShieldCheck className="w-8 h-8 text-primary mx-auto mb-3" />
        <h2 className="text-xl font-bold text-foreground font-merriweather">Built for the people who show up every day</h2>
        <p className="text-sm text-muted-foreground mt-2">
          KinCare keeps sensitive records private to the carer who creates them, transmitted over encrypted connections.
        </p>
        <div className="mt-6 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
          TESTIMONIAL PLACEHOLDER — replace with a real, attributable customer quote before launch.
          Do not publish fabricated testimonials or statistics.
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-12 text-center">
        <Link to="/login" className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl px-6 py-3 font-medium">
          Start your free record <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      <footer className="px-5 py-8 border-t border-border text-center">
        <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground mb-2">
          <Link to="/legal/terms" className="hover:text-foreground">Terms</Link>
          <Link to="/legal/privacy" className="hover:text-foreground">Privacy</Link>
          <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
        </div>
        <p className="text-[10px] text-muted-foreground">{copyrightLine}</p>
        <p className="text-[10px] text-muted-foreground mt-0.5">A product of {entityWithAbn}</p>
      </footer>
    </div>
  )
}
