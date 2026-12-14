// Dữ liệu giả cho giao diện mẫu.
// 116 thiết bị lấy đúng từ "Bangtheodoithietbidodem.pdf"; 3 GCN lấy từ "Giay chung nhan kiem dinh cong to TU TI nam 2024.pdf".
// Kết quả công tơ, TU, TI năm 2026 lấy đúng từ thư mục "ket qua kiem dinh cong to 2026" (kq2026.ts).
// Các dòng có chữ "(thử)" là dữ liệu thử để thấy đủ trạng thái; "(minh họa)" là kết quả tạo ra để thấy cách hiển thị.
import { BB_CONG_TO, BB_TU_TI } from "./kq2026"

export type Loai = "Công tơ" | "TU" | "TI"
export type NhaMay = "Đồng Nai 3" | "Đồng Nai 4"
export const NHOM: Loai[] = ["Công tơ", "TU", "TI"]

export type SaiSoCongTo = { stt: number; u: string; tai: string; pha: string; pf: string; wh1: string; varh1: string; wh2?: string; varh2?: string }
export type SaiSoTuTi = { cuon: string; dungLuong: string; muc: string; f: string; d: string }
export type LanKiemDinh = {
  nguon: "GCN" | "Biên bản" | "Bảng theo dõi"
  thu?: boolean // lần thử / minh họa
  thongTin?: [string, string][] // các mục khác trên giấy (số lần lập trình, chì niêm…)
  ngayThucHien?: string // d/m/yyyy
  soTem?: string
  soGcn?: string
  donVi?: string
  phuongPhap?: string
  ngayCap?: string
  hieuLucDen?: string
  ketLuan?: "Đạt" | "Không đạt"
  hangMuc?: { ten: string; kq: string }[]
  saiSoCongTo?: SaiSoCongTo[]
  saiSoTuTi?: SaiSoTuTi[]
  file?: string
  trang?: string
}
export type ThietBi = {
  id: string; nhaMay: NhaMay; loai: Loai; viTri: string; ten: string; pha?: string; tinhChat: string
  hang?: string; kieu: string; nsx?: string; soCheTao: string
  heSoNhan?: string; ct?: string; pt?: string; tySo?: string; dungLuong?: string; capChinhXac: string
  pdm?: string; soQdPdm?: string; keHoachPdm?: string; keHoach?: string
  lichSu: LanKiemDinh[] // mới nhất ở đầu
  canXem?: string; thu?: boolean
  thayThe?: { soCheTao: string; kieu: string; den: string; ketLuan?: string; lan?: LanKiemDinh }[]
}

export const HOM_NAY = new Date(2026, 11, 12) // 12/12/2026, cố định cho bản mẫu
export const FILE_BANG = "Bangtheodoithietbidodem.pdf"
export const FILE_GCN = "Giay chung nhan kiem dinh cong to TU TI nam 2024.pdf"
const nmOf = (n: 3 | 4): NhaMay => (n === 3 ? "Đồng Nai 3" : "Đồng Nai 4")

// ---- Bảng 1: Công tơ [nm, vị trí, tên, tính chất, kiểu, số chế tạo, hệ số nhân, CT, PT, cấp, ngày KĐ, tem, kế hoạch, hạn PDM, QĐ PDM]
type RowCT = [3 | 4, string, string, string, string, string, string, string, string, string, string, string, string, string, string]
const PDM_1811 = "1811/QĐ-TĐC ngày 22/8/2019", PDM_1591 = "1591/QĐ-TĐC ngày 03/9/2020", PDM_1199 = "1199/QĐ-TĐC ngày 08/9/2008"
const congTo: RowCT[] = [
  [3, "TBA 220kV - Đồng Nai 3", "231M", "Chính", "PB3KAGGHT-5", "20017052", "1", "300/1A", "220/0.11", "0.2", "1/4/2026", "VN/N14-A73231", "1/4/2027", "30/8/2029", PDM_1811],
  [3, "TBA 220kV - Đồng Nai 3", "232M", "Chính", "PB3KAGGHT-5", "20016010", "1", "300/1A", "220/0.11", "0.2", "1/4/2026", "VN/N14-A73232", "1/4/2027", "30/12/2019", "2291/QĐ-TĐC ngày 09/12/2009"],
  [3, "TBA 220kV - Đồng Nai 3", "231B", "Dự phòng 1", "PB3KAAGHT-5", "21000669", "1", "300/1A", "220/0.11", "0.5", "1/4/2026", "VN/N14-A73235", "1/4/2027", "30/6/2028", PDM_1591],
  [3, "TBA 220kV - Đồng Nai 3", "232B", "Dự phòng 1", "PB3KAAGHT-5", "21000670", "1", "300/1A", "220/0.11", "0.5", "1/4/2026", "VN/N14-A73236", "1/4/2027", "30/6/2028", PDM_1591],
  [3, "TBA 220kV - Đồng Nai 3", "273", "Dự phòng 2", "PB3KAAGHT-5", "21030828", "1", "600/1A", "220/0.11", "0.5", "1/4/2026", "VN/N14-A73233", "1/4/2027", "30/6/2028", PDM_1591],
  [3, "TBA 220kV - Đồng Nai 3", "274", "Dự phòng 2", "PB3KAAGHT-5", "21030829", "1", "600/1A", "220/0.11", "0.5", "1/4/2026", "VN/N14-A73234", "1/4/2027", "30/6/2028", PDM_1591],
  [3, "Phòng điều khiển LCU", "H1", "Đầu cực", "PB3KAAGHT-5", "23000126", "1", "5000/1A", "15.75/0.11", "0.5", "1/4/2026", "VN/N14-A73237", "1/4/2027", "30/9/2018", PDM_1199],
  [3, "Phòng điều khiển LCU", "H2", "Đầu cực", "PB3KAAGHT-5", "21000671", "1", "5000/1A", "15.75/0.11", "0.5", "1/4/2026", "VN/N14-A73238", "1/4/2027", "30/6/2028", PDM_1591],
  [3, "Phòng điều khiển LCU", "TD91", "Tự dùng", "PB3KAAGHT-5", "21000680", "1", "2500/1A", "0.22/0.38", "0.5", "1/4/2026", "VN/N14-A73239", "1/4/2027", "30/6/2028", PDM_1591],
  [3, "Phòng điều khiển LCU", "TD92", "Tự dùng", "PB3KAAGHT-5", "23000127", "1", "2500/1A", "0.22/0.38", "0.5", "1/4/2026", "VN/N14-A73240", "1/4/2027", "30/9/2018", PDM_1199],
  [4, "Phòng điều khiển trung tâm", "231M", "Chính", "PB3KAGGHT-5", "20017051", "1", "600/1A", "220/0.11", "0.2", "3/4/2026", "VN/N14-A73247", "3/4/2027", "30/8/2029", PDM_1811],
  [4, "Phòng điều khiển trung tâm", "232M", "Chính", "PB3KAGGHT-5", "20017056", "1", "600/1A", "220/0.11", "0.2", "3/4/2026", "VN/N14-A73248", "3/4/2027", "30/8/2029", PDM_1811],
  [4, "Phòng điều khiển trung tâm", "231B", "Dự phòng 1", "PB3KAAGHT-5", "21000892", "1", "600/1A", "220/0.11", "0.5", "3/4/2026", "VN/N14-A73243", "3/4/2027", "30/6/2028", PDM_1591],
  [4, "Phòng điều khiển trung tâm", "232B", "Dự phòng 1", "PB3KAAGHT-5", "21000893", "1", "600/1A", "220/0.11", "0.5", "3/4/2026", "VN/N14-A73244", "3/4/2027", "30/6/2028", PDM_1591],
  [4, "Phòng điều khiển trung tâm", "273", "Dự phòng 2", "PB3KAAGHT-5", "21030826", "1", "1200/1A", "220/0.11", "0.5", "3/4/2026", "VN/N14-A73245", "3/4/2027", "30/6/2028", PDM_1591],
  [4, "Phòng điều khiển trung tâm", "274", "Dự phòng 2", "PB3KAAGHT-5", "21030827", "1", "1200/1A", "220/0.11", "0.5", "3/4/2026", "VN/N14-A73246", "3/4/2027", "30/6/2028", PDM_1591],
  [4, "Phòng điều khiển trung tâm", "H1", "Đầu cực", "PB3KAAGHT-5", "21000894", "10", "10000/1A", "15.75/0.11", "0.5", "3/4/2026", "VN/N14-A73249", "3/4/2027", "30/6/2028", PDM_1591],
  [4, "Phòng điều khiển trung tâm", "H2", "Đầu cực", "PB3KAAGHT-5", "21000895", "10", "10000/1A", "15.75/0.11", "0.5", "3/4/2026", "VN/N14-A73250", "3/4/2027", "30/6/2028", PDM_1591],
  [4, "Phòng điều khiển trung tâm", "TD91", "Tự dùng", "PB3KAAGHT-5", "21000678", "1", "2500/1A", "0.22/0.38", "0.5", "3/4/2026", "VN/N14-A73251", "3/4/2027", "30/6/2028", PDM_1591],
  [4, "Phòng điều khiển trung tâm", "TD92", "Tự dùng", "PB3KAAGHT-5", "21000679", "1", "2500/1A", "0.22/0.38", "0.5", "3/4/2026", "VN/N14-A73252", "3/4/2027", "30/6/2028", PDM_1591],
]

