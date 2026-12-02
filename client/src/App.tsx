import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { LandingPage } from './pages/LandingPage';
import { DiscoverPage } from './features/discover/DiscoverPage';
import { ArtistDetailPage } from './features/profile/ArtistDetailPage';
import { LoginPage } from './features/auth/LoginPage';
import { SignupPage } from './features/auth/SignupPage';
import { StageOverviewPage } from './features/stage/pages/StageOverviewPage';
import { ChallengesPage } from './features/stage/pages/ChallengesPage';
import { ChallengeDetailPage } from './features/stage/pages/ChallengeDetailPage';
import { ContestsPage } from './features/stage/pages/ContestsPage';
import { LeaderboardPage } from './features/stage/pages/LeaderboardPage';
import { DailyHubPage } from './features/daily/pages/DailyHubPage';
import { RiyazRoomPage } from './features/riyaz/RiyazRoomPage';
import { RadioPage } from './features/radio/RadioPage';
import { RelayTracksPage } from './features/relay/RelayTracksPage';
import { FeedbackSwapPage } from './features/engagement/FeedbackSwapPage';
import { HomeDashboardPage } from './features/home/HomeDashboardPage';
import { ReleasePage } from './features/release/ReleasePage';
import { SetuWidget } from './features/setu/SetuWidget';
import { SmoothScrollProvider } from './components/common/SmoothScrollProvider';
import { CustomCursor } from './components/common/CustomCursor';
import { NoiseOverlay } from './components/common/NoiseOverlay';
import { Preloader } from './components/common/Preloader';
import { PageTransition } from './components/common/PageTransition';
import { ScrollToTop } from './components/common/ScrollToTop';

// Lazy-loaded heavy components for optimal initial bundle performance
const TurntableScene = React.lazy(() => 
  import('./components/3d/TurntableScene').then(m => ({ default: m.TurntableScene }))
);
const StudioPage = React.lazy(() => 
  import('./features/studio/StudioPage').then(m => ({ default: m.StudioPage }))
);
const AdminDashboardPage = React.lazy(() => 
  import('./features/admin/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage }))
);
import { ListeningPartyModal } from './features/listening/ListeningPartyModal';

// Global Context Providers
import { ThemeProvider } from './context/ThemeContext';
import { AudioProvider } from './context/AudioContext';
import { SavedArtistsProvider } from './context/SavedArtistsContext';
import { ToastProvider } from './components/common/Toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RadioProvider } from './features/radio/RadioContext';
import { useKeyboardSwara } from './hooks/useKeyboardSwara';

const GlobalKeyboardHandler: React.FC = () => {
  useKeyboardSwara();
  return null;
};

const HomeRoute: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <HomeDashboardPage /> : <LandingPage />;
};

