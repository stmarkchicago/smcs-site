import { Form } from "react-router";
import type { Route } from "./+types/admin.settings";
import { requireAdmin } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { CmsError, saveSettings } from "~/cms/service";
import type { SiteSettings } from "~/lib/types";

/**
 * Site-wide settings, each held once (punch list §3): contact details, social links, the
 * menus, the buttons, the header style, the identity bar, the footer, the FACTS addresses,
 * the redirects and the caption switch. Administrators only.
 */
export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const settings = await (await getRepository()).getSettings();
  if (!settings) throw new Response("No settings", { status: 500 });
  const { id: _id, updatedAt, updatedBy, ...site } = settings;
  return { settings: site as SiteSettings, updatedAt, updatedBy, message: new URL(request.url).searchParams.get("message") };
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const lines = (form: FormData, name: string) =>
  String(form.get(name) ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
const links = (form: FormData, name: string) =>
  lines(form, name).map((l) => {
    const [label, url, tag] = l.split("|").map((s) => s.trim());
    return tag ? { label, url, tag } : { label, url };
  });

export async function action({ request }: Route.ActionArgs) {
  const user = await requireAdmin(request);
  const form = await request.formData();
  const repo = await getRepository();
  const current = (await repo.getSettings())!;
  try {
    const next: SiteSettings = {
      ...current,
      siteName: text(form, "siteName"),
      tagline: text(form, "tagline"),
      homeTitle: text(form, "homeTitle"),
      titleSuffix: String(form.get("titleSuffix") ?? ""),
      siteUrl: text(form, "siteUrl"),
      headerStyle: form.get("headerStyle") === "pill" ? "pill" : "bar",
      crest: text(form, "crest"),
      showProvisionalCaptions: form.get("showProvisionalCaptions") === "yes",
      gradesServed: text(form, "gradesServed"),
      donate: text(form, "donate"),
      brightwheel: text(form, "brightwheel"),
      contact: {
        ...current.contact,
        phone: text(form, "contact.phone"),
        phoneHref: text(form, "contact.phoneHref"),
        email: text(form, "contact.email"),
        address: text(form, "contact.address"),
        street: text(form, "contact.street"),
        locality: text(form, "contact.locality"),
        region: text(form, "contact.region"),
        postalCode: text(form, "contact.postalCode"),
      },
      social: {
        instagram: text(form, "social.instagram"),
        facebook: text(form, "social.facebook"),
        youtube: text(form, "social.youtube"),
        linkedin: text(form, "social.linkedin"),
      },
      facts: {
        inquiryForm: text(form, "facts.inquiryForm"),
        application: text(form, "facts.application"),
        familyPortal: text(form, "facts.familyPortal"),
        privacyPolicy: text(form, "facts.privacyPolicy"),
      },
      identityBar: lines(form, "identityBar"),
      cta: {
        inquire: { label: text(form, "cta.inquire.label"), url: text(form, "cta.inquire.url") },
        visit: { label: text(form, "cta.visit.label"), url: text(form, "cta.visit.url") },
        apply: { label: text(form, "cta.apply.label"), url: text(form, "cta.apply.url") },
        tuition: { label: text(form, "cta.tuition.label"), url: text(form, "cta.tuition.url") },
      },
      menus: current.menus.map((m, i) => ({ label: text(form, `menu.${i}.label`) || m.label, items: links(form, `menu.${i}.items`) })),
      footer: {
        ...current.footer,
        admissions: links(form, "footer.admissions"),
        families: links(form, "footer.families"),
        quotation: text(form, "footer.quotation"),
        quotationAttribution: text(form, "footer.quotationAttribution"),
        privacyPolicy: { label: text(form, "footer.privacyPolicy.label"), url: text(form, "footer.privacyPolicy.url") },
      },
      redirects: lines(form, "redirects").map((l) => {
        const [from, to] = l.split(/\s*(?:→|->|\|)\s*/).map((s) => s.trim());
        return { from, to };
      }),
    };
    for (const url of Object.values(next.facts)) {
      if (/[?&](sessionId|sessionCode)=/.test(url)) throw new CmsError(`FACTS addresses are written without the session query: ${url}`);
    }
    for (const r of next.redirects) if (!r.from?.startsWith("/") || !r.to) throw new CmsError(`Redirect "${r.from}" needs a from-address starting with / and a to-address`);
    await saveSettings(user, next);
    return { ok: true, message: "Settings saved and live." };
  } catch (e) {
    if (e instanceof CmsError) return { error: e.message, issues: e.issues };
    throw e;
  }
}

export function meta() {
  return [{ title: "Settings - St. Mark CMS" }];
}

function Text({ name, label, value, hint }: { name: string; label: string; value: string; hint?: string }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input type="text" id={name} name={name} defaultValue={value} />
      {hint && <small>{hint}</small>}
    </div>
  );
}
function Lines({ name, label, value, hint, rows = 4 }: { name: string; label: string; value: string[]; hint?: string; rows?: number }) {
  return (
    <div className="field field-md">
      <label htmlFor={name}>{label}</label>
      <textarea id={name} name={name} rows={rows} defaultValue={value.join("\n")} />
      {hint && <small>{hint}</small>}
    </div>
  );
}
const linkLines = (ls: { label: string; url: string; tag?: string }[]) => ls.map((l) => [l.label, l.url, l.tag].filter(Boolean).join(" | "));

