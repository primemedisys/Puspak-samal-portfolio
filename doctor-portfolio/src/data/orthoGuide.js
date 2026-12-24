/**
 * Built-in orthopaedic chat guide: fixed answers matched by keywords. It works without any server.
 * General information only – have the doctor review these texts, and edit them here.
 */
import { HERO } from './heroContent';

const phones = HERO.contact.phones.map((p) => p.display).join(' or ');
const timings = HERO.clinics.map((c) => `• ${c.name}: ${c.days}, ${c.hours}`).join('\n');

export const EMERGENCY = {
  // Danger signs: answer these before anything else.
  match:
    /(bladder|bowel|urine|stool).{0,30}(control|leak|not|unable|loss)|(loss|lost|can'?t control).{0,20}(bladder|bowel|urine)|saddle|numb.{0,20}(groin|private|buttock)|(sudden|new).{0,20}(weakness|paraly)|paraly|can'?t (move|walk|stand|feel)|unable to (move|walk|stand)|(road|bike|car).{0,10}accident|fell from|head injury|unconscious|bone.{0,20}(out|visible)|open fracture|heavy bleeding|chest pain|breath/i,
  text: 'This may be an emergency. Please call 108 or go to the nearest emergency department now. Do not wait for an appointment or a chat reply. If there may be a neck or back injury, do not move the person unless they are in danger.',
};

export const TOPICS = [
  { chip: 'Back pain', match: /back ?(pain|ache)|lower back|slip.?disc|disc|sciatica|leg pain|spondyl|stenosis/i, link: '/patient-education/spine', text: 'Back pain often comes from muscles or posture and settles in a few weeks. Pain that travels down the leg, with tingling or numbness, can come from a disc or a narrowed spinal canal.\n\nStay gently active, avoid heavy lifting and long bed rest. See a specialist if it lasts more than 2–3 weeks, keeps returning, or comes with weakness, fever or weight loss.' },
  { chip: 'Neck pain', match: /neck|cervical|shoulder.{0,15}arm|tingling.{0,15}(hand|arm)/i, link: '/services/cervical-clinic', text: 'Neck pain is often posture-related. Pain, tingling or weakness going into the arm or hand can mean a nerve is being pressed.\n\nTake screen breaks and keep the screen at eye level. Please get examined if symptoms persist, or if your hands become clumsy or your balance changes.' },
  { chip: 'Knee pain', match: /knee|meniscus|acl|ligament/i, link: '/patient-education/knee', text: 'Common causes are osteoarthritis, ligament or meniscus injuries and overuse. Weight control and thigh-strengthening exercise often help.\n\nSee a specialist if the knee swells, locks, gives way, cannot take weight, or the pain lasts more than a few weeks.' },
  { chip: 'Hip pain', match: /\bhip\b|avascular|avn|groin pain/i, link: '/patient-education/hip', text: 'Hip pain, often felt in the groin, can come from arthritis, reduced blood supply to the bone (avascular necrosis) or a fracture.\n\nAn older person who cannot stand after a fall needs urgent care. Otherwise, book an examination if pain or limping persists.' },
  { chip: 'Fracture / injury', match: /fractur|broke|broken|trauma|injur|\bfall\b|fell|swelling|sprain/i, link: '/patient-education/trauma', text: 'After an injury: rest the part, support or splint it, apply ice wrapped in cloth, and keep it raised. Do not massage it or try to straighten it.\n\nSevere pain, deformity, or being unable to use the limb needs same-day X-ray and examination.' },
  { match: /sport|arthroscop|shoulder|dislocat|frozen/i, link: '/patient-education/arthroscopy', text: 'Sports and joint injuries (knee, shoulder) are often treated with rest and physiotherapy. Some need arthroscopy, a keyhole procedure. An examination, sometimes with an MRI, decides which is right for you.' },
  { match: /osteoporos|weak bone|bone density|calcium|vitamin ?d/i, link: '/patient-education/osteoporosis', text: 'Osteoporosis makes bones fragile, usually without symptoms until something breaks. A bone density test detects it. Weight-bearing exercise, enough calcium and vitamin D and avoiding smoking help – ask the doctor before starting supplements.' },
  { chip: 'Joint replacement', match: /replacement|tkr|thr|arthritis/i, link: '/services/joint-replacement-clinic', text: 'Total knee and hip replacement are considered when arthritis pain limits daily life despite medicines, exercise and other treatment. Whether you need it, and the recovery time, depend on your examination and X-rays.' },
  { match: /endoscop|spine surgery|ube|operation|surgery|laser/i, link: '/services/endoscopy-minimal-invasive-clinic', text: 'Dr. Samal offers minimally invasive spine surgery, including UBE and transforaminal endoscopic surgery. Most back problems do not need surgery; suitability is decided after examining you and reviewing your scans.' },
  { match: /physio|exercise|rehab|yoga/i, link: '/services/physiotherapy-rehab-clinic', text: 'Physiotherapy helps restore strength and movement. The right exercises depend on the diagnosis, so get assessed first, and stop any exercise that causes sharp or spreading pain.' },
  { match: /medicine|medication|tablet|painkiller|dose|injection/i, text: 'I can’t suggest medicines or doses. Please speak to the doctor, and tell them about your other illnesses and medicines.' },
  { chip: 'Timings', match: /tim(e|ing)|\bopd\b|open|hours|when|sunday/i, text: `OPD timings:\n${timings}\nPlease call to confirm before visiting.` },
  { match: /where|address|location|direction|map|clinic|hospital|kims/i, link: '/contact', text: HERO.clinics.map((c) => `• ${c.name}: ${c.address}`).join('\n') },
  { match: /fee|cost|charge|price|insurance/i, text: `Fees and insurance details are not listed here. Please call ${phones}.` },
  { chip: 'Book appointment', match: /book|appointment|consult|visit|slot/i, book: true, text: 'You can request an appointment here; the clinic confirms your time on WhatsApp.' },
  { match: /call|phone|contact|number|whatsapp|email/i, text: `Phone / WhatsApp: ${phones}\nEmail: ${HERO.contact.email}` },
  { match: /doctor|puspak|samal|qualif|experience|who/i, link: '/about', text: `${HERO.profile.name}, ${HERO.profile.title} – ${HERO.profile.highestQualification}. ${HERO.profile.affiliation}.` },
  { match: /seafar|dg ?shipping|marine|crew/i, link: '/services/dg-shipping', text: `For the DG Shipping service for seafarers, please call ${phones} to check what is offered.` },
  { match: /^(hi+|hello|hey|namaste|good (morning|evening|afternoon))\b/i, text: 'Hello! Where is your pain or problem? You can type it, or choose a topic below.' },
  { match: /thank|bye|ok\b/i, text: 'You’re welcome. Take care.' },
];

export const UNKNOWN = `I don’t have an answer for that. Try naming the body part or problem (for example “knee pain”), or call ${phones}.`;

export function answer(question) {
  if (EMERGENCY.match.test(question)) return { text: EMERGENCY.text, emergency: true };
  const topic = TOPICS.find((t) => t.match.test(question));
  return topic ? { text: topic.text, link: topic.link, book: topic.book || Boolean(topic.link) } : { text: UNKNOWN, book: true };
}
