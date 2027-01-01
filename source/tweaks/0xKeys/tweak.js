// 0xKeys 0.6 - thanh nút trên bàn phím: sao chép, dán, trở lại, làm lại, ẩn bàn phím, chọn tất cả, dịch. GPLv3.
// Sống trong SpringBoard: một cửa sổ nhỏ nằm đè lên hàng gợi ý từ, bấm nút thì gửi phím tắt của bàn phím rời tới ô đang gõ.
// Cách gửi phím và hỏi vùng bàn phím học theo ClipLog, cách giữ bàn phím không đổi chủ khi chạm học theo MilkyWay (jinsb, 34306).
// Cách nghe bàn phím mở đóng, trung tâm điều khiển và lúc rời app học theo PullOver Pro và Edge Launcher của Jond_ie (https://github.com/project-dy/jinsb-repo, GPLv3).
if (typeof newClass !== "function" || typeof __jinsb === "undefined") throw new Error("0xKeys cần jinsb 2.4.0 trở lên, và “Stay without jinsb” phải bật");
const thu = (viec, fn, hong = null) => { try { return fn(); } catch (e) { log("0xKeys: " + viec + ": " + e); return hong; } };
const may = () => cls("UIApplication").sharedApplication(), manChinh = () => cls("UIScreen").mainScreen();
let bat = true;

// ---------------- gửi phím ----------------
const C = __jinsb.tools.C, CMD = 0xE3, SHIFT = 0xE1, dangGiu = new Set(); let hid = 0n, ranh = 0;
function phim(ma, xuong, trang = 7) {                         // trang 7: phím thường; 12: phím chức năng
  const cf = C("CFAllocatorGetDefault"); if (!hid) hid = C("IOHIDEventSystemClientCreate", cf);
  const e = hid ? C("IOHIDEventCreateKeyboardEvent", cf, C("mach_absolute_time"), BigInt(trang), BigInt(ma), xuong ? 1n : 0n, 0n) : 0n; if (!e) throw new Error("không tạo được phím");
  C("IOHIDEventSetSenderID", e, 0x8000000817319375n); C("IOHIDEventSystemClientDispatchEvent", hid, e); C("CFRelease", e);
  if (trang === 7) { if (xuong) dangGiu.add(ma); else dangGiu.delete(ma); }
}
function toHop(...ma) {                                      // nhấn lần lượt rồi nhả ngược lại; tổ hợp sau chờ tổ hợp trước xong, kẻo dính phím
  const nay = Date.now(); let t = Math.max(0.02, (ranh - nay) / 1000);
  for (const [m, x] of [...ma.map(m => [m, true]), ...ma.slice().reverse().map(m => [m, false])]) { after(t, () => thu("gửi phím", () => phim(m, x))); t += 0.03; }
  ranh = nay + t * 1000;
}
const nhaHet = () => { for (const m of [...dangGiu]) thu("nhả phím", () => phim(m, false)); };

// ---------------- bàn phím đang ở đâu ----------------
// SpringBoard trả lời được “điểm này có nằm trên bàn phím không”, tính theo màn hình dựng đứng. Hỏi vài điểm là ra mép trên.
let W = 0, H = 0, caoCu = 0, caoDung = 0;
const huong = () => { try { return Number(may().activeInterfaceOrientation()) || 1; } catch (e) { return 1; } };
const khoa = () => { for (const hoi of [() => cls("SBLockScreenManager").sharedInstance().isUILocked(), () => may().isLocked()]) try { return !!hoi(); } catch (e) { } return false; };
const dieuKhien = () => may().systemUIScenesCoordinator().inputUISceneController(); let hoiAi = null;
const moiHoi = () => { hoiAi = [dieuKhien(), manChinh().displayIdentity()]; };       // lấy một lần cho mỗi lượt ngó
function trongPhim(y) { if (!hoiAi) moiHoi(); return !!hoiAi[0].pointInScreenFixedCoordinateSpace_isInsideKeyboardContentOnDisplay_([W / 2, y], hoiAi[1]); }
const conNguyen = cao => trongPhim(H - cao + 4) && (cao >= H * 0.7 - 1 || !trongPhim(H - cao - 4));
function doKich() { const b = manChinh().fixedCoordinateSpace().bounds(); W = b[2]; H = b[3]; }
function caoPhim() {                                          // 0: không có bàn phím
  if (!trongPhim(H - 130)) return 0;
  let duoi = H - 130, tren = H * 0.3; if (trongPhim(tren)) return H - tren;
  while (duoi - tren > 0.75) { const g = (duoi + tren) / 2; if (trongPhim(g)) duoi = g; else tren = g; }
  return Math.round(H - duoi);
}

