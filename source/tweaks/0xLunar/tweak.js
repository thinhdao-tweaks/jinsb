// 0xLunar 1.2.3 - giờ ở trên, "thứ, ngày dương - ngày âm" ở dưới, trên thanh trạng thái.
// Sửa từ Heure et Date FR 1.0.1 của YV5B0 (GPLv3), 01/01/2027: tiếng Việt, âm lịch Việt Nam, theo phông máy.
// Âm lịch tính theo thuật toán của Hồ Ngọc Đức, múi giờ Việt Nam (UTC+7).
let bat = true;
const daBao = {};
function bao(tin) { if (!daBao[tin]) { daBao[tin] = true; log("0xLunar:", tin); } }
const trong = (v, min, max, macDinh) => Math.min(max, Math.max(min, Number(v) || macDinh));

// ======== âm lịch ========
const { floor, sin, PI } = Math, MUI_GIO = 7, RAD = PI / 180;
function soNgay(d, m, y) {                                     // ngày Julius
  const a = floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + floor((153 * mm + 2) / 5) + 365 * yy + floor(yy / 4) - floor(yy / 100) + floor(yy / 400) - 32045;
}
function trangMoi(k) {                                         // ngày sóc thứ k kể từ 1/1/1900
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
  const M = (359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3) * RAD;
  const Mpr = (306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3) * RAD;
  const F = (21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3) * RAD;
  let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  jd += 0.00033 * sin((166.56 + 132.87 * T - 0.009173 * T2) * RAD);
  const C = (0.1734 - 0.000393 * T) * sin(M) + 0.0021 * sin(2 * M) - 0.4068 * sin(Mpr) + 0.0161 * sin(2 * Mpr)
    - 0.0004 * sin(3 * Mpr) + 0.0104 * sin(2 * F) - 0.0051 * sin(M + Mpr) - 0.0074 * sin(M - Mpr)
    + 0.0004 * sin(2 * F + M) - 0.0004 * sin(2 * F - M) - 0.0006 * sin(2 * F + Mpr) + 0.0010 * sin(2 * F - Mpr)
    + 0.0005 * sin(2 * Mpr + M);
  const lech = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return floor(jd + C - lech + 0.5 + MUI_GIO / 24);
}
function cung(jdn) {                                           // mặt trời ở cung nào (0-11) lúc 0 giờ
  const T = (jdn - 2451545.5 - MUI_GIO / 24) / 36525, T2 = T * T;
  const M = (357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2) * RAD;
  let L = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  L += (1.914600 - 0.004817 * T - 0.000014 * T2) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000290 * sin(3 * M);
  L *= RAD;
  L -= PI * 2 * floor(L / (PI * 2));
  return floor(L / PI * 6);
}
function thang11(y) {
  const k = floor((soNgay(31, 12, y) - 2415021) / 29.530588853), nm = trangMoi(k);
  return cung(nm) >= 9 ? trangMoi(k - 1) : nm;
}
function thangNhuan(a11) {
  const k = floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let i = 1, truoc, nay = cung(trangMoi(k + i));
  do { truoc = nay; i++; nay = cung(trangMoi(k + i)); } while (nay !== truoc && i < 14);
  return i - 1;
}
function amLich(d, m, y) {
  const ngay = soNgay(d, m, y), k0 = floor((ngay - 2415021.076998695) / 29.530588853);
  let k = k0 + 1, dau = trangMoi(k);
  while (dau > ngay) dau = trangMoi(--k);                     // trăng mới sát nửa đêm có thể lệch thêm một bước
  let a11 = thang11(y), b11 = a11;
  if (a11 >= dau) a11 = thang11(y - 1); else b11 = thang11(y + 1);
  const cach = floor((dau - a11) / 29);
  let thang = cach + 11, nhuan = false;
  if (b11 - a11 > 365) {
    const n = thangNhuan(a11);
    if (cach >= n) { thang = cach + 10; nhuan = cach === n; }
  }
  if (thang > 12) thang -= 12;
  return { ngay: ngay - dau + 1, thang, nhuan };
}

