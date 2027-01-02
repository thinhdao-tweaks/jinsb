// 0xSwipe 0.1 - vuốt, chạm đôi, nhấn giữ ở hai góc thanh trạng thái để làm một việc. GPLv3.
// Phần lớn hành động học từ BS Activador của BS (https://github.com/bernardojsm89/jinsb-tweaks), vốn dựa trên Triggr Lite của Jond_ie;
// cách đọc danh sách app học từ Edge Launcher của Jond_ie (https://github.com/project-dy/jinsb-repo). Cả hai GPLv3. Không có gì gửi đi.
if (typeof newClass !== "function" || typeof onPost !== "function" || typeof __jinsb === "undefined") throw new Error("0xSwipe cần jinsb 2.4.0 trở lên, và “Stay without jinsb” phải bật");
let loiCuoi = ""; const ghi = chu => { loiCuoi = chu; log("0xSwipe: " + chu); }, thu = (viec, fn, hong = null) => { try { return fn(); } catch (e) { ghi(viec + ": " + e); return hong; } };
const may = () => cls("UIApplication").sharedApplication(), coHam = (o, s) => !!o && !!o.call("respondsToSelector:", s);
const goi = (o, s, ...a) => { if (!coHam(o, s)) throw new Error("iOS này không có " + s); return o.call(s, ...a); };       // thiếu hàm thì báo ra màn hình, không im lặng
const chung = (ten, ham = "sharedInstance") => { const c = cls(ten); if (!coHam(c, ham)) throw new Error("iOS này không có " + ten); return c.call(ham); };
const nhanTin = ten => typeof post === "function" ? post(ten) : __jinsb.tools.C("notify_post", __jinsb.tools.mem(ten));       // gọi tweak khác

// ---------------- ngôn ngữ ----------------
const CHU = {
  vi: { bat: "bật", tat: "tắt", wifi: "Wi-Fi", bt: "Bluetooth", xoay: "Khóa xoay", pin: "Tiết kiệm pin", tieng: "Im lặng", thieuApp: "Chưa nhập tên app trong cài đặt 0xSwipe", khongApp: t => "Không tìm thấy app “" + t + "”", thieuPt: "Chưa nhập tên phím tắt trong cài đặt 0xSwipe", chuaApp: "Chưa biết app trước đó. Mở vài app rồi thử lại", loi: "0xSwipe chưa làm được việc này" },
  en: { bat: "on", tat: "off", wifi: "Wi-Fi", bt: "Bluetooth", xoay: "Rotation lock", pin: "Low Power Mode", tieng: "Silent mode", thieuApp: "Enter an app name in 0xSwipe settings", khongApp: t => "No app called “" + t + "”", thieuPt: "Enter a shortcut name in 0xSwipe settings", chuaApp: "No previous app yet. Open a few apps first", loi: "0xSwipe could not do this" },
};
let N = CHU.vi;
function chonTieng() { const k = String(pref("tieng") || ""); N = CHU[/^Tiếng Việt/.test(k) ? "vi" : /^English/.test(k) ? "en" : thu("ngôn ngữ", () => /^vi\b/i.test(String(cls("NSLocale").preferredLanguages()[0])) ? "vi" : "en", "vi")]; }

// ---------------- màn hình ----------------
function canhNay() {
  try { const c = may().windowSceneManager().activeDisplayWindowScene(); if (c) return c; } catch (e) { }
  const all = (may().connectedScenes().allObjects() || []).filter(c => c.isKindOfClass_(cls("UIWindowScene"))); return all.find(c => c.activationState() === 0) || all[0] || null;
}
const cuaCanh = ham => { const c = canhNay(); return goi(c, ham); };       // đa nhiệm, trung tâm điều khiển... nằm ở cảnh của màn hình
const huong = () => { try { const o = Number(may().activeInterfaceOrientation()); return o >= 1 && o <= 4 ? o : 1; } catch (e) { return 1; } };
const khoa = () => { for (const hoi of [() => cls("SBLockScreenManager").sharedInstance().isUILocked(), () => may().isLocked()]) try { return !!hoi(); } catch (e) { } return false; };
const mau = (hex, a = 1) => cls("UIColor").colorWithRed_green_blue_alpha_(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255, a);
const rung = () => { if (pref("rung") === false) return; try { cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(0).impactOccurred(); } catch (e) { } };
function muot(giay, fn) { const V = cls("UIView"); V.beginAnimations_context_(null, null); V.setAnimationDuration_(giay); V.setAnimationCurve_(2); fn(); V.commitAnimations(); }

