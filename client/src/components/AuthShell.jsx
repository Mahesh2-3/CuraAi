import { Activity, ShieldCheck, FileText, MapPin } from "lucide-react";

const FEATURES = [
  {
    icon: Activity,
    title: "Profile-aware guidance",
    desc: "Tailors every response to your age, allergies, and medical preferences.",
  },
  {
    icon: FileText,
    title: "Structured health summaries",
    desc: "Track 7-day, 30-day, and overall health insights in one clean timeline.",
  },
  {
    icon: MapPin,
    title: "Care when you need it",
    desc: "Locate nearby hospitals and open navigation directions instantly.",
  },
];

export default function AuthShell({ title, subtitle, step, totalSteps, children, footer }) {
  return (
    <div className="min-h-screen w-full app-bg flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden surface-card shadow-[0_24px_80px_-20px_rgba(0,0,0,0.75)] animate-fade-up">
        {/* Left Brand Showcase */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 bg-gradient-to-br from-teal-950/70 via-[#0D1726] to-[#0B0F17] border-r border-white/[0.06] relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-teal-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-10">
              <img
                src="/images/logo.png"
                alt="CuraAi"
                className="w-10 h-10 rounded-xl border border-white/10 object-cover"
              />
              <div>
                <p className="font-display font-bold text-lg text-white leading-none">
                  CuraAi
                </p>
                <p className="text-[11px] uppercase tracking-[0.18em] text-teal-400/90 mt-1">
                  Personal Health Studio
                </p>
              </div>
            </div>

            <h2 className="font-display text-3xl font-bold text-white leading-tight mb-4">
              Thoughtful health guidance, built around you.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-8">
              Organize symptoms, monitor conditions over time, and prepare clearer questions before speaking with a clinician.
            </p>

            <div className="space-y-5">
              {FEATURES.map((item) => {
                const FeatureIcon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-teal-500/10 border border-teal-400/20 flex items-center justify-center shrink-0">
                      <FeatureIcon size={17} className="text-teal-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-100">{item.title}</p>
                      <p className="text-xs text-slate-400 leading-relaxed mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 pt-8 mt-8 border-t border-white/[0.06] flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={15} className="text-teal-400 shrink-0" />
            <span>Private by design · For informational guidance only</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-6 lg:hidden">
            <img
              src="/images/logo.png"
              alt="CuraAi"
              className="w-9 h-9 rounded-xl border border-white/10 object-cover"
            />
            <span className="font-display font-bold text-lg text-white">CuraAi</span>
          </div>

          {totalSteps > 1 && (
            <div className="flex items-center gap-2 mb-5">
              {Array.from({ length: totalSteps }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx + 1 <= step ? "w-10 bg-teal-400" : "w-6 bg-white/10"
                  }`}
                />
              ))}
              <span className="text-xs text-slate-400 ml-1 tabular-nums">
                Step {step} of {totalSteps}
              </span>
            </div>
          )}

          <div className="mb-7">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-1.5">
              {title}
            </h1>
            <p className="text-sm text-slate-400">{subtitle}</p>
          </div>

          {children}

          {footer && (
            <div className="mt-7 pt-6 border-t border-white/[0.06] text-center text-sm text-slate-400">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
