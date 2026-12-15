import { useEffect, useState } from "react"
import { Toaster } from "sonner"
import { Button } from "@/components/ui/button"
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TooltipProvider } from "@/components/ui/tooltip"
import { go, type AppConfig } from "./types"

// Nền thanh đầu trang theo phong cách áp phích điện lực: xanh đậm, cột điện phát sáng, dải sáng cong, dãy nhà phố về đêm.
// Tự vẽ bằng SVG nhúng sẵn, không tải gì từ mạng.
const url = (w: number, h: number, body: string, defs = "") =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">${defs}${body}</svg>`)}")`
const GLOW = `<defs><filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>`
// Một cột điện cao thế phát sáng (nét mờ nhòe bên dưới, nét sắc bên trên)
const COT = `M40 3v6M34 9h12M31 76L38 9M49 76L42 9M21 19h38M26 36h28M31 56h18M34 36l12 20M46 36L34 56M29 19l11 17 11-17M31 76h18`
const COT_SANG = url(80, 76, `<path d="${COT}" stroke="#38bdf8" stroke-width="3" opacity=".7" filter="url(#g)"/><path d="${COT}" stroke="#bae6fd" stroke-width="1.2"/>`, GLOW)
// Dải sáng cong chạy dọc chân thanh
const DAI_SANG = url(1200, 80, `<defs><linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#38bdf8" stop-opacity="0"/><stop offset=".5" stop-color="#7dd3fc" stop-opacity=".95"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></linearGradient></defs>` +
  `<path d="M0 70C250 52 500 80 760 62S1100 40 1200 48" stroke="url(#l)" stroke-width="2.2"/><path d="M0 76C300 60 560 84 820 68S1120 52 1200 58" stroke="url(#l)" stroke-width="1" opacity=".6"/><path d="M0 62C240 40 520 70 780 52S1120 28 1200 36" stroke="#60a5fa" stroke-width=".8" opacity=".35"/>`)
// Dãy nhà phố về đêm với cửa sổ sáng đèn
const PHO = (() => {
  let seed = 7
  const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  let x = 0, hinh = "", den = ""
  while (x < 460) {
    const w = 10 + Math.floor(r() * 16), h = 10 + Math.floor(r() * 30)
    hinh += `<rect x="${x}" y="${62 - h}" width="${w}" height="${h}" fill="#1d4ed8" fill-opacity=".55"/>`
    for (let i = 0; i < w * h / 40; i++) den += `<rect x="${x + 2 + Math.floor(r() * (w - 4))}" y="${62 - h + 2 + Math.floor(r() * (h - 4))}" width="1.5" height="1.5" fill="#fde68a" fill-opacity="${(0.5 + r() * 0.5).toFixed(2)}" stroke="none"/>`
    x += w + 1 + Math.floor(r() * 3)
  }
  return url(460, 76, `<g stroke="none">${hinh}${den}</g><path d="M0 63H460" stroke="#7dd3fc" stroke-opacity=".7" stroke-width="1.2"/><path d="M0 68H460M40 72H400" stroke="#38bdf8" stroke-opacity=".3"/>`)
})()
const NEN_DAU_TRANG: React.CSSProperties = {
  backgroundImage: [
    "linear-gradient(100deg, #fff 0, #fff 440px, rgba(255,255,255,0) 480px)",
    PHO, COT_SANG, COT_SANG, COT_SANG, COT_SANG, DAI_SANG,
    "radial-gradient(ellipse 60% 140% at 62% 130%, rgba(56,189,248,.55), transparent 70%)",
    "linear-gradient(90deg, #06235f 0%, #0b4bb8 50%, #08308a 100%)",
  ].join(", "),
  backgroundRepeat: "no-repeat",
  backgroundSize: "auto, auto, auto, auto, auto, auto, 100% 100%, auto, auto",
  backgroundPosition: "0 0, right 0 bottom 0, left 470px bottom 0, left 545px bottom 0, right 470px bottom 0, right 400px bottom 0, 0 0, 0 0, 0 0",
}

/** Nút đóng/mở menu: nằm ngay trên mục đầu tiên của menu; menu đã đóng (hoặc màn hình nhỏ) thì hiện ở đầu nội dung để còn mở lại được */
function NutMenu({ trongMenu }: { trongMenu: boolean }) {
  const { open, isMobile } = useSidebar()
  const hienTrongMenu = open && !isMobile
  return hienTrongMenu === trongMenu ? <SidebarTrigger /> : null
}

