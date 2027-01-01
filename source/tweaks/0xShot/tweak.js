// 0xShot 0.1 - chụp một vùng màn hình: kéo khung chọn vùng rồi PiP, Copy, Lưu ảnh hoặc Chia sẻ. GPLv3.
// Bấm Nguồn + Tăng âm lượng: màn hình đứng yên, khung hiện ra. Bấm lần nữa thì iOS chụp như thường.
// Chỗ bắt hai nút học theo Triggr Lite của Jond_ie (https://github.com/project-dy/jinsb-repo). Ý tưởng khung cắt từ Snapper của Jontelang, mã viết mới.
if (typeof newClass !== "function" || typeof onPost !== "function" || typeof callback !== "function" || typeof __jinsb === "undefined") throw new Error("0xShot cần jinsb 2.4.0 trở lên, và “Stay without jinsb” phải bật");
const thu = (viec, fn, hong = null) => { try { return fn(); } catch (e) { log("0xShot: " + viec + ": " + e); return hong; } };
const T = __jinsb.tools, C = T.C, Tro = callback(() => { }).constructor, tho = v => T.keep(T.unwrap(v));       // Tro: một địa chỉ C; tho: địa chỉ của một đối tượng, sống khi còn giữ kết quả
const may = () => cls("UIApplication").sharedApplication(), coHam = (o, s) => !!o && !!o.call("respondsToSelector:", s);

// ---------------- ngôn ngữ ----------------
const CHU = {
  vi: { pip: "PiP", copy: "Copy", luu: "Lưu ảnh", chia: "Chia sẻ", ca: "Cả màn hình", dong: "Đóng", to: "Đổi cỡ", daCopy: "Đã copy", dangLuu: "Đang lưu", daLuu: "Đã lưu vào Ảnh", khongLuu: "Chưa lưu được. Bấm Chia sẻ rồi chọn Lưu hình ảnh", khongChup: "0xShot chưa chụp được màn hình này", loi: "Có lỗi, gửi log giúp mình" },
  en: { pip: "PiP", copy: "Copy", luu: "Save", chia: "Share", ca: "Full screen", dong: "Close", to: "Resize", daCopy: "Copied", dangLuu: "Saving", daLuu: "Saved to Photos", khongLuu: "Not saved. Tap Share, then Save Image", khongChup: "0xShot could not capture this screen", loi: "Something went wrong, please send the log" },
};
let N = CHU.vi;
function chonTieng() { const k = String(pref("tieng") || ""); N = CHU[/^Tiếng Việt/.test(k) ? "vi" : /^English/.test(k) ? "en" : thu("ngôn ngữ", () => /^vi\b/i.test(String(cls("NSLocale").preferredLanguages()[0])) ? "vi" : "en", "vi")]; }

// ---------------- màn hình đang dùng ----------------
function canhNay() {
  try { const c = may().windowSceneManager().activeDisplayWindowScene(); if (c) return c; } catch (e) { }
  const all = (may().connectedScenes().allObjects() || []).filter(c => c.isKindOfClass_(cls("UIWindowScene"))); return all.find(c => c.activationState() === 0) || all[0] || null;
}
const huong = () => { try { const o = Number(may().activeInterfaceOrientation()); return o >= 1 && o <= 4 ? o : 1; } catch (e) { return 1; } };
const khoa = () => { for (const hoi of [() => cls("SBLockScreenManager").sharedInstance().isUILocked(), () => may().isLocked()]) try { return !!hoi(); } catch (e) { } return false; };
// Cửa sổ tự tạo không xoay theo giao diện: khung của nó luôn tính theo màn hình dựng đứng, nên phải tự quay (như 0xClip).
const GOC = [0, 0, Math.PI, Math.PI / 2, -Math.PI / 2], CHIEU = [0, 0, 1, 2, 3]; let man = [0, 0], xoay = 1;       // CHIEU: chiều của ảnh để nhìn thẳng lại
const ngang = () => xoay >= 3, dung = () => ngang() ? [man[1], man[0]] : man, kep = (x, a, b) => Math.max(a, Math.min(b, x));
function docMan(canh) { const b = canh.screen().bounds(); man = [b[2], b[3]]; xoay = huong(); }
function khung([x, y, w, h]) {
  const c = Math.round(Math.cos(GOC[xoay])), s = Math.round(Math.sin(GOC[xoay])), dx = x + w / 2 - man[0] / 2, dy = y + h / 2 - man[1] / 2, [W, H] = dung(), [a, b] = ngang() ? [h, w] : [w, h];
  return [W / 2 + c * dx - s * dy - a / 2, H / 2 + s * dx + c * dy - b / 2, a, b];
}
function quay(v, W, H) {
  const c = Math.cos(GOC[xoay]), s = Math.sin(GOC[xoay]);
  v.setTransform_([1, 0, 0, 1, 0, 0]); v.setBounds_([0, 0, W, H]); v.setCenter_(ngang() ? [H / 2, W / 2] : [W / 2, H / 2]); v.setTransform_([c, s, -s, c, 0, 0]);
}

