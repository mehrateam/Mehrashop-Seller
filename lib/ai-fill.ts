import { apiFetch } from "@/lib/auth"
import type { AttrDraft, StepTwoAttribute } from "@/lib/product-step"

const ROOT = "/dashboard/api/02/products/seller"
export const AI_DRAFT_KEY = "ms_ai_fill_draft"

type Ok<T> = { message?: unknown; data: T; is_success: boolean }

export type AiFillSeed = {
  fa_name: string
  short_description: string
  category_id: number
  brand_id?: number | null
  source_url?: string
}

export type AiFillAttribute = {
  id: number
  confidence: "found" | "guessed"
  source_url?: string | null
  text_value?: string
  selective_value?: number
  multi_text_value?: Array<{ multi_text_attribute: number; text_value: string }>
}

export type AiFillResult = {
  fa_name: string
  en_name: string
  brand: number | null
  meta_title: string
  meta_description: string
  full_description: string
  important_tips: string[]
  attributes: AiFillAttribute[]
  sources: string[]
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
  quota?: { used: number; limit: number; remaining: number }
}

export type AiFillDraft = {
  seed: AiFillSeed
  result: AiFillResult | null
  guessed: Record<string, true>
  appliedStep1?: boolean
  appliedStep2?: boolean
}

function failText(message: unknown) {
  if (typeof message === "string" && message) return message
  return "خطا در ارتباط با سرور"
}

export function readAiDraft(): AiFillDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = sessionStorage.getItem(AI_DRAFT_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AiFillDraft
  } catch {
    return null
  }
}

export function writeAiDraft(draft: AiFillDraft) {
  sessionStorage.setItem(AI_DRAFT_KEY, JSON.stringify(draft))
}

export function clearAiDraft() {
  sessionStorage.removeItem(AI_DRAFT_KEY)
}

export function confirmGuess(key: string) {
  const draft = readAiDraft()
  if (!draft?.guessed?.[key]) return
  const guessed = { ...draft.guessed }
  delete guessed[key]
  writeAiDraft({ ...draft, guessed })
}

export function guessedFromResult(result: AiFillResult) {
  const guessed: Record<string, true> = {}
  result.attributes.forEach((row) => {
    if (row.confidence === "guessed") guessed[`attr:${row.id}`] = true
  })
  if (result.important_tips?.length) guessed.tips = true
  if (result.full_description) guessed.description = true
  return guessed
}

export function attributeDraftsFromAi(attributes: StepTwoAttribute[], rows: AiFillAttribute[]) {
  const drafts: Record<number, AttrDraft> = {}
  attributes.forEach((attr) => {
    drafts[attr.id] = { text: "", selective: 0, multi: {} }
  })
  rows.forEach((row) => {
    if (!drafts[row.id]) return
    const multi: Record<number, string> = {}
    ;(row.multi_text_value || []).forEach((item) => {
      if (item.multi_text_attribute) multi[item.multi_text_attribute] = item.text_value || ""
    })
    drafts[row.id] = {
      text: row.text_value || "",
      selective: Number(row.selective_value || 0),
      multi,
    }
  })
  return drafts
}

export async function fetchAiFillStatus() {
  const res = await apiFetch(`${ROOT}/ai-fill/`)
  const body = (await res.json().catch(() => null)) as Ok<{ enabled: boolean }> | null
  if (!res.ok || !body?.is_success) throw new Error(failText(body?.message))
  return Boolean(body.data?.enabled)
}

export async function requestAiFill(input: AiFillSeed) {
  const res = await apiFetch(`${ROOT}/ai-fill/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fa_name: input.fa_name,
      short_description: input.short_description,
      category_id: input.category_id,
      brand_id: input.brand_id || null,
      source_url: input.source_url || "",
    }),
  })
  const body = (await res.json().catch(() => null)) as Ok<AiFillResult> | null
  if (!res.ok || !body?.is_success) throw new Error(failText(body?.message))
  return body.data
}
