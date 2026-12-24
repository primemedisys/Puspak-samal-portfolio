import mongoose from 'mongoose';

// Atomic sequence numbers (used for readable patient IDs like PS-000123).
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });

const Counter = mongoose.model('Counter', counterSchema);

export async function nextSequence(name, count = 1) {
  const doc = await Counter.findByIdAndUpdate(name, { $inc: { seq: count } }, { new: true, upsert: true });
  return doc.seq - count + 1; // first number of the reserved block
}

export default Counter;