// ---------------- chụp cả màn hình ----------------
// Ảnh giữ bằng địa chỉ thô, đóng khung là trả bộ nhớ ngay: mỗi ảnh cỡ 15 MB, chờ JavaScript tự dọn thì SpringBoard phình lên.
const CACH = [
  ["UIKit", () => { const p = C("_UICreateScreenUIImage"); if (!p) throw new Error("không có ảnh"); try { const cg = T.m(p, "CGImage"); if (!cg) throw new Error("không có CGImage"); return C("CGImageRetain", cg); } finally { C("objc_release", p); } }],
  ["máy chủ vẽ", () => {
    const cong = C("CARenderServerGetPort") & 0xffffffffn; if (!cong) throw new Error("không có cổng");
    const b = cls("UIScreen").mainScreen().nativeBounds(), W = Math.round(b[2]), H = Math.round(b[3]), hang = Math.ceil(W * 4 / 64) * 64;
    const io = tho(cls("IOSurface").alloc().initWithProperties_({ IOSurfaceWidth: W, IOSurfaceHeight: H, IOSurfaceBytesPerElement: 4, IOSurfaceBytesPerRow: hang, IOSurfaceAllocSize: hang * H, IOSurfacePixelFormat: 0x42475241 })), ten = T.keep("LCD");
    if (!io.p) throw new Error("không có IOSurface"); C("CARenderServerRenderDisplay", cong, ten.p, io.p, 0n, 0n); return C("UICreateCGImageFromIOSurface", io.p);
  }],
];
let anh = null, tyLe = 3, daKe = false;                       // anh: { cg, w, h, thang }; thang: ảnh đã xoay sẵn theo giao diện
function chupMan() {
  for (const [ten, cach] of CACH) {
    const luc = Date.now(), cg = thu("chụp bằng " + ten, cach, 0n); if (!cg) continue;
    const w = Number(C("CGImageGetWidth", cg)), h = Number(C("CGImageGetHeight", cg)); if (w < 200 || h < 200) { log("0xShot: ảnh từ " + ten + " quá nhỏ, " + w + "x" + h); C("CGImageRelease", cg); continue; }
    if (!daKe) { daKe = true; log("0xShot: chụp bằng " + ten + ", " + w + "x" + h + ", " + (Date.now() - luc) + " ms, màn hình " + man.join("x") + " hướng " + xoay); }
    const [W, H] = dung(), thang = W < H !== w < h; anh = { cg, w, h, thang }; tyLe = w / (thang ? man[0] : W); return true;
  }
  return false;
}
function nhaAnh() {
  if (lopAnh) T.m(lopAnh.p, "setContents:", 0n); if (anh) C("CGImageRelease", anh.cg); anh = null;
  after(0.8, () => { if (!dangMo) thu("dọn bộ nhớ", () => { const c = T.m(T.CLASS("JSContext"), "currentContext"); if (c) C("JSGarbageCollect", T.m(c, "JSGlobalContextRef")); }); });
}

// ---------------- cắt ----------------
let veViec = null; const khoi = callback(() => { const v = veViec; veViec = null; if (v) v(); });       // một khối dùng mãi: jinsb không bỏ khối nào đã tạo
function cat([x, y, w, h]) {                                  // vùng chọn -> { du: dữ liệu PNG, hinh: UIImage, co: cỡ theo điểm }
  const f = cls("UIGraphicsImageRendererFormat").preferredFormat(); f.setScale_(tyLe); f.setOpaque_(true); f.setPreferredRange_(2);
  const ve = cls("UIGraphicsImageRenderer").alloc().initWithSize_format_([w - 0.001, h - 0.001], f), goc = cls("UIImage").imageWithCGImage_scale_orientation_(new Tro(anh.cg), tyLe, anh.thang ? 0 : CHIEU[xoay]); let xong = false;       // bớt một chút để không dư ra một hàng trống
  veViec = () => { goc.drawInRect_([-x, -y, man[0], man[1]]); xong = true; };
  const du = ve.PNGDataWithActions_(khoi), n = du ? Number(du.length()) : 0; if (!xong || !n) throw new Error("không vẽ được ảnh cắt (" + xong + ", " + n + ")");
  return { du, hinh: cls("UIImage").imageWithData_scale_(du, tyLe), co: [w, h], n };
}

