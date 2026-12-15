"use client"

import Image from "next/image"
import { MagicWandIcon, PencilSimpleIcon } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"

export function ProductAiChoiceModal({
  open,
  onClose,
  onAi,
  onManual,
}: {
  open: boolean
  onClose: () => void
  onAi: () => void
  onManual: () => void
}) {
  return (
    <Modal open={open} onClose={onClose} size="md" className="overflow-hidden p-0 sm:p-0">
      <div className="relative overflow-hidden rounded-[inherit] bg-[linear-gradient(180deg,#f7faef_0%,#ffffff_58%)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_50%_0%,rgba(128,173,1,0.18),transparent_70%)]"
        />
        <div className="relative flex flex-col items-center gap-4 px-6 pb-6 pt-8 text-center">
          <div className="w-full max-w-[300px]">
            <Image
              src="/brand/ai-choice.png"
              alt=""
              width={640}
              height={360}
              className="mx-auto h-auto w-full select-none"
              priority
            />
          </div>
          <div className="flex max-w-sm flex-col gap-2">
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              چطور محصول را اضافه کنیم؟
            </h2>
            <p className="text-sm leading-7 text-muted-foreground">
              با هوش مصنوعی سریع‌تر شروع کنید، یا خودتان قدم‌به‌قدم وارد کنید.
            </p>
          </div>
          <div className="mt-1 grid w-full gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onAi}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-primary/30 bg-primary/[0.07] p-4 text-center transition-[transform,background-color,border-color] hover:border-primary/55 hover:bg-primary/12 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 active:translate-y-px"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_8px_20px_rgba(128,173,1,0.28)] transition-transform group-hover:scale-[1.03]">
                <MagicWandIcon className="size-5" weight="fill" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-sm font-bold text-foreground">با هوش مصنوعی</span>
                <span className="text-xs leading-6 text-muted-foreground">
                  عنوان و توضیحات را پیشنهاد می‌دهد
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={onManual}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-border bg-background p-4 text-center transition-[transform,background-color,border-color] hover:border-[#b8bdb0] hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 active:translate-y-px"
            >
              <span className="grid size-10 place-items-center rounded-xl border border-border bg-card text-foreground transition-colors group-hover:border-[#c5c9bc]">
                <PencilSimpleIcon className="size-5" weight="bold" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-sm font-bold text-foreground">بدون هوش مصنوعی</span>
                <span className="text-xs leading-6 text-muted-foreground">
                  همه فیلدها را خودتان پر می‌کنید
                </span>
              </span>
            </button>
          </div>
          <Button type="button" variant="ghost" onClick={onClose} className="mt-1 text-muted-foreground">
            بعداً
          </Button>
        </div>
      </div>
    </Modal>
  )
}
