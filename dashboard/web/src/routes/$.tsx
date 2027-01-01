import { createFileRoute } from "@tanstack/react-router"
import { NotFoundPage } from "@/components/app/not-found"

export const Route = createFileRoute("/$")({
  head: () => ({ meta: [{ title: "Page not found · arr.tashif.codes" }] }),
  component: NotFoundPage,
})