// ---------------- dòng báo nhỏ ----------------
let tb = null, tbV = null, tbChu = null, lanBao = 0;
function bao(chu) {
  thu("dòng báo", () => {
    const c = canhNay(); if (!c) return; if (!tb) {
      const trong = cls("UIColor").clearColor(); tb = cls("UIWindow").alloc().initWithWindowScene_(c); tb.setWindowLevel_(1103); tb.setBackgroundColor_(trong); tb.setUserInteractionEnabled_(false);
      tbV = cls("UIView").alloc().initWithFrame_([0, 0, 100, 42]); tbV.setBackgroundColor_(mau("2C2E36", 0.95)); tbV.layer().setCornerRadius_(21); tbV.layer().setBorderWidth_(1); tbV.layer().setBorderColor_(mau("FFFFFF", 0.14).CGColor()); tb.addSubview_(tbV);
      tbChu = cls("UILabel").alloc().init(); tbChu.setFont_(cls("UIFont").systemFontOfSize_weight_(15, 0.23)); tbChu.setTextColor_(mau("FFFFFF")); tbChu.setTextAlignment_(1); tbChu.setNumberOfLines_(5); tbV.addSubview_(tbChu);
    } else if (!c.isEqual_(tb.windowScene())) tb.setWindowScene_(c);
    const W = c.screen().bounds()[2]; tbChu.setText_(chu); const s = tbChu.sizeThatFits_([Math.min(W - 88, 340), 130]), w = Math.ceil(s[0]) + 40, h = Math.max(42, Math.ceil(s[1]) + 22), lan = ++lanBao;
    tb.setFrame_([(W - w) / 2, 66, w, h]); tbV.setFrame_([0, 0, w, h]); tbChu.setFrame_([20, 0, w - 40, h]); tb.setAlpha_(0); tb.setHidden_(false); muot(0.15, () => tb.setAlpha_(1));
    after(chu.length > 90 ? 7 : chu.length > 30 ? 3.2 : 1.4, () => { if (lan !== lanBao) return; muot(0.25, () => tb.setAlpha_(0)); after(0.3, () => { if (lan === lanBao) tb.setHidden_(true); }); });
  });
}

// ---------------- app ----------------
let appNay = null, appTruoc = null;                           // null là màn hình chính, hoặc chưa biết
hook("SpringBoard", "frontDisplayDidChange:", (self, orig, m) => { orig(); thu("đổi app", () => { const t = coHam(m, "bundleIdentifier") ? String(m.bundleIdentifier()) : null; if (t === appNay) return; if (appNay) appTruoc = appNay; appNay = t; }); });
const moApp = id => { goi(may(), "launchApplicationWithIdentifier:suspended:", id, false); };
const gon = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim();
function timApp(ten) {                                        // tên hiện dưới icon, hoặc mã app
  const k = chung("SBApplicationController"), lay = x => k.call("valueForKeyPath:", "allInstalledApplications." + x), ma = lay("bundleIdentifier"), tenS = lay("displayName"); if (!Array.isArray(ma) || !Array.isArray(tenS) || ma.length !== tenS.length) throw new Error("không đọc được danh sách app");
  const t = gon(ten), ds = ma.map((id, i) => [String(id), typeof tenS[i] === "string" ? gon(tenS[i]) : ""]), a = ds.find(x => x[0].toLowerCase() === t) || ds.find(x => x[1] === t) || ds.find(x => x[1] && x[1].startsWith(t)); return a ? a[0] : null;
}
function moTheoTen(o) { const t = String(pref(o) || "").trim(); if (!t) return N.thieuApp; const id = timApp(t); if (!id) return N.khongApp(t); moApp(id); }
function phimTat(o) { const t = String(pref(o) || "").trim(); if (!t) return N.thieuPt; goi(may(), "openURL:options:completionHandler:", cls("NSURL").URLWithString_("shortcuts://run-shortcut?name=" + encodeURIComponent(t)), {}, null); }

// ---------------- nhạc ----------------
const tenBai = m => { for (const k of ["title", "kMRMediaRemoteNowPlayingInfoTitle"]) try { const v = m.call("valueForKeyPath:", "_nowPlayingInfo." + k); if (v) return String(v); } catch (e) { } return null; };
function lenhNhac(m, buoc) { let xong = coHam(m, "_sendMediaCommand:options:") && m.call("_sendMediaCommand:options:", buoc > 0 ? 4 : 5, null); if (!xong) goi(m, "changeTrack:eventSource:", buoc, 0); }
let lanNhac = 0;
function doiBai(buoc) {                                       // lùi bài: nhiều app chỉ tua về đầu bài, nên một giây sau vẫn bài đó thì lùi lần nữa
  const m = chung("SBMediaController"), cu = tenBai(m), lan = ++lanNhac; lenhNhac(m, buoc); if (buoc < 0 && cu !== null) after(1, () => { if (lan === lanNhac && tenBai(m) === cu) thu("lùi bài", () => lenhNhac(m, buoc)); });
}

