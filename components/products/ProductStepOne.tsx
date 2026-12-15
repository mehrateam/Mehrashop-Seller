"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  CaretDownIcon,
  CaretLeftIcon,
  CheckIcon,
  CheckCircleIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  PackageIcon,
  RecycleIcon,
  SealCheckIcon,
  TagIcon,
} from "@phosphor-icons/react"
import { ProductWizard } from "@/components/products/ProductWizard"
import { Button } from "@/components/ui/button"
import { readAiDraft, writeAiDraft } from "@/lib/ai-fill"
import { fetchDraftLimit } from "@/lib/products"
import { cn } from "@/lib/utils"
import {
  canEditDetails,
  canSelectCategory,
  categoryColumns,
  categoryLeaves,
  isOpenDraft,
  categoryPath,
  commissionText,
  fetchCategories,
  fetchStepOne,
  findCategory,
  placeholderIds,
  saveStepOne,
  selectedCategory,
  type CategoryNode,
} from "@/lib/product-step"

export function ProductStepOne({ productId }: { productId: number }) {
  const router = useRouter()
  const [blocked, setBlocked] = useState("")
  const [tree, setTree] = useState<CategoryNode[]>([])
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [savedId, setSavedId] = useState(0)
  const [faName, setFaName] = useState("")
  const [enName, setEnName] = useState("")
  const [metaTitle, setMetaTitle] = useState("")
  const [metaDescription, setMetaDescription] = useState("")
  const [levels, setLevels] = useState<number[]>([])
  const [subs, setSubs] = useState<number[]>([])
  const [subQuery, setSubQuery] = useState("")
  const [productType, setProductType] = useState<"new" | "stock">("new")
  const [original, setOriginal] = useState(false)
  const [fieldsLocked, setFieldsLocked] = useState(false)
  const [openDraft, setOpenDraft] = useState(false)
  const [needsReview, setNeedsReview] = useState(false)
  const editing = productId > 0
  const categoryLocked = editing && !openDraft
  const columns = categoryColumns(tree, levels)
  const leaf = selectedCategory(tree, levels)
  const stockAllowed = Boolean(leaf && (leaf.is_placeholder || leaf.stock_active))
  const path = leaf ? categoryPath(tree, leaf.id) : categoryPath(tree, levels[levels.length - 1] || 0)
  const leafChoices = categoryLeaves(tree)
  const subChoices = leafChoices.filter((row) => {
    if (row.node.id === leaf?.id || subs.includes(row.node.id)) return false
    const term = subQuery.trim().toLocaleLowerCase()
    return !term || row.path.toLocaleLowerCase().includes(term)
  })
  const control =
    "h-12 w-full rounded-2xl border border-input bg-muted/40 px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/10 disabled:cursor-default disabled:border-transparent disabled:bg-muted disabled:text-foreground disabled:opacity-100"

  useEffect(() => {
    if (editing) return
    let alive = true
    fetchDraftLimit()
      .then((res) => {
        if (alive) setBlocked(res.can_create ? "" : res.message)
      })
      .catch(() => {
        if (alive) setBlocked("")
      })
    return () => {
      alive = false
    }
  }, [editing])

  useEffect(() => {
    let alive = true
    Promise.all([fetchCategories(), editing ? fetchStepOne(productId) : Promise.resolve(null)])
      .then(([categories, step]) => {
        if (!alive) return
        setTree(categories)
        if (step) {
          const ids = categoryPath(categories, step.main_category || 0).map((node) => node.id)
          const draft = isOpenDraft(step)
          setFaName(step.fa_name || "")
          setEnName(step.en_name || "")
          setMetaTitle(step.meta_title || "")
          setMetaDescription(step.meta_description || "")
          setLevels(ids)
          setSubs(step.sub_category || [])
          setProductType(step.product_type === "stock" ? "stock" : "new")
          setOriginal(Boolean(step.is_original))
          setOpenDraft(draft)
          setFieldsLocked(!draft && !canEditDetails(step))
          setNeedsReview(Boolean(step.needs_seller_review))
          setSavedId(step.id)
        } else {
          setOpenDraft(false)
          setFieldsLocked(false)
          const ai = readAiDraft()
          if (ai && !ai.appliedStep1) {
            const result = ai.result
            const ids = categoryPath(categories, ai.seed.category_id).map((node) => node.id)
            setFaName(result?.fa_name || ai.seed.fa_name || "")
            setEnName(result?.en_name || "")
            setMetaTitle(result?.meta_title || "")
            setMetaDescription(result?.meta_description || ai.seed.short_description || "")
            setLevels(ids)
            writeAiDraft({ ...ai, appliedStep1: true })
          }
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
  }, [editing, productId])

  const type = !fieldsLocked && productType === "stock" && !stockAllowed ? "new" : productType
  const [fromAi] = useState(() => !productId && Boolean(readAiDraft()))

  return (
    <ProductWizard
      step={1}
      productId={productId}
      title="نوع و گروه کالا"
      subtitle={editing ? "ویرایش کالا" : "تعریف کالای جدید"}
      backHref={fromAi ? "/products/new?step=ai" : "/products/new"}
      backLabel={fromAi ? "اطلاعات اولیه" : "جستجو"}
      nextLabel="اطلاعات و ویژگی‌ها"
    >

      {blocked ? (
        <p className="rounded-2xl border border-[#DD794F]/30 bg-[#DD794F]/10 px-4 py-3 text-sm leading-7 text-[#9a4e2c]">{blocked}</p>
      ) : !ready ? (
        <div className="animate-pulse rounded-2xl border bg-card p-6 shadow-sm">
          <div className="h-4 w-32 rounded-lg bg-muted" />
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="h-11 rounded-xl bg-muted" />
            <div className="h-11 rounded-xl bg-muted" />
            <div className="h-11 rounded-xl bg-muted" />
            <div className="h-24 rounded-xl bg-muted" />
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
            if (fieldsLocked) {
              if (editing) router.push(`/products/new?step=2&product=${productId}`)
              return
            }
            if (!faName.trim() || !enName.trim() || !metaTitle.trim() || !metaDescription.trim()) {
              setError("لطفا همه فیلدهای الزامی را تکمیل کنید")
              return
            }
            if (!leaf) {
              setError(levels.length ? "این دسته برای ثبت محصول فعال نیست" : "دسته قابل ثبت محصول را انتخاب کنید")
              return
            }
            setSaving(true)
            setError("")
            saveStepOne(savedId, {
              fa_name: faName.trim(),
              en_name: enName.trim(),
              meta_title: metaTitle.trim(),
              meta_description: metaDescription.trim(),
              main_category: leaf.id,
              sub_category: subs,
              product_type: type,
              is_original: original,
            })
              .then((step) => {
                setSavedId(step.id)
                router.push(`/products/new?step=2&product=${step.id}`)
              })
              .catch((err: unknown) => {
                setError(err instanceof Error ? err.message : "ذخیره کالا انجام نشد")
              })
              .finally(() => setSaving(false))
          }}
        >
          {categoryLocked ? (
            <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 xl:col-span-2">
              <LockSimpleIcon className="mt-0.5 size-5 shrink-0 text-primary" weight="duotone" />
              <div>
                <p className="text-sm font-semibold">
                  {fieldsLocked ? "این کالا در کاتالوگ مهراشاپ ثبت شده" : needsReview ? "دسته‌بندی را مدیریت تعیین کرده" : "گروه کالا قفل است"}
                </p>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  {fieldsLocked
                    ? "نام، نوع و گروه از کاتالوگ آمده و از اینجا عوض نمی‌شود."
                    : "نام و توضیح را می‌توانید هماهنگ کنید. گروه کالا فقط با پشتیبانی عوض می‌شود."}
                </p>
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-4 xl:col-start-1">
          <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <TagIcon className="size-5" weight="duotone" />
              </span>
              <div>
                <h2 className="font-semibold">نام کالا</h2>
                <p className="text-xs text-muted-foreground">همان نامی که خریدار می‌بیند</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">نام فارسی <span className="text-[#DD794F]">*</span></span>
                <input className={control} value={faName} disabled={fieldsLocked} placeholder="کره بادام زمینی خانگی" onChange={(e) => setFaName(e.target.value)} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">نام انگلیسی <span className="text-[#DD794F]">*</span></span>
                <input className={control} dir="ltr" value={enName} disabled={fieldsLocked} placeholder="Homemade Peanut Butter" onChange={(e) => setEnName(e.target.value)} />
              </label>
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <MagnifyingGlassIcon className="size-5" weight="duotone" />
              </span>
              <div>
                <h2 className="font-semibold">دیده شدن در جستجو</h2>
                <p className="text-xs text-muted-foreground">عنوان و توضیح کوتاه برای نتیجه جستجو</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">متا تایتل <span className="text-[#DD794F]">*</span></span>
                <input className={control} value={metaTitle} disabled={fieldsLocked} placeholder="کره بادام زمینی خانگی" onChange={(e) => setMetaTitle(e.target.value)} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">متا دیسکریپشن <span className="text-[#DD794F]">*</span></span>
                <textarea className={cn(control, "h-28 resize-none py-3")} value={metaDescription} disabled={fieldsLocked} placeholder="یک توضیح کوتاه از کالا" onChange={(e) => setMetaDescription(e.target.value)} />
              </label>
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">۴</span>
              <div>
                <h2 className="font-semibold">گروه کالا <span className="text-[#DD794F]">*</span></h2>
                <p className="text-xs text-muted-foreground">فقط دسته‌های مجاز برای ثبت انتخاب نهایی می‌شوند</p>
              </div>
            </div>
            {path.length ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {path.map((node, index) => (
                  <span key={node.id} className="flex items-center gap-1.5">
                    {index > 0 ? <CaretLeftIcon className="size-3 text-muted-foreground" /> : null}
                    <span className={cn("rounded-lg px-2 py-1 text-xs", index === path.length - 1 ? "bg-primary/10 font-semibold text-primary" : "bg-muted text-muted-foreground")}>
                      {node.name}
                    </span>
                  </span>
                ))}
              </div>
            ) : null}
            <div className="relative flex flex-col gap-3 lg:grid lg:grid-cols-2 xl:grid-cols-3">
              <span className="absolute top-5 bottom-5 start-5 w-px bg-border lg:hidden" />
              {columns.map((nodes, index) => (
                <label key={index} className="relative flex items-start gap-3 lg:flex-col lg:gap-1.5">
                  <span
                    className={cn(
                      "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold lg:hidden",
                      levels[index] ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground"
                    )}
                  >
                    {(index + 1).toLocaleString("fa-IR")}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">سطح {(index + 1).toLocaleString("fa-IR")}</span>
                  <span className="relative">
                    <select
                      aria-label={`سطح ${index + 1}`}
                      className={cn(control, "appearance-none pe-9")}
                      disabled={categoryLocked || (index > 0 && !levels[index - 1])}
                      value={levels[index] || ""}
                      onChange={(event) => {
                        const id = Number(event.target.value)
                        const picked = nodes.find((node) => node.id === id)
                        if (picked?.is_placeholder) {
                          const chain = placeholderIds(tree)
                          if (chain.length) setLevels(chain)
                          return
                        }
                        setLevels([...levels.slice(0, index), id].filter(Boolean))
                      }}
                    >
                      <option value="">انتخاب کنید</option>
                      {nodes.map((node) => (
                        <option
                          key={node.id}
                          value={node.id}
                          disabled={!canSelectCategory(node) && !node.children.length}
                        >
                          {node.name}{canSelectCategory(node) ? "" : " (فقط مسیر)"}
                        </option>
                      ))}
                    </select>
                    <CaretDownIcon className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  </span>
                  </span>
                </label>
              ))}
            </div>
            {leaf && !leaf.is_placeholder ? (
              <p className="rounded-xl bg-primary/10 px-3 py-2.5 text-sm text-primary">
                کمیسیون این دسته <span className="font-bold">{commissionText(leaf.commission)}٪</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">بر اساس دسته اصلی حساب می‌شود.</span>
              </p>
            ) : levels.length ? (
              <p className="text-xs text-muted-foreground">این دسته برای ثبت محصول فعال نیست یا هنوز دسته قابل ثبت انتخاب نشده است.</p>
            ) : null}
          </section>

          <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <div>
              <h2 className="font-semibold">گروه‌های فرعی</h2>
              <p className="mt-1 text-xs text-muted-foreground">اگر کالا در دسته‌های دیگری هم دیده می‌شود</p>
            </div>
            <input
              className={control}
              value={subQuery}
              disabled={fieldsLocked}
              placeholder="جستجوی دسته فرعی"
              onChange={(event) => setSubQuery(event.target.value)}
            />
            <div className="relative">
              <select
                aria-label="گروه‌های فرعی"
                className={cn(control, "appearance-none pe-9")}
                disabled={fieldsLocked}
                value=""
                onChange={(event) => {
                  const id = Number(event.target.value)
                  if (id && !subs.includes(id) && id !== leaf?.id) setSubs([...subs, id])
                }}
              >
                <option value="">افزودن گروه فرعی</option>
                {subChoices.map((row) => (
                  <option key={row.node.id} value={row.node.id}>
                    {row.path}
                  </option>
                ))}
              </select>
              <CaretDownIcon className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
            {subs.length ? (
              <div className="flex flex-wrap gap-2">
                {subs.map((id) => (
                  <button
                    key={id}
                    type="button"
                    disabled={fieldsLocked}
                    className="inline-flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-medium disabled:opacity-100"
                    onClick={() => setSubs(subs.filter((item) => item !== id))}
                  >
                    {leafChoices.find((row) => row.node.id === id)?.path || findCategory(tree, id)?.name || id}
                    {fieldsLocked ? null : <span className="text-muted-foreground">×</span>}
                  </button>
                ))}
              </div>
            ) : null}
          </section>
          </div>

          <aside className={cn("flex flex-col gap-4 xl:sticky xl:top-4 xl:col-start-2", categoryLocked ? "xl:row-start-2" : "xl:row-start-1")}>
          <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
            <h2 className="font-semibold">نوع کالا <span className="text-[#DD794F]">*</span></h2>
            <p className="mt-1 text-xs text-muted-foreground">عنوان، اصل بودن و نو یا استوک کالا را یکتا می‌کند</p>
            <div className="mt-4 grid gap-3">
              {(
                [
                  ["new", "کالای نو", "استفاده‌نشده", PackageIcon],
                  ["stock", "کالای استوک", "دسته‌دوم", RecycleIcon],
                ] as const
              ).map(([id, title, hint, Icon]) => {
                const active = type === id
                const off = fieldsLocked || (id === "stock" && !stockAllowed)
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={off}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-colors disabled:cursor-default",
                      active ? "border-primary bg-primary/10" : "bg-background hover:bg-muted",
                      off && !active && "opacity-50"
                    )}
                    onClick={() => {
                      if (id === "stock" && !stockAllowed) return
                      setProductType(id)
                    }}
                  >
                    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                      <Icon className="size-5" weight="duotone" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
                    </span>
                    <CheckCircleIcon className={cn("size-5 shrink-0", active ? "text-primary" : "text-transparent")} weight="fill" />
                  </button>
                )
              })}
            </div>
            {!fieldsLocked && !leaf ? <p className="mt-3 text-xs text-[#DD794F]">برای استوک، اول دسته قابل ثبت را انتخاب کنید.</p> : null}
            {!fieldsLocked && Boolean(leaf) && !stockAllowed ? (
              <p className="mt-3 text-xs text-[#DD794F]">فروش استوک برای این دسته فعال نیست.</p>
            ) : null}
            <button
              type="button"
              disabled={fieldsLocked}
              aria-pressed={original}
              className={cn(
                "mt-3 flex w-full items-center gap-3 rounded-2xl border p-3.5 text-start transition-colors disabled:cursor-default",
                original ? "border-primary bg-primary/10" : "bg-background hover:bg-muted"
              )}
              onClick={() => setOriginal((value) => !value)}
            >
              <SealCheckIcon className={cn("size-6 shrink-0", original ? "text-primary" : "text-muted-foreground")} weight={original ? "fill" : "duotone"} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">نشان کالای اصل</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">اگر غیراصل است، بردارید</span>
              </span>
              <span aria-hidden className={cn("flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors", original ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background")}>
                <CheckIcon className={cn("size-3.5 transition-transform", original ? "scale-100" : "scale-0")} weight="bold" />
              </span>
            </button>
          </section>

          {error ? <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p> : null}

          <div className="hidden xl:block">
            <Button type="submit" size="lg" className="h-12 w-full rounded-2xl text-base" disabled={saving || (fieldsLocked && !editing)}>
              {saving ? "در حال ذخیره..." : "تایید و ادامه"}
            </Button>
            <p className="mt-2 text-center text-xs leading-6 text-muted-foreground">
              {fieldsLocked ? "مشخصات کاتالوگ از اینجا عوض نمی‌شود." : "با تایید، مرحله اطلاعات و ویژگی‌ها باز می‌شود."}
            </p>
          </div>
          </aside>

          <div className="fixed inset-x-3 bottom-3 z-30 xl:hidden">
            {fieldsLocked && !editing ? (
              <p className="rounded-2xl border bg-card/95 px-4 py-3 text-center text-sm shadow-lg backdrop-blur">مشخصات این کالا از کاتالوگ است</p>
            ) : (
              <Button type="submit" size="lg" className="h-12 w-full rounded-2xl text-base shadow-lg" disabled={saving}>
                {saving ? "در حال ذخیره..." : "تایید و ادامه"}
              </Button>
            )}
          </div>
        </form>
      )}
    </ProductWizard>
  )
}