// ---------------- màu, chữ, hình ----------------
const mau = (hex, a = 1) => cls("UIColor").colorWithRed_green_blue_alpha_(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255, a);
const co = (to, dam = 0) => cls("UIFont").systemFontOfSize_weight_(to, dam), TRANG = mau("FFFFFF"), TRONG = cls("UIColor").clearColor(), NEN = mau("2C2E36", 0.95), VIEN = mau("FFFFFF", 0.14);
const hinh = (to, ...ten) => { for (const t of ten) { const h = cls("UIImage").systemImageNamed_withConfiguration_(t, cls("UIImageSymbolConfiguration").configurationWithPointSize_weight_(to, 5)); if (h) return h; } return null; };
const rung = (kieu = 0) => { if (pref("rung") === false) return; try { cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(kieu).impactOccurred(); } catch (e) { } };
function muot(giay, fn) { const V = cls("UIView"); V.beginAnimations_context_(null, null); V.setAnimationDuration_(giay); V.setAnimationCurve_(2); fn(); V.commitAnimations(); }

// ---------------- khung cắt ----------------
let cua = null, anhV = null, lopAnh = null, lop = null, cham = null, khungV = null, coNhan = null, vien = null, nutCa = null, nutDong = null, nutVien = [], chuCa = null;
let dangMo = false, vung = [0, 0, 0, 0], vungCu = null, keoTu = null, dungCanh = null, dangLam = false, lanMo = 0, chuCo = "";
const V = () => cls("UIView").alloc();
function nenVien(v, r) { v.setBackgroundColor_(NEN); v.layer().setCornerRadius_(r); v.layer().setBorderWidth_(1); v.layer().setBorderColor_(VIEN.CGColor()); }
function nhan(to, dam, giua) { const l = cls("UILabel").alloc().init(); l.setFont_(co(to, dam)); l.setTextColor_(TRANG); if (giua) l.setTextAlignment_(1); return l; }
function nut(viec) { const b = cls("UIButton").buttonWithType_(0); b.addTarget_action_forControlEvents_(lop, viec, 64); return b; }
function hinhV(h, f) { const v = cls("UIImageView").alloc().initWithFrame_(f); v.setImage_(h); v.setTintColor_(TRANG); v.setContentMode_(4); return v; }
function dungKhung(canh) {
  const W = cls("UIWindow"); cua = W.alloc().initWithWindowScene_(canh); cua.setWindowLevel_(1102); cua.setBackgroundColor_(TRONG);
  anhV = V().initWithFrame_([0, 0, 100, 100]); cua.addSubview_(anhV); lopAnh = tho(anhV.layer());
  lop = Lop.alloc().initWithFrame_([0, 0, 100, 100]); cua.addSubview_(lop);
  cham = V().initWithFrame_([0, 0, 100, 100]); cham.setAutoresizingMask_(18); lop.addSubview_(cham);
  const g = cls("UILongPressGestureRecognizer").alloc().initWithTarget_action_(lop, "os_keo:"); g.setMinimumPressDuration_(0); cham.addGestureRecognizer_(g);       // nhận ngay lúc chạm, đúng chỗ ngón tay đặt xuống

  // Khung là một ô chứa: đổi cỡ nó thì phần tối, bốn góc và bốn cạnh tự theo. Phần tối là viền rất dày của một ô đúng bằng vùng chọn.
  khungV = V().initWithFrame_([0, 0, 200, 200]); khungV.setUserInteractionEnabled_(false); lop.addSubview_(khungV);
  const toi = V().initWithFrame_([-3000, -3000, 6200, 6200]); toi.setAutoresizingMask_(18); toi.layer().setBorderWidth_(3000); toi.layer().setBorderColor_(mau("08090E", 0.72).CGColor()); khungV.addSubview_(toi);
  for (const [x, y, giu] of [[0, 0, 36], [1, 0, 33], [0, 1, 12], [1, 1, 9]]) {
    const o = V().initWithFrame_([x ? 173 : -7, y ? 173 : -7, 34, 34]), t = V().initWithFrame_([x ? -46 : 0, y ? -46 : 0, 80, 80]); o.setClipsToBounds_(true); o.setAutoresizingMask_(giu);
    t.layer().setBorderWidth_(5); t.layer().setCornerRadius_(20); t.layer().setBorderColor_(TRANG.CGColor()); o.addSubview_(t); khungV.addSubview_(o);
  }
  for (const [f, giu] of [[[84, -7, 32, 5], 37], [[84, 202, 32, 5], 13], [[-7, 84, 5, 32], 44], [[202, 84, 5, 32], 41]]) { const t = V().initWithFrame_(f); t.setAutoresizingMask_(giu); t.setBackgroundColor_(TRANG); t.layer().setCornerRadius_(2.5); khungV.addSubview_(t); }

  coNhan = nhan(14, 0.3, true); coNhan.setFont_(cls("UIFont").monospacedDigitSystemFontOfSize_weight_(14, 0.3)); coNhan.setBackgroundColor_(NEN); coNhan.setClipsToBounds_(true); coNhan.layer().setCornerRadius_(13); coNhan.setFrame_([0, 0, 116, 26]); lop.addSubview_(coNhan);
  vien = V().initWithFrame_([0, 0, 340, 74]); nenVien(vien, 26); lop.addSubview_(vien);
  nutVien = [["pip", "os_pip:", "rectangle.inset.bottomright.filled", "pip.enter"], ["copy", "os_copy:", "doc.on.doc"], ["luu", "os_luu:", "square.and.arrow.down"], ["chia", "os_chia:", "square.and.arrow.up"]].map(([k, viec, ...ten], i) => {
    const b = nut(viec), h = hinhV(hinh(20, ...ten), [0, 9, 81, 32]), l = nhan(13, 0.1, true); b.setFrame_([8 + 81 * i, 0, 81, 74]); l.setFrame_([0, 45, 81, 18]); b.addSubview_(h); b.addSubview_(l); vien.addSubview_(b); return [k, b, l];
  });
  nutCa = nut("os_ca:"); nenVien(nutCa, 27); nutCa.addSubview_(hinhV(hinh(18, "camera"), [14, 11, 32, 32])); chuCa = nhan(16, 0.1); nutCa.addSubview_(chuCa); lop.addSubview_(nutCa);
  nutDong = nut("os_dong:"); nenVien(nutDong, 27); nutDong.addSubview_(hinhV(hinh(17, "xmark"), [0, 0, 54, 54])); lop.addSubview_(nutDong);
}
function datChu() {                                           // chữ theo ngôn ngữ và hàng nút dưới đáy
  for (const [k, b, l] of nutVien) { l.setText_(N[k]); b.setAccessibilityLabel_(N[k]); } chuCa.setText_(N.ca); nutCa.setAccessibilityLabel_(N.ca); nutDong.setAccessibilityLabel_(N.dong);
  const r = Math.ceil(chuCa.sizeThatFits_([300, 30])[0]), w = 54 + r + 20, x = (man[0] - w - 64) / 2, y = dayY(); chuCa.setFrame_([54, 12, r, 30]); nutCa.setFrame_([x, y, w, 54]); nutDong.setFrame_([x + w + 10, y, 54, 54]);
}
const dayY = () => man[1] - (ngang() ? 78 : 102), tron = v => Math.round(v * tyLe) / tyLe;
function datKhung() {                                         // chỗ của khung và số đo: chạy theo ngón tay nên gọi càng ít càng tốt
  const [x, y, w, h] = vung; khungV.setFrame_(vung); const chu = Math.round(w * tyLe) + " × " + Math.round(h * tyLe); if (chu !== chuCo) { chuCo = chu; coNhan.setText_(chu); }
  coNhan.setCenter_([kep(x + w / 2, 66, man[0] - 66), y - 41 > (ngang() ? 4 : 54) ? y - 28 : Math.min(y + 28, man[1] - 30)]);
}
function datVien() {                                          // viên nút: dưới khung, hết chỗ thì lên trên, hết nữa thì vào trong
  const [x, y, w, h] = vung, day = dayY() - 12, duoi = y + h + 20, tren = y - 74 - 48; vien.setFrame_([kep(x + w / 2 - 170, 8, man[0] - 348), duoi + 74 <= day ? duoi : tren >= (ngang() ? 8 : 58) ? tren : kep(y + h - 88, 58, day - 74), 340, 74]);
}
const hienNut = ro => { for (const v of [vien, nutCa, nutDong]) v.setAlpha_(ro); };

