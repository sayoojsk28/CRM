
import { Link } from "react-router";

const features = [
  {
    number: "01",
    icon: "👥",
    title: "Client Management",
    description:
      "Manage client information, workspaces and team assignments in one organized workspace.",
  },
  {
    number: "02",
    icon: "📅",
    title: "Content Planning",
    description:
      "Plan social media content, organize publishing schedules and stay ahead of deadlines.",
  },
  {
    number: "03",
    icon: "📢",
    title: "Campaign Management",
    description:
      "Coordinate marketing campaigns and keep every activity connected and organized.",
  },
  {
    number: "04",
    icon: "📊",
    title: "Reports & Analytics",
    description:
      "Track performance, understand progress and make informed business decisions.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-hidden bg-white text-gray-900">

      {/* Navbar */}
      <header className="fixed left-0 top-0 z-50 w-full border-b border-white/10 bg-slate-950/90 shadow-lg shadow-black/5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link to="/" className="text-2xl font-extrabold tracking-tight text-white">
            CAMERIN<span className="text-blue-400">.</span>
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            {["Home", "About", "Features", "Contact"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="text-base font-medium text-gray-300 transition hover:text-blue-400"
              >
                {item}
              </a>
            ))}
          </nav>

          <Link
            to="/login"
            className="rounded-lg bg-blue-500 px-5 py-2.5 text-base font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400"
          >
            Login →
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section
        id="home"
        className="relative flex min-h-screen items-center overflow-hidden bg-gradient-to-br from-white via-violet-50 to-blue-50 pt-24"
      >
        {/* Background decoration */}
        <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-violet-200/40 blur-[120px]" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-blue-200/40 blur-[120px]" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2">

          {/* Left Content */}
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-violet-500" />
              <span className="text-sm font-bold tracking-[0.18em] text-violet-700">
                CAMERIN INNOVATE
              </span>
            </div>

            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.12] tracking-tight text-slate-900 md:text-6xl xl:text-7xl">
              Work Smarter.
              <span className="mt-2 block bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
                Grow Together.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-lg leading-8 text-gray-500 md:text-xl">
              Simplify client management and digital marketing with one
              connected workspace. Plan, organize and manage your workflow
              with clarity.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/login"
                className="rounded-xl bg-violet-600 px-7 py-4 text-base font-semibold text-white shadow-lg shadow-violet-500/20 transition duration-300 hover:-translate-y-1 hover:bg-violet-700"
              >
                Get Started <span className="ml-2">→</span>
              </Link>

              <a
                href="#features"
                className="rounded-xl border border-gray-200 bg-white/80 px-7 py-4 text-base font-semibold text-gray-700 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:text-violet-700"
              >
                Explore More
              </a>
            </div>

            <div className="mt-12 flex items-center gap-3">
              <div className="flex -space-x-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-violet-100 text-sm">✦</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-blue-100 text-sm">◎</div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-pink-100 text-sm">↗</div>
              </div>
              <p className="text-base text-gray-500">
                <span className="font-semibold text-slate-800">Everything connected.</span>
                <br />
                One seamless workspace.
              </p>
            </div>
          </div>

          {/* Right Visual */}
          <div className="relative mx-auto flex min-h-[420px] w-full max-w-xl items-center justify-center">

            {/* Soft glow */}
            <div className="absolute h-80 w-80 rounded-full bg-violet-200/60 blur-3xl" />

            {/* Main visual canvas */}
            <div className="relative flex h-[340px] w-[340px] items-center justify-center rounded-[3rem] border border-white/80 bg-white/50 shadow-2xl shadow-violet-200/40 backdrop-blur-sm sm:h-[410px] sm:w-[410px]">

              {/* Abstract rings */}
              <div className="absolute h-[290px] w-[290px] rounded-full border border-violet-200/70 sm:h-[350px] sm:w-[350px]" />
              <div className="absolute h-[220px] w-[220px] rounded-full border border-blue-200/70 sm:h-[270px] sm:w-[270px]" />

              {/* Center shape */}
              <div className="relative flex h-36 w-36 rotate-[-8deg] items-center justify-center rounded-[2.5rem] bg-gradient-to-br from-violet-600 via-purple-500 to-blue-500 shadow-2xl shadow-violet-500/30 sm:h-44 sm:w-44">
                <div className="rotate-[8deg] text-center text-white">
                  <span className="text-6xl sm:text-7xl">✳</span>
                  <p className="mt-1 text-[10px] font-bold tracking-[0.3em]">
                    CAMERIN
                  </p>
                </div>
              </div>

              {/* Floating elements */}
              <div className="absolute right-0 top-12 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-xl shadow-gray-200/70 sm:-right-5">
                <span className="bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">◎</span>
              </div>

              <div className="absolute bottom-12 left-0 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-xl shadow-gray-200/70 sm:-left-5">
                <span className="font-bold text-blue-600">f</span>
              </div>

              <div className="absolute bottom-8 right-12 flex h-11 w-11 items-center justify-center rounded-full bg-violet-100 text-violet-600 shadow-lg">
                ✦
              </div>

              <div className="absolute left-12 top-8 h-3 w-3 rounded-full bg-blue-400" />
              <div className="absolute bottom-20 left-16 h-2 w-2 rounded-full bg-pink-400" />
            </div>

            {/* Floating label */}
            <div className="absolute bottom-2 right-2 rounded-2xl border border-white bg-white/90 px-5 py-3 shadow-xl shadow-gray-200/60 sm:bottom-0 sm:right-0">
              <p className="text-sm text-gray-400">Your business</p>
              <p className="mt-1 text-base font-bold text-slate-800">
                One Connected Platform
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* About */}
      <section id="about" className="relative bg-white py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2">

          <div>
            <p className="mb-4 text-base font-bold uppercase tracking-[0.2em] text-blue-600">
              About Camerin
            </p>

            <h2 className="text-3xl font-extrabold leading-tight text-slate-900 md:text-5xl">
              Bringing Every Part of Your Workflow Together.
            </h2>
          </div>

          <div>
            <p className="text-lg leading-8 text-gray-500">
              Camerin Innovate provides a centralized workspace for managing
              client relationships and digital marketing activities. The
              platform brings essential business operations together, helping
              teams coordinate their work, collaborate with clients and
              manage processes more efficiently.
            </p>

            <a
              href="#features"
              className="mt-7 inline-flex items-center gap-2 text-base font-semibold text-blue-600 transition hover:gap-4"
            >
              Discover what we offer <span>→</span>
            </a>
          </div>

        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-slate-50 py-28">
        <div className="mx-auto max-w-7xl px-6">

          <div className="mx-auto mb-16 max-w-2xl text-center">
            <p className="mb-4 text-base font-bold uppercase tracking-[0.2em] text-blue-600">
              What We Offer
            </p>

            <h2 className="text-3xl font-extrabold text-slate-900 md:text-5xl">
              Everything You Need.
              <span className="block text-blue-600">All in One Place.</span>
            </h2>

            <p className="mt-5 text-lg leading-8 text-gray-500">
              Powerful tools to organize your business activities and
              create a more connected working experience.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-7 transition duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-2xl hover:shadow-blue-900/10"
              >
                <div className="mb-8 flex items-center justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl transition duration-300 group-hover:bg-blue-500 group-hover:scale-110">
                    {feature.icon}
                  </div>
                  <span className="text-base font-bold text-gray-300">
                    {feature.number}
                  </span>
                </div>

                <h3 className="mb-3 text-xl font-bold text-slate-900">
                  {feature.title}
                </h3>

                <p className="text-base leading-7 text-gray-500">
                  {feature.description}
                </p>

                <div className="absolute bottom-0 left-0 h-1 w-0 bg-blue-500 transition-all duration-300 group-hover:w-full" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact / CTA */}
      <section id="contact" className="bg-white px-6 py-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-slate-950 px-8 py-20 text-center shadow-2xl md:px-16">

          <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-blue-600/30 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-indigo-600/30 blur-[100px]" />

          <div className="relative">
            <p className="mb-5 text-base font-bold uppercase tracking-[0.2em] text-blue-400">
              Get Started
            </p>

            <h2 className="mx-auto max-w-3xl text-3xl font-extrabold text-white md:text-5xl">
              Ready to Make Your Workflow Simpler?
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-gray-400">
              Access your Camerin workspace and bring your business
              activities together in one place.
            </p>

            <Link
              to="/login"
              className="mt-9 inline-block rounded-xl bg-blue-500 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-blue-500/20 transition hover:-translate-y-1 hover:bg-blue-400"
            >
              Login to Your Workspace →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">

          <div>
            <Link to="/" className="text-xl font-extrabold text-white">
              CAMERIN<span className="text-blue-400">.</span>
            </Link>
            <p className="mt-2 text-sm text-gray-500">
              A smarter way to manage your workflow.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-base text-gray-400">
            <a href="#home" className="transition hover:text-blue-400">Home</a>
            <a href="#about" className="transition hover:text-blue-400">About</a>
            <a href="#features" className="transition hover:text-blue-400">Features</a>
            <a href="#contact" className="transition hover:text-blue-400">Contact</a>
          </div>

          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} Camerin Innovate
          </p>

        </div>
      </footer>

    </div>
  );
}
