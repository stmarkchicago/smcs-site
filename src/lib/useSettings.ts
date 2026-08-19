import { useEffect, useState } from 'react';
import { apiGet } from './api';

export interface HomeButton {
  label: string;
  url: string;
  style: 'primary' | 'outline' | 'gold';
}

export interface HomeContent {
  heroTagline: string;
  heroSubtitle: string;
  heroIntro: string;
  heroButtons: HomeButton[];
  programsHeading: string;
  faithHeading: string;
  faithBody: string;
  admissionsHeading: string;
  admissionsBody: string;
  admissionsButtons: HomeButton[];
}

export interface SiteSettings {
  phone: string;
  email: string;
  address: string;
  social: { instagram: string; facebook: string; youtube: string; linkedin: string };
  calendlyUrl: string;
  ctaDestinations: { inquire: string; visit: string; apply: string; tuition: string };
  identityBarItems: string[];
  logoUrl: string;
  crossImageUrl: string; // optional custom Coptic cross graphic, replaces the built-in mark when set
  home: HomeContent;
}

// Sensible defaults so the UI (nav CTA, footer, Home page) renders
// immediately without a loading flash, then swaps in the real values from
// /api/settings once they arrive — which is also what makes these globally
// editable from /admin/settings without a code change. These match the
// current live copy exactly.
const DEFAULTS: SiteSettings = {
  phone: '(630) 986-1100',
  email: 'admissions@stmarkchristian.school',
  address: '15W455 79th St., Burr Ridge, IL 60527',
  social: {
    instagram: 'https://www.instagram.com/stmarkchristianschool/',
    facebook: 'https://www.facebook.com/StMarkChristianSchool',
    youtube: 'https://www.youtube.com/channel/UCTynSu0Omz-BRiJSPR4l95Q',
    linkedin: 'https://www.linkedin.com/company/st-mark-christian-montessori',
  },
  calendlyUrl: 'https://calendly.com/REPLACE_ME/tour',
  ctaDestinations: {
    inquire: '/admissions/inquire',
    visit: '/admissions/visit',
    apply: '/admissions/apply',
    tuition: '/admissions/tuition-scholarships',
  },
  identityBarItems: [
    'Coptic Orthodox',
    'Early Childhood through Middle School',
    'Christian Classical Education',
    'Ancient Faith, Living Tradition',
  ],
  logoUrl: '',
  crossImageUrl: '',
  home: {
    heroTagline: 'Ancient Christianity Forming the Whole Child',
    heroSubtitle: 'Coptic Orthodox · Christian Classical Education',
    heroIntro: 'A Coptic Orthodox, Christian Classical school in Burr Ridge, Illinois, combining the Montessori method in the earliest years with Christian Classical education as children grow into reason and expression.',
    heroButtons: [
      { label: 'Inquire', url: 'CALENDLY', style: 'primary' },
      { label: 'Visit', url: '/admissions/visit', style: 'outline' },
      { label: 'Apply', url: '/admissions/apply', style: 'gold' },
    ],
    programsHeading: 'A Path from Infancy to Adolescence',
    faithHeading: 'Faith & Formation',
    faithBody: "Rooted in the Catechetical School of Alexandria and the Coptic Orthodox tradition, our formation is not a subject apart from learning but its foundation — nurturing children toward virtue as the Garden nurtures growth, and sheltering them as the Ark shelters a community of faith.",
    admissionsHeading: 'Come and See',
    admissionsBody: "We'd love to welcome your family for a visit and answer your questions about life at St. Mark's.",
    admissionsButtons: [
      { label: 'Inquire', url: 'CALENDLY', style: 'primary' },
      { label: 'Tuition & Scholarships', url: '/admissions/tuition-scholarships', style: 'gold' },
    ],
  },
};

let cached: SiteSettings | null = null;

export function useSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(cached ?? DEFAULTS);

  useEffect(() => {
    if (cached) return;
    apiGet<SiteSettings>('/settings')
      .then((s) => { cached = s; setSettings(s); })
      .catch(() => { /* keep defaults on failure */ });
  }, []);

  return settings;
}
