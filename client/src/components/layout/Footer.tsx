import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Radio, ArrowUpRight, Github, Twitter, Disc, Activity } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="relative mt-auto bg-swar-bg text-swar-text/85 border-t border-swar-border pt-16 pb-12 px-5 sm:px-8 lg:px-10 overflow-hidden z-20">
      <div className="w-full relative z-10 space-y-12">
        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand & Manifesto (Col 1-5) */}
          <div className="md:col-span-5 space-y-5">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-swar-surface border border-swar-brass/50 text-swar-brass flex items-center justify-center font-bold text-lg group-hover:border-swar-brass transition-colors duration-200">
                <span className="font-devanagari font-black text-xl">स्वर</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-2xl font-bold tracking-tight text-swar-text">
                  SWAR
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-swar-burgundy/20 text-swar-text border border-swar-burgundy/40">
                  STUDIO
                </span>
              </div>
            </Link>

            <p className="text-sm text-swar-muted max-w-md leading-relaxed font-sans">
              The collaborative workspace for independent Indian musicians. Find partners through musical compatibility, craft stems in a synchronized studio, lock 50/50 split sheets, and release with credited provenance.
            </p>

            {/* Live System Engine Status Pill */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-swar-surface border border-swar-border text-xs font-mono text-swar-muted">
                <span className="w-2 h-2 rounded-full bg-swar-brass" />
                <span>24-Bit Web Audio Studio</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-swar-surface border border-swar-border text-xs font-mono text-swar-muted">
                <Activity size={13} className="text-swar-brass" />
                <span>Authentic Member Directory</span>
              </div>
            </div>
          </div>

          {/* Column 2: Discover & Network */}
          <div className="md:col-span-2 space-y-4">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-swar-text">
              Discover
            </h4>
            <ul className="space-y-2.5 text-sm text-swar-muted">
              <li>
                <Link to="/explore?profession=Singer+%26+Vocalist" className="hover:text-swar-text transition-colors flex items-center gap-1 group">
                  <span>Vocalists & Singers</span>
                </Link>
              </li>
              <li>
                <Link to="/explore?profession=Lyricist" className="hover:text-swar-text transition-colors flex items-center gap-1 group">
                  <span>Lyricists & Songwriters</span>
                </Link>
              </li>
              <li>
                <Link to="/explore?profession=Music+Producer" className="hover:text-swar-text transition-colors flex items-center gap-1 group">
                  <span>Producers & Beat Makers</span>
                </Link>
              </li>
              <li>
                <Link to="/explore?profession=Guitarist" className="hover:text-swar-text transition-colors flex items-center gap-1 group">
                  <span>Guitarists & Strings</span>
                </Link>
              </li>
              <li>
                <Link to="/explore?tab=opportunities" className="hover:text-swar-text transition-colors flex items-center gap-1 text-swar-brass font-semibold group">
                  <span>Opportunities Board</span>
                  <ArrowUpRight size={12} className="opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Creative Suite */}
          <div className="md:col-span-2 space-y-4">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-swar-text">
              Creative Suite
            </h4>
            <ul className="space-y-2.5 text-sm text-swar-muted">
              <li><Link to="/studio" className="hover:text-swar-text transition-colors">Multitrack Studio (DAW)</Link></li>
              <li><Link to="/stage/challenges" className="hover:text-swar-text transition-colors">Sprint Challenges</Link></li>
              <li><Link to="/stage/relay" className="hover:text-swar-text transition-colors">Relay Tracks</Link></li>
              <li><Link to="/riyaz" className="hover:text-swar-text transition-colors">Riyaz & Tanpura Drone</Link></li>
              <li><Link to="/radio" className="hover:text-swar-text transition-colors">SWAR Collective Radio</Link></li>
              <li><Link to="/stage/listening-parties" className="hover:text-swar-text transition-colors">Listening Parties</Link></li>
            </ul>
          </div>

          {/* Column 4: Platform & Philosophy */}
          <div className="md:col-span-3 space-y-4">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-swar-text">
              The Collective Creed
            </h4>
            <div className="p-4 rounded-xl bg-swar-surface border border-swar-border space-y-2.5">
              <p className="text-xs text-swar-muted leading-relaxed italic font-serif">
                &ldquo;Great music is never made alone. Find your people, bring your ideas together, lock fair splits, and build lasting legacy.&rdquo;
              </p>
              <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-swar-muted">
                <span>50/50 Fair Split Standards</span>
                <span className="text-swar-brass font-bold">SHA-256 Sealed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Portfolio Note */}
        <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-sans text-swar-muted">
          <p>
            &copy; {new Date().getFullYear()} SWAR Collective. Designed & engineered for startup portfolio and independent musicians.
          </p>

          <div className="flex items-center gap-6">
            <Link to="/explore" className="hover:text-white transition-colors">Explore</Link>
            <Link to="/studio" className="hover:text-white transition-colors">Studio</Link>
            <Link to="/stage" className="hover:text-white transition-colors">Stage</Link>
            <Link to="/riyaz" className="hover:text-white transition-colors">Riyaz</Link>
            <a 
              href="https://github.com" 
              target="_blank" 
              rel="noreferrer" 
              className="text-swar-muted hover:text-white transition-colors flex items-center gap-1.5"
            >
              <Github size={14} />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