// Khung trang dùng chung: không chứa nghiệp vụ. Nội dung khai báo trong src/app/config.tsx
export function AppShell({ config }: { config: AppConfig }) {
  const asked = new URLSearchParams(location.search).get("v")
  const [variantId, setVariantId] = useState(asked ?? config.variants[0].id)
  const [hash, setHash] = useState(location.hash.slice(1))
  const variant = config.variants.find((v) => v.id === variantId) ?? config.variants[0]
  const screen = config.screens.find((s) => s.id === hash) ?? config.screens[0]

  const menu = config.screens.filter((s) => !s.hidden && !s.parent)
  const activeId = screen.parent ?? screen.id

  useEffect(() => {
    const onHash = () => setHash(location.hash.slice(1))
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])
  useEffect(() => {
    document.body.dataset.style = variant.id
    document.body.classList.toggle("dark", getComputedStyle(document.body).colorScheme === "dark")
    document.title = config.name
  }, [variant.id, config.name])

  const brand = (
    <div className="flex items-center gap-2.5">
      <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg"><config.icon className="size-5" /></div>
      <div className="leading-tight">
        <div className="font-semibold">{config.name}</div>
        {config.subtitle && <div className="text-muted-foreground text-xs">{config.subtitle}</div>}
      </div>
    </div>
  )
  const body = <main className="@container/main flex min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6"><screen.component variant={variant} /></main>

  // Nút đổi phong cách nằm trên đầu trang để không che nội dung
  const switcher = config.variants.length > 1 && (
    <div className="ml-auto flex flex-wrap items-center gap-1 rounded-lg border border-dashed px-2 py-1 text-xs">
      <span className="text-muted-foreground">Chọn phong cách:</span>
      {config.variants.map((v) => (
        <Button key={v.id} size="sm" variant={v.id === variant.id ? "default" : "ghost"} onClick={() => setVariantId(v.id)}>{v.label}</Button>
      ))}
    </div>
  )

  return (
    <TooltipProvider>
      {variant.layout === "sidebar" ? (
        <SidebarProvider className="flex-col" style={{ "--header-height": "5rem" } as React.CSSProperties}>
          {config.topBar && (
            <header className="bg-card sticky top-0 z-30 flex h-(--header-height) shrink-0 items-center gap-4 border-b px-4" style={NEN_DAU_TRANG}>
              <config.topBar.left />
              <div className="flex flex-1 justify-center">{config.topBar.middle && <config.topBar.middle />}</div>
              {config.topBar.right && <config.topBar.right />}
            </header>
          )}
          <div className="flex min-h-0 flex-1">
            <Sidebar className={config.topBar ? "top-(--header-height) h-[calc(100svh-var(--header-height))]!" : ""}>
              {!config.topBar && <SidebarHeader className="p-3">{brand}</SidebarHeader>}
              {config.topBar && <div className="flex justify-end px-3 pt-4 pb-1"><NutMenu trongMenu /></div>}
              <SidebarContent>
                <SidebarGroup><SidebarGroupContent><SidebarMenu>
                  {menu.map((s) => (
                    <SidebarMenuItem key={s.id}><SidebarMenuButton isActive={s.id === activeId} onClick={() => go(s.id)}><s.icon /><span>{s.label}</span></SidebarMenuButton>{s.submenu && s.id === activeId && <s.submenu />}</SidebarMenuItem>
                  ))}
                </SidebarMenu></SidebarGroupContent></SidebarGroup>
              </SidebarContent>
            </Sidebar>
            <SidebarInset>
              <div className="flex min-h-14 flex-wrap items-center gap-3 border-b px-4 py-2 lg:px-6">{config.topBar ? <NutMenu trongMenu={false} /> : <SidebarTrigger />}<h1 className="font-medium">{screen.label}</h1>{config.topBar?.sub && <div className="ml-auto"><config.topBar.sub /></div>}{switcher}</div>
              {body}
            </SidebarInset>
          </div>
        </SidebarProvider>
      ) : (
        <div className="bg-background min-h-svh">
          <header className="bg-card flex flex-wrap items-center gap-x-8 gap-y-3 border-b px-4 py-3 lg:px-8">
            {brand}
            {variant.layout === "topbar" && (
              <nav className="flex flex-wrap gap-1">
                {menu.map((s) => (
                  <Button key={s.id} variant={s.id === activeId ? "default" : "ghost"} onClick={() => go(s.id)}><s.icon /> {s.label}</Button>
                ))}
              </nav>
            )}
            {switcher}
          </header>
          <div className="mx-auto flex max-w-7xl flex-col">
            {variant.layout === "tabs" && (
              <Tabs value={activeId} onValueChange={go} className="bg-card border-b px-4 py-2 lg:px-6">
                <TabsList variant="line">{menu.map((s) => <TabsTrigger key={s.id} value={s.id}><s.icon /> {s.label}</TabsTrigger>)}</TabsList>
              </Tabs>
            )}
            {body}
          </div>
        </div>
      )}
      <Toaster richColors position="top-center" />
    </TooltipProvider>
  )
}
