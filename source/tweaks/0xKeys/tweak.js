// 0xKeys 0.9 - thanh nút trên bàn phím: sao chép, dán, trở lại, làm lại, ẩn bàn phím, chọn tất cả. GPLv3.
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
];
let cua = null, thanh = null, nut = [], hien = false, tamAn = false, lan = 0, choOn = 0, daGhi = false, deHang = false, khungNghi = [0, 0, 0, 0], giuDen = 0, lanGiau = 0;
const rung = () => { if (pref("rung")) try { cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(0).impactOccurred(); } catch (e) { } };
const hinh = ten => { for (const t of ten) { const h = cls("UIImage").systemImageNamed_withConfiguration_(t, cls("UIImageSymbolConfiguration").configurationWithPointSize_weight_(19, 4)); if (h) return h; } return null; };
const bam = fn => ["v24@0:8@16", (self, orig, x) => { thu("bấm", () => fn(x)); }];
const Thanh = newClass("OxKeysBar", "UIView", {
  "ok_bam:": bam(b => { const n = NUT[Number(b.tag())]; if (!n) return; rung(); log("0xKeys: " + n[0]); n[2](); }),
  "ok_giu:": bam(g => { if (Number(g.state()) !== 1) return; const n = NUT[Number(g.view().tag())]; if (!n || !n[3]) return; rung(); log("0xKeys: giữ " + n[0]); n[3](); }),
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
  khungNghi = khung; cua.setFrame_(khung); thanh.setFrame_([0, 0, w, h]); thanh.setBackgroundColor_(duoi ? cls("UIColor").clearColor() : mau(toi ? "313131" : "D5D7DD")); thanh.layer().setCornerRadius_(duoi ? 0 : 26); thanh.layer().setMaskedCorners_(3); deHang = !duoi;
  const o = w / nut.length, c = mau(toi ? "FFFFFF" : "1C1C1E"); nut.forEach((b, i) => { b.setFrame_([o * i, 0, o, h]); b.setTintColor_(c); });
  log("0xKeys: bàn phím cao " + cao + ", màn hình " + W + "x" + H + ", thanh ở " + khung.map(Math.round).join(",") + (duoi ? " (dưới bàn phím)" : ""));
}
// Chuyển động theo đúng nhịp của bàn phím: iOS cho biết kéo dài bao lâu và kiểu nhịp nào (7 là nhịp riêng của bàn phím).
function cung(giay, nhipDieu, viec) { const V = cls("UIView"); V.beginAnimations_context_(null, null); V.setAnimationBeginsFromCurrentState_(true); V.setAnimationDuration_(giay); V.setAnimationCurve_(nhipDieu); viec(); V.commitAnimations(); }
function bay(cao, truot) {                                    // truot: [giây, nhịp] = trượt từ đáy lên cùng bàn phím; không có thì hiện mờ dần tại chỗ
  const c = canhNay(); if (!c) return; if (!cua) dung(c); else if (!c.isEqual_(cua.windowScene())) cua.setWindowScene_(c);
  const [x, y, w, h] = cua.frame(), dangXuong = truot && !cua.isHidden(); thoiNhuong(); dat(cao); thu("canh phím", () => canhCham(true)); cua.setUserInteractionEnabled_(true); hien = true;
  if (truot) { const k = khungNghi; cua.setFrame_(dangXuong ? [x, y, w, h] : [k[0], k[1] + cao, k[2], k[3]]); cua.setAlpha_(1); cua.setHidden_(false); cung(truot[0], truot[1], () => cua.setFrame_(k)); }
  else { if (cua.isHidden()) cua.setAlpha_(0); cua.setHidden_(false); cung(0.12, 0, () => cua.setAlpha_(1)); }
  if (!daGhi) { daGhi = true; thu("cấp cửa sổ", () => { const b = dieuKhien(); log("0xKeys: cửa sổ bàn phím cấp " + (coHam(b, "hostingWindow") && b.hostingWindow() ? b.hostingWindow().windowLevel() : "không rõ") + ", thanh cấp " + cua.windowLevel()); }); }
}
function giau(ngay, truot) {                                  // truot: trượt xuống cùng bàn phím; không có thì mờ nhanh. Từ lúc này không nhận chạm nữa
  choOn = 0; giuDen = 0; if (!cua || !hien) { hien = false; return; } hien = false; thu("canh phím", () => canhCham(false)); cua.setUserInteractionEnabled_(false); if (ngay) { cua.setHidden_(true); return; }
  const k = khungNghi, l = ++lanGiau; if (truot) cung(truot[0], truot[1], () => cua.setFrame_([k[0], k[1] + (caoCu || 346), k[2], k[3]])); else cung(0.08, 0, () => cua.setAlpha_(0));
  after((truot ? truot[0] : 0.08) + 0.03, () => { if (!hien && l === lanGiau) cua.setHidden_(true); });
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
  if (dangAn) return; dangAn = true; chanPhim = Date.now() + 1100; after(0.02, () => { if (hien) giau(false, [0.25, 7]); });       // xuống cùng lúc với bàn phím, khỏi chờ iOS báo lại
  const thuTu = trung >= 0 ? [trung] : CACH.map((_, i) => i);
  const buoc = k => {
    if (k >= thuTu.length) { dangAn = false; trung = -1; chanPhim = 0; log("0xKeys: chưa cách nào ẩn được bàn phím"); return; }
    const i = thuTu[k]; thu(CACH[i][0], CACH[i][1]);
    after(0.9, () => { if (thu("ngó bàn phím", () => { moiHoi(); return trongPhim(H - 130); }, true)) { log("0xKeys: không ẩn được bằng " + CACH[i][0]); buoc(k + 1); } else { dangAn = false; trung = i; log("0xKeys: ẨN ĐƯỢC bằng " + CACH[i][0]); } });
  };
  buoc(0);
}

// ---------------- canh bàn phím ----------------
// Chạm vào cửa sổ của SpringBoard thì cửa sổ đó giành bàn phím của app. Riêng thanh này thì không cho giành.
const cuaTa = w => !!cua && !!w && thu("cửa sổ", () => !!w.isEqual_(cua), false);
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
function roi(vi, cho) { chanRoi = Date.now() + cho; if (hien) { tin("ẩn vì " + vi); giau(); } if (nhip) datNhip(0.12); }

// Bàn phím sắp lên hay xuống: trượt cùng nó. Hai nguồn tin, nguồn nào tới trước thì theo nguồn đó.
//   thông báo UIKeyboardWill... của UIKit: SpringBoard nhận cho bàn phím của mọi app, có sẵn thời gian và nhịp
//   bộ điều phối bàn phím (arbiter): chỉ có vị trí
const daNghe = new Set();
function tinPhim(nguon, mo, cao, giay, nhipDieu) {
  if (!bat || !W) return; if (!daNghe.has(nguon)) { daNghe.add(nguon); ngheDuoc = true; log("0xKeys: nghe được tin bàn phím từ " + nguon); }
  const truot = [giay >= 0.05 && giay < 1 ? giay : 0.25, nhipDieu >= 0 && nhipDieu <= 7 ? nhipDieu : 7];
  if (!mo) { if (hien) tin("xuống theo " + nguon + ", " + truot.join(" ")); chanPhim = Date.now() + 1200; tamAn = false; giau(false, truot); datNhip(0.12); return; }
  chanPhim = 0; datNhip(0.12); if (tamAn || huong() !== 1 || cao < 200 || cao > H * 0.6) return;
  if (hien) { if (Math.abs(cao - caoCu) > 1.5 && Date.now() > giuDen) { giuDen = Date.now() + 500; const t = cua.frame(); caoCu = cao; dat(cao); cua.setFrame_(t); cung(truot[0], truot[1], () => cua.setFrame_(khungNghi)); } return; }
  if (Date.now() < chanRoi || khoa() || biChe()) return; tin("lên theo " + nguon + ", cao " + cao + ", " + truot.join(" ")); giuDen = Date.now() + 700; caoCu = cao; bay(cao, truot);
}
const trongTin = (tb, k) => { const v = tb.call("valueForKeyPath:", "userInfo." + k); return v === null || v === undefined || typeof v === "number" || Array.isArray(v) ? v : coHam(v, "CGRectValue") ? v.CGRectValue() : coHam(v, "doubleValue") ? v.doubleValue() : null; };
function tuThongBao(tb, kieu) {                               // kieu: 1 sắp hiện, -1 sắp ẩn, 0 đổi khung
  const f = trongTin(tb, "UIKeyboardFrameEndUserInfoKey"); if (!Array.isArray(f) && kieu >= 0) return; const day = f ? f[1] : H, cao = f ? Math.round(Math.min(f[3], H - f[1])) : 0, mo = kieu < 0 ? false : day < H - 100 && f[3] > 100;
  if (kieu === 1 && !mo) return; tinPhim("thông báo", mo, cao, Number(trongTin(tb, "UIKeyboardAnimationDurationUserInfoKey")), Number(trongTin(tb, "UIKeyboardAnimationCurveUserInfoKey")));
}
const Nghe = newClass("OxKeysListener", "NSObject", { "ok_len:": bam(tb => tuThongBao(tb, 1)), "ok_xuong:": bam(tb => tuThongBao(tb, -1)), "ok_doi:": bam(tb => tuThongBao(tb, 0)) }), tai = Nghe.alloc().init();
thu("nghe thông báo", () => { const tt = cls("NSNotificationCenter").defaultCenter(); for (const [h, t] of [["ok_doi:", "UIKeyboardWillChangeFrameNotification"], ["ok_len:", "UIKeyboardWillShowNotification"], ["ok_xuong:", "UIKeyboardWillHideNotification"]]) tt.addObserver_selector_name_object_(tai, h, t, null); });
hook("_UIKeyboardArbiterClientInputDestination", "_didHandleKeyboardClientChange:shouldConsiderSnapshottingKeyboard:isLocalEvent:", (self, orig, tt) => {
  const kq = orig(); if (bat && tt) thu("tin bàn phím", () => { const f = tt.keyboardPosition() || [0, 0, 0, 0]; if (!tt.isFloating()) tinPhim("bộ điều phối", !!tt.keyboardOnScreen(), Math.round(f[3]), 0, 7); }); return kq;
});
// Không nghe được gì thì ghi lại tên các hàm liên quan, để bản sau tìm đường khác.
after(25, () => { if (bat && !daNghe.size && daGhi) for (const t of ["SBInputUISceneController", "_UIRemoteKeyboards", "SBKeyboardFocusCoordinator"]) thu("dò " + t, () => { const k = cls(t); log("0xKeys: chưa nghe được tin. " + t + ": " + (k ? String(k._shortMethodDescription()).split("\n").filter(d => /keyboard|visib|height|frame|settings/i.test(d)).map(d => d.trim().split(";")[0]).join(" | ").slice(0, 1500) : "không có")); }); });
hook("SBControlCenterController", "_willPresent", (self, orig) => { if (bat) thu("trung tâm điều khiển", () => roi("trung tâm điều khiển", 800)); orig(); });
hook("SBCoverSheetPresentationManager", "_prepareForPresentationTransitionForUserGesture:", (self, orig) => { if (bat) thu("trung tâm thông báo", () => roi("trung tâm thông báo", 800)); orig(); });
const denDau = nc => { const t = nc && nc.toLayoutState(); return coHam(t, "unlockedEnvironmentMode") ? Number(t.unlockedEnvironmentMode()) : 0; };       // 1: màn hình chính, 2: trình chuyển app, 3: app
hook("SBFluidSwitcherViewController", "layoutStateTransitionCoordinator:transitionDidBeginWithTransitionContext:", (self, orig, dp, nc) => { orig(); if (bat) thu("rời app", () => { cheDo = denDau(nc); roi("rời app (" + cheDo + ")", 1500); }); });
hook("SBFluidSwitcherViewController", "layoutStateTransitionCoordinator:transitionDidEndWithTransitionContext:", (self, orig, dp, nc) => { orig(); if (bat) thu("rời app", () => { cheDo = denDau(nc); if (cheDo === 3) chanRoi = Math.min(chanRoi, Date.now() + 150); }); });

let dungNgo = null, nhip = 0, loiLien = 0;
function datNhip(s) { if (s === nhip) return; nhip = s; if (dungNgo) dungNgo(); dungNgo = s ? every(s, ngo) : null; }
function ngo() {                                              // tin của iOS lo phần nhanh, đồng hồ chỉ đặt chỗ và đề phòng sót tin: nghe được tin rồi thì ngó thưa hẳn
  if (!bat) return;
  if (Date.now() < giuDen) return;                            // đang trượt: để yên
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
onSwitch(on => { bat = !!on; if (on) { loiLien = 0; chanPhim = chanRoi = cheDo = 0; if (W) datNhip(0.35); } else { datNhip(0); giau(true); nhaHet(); } });
log("0xKeys 0.9: đã chạy");
