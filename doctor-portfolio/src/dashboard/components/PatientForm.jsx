import { useEffect, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import Modal from '../../components/common/Modal';
import { Field, inputClass, textareaClass } from './ui';
import Button from '../../components/ui/Button';
import useCategories from '../useCategories';
import { createPatient, updatePatient } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { GENDER, LANGUAGE, toDateInput } from '../constants';
import { cn } from '../../utils/cn';

const blank = {
  name: '',
  phone: '',
  category: '',
  age: '',
  gender: '',
  dateOfBirth: '',
  preferredLanguage: 'or',
  treatmentCategory: '',
  appointmentDate: '',
  followUpDate: '',
  surgeryName: '',
  surgeryDate: '',
  surgeryNotes: '',
  notes: '',
  doNotCall: false,
};

const fromPatient = (p) => ({
  name: p.name || '',
  phone: p.phone?.replace(/^\+91/, '') || '',
  category: p.category?._id || p.category || '',
  age: p.age ?? '',
  gender: p.gender || '',
  dateOfBirth: toDateInput(p.dateOfBirth),
  preferredLanguage: p.preferredLanguage || 'or',
  treatmentCategory: p.treatmentCategory || '',
  appointmentDate: toDateInput(p.appointmentDate),
  followUpDate: toDateInput(p.nextFollowUpDate),
  surgeryName: p.surgery?.name || '',
  surgeryDate: toDateInput(p.surgery?.date),
  surgeryNotes: p.surgery?.notes || '',
  notes: p.notes || '',
  doNotCall: Boolean(p.doNotCall),
});

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Enter the patient’s name.';
  const digits = v.phone.replace(/\D/g, '').replace(/^(91|0)(?=[6-9]\d{9}$)/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) e.phone = 'Enter a valid 10-digit mobile number.';
  if (!v.category) e.category = 'Choose a category.';
  if (v.age !== '' && (Number(v.age) < 0 || Number(v.age) > 120 || !Number.isInteger(Number(v.age)))) e.age = 'Age must be 0–120.';
  return e;
}