// ---- Bảng 2, 3: TU, TI. Mỗi bộ: [nm, tên, tính chất, kiểu, nsx, [số chế tạo A,B,C], tỷ số, dung lượng, cấp, [tem A,B,C], ngày KĐ, kế hoạch, hạn PDM, QĐ PDM]
type Bo = [3 | 4, string, string, string, string, [string, string, string], string, string, string, [string, string, string], string, string, string, string]
const CDP1 = "Chính, Dự phòng 1", DP2 = "Dự phòng 2", E: [string, string, string] = ["", "", ""]
const tu: Bo[] = [
  [3, "TU 273", DP2, "TCVT245", "Trench", ["2180558", "2180559", "2180560"], "220:√3/0.11:√3/0.11:√3/0.11:√3/0.11 kV", "150; 150; 150; 100 VA", "0.2; 0.2; 3P; 3P", ["", "", "20A 05027"], "1/4/2026", "1/4/2031", "30/10/2031", "1890/QĐ-TĐC ngày 19/10/2021"],
  [3, "TU 274", DP2, "TCVT245", "Trench", ["2380380", "2380381", "2380382"], "220:√3/0.11:√3/0.11:√3/0.11 kV", "150; 150; 100 VA", "0.2; 3P; 3P", ["23K 02679", "23K 02680", "23K 02681"], "12/7/2023", "7/12/2028", "30/7/2033", "1167/QĐ-TĐC ngày 5/7/2023"],
  [3, "TUC212", CDP1, "TCVT245", "Trench", ["13004525", "13004528", "13004529"], "220:√3/0.11:√3/0.11:√3 kV", "50; 50 VA", "0.2; 0.2", ["C 45062", "C 45063", "C 45064"], "4/12/2024", "4/12/2029", "30/5/2024", "860/QĐ-TĐC ngày 16/5/2014"],
  [3, "TUC222", CDP1, "TCVT245", "Trench", ["13004526", "13004524", "13004527"], "220:√3/0.11:√3/0.11:√3 kV", "50; 50 VA", "0.2; 0.2", ["C 45065", "C 45066", "C 45067"], "4/12/2024", "4/12/2029", "30/5/2024", "860/QĐ-TĐC ngày 16/5/2014"],
  [3, "TU9T1", DP2, "EPR20Z", "Wattsud S.p.A", ["1344300042", "1344300043", "1344300044"], "15.75:√3/0.11:√3/0.11:3 kV", "45; 50 VA", "0.2; 3P", E, "22/4/2024", "22/4/2029", "", ""],
  [3, "TU9T2", DP2, "EPR20Z", "Wattsud S.p.A", ["1344300033", "1344300034", "1344300035"], "15.75:√3/0.11:√3/0.11:3 kV", "45; 50 VA", "0.2; 3P", E, "22/4/2024", "22/4/2029", "", ""],
  [4, "TU 273", DP2, "TCVT 245", "Trench", ["2280492", "2280493", "2280494"], "220:√3/0.11:√3/0.11:√3/0.11 kV", "150; 150; 100 VA", "0.2; 3P; 3P", ["22K 07010", "22K 07011", "22K 07012"], "31/8/2022", "31/8/2027", "30/8/2032", "1422/QĐ-TĐC ngày 31/8/2022"],
  [4, "TU 274", DP2, "TCVT 245", "Trench", ["2280495", "2280496", "2280497"], "220:√3/0.11:√3/0.11:√3/0.11 kV", "150; 150; 100 VA", "0.2; 3P; 3P", ["22K 07013", "22K 07014", "22K 07015"], "31/8/2022", "31/8/2027", "30/8/2032", "1422/QĐ-TĐC ngày 31/8/2022"],
  [4, "TU2T1", CDP1, "TCVT 245", "Trench", ["14000321", "14000317", "14000318"], "220:√3/0.11:√3/0.11:√3 kV", "10; 10 VA", "0.2; 0.2", ["C 45055", "C 45056", "C 45057"], "15/4/2024", "15/4/2029", "30/8/2024", "1595/QĐ-TĐC ngày 11/8/2014"],
  [4, "TU2T2", CDP1, "TCVT 245", "Trench", ["14000320", "14000322", "14000319"], "220:√3/0.11:√3/0.11:√3 kV", "10; 10 VA", "0.2; 0.2", ["C 45037", "C 45038", "C 45039"], "15/4/2024", "15/4/2029", "30/8/2024", "1595/QĐ-TĐC ngày 11/8/2014"],
  [4, "TU9T1", DP2, "EPR30Z", "Wattsud", ["1811400007", "1811400008", "1811400009"], "15.75:√3/0.11:√3/0.11:3 kV", "45; 50 VA", "0.2; 3P", E, "24/4/2025", "24/4/2030", "", ""],
  [4, "TU9T2", DP2, "TJC7.0-G", "ABB", ["1VLT5212018991", "1VLT5212018992", "1VLT5212018984"], "15.75:√3/0.11:√3/0.11:3 kV", "45; 50 VA", "0.2; 3P", E, "24/4/2025", "24/4/2030", "", ""],
]
const T5 = "0.2; 5P20; 5P20; 5P20", T4 = "30; 30; 30; 30 VA", T5b = "0.2; 5P20; 5P20; 5P20; 5P20", T5d = "30; 30; 30; 30; 30 VA"
const ti: Bo[] = [
  [3, "TI 271", DP2, "IOSK 245", "Trench", ["2101036", "2101037", "1901825"], "600/1/1/1/1/1 A", T5d, "0.2; 0.2; 5P20; 5P20; 5P20", ["", "", "C 45061"], "1/4/2026", "1/4/2031", "30/10/2031", "1890/QĐ-TĐC ngày 19/10/2021"],
  [3, "TI 272", DP2, "IOSK 245", "Trench", ["2101252", "2101253", "2101254"], "600/1/1/1/1 A", T4, T5, ["21K 10537", "21K 10538", "21K 10539"], "1/4/2026", "1/4/2031", "30/1/2032", "126/QĐ-TĐC ngày 17/1/2022"],
  [3, "TI 273", DP2, "IOSK 245", "Trench", ["2200633", "2200634", "2200635"], "600/1/1/1/1 A", T4, T5, ["22K 06997", "22K 06998", "22K 06999"], "31/8/2022", "31/8/2027", "30/8/2032", "1423/QĐ-TĐC ngày 31/8/2022"],
  [3, "TI 274", DP2, "IOSK 245", "Trench", ["2200636", "2200637", "2200638"], "600/1/1/1/1 A", T4, T5, ["22K 07000", "22K 07001", "22K 07002"], "31/8/2022", "31/8/2027", "30/8/2032", "1423/QĐ-TĐC ngày 31/8/2022"],
  [3, "TI 231", CDP1, "IOSK 245", "Trench", ["13004191", "13004190", "13004194"], "300/1/1 A", "30; 30 VA", "0.2; 0.2", ["C 45058", "C 45059", "C 45060"], "12/4/2024", "12/4/2029", "30/5/2024", "860/QĐ-TĐC ngày 16/5/2014"],
  [3, "TI 232", CDP1, "IOSK 245", "Trench", ["13004193", "13004189", "13004192"], "300/1/1 A", "30; 30 VA", "0.2; 0.2", ["C 45052", "C 45053", "C 45054"], "12/4/2024", "12/4/2029", "30/5/2024", "860/QĐ-TĐC ngày 16/5/2014"],
  [3, "TI9T1", DP2, "IORAZSN", "Wattsud S.p.A", ["1776300007", "1776400007", "1776300006"], "5000/1/1/1 A", "30; 30; 30 VA", "0.2; 0.2; 5P20", E, "22/4/2025", "22/4/2030", "", ""],
  [3, "TI9T2", DP2, "IORAZSN", "Wattsud S.p.A", ["1776300001", "1776300002", "1776300003"], "5000/1/1/1 A", "30; 30; 30 VA", "0.2; 0.2; 5P20", E, "22/4/2025", "22/4/2030", "", ""],
  [3, "TI400V_TD1", DP2, "TA38S", "RS", ["13/360898/8", "13/360898/9", "13/360898/11"], "2500/1 A", "30 VA", "0.2", ["C 45046", "C 45047", "C 45048"], "12/4/2024", "12/4/2029", "30/5/2024", "859/QĐ-TĐC ngày 16/5/2014"],
  [3, "TI400V_TD2", DP2, "TA38S", "RS", ["13/360898/12", "13/360898/10", "13/360898/7"], "2500/1 A", "30 VA", "0.2", ["C 45049", "C 45050", "C 45051"], "12/4/2024", "12/4/2029", "30/5/2024", "859/QĐ-TĐC ngày 16/5/2014"],
  [4, "TI 271", DP2, "IOSK 245", "Trench", ["2200948", "2200949", "2200950"], "1200/1/1/1/1/1 A", T5d, T5b, ["22K 07004", "22K 07005", "22K 07006"], "31/8/2022", "31/8/2027", "30/8/2032", "1422/QĐ-TĐC ngày 31/8/2022"],
  [4, "TI 272", DP2, "IOSK 245", "Trench", ["2100579", "2100580", "2101251"], "1200/1/1/1/1/1 A", T5d, T5b, ["3A 135097", "3A 135098", "21K 10536"], "1/4/2026", "1/4/2031", "30/7/2031", "1521/QĐ-TĐC ngày 26/7/2021"],
  [4, "TI 273", DP2, "IOSK 245", "Trench", ["2200951", "2200953", "2200952"], "1200/1/1/1/1/1", T5d, T5b, ["22K 07007", "22K 07008", "22K 07009"], "31/8/2022", "31/8/2027", "30/8/2032", "1422/QĐ-TĐC ngày 31/8/2022"],
  [4, "TI 274", DP2, "IOSK 245", "Trench", ["1800880", "1901826", "2300563"], "1200/1/1/1/1/1", T5d, T5b, ["C 39457", "C 39458", "23K 02678"], "13/4/2022", "13/4/2027", "30/8/2028", "1400/QĐ-TĐC ngày 23/2/2018"],
  [4, "TI 231", CDP1, "IOSK 245", "Trench", ["410092", "410091", "410090"], "600/1/1 A", "10; 10 A", "0.2; 0.2", ["C 45068", "C 45069", "C 45070"], "14/4/2024", "14/4/2029", "30/8/2024", "1595/QĐ-TĐC ngày 11/8/2014"],
  [4, "TI 232", CDP1, "IOSK 245", "Trench", ["410095", "410094", "410093"], "600/1/1 A", "10; 10 A", "0.2; 0.2", ["A 73574", "A 73575", "A 73576"], "14/4/2024", "14/4/2029", "30/8/2024", "1595/QĐ-TĐC ngày 11/8/2014"],
  [4, "TI9T1", DP2, "IORAZSN", "Wattsud S.p.A", ["1811900007", "1811900006", "1811900005"], "10000/1/1/1 A", "30; 30; 30 VA", "0.2; 0.2; 5P20", E, "24/4/2025", "24/4/2030", "", ""],
  [4, "TI9T2", DP2, "BDG 072A1", "ABB", ["1VLT5112059035", "1VLT5112059036", "1VLT5112059037"], "10000/1/1/1 A", "30; 30; 30 VA", "0.2; 0.2; 5P20", E, "24/4/2025", "24/4/2030", "", ""],
  [4, "TI400V_TD1", DP2, "TA38S", "RS", ["13/360898/1", "13/360898/4", "13/360898/5"], "2500/1 A", "30 VA", "0.2", ["C 45043", "C 45044", "C 45045"], "15/4/2024", "15/4/2029", "30/5/2024", "859/QĐ-TĐC ngày 16/5/2014"],
  [4, "TI400V_TD2", DP2, "TA38S", "RS", ["13/360898/3", "13/360898/6", "13/360898/2"], "2500/1 A", "30 VA", "0.2", ["C 45040", "C 45041", "C 45042"], "15/4/2024", "15/4/2029", "30/5/2024", "859/QĐ-TĐC ngày 16/5/2014"],
]