// ---------------- thanh nút ----------------
const mau = (hex, a = 1) => cls("UIColor").colorWithRed_green_blue_alpha_(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255, a);
const NUT = [
  ["Sao chép", ["arrow.down.doc", "doc.on.doc"], () => toHop(CMD, 0x06), () => { toHop(CMD, 0x04); toHop(CMD, 0x06); }],       // nhấn giữ: chọn tất cả rồi chép
  ["Dán", ["arrow.up.doc", "doc.on.clipboard"], () => toHop(CMD, 0x19), null],
  ["Trở lại", ["arrow.uturn.backward"], () => toHop(CMD, 0x1D), null],
  ["Làm lại", ["arrow.uturn.forward"], () => toHop(CMD, SHIFT, 0x1D), null],
  ["Ẩn bàn phím", ["keyboard.chevron.compact.down", "chevron.down"], () => anPhim(), null],
  ["Chọn tất cả", ["checklist", "text.badge.checkmark"], () => toHop(CMD, 0x04), null],
  ["Dịch", ["translate", "character.bubble"], () => dich(), null],
];
let cua = null, thanh = null, nut = [], hien = false, tamAn = false, lan = 0, choOn = 0, daGhi = false, deHang = false;
const rung = () => { if (pref("rung")) try { cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(0).impactOccurred(); } catch (e) { } };
const hinh = ten => { for (const t of ten) { const h = cls("UIImage").systemImageNamed_withConfiguration_(t, cls("UIImageSymbolConfiguration").configurationWithPointSize_weight_(19, 4)); if (h) return h; } return null; };
const bam = fn => ["v24@0:8@16", (self, orig, x) => { thu("bấm", () => fn(x)); }];
const Thanh = newClass("OxKeysBar", "UIView", {
  "ok_bam:": bam(b => { const n = NUT[Number(b.tag())]; if (!n) return; rung(); log("0xKeys: " + n[0]); n[2](); }),
  "ok_giu:": bam(g => { if (Number(g.state()) !== 1) return; const n = NUT[Number(g.view().tag())]; if (!n || !n[3]) return; rung(); log("0xKeys: giữ " + n[0]); n[3](); }),
  "ok_chinh:": bam(() => bamThe(true)), "ok_phu:": bam(() => bamThe(false)), "ok_dongthe:": bam(() => dongDich()),
  "ok_an:": bam(() => { tamAn = true; log("0xKeys: tạm ẩn tới lần mở bàn phím sau"); giau(); }),
});
const Cua = newClass("OxKeysWindow", "UIWindow", { "canBecomeKeyWindow": ["B16@0:8", () => false] });

function canhNay() {
  try { const c = may().windowSceneManager().activeDisplayWindowScene(); if (c) return c; } catch (e) { }
  const all = (may().connectedScenes().allObjects() || []).filter(c => c.isKindOfClass_(cls("UIWindowScene"))); return all.find(c => c.activationState() === 0) || all[0] || null;
}
function dung(canh) {
  cua = Cua.alloc().initWithWindowScene_(canh); cua.setWindowLevel_(1098); cua.setBackgroundColor_(cls("UIColor").clearColor()); cua.setFrame_([0, H - 100, W, 44]);
  thanh = Thanh.alloc().initWithFrame_([0, 0, W, 44]); thanh.setAutoresizingMask_(18); thanh.setClipsToBounds_(true); cua.addSubview_(thanh);
  nut = NUT.map(([ten, sf, , giu], i) => {
    const b = cls("UIButton").buttonWithType_(1), h = hinh(sf); if (h) b.setImage_forState_(h, 0); else b.setTitle_forState_(ten, 0);
    b.setTag_(i); b.setAccessibilityLabel_(ten); b.addTarget_action_forControlEvents_(thanh, "ok_bam:", 64); thanh.addSubview_(b);
    if (giu) { const g = cls("UILongPressGestureRecognizer").alloc().initWithTarget_action_(thanh, "ok_giu:"); g.setMinimumPressDuration_(0.4); b.addGestureRecognizer_(g); }
    return b;
  });
  const xuong = cls("UISwipeGestureRecognizer").alloc().initWithTarget_action_(thanh, "ok_an:"); xuong.setDirection_(8); thanh.addGestureRecognizer_(xuong);
}
// Bàn phím có hàng gợi ý cao hơn bàn phím không có chừng 45 điểm. Cao hơn nữa là app gắn thêm thanh của nó lên trên: lấy chiều cao đã gặp lần trước.
function choDat(cao) {
  const k = String(pref("viTri") || ""), chuan = W >= 414 ? 346 : 336, lech = Number(pref("lech")) || 0, day = Math.min(56, Math.max(32, Number(pref("day")) || 44));
  const coHang = cao > chuan - 24; if (coHang && cao <= chuan + 24) caoDung = cao;
  if (/^Dưới/.test(k) || !coHang && !/^Hàng/.test(k)) return { duoi: true, khung: [62, H - 74 - lech, W - 124, 38] };
  return { duoi: false, khung: [0, H - (cao > chuan + 24 ? caoDung || chuan : cao) - (coHang ? 0 : day) - lech, W, day] };       // không có hàng gợi ý thì đứng trên bàn phím, không đè lên phím
}
function dat(cao) {
  const { duoi, khung } = choDat(cao), [, , w, h] = khung, k = String(pref("nen") || ""), toi = /^Tối/.test(k) || !/^Sáng/.test(k) && Number(manChinh().traitCollection().userInterfaceStyle()) !== 1;
  cua.setFrame_(khung); thanh.setFrame_([0, 0, w, h]); thanh.setBackgroundColor_(duoi ? cls("UIColor").clearColor() : mau(toi ? "313131" : "D5D7DD")); thanh.layer().setCornerRadius_(duoi ? 0 : 26); thanh.layer().setMaskedCorners_(3); deHang = !duoi;
  const o = w / nut.length, c = mau(toi ? "FFFFFF" : "1C1C1E"); nut.forEach((b, i) => { b.setFrame_([o * i, 0, o, h]); b.setTintColor_(c); });
  log("0xKeys: bàn phím cao " + cao + ", màn hình " + W + "x" + H + ", thanh ở " + khung.map(Math.round).join(",") + (duoi ? " (dưới bàn phím)" : ""));
}
function bay(cao) {
  const c = canhNay(); if (!c) return; if (!cua) dung(c); else if (!c.isEqual_(cua.windowScene())) cua.setWindowScene_(c);
  thoiNhuong(); dat(cao); thu("canh phím", () => canhCham(true)); const V = cls("UIView"); cua.setUserInteractionEnabled_(true); if (cua.isHidden()) cua.setAlpha_(0); cua.setHidden_(false); hien = true;
  V.beginAnimations_context_(null, null); V.setAnimationDuration_(0.12); cua.setAlpha_(1); V.commitAnimations();
  if (!daGhi) { daGhi = true; thu("cấp cửa sổ", () => { const b = dieuKhien(); log("0xKeys: cửa sổ bàn phím cấp " + (coHam(b, "hostingWindow") && b.hostingWindow() ? b.hostingWindow().windowLevel() : "không rõ") + ", thanh cấp " + cua.windowLevel()); }); }
}
function giau(ngay) {                                         // mờ nhanh rồi mất; từ lúc này không nhận chạm nữa
  choOn = 0; if (!cua || !hien) { hien = false; return; } hien = false; thu("canh phím", () => canhCham(false)); cua.setUserInteractionEnabled_(false); if (ngay) { cua.setHidden_(true); return; }
  const V = cls("UIView"); V.beginAnimations_context_(null, null); V.setAnimationDuration_(0.1); cua.setAlpha_(0); V.commitAnimations(); after(0.12, () => { if (!hien) cua.setHidden_(true); });
}