// ---------------- hành động ----------------
// Trả về chữ thì hiện dòng báo. Tên ở đây phải trùng từng chữ với danh sách trong package.json.
const batTat = (ten, on) => ten + ": " + (on ? N.bat : N.tat), giu = {}, KHONG = "Không dùng / None";
const VIEC = {
  "0xShot: cắt vùng / Crop": () => { nhanTin("vn.thinh.0xshot.mo"); },
  "0xShot: chụp dài / Scrolling": () => { nhanTin("vn.thinh.0xshot.dai"); },
  "0xClip: mở / Open": () => { nhanTin("vn.thinh.0xclip.mo"); },
  "Chụp màn hình / Screenshot": () => { after(0.25, () => thu("chụp", () => goi(may(), "takeScreenshot"))); },
  "Khóa máy / Lock": () => { goi(may(), "_simulateLockButtonPress"); },
  "Đèn pin / Flashlight": () => { const d = chung("SBUIFlashlightController"); if (d.level() > 0) { d.setLevel_(0); if (coHam(d, "coolDown")) d.coolDown(); } else { if (coHam(d, "warmUp")) d.warmUp(); d.setLevel_(Math.min(4, Math.max(1, coHam(d, "_loadFlashlightLevel") && Number(d.call("_loadFlashlightLevel")) || 2))); } },
  "Im lặng / Silent": () => { const r = goi(may(), "ringerControl"), on = !Number(r.call("valueForKey:", "_ringerMuted")); goi(r, "setRingerMuted:withFeedback:reason:clientType:", on, true, "0xSwipe", 1); },
  "Khóa xoay / Rotation lock": () => { const k = chung("SBOrientationLockManager"), on = !k.isUserLocked(); on ? k.call("lock") : k.unlock(); return batTat(N.xoay, on); },
  "Chế độ tối / Dark mode": () => { const c = cls("UISUserInterfaceStyleMode"); if (!c) throw new Error("iOS này không có UISUserInterfaceStyleMode"); giu.toi = giu.toi || c.alloc().initWithDelegate_(null); goi(giu.toi, "setModeValue:", cls("UIScreen").mainScreen().traitCollection().userInterfaceStyle() === 2 ? 1 : 2); },
  "Tiết kiệm pin / Low power": () => { const p = chung("_PMLowPowerMode"), on = !Number(p.getPowerMode()); goi(p, "setPowerMode:fromSource:", on ? 1 : 0, "Settings"); return batTat(N.pin, on); },
  "Wi-Fi": () => { const w = goi(may(), "wifiManager"), on = !w.wiFiEnabled(); goi(w, "setWiFiEnabled:", on); return batTat(N.wifi, on); },
  "Bluetooth": () => { const b = chung("BluetoothManager"), on = !b.enabled(); goi(b, "setEnabled:", on); return batTat(N.bt, on); },
  "App trước đó / Previous app": () => { if (!appTruoc) return N.chuaApp; moApp(appTruoc); },
  "Đa nhiệm / App Switcher": () => { goi(cuaCanh("switcherController"), "toggleMainSwitcherWithSource:animated:", 1, true); },
  "Trung tâm điều khiển / Control Center": () => { goi(cuaCanh("controlCenterController"), "presentAnimated:", true); },
  "Mở app 1 / Open app 1": () => moTheoTen("app1"),
  "Mở app 2 / Open app 2": () => moTheoTen("app2"),
  "Phím tắt 1 / Shortcut 1": () => phimTat("pt1"),
  "Phím tắt 2 / Shortcut 2": () => phimTat("pt2"),
  "Phát, dừng nhạc / Play, pause": () => { goi(chung("SBMediaController"), "togglePlayPauseForEventSource:", 0); },
  "Bài sau / Next track": () => doiBai(1),
  "Bài trước / Previous track": () => doiBai(-1),
};
const viecCua = o => { const k = String(pref(o) || (o === "gioPhai" ? "0xShot: cắt vùng / Crop" : "")); return k !== KHONG && VIEC[k] ? k : null; };

