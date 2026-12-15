"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CaretDownIcon, CaretRightIcon, CheckCircleIcon, LightbulbIcon, MagnifyingGlassIcon, MagicWandIcon, SpinnerGapIcon, XIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { fetchAiFillStatus, guessedFromResult, requestAiFill, writeAiDraft, type AiFillSeed } from "@/lib/ai-fill"
import { categoryLeaves, fetchCategories, type CategoryNode } from "@/lib/product-step"
import { cn } from "@/lib/utils"

const control =
  "h-12 w-full rounded-2xl border border-input bg-muted/40 px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/10"

const WAIT_STEPS = [
  "جست‌وجوی محصول در دنیای گیاهی",
  "جور کردن ویژگی‌های دسته",
  "نوشتن توضیح کامل و خوانا",
  "آماده‌سازی پرسش‌های متداول",
]

const WAIT_TIPS = [
  "بعداً هر فیلدی را می‌توانید ویرایش کنید؛ الان فقط پیشنهاد می‌سازیم.",
  "نام دقیق‌تر = پیشنهاد دقیق‌تر. برند و حجم و مدل کمک بزرگی است.",
  "فیلدهای حدسی با «نیاز به بررسی» مشخص می‌شوند؛ حتماً چک کنید.",
  "محصولهای گیاهی و طبیعی در مهراشاپ بهتر دیده می‌شوند.",
]

function waitLines(name: string) {
  const label = name.trim() || "محصول"
  return [
    `دارم «${label}» را پیدا می‌کنم…`,
    "ویژگی‌ها را مثل قفسه فروشگاه می‌چینم…",
    "توضیح محصول را با حال‌وهوای مهراشاپ می‌نویسم…",
    "سؤالاتی که مشتری می‌پرسد را آماده می‌کنم…",
    "تقریباً آماده‌ایم؛ یک نفس دیگر…",
  ]
}

