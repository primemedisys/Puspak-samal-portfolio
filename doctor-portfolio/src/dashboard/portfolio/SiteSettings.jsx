import { useEffect, useState } from 'react';
import { ExternalLink, Save } from 'lucide-react';
import Button from '../../components/ui/Button';
import { ErrorState, Field, PageTitle, Panel, Skeleton, inputClass, textareaClass } from '../components/ui';
import { useToast } from '../../context/ToastContext';
import { getSettings, updateSettings } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/api';
import useApi from '../../hooks/useApi';
import { youtubeIdFrom } from '../../config/media';
import { LinesField, MediaField, ObjectListField } from './fields';

const text = (key, label, extra = {}) => ({ key, label, ...extra });

/** One editable settings section with its own Save button. */
function Section({ title, description, sections, settings, onSaved, children, transform = (d) => d }) {
  const toast = useToast();
  const [draft, setDraft] = useState(() => Object.fromEntries(sections.map((s) => [s, structuredClone(settings[s] ?? {})])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await updateSettings(transform(draft));
      toast.success(res.message);
      onSaved(res.data.settings);
    } catch (err) {
      setError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (section, key, value) => setDraft((d) => ({ ...d, [section]: key === null ? value : { ...d[section], [key]: value } }));

  return (
    <Panel
      title={title}
      actions={
        <Button size="sm" iconLeft={Save} onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      }
      bodyClassName="p-5"
    >
      {description && <p className="-mt-1 mb-4 text-sm text-slate-500">{description}</p>}
      {children(draft, set)}
      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {error}
        </p>
      )}
    </Panel>
  );
}