// ======== nội dung ========
const NHAN = "STUIStatusBarStringView";
const hai = n => String(n).padStart(2, "0");
let tuGhi = false, phut = -1, nhoNgay = "", nhoAm = null;
const phutNay = () => floor(Date.now() / 60000);
const laGio = t => typeof t === "string" && /^\d{1,2}[:.]\d{2}(\s?(AM|PM|SA|CH))?$/i.test(t.trim());
const laHaiDong = t => typeof t === "string" && /^\d{1,2}:\d{2}[\n\u2028]/.test(t);
// Xuống dòng bằng U+2028 thay vì "\n": 2nd và 2nd Clock Fix nhận ra chữ của mình qua "\n" rồi ép cỡ chữ của chúng
const XUONG = "\u2028";

function dongNgay(d) {
  const j = d.getDate(), m = d.getMonth() + 1, y = d.getFullYear(), w = d.getDay(), khoa = j + "/" + m + "/" + y;
  if (khoa !== nhoNgay) { nhoAm = amLich(j, m, y); nhoNgay = khoa; }
  const a = nhoAm, n = a.nhuan ? "N" : "", kieu = pref("kieu");
  const ngay = kieu === "CN, 09/11 - 20/09" ? hai(j) + "/" + hai(m) + " - " + hai(a.ngay) + "/" + hai(a.thang) + n
    : kieu === "CN, 9/11 (20/9 ÂL)" ? j + "/" + m + " (" + a.ngay + "/" + a.thang + n + " ÂL)"
    : kieu === "CN, 9/11/2025 - 20/9" ? khoa + " - " + a.ngay + "/" + a.thang + n
    : kieu === "CN, 9/11" ? j + "/" + m
    : j + "/" + m + " - " + a.ngay + "/" + a.thang + n;
  const kieuThu = pref("thu");
  if (kieuThu === "Không hiện") return ngay;
  return (w === 0 ? "CN" : (kieuThu === "Thứ 6" ? "Thứ " : "T") + (w + 1)) + ", " + ngay;
}
function noiDung() {
  const d = new Date();
  return [hai(d.getHours()) + ":" + hai(d.getMinutes()), dongNgay(d)];
}
// Phông máy đang dùng. Hỏi qua một nhãn tạm: nếu tweak Fonts đang đổi phông thì nhãn trả về đúng phông đã đổi.
let nhanTam = null;
function phong(co, dam) {
  const goc = cls("UIFont").call("systemFontOfSize:weight:", co, dam);
  try {
    if (!nhanTam) nhanTam = cls("UILabel").alloc().init();
    nhanTam.setFont_(goc);
    return nhanTam.font() || goc;
  } catch (e) { bao("phông: " + e); return goc; }
}

// ======== ghi lên thanh trạng thái ========
// Những gì tweak tự ghi đều đi qua đây, để hook bên dưới không chặn nhầm
function tuMinh(viec) {
  const truoc = tuGhi;
  tuGhi = true;
  try { return viec(); } finally { tuGhi = truoc; }
}
const coGio = () => trong(pref("coGio"), 8, 36, 19), coNgay = () => trong(pref("coNgay"), 5, 24, 10.5);
const lech = () => [Number(pref("ngang")) || 0, Number(pref("doc")) || 0];
const theoDoi = cls("NSHashTable").weakObjectsHashTable();     // các đồng hồ đã ghi; không giữ chúng sống