export default function Settings({ loaderData, actionData }: Route.ComponentProps) {
  const { settings: s, updatedAt, updatedBy } = loaderData;
  return (
    <>
      <h1>Site settings</h1>
      <p className="lede">Held once and used everywhere. {updatedAt && `Last saved ${new Date(updatedAt).toLocaleString()} by ${updatedBy}.`}</p>
      {actionData && "message" in actionData && <div className="notice ok">{actionData.message}</div>}
      {actionData && "error" in actionData && <div className="notice error">{actionData.error}</div>}
      <Form method="post">
        <h2>Identity</h2>
        <Text name="siteName" label="School name" value={s.siteName} />
        <Text name="tagline" label="Tagline" value={s.tagline} />
        <Text name="homeTitle" label="Homepage title" value={s.homeTitle} />
        <Text name="titleSuffix" label="Title suffix for every other page" value={s.titleSuffix} hint='" - St. Mark Christian School", with a hyphen' />
        <Text name="siteUrl" label="Site address" value={s.siteUrl} />
        <Text name="crest" label="Crest image" value={s.crest} />
        <Text name="gradesServed" label="Grades served (structured data)" value={s.gradesServed} />
        <div className="field">
          <label htmlFor="headerStyle">Header style</label>
          <select id="headerStyle" name="headerStyle" defaultValue={s.headerStyle}>
            <option value="bar">bar (full-width, the default)</option>
            <option value="pill">pill (floating)</option>
          </select>
        </div>
        <div className="field field-flag">
          <label>
            <input type="checkbox" name="showProvisionalCaptions" value="yes" defaultChecked={s.showProvisionalCaptions} /> Show the provisional photograph captions (off at launch)
          </label>
        </div>
        <Lines name="identityBar" label="Identity bar items, one per line" value={s.identityBar} />

        <h2>Contact</h2>
        <Text name="contact.phone" label="Telephone, as written" value={s.contact.phone} />
        <Text name="contact.phoneHref" label="Telephone link" value={s.contact.phoneHref} />
        <Text name="contact.email" label="Email" value={s.contact.email} />
        <Text name="contact.address" label="Address, as written" value={s.contact.address} />
        <Text name="contact.street" label="Street" value={s.contact.street} />
        <Text name="contact.locality" label="Town" value={s.contact.locality} />
        <Text name="contact.region" label="State" value={s.contact.region} />
        <Text name="contact.postalCode" label="ZIP" value={s.contact.postalCode} />

        <h2>Social links</h2>
        <Text name="social.instagram" label="Instagram" value={s.social.instagram} />
        <Text name="social.facebook" label="Facebook" value={s.social.facebook} />
        <Text name="social.youtube" label="YouTube" value={s.social.youtube} />
        <Text name="social.linkedin" label="LinkedIn" value={s.social.linkedin} />

        <h2>FACTS and other addresses</h2>
        <Text name="facts.inquiryForm" label="FACTS inquiry form" value={s.facts.inquiryForm} hint="Without the session query (the part after sessionId)" />
        <Text name="facts.application" label="FACTS application" value={s.facts.application} />
        <Text name="facts.familyPortal" label="FACTS Family Portal (Parent Portal)" value={s.facts.familyPortal} />
        <Text name="facts.privacyPolicy" label="FACTS privacy policy" value={s.facts.privacyPolicy} />
        <Text name="donate" label="Donation page" value={s.donate} />
        <Text name="brightwheel" label="Brightwheel" value={s.brightwheel} />

        <h2>Buttons</h2>
        {(["inquire", "visit", "apply", "tuition"] as const).map((k) => (
          <div className="inline-form" key={k}>
            <Text name={`cta.${k}.label`} label={`${k} label`} value={s.cta[k].label} />
            <Text name={`cta.${k}.url`} label={`${k} destination`} value={s.cta[k].url} />
          </div>
        ))}

        <h2>Menus</h2>
        <p className="lede">One item per line: label | address | optional tag (the Forthcoming tag).</p>
        {s.menus.map((m, i) => (
          <fieldset key={i}>
            <legend>Menu {i + 1}</legend>
            <Text name={`menu.${i}.label`} label="Menu label" value={m.label} />
            <Lines name={`menu.${i}.items`} label="Items" value={linkLines(m.items)} rows={m.items.length + 1} />
          </fieldset>
        ))}

        <h2>Footer</h2>
        <Lines name="footer.admissions" label="Admissions links (label | address)" value={linkLines(s.footer.admissions)} />
        <Lines name="footer.families" label="Families links (label | address)" value={linkLines(s.footer.families)} />
        <div className="field field-md">
          <label htmlFor="footer.quotation">The St. Clement quotation</label>
          <textarea id="footer.quotation" name="footer.quotation" rows={3} defaultValue={s.footer.quotation} />
        </div>
        <Text name="footer.quotationAttribution" label="Attribution" value={s.footer.quotationAttribution} />
        <div className="inline-form">
          <Text name="footer.privacyPolicy.label" label="Privacy Policy link label" value={s.footer.privacyPolicy.label} />
          <Text name="footer.privacyPolicy.url" label="Privacy Policy address" value={s.footer.privacyPolicy.url} />
        </div>

        <h2>Permanent redirects</h2>
        <Lines name="redirects" label="One per line: /old-address → /new-address" value={s.redirects.map((r) => `${r.from} → ${r.to}`)} rows={6} />

        <button className="primary">Save settings</button>
      </Form>
    </>
  );
}
