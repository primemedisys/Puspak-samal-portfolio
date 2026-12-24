/**
 * Fixed content of the homepage hero (and the fallback for booking, call and social buttons), so the top of
 * the website looks and works the same when the backend is stopped.
 * NOTE: dashboard edits to hero text, slides, timings or social links do NOT change the hero – edit this file.
 */
export const HERO = {
  profile: {
    name: "Prof. Dr. Pushpak Samal",
    nameLead: "Dr. Pushpak",
    nameTyped: "Samal",
    title: "Orthopaedic & Spine Surgeon",
    specializations: [
      "Orthopaedic Surgeon",
      "Spine Surgery Specialist",
      "Joint Replacement Specialist",
    ],
    highestQualification: "MBBS, MS (Orthopaedics)",
    affiliation: "KIMS Superspeciality Hospital, Bhubaneswar",
    intro:
      "Dr. Pushpak Samal is a highly experienced and compassionate Orthopaedics & Spine Surgeon dedicated to providing exceptional patient care.",
    photo:
      "site:images.jpeg",
    avatar: "site:doctor-avatar.png",
  },
  contact: {
    phones: [
      { display: "+91 78733 66631", tel: "+917873366631" },
      { display: "+91 78733 66632", tel: "+917873366632" },
    ],
    email: "info.orthospinecare@gmail.com",
    whatsapp: "917873366631",
  },
  social: {
    linkedin: "https://www.linkedin.com/in/dr-puspak-samal-a86771280/",
    facebook: "https://www.facebook.com/profile.php?id=100093944354071",
    instagram: "https://www.instagram.com/dr_pushpak_samal/",
    youtube: "https://www.youtube.com/@Prof.Dr.PuspakSamalorthospinec",
  },
  clinics: [
    {
      _id: "6b2a6b2d1185b1940c1e9cc2",
      name: "Ortho Spine Care",
      role: "Evening clinic",
      address:
        "B13, HIG Duplex, BDA Colony, RBI Colony, Baramunda, Bhubaneswar, Odisha 751003",
      days: "Monday – Saturday",
      hours: "6:00 PM – 7:30 PM",
      phones: ["+917873366631", "+917873366632"],
      whatsapp: "917873366631",
      mapUrl:
        "https://www.google.com/maps/search/?api=1&query=Ortho+Spine+Care+Baramunda+Bhubaneswar",
    },
    {
      _id: "6b2a6b2d1185b1940c1e9cc3",
      name: "KIMS Super Speciality Hospital",
      role: "Senior Consultant Orthopaedics & Spine Surgeon",
      address: "Bhubaneswar, Odisha",
      days: "Monday – Saturday",
      hours: "9:00 AM – 5:00 PM",
      phones: [],
      mapUrl:
        "https://www.google.com/maps/search/?api=1&query=KIMS+Super+Speciality+Hospital+Bhubaneswar",
    },
  ],
  hero: {
    autoplay: true,
    intervalSec: 8,
    slides: [
      {
        video: "/videos/hero-slide-1.mp4",
        poster: "site:doctor-surgery.webp",
        posterPosition: "center 30%",
        topic: "Endoscopic spine surgery",
        caption:
          "UBE and transforaminal endoscopic spine surgery under local anaesthesia – minimally invasive, with faster recovery.",
        linkLabel: "About endoscopic spine care",
        linkTo: "/services/endoscopy-minimal-invasive-clinic",
      },
      {
        video: "/videos/hero-slide-2.mp4",
        poster: "site:hero-3.webp",
        posterPosition: "center",
        topic: "Back & neck pain",
        caption:
          "Disc herniation, sciatica, spinal canal stenosis, deformity and degenerative disc disease.",
        linkLabel: "Spine conditions treated",
        linkTo: "/patient-education/spine",
      },
      {
        video: "/videos/hero-slide-3.mp4",
        poster: "site:hero-1.webp",
        posterPosition: "60% center",
        topic: "Complex trauma care",
        caption: "Fracture care including pelvic and acetabular surgery.",
        linkLabel: "About trauma & fracture care",
        linkTo: "/services/trauma-fracture-clinic",
      },
      {
        video: "/videos/hero-slide-4.mp4",
        poster: "site:hero-2.webp",
        posterPosition: "65% center",
        topic: "Joint replacement & arthroscopy",
        caption:
          "Total knee and total hip replacement, arthroscopy and sports medicine.",
        linkLabel: "About joint replacement",
        linkTo: "/services/joint-replacement-clinic",
      },
    ],
  },
};
