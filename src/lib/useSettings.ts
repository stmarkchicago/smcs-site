import { useEffect, useState } from 'react';
import { apiGet } from './api';

export interface SiteSettings {
  phone: string;
  email: string;
  address: string;
  social: { instagram: string; facebook: string; youtube: string; linkedin: string };
  calendlyUrl: string;
  ctaDestinations: { inquire: string; visit: string; apply: string; tuition: string };
}

// Sensible defaults so the UI (nav CTA, footer) renders immediately without
// a loading flash, then swaps in the real values from /api/settings once
// they arrive — which is also what makes these globally editable from
// /admin/settings without a code change.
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