const tuBang = (ngay: string, tem: string): LanKiemDinh => ({ nguon: "Bảng theo dõi", ngayThucHien: ngay, soTem: tem || undefined, file: FILE_BANG })

const dsCongTo: ThietBi[] = congTo.map((r) => ({
  id: `ct-${r[0]}-${r[2]}`, nhaMay: nmOf(r[0]), loai: "Công tơ", viTri: r[1], ten: r[2], tinhChat: r[3], hang: "Elster-A1700", kieu: r[4],
  soCheTao: r[5], heSoNhan: r[6], ct: r[7], pt: r[8], capChinhXac: r[9], keHoach: r[12], pdm: r[13], soQdPdm: r[14],
  lichSu: [tuBang(r[10], r[11])],
}))
const moBo = (loai: Loai) => (b: Bo): ThietBi[] =>
  (["A", "B", "C"] as const).map((pha, i) => ({
    id: `${loai}-${b[0]}-${b[1]}-${pha}`, nhaMay: nmOf(b[0]), loai, viTri: `TBA 220kV Đồng Nai ${b[0]}`, ten: b[1], pha, tinhChat: b[2],
    kieu: b[3], nsx: b[4], soCheTao: b[5][i], tySo: b[6], dungLuong: b[7], capChinhXac: b[8],
    keHoach: b[11], pdm: b[12] || undefined, soQdPdm: b[13] || undefined,
    lichSu: [tuBang(b[10], b[9][i])],
    canXem: b[0] === 3 && b[1] === "TU 274" ? "Kế hoạch lệch chu kỳ – nghi đảo ngày/tháng: 12/7/2023 + 5 năm = 12/7/2028, bảng ghi 7/12/2028" : undefined,
  }))

