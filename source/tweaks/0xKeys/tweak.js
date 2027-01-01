// 0xKeys 0.2 - thanh nút trên bàn phím: sao chép, dán, trở lại, làm lại, ẩn bàn phím, chọn tất cả. GPLv3.
// Sống trong SpringBoard: một cửa sổ nhỏ nằm trên hàng gợi ý từ (máy tắt gợi ý thì nằm ở dải trống ngay trên hàng phím), bấm nút thì gửi phím tắt của bàn phím rời tới ô đang gõ.
// Cách gửi phím và hỏi vùng bàn phím học theo ClipLog, cách giữ bàn phím không đổi chủ khi chạm học theo MilkyWay (jinsb, 34306).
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
  ["Dán", ["arrow.up.doc", "doc.on.clipboard"], () => toHop(CMD, 0x19), () => post("com.34306.cliplog.toggle")],                    // nhấn giữ: mở 0xClip
  ["Trở lại", ["arrow.uturn.backward"], () => toHop(CMD, 0x1D), null],
  ["Làm lại", ["arrow.uturn.forward"], () => toHop(CMD, SHIFT, 0x1D), null],
  ["Ẩn bàn phím", ["keyboard.chevron.compact.down", "chevron.down"], () => anPhim(), null],
  ["Chọn tất cả", ["checklist", "text.badge.checkmark"], () => toHop(CMD, 0x04), null],
];
let cua = null, thanh = null, nut = [], hien = false, tamAn = false, lan = 0, coHinh = 0;
const rung = () => { if (pref("rung")) try { cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(0).impactOccurred(); } catch (e) { } };
const hinh = (ten, to) => { for (const t of ten) { const h = cls("UIImage").systemImageNamed_withConfiguration_(t, cls("UIImageSymbolConfiguration").configurationWithPointSize_weight_(to, 4)); if (h) return h; } return null; };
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
  nut = NUT.map(([ten, , , giu], i) => {
    const b = cls("UIButton").buttonWithType_(1); b.setTag_(i); b.setAccessibilityLabel_(ten); b.addTarget_action_forControlEvents_(thanh, "ok_bam:", 64); thanh.addSubview_(b);
    if (giu) { const g = cls("UILongPressGestureRecognizer").alloc().initWithTarget_action_(thanh, "ok_giu:"); g.setMinimumPressDuration_(0.4); b.addGestureRecognizer_(g); }
    return b;
  });
  const xuong = cls("UISwipeGestureRecognizer").alloc().initWithTarget_action_(thanh, "ok_an:"); xuong.setDirection_(8); thanh.addGestureRecognizer_(xuong);
}
// Ba kiểu chỗ. hang: đè lên hàng gợi ý từ. khe: máy tắt gợi ý thì trên hàng phím còn một dải trống chừng 25 điểm, biểu tượng nhỏ nằm gọn trong đó, vùng chạm
// nhô lên thêm 8 điểm cho dễ bấm. duoi: giữa quả địa cầu và micro. Số đo lấy từ ảnh chụp iOS 27, màn hình 440 điểm: bàn phím cao 320, đỉnh hàng phím đầu cách đáy 295.
// Cao hơn hẳn bàn phím có gợi ý là app gắn thêm thanh của nó lên trên: lấy chiều cao đã gặp lần trước.
function choDat(cao) {
  const to = W >= 414, chuan = to ? 346 : 336, lech = Number(pref("lech")) || 0, day = Math.min(56, Math.max(32, Number(pref("day")) || 44));
  if (/^Dưới/.test(String(pref("viTri") || ""))) return { kieu: "duoi", khung: [62, H - 74 - lech, W - 124, 38] };
  if (cao <= chuan - 13) return { kieu: "khe", khung: [0, H - Math.min(cao, to ? 295 : 285) - 33 - lech, W, 33] };
  if (cao <= chuan + 34) caoDung = cao; return { kieu: "hang", khung: [0, H - (cao > chuan + 34 ? caoDung || chuan : cao) - lech, W, day] };
}
function dat(cao) {
  const { kieu, khung } = choDat(cao), [, , w, h] = khung, k = String(pref("nen") || ""), toi = /^Tối/.test(k) || !/^Sáng/.test(k) && Number(manChinh().traitCollection().userInterfaceStyle()) !== 1;
  cua.setFrame_(khung); thanh.setFrame_([0, 0, w, h]); const de = kieu === "hang"; thanh.setBackgroundColor_(de ? mau(toi ? "2B2B2D" : "D5D7DD") : cls("UIColor").clearColor()); thanh.layer().setCornerRadius_(de ? 12 : 0);
  const o = w / nut.length, c = mau(toi ? "FFFFFF" : "1C1C1E"); nut.forEach((b, i) => { b.setFrame_([o * i, 0, o, h]); b.setTintColor_(c); b.setContentEdgeInsets_(kieu === "khe" ? [8, 0, 0, 0] : [0, 0, 0, 0]); });
  const coMoi = kieu === "khe" ? 16 : 19; if (coMoi !== coHinh) { coHinh = coMoi; nut.forEach((b, i) => { const a = hinh(NUT[i][1], coHinh); if (a) b.setImage_forState_(a, 0); else b.setTitle_forState_(NUT[i][0], 0); }); }
  log("0xKeys: bàn phím cao " + cao + ", màn hình " + W + "x" + H + ", thanh ở " + khung.map(Math.round).join(",") + " (" + kieu + ")");
}
function bay(cao) {
  const c = canhNay(); if (!c) return; if (!cua) dung(c); else if (!c.isEqual_(cua.windowScene())) cua.setWindowScene_(c);
  dat(cao); cua.setHidden_(false); hien = true;
}
function giau() { if (cua) cua.setHidden_(true); hien = false; }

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