// ======== dời chỗ ========
// Mỗi lần cập nhật, iOS đặt lại khung và transform của đồng hồ, nên không dời chính nó được. Khi có độ dời, chữ của đồng hồ
// trong suốt (vẫn giữ chỗ cho chuông, sóng...) và một nhãn con, iOS không biết tới, vẽ cùng nội dung ở chỗ đã dời.
const LOP = 730410;
const lopCua = nhan => nhan.viewWithTag_(LOP);
const trongSuot = () => cls("UIColor").clearColor();
let docTho = false;                                           // tweak tự hỏi màu thật của đồng hồ, kể cả trong suốt
let thaMau = false;                                           // đang trả màu về cho đồng hồ: hook setTextColor: cho qua
function xepLop(nhan, lop) {
  const [x, y] = lech(), b = nhan.bounds(), k = lop.sizeThatFits_([400, 200]), w = Math.ceil(k[0]), h = Math.ceil(k[1]);
  const moi = [(b[2] - w) / 2 + x, (b[3] - h) / 2 + y, w, h], cu = lop.frame();
  if (moi.some((v, i) => Math.abs(v - cu[i]) > 0.1)) lop.setFrame_(moi);
}
// Bỏ nhãn con, trả màu của nó về cho đồng hồ
function boLop(nhan) {
  const lop = lopCua(nhan);
  if (!lop) return;
  const mau = lop.textColor();
  lop.removeFromSuperview();
  thaMau = true;
  try { nhan.setTextColor_(mau || cls("UIColor").whiteColor()); } finally { thaMau = false; }
}
function taoChu(gio, ngay, mau) {
  const chu = cls("NSMutableAttributedString").alloc().initWithString_(gio + XUONG + ngay);
  const to = (kieuChu, dau, dai) => chu.call("addAttribute:value:range:", "NSFont", kieuChu, [dau, dai]);
  to(phong(coGio(), 0.3), 0, gio.length);
  to(phong(coNgay(), 0), gio.length + 1, ngay.length);
  if (mau) chu.call("addAttribute:value:range:", "NSColor", mau, [0, gio.length + 1 + ngay.length]);
  return chu;
}
function veLop(nhan, gio, ngay) {
  let lop = lopCua(nhan);
  const mau = (lop || nhan).textColor() || cls("UIColor").whiteColor();                     // đọc trước khi chữ của đồng hồ thành trong suốt
  if (!lop) {
    lop = cls("UILabel").alloc().init();
    lop.setTag_(LOP);
    lop.setNumberOfLines_(2);
    lop.setTextAlignment_(1);
    lop.setUserInteractionEnabled_(false);
    nhan.setClipsToBounds_(false);
    nhan.addSubview_(lop);
  }
  lop.setAttributedText_(taoChu(gio, ngay, null));
  lop.setTextColor_(mau);
  xepLop(nhan, lop);
}
function datNgay(nhan) {
  const [gio, ngay] = noiDung(), [x, y] = lech();
  let doi = x !== 0 || y !== 0;
  if (doi) try { veLop(nhan, gio, ngay); } catch (e) { doi = false; bao("dời: " + e); }       // không vẽ được lớp thì giữ chữ gốc, đồng hồ không bao giờ mất
  tuMinh(() => {
    nhan.setNumberOfLines_(2);
    nhan.setTextAlignment_(1);
    nhan.setAdjustsFontSizeToFitWidth_(false);                // không để iOS tự thu nhỏ lại
    nhan.setAttributedText_(taoChu(gio, ngay, doi ? trongSuot() : null));
  });
  theoDoi.addObject_(nhan);
  if (!doi) boLop(nhan);
}
function traLai(nhan) {
  tuMinh(() => {
    nhan.setNumberOfLines_(1);
    nhan.setFont_(phong(17, 0.3));
    nhan.setText_(noiDung()[0]);
  });
  boLop(nhan);
}
function tatCa() {
  phut = phutNay();
  for (const nhan of views(NHAN)) {
    const t = nhan.text();
    if (bat) { if (laGio(t) || laHaiDong(t)) datNgay(nhan); }
    else if (laHaiDong(t)) traLai(nhan);
  }
}
hook(NHAN, "setText:", (nhan, orig, t) => {
  if (!tuGhi && bat && (laGio(t) || laHaiDong(t))) { datNgay(nhan); return; }
  if (!tuGhi && nhan.numberOfLines() === 2 && !laHaiDong(t)) { tuMinh(() => nhan.setNumberOfLines_(1)); boLop(nhan); }       // iOS dùng lại nhãn cho việc khác
  orig();
});
hook(NHAN, "setAttributedText:", (nhan, orig, t) => {
  if (!tuGhi && bat && t) { const s = t.string(); if (laGio(s) || laHaiDong(s)) { datNgay(nhan); return; } boLop(nhan); }
  orig();
});
// Khi đổi app, iOS đặt lại phông to: giữ màu của iOS, rồi đặt lại cỡ chữ
hook(NHAN, "applyStyleAttributes:", (nhan, orig) => {
  if (!bat || !laHaiDong(nhan.text())) { orig(); return; }
  tuMinh(orig);
  const lop = lopCua(nhan);
  if (lop) { docTho = true; let c; try { c = nhan.textColor(); } finally { docTho = false; } if (c && !c.isEqual_(trongSuot())) lop.setTextColor_(c); }       // màu mới của iOS (nền sáng, nền tối)
  datNgay(nhan);
});
// Màu iOS đặt cho đồng hồ thuộc về nhãn con, đồng hồ thật vẫn trong suốt
hook(NHAN, "setTextColor:", (nhan, orig, mau) => {
  const lop = bat && !thaMau && mau ? lopCua(nhan) : null;
  if (lop) lop.setTextColor_(mau); else orig();
});
hook(NHAN, "setFont:", (nhan, orig) => {
  if (!tuGhi && bat && laHaiDong(nhan.text())) return;
  orig();
});