export const thietBi: ThietBi[] = [...dsCongTo, ...tu.flatMap(moBo("TU")), ...ti.flatMap(moBo("TI"))]

// Các pha ghi khác bộ trong bảng theo dõi
const rieng: Record<string, Partial<ThietBi> & { ngayKD?: string }> = {
  "TU-3-TU 273-C": { tySo: "220:√3/0.11:√3/0.11:√3/0.11 kV" },
  "TI-3-TI 271-C": { tySo: "600/1/1/1/1 A", dungLuong: T4, capChinhXac: T5, pdm: "30/9/2029", soQdPdm: "2023/QĐ-TĐC ngày 19/9/2019", keHoach: "4/12/2029", ngayKD: "4/12/2024" },
  "TI-4-TI 272-C": { pdm: "30/12/2031", soQdPdm: "2354/QĐ-TĐC ngày 31/12/2021" },
  "TI-4-TI 274-B": { pdm: "30/9/2029" },
  "TI-4-TI 274-C": { pdm: "30/7/2033", soQdPdm: "1167/QĐ-TĐC ngày 5/7/2023", keHoach: "7/12/2027", ngayKD: "7/12/2022" },
}
for (const [id, { ngayKD, ...v }] of Object.entries(rieng)) {
  const t = thietBi.find((x) => x.id === id)!
  Object.assign(t, v)
  if (ngayKD) t.lichSu[0].ngayThucHien = ngayKD
}

// ---- Kết quả kiểm định từ 3 GCN mẫu (đã lưu vào sổ trong bản mẫu) ----
const SPC = "Công ty Thí nghiệm điện Miền Nam"
const ss = (s: string): SaiSoCongTo[] =>
  s.trim().split("\n").map((l, i) => { const [u, tai, pha, pf, wh1, varh1, wh2, varh2] = l.trim().split(/\s+/); return { stt: i + 1, u, tai, pha, pf, wh1, varh1, wh2, varh2 } })
const SS_CT = ss(`
100 Imax ABC 1 -0,070 -0,070 -0,030 -0,080
100 100 ABC 1 -0,030 -0,100 -0,090 -0,090
100 100 ABC 0.5L 0,050 -0,130 0,050 -0,170
100 100 ABC 0.8C -0,100 0,130 -0,120 -0,070
100 50 ABC 1 -0,120 -0,110 -0,110 -0,110
100 50 ABC 0.5L 0,060 -0,210 0,060 -0,210
100 50 ABC 0.8C -0,090 -0,070 -0,120 -0,060
100 10 ABC 1 -0,030 -0,040 -0,100 -0,100
100 10 ABC 0.5L 0,010 -0,120 0,000 -0,120
100 10 ABC 0.8C -0,090 -0,030 -0,080 -0,030
100 5 ABC 1 -0,040 -0,080 -0,110 -0,120
100 Imax A 1 -0,130 -0,100 -0,170 -0,170
100 100 A 1 -0,020 -0,200 -0,030 0,020
100 100 A 0.5L -0,100 -0,240 0,000 -0,220
100 50 A 1 -0,180 -0,060 -0,080 -0,060
100 50 A 0.5L -0,120 -0,220 0,020 -0,200
100 10 A 1 -0,140 -0,120 -0,120 -0,120
100 Imax B 1 -0,030 0,070 0,170 0,000
100 100 B 1 -0,140 -0,140 0,060 -0,120
100 100 B 0.5L 0,000 -0,200 0,160 -0,180
100 50 B 1 0,020 0,040 0,000 0,020
100 50 B 0.5L 0,160 -0,100 0,100 -0,100
100 10 B 1 0,000 0,000 -0,020 0,020
100 Imax C 1 -0,070 -0,170 -0,100 -0,070
100 100 C 1 0,000 -0,200 -0,140 -0,160
100 100 C 0.5L -0,020 -0,180 0,040 -0,140
100 50 C 1 -0,060 -0,100 -0,080 -0,020
100 50 C 0.5L -0,020 -0,240 0,060 -0,260
100 10 C 1 -0,070 -0,110 -0,080 -0,080
91,3 100 ABC 1 0,000 0,000
377,9 100 ABC 1 0,000 0,000
91,3 100 ABC 0.5L 0,000 0,000
377,9 100 ABC 0.5L 0,000 0,000`)
const HM_CT = ["Kiểm tra bên ngoài", "Kiểm tra khả năng hiển thị", "Kiểm tra khả năng làm việc", "Kiểm tra độ bền cách điện", "Kiểm tra không tải", "Kiểm tra ngưỡng độ nhậy", "Kiểm tra thanh ghi điện năng", "Kiểm tra thanh ghi công suất cực đại", "Kiểm tra khả năng chuyển mạch thời gian", "Kiểm tra độ trôi của đồng hồ thời gian"].map((ten) => ({ ten, kq: "Đạt" }))
const HM_TUTI = [{ ten: "Kiểm tra bên ngoài", kq: "Đạt yêu cầu" }, { ten: "Kiểm tra kỹ thuật", kq: "Đạt yêu cầu" }, { ten: "Kiểm tra cực tính", kq: "Đúng cực tính" }]
const fd = (cuon: string, muc: string[], rows: [string, string[]][]): SaiSoTuTi[] =>
  rows.flatMap(([dungLuong, v]) => muc.map((m, i) => ({ cuon, dungLuong, muc: m, f: v[i * 2], d: v[i * 2 + 1] })))
