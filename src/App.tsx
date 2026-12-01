import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Nav from './components/Nav';
import IdentityBar from './components/IdentityBar';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import Home from './pages/Home';
import Page from './pages/Page';
import StaffDirectory from './pages/StaffDirectory';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import Events from './pages/Events';
import Voices from './pages/Voices';
import VoiceEntry from './pages/VoiceEntry';
import Inquire from './pages/Inquire';
import Visit from './pages/Visit';

// The admin screens (text editor, drag and drop, etc.) are big and only staff
// use them, so they download only when someone opens /admin.
const AdminLayout = lazy(() => import('./admin/AdminLayout'));
const Dashboard = lazy(() => import('./admin/Dashboard'));
const PagesEditor = lazy(() => import('./admin/PagesEditor'));
const PageSectionsEditor = lazy(() => import('./admin/PageSectionsEditor'));
const BlogEditor = lazy(() => import('./admin/BlogEditor'));
const StaffEditor = lazy(() => import('./admin/StaffEditor'));
const EventsEditor = lazy(() => import('./admin/EventsEditor'));
const VoicesEditor = lazy(() => import('./admin/VoicesEditor'));
const TestimonialsEditor = lazy(() => import('./admin/TestimonialsEditor'));
const HeroSlidesEditor = lazy(() => import('./admin/HeroSlidesEditor'));
const SettingsEditor = lazy(() => import('./admin/SettingsEditor'));
const FormsInbox = lazy(() => import('./admin/FormsInbox'));
const AdminAssistant = lazy(() => import('./admin/AdminAssistant'));

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <IdentityBar />
      {children}
      <ChatWidget />
      <Footer />
    </>
  );
}

// Every CMS-driven static page under its locked nav section
const staticPages = [
  ['/about/about-st-marks', 'about-st-marks'],
  ['/about/statement-of-faith', 'statement-of-faith'],
  ['/programs/programs-overview', 'programs-overview'],
  ['/programs/early-childhood-education', 'early-childhood-education'],
  ['/programs/foundations', 'foundations'],
  ['/programs/lower-elementary', 'lower-elementary'],
  ['/programs/upper-elementary', 'upper-elementary'],
  ['/programs/middle-school', 'middle-school'],
  ['/programs/christian-classical-education', 'christian-classical-education'],
  ['/programs/the-montessori-method', 'the-montessori-method'],
  ['/admissions/apply', 'apply'],
  ['/admissions/tuition-scholarships', 'tuition-scholarships'],
  ['/admissions/faqs', 'faqs'],
  ['/formation/our-coptic-orthodox-faith', 'our-coptic-orthodox-faith'],
  ['/formation/a-holistic-christian-education', 'a-holistic-christian-education'],
  ['/formation/portrait-of-a-graduate', 'portrait-of-a-graduate'],
] as const;

export default function App() {
  return (
    <Suspense fallback={<p style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>Loading…</p>}>
    <Routes>
      <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />

      {staticPages.map(([path, slug]) => (
        <Route key={path} path={path} element={<PublicLayout><Page slug={slug} /></PublicLayout>} />
      ))}

      {/* Admissions — custom pages (Calendly embed, request form) */}
      <Route path="/admissions/inquire" element={<PublicLayout><Inquire /></PublicLayout>} />
      <Route path="/admissions/visit" element={<PublicLayout><Visit /></PublicLayout>} />

      {/* About — dynamic */}
      <Route path="/about/faculty-staff" element={<PublicLayout><StaffDirectory /></PublicLayout>} />

      {/* Community — dynamic collections */}
      <Route path="/community/events-calendar" element={<PublicLayout><Events /></PublicLayout>} />
      <Route path="/community/news-stories" element={<PublicLayout><Blog /></PublicLayout>} />
      <Route path="/community/news-stories/:id" element={<PublicLayout><BlogPost /></PublicLayout>} />
      <Route path="/community/voices" element={<PublicLayout><Voices /></PublicLayout>} />
      <Route path="/community/voices/:id" element={<PublicLayout><VoiceEntry /></PublicLayout>} />

      {/* Fallback for any additional CMS page added later that isn't in the locked nav */}
      <Route path="/p/:slug" element={<PublicLayout><Page /></PublicLayout>} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="pages" element={<PagesEditor />} />
        <Route path="pages/:slug/sections" element={<PageSectionsEditor />} />
        <Route path="blog" element={<BlogEditor />} />
        <Route path="staff" element={<StaffEditor />} />
        <Route path="events" element={<EventsEditor />} />
        <Route path="voices" element={<VoicesEditor />} />
        <Route path="testimonials" element={<TestimonialsEditor />} />
        <Route path="hero-slides" element={<HeroSlidesEditor />} />
        <Route path="settings" element={<SettingsEditor />} />
        <Route path="forms" element={<FormsInbox />} />
        <Route path="assistant" element={<AdminAssistant />} />
      </Route>
    </Routes>
    </Suspense>
  );
}
