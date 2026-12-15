"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { LightbulbIcon, MagnifyingGlassIcon, PackageIcon, PlusIcon } from "@phosphor-icons/react"
import { ProductAiChoiceModal } from "@/components/products/ProductAiChoiceModal"
import { ProductAiSeed } from "@/components/products/ProductAiSeed"
import { ProductStepOne } from "@/components/products/ProductStepOne"
import { ProductStepTwo } from "@/components/products/ProductStepTwo"
import { ProductStepThree } from "@/components/products/ProductStepThree"
import { ProductStepFour } from "@/components/products/ProductStepFour"
import { ProductStepFive } from "@/components/products/ProductStepFive"
import { Button } from "@/components/ui/button"
import { clearAiDraft, fetchAiFillStatus } from "@/lib/ai-fill"
import {
  chooseProduct,
  fetchDraftLimit,
  productImage,
  searchCatalog,
  type CatalogProduct,
} from "@/lib/products"

export function NewProduct() {
  const router = useRouter()
  const params = useSearchParams()
  const productId = Number(params.get("product") || 0)
  const [blocked, setBlocked] = useState("")
  const [query, setQuery] = useState("")
  const [products, setProducts] = useState<CatalogProduct[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [picking, setPicking] = useState(0)
  const [creating, setCreating] = useState(false)
  const [choiceOpen, setChoiceOpen] = useState(false)
  const step = params.get("step")
  const onForm = step === "ai" || step === "1" || step === "2" || step === "3" || step === "4" || step === "5"
  const q = query.trim()
  const found = q ? products : null

  useEffect(() => {
    if (onForm) return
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
  }, [onForm])

  useEffect(() => {
    if (onForm || !q) return
    let alive = true
    const timer = setTimeout(() => {
      setLoading(true)
      searchCatalog(q)
        .then((rows) => {
          if (!alive) return
          setProducts(rows)
          setError("")
        })
        .catch((err: unknown) => {
          if (!alive) return
          setProducts([])
          setError(err instanceof Error ? err.message : "خطا در جستجو")
        })
        .finally(() => {
          if (alive) setLoading(false)
        })
    }, 400)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [onForm, q])

  const id = Number.isFinite(productId) ? productId : 0
  if (step === "ai") return <ProductAiSeed />
  if (step === "1") return <ProductStepOne productId={id} />
  if (step === "2") return <ProductStepTwo productId={id} />
  if (step === "3") return <ProductStepThree productId={id} />
  if (step === "4") return <ProductStepFour productId={id} />
  if (step === "5") return <ProductStepFive productId={id} />

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-bold tracking-tight">جست و جوی کالا</h1>
        <p className="mt-1 text-sm text-muted-foreground">قبل از ثبت کالای جدید، محصول‌های مشابه را ببینید</p>
      </div>

      {blocked ? (
        <p className="rounded-2xl border border-[#DD794F]/30 bg-[#DD794F]/10 px-4 py-3 text-sm leading-7 text-[#9a4e2c]">
          {blocked}
        </p>
      ) : null}

      <section className="flex flex-col gap-6 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-7 text-sky-950">
          <LightbulbIcon className="mt-0.5 size-5 shrink-0 text-sky-500" weight="fill" />
          <p>اگر محصولتان در نتایج جستجو هست، انتخاب را بزنید.</p>
        </div>

        <label className="flex h-11 items-center gap-2 rounded-xl border bg-background px-3 text-sm shadow-sm">
          <MagnifyingGlassIcon className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="عنوان کالا را وارد کنید"
            className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </label>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-[#E37444]">محصول های مشابه:</p>
          {q && loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">در حال جستجو...</p>
          ) : found === null ? null : found.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">محصول مشابهی پیدا نشد</p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {found.map((product) => {
                const image = productImage(product.image)
                return (
                  <article
                    key={product.id}
                    className="flex w-56 shrink-0 flex-col gap-3 rounded-2xl border bg-background p-3"
                  >
                    <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-muted">
                      {image ? (
                        <Image src={image} alt="" width={224} height={224} className="size-full object-contain" />
                      ) : (
                        <div className="flex size-full items-center justify-center text-muted-foreground">
                          <PackageIcon className="size-8" />
                        </div>
                      )}
                    </div>
                    <div className="flex min-h-16 flex-col gap-1">
                      <h2 className="line-clamp-2 text-sm font-semibold">{product.title || "بدون نام"}</h2>
                      {product.en_name ? (
                        <p className="truncate text-xs text-muted-foreground" dir="ltr">
                          {product.en_name}
                        </p>
                      ) : null}
                      {product.categories.length ? (
                        <p className="line-clamp-2 text-xs text-muted-foreground">{product.categories.join("، ")}</p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="lg"
                      className="h-9 rounded-xl"
                      disabled={picking === product.id}
                      onClick={() => {
                        setPicking(product.id)
                        setError("")
                        const id = product.id
                        chooseProduct(id)
                          .then(() => router.push(`/products/new?step=1&product=${id}`))
                          .catch((err: unknown) => {
                            setError(err instanceof Error ? err.message : "انتخاب محصول انجام نشد")
                          })
                          .finally(() => setPicking((current) => (current === id ? 0 : current)))
                      }}
                    >
                      {picking === product.id ? "..." : "انتخاب"}
                    </Button>
                  </article>
                )
              })}
            </div>
          )}
        </div>

        {error ? <p className="text-sm leading-7 text-destructive">{error}</p> : null}

        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/40 px-4 py-5 text-center">
          <p className="max-w-md text-sm leading-7 text-muted-foreground">
            اگر محصول خود را در نتایج جستجو پیدا نمی‌کنید، اضافه کردن محصول را بزنید. لازم نیست اول چیزی انتخاب کنید.
          </p>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={Boolean(blocked) || creating}
            className="h-10 rounded-xl border-[#80AD01] bg-background px-5 text-[#80AD01] hover:bg-[#80AD01]/10 disabled:border-muted-foreground/40 disabled:text-muted-foreground"
            onClick={() => {
              if (blocked || creating) return
              setCreating(true)
              clearAiDraft()
              fetchAiFillStatus()
                .then((enabled) => {
                  if (enabled) {
                    setChoiceOpen(true)
                    return
                  }
                  router.push("/products/new?step=1")
                })
                .catch(() => {
                  router.push("/products/new?step=1")
                })
                .finally(() => setCreating(false))
            }}
          >
            <PlusIcon data-icon="inline-start" />
            {creating ? "..." : "اضافه کردن محصول"}
          </Button>
        </div>
      </section>

      <ProductAiChoiceModal
        open={choiceOpen}
        onClose={() => setChoiceOpen(false)}
        onAi={() => {
          setChoiceOpen(false)
          router.push("/products/new?step=ai")
        }}
        onManual={() => {
          setChoiceOpen(false)
          router.push("/products/new?step=1")
        }}
      />
    </div>
  )
}