const ListeningPartyRoute: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <ListeningPartyModal isOpen={true} onClose={() => navigate('/stage')} />
    </div>
  );
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route 
          path="/" 
          element={
            <PageTransition>
              <HomeRoute />
            </PageTransition>
          } 
        />
        <Route 
          path="/home" 
          element={
            <PageTransition>
              <HomeDashboardPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/release/:id" 
          element={
            <PageTransition>
              <ReleasePage />
            </PageTransition>
          } 
        />
        <Route 
          path="/explore" 
          element={
            <PageTransition>
              <DiscoverPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/explore/:username" 
          element={
            <PageTransition>
              <ArtistDetailPage />
            </PageTransition>
          } 
        />

        {/* Daily AI Content & Quizzes */}
        <Route 
          path="/daily" 
          element={
            <PageTransition>
              <DailyHubPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/stage/daily" 
          element={
            <PageTransition>
              <DailyHubPage />
            </PageTransition>
          } 
        />

        {/* The Stage Routes */}
        <Route 
          path="/stage" 
          element={
            <PageTransition>
              <StageOverviewPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/stage/challenges" 
          element={
            <PageTransition>
              <ChallengesPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/stage/challenges/:id" 
          element={
            <PageTransition>
              <ChallengeDetailPage />
            </PageTransition>
          } 
        />
        <Route path="/stage/contests" element={<Navigate to="/stage/challenges" replace />} />
        <Route 
          path="/stage/leaderboard" 
          element={
            <PageTransition>
              <LeaderboardPage />
            </PageTransition>
          } 
        />

        {/* Studio & Collaboration Central Route */}
        <Route 
          path="/studio" 
          element={
            <PageTransition>
              <StudioPage />
            </PageTransition>
          } 
        />

        {/* Phase 5: Relay Tracks & Stacked Waveforms */}
        <Route 
          path="/relay" 
          element={
            <PageTransition>
              <RelayTracksPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/stage/relay" 
          element={
            <PageTransition>
              <RelayTracksPage />
            </PageTransition>
          } 
        />

        {/* Phase 5: Collective Radio Continuous Stream */}
        <Route 
          path="/radio" 
          element={
            <PageTransition>
              <RadioPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/stage/radio" 
          element={
            <PageTransition>
              <RadioPage />
            </PageTransition>
          } 
        />

        {/* Phase 5: Riyaz Room (Tanpura, Tempo & Taal Visualizer) */}
        <Route 
          path="/riyaz" 
          element={
            <PageTransition>
              <RiyazRoomPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/stage/riyaz" 
          element={
            <PageTransition>
              <RiyazRoomPage />
            </PageTransition>
          } 
        />

        {/* Phase 6: Feedback Swap (Merged into Studio as a tab) */}
        <Route path="/feedback-swap" element={<Navigate to="/studio?tab=feedback" replace />} />
        <Route path="/stage/feedback-swap" element={<Navigate to="/studio?tab=feedback" replace />} />

        {/* Phase 3: Listening Parties (Live synchronized collective playback) */}
        <Route 
          path="/stage/listening-parties" 
          element={
            <PageTransition>
              <ListeningPartyRoute />
            </PageTransition>
          } 
        />
        <Route 
          path="/stage/listening-party" 
          element={
            <PageTransition>
              <ListeningPartyRoute />
            </PageTransition>
          } 
        />
        <Route 
          path="/listening-parties" 
          element={
            <PageTransition>
              <ListeningPartyRoute />
            </PageTransition>
          } 
        />
        <Route 
          path="/listening-party" 
          element={
            <PageTransition>
              <ListeningPartyRoute />
            </PageTransition>
          } 
        />

        {/* Admin Management Route (Owner/Admin Only) */}
        <Route 
          path="/admin" 
          element={
            <PageTransition>
              <AdminDashboardPage />
            </PageTransition>
          } 
        />

        <Route path="/collaborations" element={<Navigate to="/studio" replace />} />
        <Route path="/dashboard/collaborations" element={<Navigate to="/studio" replace />} />
        <Route path="/dashboard/entries" element={<Navigate to="/studio?tab=projects" replace />} />
        <Route path="/dashboard/discover" element={<Navigate to="/explore" replace />} />
        <Route path="/dashboard/discover/:username" element={<Navigate to="/explore" replace />} />
        <Route 
          path="/login" 
          element={
            <PageTransition>
              <LoginPage />
            </PageTransition>
          } 
        />
        <Route 
          path="/signup" 
          element={
            <PageTransition>
              <SignupPage />
            </PageTransition>
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

const AppContent: React.FC = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-swar-bg text-swar-text selection:bg-swar-marigold selection:text-white font-sans transition-colors duration-300">
        <NoiseOverlay />
        <main className="min-h-screen">
          <React.Suspense fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-swar-accent border-t-transparent rounded-full animate-spin" />
            </div>
          }>
            <AnimatedRoutes />
          </React.Suspense>
        </main>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-swar-bg text-swar-text selection:bg-swar-marigold selection:text-white flex flex-col font-sans transition-colors duration-300">
      <Preloader />
      <CustomCursor />
      <NoiseOverlay />
      <GlobalKeyboardHandler />

      {/* 3D WebGL Turntable Layer (Lazy-Loaded) */}
      <React.Suspense fallback={null}>
        <TurntableScene />
      </React.Suspense>

      {/* Global Universal Header */}
      <Header />

      {/* Dynamic Routed Views */}
      <main className="flex-1">
        <React.Suspense fallback={
          <div className="min-h-[60vh] flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-swar-accent border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          <AnimatedRoutes />
        </React.Suspense>
      </main>

      {/* Global Footer (shown on subpages) */}
      <Footer />

      {/* Setu AI Floating Concierge Widget */}
      <SetuWidget />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AudioProvider>
        <RadioProvider>
          <SavedArtistsProvider>
            <ToastProvider>
              <AuthProvider>
                <BrowserRouter>
                  <ScrollToTop />
                  <SmoothScrollProvider>
                    <AppContent />
                  </SmoothScrollProvider>
                </BrowserRouter>
              </AuthProvider>
            </ToastProvider>
          </SavedArtistsProvider>
        </RadioProvider>
      </AudioProvider>
    </ThemeProvider>
  );
};