// ---------------- nhường chỗ cho chữ phóng to và bảng chọn dấu ----------------
// Bấm phím ở hàng trên thì iOS vẽ chữ phóng to và bảng dấu (ì í ỉ ĩ ị) lên đúng chỗ thanh này, mà cửa sổ của thanh nằm trên bàn phím nên che mất.
// Một bộ nghe chạm chỉ nhìn chứ không bao giờ nhận cú chạm, nên phím vẫn gõ như thường. Chạm hàng đầu: khoét một ô ngay trên phím đó. Giữ lâu ở hai hàng đầu: cả thanh mờ đi tới khi nhả.
let canh = null, lo = null, loTrai = null, loPhai = null, soNgon = 0, lanCham = 0, nhuong = false, dangKhoet = false;
const Canh = newClass("OxKeysWatch", "UIGestureRecognizer", {
  "touchesBegan:withEvent:": ["v32@0:8@16@24", (self, orig, cac) => { thu("chạm phím", () => { soNgon += Number(cac.count()); cham(self, cac.anyObject()); }); }],
  "touchesEnded:withEvent:": ["v32@0:8@16@24", (self, orig, cac) => { thu("nhả phím", () => nha(self, cac)); }],
  "touchesCancelled:withEvent:": ["v32@0:8@16@24", (self, orig, cac) => { thu("nhả phím", () => nha(self, cac)); }],
  "canPreventGestureRecognizer:": ["B24@0:8@16", () => false], "canBePreventedByGestureRecognizer:": ["B24@0:8@16", () => false],
});
function canhCham(bat) {                                      // chỉ nghe lúc thanh đang đè lên hàng gợi ý
  const can = bat && deHang; soNgon = 0;
  if (can && !canh) {
    canh = Canh.alloc().init(); canh.setCancelsTouchesInView_(false); canh.setDelaysTouchesBegan_(false); canh.setDelaysTouchesEnded_(false);
    cls("_UISystemGestureManager").sharedInstance().addGestureRecognizer_toDisplayWithIdentity_(canh, manChinh().displayIdentity());
  }
  if (canh) canh.setEnabled_(!!can);
}
function khoet(giua) {                                        // khung nhìn của thanh còn hai mảnh trái phải, giữa là ô trống rộng hơn phím một chút
  const [, , w, h] = thanh.bounds(), V = cls("UIView"), a = Math.max(0, Math.min(w - 66, giua - 33));
  if (!lo) { lo = V.alloc().init(); loTrai = V.alloc().init(); loPhai = V.alloc().init(); for (const v of [loTrai, loPhai]) { v.setBackgroundColor_(mau("000000")); lo.addSubview_(v); } }
  lo.setFrame_([0, 0, w, h]); loTrai.setFrame_([0, 0, a, h]); loPhai.setFrame_([a + 66, 0, w - a - 66, h]); thanh.setMaskView_(lo); dangKhoet = true;
}
function thoiNhuong() { lanCham++; if (dangKhoet) { thanh.setMaskView_(null); dangKhoet = false; } nhuong = false; }
function mo(a, giay) { const V = cls("UIView"); V.beginAnimations_context_(null, null); V.setAnimationDuration_(giay); cua.setAlpha_(a); V.commitAnimations(); }
function cham(g, ngon) {
  if (!hien || !deHang || !ngon) return; const v = g.view(), [x, y] = v.convertPoint_toCoordinateSpace_(ngon.locationInView_(v), manChinh().fixedCoordinateSpace());
  const sau = (W >= 414 ? 295 : 285) - (H - y); if (sau < -3 || sau > 108) return;       // sau: cách đỉnh hàng phím đầu bao nhiêu; mỗi hàng 56 điểm
  const k = ++lanCham; if (sau <= 52 && !nhuong) { const buoc = (W - 7.1) / 10, i = Math.max(0, Math.min(9, Math.floor((x - 3.5) / buoc))); thu("khoét", () => khoet(25.2 + buoc * i)); }
  after(0.2, () => { if (k !== lanCham || !hien || !soNgon) return; nhuong = true; mo(0, 0.08); });
}
function nha(g, cac) {
  soNgon = Math.max(0, soNgon - Number(cac.count())); if (soNgon) return; g.setState_(5); const k = ++lanCham;       // 5: bỏ cú chạm này, chờ cú sau
  after(0.1, () => { if (k !== lanCham || !hien) return; const daMo = nhuong; thoiNhuong(); if (daMo) mo(1, 0.12); });
}