function TextInput({ id, value, onChange, max, placeholder }) {
  return <input id={id} className={inputClass()} maxLength={max} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export default function SiteSettings() {
  const { data, loading, error, reload, setData } = useApi(getSettings, []);
  const [version, setVersion] = useState(0);
  const settings = data?.settings;
  const onSaved = (next) => {
    setData({ settings: next });
    setVersion((v) => v + 1);
  };
  useEffect(() => window.scrollTo(0, 0), []);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !settings)
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );

  const common = { settings, onSaved };
  const grid = 'grid gap-4 sm:grid-cols-2';

  return (
    <>
      <PageTitle
        title="Profile & Homepage"
        description="The doctor’s profile, homepage hero, contact details and social links. Changes appear on the website as soon as you save."
        actions={
          <Button href="/" variant="secondary" iconLeft={ExternalLink} target="_blank">
            View website
          </Button>
        }
      />
      <div className="space-y-6">
        <Section title="Doctor profile" sections={['profile']} {...common} key={`p${version}`}>
          {(d, set) => {
            const p = d.profile;
            const s = (k) => (v) => set('profile', k, v);
            return (
              <div className={grid}>
                <Field label="Full name" htmlFor="p-name"><TextInput id="p-name" value={p.name} onChange={s('name')} max={80} /></Field>
                <Field label="Card title" htmlFor="p-title" hint="Under the name in the navbar, e.g. “Orthopaedic & Spine Surgeon”."><TextInput id="p-title" value={p.title} onChange={s('title')} max={80} /></Field>
                <Field label="Hero name – fixed part" htmlFor="p-lead" hint="e.g. “Dr. Pushpak”"><TextInput id="p-lead" value={p.nameLead} onChange={s('nameLead')} max={40} /></Field>
                <Field label="Hero name – typed part" htmlFor="p-typed" hint="e.g. “Samal” (typed once)"><TextInput id="p-typed" value={p.nameTyped} onChange={s('nameTyped')} max={40} /></Field>
                <Field label="Designation" htmlFor="p-des" className="sm:col-span-2"><TextInput id="p-des" value={p.designation} onChange={s('designation')} max={140} /></Field>
                <Field label="Highest qualification" htmlFor="p-hq"><TextInput id="p-hq" value={p.highestQualification} onChange={s('highestQualification')} max={80} /></Field>
                <Field label="Experience" htmlFor="p-exp" hint="e.g. “12+ years”"><TextInput id="p-exp" value={p.experience} onChange={s('experience')} max={40} /></Field>
                <Field label="Current affiliation" htmlFor="p-aff"><TextInput id="p-aff" value={p.affiliation} onChange={s('affiliation')} max={160} /></Field>
                <Field label="City" htmlFor="p-city"><TextInput id="p-city" value={p.city} onChange={s('city')} max={80} /></Field>
                <Field label="Degrees" htmlFor="p-deg" hint="One per line."><LinesField id="p-deg" value={p.degrees || []} onChange={s('degrees')} /></Field>
                <Field label="Specialisations (hero)" htmlFor="p-spec" hint="One per line."><LinesField id="p-spec" value={p.specializations || []} onChange={s('specializations')} /></Field>
                <Field label="Homepage introduction" htmlFor="p-intro" className="sm:col-span-2"><textarea id="p-intro" rows={3} maxLength={600} className={textareaClass()} value={p.intro || ''} onChange={(e) => s('intro')(e.target.value)} /></Field>
                <Field label="About summary (homepage)" htmlFor="p-sum" className="sm:col-span-2"><textarea id="p-sum" rows={4} maxLength={1500} className={textareaClass()} value={p.summary || ''} onChange={(e) => s('summary')(e.target.value)} /></Field>
                <Field label="Biography (About page)" htmlFor="p-bio" className="sm:col-span-2" hint="Separate paragraphs with a blank line.">
                  <textarea id="p-bio" rows={8} className={textareaClass()} value={(p.biography || []).join('\n\n')} onChange={(e) => s('biography')(e.target.value.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean))} />
                </Field>
                <Field label="Mission" htmlFor="p-mis"><textarea id="p-mis" rows={2} maxLength={400} className={textareaClass()} value={p.mission || ''} onChange={(e) => s('mission')(e.target.value)} /></Field>
                <Field label="Motto" htmlFor="p-motto"><TextInput id="p-motto" value={p.motto} onChange={s('motto')} max={160} /></Field>
                <Field label="Profile photo (About)" htmlFor="p-photo"><MediaField id="p-photo" kind="image" value={p.photo} onChange={s('photo')} /></Field>
                <Field label="Small round photo (navbar & hero)" htmlFor="p-avatar"><MediaField id="p-avatar" kind="image" value={p.avatar} onChange={s('avatar')} /></Field>
              </div>
            );
          }}
        </Section>

        <Section title="Homepage hero" description="Background videos: put files in the website’s public/videos folder (e.g. /videos/hero-slide-1.mp4) or upload one. A slide whose video is missing shows its poster image." sections={['hero']} {...common} key={`h${version}`}>
          {(d, set) => (
            <div className="space-y-4">
              <div className={grid}>
                <label className="flex items-center gap-2.5 text-sm">
                  <input type="checkbox" className="size-4 accent-brand-600" checked={d.hero.autoplay !== false} onChange={(e) => set('hero', 'autoplay', e.target.checked)} />
                  Play the slides automatically
                </label>
                <Field label="Seconds per slide" htmlFor="h-int">
                  <input id="h-int" type="number" min={4} max={30} className={inputClass()} value={d.hero.intervalSec ?? 8} onChange={(e) => set('hero', 'intervalSec', Number(e.target.value) || 8)} />
                </Field>
              </div>
              <ObjectListField
                value={d.hero.slides || []}
                onChange={(v) => set('hero', 'slides', v)}
                itemLabel="slide"
                max={6}
                blank={{ video: '', poster: '', posterPosition: 'center', topic: '', caption: '', linkLabel: '', linkTo: '' }}
                fields={[
                  text('video', 'Background video', { type: 'video' }),
                  text('poster', 'Poster / fallback image', { type: 'image' }),
                  text('topic', 'Topic', { max: 80 }),
                  text('posterPosition', 'Image focus', { max: 30, hint: 'e.g. center, 60% center' }),
                  text('caption', 'Caption', { type: 'textarea', max: 300 }),
                  text('linkLabel', 'Link text', { max: 60 }),
                  text('linkTo', 'Link to', { max: 300, placeholder: '/services/pain-clinic' }),
                ]}
              />
            </div>
          )}
        </Section>

        <Section
          title="Contact & social links"
          sections={['contact', 'social']}
          {...common}
          key={`c${version}`}
          transform={(d) => ({ ...d, contact: { ...d.contact, whatsapp: (d.contact.whatsapp || '').replace(/\D/g, '') } })}
        >
          {(d, set) => (
            <div className="space-y-4">
              <div className={grid}>
                <Field label="Email" htmlFor="c-email"><TextInput id="c-email" value={d.contact.email} onChange={(v) => set('contact', 'email', v)} max={120} /></Field>
                <Field label="WhatsApp number" htmlFor="c-wa" hint="Digits with country code, e.g. 917873366631."><TextInput id="c-wa" value={d.contact.whatsapp} onChange={(v) => set('contact', 'whatsapp', v)} max={15} /></Field>
                {['facebook', 'instagram', 'linkedin', 'youtube'].map((k) => (
                  <Field key={k} label={`${k[0].toUpperCase()}${k.slice(1)} link`} htmlFor={`s-${k}`}>
                    <TextInput id={`s-${k}`} value={d.social[k]} onChange={(v) => set('social', k, v.trim())} max={300} placeholder="https://…" />
                  </Field>
                ))}
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Phone numbers</p>
                <ObjectListField
                  value={d.contact.phones || []}
                  onChange={(v) => set('contact', 'phones', v)}
                  itemLabel="phone"
                  max={4}
                  blank={{ display: '', tel: '' }}
                  fields={[text('display', 'Shown as', { max: 30, placeholder: '+91 78733 66631' }), text('tel', 'Number to dial', { max: 20, placeholder: '+917873366631' })]}
                />
              </div>
            </div>
          )}
        </Section>

        <Section
          title="YouTube videos"
          description="Leave views and upload date empty unless you have the real figures."
          sections={['youtube']}
          {...common}
          key={`y${version}`}
          transform={(d) => ({ youtube: { ...d.youtube, videos: (d.youtube.videos || []).map((v) => ({ ...v, videoId: youtubeIdFrom(v.videoId) || v.videoId })) } })}
        >
          {(d, set) => (
            <div className="space-y-4">
              <Field label="Channel link (Subscribe button)" htmlFor="y-ch"><TextInput id="y-ch" value={d.youtube.channelUrl} onChange={(v) => set('youtube', 'channelUrl', v.trim())} max={300} /></Field>
              <ObjectListField
                value={d.youtube.videos || []}
                onChange={(v) => set('youtube', 'videos', v)}
                itemLabel="video"
                max={30}
                blank={{ videoId: '', title: '', source: '', topic: '', views: '', uploadedAt: '', lang: '' }}
                fields={[
                  text('videoId', 'YouTube link or video id', { max: 120 }),
                  text('title', 'Title', { max: 160 }),
                  text('source', 'Channel', { max: 80 }),
                  text('topic', 'Topic', { max: 80 }),
                  text('views', 'Views', { max: 30, placeholder: 'e.g. 12K' }),
                  text('uploadedAt', 'Upload date', { max: 30, placeholder: 'e.g. Oct 2022' }),
                ]}
              />
            </div>
          )}
        </Section>

        <Section title="About page – education & training" description="“Training” items appear under Professional training; the rest under Academic excellence." sections={['education']} {...common} key={`e${version}`}>
          {(d, set) => (
            <ObjectListField
              value={Array.isArray(d.education) ? d.education : []}
              onChange={(v) => set('education', null, v)}
              itemLabel="entry"
              max={20}
              blank={{ year: '', title: '', institution: '', location: '', details: '', type: 'education' }}
              fields={[
                text('title', 'Qualification / fellowship', { max: 140 }),
                text('type', 'Type', { type: 'select', options: [{ value: 'education', label: 'Education' }, { value: 'training', label: 'Professional training' }] }),
                text('institution', 'Institution', { max: 200 }),
                text('location', 'Location', { max: 120 }),
                text('year', 'Year', { max: 10 }),
                text('details', 'Details (shown when the entry is opened)', { type: 'textarea', max: 1500 }),
              ]}
            />
          )}
        </Section>

        <Section title="About page – career" sections={['career']} {...common} key={`r${version}`}>
          {(d, set) => (
            <ObjectListField
              value={Array.isArray(d.career) ? d.career : []}
              onChange={(v) => set('career', null, v)}
              itemLabel="position"
              max={12}
              blank={{ role: '', place: '', current: false }}
              fields={[text('role', 'Role', { max: 140 }), text('place', 'Hospital / place', { max: 200 }), text('current', 'Current position', { type: 'bool', checkLabel: 'Current' })]}
            />
          )}
        </Section>

        <Section title="About page – focus, philosophy & why choose" sections={['practiceFocus', 'philosophy', 'whyChoose', 'highlights']} {...common} key={`f${version}`}>
          {(d, set) => (
            <div className="space-y-6">
              <div>
                <p className="mb-2 text-sm font-semibold">Practice focus</p>
                <ObjectListField value={Array.isArray(d.practiceFocus) ? d.practiceFocus : []} onChange={(v) => set('practiceFocus', null, v)} itemLabel="focus area" max={12} blank={{ title: '', text: '' }} fields={[text('title', 'Title', { max: 120 }), text('text', 'Text', { max: 600 })]} />
              </div>
              <div className={grid}>
                <Field label="Philosophy statement" htmlFor="ph-text" className="sm:col-span-2">
                  <textarea id="ph-text" rows={3} maxLength={1500} className={textareaClass()} value={d.philosophy.text || ''} onChange={(e) => set('philosophy', 'text', e.target.value)} />
                </Field>
                <Field label="Values" htmlFor="ph-values" hint="One per line." className="sm:col-span-2">
                  <LinesField id="ph-values" value={d.philosophy.values || []} onChange={(v) => set('philosophy', 'values', v)} />
                </Field>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Why choose</p>
                <ObjectListField value={Array.isArray(d.whyChoose) ? d.whyChoose : []} onChange={(v) => set('whyChoose', null, v)} itemLabel="reason" max={8} blank={{ title: '', text: '' }} fields={[text('title', 'Title', { max: 120 }), text('text', 'Text', { max: 600 })]} />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Highlights</p>
                <ObjectListField value={Array.isArray(d.highlights) ? d.highlights : []} onChange={(v) => set('highlights', null, v)} itemLabel="highlight" max={6} blank={{ value: '', label: '' }} fields={[text('value', 'Value', { max: 20 }), text('label', 'Label', { max: 80 })]} />
              </div>
            </div>
          )}
        </Section>
      </div>
    </>
  );
}