const MUC_TI = ["5%", "20%", "100%", "120%"], MUC_TU = ["80%", "100%", "120%"]
const lanTIGoc = fd("1S1–1S2 (0,2)", MUC_TI, [["100%", ["-0,094", "+4,6", "-0,093", "+3,5", "-0,067", "+3,4", "-0,060", "+3,0"]], ["25%", ["-0,010", "+1,5", "-0,022", "+1,3", "-0,018", "+1,0", "-0,016", "+0,8"]]])
const lanTUGoc = [
  ...fd("1a–1n (0,2)", MUC_TU, [["100%", ["-0,026", "-1,7", "-0,024", "-1,3", "-0,021", "-1,2"]], ["25%", ["+0,103", "+3,0", "+0,100", "+2,7", "+0,095", "+2,3"]]]),
  ...fd("2a–2n (0,2)", MUC_TU, [["100%", ["+0,062", "+0,6", "+0,060", "+0,4", "+0,058", "+0,3"]], ["25%", ["+0,184", "+0,2", "+0,180", "+0,1", "+0,180", "+0,1"]]]),
]

// Sổ nạp sẵn: TI 271 pha C có thêm GCN 2019 (thử) để so sánh qua các năm
const SAI_TI_2019 = fd("1S1–1S2 (0,2)", MUC_TI, [["100%", ["-0,080", "+4,1", "-0,079", "+3,2", "-0,050", "+3,0", "-0,046", "+2,7"]], ["25%", ["-0,004", "+1,2", "-0,015", "+1,1", "-0,012", "+0,8", "-0,010", "+0,6"]]])
thietBi.find((x) => x.id === "TI-3-TI 271-C")!.lichSu.push({
  nguon: "GCN", soGcn: "190400118/TNĐMN-ĐL (thử)", donVi: SPC, phuongPhap: "ĐLVN 329:2019", ngayThucHien: "16/4/2019", ngayCap: "8/5/2019", hieuLucDen: "30/4/2024", ketLuan: "Đạt", soTem: "C 21877",
  hangMuc: HM_TUTI, file: "GCN TI TU 2019 (thu).pdf", trang: "3–4", saiSoTuTi: SAI_TI_2019,
})
// ---- Dữ liệu thử: gán hạn thử cho vài vị trí thật của Đồng Nai 4 để thấy đủ trạng thái ----
const thu = (id: string, v: Partial<ThietBi>) => Object.assign(thietBi.find((x) => x.id === id)!, { thu: true }, v)
thu("ct-4-TD91", { keHoach: "10/12/2026" })
thu("TI-4-TI 272-A", { keHoach: "6/1/2027" })
thu("TU-4-TU 273-A", { keHoach: "31/1/2027" })
thu("ct-4-TD92", { keHoach: undefined })
thu("TI-4-TI 231-A", { lichSu: [{ nguon: "GCN", soGcn: "260600140/TNĐMN-ĐL (thử)", ngayThucHien: "10/6/2026", hieuLucDen: "30/6/2031", ketLuan: "Không đạt", soTem: "C 45068", hangMuc: [{ ten: "Kiểm tra bên ngoài", kq: "Đạt yêu cầu" }, { ten: "Kiểm tra cực tính", kq: "Không đạt" }] }], keHoach: "30/6/2036" })