// ---------------- ẩn bàn phím ----------------
// Chưa biết iOS 27 nghe cách nào: thử lần lượt, cách nào được thì ghi vào log và lần sau dùng luôn.
const CACH = [
  ["phím bật tắt bàn phím (0x1AE)", () => { phim(0x1AE, true, 12); after(0.05, () => thu("nhả phím", () => phim(0x1AE, false, 12))); }],
  ["phím Eject (0xB8)", () => { phim(0xB8, true, 12); after(0.05, () => thu("nhả phím", () => phim(0xB8, false, 12))); }],
  ["mượn tiêu điểm", () => muon()],
];
let trung = -1, dangAn = false, cuaMuon = null, oMuon = null;
function muon() {                                             // một ô gõ vô hình không có bàn phím nhận tiêu điểm rồi trả lại ngay
  const c = canhNay(), cu = may().keyWindow(); if (!c) return;
  if (!cuaMuon) { cuaMuon = cls("UIWindow").alloc().initWithWindowScene_(c); cuaMuon.setFrame_([0, 0, 1, 1]); cuaMuon.setAlpha_(0.02); oMuon = cls("UITextField").alloc().initWithFrame_([0, 0, 1, 1]); oMuon.setInputView_(cls("UIView").alloc().initWithFrame_([0, 0, 1, 1])); cuaMuon.addSubview_(oMuon); }
  const tra = () => { oMuon.resignFirstResponder(); cuaMuon.setHidden_(true); if (cu) cu.makeKeyWindow(); };
  cuaMuon.setHidden_(false); cuaMuon.makeKeyWindow(); oMuon.becomeFirstResponder(); after(0.35, () => thu("trả tiêu điểm", tra));
}
function anPhim() {
  if (dangAn) return; dangAn = true; const thuTu = trung >= 0 ? [trung] : CACH.map((_, i) => i);
  const buoc = k => {
    if (k >= thuTu.length) { dangAn = false; trung = -1; log("0xKeys: chưa cách nào ẩn được bàn phím"); return; }
    const i = thuTu[k]; thu(CACH[i][0], CACH[i][1]);
    after(0.9, () => { if (thu("ngó bàn phím", () => { moiHoi(); return trongPhim(H - 130); }, true)) { log("0xKeys: không ẩn được bằng " + CACH[i][0]); buoc(k + 1); } else { dangAn = false; trung = i; log("0xKeys: ẨN ĐƯỢC bằng " + CACH[i][0]); } });
  };
  buoc(0);
}