function batKeo([x, y]) {                                     // chạm gần góc hay cạnh: kéo góc, cạnh đó; bên trong: dời cả khung; ngoài: vẽ khung mới
  const [L, t, w, h] = vung, R = L + w, B = t + h, tw = Math.min(28, w / 3), th = Math.min(28, h / 3), trong = x > L - 34 && x < R + 34 && y > t - 34 && y < B + 34;
  const k = { tu: [x, y], goc: vung, moi: false, l: false, r: false, t: false, b: false };
  if (trong) { k.l = x < L + tw; k.r = !k.l && x > R - tw; k.t = y < t + th; k.b = !k.t && y > B - th; } else k.moi = true;
  return k;
}
function theoKeo(k, [x, y]) {
  const [W, H] = man, dx = x - k.tu[0], dy = y - k.tu[1]; let [L, t, w, h] = k.goc, R = L + w, B = t + h; const IT = 44;
  if (k.moi) { const a = [kep(k.tu[0], 0, W), kep(k.tu[1], 0, H)], b = [kep(x, 0, W), kep(y, 0, H)]; if (Math.hypot(dx, dy) < 12 && !k.da) return; k.da = true; L = Math.min(a[0], b[0]); R = Math.max(a[0], b[0]); t = Math.min(a[1], b[1]); B = Math.max(a[1], b[1]); }
  else if (k.l || k.r || k.t || k.b) { if (k.l) L = kep(L + dx, 0, R - IT); if (k.r) R = kep(R + dx, L + IT, W); if (k.t) t = kep(t + dy, 0, B - IT); if (k.b) B = kep(B + dy, t + IT, H); }
  else { const nx = kep(L + dx, 0, W - w), ny = kep(t + dy, 0, H - h); R = nx + w; B = ny + h; L = nx; t = ny; }
  const hit = v => v < 5 ? 0 : v; L = hit(L); t = hit(t); if (W - R < 5) R = W; if (H - B < 5) B = H; L = tron(L); t = tron(t); vung = [L, t, tron(R) - L, tron(B) - t]; datKhung();       // sát mép thì dính luôn vào mép
}
function keo(g) {
  const b = Number(g.state()); if (!dangMo || dangLam) { keoTu = null; return; } const p = g.locationInView_(lop);
  if (b === 1) { keoTu = batKeo(p); muot(0.12, () => hienNut(0)); }
  else if (b === 2 && keoTu) theoKeo(keoTu, p);
  else if (b > 2 && keoTu) { if (vung[2] < 24 || vung[3] < 24) vung = keoTu.goc; keoTu = null; datKhung(); datVien(); muot(0.16, () => hienNut(1)); }
}