// ---- Kết quả năm 2026 (thật): biên bản kiểm định, không có số GCN và hiệu lực ----
const HM_CT_BB = HM_CT.map((h) => ({ ...h }))
const lanTuBbCt = (b: (typeof BB_CONG_TO)[number]): LanKiemDinh => ({
  nguon: "Biên bản", donVi: SPC, phuongPhap: "ĐLVN 39:2019", ngayThucHien: b.ngay, soTem: b.tem || undefined, file: `ket qua kiem dinh cong to 2026/${b.file}`, trang: "1–2",
  ketLuan: b.ketLuan.startsWith("Không") ? "Không đạt" : "Đạt", hangMuc: HM_CT_BB,
  saiSoCongTo: b.rows.map(([stt, u, pha, tai, pf, wh1, varh1, wh2, varh2]) => ({ stt, u, tai, pha, pf: pf.replace(".", ","), wh1, varh1, wh2, varh2 })),
  thongTin: [["Kết luận trên biên bản", b.ketLuan], ["Năm sản xuất", b.namSx], ["Điện áp", b.dienAp], ["Dòng điện", b.dongDien], ["Cấp chính xác", b.capCx], ["Hằng số", b.hangSo],
    ["Tỉ số cài đặt TU", b.tu], ["Tỉ số cài đặt TI", b.ti], ["Hệ số nhân", b.heSoNhan], ["Số lần lập trình", b.soLanLapTrinh], ["Ngày lập trình", b.ngayLapTrinh],
    ["Chì niêm", b.chiNiem], ["Nơi sử dụng", b.noiSuDung], ["Người thực hiện", b.nguoi], ...(b.moi ? [["Ghi chú", "Kiểm định công tơ mới"] as [string, string]] : [])],
})
for (const b of BB_CONG_TO) {
  const t = thietBi.find((x) => x.loai === "Công tơ" && x.soCheTao === b.soCheTao)
  if (t) { t.lichSu = [lanTuBbCt(b), ...t.lichSu.filter((l) => l.nguon !== "Bảng theo dõi")]; continue }
  // Công tơ cũ không đạt, đã thay trong năm 2026: đưa vào Lịch sử thay thế của vị trí
  const ten = b.noiSuDung.split("–").pop()!.replace(/Tổng|Tuyến|Máy phát/, "").trim()
  const vt = thietBi.find((x) => x.loai === "Công tơ" && x.nhaMay === nmOf(b.nm) && x.ten === ten)!
  vt.thayThe = [{ soCheTao: b.soCheTao, kieu: b.kieu, den: b.ngay, ketLuan: b.ketLuan, lan: lanTuBbCt(b) }, ...(vt.thayThe ?? [])]
}
const MUC_BB: Record<string, string[]> = { TI: MUC_TI, TU: MUC_TU }
for (const b of BB_TU_TI) {
  const loai = b.ten.slice(0, 2) as Loai
  const t = thietBi.find((x) => x.loai === loai && x.nhaMay === nmOf(b.nm) && x.ten === b.ten && x.pha === b.pha)!
  t.lichSu = [{
    nguon: "Biên bản", donVi: SPC, phuongPhap: b.phuongPhap.replace("ĐVLN", "ĐLVN"), ngayThucHien: b.ngay, soTem: b.tem, ketLuan: "Đạt", file: "ket qua kiem dinh cong to 2026/BBKD TU-TI - NMTĐ ĐN 3, 4.pdf",
    hangMuc: [{ ten: "Kiểm tra bên ngoài", kq: "Đạt" }, { ten: "Kiểm tra điện trở cách điện", kq: "Đạt" }, { ten: "Kiểm tra độ bền cách điện", kq: "Đạt" }, { ten: "Kiểm tra cực tính", kq: "Đạt" }],
    saiSoTuTi: b.rows.flatMap(([cuon, dungLuong, v]) => fd(cuon, MUC_BB[loai], [[`${dungLuong} VA`, v]])),
    thongTin: [["Năm sản xuất", b.namSx], ["Kiểu", b.kieu], ["Cơ sở sản xuất", b.nsx]],
  }, ...t.lichSu.filter((l) => l.nguon !== "Bảng theo dõi")]
}
// TI 271 pha A – Đồng Nai 3: thêm lần 2021 (thử), ghi dung lượng theo % như giấy cũ, để thấy cách ghép với biên bản 2026 ghi VA
{
  const t = thietBi.find((x) => x.id === "TI-3-TI 271-A")!
  const s26 = t.lichSu[0].saiSoTuTi!
  const doi = (v: string, k: number) => { const n = Number(v.replace(",", ".")) + k; return `${n >= 0 ? "+" : ""}${n.toFixed(3).replace(".", ",")}` }
  t.lichSu.push({
    nguon: "GCN", thu: true, soGcn: "210400077/TNĐMN-ĐL (thử)", donVi: SPC, phuongPhap: "ĐLVN 329:2019", ngayThucHien: "15/4/2021", ngayCap: "6/5/2021", hieuLucDen: "30/4/2026",
    ketLuan: "Đạt", soTem: "21K 10530 (thử)", hangMuc: HM_TUTI, file: "GCN TI 271 DN3 2021 (thu).pdf", trang: "1–2",
    saiSoTuTi: s26.map((r, i) => ({ ...r, dungLuong: r.dungLuong.startsWith("30") ? "100%" : "25%", f: doi(r.f, 0.02 + (i % 3) * 0.01), d: doi(r.d, -0.4).replace(/(\d),(\d)\d\d$/, "$1,$2") })),
  })
}
// Công tơ 20017051 (231M – Đồng Nai 4): thêm một lần năm 2021 (thử) để thấy so sánh nhiều năm
{
  const t = thietBi.find((x) => x.id === "ct-4-231M")!
  const lech21 = (v?: string, k = 0) => (v ? (Number(v.replace(",", ".")) + k).toFixed(2) : v)
  t.lichSu.push({
    nguon: "GCN", thu: true, soGcn: "211000356/TNĐMN-ĐK (thử)", donVi: SPC, phuongPhap: "ĐLVN 39:2019", ngayThucHien: "27/10/2021", ngayCap: "5/11/2021", hieuLucDen: "31/10/2024",
    ketLuan: "Đạt", soTem: "VN/N14-A51120 (thử)", hangMuc: HM_CT, file: "GCN cong to 231M DN4 2021 (thu).pdf", trang: "1–3",
    saiSoCongTo: SS_CT.slice(0, 29).map((r, i) => ({ ...r, wh1: lech21(r.wh1, ((i % 5) - 2) * 0.02)!, varh1: lech21(r.varh1, ((i % 3) - 1) * 0.03)!, wh2: lech21(r.wh2, ((i % 4) - 1) * 0.02), varh2: lech21(r.varh2, 0.02) })),
  })
}

// ---- Kết quả kiểm định minh họa cho các vị trí chưa có giấy trong bản mẫu ----
// Bản thật: kết quả chỉ có khi đẩy GCN lên. Ở đây tạo giấy minh họa: hiệu lực = cột Kế hoạch của bảng, kế hoạch = hiệu lực + chu kỳ.
const DICH_PHIEU = ["ct-4-231M", "TI-3-TI 271-C", "TU-3-TUC212-A", "TU-4-TU 274-A", "ct-3-H1"]
const bam = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7)
const lech = (v: string, k: number, dau = false) => {
  if (!v) return v
  const n = Number(v.replace(",", ".").replace("+", "")) + k
  const t = n.toFixed(3).replace(".", ",")
  return dau && n >= 0 ? `+${t}` : t
}
const congNamMH = (s: string, n: number) => { const [d, m, y] = s.split("/"); return `${d}/${m}/${Number(y) + n}` }
for (const t of thietBi) {
  const l = t.lichSu[0]
  if ((t.loai as string) === "Công tơ" || DICH_PHIEU.includes(t.id) || t.canXem || l?.nguon !== "Bảng theo dõi" || !t.keHoach) continue
  const h = bam(t.id), k = ((h % 9) - 4) / 1000
  const nam = l.ngayThucHien!.split("/")[2]
  const goc = t.loai === "Công tơ" ? undefined : t.loai === "TI" ? lanTIGoc : lanTUGoc
  t.lichSu[0] = {
    ...l, nguon: "GCN", soGcn: `${nam.slice(2)}${String(h).padStart(6, "0")}/TNĐMN-${t.loai === "Công tơ" ? "ĐK" : "ĐL"} (minh họa)`, donVi: SPC,
    phuongPhap: t.loai === "Công tơ" ? "ĐLVN 39:2019" : t.loai === "TI" ? "ĐLVN 329:2019" : "ĐLVN 327:2019",
    ngayCap: l.ngayThucHien, hieuLucDen: t.keHoach, ketLuan: "Đạt", hangMuc: t.loai === "Công tơ" ? HM_CT : HM_TUTI,
    saiSoCongTo: t.loai === "Công tơ" ? SS_CT.map((r) => ({ ...r, wh1: lech(r.wh1, k), varh1: lech(r.varh1, -k), wh2: r.wh2 && lech(r.wh2, k), varh2: r.varh2 && lech(r.varh2, -k) })) : undefined,
    saiSoTuTi: goc?.map((r) => ({ ...r, f: lech(r.f, k, true), d: lech(r.d, k * 50, true).replace(/(\d),(\d)\d\d$/, "$1,$2") })),
    file: `GCN ${t.loai} ${t.ten}${t.pha ? ` ${t.pha}` : ""} ${nam} (minh họa).pdf`, trang: "1–2",
  }
  t.keHoach = congNamMH(t.keHoach, t.loai === "Công tơ" ? 3 : 5)
}