// ---------------- dịch ----------------
// Chép đoạn đang bôi đen (không bôi thì cả ô), đọc ra, rồi mở bảng dịch có sẵn của iOS. Bảng đó không mở được thì báo ngay trên màn hình và hỏi có dùng Google không.
// Chữ chỉ được gửi tới Google khi người dùng chọn Google trong cài đặt, hoặc bấm nút Dùng Google ở lần đó.
const clip = () => cls("UIPasteboard").generalPasteboard(); let hang = null, dangDich = false, lanDich = 0;
function docNen(ai, lenh, gi, xong, han) {                   // đọc clipboard hay mạng đều có thể lâu: làm ở hàng đợi, ở đây chỉ ngó
  if (!hang) { hang = cls("NSOperationQueue").alloc().init(); hang.setMaxConcurrentOperationCount_(2); }
  const op = cls("NSInvocationOperation").alloc().initWithTarget_selector_object_(ai, lenh, gi), het = Date.now() + han; hang.addOperation_(op);
  const ngoi = () => after(0.1, () => { if (!op.isFinished()) { if (Date.now() < het) ngoi(); else xong(null); return; } let kq = null; try { kq = op.result(); } catch (e) { log("0xKeys: đọc: " + e); } xong(kq); }); ngoi();
}
function layChu(xong) {
  const n = clip().changeCount(), doc = () => docNen(clip(), "string", null, v => xong(typeof v === "string" ? v.slice(0, 10000).trim() : ""), 20000);
  const cho = (het, khong) => after(0.08, () => { if (clip().changeCount() !== n) doc(); else if (Date.now() < het) cho(het, khong); else khong(); });
  toHop(CMD, 0x06); cho(Date.now() + 700, () => { toHop(CMD, 0x04); toHop(CMD, 0x06); cho(Date.now() + 1200, () => xong("")); });
}
function dich() {
  if (dangDich) return; dongDich(); dangDich = true; const k = ++lanDich;
  layChu(chu => {
    dangDich = false; if (k !== lanDich || !bat) return; if (!chu) { moThe({ loi: "Chưa có chữ để dịch. Gõ hoặc bôi đen một đoạn rồi bấm lại." }); return; }
    if (/^Google/.test(String(pref("nguonDich") || ""))) { dichGoogle(chu); return; }
    try { moIos(chu); } catch (e) { hongIos(chu, String(e && e.message || e)); }
  });
}
function hongIos(chu, vi) { log("0xKeys: bảng dịch của iOS: " + vi); dongIos(); moThe({ goc: chu, loi: "Bảng dịch của iOS không mở được (" + vi + ").\n\nDùng Google Dịch thì được, nhưng đoạn chữ này sẽ được gửi tới Google.", google: true }); }

let cuaIos = null, gocIos = null, canhIos = null;
function moIos(chu) {
  const b = cls("NSBundle").bundleWithPath_("/System/Library/PrivateFrameworks/TranslationUIServices.framework"); if (b && !b.isLoaded()) b.load();
  const L = cls("LTUITranslationViewController"); if (!L) throw new Error("máy không có"); if (coHam(L, "isAvailable") && !L.call("isAvailable")) throw new Error("iOS báo chưa dùng được");
  const c = canhNay(); if (!c) throw new Error("chưa có chỗ hiện"); const trong = cls("UIColor").clearColor();
  if (!cuaIos) { cuaIos = Cua.alloc().initWithWindowScene_(c); cuaIos.setWindowLevel_(1101); cuaIos.setBackgroundColor_(trong); } else if (!c.isEqual_(cuaIos.windowScene())) cuaIos.setWindowScene_(c);
  gocIos = cls("UIViewController").alloc().init(); gocIos.view().setBackgroundColor_(trong); cuaIos.setFrame_([0, 0, W, H]); cuaIos.setRootViewController_(gocIos); cuaIos.setHidden_(false);
  const v = L.alloc().init(); v.setText_(cls("NSAttributedString").alloc().initWithString_(chu)); if (coHam(v, "setIsSourceEditable:")) v.call("setIsSourceEditable:", false);
  gocIos.presentViewController_animated_completion_(v, true, null); log("0xKeys: mở bảng dịch của iOS");
  let thay = false; const het = Date.now() + 2500;
  canhIos = every(0.3, () => {                                // bảng đóng thì dọn cửa sổ trong suốt đi, kẻo nó chặn chạm
    const co = thu("bảng dịch", () => !!gocIos.presentedViewController(), false); if (co) { thay = true; return; }
    if (thay) dongIos(); else if (Date.now() > het) hongIos(chu, "không hiện ra");
  });
}
function dongIos() {
  if (canhIos) canhIos(); canhIos = null; if (!cuaIos || !gocIos) return; const g = gocIos; gocIos = null;
  thu("đóng bảng dịch", () => { if (g.presentedViewController()) g.dismissViewControllerAnimated_completion_(false, null); }); cuaIos.setHidden_(true); thu("đóng bảng dịch", () => cuaIos.setRootViewController_(null));
}