// ---------------- mở, đóng ----------------
function mo() {                                               // trả về false thì để iOS chụp như thường
  if (dangMo || khoa()) return false; const c = canhNay(); if (!c) return false; docMan(c); if (!(man[0] > 0 && man[1] > 0)) return false;
  if (chiaCua && !chiaCua.isHidden()) return false; if (tbCua) tbCua.setHidden_(true); chonTieng();
  if (!chupMan()) { after(0.8, () => bao(N.khongChup)); return false; }
  const hong = thu("mở khung", () => {
    if (!cua) dungKhung(c); else if (!c.isEqual_(cua.windowScene())) cua.setWindowScene_(c);
    const [W, H] = dung(); cua.setFrame_([0, 0, W, H]); if (anh.thang) quay(anhV, ...man); else { xoayLai(anhV); anhV.setFrame_([0, 0, W, H]); } quay(lop, ...man); T.m(lopAnh.p, "setContents:", anh.cg);
    const w = Math.min(man[0] - 32, 460), h = Math.round(man[1] * (ngang() ? 0.5 : 0.3)); vung = pref("nho") !== false && vungCu && vungCu.man === man.join() ? vungCu.vung : [(man[0] - w) / 2, Math.round(man[1] * (ngang() ? 0.14 : 0.27)), w, h].map(tron);
    chuCo = ""; keoTu = null; dangLam = false; datChu(); datKhung(); datVien(); hienNut(1); lop.setAlpha_(0); cua.setAlpha_(1); cua.setHidden_(false); return false;
  }, true);
  if (hong) { if (cua) cua.setHidden_(true); nhaAnh(); return false; }
  dangMo = true; const lan = ++lanMo; rung(1); muot(0.16, () => lop.setAlpha_(1)); const dau = [...man, xoay].join();
  dungCanh = every(0.5, () => { if (!dangMo || lan !== lanMo) return; if (khoa()) { dong(true); return; } const k = canhNay(); if (!k || !k.isEqual_(cua.windowScene())) { dong(true); return; } const b = k.screen().bounds(); if ([b[2], b[3], huong()].join() !== dau) dong(true); });       // khóa máy, xoay máy: đóng
  return true;
}
const xoayLai = v => v.setTransform_([1, 0, 0, 1, 0, 0]);
function dong(ngay) {
  if (!dangMo) return; dangMo = false; keoTu = null; dangLam = false; vungCu = { man: man.join(), vung }; if (dungCanh) dungCanh(); dungCanh = null; const lan = lanMo;
  const het = () => { if (dangMo || lan !== lanMo) return; cua.setHidden_(true); nhaAnh(); };
  if (ngay) het(); else { muot(0.15, () => cua.setAlpha_(0)); after(0.18, het); }
}
let tuChup = 0;                                               // tới lúc này thì lần chụp là do 0xShot nhờ iOS
function chupThuong() { dong(true); tuChup = Date.now() + 1500; after(0.12, () => may().takeScreenshot()); }

