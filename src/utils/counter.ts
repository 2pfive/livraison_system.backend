import { Schema, model } from 'mongoose'

interface CounterDoc {
  _id: string
  value: number
}

const counterSchema = new Schema<CounterDoc>({
  _id: String,
  value: { type: Number, default: 0 },
})

const Counter = model<CounterDoc>('Counter', counterSchema)

/** Incrément atomique — évite les doublons de référence sans transaction. */
export async function nextSequence(name: string, startAt = 0): Promise<number> {
  const doc = await Counter.findByIdAndUpdate(
    name,
    { $inc: { value: 1 }, $setOnInsert: { _id: name } },
    { returnDocument: 'after', upsert: true },
  ).lean()

  return startAt + doc.value
}

export async function resetSequence(name: string): Promise<void> {
  await Counter.findByIdAndUpdate(name, { value: 0 }, { upsert: true })
}
