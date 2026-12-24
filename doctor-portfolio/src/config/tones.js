// Card accents, used one per card (see .tone-* in index.css).
const TONES = ['tone-blue', 'tone-green', 'tone-purple', 'tone-orange'];

export const toneAt = (index) => TONES[index % TONES.length];