// ---------------- bốn việc ----------------
function lam(viec, fn) {                                      // cắt vùng đang chọn rồi giao cho fn
  if (!dangMo || dangLam || keoTu) return; dangLam = true; rung();
  const k = thu("cắt", () => cat(vung)); if (!k || thu(viec, () => { fn(k); return true; }, false) !== true) { dangLam = false; if (k && viec === "lưu") bao(N.khongLuu); else bao(N.loi); }
}
function chep(k) {                                            // như 0xClip: ảnh nhỏ đưa dữ liệu thẳng, ảnh lớn đưa UIImage
  const b = cls("UIPasteboard").generalPasteboard(); if (k.n <= 262144) b.setData_forPasteboardType_(k.du, "public.png"); else b.setImage_(k.hinh);
}
// Lưu vào Ảnh bằng hàm có sẵn của UIKit. Ảnh dựng lại từ dữ liệu PNG nên Ảnh giữ dạng PNG. iOS chưa cho phép thì không gọi: gọi bừa có thể làm SpringBoard tắt.
let choLuu = 0;
function luuAnh(k) {
  if (!cls("PHPhotoLibrary")) { const b = cls("NSBundle").bundleWithPath_("/System/Library/Frameworks/Photos.framework"); if (b) b.load(); } const P = cls("PHPhotoLibrary"); if (!P) throw new Error("không có Photos");
  const q = Number(P.authorizationStatusForAccessLevel_(1)); if (q !== 3 && q !== 4) throw new Error("iOS chưa cho ghi vào Ảnh, mức " + q);
  const lan = choLuu = Date.now(), h = tho(k.hinh), d = tho(lop); C("UIImageWriteToSavedPhotosAlbum", h.p, d.p, T.SEL("image:didFinishSavingWithError:contextInfo:"), 0n);
  after(8, () => { if (choLuu === lan) { choLuu = 0; dangLam = false; log("0xShot: lưu ảnh: chờ 8 giây không có trả lời"); bao(N.khongLuu); } });
}
function luuXong(loi) {
  if (!choLuu) return; choLuu = 0; dangLam = false; if (loi) { log("0xShot: lưu ảnh: " + String(coHam(loi, "localizedDescription") ? loi.localizedDescription() : loi)); bao(N.khongLuu); return; } rung(1); dong(); bao(N.daLuu);
}
let chiaCua = null, chiaVc = null, dungChia = null;
function chiaSe(k) {
  const c = canhNay(); if (!c) throw new Error("không có cảnh"); if (!chiaCua) { chiaCua = cls("UIWindow").alloc().initWithWindowScene_(c); chiaCua.setWindowLevel_(1102); chiaCua.setBackgroundColor_(TRONG); } else if (!c.isEqual_(chiaCua.windowScene())) chiaCua.setWindowScene_(c);
  chiaCua.setFrame_([0, 0, ...dung()]); chiaVc = cls("UIViewController").alloc().init(); chiaVc.view().setBackgroundColor_(TRONG); chiaCua.setRootViewController_(chiaVc);
  const bang = cls("UIActivityViewController").alloc().initWithActivityItems_applicationActivities_([k.hinh], null), p = bang.popoverPresentationController(); if (p) { p.setSourceView_(chiaVc.view()); p.setSourceRect_([man[0] / 2, man[1] - 80, 1, 1]); }       // máy màn hình rộng hiện dạng bong bóng, thiếu điểm neo là lỗi
  chiaCua.setHidden_(false); dong(); after(0.05, () => { if (chiaVc) chiaVc.presentViewController_animated_completion_(bang, true, null); });
  let i = 0; if (dungChia) dungChia(); dungChia = every(0.3, () => { if (!chiaVc) return; if (khoa()) { dongChia(); return; } if (++i > 2 && !chiaVc.presentedViewController()) dongChia(); });
}
function dongChia() {
  if (dungChia) dungChia(); dungChia = null; const v = chiaVc; chiaVc = null; if (!v) return; thu("đóng chia sẻ", () => { if (v.presentedViewController()) v.dismissViewControllerAnimated_completion_(false, null); }); chiaCua.setHidden_(true); chiaCua.setRootViewController_(null);
}