// ---- Hạn và trạng thái ----
export type TrangThai = "Quá hạn" | "Gấp" | "Sắp hết hạn" | "Còn hạn" | "Chưa có hạn"
export const TRANG_THAI: TrangThai[] = ["Quá hạn", "Gấp", "Sắp hết hạn", "Còn hạn", "Chưa có hạn"]
export const parseNgay = (s: string) => { const [d, m, y] = s.split("/").map(Number); return new Date(y, m - 1, d) }
export const fmt = (s?: string) => { if (!s) return ""; if (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s; const [d, m, y] = s.split("/"); return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}` }
export const conNgay = (ngay: string) => Math.round((parseNgay(ngay).getTime() - HOM_NAY.getTime()) / 86400000)

/** Hạn theo hiệu lực trên giấy; lần mới nhất chưa có GCN thì tạm theo kế hoạch của bảng theo dõi */
export function hanCua(t: ThietBi): { ngay?: string; nguon: string } {
  const moi = t.lichSu[0]
  if (moi?.nguon === "GCN" && moi.hieuLucDen) return { ngay: moi.hieuLucDen, nguon: `theo GCN ${moi.soGcn}` }
  if (t.keHoach) return { ngay: t.keHoach, nguon: "theo bảng theo dõi" }
  return { nguon: "" }
}
export const trangThai = (ngay: number | undefined, sapHet: number, gap: number): TrangThai =>
  ngay === undefined ? "Chưa có hạn" : ngay < 0 ? "Quá hạn" : ngay <= gap ? "Gấp" : ngay <= sapHet ? "Sắp hết hạn" : "Còn hạn"
export const pdmHetHan = (t: ThietBi) => !!t.pdm && /\d+\/\d+\/\d+/.test(t.pdm) && parseNgay(t.pdm) < HOM_NAY


// ---- Phiếu đọc từ file đẩy lên: mỗi phiếu biết cách cập nhật vị trí ----
export const CHU_KY: Record<Loai, number> = { "Công tơ": 3, TU: 5, TI: 5 }
const congNam = (s: string, n: number) => { const [d, m, y] = s.split("/"); return `${d}/${m}/${Number(y) + n}` }
export type O = { nhan: string; giaTri: string; canXem?: string }
export type Phieu = {
  id: string; file: string; trang: string; kieuFile: "GCN đầy đủ" | "Chỉ trang kết quả"; tieuDe: string; viTri: string; cach: string
  o: O[]; lan: LanKiemDinh; apDung: (t: ThietBi) => ThietBi; thu?: boolean
}
const sach = (p: Phieu) => !p.o.some((o) => o.canXem)
export const laSach = sach

const ngayLan = (l: LanKiemDinh) => parseNgay(l.ngayThucHien ?? l.ngayCap ?? "1/1/1900").getTime()
export const theoNgay = (ds: LanKiemDinh[]) => [...ds].sort((a, b) => ngayLan(b) - ngayLan(a))
/** Áp GCN vào vị trí: thay lần cùng ngày (đã sửa đảo ngày/tháng) hoặc thêm lần mới; giấy cũ hơn chỉ vào lịch sử */
const apGcn = (lan: LanKiemDinh, thayLanBang = false) => (t: ThietBi): ThietBi => {
  const lichSu = [...t.lichSu]
  const moiNhat = lichSu[0]
  const cuHon = moiNhat?.ngayThucHien && lan.ngayThucHien === undefined && lan.ngayCap && parseNgay(lan.ngayCap) < parseNgay(moiNhat.ngayThucHien)
  if (cuHon) return { ...t, lichSu: theoNgay([...lichSu, lan]) }
  if (thayLanBang && moiNhat?.nguon === "Bảng theo dõi") lichSu.shift()
  return { ...t, lichSu: [lan, ...lichSu], keHoach: lan.hieuLucDen ? congNam(lan.hieuLucDen, CHU_KY[t.loai]) : t.keHoach }
}
const oTu = (t: ThietBi, k: LanKiemDinh, flags: Record<string, string> = {}, soCheTao = t.soCheTao): O[] =>
  ([
    ["Số GCN", k.soGcn], ["Loại thiết bị", t.loai], ["Kiểu", t.kieu], ["Số chế tạo", soCheTao], ["Nơi sản xuất", t.nsx ?? t.hang],
    ["Nơi sử dụng", `${t.ten}${t.pha ? ` – Pha ${t.pha}` : ""} – Nhà máy Thủy điện ${t.nhaMay}`], ["Tỷ số / định mức", t.tySo ?? `${t.ct ?? ""}; ${t.pt ?? ""}`], ["Cấp chính xác", t.capChinhXac],
    ["Phương pháp", k.phuongPhap], ["Ngày thực hiện", fmt(k.ngayThucHien)], ["Ngày cấp", fmt(k.ngayCap)], ["Hiệu lực đến", fmt(k.hieuLucDen)],
    ["Kết luận", k.ketLuan], ["Số tem kiểm định", k.soTem], ["Đơn vị kiểm định", k.donVi],
  ] as [string, string | undefined][]).map(([nhan, v]) => ({ nhan, giaTri: v ?? "", canXem: flags[nhan] }))
const tim = (id: string) => thietBi.find((x) => x.id === id)!

const lanCT: LanKiemDinh = { nguon: "GCN", soGcn: "240500222/TNĐMN-ĐK", donVi: SPC, phuongPhap: "ĐLVN 39:2019", ngayCap: "7/5/2024", hieuLucDen: "30/4/2027", ketLuan: "Đạt", soTem: "VN/N14-A73247", hangMuc: HM_CT, saiSoCongTo: SS_CT, file: FILE_GCN, trang: "1–3" }
const lanTI: LanKiemDinh = {
  nguon: "GCN", soGcn: "240500285/TNĐMN-ĐL", donVi: SPC, phuongPhap: "ĐLVN 329:2019", ngayThucHien: "12/4/2024", ngayCap: "10/10/2024", hieuLucDen: "30/4/2029", ketLuan: "Đạt", soTem: "C 45061", hangMuc: HM_TUTI, file: FILE_GCN, trang: "4–5",
  saiSoTuTi: fd("1S1–1S2 (0,2)", MUC_TI, [["100%", ["-0,094", "+4,6", "-0,093", "+3,5", "-0,067", "+3,4", "-0,060", "+3,0"]], ["25%", ["-0,010", "+1,5", "-0,022", "+1,3", "-0,018", "+1,0", "-0,016", "+0,8"]]]),
}
const lanTU: LanKiemDinh = {
  nguon: "GCN", soGcn: "240500286/TNĐMN-ĐL", donVi: SPC, phuongPhap: "ĐLVN 327:2019", ngayThucHien: "12/4/2024", ngayCap: "7/5/2024", hieuLucDen: "30/4/2029", ketLuan: "Đạt", soTem: "C 45062", hangMuc: HM_TUTI, file: FILE_GCN, trang: "6–7",
  saiSoTuTi: [
    ...fd("1a–1n (0,2)", MUC_TU, [["100%", ["-0,026", "-1,7", "-0,024", "-1,3", "-0,021", "-1,2"]], ["25%", ["+0,103", "+3,0", "+0,100", "+2,7", "+0,095", "+2,3"]]]),
    ...fd("2a–2n (0,2)", MUC_TU, [["100%", ["+0,062", "+0,6", "+0,060", "+0,4", "+0,058", "+0,3"]], ["25%", ["+0,184", "+0,2", "+0,180", "+0,1", "+0,180", "+0,1"]]]),
  ],
}
const lanTU274: LanKiemDinh = { nguon: "GCN", soGcn: "261100412/TNĐMN-ĐL (thử)", donVi: SPC, phuongPhap: "ĐLVN 327:2019", ngayThucHien: "20/11/2026", ngayCap: "1/12/2026", hieuLucDen: "30/11/2031", ketLuan: "Đạt", soTem: "26K 01234", file: "GCN TU 274 DN4 2026 (thu).pdf", trang: "1" }
const lanH1: LanKiemDinh = { nguon: "GCN", soGcn: "261100398/TNĐMN-ĐK (thử)", donVi: SPC, phuongPhap: "ĐLVN 39:2019", ngayThucHien: "25/11/2026", ngayCap: "2/12/2026", hieuLucDen: "30/11/2029", ketLuan: "Đạt", soTem: "VN/N14-A90011", file: "GCN cong to H1 thay the (thu).pdf", trang: "1–3" }
const DANG_DAO = "Giấy ghi 12/04/2024, sổ ghi 04/12/2024 – nghi đảo ngày/tháng. Cập nhật sẽ dùng ngày trên giấy."

export const phieuMoi: Phieu[] = [
  { id: "p1", file: FILE_GCN, trang: "1–3", kieuFile: "GCN đầy đủ", tieuDe: "Công tơ 20017051", viTri: "ct-4-231M", cach: "theo số chế tạo", lan: lanCT, apDung: apGcn(lanCT),
    o: oTu(tim("ct-4-231M"), lanCT) },
  { id: "p2", file: FILE_GCN, trang: "4–5", kieuFile: "GCN đầy đủ", tieuDe: "TI 1901825", viTri: "TI-3-TI 271-C", cach: "theo số chế tạo", lan: lanTI, apDung: apGcn(lanTI, true),
    o: oTu(tim("TI-3-TI 271-C"), lanTI, { "Ngày thực hiện": DANG_DAO }) },
  { id: "p3", file: FILE_GCN, trang: "6–7", kieuFile: "GCN đầy đủ", tieuDe: "TU 13004525", viTri: "TU-3-TUC212-A", cach: "theo số chế tạo", lan: lanTU, apDung: apGcn(lanTU, true),
    o: oTu(tim("TU-3-TUC212-A"), lanTU, { "Ngày thực hiện": DANG_DAO }) },
  { id: "p4", thu: true, file: lanTU274.file!, trang: "1", kieuFile: "GCN đầy đủ", tieuDe: "TU 2280495", viTri: "TU-4-TU 274-A", cach: "theo số chế tạo", lan: lanTU274, apDung: apGcn(lanTU274),
    o: oTu(tim("TU-4-TU 274-A"), lanTU274) },
  { id: "p5", thu: true, file: "KQ TU 274 DN4 2026 (thu).pdf", trang: "1", kieuFile: "Chỉ trang kết quả", tieuDe: "Kết quả TU 2280495", viTri: "TU-4-TU 274-A", cach: "theo số GCN 261100412/TNĐMN-ĐL (thử)",
    lan: { ...lanTU274, hangMuc: HM_TUTI }, o: [{ nhan: "Số GCN", giaTri: lanTU274.soGcn! }, { nhan: "Số sản xuất", giaTri: "2280495" }],
    apDung: (t) => ({ ...t, lichSu: t.lichSu.map((l) => (l.soGcn === lanTU274.soGcn ? { ...l, hangMuc: HM_TUTI } : l)) }) },
  { id: "p6", thu: true, file: lanH1.file!, trang: "1–3", kieuFile: "GCN đầy đủ", tieuDe: "Công tơ T-H1-26", viTri: "ct-3-H1", cach: "theo Nơi sử dụng (số chế tạo mới)", lan: lanH1,
    o: oTu(tim("ct-3-H1"), lanH1, { "Số chế tạo": "Thay thế: vị trí H1 – Đồng Nai 3 đang lắp 23000126, giấy ghi T-H1-26. Cập nhật sẽ chuyển 23000126 vào Lịch sử thay thế." }, "T-H1-26"),
    apDung: (t) => ({
      ...t, soCheTao: "T-H1-26", kieu: "PB3KAGGHT-5", capChinhXac: "0.2", pdm: undefined, soQdPdm: undefined, lichSu: [lanH1], keHoach: congNam(lanH1.hieuLucDen!, 3),
      thayThe: [{ soCheTao: t.soCheTao, kieu: t.kieu, den: "25/11/2026" }, ...(t.thayThe ?? [])],
      canXem: "Thiết bị mới thay thế – nhập hạn PDM, số QĐ PDM trong nút Sửa",
    }) },
]
// Phiếu sạch tự cập nhật ngay khi đọc xong
export const tuDongBanDau = phieuMoi.filter(sach).map((p) => p.id)