export function ProductAiSeed() {
  const router = useRouter()
  const [tree, setTree] = useState<CategoryNode[]>([])
  const [ready, setReady] = useState(false)
  const [faName, setFaName] = useState("")
  const [categoryId, setCategoryId] = useState(0)
  const [categoryQuery, setCategoryQuery] = useState("")
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [shortDescription, setShortDescription] = useState("")
  const [sourceUrl, setSourceUrl] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [allowed, setAllowed] = useState(false)
  const [waitTick, setWaitTick] = useState(0)
  const leaves = categoryLeaves(tree)
  const selectedCategory = leaves.find((row) => row.node.id === categoryId)
  const categoryTerm = categoryQuery.trim().toLocaleLowerCase()
  const categoryChoices = leaves.filter((row) => {
    if (!categoryTerm) return true
    return row.path.toLocaleLowerCase().includes(categoryTerm) || row.node.name.toLocaleLowerCase().includes(categoryTerm)
  })
  const shortLen = shortDescription.trim().length
  const seed: AiFillSeed = {
    fa_name: faName.trim(),
    short_description: shortDescription.trim(),
    category_id: categoryId,
    source_url: sourceUrl.trim(),
  }
  const valid =
    Boolean(seed.fa_name) && Boolean(seed.category_id) && shortLen >= 20 && shortLen <= 500

  useEffect(() => {
    let alive = true
    fetchAiFillStatus()
      .then((enabled) => {
        if (!alive) return
        if (!enabled) {
          router.replace("/products/new?step=1")
          return
        }
        setAllowed(true)
        return fetchCategories().then((categories) => {
          if (alive) setTree(categories)
        })
      })
      .catch(() => {
        if (alive) router.replace("/products/new?step=1")
      })
      .finally(() => {
        if (alive) setReady(true)
      })
    return () => {
      alive = false
    }
  }, [router])

  useEffect(() => {
    if (!categoryOpen) return
    const onPointer = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest("[data-category-picker]")) return
      setCategoryOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCategoryOpen(false)
    }
    addEventListener("mousedown", onPointer)
    addEventListener("keydown", onKey)
    return () => {
      removeEventListener("mousedown", onPointer)
      removeEventListener("keydown", onKey)
    }
  }, [categoryOpen])

  useEffect(() => {
    if (!busy) {
      setWaitTick(0)
      return
    }
    document.body.style.overflow = "hidden"
    const timer = setInterval(() => setWaitTick((value) => value + 1), 2400)
    return () => {
      clearInterval(timer)
      document.body.style.overflow = ""
    }
  }, [busy])

  const waitMessages = waitLines(faName)
  const waitMessage = waitMessages[waitTick % waitMessages.length]
  const waitTip = WAIT_TIPS[Math.floor(waitTick / 2) % WAIT_TIPS.length]
  const waitStep = Math.min(WAIT_STEPS.length - 1, Math.floor(waitTick / 1.5))

  if (!allowed) {
    return (
      <div className="animate-pulse rounded-2xl border bg-card p-6 shadow-sm">
        <div className="h-12 rounded-2xl bg-muted" />
        <div className="mt-3 h-12 rounded-2xl bg-muted" />
        <div className="mt-3 h-28 rounded-2xl bg-muted" />
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-4 pb-28">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-primary">اطلاعات اولیه</p>
          <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">شروع ثبت محصول</h1>
          <p className="mt-1 text-sm text-muted-foreground">نام و توضیح کوتاه کافی است؛ بقیه را می‌توانید با هوش مصنوعی تکمیل کنید</p>
        </div>
        <Link
          href="/products/new"
          className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border bg-card px-3 text-sm text-muted-foreground shadow-sm transition-colors hover:text-foreground"
        >
          <CaretRightIcon className="size-4" />
          جستجو
        </Link>
      </div>

      <section className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-4 text-sm leading-7 text-sky-950 shadow-sm">
        <div className="flex items-start gap-3">
          <LightbulbIcon className="mt-0.5 size-5 shrink-0 text-sky-500" weight="fill" />
          <div className="min-w-0">
            <p className="font-semibold">دستیار هوشمند ثبت محصول</p>
            <p className="mt-1">
              فقط نام محصول و یک توضیح کوتاه بنویسید و روی «تکمیل اطلاعات کالا با هوش مصنوعی» بزنید. دستیار مهراشاپ اطلاعات محصول شما را
              جست‌وجو می‌کند و ویژگی‌ها، توضیحات کامل، سؤالات متداول و نکات مهم را برایتان پر می‌کند.
            </p>
            <ul className="mt-2 list-disc space-y-1 pe-5">
              <li>هرچه نام و توضیح دقیق‌تر باشد (برند، مدل، حجم یا وزن، رنگ، کشور سازنده)، نتیجه بهتر است.</li>
              <li>همه اطلاعات پیشنهادی قابل ویرایش است. لطفاً قبل از ثبت، آن‌ها را بررسی کنید.</li>
              <li>فیلدهایی که با برچسب «نیاز به بررسی» مشخص شده‌اند، حدسی پر شده‌اند و حتماً باید تأیید یا اصلاح شوند.</li>
              <li>مسئولیت درستی اطلاعات محصول با فروشنده است و محصول پس از بررسی کارشناسان مهراشاپ منتشر می‌شود.</li>
              <li>اگر نخواستید از این امکان استفاده کنید، روی «ادامه بدون هوش مصنوعی» بزنید.</li>
            </ul>
            <button type="button" className="mt-2 font-semibold text-sky-700 underline-offset-4 hover:underline" onClick={() => setHelpOpen(true)}>
              بیشتر بدانید
            </button>
          </div>
        </div>
      </section>

      {!ready ? (
        <div className="animate-pulse rounded-2xl border bg-card p-6 shadow-sm">
          <div className="h-12 rounded-2xl bg-muted" />
          <div className="mt-3 h-12 rounded-2xl bg-muted" />
          <div className="mt-3 h-28 rounded-2xl bg-muted" />
        </div>
      ) : (
        <form
          className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5"
          onSubmit={(event) => event.preventDefault()}
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              نام محصول <span className="text-[#DD794F]">*</span>
            </span>
            <input className={control} value={faName} placeholder="مثلاً کرم ضد آفتاب بی‌رنگ SPF50" onChange={(e) => setFaName(e.target.value)} />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              دسته‌بندی <span className="text-[#DD794F]">*</span>
            </span>
            {selectedCategory ? (
              <div className="flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{selectedCategory.node.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{selectedCategory.path}</p>
                </div>
                <button
                  type="button"
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-background hover:text-foreground"
                  aria-label="پاک کردن دسته"
                  onClick={() => {
                    setCategoryId(0)
                    setCategoryQuery("")
                    setCategoryOpen(true)
                  }}
                >
                  <XIcon className="size-4" />
                </button>
              </div>
            ) : (
              <div className="relative" data-category-picker>
                <label className="flex h-12 items-center gap-2 rounded-2xl border border-input bg-muted/40 px-3 text-sm focus-within:border-primary focus-within:bg-background focus-within:ring-4 focus-within:ring-primary/10">
                  <MagnifyingGlassIcon className="size-4 shrink-0 text-muted-foreground" />
                  <input
                    value={categoryQuery}
                    placeholder="جستجوی دسته…"
                    className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
                    onFocus={() => setCategoryOpen(true)}
                    onChange={(e) => {
                      setCategoryQuery(e.target.value)
                      setCategoryOpen(true)
                    }}
                  />
                  <button type="button" className="text-muted-foreground" aria-label="باز کردن لیست" onClick={() => setCategoryOpen((open) => !open)}>
                    <CaretDownIcon className={cn("size-4 transition-transform", categoryOpen && "rotate-180")} />
                  </button>
                </label>
                {categoryOpen ? (
                  <div className="absolute inset-x-0 top-[calc(100%+0.4rem)] z-20 overflow-hidden rounded-2xl border bg-card shadow-lg">
                    <ul className="max-h-64 overflow-y-auto py-1">
                      {categoryChoices.length ? (
                        categoryChoices.map((row) => (
                          <li key={row.node.id}>
                            <button
                              type="button"
                              className="flex w-full flex-col gap-0.5 px-3 py-2.5 text-start hover:bg-muted/70"
                              onClick={() => {
                                setCategoryId(row.node.id)
                                setCategoryQuery("")
                                setCategoryOpen(false)
                              }}
                            >
                              <span className="text-sm font-medium">{row.node.name}</span>
                              <span className="truncate text-xs text-muted-foreground">{row.path}</span>
                            </button>
                          </li>
                        ))
                      ) : (
                        <li className="px-3 py-4 text-center text-sm text-muted-foreground">دسته‌ای پیدا نشد</li>
                      )}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              توضیح کوتاه محصول <span className="text-[#DD794F]">*</span>
            </span>
            <textarea
              className={cn(control, "h-28 resize-none py-3")}
              value={shortDescription}
              maxLength={500}
              placeholder="مثلاً: کرم ضد آفتاب بی‌رنگ SPF50 مناسب پوست چرب، حجم ۵۰ میلی‌لیتر"
              onChange={(e) => setShortDescription(e.target.value)}
            />
            <span className={cn("text-xs", shortLen > 0 && shortLen < 20 ? "text-[#DD794F]" : "text-muted-foreground")}>
              {shortLen.toLocaleString("fa-IR")} از ۵۰۰ · حداقل ۲۰ کاراکتر
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">لینک محصول در سایت برند یا منبع معتبر</span>
            <input className={control} dir="ltr" value={sourceUrl} placeholder="https://" onChange={(e) => setSourceUrl(e.target.value)} />
          </label>

          {error ? <p className="text-sm leading-7 text-destructive">{error}</p> : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              size="lg"
              disabled={!valid || busy}
              className="h-11 flex-1 rounded-xl"
              onClick={() => {
                if (!valid || busy) return
                setBusy(true)
                setError("")
                requestAiFill(seed)
                  .then((result) => {
                    writeAiDraft({
                      seed,
                      result,
                      guessed: guessedFromResult(result),
                      appliedStep1: false,
                      appliedStep2: false,
                    })
                    router.push("/products/new?step=1")
                  })
                  .catch((err: unknown) => {
                    setError(err instanceof Error ? err.message : "تکمیل با هوش مصنوعی انجام نشد")
                  })
                  .finally(() => setBusy(false))
              }}
            >
              {busy ? <SpinnerGapIcon className="size-4 animate-spin" /> : <MagicWandIcon className="size-4" weight="duotone" />}
              {busy ? "در حال جست‌وجو و تکمیل اطلاعات…" : "تکمیل اطلاعات کالا با هوش مصنوعی"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy || !seed.fa_name || !seed.category_id}
              className="h-11 rounded-xl sm:min-w-48"
              onClick={() => {
                if (busy || !seed.fa_name || !seed.category_id) return
                writeAiDraft({
                  seed: { ...seed, short_description: seed.short_description || seed.fa_name },
                  result: null,
                  guessed: {},
                  appliedStep1: false,
                  appliedStep2: false,
                })
                router.push("/products/new?step=1")
              }}
            >
              ادامه بدون هوش مصنوعی
            </Button>
          </div>
        </form>
      )}

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} size="md">
        <h2 className="text-lg font-bold">مثال کوتاه</h2>
        <div className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground">
          <p>
            <span className="font-semibold text-foreground">ورودی:</span> نام «کرم ضد آفتاب لاروش پوزای SPF50» و توضیح کوتاه درباره حجم و نوع پوست.
          </p>
          <p>
            <span className="font-semibold text-foreground">خروجی:</span> عنوان فارسی/انگلیسی، برند از فهرست، ویژگی‌های دسته، توضیحات HTML با یک H2 و پرسش‌های متداول H4، نکات مهم و متا.
          </p>
          <p>فیلدهای حدسی با برچسب «نیاز به بررسی» مشخص می‌شوند و تا ذخیره شما چیزی ثبت نمی‌شود.</p>
        </div>
      </Modal>

      {busy ? (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center overflow-y-auto bg-[#171a14]/[0.48] p-4 backdrop-blur-[5px]"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <div className="relative my-auto w-full max-w-[420px] overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-[0_20px_60px_rgba(20,30,10,0.16)] sm:p-6">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-[radial-gradient(ellipse_at_50%_0%,rgba(128,173,1,0.22),transparent_72%)]"
            />
            <div className="relative flex flex-col items-center gap-5 text-center">
              <div className="relative w-full max-w-[260px]">
                <div
                  aria-hidden
                  className="absolute inset-[18%] rounded-full bg-primary/25 blur-2xl motion-safe:animate-[ai-wait-glow_2.8s_ease-in-out_infinite]"
                />
                <Image
                  src="/brand/ai-choice.png"
                  alt=""
                  width={520}
                  height={292}
                  className="relative mx-auto h-auto w-full select-none motion-safe:animate-[ai-wait-float_3.2s_ease-in-out_infinite]"
                  priority
                />
              </div>

              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold text-primary">دستیار مهراشاپ مشغول کار است</p>
                <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">{waitMessage}</h2>
                <div className="mx-auto flex items-center gap-1.5" aria-hidden>
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="size-1.5 rounded-full bg-primary motion-safe:animate-[ai-wait-dot_1.2s_ease-in-out_infinite]"
                      style={{ animationDelay: `${dot * 160}ms` }}
                    />
                  ))}
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="relative h-full w-1/3 rounded-full bg-primary motion-safe:animate-[ai-wait-shine_1.6s_ease-in-out_infinite]">
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.55),transparent)]" />
                </div>
              </div>

              <ul className="w-full space-y-2 text-start">
                {WAIT_STEPS.map((step, index) => {
                  const done = index < waitStep
                  const current = index === waitStep
                  return (
                    <li
                      key={step}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                        current ? "bg-primary/10 text-foreground" : done ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {done ? (
                        <CheckCircleIcon className="size-4 shrink-0 text-primary" weight="fill" />
                      ) : current ? (
                        <SpinnerGapIcon className="size-4 shrink-0 animate-spin text-primary" />
                      ) : (
                        <span className="grid size-4 shrink-0 place-items-center rounded-full border border-border" />
                      )}
                      <span className={cn(current && "font-semibold")}>{step}</span>
                    </li>
                  )
                })}
              </ul>

              <div className="flex w-full items-start gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-3.5 py-3 text-start text-sm leading-6 text-sky-950">
                <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-sky-500" weight="fill" />
                <p>{waitTip}</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