/** Add or edit a patient. `patient` = null for a new record. */
export default function PatientForm({ open, patient, onClose, onSaved }) {
  const toast = useToast();
  const { active, categories } = useCategories();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(patient ? fromPatient(patient) : blank);
      setErrors({});
    }
  }, [open, patient]);

  const set = (name) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (saving) return;
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      name: values.name.trim(),
      phone: values.phone,
      category: values.category,
      age: values.age === '' ? '' : Number(values.age),
      gender: values.gender,
      dateOfBirth: values.dateOfBirth,
      preferredLanguage: values.preferredLanguage,
      treatmentCategory: values.treatmentCategory.trim(),
      appointmentDate: values.appointmentDate,
      surgery: { name: values.surgeryName.trim(), date: values.surgeryDate, notes: values.surgeryNotes.trim() },
      notes: values.notes.trim(),
      doNotCall: values.doNotCall,
      ...(values.followUpDate && { followUpDate: values.followUpDate }),
    };

    setSaving(true);
    try {
      const res = patient ? await updatePatient(patient._id, payload) : await createPatient(payload);
      toast.success(res.message);
      onSaved?.(res.data.patient);
      onClose();
    } catch (err) {
      const details = err?.response?.data?.details;
      if (Array.isArray(details)) {
        const map = { 'surgery.name': 'surgeryName', 'surgery.date': 'surgeryDate', 'surgery.notes': 'surgeryNotes' };
        setErrors(Object.fromEntries(details.map((d) => [map[d.field] || d.field, d.message])));
      }
      toast.error(getErrorMessage(err, 'The patient could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  // Keep an inactive category visible when editing a patient that already uses it.
  const options = [...active];
  if (patient && values.category && !active.some((c) => c._id === values.category)) {
    const current = categories.find((c) => c._id === values.category);
    if (current) options.push(current);
  }

  const id = (n) => `pf-${n}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={saving}
      variant="drawer"
      title={patient ? `Edit ${patient.name}` : 'Add patient'}
      description={patient ? patient.patientCode : 'A patient ID is created automatically.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving} iconLeft={saving ? LoaderCircle : Save} className={cn(saving && '[&_svg]:animate-spin')}>
            {saving ? 'Saving…' : patient ? 'Save changes' : 'Add patient'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-6">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">Patient</legend>
          <Field label="Full name" error={errors.name} htmlFor={id('name')} className="sm:col-span-2">
            <input id={id('name')} className={inputClass(errors.name)} value={values.name} onChange={set('name')} maxLength={100} autoComplete="off" />
          </Field>
          <Field label="Mobile number" error={errors.phone} htmlFor={id('phone')}>
            <input id={id('phone')} type="tel" inputMode="tel" className={inputClass(errors.phone)} value={values.phone} onChange={set('phone')} placeholder="98765 43210" maxLength={16} />
          </Field>
          <Field label="Category" error={errors.category} htmlFor={id('category')}>
            <select id={id('category')} className={inputClass(errors.category)} value={values.category} onChange={set('category')}>
              <option value="">Choose…</option>
              {options.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                  {!c.isActive ? ' (inactive)' : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Age" optional error={errors.age} htmlFor={id('age')}>
            <input id={id('age')} type="number" min="0" max="120" className={inputClass(errors.age)} value={values.age} onChange={set('age')} />
          </Field>
          <Field label="Gender" optional htmlFor={id('gender')}>
            <select id={id('gender')} className={inputClass()} value={values.gender} onChange={set('gender')}>
              <option value="">Not specified</option>
              {Object.entries(GENDER).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date of birth" optional hint="Used by the AI agent to verify the caller." htmlFor={id('dob')}>
            <input id={id('dob')} type="date" className={inputClass(errors.dateOfBirth)} value={values.dateOfBirth} onChange={set('dateOfBirth')} />
          </Field>
          <Field label="Call language" htmlFor={id('lang')}>
            <select id={id('lang')} className={inputClass()} value={values.preferredLanguage} onChange={set('preferredLanguage')}>
              {Object.entries(LANGUAGE).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">Treatment</legend>
          <Field label="Treatment / diagnosis" optional htmlFor={id('treat')} className="sm:col-span-2">
            <input id={id('treat')} className={inputClass(errors.treatmentCategory)} value={values.treatmentCategory} onChange={set('treatmentCategory')} maxLength={100} placeholder="e.g. Lumbar disc herniation" />
          </Field>
          <Field label="Surgery" optional htmlFor={id('sname')}>
            <input id={id('sname')} className={inputClass(errors.surgeryName)} value={values.surgeryName} onChange={set('surgeryName')} maxLength={120} placeholder="e.g. Total knee replacement" />
          </Field>
          <Field label="Surgery date" optional htmlFor={id('sdate')}>
            <input id={id('sdate')} type="date" className={inputClass(errors.surgeryDate)} value={values.surgeryDate} onChange={set('surgeryDate')} />
          </Field>
          <Field label="Surgery notes" optional htmlFor={id('snotes')} className="sm:col-span-2">
            <input id={id('snotes')} className={inputClass(errors.surgeryNotes)} value={values.surgeryNotes} onChange={set('surgeryNotes')} maxLength={500} />
          </Field>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">Schedule</legend>
          <Field label="Appointment date" optional htmlFor={id('appt')}>
            <input id={id('appt')} type="date" className={inputClass(errors.appointmentDate)} value={values.appointmentDate} onChange={set('appointmentDate')} />
          </Field>
          <Field label="Next follow-up" optional hint={patient ? 'Moves the next pending follow-up.' : 'Creates a follow-up call.'} htmlFor={id('fu')}>
            <input id={id('fu')} type="date" className={inputClass(errors.followUpDate)} value={values.followUpDate} onChange={set('followUpDate')} />
          </Field>
        </fieldset>

        <Field label="Notes" optional error={errors.notes} htmlFor={id('notes')}>
          <textarea id={id('notes')} rows={4} className={textareaClass(errors.notes)} value={values.notes} onChange={set('notes')} maxLength={2000} />
        </Field>

        <label className="flex items-start gap-3 rounded-2xl border border-slate-200 p-4 text-sm dark:border-white/10">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={values.doNotCall} onChange={set('doNotCall')} />
          <span>
            <span className="block font-semibold text-ink dark:text-white">Do not call automatically</span>
            <span className="text-slate-500">The patient asked not to receive AI calls. They will be skipped when forwarding to the AI agent.</span>
          </span>
        </label>
      </form>
    </Modal>
  );
}
