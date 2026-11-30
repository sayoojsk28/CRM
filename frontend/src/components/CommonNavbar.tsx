
import { Link } from "react-router";

export default function CommonNavbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <nav className="mx-auto flex h-[82px] max-w-[1440px] items-center px-6 sm:px-10 lg:px-16">
        <Link
          to="/"
          className="text-3xl font-extrabold tracking-tight text-slate-900"
        >
          CAMERIN<span className="text-violet-600">.</span>
        </Link>
      </nav>
    </header>
  );
}