// Bảng riêng: bản gốc nhỏ ở trên, bản dịch to ở dưới, hai nút. Cửa sổ không nhận bàn phím nên đoạn đang bôi đen trong app vẫn còn nguyên để thay.
let cuaThe = null, the = null, nenThe = null, tenThe = null, gocThe = null, chuThe = null, nutChinh = null, nutPhu = null, dongX = null, E = null;
function dungThe(c) {
  const N = (ten, viec) => { const b = cls("UIButton").buttonWithType_(1); b.addTarget_action_forControlEvents_(thanh, viec, 64); b.titleLabel().setFont_(cls("UIFont").systemFontOfSize_weight_(16, 0.3)); b.layer().setCornerRadius_(14); if (ten) b.setTitle_forState_(ten, 0); return b; }, L = () => cls("UILabel").alloc().init();
  cuaThe = Cua.alloc().initWithWindowScene_(c); cuaThe.setWindowLevel_(1101); cuaThe.setBackgroundColor_(cls("UIColor").clearColor()); nenThe = cls("UIView").alloc().initWithFrame_([0, 0, W, H]); nenThe.setBackgroundColor_(mau("000000", 0.35)); cuaThe.addSubview_(nenThe);
  nenThe.addGestureRecognizer_(cls("UITapGestureRecognizer").alloc().initWithTarget_action_(thanh, "ok_dongthe:"));
  the = cls("UIView").alloc().init(); the.setClipsToBounds_(true); the.layer().setCornerRadius_(28); cuaThe.addSubview_(the);
  tenThe = L(); tenThe.setFont_(cls("UIFont").systemFontOfSize_weight_(17, 0.3)); gocThe = L(); gocThe.setNumberOfLines_(2); gocThe.setFont_(cls("UIFont").systemFontOfSize_(14));
  chuThe = cls("UITextView").alloc().init(); chuThe.setEditable_(false); chuThe.setSelectable_(false); chuThe.setBackgroundColor_(cls("UIColor").clearColor()); chuThe.setFont_(cls("UIFont").systemFontOfSize_(19));
  nutChinh = N(null, "ok_chinh:"); nutPhu = N(null, "ok_phu:"); dongX = N(null, "ok_dongthe:"); const x = hinh(["xmark"]); if (x) dongX.setImage_forState_(x, 0); dongX.setAccessibilityLabel_("Đóng"); for (const v of [tenThe, gocThe, chuThe, nutChinh, nutPhu, dongX]) the.addSubview_(v);
}
function moThe(e) {                                           // e: { ten, goc, kq } hoặc { loi, google } hoặc { cho: true }
  const c = canhNay(); if (!c || !thanh) return; if (!cuaThe) dungThe(c); else if (!c.isEqual_(cuaThe.windowScene())) cuaThe.setWindowScene_(c); E = e;
  const toi = Number(manChinh().traitCollection().userInterfaceStyle()) !== 1, w = W - 20, t = w - 36, chu = mau(toi ? "FFFFFF" : "111114"), phu = mau(toi ? "AEAEB6" : "5A5A62"), co = !!e.goc;
  the.setBackgroundColor_(mau(toi ? "232326" : "FFFFFF")); tenThe.setTextColor_(chu); tenThe.setText_(e.ten || "Dịch"); gocThe.setTextColor_(phu); gocThe.setText_(e.goc ? e.goc.slice(0, 300).replace(/\s+/g, " ") : ""); chuThe.setTextColor_(e.loi || e.cho ? phu : chu); chuThe.setText_(e.loi || (e.cho ? "Đang dịch..." : e.kq));
  const hg = co ? Math.ceil(gocThe.sizeThatFits_([t, 60])[1]) : 0, hc = Math.min(Math.round(H * 0.36), Math.ceil(chuThe.sizeThatFits_([t + 10, 100000])[1])), y1 = 56 + hg + (co ? 6 : 0), y2 = y1 + hc + 10, chinh = e.kq ? "Sao chép" : e.google ? "Dùng Google" : "", nho = e.kq ? "Thay vào ô" : "", h = y2 + (chinh ? 48 + 18 : 10);
  tenThe.setFrame_([18, 14, t - 44, 30]); dongX.setFrame_([w - 50, 12, 36, 36]); dongX.setTintColor_(phu); gocThe.setFrame_([18, 52, t, hg]); chuThe.setFrame_([13, y1, t + 10, hc]); chuThe.setContentOffset_animated_([0, 0], false);
  nutChinh.setHidden_(!chinh); nutPhu.setHidden_(!nho); const nua = (t - 10) / 2; nutPhu.setFrame_([18, y2, nua, 48]); nutChinh.setFrame_(nho ? [28 + nua, y2, nua, 48] : [18, y2, t, 48]);
  for (const [b, ten, nen, mauChu] of [[nutChinh, chinh, toi ? "FFFFFF" : "17171A", toi ? "111111" : "FFFFFF"], [nutPhu, nho, toi ? "3A3A40" : "E8E8EE", toi ? "FFFFFF" : "111114"]]) { b.setTitle_forState_(ten, 0); b.setBackgroundColor_(mau(nen)); b.setTitleColor_forState_(mau(mauChu), 0); }
  nenThe.setFrame_([0, 0, W, H]); cuaThe.setFrame_([0, 0, W, H]); the.setFrame_([10, H - h - 24, w, h]); cuaThe.setHidden_(false);
}
function dongThe() { E = null; if (cuaThe) cuaThe.setHidden_(true); }
function dongDich() { lanDich++; dangDich = false; dongThe(); dongIos(); }
function bamThe(chinh) {
  const e = E; if (!e) return; rung(); if (!e.kq) { if (chinh && e.google) dichGoogle(e.goc); return; }
  clip().setString_(e.kq); dongDich(); if (!chinh) after(0.15, () => toHop(CMD, 0x19));
}