// Ai hỏi màu đồng hồ thì nhận màu đang thấy, không phải màu trong suốt: DuoBar tô pin, Wi-Fi, sóng theo màu này
hook(NHAN, "textColor", (nhan, orig) => {
  const [x, y] = lech(), lop = bat && !docTho && (x || y) ? lopCua(nhan) : null;
  return (lop && lop.textColor()) || orig();
});
// iOS đổi cỡ khung đồng hồ: canh lại nhãn con
hook(NHAN, "layoutSubviews", (nhan, orig) => {
  orig();
  const lop = bat ? lopCua(nhan) : null;
  if (lop) xepLop(nhan, lop);
});

// Sau khi đổi cài đặt: bảo iOS tính lại chỗ, rồi ghi vào log cỡ chữ và khung thật
function kiemTra() {
  for (const nhan of theoDoi.allObjects()) {
    if (!nhan.window() || !laHaiDong(nhan.text())) continue;
    const chu = nhan.attributedText(), co = i => chu.call("attribute:atIndex:effectiveRange:", "NSFont", i, 0).pointSize();
    const khung = nhan.bounds(), can = nhan.sizeThatFits_([400, 200]), lop = lopCua(nhan);
    log("0xLunar: muốn", coGio() + "/" + coNgay(), "- thật", co(0) + "/" + co(6), "- khung", khung.slice(2).map(Math.round).join("x"), "cần", can.map(Math.round).join("x"), "- dời", lech().join(","), lop ? "lớp " + lop.frame().map(Math.round).join(" ") + " màu " + String(lop.textColor()) : "không có lớp");
    return;
  }
  log("0xLunar: không thấy đồng hồ nào đang hiện");
}
function xepLai() {
  for (const nhan of theoDoi.allObjects()) {
    nhan.invalidateIntrinsicContentSize();
    const cha = nhan.superview();
    if (cha) cha.setNeedsLayout();
  }
}
function lamMoi() {
  for (const k of Object.keys(daBao)) delete daBao[k];
  try { tatCa(); } catch (e) { bao("lỗi: " + e); }
}
let hen = 0;
onPrefs(() => {
  lamMoi();
  try { xepLai(); } catch (e) { bao("xếp lại: " + e); }
  const lan = ++hen;                                          // kéo thanh trượt báo liên tục: chỉ ghi log một lần khi đã dừng
  after(0.7, () => { if (lan === hen) try { kiemTra(); } catch (e) { bao("kiểm tra: " + e); } });
});
onSwitch(on => { bat = on; lamMoi(); });
every(5, () => { if (bat && phut !== phutNay()) try { tatCa(); } catch (e) { bao("lỗi: " + e); } });
lamMoi();
log("0xLunar 1.2.3:", noiDung().join(" | "));
after(2, () => { try { kiemTra(); } catch (e) { bao("kiểm tra: " + e); } });
