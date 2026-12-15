"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArticleIcon,
  ArrowsClockwiseIcon,
  CaretDownIcon,
  CheckCircleIcon,
  ClockIcon,
  LeafIcon,
  SlidersHorizontalIcon,
  LightbulbIcon,
  PencilSimpleIcon,
  PlusIcon,
  SketchLogoIcon,
  SpinnerGapIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react"
import { ProductWizard } from "@/components/products/ProductWizard"
import { Button } from "@/components/ui/button"
import { RichTextEditor } from "@/components/ui/rich-text-editor"
import {
  attributeDraftsFromAi,
  confirmGuess,
  guessedFromResult,
  readAiDraft,
  requestAiFill,
  writeAiDraft,
} from "@/lib/ai-fill"
import {
  attributePayload,
  canEditDetails,
  draftsFrom,
  fetchStepTwo,
  plainText,
  saveStepTwo,
  type AttrDraft,
  type StepTwoAttribute,
  type StepTwoNamed,
} from "@/lib/product-step"
import { cn } from "@/lib/utils"

const control =
  "h-12 w-full rounded-2xl border border-input bg-muted/40 px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/10 disabled:cursor-default disabled:border-transparent disabled:bg-muted disabled:text-foreground disabled:opacity-100"

export function ProductStepTwo({ productId }: { productId: number }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [editable, setEditable] = useState(true)
  const [review, setReview] = useState(false)
  const [productType, setProductType] = useState<"new" | "stock">("new")
  const [attributes, setAttributes] = useState<StepTwoAttribute[]>([])
  const [brands, setBrands] = useState<StepTwoNamed[]>([])
  const [natures, setNatures] = useState<StepTwoNamed[]>([])
  const [drafts, setDrafts] = useState<Record<number, AttrDraft>>({})
  const [brand, setBrand] = useState(0)
  const [description, setDescription] = useState("")
  const [picked, setPicked] = useState<number[]>([])
  const [tips, setTips] = useState<string[]>([])
  const [defects, setDefects] = useState<string[]>([])
  const [age, setAge] = useState("")
  const [tipDraft, setTipDraft] = useState("")
  const [defectDraft, setDefectDraft] = useState("")
  const [showRequired, setShowRequired] = useState(false)
  const [guessed, setGuessed] = useState<Record<string, true>>({})
  const [sources, setSources] = useState<string[]>([])
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [aiFilled, setAiFilled] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState("")
  const stock = productType === "stock"
  const unknownBrand = brands.find((item) => item.fa_name === "برند ناشناس")
  const brandName = brands.find((item) => item.id === brand)?.fa_name || "برند ناشناس"
  const filled = attributePayload(attributes, drafts).length
  const descriptionEmpty = !plainText(description)
  const ageEmpty = stock && !age.trim()
  const requiredMessage = !showRequired
    ? ""
    : descriptionEmpty && ageEmpty
      ? "توضیح کالا و عمر کالا را بنویسید."
      : descriptionEmpty
        ? "توضیح کالا را بنویسید."
        : ageEmpty
          ? "عمر کالا را بنویسید."
          : ""
  const summary = [
    ["توضیح کالا", descriptionEmpty ? "نوشته نشده" : "نوشته شده", !descriptionEmpty, ArticleIcon],
    ...(stock ? [["عمر کالا", age.trim() || "نوشته نشده", !ageEmpty, ClockIcon] as const] : []),
    ["برند", brandName, true, SketchLogoIcon],
    ["ویژگی", !attributes.length ? "نیازی نیست" : filled ? filled.toLocaleString("fa-IR") : "اختیاری", true, SlidersHorizontalIcon],
    ["ماهیت", !natures.length ? "نیازی نیست" : picked.length ? picked.length.toLocaleString("fa-IR") : "اختیاری", true, LeafIcon],
    ["نکته مهم", tips.length ? tips.length.toLocaleString("fa-IR") : "اختیاری", true, LightbulbIcon],
  ] as const

  useEffect(() => {
    if (!productId) return
    let alive = true
    fetchStepTwo(productId)
      .then((step) => {
        if (!alive) return
        const list = step.available_brands || []
        setAttributes(step.available_attributes || [])
        setBrands(list)
        setNatures(step.available_natures || [])
        setDrafts(draftsFrom(step))
        const current = Number(step.brand || 0)
        setBrand(current || list.find((item) => item.fa_name === "برند ناشناس")?.id || 0)
        setDescription(step.full_description || "")
        setPicked(step.nature || [])
        setTips(step.important_tips || [])
        setDefects(step.product_defects || [])
        setAge(step.product_age || "")
        setProductType(step.product_type === "stock" ? "stock" : "new")
        setEditable(Boolean(step.editable))
        setReview(canEditDetails(step))
        const ai = readAiDraft()
        if (ai?.result && !ai.appliedStep2) {
          const result = ai.result
          setBrand(result.brand || list.find((item) => item.fa_name === "برند ناشناس")?.id || 0)
          setDescription(result.full_description || "")
          setTips(result.important_tips || [])
          setDrafts(attributeDraftsFromAi(step.available_attributes || [], result.attributes || []))
          setGuessed(ai.guessed || {})
          setSources(result.sources || [])
          setAiFilled(true)
          writeAiDraft({ ...ai, appliedStep2: true })
        } else if (ai?.result) {
          setGuessed(ai.guessed || {})
          setSources(ai.result.sources || [])
          setAiFilled(true)
        }
        setLoadError("")
      })
      .catch((err: unknown) => {
        if (alive) setLoadError(err instanceof Error ? err.message : "اطلاعات کالا دریافت نشد")
      })
      .finally(() => {
        if (alive) setReady(true)
      })
    return () => {
      alive = false
    }
  }, [productId])

  return (
    <ProductWizard
      step={2}
      productId={productId}
      title="اطلاعات و ویژگی‌ها"
      subtitle={productId ? "برند، ویژگی و توضیح کالا" : "اول مرحله قبل را ثبت کنید"}
      backHref={productId ? `/products/new?step=1&product=${productId}` : "/products/new?step=1"}
      backLabel="مرحله قبل"
      nextLabel="مدیا"
    >
      {!productId ? (
        <div className="rounded-2xl border bg-card px-4 py-8 text-center shadow-sm">
          <p className="text-sm text-muted-foreground">اول نوع و گروه کالا را ثبت کنید.</p>
          <Link href="/products/new?step=1" className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm text-primary-foreground">
            بازگشت به مرحله اول
          </Link>
        </div>
      ) : !ready ? (
        <div className="animate-pulse rounded-2xl border bg-card p-6 shadow-sm">
          <div className="h-4 w-32 rounded-lg bg-muted" />
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="h-12 rounded-2xl bg-muted" />
            <div className="h-12 rounded-2xl bg-muted" />
            <div className="h-28 rounded-2xl bg-muted md:col-span-2" />
          </div>
        </div>
      ) : loadError ? (
        <p className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm leading-7 text-destructive">{loadError}</p>
      ) : (
        <form
          className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]"
          onSubmit={(event) => {
            event.preventDefault()
            if (saving) return
            if (!editable) {
              router.push(`/products/new?step=3&product=${productId}`)
              return
            }
            if (descriptionEmpty || ageEmpty) {
              setError("")
              setShowRequired(true)
              document.getElementById(descriptionEmpty ? "field-description" : "field-age")?.scrollIntoView({ behavior: "smooth", block: "center" })
              return
            }
            setShowRequired(false)
            setSaving(true)
            setError("")
            saveStepTwo(productId, {
              ...(brand ? { brand } : {}),
              full_description: description.trim(),
              nature: picked,
              important_tips: tips,
              product_age: stock ? age.trim() : "",
              product_defects: stock ? defects : [],
              attribute_values: attributePayload(attributes, drafts),
              ...(aiFilled
                ? {
                    ai_filled: true,
                    ai_guessed: Object.keys(guessed),
                  }
                : {}),
            })
              .then(() => {
                const draft = readAiDraft()
                if (draft) writeAiDraft({ ...draft, guessed, appliedStep2: true })
                router.push(`/products/new?step=3&product=${productId}`)
              })
              .catch((err: unknown) => {
                setError(err instanceof Error ? err.message : "ذخیره اطلاعات انجام نشد")
              })
              .finally(() => setSaving(false))
          }}
        >
          <div className="flex flex-col gap-4 xl:col-start-1">
            {!editable ? (
              <p className="flex items-start gap-2 rounded-2xl border bg-muted/60 px-4 py-3 text-sm leading-7">
                <WarningCircleIcon className="mt-1 size-4 shrink-0 text-muted-foreground" />
                مشخصات این کالا ثبت شده و از اینجا عوض نمی‌شود.
              </p>
            ) : null}
            {review ? (
              <p className="rounded-2xl border border-[#DD794F]/30 bg-[#DD794F]/10 px-4 py-3 text-sm leading-7 text-[#9a4e2c]">
                برند، ویژگی‌ها و توضیحات را با گروه کالای جدید هماهنگ کنید.
              </p>
            ) : null}

            {aiFilled ? (
              <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-950 sm:flex-row sm:items-center sm:justify-between">
                <p>این اطلاعات با هوش مصنوعی پر شده است؛ لطفاً بررسی کنید</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!editable || aiBusy}
                  className="h-9 rounded-xl border-amber-300 bg-white"
                  onClick={() => {
                    const draft = readAiDraft()
                    if (!draft?.seed || aiBusy) return
                    setAiBusy(true)
                    setAiError("")
                    requestAiFill(draft.seed)
                      .then((result) => {
                        setBrand(result.brand || unknownBrand?.id || 0)
                        setDescription(result.full_description || "")
                        setTips(result.important_tips || [])
                        setDrafts(attributeDraftsFromAi(attributes, result.attributes || []))
                        const nextGuessed = guessedFromResult(result)
                        setGuessed(nextGuessed)
                        setSources(result.sources || [])
                        writeAiDraft({
                          ...draft,
                          result,
                          guessed: nextGuessed,
                          appliedStep1: true,
                          appliedStep2: true,
                        })
                      })
                      .catch((err: unknown) => {
                        setAiError(err instanceof Error ? err.message : "تولید دوباره انجام نشد")
                      })
                      .finally(() => setAiBusy(false))
                  }}
                >
                  {aiBusy ? <SpinnerGapIcon className="size-4 animate-spin" /> : <ArrowsClockwiseIcon className="size-4" />}
                  {aiBusy ? "در حال جست‌وجو…" : "تولید دوباره"}
                </Button>
              </div>
            ) : null}
            {aiError ? <p className="text-sm text-destructive">{aiError}</p> : null}

            {attributes.length ? (
              <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <SlidersHorizontalIcon className="size-5" weight="duotone" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold">ویژگی‌های کالا</h2>
                    <p className="text-xs text-muted-foreground">اختیاری</p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {attributes.map((attr) => {
                    const draft = drafts[attr.id] || { text: "", selective: 0, multi: {} }
                    const groups = attr.multi_groups || []
                    const needsCheck = Boolean(guessed[`attr:${attr.id}`])
                    return (
                      <div key={attr.id} className={cn("block", attr.data_type === "multi_text" && "sm:col-span-2")}>
                        <p className="mb-1.5 flex flex-wrap items-center gap-2 text-sm font-medium">
                          {attr.fa_name}
                          {attr.data_type === "multi_text" && groups.length ? (
                            <span className="text-xs font-normal text-muted-foreground">{groups.length.toLocaleString("fa-IR")} گروه</span>
                          ) : null}
                          {needsCheck ? (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">نیاز به بررسی</span>
                          ) : null}
                        </p>
                        {attr.data_type === "selective" ? (
                          <span className="relative block">
                            <select
                              className={cn(control, "appearance-none pe-10")}
                              value={draft.selective || ""}
                              disabled={!editable}
                              onChange={(event) => {
                                confirmGuess(`attr:${attr.id}`)
                                setGuessed((current) => {
                                  const next = { ...current }
                                  delete next[`attr:${attr.id}`]
                                  return next
                                })
                                setDrafts((current) => ({ ...current, [attr.id]: { ...draft, selective: Number(event.target.value) } }))
                              }}
                            >
                              <option value="">انتخاب کنید</option>
                              {attr.selective_attributes.map((option) => (
                                <option key={option.id} value={option.id}>
                                  {option.fa_title}
                                </option>
                              ))}
                            </select>
                            <CaretDownIcon className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          </span>
                        ) : attr.data_type === "multi_text" ? (
                          <div className="grid gap-2">
                            {groups.map((group) => (
                              <label key={group.id} className="block">
                                <span className="mb-1 block text-xs text-muted-foreground">{group.fa_title}</span>
                                <input
                                  className={control}
                                  value={draft.multi[group.id] || ""}
                                  disabled={!editable}
                                  placeholder={group.fa_title}
                                  onChange={(event) => {
                                    confirmGuess(`attr:${attr.id}`)
                                    setGuessed((current) => {
                                      const next = { ...current }
                                      delete next[`attr:${attr.id}`]
                                      return next
                                    })
                                    setDrafts((current) => ({
                                      ...current,
                                      [attr.id]: { ...draft, multi: { ...draft.multi, [group.id]: event.target.value } },
                                    }))
                                  }}
                                />
                              </label>
                            ))}
                          </div>
                        ) : (
                          <input
                            className={control}
                            value={draft.text}
                            disabled={!editable}
                            placeholder={attr.text_input_placeholder || attr.fa_name}
                            onChange={(event) => {
                              confirmGuess(`attr:${attr.id}`)
                              setGuessed((current) => {
                                const next = { ...current }
                                delete next[`attr:${attr.id}`]
                                return next
                              })
                              setDrafts((current) => ({ ...current, [attr.id]: { ...draft, text: event.target.value } }))
                            }}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            ) : (
              <p className="rounded-2xl border bg-card px-4 py-3 text-sm text-muted-foreground shadow-sm">برای این گروه، ویژگی جداگانه‌ای تعریف نشده.</p>
            )}

            <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <SketchLogoIcon className="size-5" weight="duotone" />
                </span>
                <div>
                  <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    برند یا نام سازنده
                    {guessed.brand ? <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">نیاز به بررسی</span> : null}
                  </h2>
                  <p className="text-xs text-muted-foreground">پیش‌فرض برند ناشناس است</p>
                </div>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">برند</span>
                <span className="relative block">
                  <select
                    className={cn(control, "appearance-none pe-10")}
                    value={brand || ""}
                    disabled={!editable}
                    onChange={(event) => {
                      confirmGuess("brand")
                      setGuessed((current) => {
                        const next = { ...current }
                        delete next.brand
                        return next
                      })
                      setBrand(Number(event.target.value))
                    }}
                  >
                    {unknownBrand ? null : <option value="">برند ناشناس</option>}
                    {brands.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.fa_name}
                      </option>
                    ))}
                  </select>
                  <CaretDownIcon className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                </span>
              </label>
            </section>

            <section id="field-description" className={cn("rounded-2xl border bg-card p-4 shadow-sm sm:p-5", showRequired && descriptionEmpty && "border-destructive")}>
              <div className="mb-4 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ArticleIcon className="size-5" weight="duotone" />
                </span>
                <div>
                  <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    توضیحات کامل
                    {guessed.description ? <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">نیاز به بررسی</span> : null}
                  </h2>
                  <p className="text-xs text-muted-foreground">آنچه خریدار باید قبل از سفارش بداند</p>
                </div>
              </div>
              <div className="block">
                <p className="mb-1.5 flex gap-1 text-sm font-medium">
                  <span>توضیح کالا</span>
                  <span className="text-[#DD794F]">*</span>
                </p>
                <RichTextEditor
                  value={description}
                  disabled={!editable}
                  onChange={(value) => {
                    confirmGuess("description")
                    setGuessed((current) => {
                      const next = { ...current }
                      delete next.description
                      return next
                    })
                    setDescription(value)
                  }}
                  className={showRequired && descriptionEmpty ? "border-destructive" : ""}
                />
                {showRequired && descriptionEmpty ? <p className="mt-2 text-sm text-destructive">توضیح کالا را بنویسید.</p> : null}
              </div>
            </section>

            {natures.length ? (
              <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <LeafIcon className="size-5" weight="duotone" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold">ماهیت کالا</h2>
                    <p className="text-xs text-muted-foreground">اختیاری</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {natures.map((item) => {
                    const on = picked.includes(item.id)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!editable}
                        title={item.description || item.fa_name}
                        className={cn("rounded-full border px-3 py-2 text-sm", on ? "border-primary bg-primary/10" : "bg-background text-muted-foreground")}
                        onClick={() => setPicked((current) => (on ? current.filter((id) => id !== item.id) : [...current, item.id]))}
                      >
                        {item.fa_name}
                      </button>
                    )
                  })}
                </div>
              </section>
            ) : null}

            <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <LightbulbIcon className="size-5" weight="duotone" />
                </span>
                <div>
                  <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    نکات مهم
                    {guessed.tips ? <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">نیاز به بررسی</span> : null}
                  </h2>
                  <p className="text-xs text-muted-foreground">اختیاری، حداکثر ۱۰ نکته</p>
                </div>
              </div>
              {editable ? (
                <div className="flex gap-2">
                  <input
                    className={control}
                    value={tipDraft}
                    maxLength={300}
                    placeholder="مثلاً دور از نور مستقیم"
                    onChange={(event) => setTipDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter") return
                      event.preventDefault()
                      const text = tipDraft.trim()
                      if (!text || tips.length >= 10) return
                      confirmGuess("tips")
                      setGuessed((current) => {
                        const next = { ...current }
                        delete next.tips
                        return next
                      })
                      setTips((current) => [...current, text])
                      setTipDraft("")
                    }}
                  />
                  <button
                    type="button"
                    className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
                    onClick={() => {
                      const text = tipDraft.trim()
                      if (!text || tips.length >= 10) return
                      confirmGuess("tips")
                      setGuessed((current) => {
                        const next = { ...current }
                        delete next.tips
                        return next
                      })
                      setTips((current) => [...current, text])
                      setTipDraft("")
                    }}
                  >
                    <PlusIcon className="size-5" />
                  </button>
                </div>
              ) : null}
              <ul className={cn("flex flex-col gap-2", editable && "mt-3")}>
                {tips.map((tip, index) => (
                  <li key={`${tip}-${index}`} className="flex items-start gap-2 rounded-xl bg-muted px-3 py-2.5">
                    <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm">{tip}</span>
                    {editable ? (
                      <span className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          className="text-muted-foreground"
                          onClick={() => {
                            setTips((current) => current.filter((_, item) => item !== index))
                            setTipDraft(tip)
                          }}
                        >
                          <PencilSimpleIcon className="size-4" />
                        </button>
                        <button type="button" className="text-muted-foreground" onClick={() => setTips((current) => current.filter((_, item) => item !== index))}>
                          <XIcon className="size-4" />
                        </button>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>

            {sources.length ? (
              <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 text-start"
                  onClick={() => setSourcesOpen((open) => !open)}
                >
                  <span>
                    <span className="block text-sm font-semibold">منابع هوش مصنوعی</span>
                    <span className="text-xs text-muted-foreground">{sources.length.toLocaleString("fa-IR")} لینک</span>
                  </span>
                  <CaretDownIcon className={cn("size-4 text-muted-foreground transition-transform", sourcesOpen && "rotate-180")} />
                </button>
                {sourcesOpen ? (
                  <ul className="mt-3 flex flex-col gap-2">
                    {sources.map((url) => (
                      <li key={url}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-primary underline-offset-4 hover:underline" dir="ltr">
                          {url}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}

            {stock ? (
              <section id="field-age" className={cn("rounded-2xl border bg-card p-4 shadow-sm sm:p-5", showRequired && ageEmpty && "border-destructive")}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ClockIcon className="size-5" weight="duotone" />
                  </span>
                  <div>
                    <h2 className="flex gap-1 text-sm font-semibold">
                      عمر کالا
                      <span className="text-[#DD794F]">*</span>
                    </h2>
                    <p className="text-xs text-muted-foreground">برای کالای استوک الزامی است</p>
                  </div>
                </div>
                <input
                  className={cn(control, showRequired && ageEmpty && "border-destructive")}
                  value={age}
                  disabled={!editable}
                  placeholder="مثال: ۲ سال کارکرد"
                  aria-invalid={showRequired && ageEmpty}
                  onChange={(event) => setAge(event.target.value)}
                />
                {showRequired && ageEmpty ? <p className="mt-2 text-sm text-destructive">عمر کالا را بنویسید.</p> : null}
              </section>
            ) : null}

            {stock ? (
              <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <WarningCircleIcon className="size-5" weight="duotone" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold">ایرادهای کالا</h2>
                    <p className="text-xs text-muted-foreground">حداکثر ۲۰ مورد، هر کدام تا ۳۰۰ حرف</p>
                  </div>
                </div>
                {editable ? (
                  <div className="flex gap-2">
                    <input
                      className={control}
                      value={defectDraft}
                      maxLength={300}
                      placeholder="مثال: شکستگی جزئی"
                      onChange={(event) => setDefectDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter") return
                        event.preventDefault()
                        const text = defectDraft.trim()
                        if (!text || defects.length >= 20) return
                        setDefects((current) => [...current, text])
                        setDefectDraft("")
                      }}
                    />
                    <button
                      type="button"
                      className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
                      onClick={() => {
                        const text = defectDraft.trim()
                        if (!text || defects.length >= 20) return
                        setDefects((current) => [...current, text])
                        setDefectDraft("")
                      }}
                    >
                      <PlusIcon className="size-5" />
                    </button>
                  </div>
                ) : null}
                <ul className={cn("flex flex-col gap-2", editable && "mt-3")}>
                  {defects.map((defect, index) => (
                    <li key={`${defect}-${index}`} className="flex items-start gap-2 rounded-xl bg-muted px-3 py-2.5">
                      <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm">{defect}</span>
                      {editable ? (
                        <span className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            className="text-muted-foreground"
                            onClick={() => {
                              setDefects((current) => current.filter((_, item) => item !== index))
                              setDefectDraft(defect)
                            }}
                          >
                            <PencilSimpleIcon className="size-4" />
                          </button>
                          <button type="button" className="text-muted-foreground" onClick={() => setDefects((current) => current.filter((_, item) => item !== index))}>
                            <XIcon className="size-4" />
                          </button>
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="flex flex-col gap-4 xl:sticky xl:top-4 xl:col-start-2 xl:row-start-1">
            <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
              <h2 className="font-semibold">خلاصه این مرحله</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {stock ? "توضیح کالا و عمر کالا الزامی است. بقیه اختیاری است." : "فقط توضیح کالا الزامی است. بقیه اختیاری است."}
              </p>
              <div className="mt-4 grid gap-3">
                {summary.map(([title, value, done, Icon]) => (
                  <div key={title} className={cn("flex items-center gap-3 rounded-2xl border p-3.5", done ? "border-primary bg-primary/10" : "bg-background")}>
                    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", done ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
                      <Icon className="size-5" weight="duotone" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{title}</span>
                      <span className={cn("mt-0.5 block truncate text-xs", done ? "font-medium text-primary" : "text-foreground")}>{value}</span>
                    </span>
                    <CheckCircleIcon className={cn("size-5 shrink-0", done ? "text-primary" : "text-transparent")} weight="fill" />
                  </div>
                ))}
              </div>
            </section>
            {requiredMessage || error ? (
              <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{requiredMessage || error}</p>
            ) : null}
            <div className="hidden xl:block">
              <Button type="submit" size="lg" className="h-12 w-full rounded-2xl text-base" disabled={saving}>
                {saving ? "در حال ذخیره..." : "تایید و ادامه"}
              </Button>
              <p className="mt-2 text-center text-xs leading-6 text-muted-foreground">
                {editable ? "با تایید، مرحله مدیا باز می‌شود." : "مشخصات از اینجا عوض نمی‌شود."}
              </p>
            </div>
          </aside>

          <div className="fixed inset-x-3 bottom-3 z-30 xl:hidden">
            {requiredMessage ? <p className="mb-2 rounded-2xl bg-destructive px-4 py-2.5 text-sm text-white shadow-lg">{requiredMessage}</p> : null}
            <Button type="submit" size="lg" className="h-12 w-full rounded-2xl text-base shadow-lg" disabled={saving}>
              {saving ? "در حال ذخیره..." : "تایید و ادامه"}
            </Button>
          </div>
        </form>
      )}
    </ProductWizard>
  )
}