// ---------------- cử chỉ ----------------
// Gắn vào bộ cử chỉ của hệ thống, như 0xClip: app bên dưới vẫn nhận chạm như thường, chỉ khi đúng cử chỉ thì iOS mới lấy lại ngón tay đó.
// Vuốt xuống là của iOS (thông báo, trung tâm điều khiển), chạm một lần là lên đầu trang, nên không dùng hai cái đó.
const KIEU = ["Phai", "Trai", "Doi", "Giu"], VUNG = 0.36;     // VUNG: mỗi góc rộng bằng ngần này màn hình, phần giữa chừa cho đảo
let bat = true, cu = null, sap = null;
const caoThanh = () => { let h = 0; try { h = Number(canhNay().statusBarManager().statusBarFrame()[3]); } catch (e) { } return h >= 44 && h <= 62 ? h : 56; };
function banTruoc() {                                         // bảng khác đang che thanh trạng thái: góc trên lúc đó là nút của bảng ấy
  try { if (cuaCanh("controlCenterController").isPresented()) return true; } catch (e) { }
  try { const p = chung("SBCoverSheetPresentationManager"); if (coHam(p, "isVisible") && p.isVisible()) return true; } catch (e) { }
  try { const ds = canhNay().windows(); for (const w of Array.isArray(ds) ? ds : ds.allObjects()) if (!w.isHidden() && String(w.accessibilityIdentifier() || "") === "0xshot") return true; } catch (e) { } return false;
}
function duocBatDau(g) {
  sap = null; if (!bat || huong() !== 1) return false; const i = cu ? cu.findIndex(c => c.isEqual_(g)) : -1; if (i < 0) return false;
  const m = cls("UIScreen").mainScreen(), v = g.view(), [x, y] = v.convertPoint_toCoordinateSpace_(g.locationInView_(v), m.fixedCoordinateSpace()), W = m.bounds()[2];       // cú vuốt thì đây là chỗ đặt ngón tay xuống
  if (y > caoThanh() + 4) return false; const o = (x <= W * VUNG ? "gio" : x >= W * (1 - VUNG) ? "pin" : "") + KIEU[i]; if (!viecCua(o) || khoa() || banTruoc()) return false; sap = o; return true;
}
function nhan(g) {
  const i = cu ? cu.findIndex(c => c.isEqual_(g)) : -1, s = Number(g.state()); if (i < 0 || s !== (i === 3 ? 1 : 3) || !sap) return;       // nhấn giữ thì làm ngay lúc đủ giờ, mấy cái kia lúc nhận ra
  const o = sap, k = viecCua(o); sap = null; if (!k) return; rung(); log("0xSwipe: " + o + " -> " + k);
  after(0.03, () => { loiCuoi = ""; const r = thu(k, VIEC[k], false); if (r === false) bao(N.loi + (loiCuoi ? "\n(" + loiCuoi.slice(0, 120) + ")" : "")); else if (typeof r === "string") bao(r); });
}
const Dich = newClass("OxSwipeView", "UIView", {
  "ow_nhan:": ["v24@0:8@16", (self, orig, g) => { thu("cử chỉ", () => nhan(g)); }],
  "gestureRecognizerShouldBegin:": ["B24@0:8@16", (self, orig, g) => !!thu("xét cử chỉ", () => duocBatDau(g), false)],
});
const dich = Dich.alloc().init();
function gan() {
  if (!cu) {
    const q = cls("_UISystemGestureManager").sharedInstance(), id = cls("UIScreen").mainScreen().displayIdentity(), tao = (lop, sua) => { const g = cls(lop).alloc().initWithTarget_action_(dich, "ow_nhan:"); g.setDelegate_(dich); g.setDelaysTouchesBegan_(false); g.setDelaysTouchesEnded_(false); sua(g); return g; };
    const vuot = huong_ => tao("UISwipeGestureRecognizer", g => { g.setDirection_(huong_); for (const [k, x] of [["minimumPrimaryMovement", 40], ["maximumSecondaryMovement", 30], ["maximumDuration", 0.7]]) g.setValue_forKey_(x, k); });
    const moi = [vuot(1), vuot(2), tao("UITapGestureRecognizer", g => g.setNumberOfTapsRequired_(2)), tao("UILongPressGestureRecognizer", g => g.setMinimumPressDuration_(0.45))];
    for (const g of moi) { g.setEnabled_(false); q.addGestureRecognizer_toDisplayWithIdentity_(g, id); } cu = moi; log("0xSwipe: đã gắn cử chỉ, thanh trạng thái cao " + caoThanh());
  }
  cu.forEach((g, i) => g.setEnabled_(!!(bat && (viecCua("gio" + KIEU[i]) || viecCua("pin" + KIEU[i])))));       // không gán thì tắt hẳn
}
const xep = () => thu("gắn cử chỉ", () => { gan(); return true; }, false);
chonTieng(); if (!xep()) after(2, xep);
onPrefs(() => { chonTieng(); xep(); });
onSwitch(on => { bat = !!on; xep(); });
log("0xSwipe 0.1: đã chạy");