// ---------------- canh bàn phím ----------------
// Chạm vào cửa sổ của SpringBoard thì cửa sổ đó giành bàn phím của app. Riêng thanh này thì không cho giành.
const cuaTa = w => !!cua && !!w && thu("cửa sổ", () => !!w.isEqual_(cua), false);
hook("SBKeyboardFocusCoordinator", "shouldAllowInteractionTrackingKeyboardFocusUpdateForWindow:", (self, orig, w) => cuaTa(w) ? false : orig());
hook("SpringBoard", "_systemShellAllowsInteractionTrackingKeyboardFocusUpdateForWindow:", (self, orig, w) => cuaTa(w) ? false : orig());

let dungNgo = null, nhip = 0, loiLien = 0, choOn = 0;
function datNhip(s) { if (s === nhip) return; nhip = s; if (dungNgo) dungNgo(); dungNgo = s ? every(s, ngo) : null; }
function ngo() {                                              // không có bàn phím thì ngó thưa, có rồi thì ngó dày để biến mất kịp
  if (!bat) return;
  try {
    moiHoi(); const co = huong() === 1 && trongPhim(H - 130); loiLien = 0;
    if (!co) { if (hien) giau(); tamAn = false; caoCu = 0; choOn = 0; datNhip(0.35); return; }
    datNhip(0.12); if (tamAn) return;
    if (!hien) { if (khoa()) { datNhip(1); return; } const cao = caoPhim(); if (cao !== choOn) { choOn = cao; return; } caoCu = cao; bay(cao); }       // đứng yên hai lần ngó mới đặt: bàn phím còn đang trượt lên
    else if (++lan % 3 === 0 && !conNguyen(caoCu)) { const cao = caoPhim(); if (cao && cao !== caoCu) { caoCu = cao; dat(cao); } }
  } catch (e) { if (++loiLien === 1 || loiLien === 20) log("0xKeys: canh bàn phím: " + e); if (loiLien > 20) { log("0xKeys: dừng canh, gửi log để sửa"); giau(); datNhip(0); } }
}

after(1.5, () => {
  if (!thu("màn hình", () => { doKich(); return W > 0 && H > 0; }, false)) return; if (bat) datNhip(0.35);
  thu("dò", () => log("0xKeys: " + String(dieuKhien().class()) + ": " + String(dieuKhien().class()._shortMethodDescription()).split("\n").filter(d => /keyboard|visib|height|frame/i.test(d)).map(d => d.trim().split(";")[0]).join(" | ").slice(0, 1500)));       // để bản sau khỏi phải ngó liên tục
});
onPrefs(() => { if (hien) thu("đặt lại", () => dat(caoCu)); });
onSwitch(on => { bat = !!on; if (on) { loiLien = 0; if (W) datNhip(0.35); } else { datNhip(0); giau(); nhaHet(); } });
log("0xKeys 0.2: đã chạy");
