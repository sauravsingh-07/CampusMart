import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  GraduationCap,
  ShieldCheck,
  MessageSquare,
  Search,
  Camera,
  MapPin,
  ArrowRight,
  Sparkles,
  Users,
  Lock,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';

export function LandingPage() {
  const { session } = useAuth();

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/80 backdrop-blur-lg dark:border-gray-800 dark:bg-gray-950/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo size="md" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {session ? (
              <Link to="/browse" className="btn-primary">
                Go to Marketplace <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost hidden sm:inline-flex">
                  Sign In
                </Link>
                <Link to="/signup" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/4 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl dark:bg-brand-900/20" />
          <div className="absolute right-1/4 top-40 h-96 w-96 rounded-full bg-accent-200/30 blur-3xl dark:bg-accent-900/10" />
        </div>
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-sm font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-300">
              <Sparkles className="h-4 w-4" />
              Exclusively for verified college students
            </div>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-6xl lg:text-7xl text-balance">
              Buy. Sell. Connect.{' '}
              <span className="text-brand-600 dark:text-brand-400">On Campus.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600 dark:text-gray-300 text-balance">
              The trusted marketplace built exclusively for college students. Find deals on books, electronics, furniture, and more — all from students on your campus.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link to="/browse" className="btn-primary w-full sm:w-auto">
                <Search className="h-5 w-5" />
                Browse Items
              </Link>
              <Link to="/sell" className="btn-outline w-full sm:w-auto">
                <Camera className="h-5 w-5" />
                Sell an Item
              </Link>
            </div>
            <p className="mt-6 text-sm text-gray-400 dark:text-gray-500">
              Your Campus. Your Marketplace.
            </p>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group card p-6 transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
            >
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-brand-100 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white dark:bg-brand-900/40 dark:text-brand-400">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">{feature.title}</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why CampusMart */}
      <section className="bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl text-balance">
                Why CampusMart?
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
                Students shouldn't have to search through random marketplaces to find college-specific items. CampusMart connects you directly with verified students on your campus.
              </p>
              <div className="mt-8 space-y-4">
                {reasons.map((reason) => (
                  <div key={reason.title} className="flex items-start gap-4">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-400">
                      <reason.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">{reason.title}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{reason.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="card overflow-hidden p-0">
                <div className="bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white">
                  <ShoppingBag className="h-12 w-12" />
                  <h3 className="mt-4 text-xl font-bold">A marketplace you can trust</h3>
                  <p className="mt-2 text-sm text-brand-50">
                    Every user is verified through their college email. No strangers, no spam — just students helping students.
                  </p>
                </div>
                <div className="space-y-4 p-8">
                  {stats.map((stat) => (
                    <div key={stat.label} className="flex items-center justify-between border-b border-gray-100 pb-4 last:border-0 last:pb-0 dark:border-gray-800">
                      <span className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</span>
                      <span className="font-bold text-gray-900 dark:text-white">{stat.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-8 py-16 text-center text-white">
          <div className="absolute inset-0 opacity-10">
            <GraduationCap className="absolute -right-10 -top-10 h-64 w-64" />
          </div>
          <h2 className="relative font-display text-3xl font-extrabold sm:text-4xl text-balance">
            Ready to join your campus marketplace?
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-brand-50">
            Sign up with your college email and start buying and selling in minutes.
          </p>
          <div className="relative mt-8 flex justify-center">
            <Link to="/signup" className="btn bg-white text-brand-700 hover:bg-brand-50">
              Create Free Account <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <Logo size="sm" />
            <p className="text-sm text-gray-400 dark:text-gray-500">
              Your Campus. Your Marketplace.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

const features = [
  {
    icon: ShieldCheck,
    title: 'Verified College Students',
    description: 'Every member is verified through their official college email. Only real students, no fake accounts.',
  },
  {
    icon: MapPin,
    title: 'Buy & Sell Locally',
    description: 'Find items from students on your campus. No shipping, no hassle — meet and exchange on campus.',
  },
  {
    icon: MessageSquare,
    title: 'Private Student Chat',
    description: 'Contact sellers through our private in-app messaging. Your phone number stays private.',
  },
  {
    icon: Camera,
    title: 'Easy Listing',
    description: 'Snap photos, set a price, and publish in under a minute. Selling has never been simpler.',
  },
  {
    icon: Lock,
    title: 'Safe Campus Marketplace',
    description: 'RLS-secured database, protected routes, and no public personal information. Your data is safe.',
  },
  {
    icon: Users,
    title: 'College Community',
    description: 'Connect with fellow students across verified colleges. Build trust within your academic community.',
  },
];

const reasons = [
  {
    icon: Search,
    title: 'Find what you need fast',
    description: 'Search across titles, descriptions, and categories. Filter by price, condition, and college.',
  },
  {
    icon: ShieldCheck,
    title: 'Trust through verification',
    description: 'Only students with verified college emails can join. No random sellers or buyers.',
  },
  {
    icon: MessageSquare,
    title: 'Chat without sharing numbers',
    description: 'All communication happens through our private chat. Your contact info stays yours.',
  },
];

const stats = [
  { label: 'Verified Colleges', value: '5+' },
  { label: 'Categories', value: '11' },
  { label: 'Max Photos per Listing', value: '5' },
  { label: 'Real-time Chat', value: 'Yes' },
];