// ---------------- PiP: ảnh vừa cắt nổi trên mọi app ----------------
// Cửa sổ chỉ rộng bằng chính nó, ngoài nó ra app vẫn dùng như thường. Chỗ đứng (noiCho) tính theo giao diện đang xoay.
const DAU = 34, BE = [0.44, 0.62, 0.94]; let noi = null, noiV = null, noiAnh = null, noiK = null, noiCho = null, noiCo = 1, noiKeo = null, noiMan = "", dungNoi = null;
function kichNoi() { const [w, h] = noiK.co, k = Math.min(Math.min(man[0], 560) * BE[noiCo] / w, man[1] * (ngang() ? 0.7 : 0.55) / h); return [Math.round(Math.max(132, w * k)), Math.round(Math.max(28, h * k)) + DAU]; }
function dungNoiV(canh) {
  noi = cls("UIWindow").alloc().initWithWindowScene_(canh); noi.setWindowLevel_(1099); noi.setBackgroundColor_(TRONG);
  noiV = V().initWithFrame_([0, 0, 240, 200]); noiV.setClipsToBounds_(true); noiV.setBackgroundColor_(mau("202127")); noiV.layer().setCornerRadius_(16); noiV.layer().setBorderWidth_(1); noiV.layer().setBorderColor_(VIEN.CGColor()); noi.addSubview_(noiV);
  noiAnh = cls("UIImageView").alloc().initWithFrame_([0, DAU, 240, 200 - DAU]); noiAnh.setAutoresizingMask_(18); noiAnh.setContentMode_(1); noiV.addSubview_(noiAnh);
  for (const [k, viec, ten, f, giu] of [["copy", "os_noicopy:", "doc.on.doc", [2, 0, 42, DAU], 4], ["to", "os_noito:", "arrow.up.left.and.arrow.down.right", [156, 0, 42, DAU], 1], ["dong", "os_noidong:", "xmark", [198, 0, 42, DAU], 1]]) { const b = nut(viec); b.setFrame_(f); b.setAutoresizingMask_(giu); b.setAccessibilityLabel_(N[k]); b.addSubview_(hinhV(hinh(12, ten), [0, 0, 42, DAU])); noiV.addSubview_(b); }
  noiV.addGestureRecognizer_(cls("UIPanGestureRecognizer").alloc().initWithTarget_action_(lop, "os_noikeo:"));
}
function datNoi(truot) {                                      // không bao giờ ra ngoài màn hình
  const [w, h] = kichNoi(), ng = ngang(), le = ng ? 54 : 8; noiCho = [kep(noiCho[0], le, Math.max(le, man[0] - w - le)), kep(noiCho[1], ng ? 8 : 58, Math.max(58, man[1] - h - (ng ? 24 : 36)))];
  const d = () => { noi.setFrame_(khung([...noiCho, w, h])); quay(noiV, w, h); }; if (truot) muot(0.22, d); else d();
}
function keoNoi(g) {
  const b = Number(g.state()); if (!noiK) return; const p = g.locationInView_(noi), f = noi.frame(), x = f[0] + p[0], y = f[1] + p[1];
  if (b === 1) noiKeo = [x, y, ...noiCho];
  else if (b === 2 && noiKeo) { const c = Math.round(Math.cos(GOC[xoay])), s = Math.round(Math.sin(GOC[xoay])), dx = x - noiKeo[0], dy = y - noiKeo[1]; noiCho = [noiKeo[2] + c * dx + s * dy, noiKeo[3] - s * dx + c * dy]; noi.setFrame_(khung([...noiCho, ...kichNoi()])); }
  else if (b > 2 && noiKeo) { noiKeo = null; const w = kichNoi()[0]; noiCho[0] = noiCho[0] + w / 2 < man[0] / 2 ? 0 : man[0]; datNoi(true); }       // thả tay: nép vào cạnh gần hơn
}
function moNoi(k) {
  const c = canhNay(); if (!c) throw new Error("không có cảnh"); if (!noi) dungNoiV(c); else if (!c.isEqual_(noi.windowScene())) noi.setWindowScene_(c);
  const [x, y] = vung; noiK = k; noiKeo = null; noiAnh.setImage_(k.hinh); noiCho = [x, y - DAU]; noiMan = [...man, xoay].join(); datNoi(false); dong(); noi.setHidden_(false); if (dungNoi) dungNoi();       // hiện ngay chỗ vừa cắt
  dungNoi = every(0.7, () => {                                // khóa máy hay có gì phủ lên thì giấu, xong thì hiện lại; xoay máy thì đặt lại
    if (!noiK || dangMo) return; const giau = khoa() || Date.now() < giauDen || biChe(); noi.setHidden_(giau); if (giau || noiKeo) return;
    const k = canhNay(); if (k) docMan(k); const m = [...man, xoay].join(); if (m !== noiMan) { noiMan = m; datNoi(true); }
  });
}
function dongNoi() { if (!noiK) return; noiK = null; noiKeo = null; if (dungNoi) dungNoi(); dungNoi = null; noi.setHidden_(true); noiAnh.setImage_(null); }

