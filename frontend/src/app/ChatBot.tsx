import { useEffect, useRef, useState } from "react"
import { Bot, MessageCircle, Send, Trash2, X } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { guiCauHoiChat, layLichSuChat, type TinChat, xoaChat } from "./data"

const GOI_Y = ["Công tơ nào sắp hết hạn?", "Năm 2027 cần kiểm định những thiết bị nào? Gom lại để ít phải cắt điện.", "Có bao nhiêu TU, TI ở Đồng Nai 4?"]

/** Nút nổi góc phải dưới, mở khung hỏi đáp. Chatbot chỉ đọc sổ, không sửa được gì. */
export function ChatBot() {
  const [mo, setMo] = useState(false)
  const [tin, setTin] = useState<TinChat[]>([])
  const [dangTai, setDangTai] = useState(false)
  const [dangHoi, setDangHoi] = useState(false)
  const [loi, setLoi] = useState("")
  const [nhap, setNhap] = useState("")
  const [daTai, setDaTai] = useState(false)
  const cuoi = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!mo || daTai) return
    setDangTai(true)
    layLichSuChat().then((ds) => { setTin(ds); setDaTai(true) }).catch((e: Error) => setLoi(e.message)).finally(() => setDangTai(false))
  }, [mo, daTai])
  useEffect(() => { cuoi.current?.scrollIntoView({ block: "end" }) }, [tin, dangHoi, mo])

  const gui = async (chu: string) => {
    const nd = chu.trim()
    if (!nd || dangHoi) return
    setNhap(""); setLoi(""); setDangHoi(true)
    setTin((t) => [...t, { id: -Date.now(), vai: "user", noiDung: nd, luc: "" }])
    try {
      const kq = await guiCauHoiChat(nd)
      setTin((t) => [...t.filter((x) => x.id >= 0 || x.noiDung !== nd), kq.cauHoi, kq.traLoi])
    } catch (e) {
      setLoi((e as Error).message) // câu hỏi vẫn được giữ trên máy chủ; tải lại để đồng bộ
      layLichSuChat().then(setTin).catch(() => {})
    } finally { setDangHoi(false) }
  }
  const xoa = async () => {
    if (!tin.length || !window.confirm("Xóa toàn bộ cuộc trò chuyện này?")) return
    try { await xoaChat(); setTin([]); setLoi("") } catch (e) { setLoi((e as Error).message) }
  }

  if (!mo) return (
    <Button size="icon-lg" className="fixed right-5 bottom-5 z-50 size-14 rounded-full shadow-lg" onClick={() => setMo(true)} aria-label="Mở hỏi đáp">
      <MessageCircle className="size-6" />
    </Button>
  )
  return (
    <div className="bg-card fixed right-5 bottom-5 z-50 flex h-[min(34rem,calc(100svh-2.5rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-xl border shadow-xl">
      <div className="bg-primary text-primary-foreground flex items-center gap-2 px-3 py-2.5">
        <Bot className="size-5" />
        <div className="mr-auto leading-tight"><div className="text-sm font-medium">Hỏi đáp về sổ kiểm định</div><div className="text-xs opacity-80">Chỉ tra cứu, không sửa dữ liệu</div></div>
        <Button variant="ghost" size="icon-sm" className="hover:bg-primary-foreground/15 text-inherit" onClick={xoa} disabled={!tin.length} aria-label="Xóa cuộc trò chuyện"><Trash2 /></Button>
        <Button variant="ghost" size="icon-sm" className="hover:bg-primary-foreground/15 text-inherit" onClick={() => setMo(false)} aria-label="Đóng"><X /></Button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        {dangTai && <p className="text-muted-foreground flex items-center gap-2"><Spinner /> Đang tải…</p>}
        {!dangTai && !tin.length && (
          <div className="text-muted-foreground space-y-2">
            <p>Xin chào! Bạn có thể hỏi về hạn kiểm định, kết luận, sai số, thiết bị đã thay thế… Thử hỏi:</p>
            {GOI_Y.map((g) => <Button key={g} variant="outline" size="sm" className="h-auto w-full justify-start py-1.5 text-left whitespace-normal" onClick={() => gui(g)}>{g}</Button>)}
          </div>
        )}
        {tin.map((t) => (
          <div key={t.id} className={t.vai === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-wrap ${t.vai === "user" ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted rounded-bl-sm"}`}>{t.noiDung}</div>
          </div>
        ))}
        {dangHoi && <div className="flex justify-start"><div className="bg-muted text-muted-foreground flex items-center gap-2 rounded-2xl rounded-bl-sm px-3 py-2"><Spinner /> Đang tra sổ… (câu phức tạp có thể mất tới 1 phút)</div></div>}
        {loi && <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert>}
        <div ref={cuoi} />
      </div>
      <form className="flex items-end gap-2 border-t p-2" onSubmit={(e) => { e.preventDefault(); gui(nhap) }}>
        <Textarea value={nhap} onChange={(e) => setNhap(e.target.value)} rows={1} maxLength={2000} placeholder="Gõ câu hỏi…" className="max-h-28 min-h-9 resize-none"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); gui(nhap) } }} />
        <Button type="submit" size="icon" disabled={dangHoi || !nhap.trim()} aria-label="Gửi"><Send /></Button>
      </form>
      <p className="text-muted-foreground border-t px-3 py-1.5 text-[11px]">Mỗi câu hỏi gửi tới AI và có tốn phí. Hãy kiểm tra lại số liệu quan trọng trong sổ.</p>
    </div>
  )
}