// Google: đường dịch không chính thức mà nhiều công cụ dùng chung, có thể bị chặn bất cứ lúc nào.
const TIENG = [[/Anh/, "en", "Anh"], [/Trung/, "zh-CN", "Trung"], [/Hàn/, "ko", "Hàn"], [/Nhật/, "ja", "Nhật"], [/Thái/, "th", "Thái"]], tenTieng = m => m === "vi" ? "Việt" : (TIENG.find(x => x[1].slice(0, 2) === String(m).slice(0, 2)) || [0, 0, m])[2];
const coDau = s => /[ăâđêôơưàáãèéìíĩòóõùúũýạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(s.normalize("NFC"));
function goi(manh, sang, xong) {                              // dịch từng mảnh, nối lại; mảnh nào hỏng thì hỏng cả
  let i = 0, nhan = "", tu = ""; const tiep = () => {
    if (i >= manh.length) { xong(nhan.trim(), tu); return; }
    docNen(cls("NSData"), "dataWithContentsOfURL:", cls("NSURL").URLWithString_("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t&tl=" + sang + "&q=" + encodeURIComponent(manh[i])), d => {
      try { const j = JSON.parse(String(cls("NSString").alloc().initWithData_encoding_(d, 4))); nhan += j[0].map(x => x && x[0] || "").join(""); tu = tu || String(j[2] || ""); } catch (e) { log("0xKeys: Google: " + (d ? "trả lời lạ" : "không trả lời")); xong(null); return; }
      i++; tiep();
    }, 15000);
  }; tiep();
}
function dichGoogle(chu) {
  const k = ++lanDich, goc = chu.slice(0, 6000), manh = goc.match(/[\s\S]{1,900}(?=\s|$)|[\s\S]{1,900}/gu) || [], muon = (TIENG.find(x => x[0].test(String(pref("dichSang") || ""))) || TIENG[0])[1];
  const xong = sang => (kq, tu) => {
    if (k !== lanDich || !bat) return; if (kq === null) { moThe({ goc, loi: "Google không trả lời. Kiểm tra mạng rồi thử lại." }); return; }
    if (sang === "vi" && tu === "vi") { goi(manh, muon, xong(muon)); return; }                       // tiếng Việt gõ không dấu
    moThe({ ten: "Google Dịch: " + tenTieng(tu) + " sang " + tenTieng(sang), goc, kq });
  };
  moThe({ ten: "Google Dịch", goc, cho: true }); const sang = coDau(goc) ? muon : "vi"; goi(manh, sang, xong(sang));
}

// ---------------- canh bàn phím ----------------
// Chạm vào cửa sổ của SpringBoard thì cửa sổ đó giành bàn phím của app. Riêng thanh này thì không cho giành.
const cuaTa = w => !!w && [cua, cuaThe, cuaIos].some(c => !!c && thu("cửa sổ", () => !!w.isEqual_(c), false));
hook("SBKeyboardFocusCoordinator", "shouldAllowInteractionTrackingKeyboardFocusUpdateForWindow:", (self, orig, w) => cuaTa(w) ? false : orig());
hook("SpringBoard", "_systemShellAllowsInteractionTrackingKeyboardFocusUpdateForWindow:", (self, orig, w) => cuaTa(w) ? false : orig());

// Ba thứ làm thanh phải biến mất ngay: bàn phím đóng, rời app, và có gì phủ lên (trung tâm điều khiển, trung tâm thông báo).
// iOS báo cả ba đúng lúc bắt đầu. Riêng vùng bàn phím thì sau khi đóng chừng một giây iOS vẫn trả lời như còn mở, nên vừa nghe tin là chặn hiện lại một lúc.
const coHam = (o, s) => !!o && !!o.call("respondsToSelector:", s), co1 = (o, ...ten) => ten.some(t => coHam(o, t) && !!o.call(t));
let chanPhim = 0, chanRoi = 0, cheDo = 0, ngheDuoc = false, soTin = 0, boChe = null, cheCu = "";
const tin = s => { if (soTin < 40) { soTin++; log("0xKeys: " + s); } };
function biChe() {                                            // tên thứ đang phủ lên app, "" là không có gì
  if (!boChe) {
    const c = canhNay(), chung = (ten, ...cach) => { const k = cls(ten); for (const s of cach) if (coHam(k, s)) return k.call(s); return null; };
    boChe = [["trung tâm điều khiển", coHam(c, "controlCenterController") ? c.controlCenterController() : chung("SBControlCenterController", "sharedInstance")], ["trung tâm thông báo", chung("SBCoverSheetPresentationManager", "sharedInstanceForMainDisplay", "sharedInstance")], ["trình chuyển app", coHam(c, "switcherController") ? c.switcherController() : null]];
  }
  const ten = co1(boChe[0][1], "isVisible", "isPresented") ? boChe[0][0] : co1(boChe[1][1], "isVisible", "isPresented") ? boChe[1][0] : cheDo === 2 && co1(boChe[2][1], "isAnySwitcherVisible") ? boChe[2][0] : "";
  if (ten !== cheCu) { cheCu = ten; if (ten) tin("bị che: " + ten); } return ten;
}
function roi(vi, cho) { chanRoi = Date.now() + cho; dongDich(); if (hien) { tin("ẩn vì " + vi); giau(); } if (nhip) datNhip(0.12); }

hook("_UIKeyboardArbiterClientInputDestination", "_didHandleKeyboardClientChange:shouldConsiderSnapshottingKeyboard:isLocalEvent:", (self, orig, tt) => {
  const kq = orig();
  if (bat && tt) thu("tin bàn phím", () => {
    const mo = !!tt.keyboardOnScreen(), f = tt.keyboardPosition() || []; if (!ngheDuoc) { ngheDuoc = true; log("0xKeys: nghe được tin bàn phím"); } tin("bàn phím " + (mo ? "mở " : "đóng ") + Array.from(f).map(Math.round).join(","));
    if (mo) { chanPhim = 0; datNhip(0.12); } else { chanPhim = Date.now() + 1500; tamAn = false; if (hien) giau(); }
  });
  return kq;
});
hook("SBControlCenterController", "_willPresent", (self, orig) => { if (bat) thu("trung tâm điều khiển", () => roi("trung tâm điều khiển", 800)); orig(); });
hook("SBCoverSheetPresentationManager", "_prepareForPresentationTransitionForUserGesture:", (self, orig) => { if (bat) thu("trung tâm thông báo", () => roi("trung tâm thông báo", 800)); orig(); });
const denDau = nc => { const t = nc && nc.toLayoutState(); return coHam(t, "unlockedEnvironmentMode") ? Number(t.unlockedEnvironmentMode()) : 0; };       // 1: màn hình chính, 2: trình chuyển app, 3: app
hook("SBFluidSwitcherViewController", "layoutStateTransitionCoordinator:transitionDidBeginWithTransitionContext:", (self, orig, dp, nc) => { orig(); if (bat) thu("rời app", () => { cheDo = denDau(nc); roi("rời app (" + cheDo + ")", 1500); }); });
hook("SBFluidSwitcherViewController", "layoutStateTransitionCoordinator:transitionDidEndWithTransitionContext:", (self, orig, dp, nc) => { orig(); if (bat) thu("rời app", () => { cheDo = denDau(nc); if (cheDo === 3) chanRoi = Math.min(chanRoi, Date.now() + 150); }); });

let dungNgo = null, nhip = 0, loiLien = 0;
function datNhip(s) { if (s === nhip) return; nhip = s; if (dungNgo) dungNgo(); dungNgo = s ? every(s, ngo) : null; }
function ngo() {                                              // tin của iOS lo phần nhanh, đồng hồ chỉ đặt chỗ và đề phòng sót tin: nghe được tin rồi thì ngó thưa hẳn
  if (!bat) return;
  try {
    moiHoi(); const co = huong() === 1 && trongPhim(H - 130); loiLien = 0;
    if (!co) { if (hien) giau(); tamAn = false; caoCu = 0; choOn = 0; datNhip(ngheDuoc ? 1.2 : 0.35); return; }
    if (tamAn) { datNhip(0.35); return; }
    if (!hien) {
      if (khoa()) { datNhip(1); return; } const nay = Date.now(); datNhip(biChe() ? 0.25 : 0.12); if (nay < chanPhim || nay < chanRoi || cheCu) { choOn = 0; return; }
      const cao = caoPhim(); if (cao !== choOn) { choOn = cao; return; } caoCu = cao; bay(cao); return;       // đứng yên hai lần ngó mới đặt: bàn phím còn đang trượt lên
    }
    datNhip(ngheDuoc ? 0.3 : 0.12); if (++lan % (ngheDuoc ? 1 : 3)) return;
    if (biChe()) { tin("ẩn vì " + cheCu); giau(); return; }
    if (!conNguyen(caoCu)) { const cao = caoPhim(); if (cao && cao !== caoCu) { caoCu = cao; dat(cao); } }
  } catch (e) { if (++loiLien === 1 || loiLien === 20) log("0xKeys: canh bàn phím: " + e); if (loiLien > 20) { log("0xKeys: dừng canh, gửi log để sửa"); giau(true); datNhip(0); } }
}

after(1.5, () => {
  if (!thu("màn hình", () => { doKich(); return W > 0 && H > 0; }, false)) return; if (bat) datNhip(0.35);
});
onPrefs(() => { if (hien) thu("đặt lại", () => { thoiNhuong(); dat(caoCu); canhCham(true); cua.setAlpha_(1); }); });
onSwitch(on => { bat = !!on; if (on) { loiLien = 0; chanPhim = chanRoi = cheDo = 0; if (W) datNhip(0.35); } else { datNhip(0); giau(true); dongDich(); nhaHet(); } });
log("0xKeys 0.6: đã chạy");