// ---------------- dòng báo nhỏ ----------------
let tbCua = null, tbV = null, tbChu = null, lanBao = 0;
function bao(chu) {
  thu("dòng báo", () => {
    const c = canhNay(); if (!c) return; if (!tbCua) { tbCua = cls("UIWindow").alloc().initWithWindowScene_(c); tbCua.setWindowLevel_(1103); tbCua.setBackgroundColor_(TRONG); tbCua.setUserInteractionEnabled_(false); tbV = V().initWithFrame_([0, 0, 100, 42]); nenVien(tbV, 21); tbCua.addSubview_(tbV); tbChu = nhan(15, 0.23, true); tbChu.setNumberOfLines_(2); tbV.addSubview_(tbChu); } else if (!c.isEqual_(tbCua.windowScene())) tbCua.setWindowScene_(c);
    if (!dangMo) docMan(c); tbChu.setText_(chu); const s = tbChu.sizeThatFits_([Math.min(man[0] - 88, 340), 60]), w = Math.ceil(s[0]) + 40, h = Math.max(42, Math.ceil(s[1]) + 22), lan = ++lanBao;
    tbV.layer().setCornerRadius_(21); tbCua.setFrame_(khung([(man[0] - w) / 2, ngang() ? 16 : 66, w, h])); quay(tbV, w, h); tbChu.setFrame_([20, 0, w - 40, h]); tbCua.setAlpha_(0); tbCua.setHidden_(false); muot(0.15, () => tbCua.setAlpha_(1));
    after(chu.length > 30 ? 3.2 : 1.4, () => { if (lan !== lanBao) return; muot(0.25, () => tbCua.setAlpha_(0)); after(0.3, () => { if (lan === lanBao) tbCua.setHidden_(true); }); });
  });
}

const hanh = fn => ["v24@0:8@16", (self, orig, x) => { thu("bấm", () => fn(x)); }];
const Lop = newClass("OxShotView", "UIView", {
  "os_keo:": hanh(keo), "os_dong:": hanh(() => { rung(); dong(); }), "os_ca:": hanh(() => { if (!dangLam) chupThuong(); }),
  "os_copy:": hanh(() => lam("copy", k => { chep(k); dong(); bao(N.daCopy); })), "os_luu:": hanh(() => lam("lưu", luuAnh)), "os_chia:": hanh(() => lam("chia sẻ", chiaSe)), "os_pip:": hanh(() => lam("PiP", moNoi)),
  "os_noikeo:": hanh(keoNoi), "os_noidong:": hanh(() => { rung(); dongNoi(); }), "os_noito:": hanh(() => { if (!noiK) return; rung(); noiCo = (noiCo + 1) % BE.length; datNoi(true); }), "os_noicopy:": hanh(() => { if (!noiK) return; rung(); chep(noiK); bao(N.daCopy); }),
  "image:didFinishSavingWithError:contextInfo:": ["v40@0:8@16@24^v32", (self, orig, hinh, loi) => { thu("lưu xong", () => luuXong(loi)); }],
});

// ---------------- có gì phủ lên thì tránh ----------------
let giauDen = 0, boChe = null; const co1 = (o, ...ten) => ten.some(t => coHam(o, t) && !!o.call(t));
function biChe() {                                            // trung tâm điều khiển hay trung tâm thông báo đang mở
  if (!boChe) { const c = canhNay(), chung = (ten, ...cach) => { const k = cls(ten); for (const s of cach) if (coHam(k, s)) return k.call(s); return null; }; boChe = [coHam(c, "controlCenterController") ? c.controlCenterController() : chung("SBControlCenterController", "sharedInstance"), chung("SBCoverSheetPresentationManager", "sharedInstanceForMainDisplay", "sharedInstance")]; }
  return thu("bị che", () => boChe.some(o => co1(o, "isVisible", "isPresented")), false);
}
function phu() { giauDen = Date.now() + 800; dong(true); if (chiaVc) dongChia(); if (noiK) noi.setHidden_(true); }
hook("SBControlCenterController", "_willPresent", (self, orig) => { if (bat) thu("trung tâm điều khiển", phu); orig(); });
hook("SBCoverSheetPresentationManager", "_prepareForPresentationTransitionForUserGesture:", (self, orig) => { if (bat) thu("trung tâm thông báo", phu); orig(); });
hook("SBFluidSwitcherViewController", "layoutStateTransitionCoordinator:transitionDidBeginWithTransitionContext:", (self, orig) => { orig(); if (bat && dangMo) thu("rời app", () => dong(true)); });

// ---------------- Nguồn + Tăng âm lượng ----------------
let bat = true;
function bamChup() { if (!bat) return false; if (dangMo) { chupThuong(); return true; } return mo(); }
if (!hook("SBCombinationHardwareButtonActions", "performTakeScreenshotAction", (self, orig) => { if (!thu("mở", bamChup, false)) orig(); })) {       // máy không có chỗ này thì đón ở bước sau của iOS
  log("0xShot: đón ở takeScreenshot"); hook("SpringBoard", "takeScreenshot", (self, orig) => { if (Date.now() < tuChup || !thu("mở", bamChup, false)) orig(); });
}
onPost("vn.thinh.0xshot.mo", () => { if (bat) thu("mở", () => { if (dangMo) dong(); else mo(); }); });       // để tweak khác hoặc phím tắt gọi

onPrefs(() => { chonTieng(); if (dangMo) datChu(); });
onSwitch(on => { bat = !!on; if (!on) { dong(true); dongChia(); dongNoi(); } });
log("0xShot 0.1: đã chạy");
