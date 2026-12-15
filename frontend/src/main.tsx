import { useEffect } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import "./theme.css"
import { Toaster } from "sonner"
import { configCho } from "./app/config"
import { ChatBot } from "./app/ChatBot"
import { TrangDangNhap, TrangDoiMatKhauBatBuoc } from "./app/DangNhap"
import { kiemTraDangNhap, useStore } from "./app/store"
import { Spinner } from "@/components/ui/spinner"
import { AppShell } from "./shell/AppShell"

/** Cổng vào: chưa đăng nhập thì chỉ thấy trang đăng nhập */
function Cong() {
  const { nguoi, daKiemTra } = useStore()
  useEffect(() => { kiemTraDangNhap() }, [])
  if (!daKiemTra) return <div className="text-muted-foreground flex min-h-svh items-center justify-center gap-2"><Spinner /> Đang mở…</div>
  if (!nguoi) return <><TrangDangNhap /><Toaster richColors position="top-center" /></>
  if (nguoi.phaiDoiMatKhau) return <><TrangDoiMatKhauBatBuoc ten={nguoi.hoTen || nguoi.tenDangNhap} /><Toaster richColors position="top-center" /></>
  return <><AppShell key={nguoi.id} config={configCho(nguoi.vaiTro)} /><ChatBot key={nguoi.id} /></>
}

createRoot(document.getElementById("root")!).render(<Cong />)
