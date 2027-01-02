// 0xShot 0.5 - chụp một vùng màn hình hoặc chụp dài cả trang, rồi PiP, Copy, Lưu ảnh, Chia sẻ. GPLv3.
// Bấm Nguồn + Tăng âm lượng: màn hình đứng yên, kéo tay tới đâu chọn tới đó. Bấm lần nữa thì iOS chụp như thường, bấm Nguồn thì thoát.
// Chỗ bắt các nút học theo Triggr Lite của Jond_ie (https://github.com/project-dy/jinsb-repo). Cách giả ngón tay và lấy ảnh riêng của app
// trong phần chụp dài học theo Scroll automático của bernardojsm89 (https://github.com/bernardojsm89/jinsb-tweaks), cả hai đều GPLv3.
// Ý tưởng khung cắt từ Snapper của Jontelang. Mã viết mới.
if (typeof newClass !== "function" || typeof onPost !== "function" || typeof callback !== "function" || typeof __jinsb === "undefined") throw new Error("0xShot cần jinsb 2.4.0 trở lên, và “Stay without jinsb” phải bật");
let loiCuoi = ""; const ghi = chu => { loiCuoi = chu; log("0xShot: " + chu); }, thu = (viec, fn, hong = null) => { try { return fn(); } catch (e) { ghi(viec + ": " + e); return hong; } };       // loiCuoi: lý do gần nhất, hiện kèm dòng báo lỗi để khỏi phải lục log
const T = __jinsb.tools, C = T.C, Tro = callback(() => { }).constructor, tho = v => T.keep(T.unwrap(v));       // Tro: một địa chỉ C; tho: địa chỉ của một đối tượng, sống khi còn giữ kết quả
const may = () => cls("UIApplication").sharedApplication(), coHam = (o, s) => !!o && !!o.call("respondsToSelector:", s);

// ---------------- ngôn ngữ ----------------
const CHU = {
  vi: { pip: "PiP", copy: "Copy", luu: "Lưu ảnh", chia: "Chia sẻ", ca: "Cả màn hình", dong: "Đóng", to: "Đổi cỡ", daCopy: "Đã copy", dangLuu: "Đang lưu", daLuu: "Đã lưu vào Ảnh", khongLuu: "Chưa lưu được. Bấm Chia sẻ rồi chọn Lưu hình ảnh", khongChup: "0xShot chưa chụp được màn hình này", loi: "Có lỗi, gửi log giúp mình",
    dai: "Chụp dài", dung: "Dừng", chuanBi: "Đang chuẩn bị", cuon: n => "Đang cuộn, đã ghép " + n + " màn hình", ghep: "Đang ghép ảnh", daiApp: "Chưa thấy app nào đang mở. Bấm Chụp dài lần nữa để vẫn chụp", daiDung: "Chụp dài cần để máy đứng", daiKhong: "Máy này chưa cho tweak tự cuộn", khongCuon: "Trang này không cuộn được", daiLech: "Dừng ở chỗ không ghép khớp" },
  en: { pip: "PiP", copy: "Copy", luu: "Save", chia: "Share", ca: "Full screen", dong: "Close", to: "Resize", daCopy: "Copied", dangLuu: "Saving", daLuu: "Saved to Photos", khongLuu: "Not saved. Tap Share, then Save Image", khongChup: "0xShot could not capture this screen", loi: "Something went wrong, please send the log",
    dai: "Scrolling", dung: "Stop", chuanBi: "Getting ready", cuon: n => "Scrolling, " + n + (n === 1 ? " screen" : " screens") + " so far", ghep: "Joining the image", daiApp: "No open app found. Tap Scrolling again to capture anyway", daiDung: "Scrolling capture works in portrait", daiKhong: "This device does not allow scrolling from a tweak", khongCuon: "This page does not scroll", daiLech: "Stopped where the page did not match" },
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
const coAnh = cg => [Number(C("CGImageGetWidth", cg)), Number(C("CGImageGetHeight", cg))];
let anh = null, tyLe = 3, daKe = false;                       // anh: { cg, w, h, thang }; thang: ảnh đã xoay sẵn theo giao diện
function chupMan() {
  for (const [ten, cach] of CACH) {
    const luc = Date.now(), cg = thu("chụp bằng " + ten, cach, 0n); if (!cg) continue;
    const [w, h] = coAnh(cg); if (w < 200 || h < 200) { log("0xShot: ảnh từ " + ten + " quá nhỏ, " + w + "x" + h); C("CGImageRelease", cg); continue; }
    if (!daKe) { daKe = true; log("0xShot: chụp bằng " + ten + ", " + w + "x" + h + ", " + (Date.now() - luc) + " ms, màn hình " + man.join("x") + " hướng " + xoay); }
    const [W, H] = dung(), thang = W < H !== w < h; anh = { cg, w, h, thang }; tyLe = w / (thang ? man[0] : W); return true;
  }
  return false;
}
function nhaAnh() {
  if (lopAnh) T.m(lopAnh.p, "setContents:", 0n); if (anh) C("CGImageRelease", anh.cg); anh = null; after(0.8, () => { if (!dangMo) donRac(); });
}
const donRac = () => thu("dọn bộ nhớ", () => { const c = T.m(T.CLASS("JSContext"), "currentContext"); if (c) C("JSGarbageCollect", T.m(c, "JSGlobalContextRef")); });

// ---------------- cắt ----------------
let veViec = null; const khoi = callback(() => { const v = veViec; veViec = null; if (v) v(); });       // một khối dùng mãi: jinsb không bỏ khối nào đã tạo
function cat([x, y, w, h]) {                                  // vùng chọn -> { du: dữ liệu PNG, hinh: UIImage, co: cỡ theo điểm }
  const f = cls("UIGraphicsImageRendererFormat").preferredFormat(); f.setScale_(tyLe); f.setOpaque_(true); f.setPreferredRange_(2);
  const ve = cls("UIGraphicsImageRenderer").alloc().initWithSize_format_([w - 0.001, h - 0.001], f), goc = cls("UIImage").imageWithCGImage_scale_orientation_(new Tro(anh.cg), tyLe, anh.thang ? 0 : CHIEU[xoay]); let xong = false;       // bớt một chút để không dư ra một hàng trống
  veViec = () => { goc.drawInRect_([-x, -y, man[0], man[1]]); xong = true; };
  const du = ve.PNGDataWithActions_(khoi), n = du ? Number(du.length()) : 0; if (!xong || !n) throw new Error("không vẽ được ảnh cắt (" + xong + ", " + n + ")");
  return { du, hinh: cls("UIImage").imageWithData_scale_(du, tyLe), co: [w, h], n, kieu: "public.png" };
}

// ---------------- màu, chữ, hình ----------------
const mau = (hex, a = 1) => cls("UIColor").colorWithRed_green_blue_alpha_(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255, a);
const co = (to, dam = 0) => cls("UIFont").systemFontOfSize_weight_(to, dam), TRANG = mau("FFFFFF"), TRONG = cls("UIColor").clearColor(), NEN = mau("2C2E36", 0.95), VIEN = mau("FFFFFF", 0.14);
const hinh = (to, ...ten) => { for (const t of ten) { const h = cls("UIImage").systemImageNamed_withConfiguration_(t, cls("UIImageSymbolConfiguration").configurationWithPointSize_weight_(to, 5)); if (h) return h; } return null; };
const rung = (kieu = 0) => { if (pref("rung") === false) return; try { cls("UIImpactFeedbackGenerator").alloc().initWithStyle_(kieu).impactOccurred(); } catch (e) { } };
function muot(giay, fn) { const V = cls("UIView"); V.beginAnimations_context_(null, null); V.setAnimationDuration_(giay); V.setAnimationCurve_(2); fn(); V.commitAnimations(); }

// ---------------- khung cắt ----------------
let cua = null, anhV = null, lopAnh = null, lop = null, cham = null, khungV = null, coNhan = null, vien = null, hang = [], nutVien = [], nutHuy = null, vachHuy = null, rongVien = 340, gocV = [], canhV = [], vachV = null, xem = null, xemAnh = null;
let dangMo = false, vung = null, sanCo = null, keoTu = null, batCham = null, hienGoc = true, dungCanh = null, dangLam = false, lanMo = 0, chuCo = "";
const V = () => cls("UIView").alloc();
function nenVien(v, r) { v.setBackgroundColor_(NEN); v.layer().setCornerRadius_(r); v.layer().setBorderWidth_(1); v.layer().setBorderColor_(VIEN.CGColor()); }
function nhan(to, dam, giua) { const l = cls("UILabel").alloc().init(); l.setFont_(co(to, dam)); l.setTextColor_(TRANG); if (giua) l.setTextAlignment_(1); return l; }
function nut(viec) { const b = cls("UIButton").buttonWithType_(0); b.addTarget_action_forControlEvents_(lop, viec, 64); return b; }
function hinhV(h, f) { const v = cls("UIImageView").alloc().initWithFrame_(f); v.setImage_(h); v.setTintColor_(TRANG); v.setContentMode_(4); return v; }
function dungKhung(canh) {
  const W = cls("UIWindow"); cua = W.alloc().initWithWindowScene_(canh); cua.setWindowLevel_(1102); cua.setBackgroundColor_(TRONG); cua.setAccessibilityIdentifier_("0xshot");
  anhV = V().initWithFrame_([0, 0, 100, 100]); cua.addSubview_(anhV); lopAnh = tho(anhV.layer());
  lop = Lop.alloc().initWithFrame_([0, 0, 100, 100]); cua.addSubview_(lop);
  cham = V().initWithFrame_([0, 0, 100, 100]); cham.setAutoresizingMask_(18); lop.addSubview_(cham);
  const g = cls("UILongPressGestureRecognizer").alloc().initWithTarget_action_(lop, "os_keo:"); g.setMinimumPressDuration_(0); cham.addGestureRecognizer_(g);       // nhận ngay lúc chạm, đúng chỗ ngón tay đặt xuống

  // Khung là một ô chứa: đổi cỡ nó thì phần tối, vạch và bốn góc tự theo. Phần tối là viền rất dày của một ô đúng bằng vùng chọn, chưa chọn gì thì tối hết.
  khungV = V().initWithFrame_([0, 0, 200, 200]); khungV.setUserInteractionEnabled_(false); lop.addSubview_(khungV);
  const toi = V().initWithFrame_([-3000, -3000, 6200, 6200]); toi.setAutoresizingMask_(18); toi.layer().setBorderWidth_(3000); toi.layer().setBorderColor_(mau("08090E", 0.72).CGColor()); khungV.addSubview_(toi);
  vachV = V().initWithFrame_([-1.5, -1.5, 203, 203]); vachV.setAutoresizingMask_(18); vachV.layer().setBorderWidth_(1.5); vachV.layer().setBorderColor_(TRANG.CGColor()); khungV.addSubview_(vachV);
  gocV = [[0, 0, 36], [1, 0, 33], [0, 1, 12], [1, 1, 9]].map(([x, y, giu]) => {
    const o = V().initWithFrame_([x ? 173 : -7, y ? 173 : -7, 34, 34]), t = V().initWithFrame_([x ? -46 : 0, y ? -46 : 0, 80, 80]); o.setClipsToBounds_(true); o.setAutoresizingMask_(giu);
    t.layer().setBorderWidth_(5); t.layer().setCornerRadius_(20); t.layer().setBorderColor_(TRANG.CGColor()); o.addSubview_(t); khungV.addSubview_(o); return o;
  });
  canhV = [[32, 5], [32, 5], [5, 32], [5, 32]].map(([w, h]) => { const t = V().initWithFrame_([0, 0, w, h]); t.setBackgroundColor_(TRANG); t.layer().setCornerRadius_(2.5); khungV.addSubview_(t); return t; });

  coNhan = nhan(14, 0.3, true); coNhan.setFont_(cls("UIFont").monospacedDigitSystemFontOfSize_weight_(14, 0.3)); coNhan.setBackgroundColor_(NEN); coNhan.setClipsToBounds_(true); coNhan.layer().setCornerRadius_(13); coNhan.setFrame_([0, 0, 116, 26]); lop.addSubview_(coNhan);
  vien = V().initWithFrame_([0, 0, 340, 74]); nenVien(vien, 26); lop.addSubview_(vien);
  nutVien = [["pip", "os_pip:", "rectangle.inset.bottomright.filled", "pip.enter"], ["copy", "os_copy:", "doc.on.doc"], ["luu", "os_luu:", "square.and.arrow.down"], ["chia", "os_chia:", "square.and.arrow.up"]].map(([k, viec, ...ten], i) => {
    const b = nut(viec), h = hinhV(hinh(20, ...ten), [0, 9, 81, 32]), l = nhan(13, 0.1, true); b.setFrame_([8 + 81 * i, 0, 81, 74]); l.setFrame_([0, 45, 81, 18]); b.addSubview_(h); b.addSubview_(l); vien.addSubview_(b); return [k, b, l, h];
  });
  vachHuy = V().initWithFrame_([0, 18, 1, 38]); vachHuy.setBackgroundColor_(mau("FFFFFF", 0.18)); vien.addSubview_(vachHuy); nutHuy = nut("os_dong:"); nutHuy.addSubview_(hinhV(hinh(17, "xmark"), [0, 0, 52, 74])); vien.addSubview_(nutHuy);       // hủy nằm sát nút Chia sẻ, khỏi với tay xuống đáy
  hang = [["dai", "os_dai:", "rectangle.expand.vertical", "arrow.down"], ["ca", "os_ca:", "camera"]].map(([k, viec, ...ten]) => { const b = nut(viec), l = nhan(16, 0.1); nenVien(b, 27); b.addSubview_(hinhV(hinh(18, ...ten), [14, 11, 32, 32])); b.addSubview_(l); lop.addSubview_(b); return [k, b, l]; });
  const d = nut("os_dong:"); nenVien(d, 27); d.addSubview_(hinhV(hinh(17, "xmark"), [0, 0, 54, 54])); lop.addSubview_(d); hang.push(["dong", d, null]);
  xem = cls("UIScrollView").alloc().initWithFrame_([0, 0, 100, 100]); xem.layer().setCornerRadius_(14); xem.setClipsToBounds_(true); xem.setBackgroundColor_(mau("202127")); xem.setHidden_(true); lop.addSubview_(xem);
  xemAnh = cls("UIImageView").alloc().initWithFrame_([0, 0, 100, 100]); xem.addSubview_(xemAnh);
}
const dayY = () => man[1] - (ngang() ? 78 : 102), tron = v => Math.round(v * tyLe) / tyLe;
function datHang() {                                          // chữ theo ngôn ngữ và hàng nút dưới đáy; chọn vùng rồi thì nút đóng chuyển lên viên nút; màn hình hẹp thì nút chụp thường chỉ còn hình
  rongVien = Math.min(376, man[0] - 16); const o = Math.floor((rongVien - 64) / 4); nutVien.forEach(([k, b, l, h], i) => { l.setText_(N[k]); b.setAccessibilityLabel_(N[k]); b.setFrame_([6 + o * i, 0, o, 74]); h.setFrame_([0, 9, o, 32]); l.setFrame_([0, 45, o, 18]); }); vachHuy.setFrame_([6 + o * 4, 18, 1, 38]); nutHuy.setFrame_([7 + o * 4, 0, 52, 74]); nutHuy.setAccessibilityLabel_(N.dong);
  const co = hang.filter(([k]) => !sanCo && (k !== "dong" || !vung)); for (const h of hang) h[1].setHidden_(!co.includes(h)); let rong = co.map(([k, b, l]) => { b.setAccessibilityLabel_(N[k]); if (!l) return 54; l.setText_(N[k]); return 74 + Math.ceil(l.sizeThatFits_([300, 30])[0]); });
  const tong = () => rong.reduce((a, b) => a + b, 0) + 10 * (rong.length - 1); if (tong() > man[0] - 20) rong = rong.map((r, i) => co[i][0] === "ca" ? 60 : r);
  let x = (man[0] - tong()) / 2; co.forEach(([k, b, l], i) => { b.setFrame_([x, dayY(), rong[i], 54]); if (l) { l.setHidden_(rong[i] < 74); l.setFrame_([54, 12, Math.max(0, rong[i] - 74), 30]); } x += rong[i] + 10; });
}
function bayGoc(hien) { if (hien === hienGoc) return; hienGoc = hien; for (const o of gocV) o.setHidden_(!hien); }
function datKhung() {                                         // chỗ của khung và số đo: chạy theo ngón tay nên gọi càng ít càng tốt
  if (!vung) { khungV.setFrame_([-60, -60, 0, 0]); return; }
  const [x, y, w, h] = vung; khungV.setFrame_(vung); bayGoc(w > 52 && h > 52); const chu = Math.round(w * tyLe) + " × " + Math.round(h * tyLe); if (chu !== chuCo) { chuCo = chu; coNhan.setText_(chu); }
  coNhan.setCenter_([kep(x + w / 2, 66, man[0] - 66), y - 41 > (ngang() ? 4 : 54) ? y - 28 : Math.min(y + 28, man[1] - 30)]);
}
function datVien() {                                          // viên nút: dưới khung, hết chỗ thì lên trên, hết nữa thì vào trong
  const day = dayY() - 12; if (sanCo) { vien.setFrame_([(man[0] - rongVien) / 2, dayY() - 20, rongVien, 74]); return; } if (!vung) return;
  const [x, y, w, h] = vung, duoi = y + h + 20, tren = y - 74 - 48; vien.setFrame_([kep(x + w / 2 - rongVien / 2, 8, man[0] - rongVien - 8), duoi + 74 <= day ? duoi : tren >= (ngang() ? 8 : 58) ? tren : kep(y + h - 88, 58, day - 74), rongVien, 74]);
  const cho = [[w / 2, -4.5], [w / 2, h + 4.5], [-4.5, h / 2], [w + 4.5, h / 2]]; canhV.forEach((t, i) => { t.setCenter_(cho[i]); t.setHidden_((i < 2 ? w : h) < 110); });
}
const hienNut = ro => { for (const v of [vien, ...hang.map(h => h[1])]) v.setAlpha_(ro); };
function dangTay(co) { vachV.setHidden_(!co); if (co) for (const t of canhV) t.setHidden_(true); }       // lúc kéo: vạch mảnh quanh vùng; thả ra: bốn cạnh để nắm
const coVung = co => { vien.setHidden_(!co); coNhan.setHidden_(!co || !!sanCo); };

function batKeo([x, y]) {                                     // chưa có khung: vẽ từ chỗ chạm; có rồi: gần góc hay cạnh thì kéo góc, cạnh đó, bên trong thì dời cả khung, ngoài thì vẽ khung mới
  if (!vung) return { tu: [x, y], goc: null, moi: true }; const [L, t, w, h] = vung, R = L + w, B = t + h, tw = Math.min(28, w / 3), th = Math.min(28, h / 3), trong = x > L - 34 && x < R + 34 && y > t - 34 && y < B + 34;
  const k = { tu: [x, y], goc: vung, moi: false, l: false, r: false, t: false, b: false };
  if (trong) { k.l = x < L + tw; k.r = !k.l && x > R - tw; k.t = y < t + th; k.b = !k.t && y > B - th; } else k.moi = true;
  return k;
}
function theoKeo(k, [x, y]) {
  const [W, H] = man, dx = x - k.tu[0], dy = y - k.tu[1]; let [L, t, w, h] = k.goc || [0, 0, 0, 0], R = L + w, B = t + h; const IT = 44;
  if (k.moi) { const a = [kep(k.tu[0], 0, W), kep(k.tu[1], 0, H)], b = [kep(x, 0, W), kep(y, 0, H)]; if (Math.hypot(dx, dy) < 8 && !k.da) return; if (!k.da) { k.da = true; coNhan.setHidden_(false); } L = Math.min(a[0], b[0]); R = Math.max(a[0], b[0]); t = Math.min(a[1], b[1]); B = Math.max(a[1], b[1]); }
  else if (k.l || k.r || k.t || k.b) { if (k.l) L = kep(L + dx, 0, R - IT); if (k.r) R = kep(R + dx, L + IT, W); if (k.t) t = kep(t + dy, 0, B - IT); if (k.b) B = kep(B + dy, t + IT, H); }
  else { const nx = kep(L + dx, 0, W - w), ny = kep(t + dy, 0, H - h); R = nx + w; B = ny + h; L = nx; t = ny; }
  const hit = v => v < 5 ? 0 : v; L = hit(L); t = hit(t); if (W - R < 5) R = W; if (H - B < 5) B = H; L = tron(L); t = tron(t); vung = [L, t, tron(R) - L, tron(B) - t]; datKhung();       // sát mép thì dính luôn vào mép
}
function keo(g) {
  const b = Number(g.state()), p = g.locationInView_(lop); if (batCham) { if (b === 1) batCham(p); return; } if (!dangMo || dangLam || sanCo) { keoTu = null; return; }
  if (b === 1) { keoTu = batKeo(p); dangTay(true); muot(0.12, () => hienNut(0)); }
  else if (b === 2 && keoTu) theoKeo(keoTu, p);
  else if (b > 2 && keoTu) { if (!vung || vung[2] < 24 || vung[3] < 24) vung = keoTu.goc; const cu = keoTu.goc; keoTu = null; dangTay(false); coVung(!!vung); if (!cu !== !vung) datHang(); datKhung(); datVien(); muot(0.16, () => hienNut(1)); }
}

// ---------------- mở, đóng ----------------
function mo() {                                               // trả về false thì để iOS chụp như thường
  if (dangMo || dai || khoa()) return false; const c = canhNay(); if (!c) return false; docMan(c); if (!(man[0] > 0 && man[1] > 0)) return false;
  if (chiaCua && !chiaCua.isHidden()) return false; if (tbCua) tbCua.setHidden_(true);
  if (!chupMan()) { chonTieng(); after(0.8, () => bao(N.khongChup)); return false; }
  if (!bay(c, null)) { nhaAnh(); return false; } return true;
}
function bay(c, k) {                                          // k: ảnh ghép sẵn để xem, không có thì là màn hình vừa chụp, chờ kéo tay chọn vùng
  const hong = thu("mở khung", () => {
    chonTieng(); if (!cua) dungKhung(c); else if (!c.isEqual_(cua.windowScene())) cua.setWindowScene_(c);
    const [W, H] = dung(); cua.setFrame_([0, 0, W, H]); xoayLai(anhV); if (anh && anh.thang) quay(anhV, ...man); else anhV.setFrame_([0, 0, W, H]); quay(lop, ...man); T.m(lopAnh.p, "setContents:", anh ? anh.cg : 0n);
    vung = null; sanCo = k; chuCo = ""; keoTu = null; dangLam = false; batCham = null; dangTay(false); for (const t of canhV) t.setHidden_(true); datHang(); coVung(!!k); datKhung(); datVien(); xem.setHidden_(!k); if (k) datXem(k); hienNut(1); lop.setAlpha_(0); cua.setAlpha_(1); cua.setHidden_(false); return false;
  }, true);
  if (hong) { if (cua) cua.setHidden_(true); sanCo = null; return false; }
  dangMo = true; const lan = ++lanMo; rung(1); muot(0.16, () => lop.setAlpha_(1)); const dau = [...man, xoay].join();
  dungCanh = every(0.5, () => { if (!dangMo || lan !== lanMo) return; if (khoa()) { dong(true); return; } const k = canhNay(); if (!k || !k.isEqual_(cua.windowScene())) { dong(true); return; } const b = k.screen().bounds(); if ([b[2], b[3], huong()].join() !== dau) dong(true); });       // khóa máy, xoay máy: đóng
  return true;
}
function datXem(k) {                                          // ảnh ghép: cuộn lên xuống để soát chỗ nối
  const tren = ngang() ? 16 : 70, cao = dayY() - 20 - 18 - tren, rong = Math.min(man[0] - 72, 330), h = Math.round(rong * k.co[1] / k.co[0]), hien = Math.min(cao, h);
  xem.setFrame_([(man[0] - rong) / 2, tren + (cao - hien) / 2, rong, hien]); xemAnh.setFrame_([0, 0, rong, h]); xemAnh.setImage_(k.hinh.imageByPreparingThumbnailOfSize_([rong * 2, h * 2]) || k.hinh); xem.setContentSize_([rong, h]); xem.setContentOffset_animated_([0, 0], false);
}
const xoayLai = v => v.setTransform_([1, 0, 0, 1, 0, 0]);
function dong(ngay) {
  if (!dangMo) return; dangMo = false; keoTu = null; dangLam = false; batCham = null; if (dungCanh) dungCanh(); dungCanh = null; const lan = lanMo;
  const het = () => { if (dangMo || lan !== lanMo) return; cua.setHidden_(true); xemAnh.setImage_(null); sanCo = null; nhaAnh(); };
  if (ngay) het(); else { muot(0.15, () => cua.setAlpha_(0)); after(0.18, het); }
}
let tuChup = 0;                                               // tới lúc này thì lần chụp là do 0xShot nhờ iOS
function chupThuong() { dong(true); tuChup = Date.now() + 1500; after(0.12, () => may().takeScreenshot()); }

// ---------------- chụp dài ----------------
// SpringBoard giả một ngón tay kéo trang, chụp riêng app (không dính thanh trạng thái hay nút của 0xShot), so hai ảnh liền nhau để biết trang
// đã đi đúng bao nhiêu điểm ảnh, rồi chỉ lấy phần mới lộ ra. Không có mã nào chạy trong app, không có gì gửi đi.
// Phần lấy ra luôn nằm ngay trên thanh đáy (kéo xuống) hoặc ngay dưới thanh đầu (kéo lên), nên hai thanh đó không bị lặp lại trong ảnh.
const XUONG = 1, DI = 2, LEN = 6, COT = 5, LE = 150, CAO_NHAT = 16000;       // COT: số cột của dấu vết; LE: phần đầu và cuối màn hình coi như đứng yên, theo điểm; CAO_NHAT: ảnh ghép cao hơn mức này (điểm ảnh) thì thu nhỏ
let dai = null, epDai = 0, mayTay = null, cachTay = null, tayXuong = null, dk = null, dkChu = null, dkNut = null, dkThanh = null, dkTien = null, xt = null, xtV = null;
const diaChi = v => v instanceof Tro ? v.p : BigInt(v || 0), con = d => dai === d && !d.huy, goi1 = (o, s, ...a) => coHam(o, s) ? o.call(s, ...a) : null;
// App đang mở: nghe iOS báo mỗi lần đổi app. Lúc tweak vừa chạy chưa có lần báo nào thì hỏi thử vài chỗ.
let manTruoc;                                                 // undefined: chưa biết, null: màn hình chính hay màn hình khóa
const tenCua = a => { const t = coHam(a, "bundleIdentifier") ? a.bundleIdentifier() : null; return t && String(t) !== "com.apple.springboard" ? String(t) : null; };
const thanhList = v => { const a = v && coHam(v, "allObjects") ? v.allObjects() : v; if (!a) return []; if (Array.isArray(a)) return a; const n = coHam(a, "count") ? Number(a.count()) : 0; return Array.from({ length: n }, (_, i) => a.objectAtIndex_(i)); };
function canhDangMo() {                                       // cảnh của các app đang ở phía trước
  const q = goi1(may(), "sceneManager"); for (const t of ["externalForegroundApplicationSceneHandles", "externalApplicationSceneHandles"]) { const l = thanhList(goi1(q, t)).filter(h => { const c = goi1(h, "sceneIfExists"), d = c ? goi1(c, "settings") : null; return !!c && !!goi1(c, "isValid") && (!coHam(d, "isForeground") || !!d.isForeground()); }); if (l.length) return l; } return [];
}
function appTruoc() {
  if (manTruoc) return manTruoc;
  for (const [cach, hoi] of [["sb_frontmostApplication", () => tenCua(goi1(may(), "sb_frontmostApplication"))], ["_accessibilityFrontMostApplication", () => tenCua(goi1(may(), "_accessibilityFrontMostApplication"))], ["cảnh phía trước", () => { for (const h of canhDangMo()) { const t = tenCua(goi1(h, "application")); if (t) return t; } return null; }]]) { const t = thu("hỏi " + cach, hoi); if (t) return t; }
  return null;
}
hook("SpringBoard", "frontDisplayDidChange:", (self, orig, man_) => { orig(); thu("đổi app", () => { const t = tenCua(man_); manTruoc = t; if (dai && t !== dai.ten && (t || dai.ten)) huyDai("đổi app"); }); });

// ---- ngón tay ----
const CACH_TAY = [["phan", true], ["phan", false], ["diem", true], ["diem", false], ["anh", true], ["anh", false]];
function ngon([don, he], kieu, x, y) {
  const cho = don === "phan" ? [x / man[0], y / man[1]] : don === "anh" ? [x * tyLe, y * tyLe] : [x, y], e = cls("AXEventRepresentation").call("touchRepresentationWithHandType:location:", kieu, cho); if (!e) throw new Error("không tạo được chạm");
  if (coHam(e, "setIsGeneratedEvent:")) e.setIsGeneratedEvent_(true); tayXuong = kieu === LEN ? null : [[don, he], x, y]; mayTay.call("postEvent:systemEvent:", e, he);
}
const nhacTay = () => { if (tayXuong) thu("nhấc tay", () => ngon(tayXuong[0], LEN, tayXuong[1], tayXuong[2])); tayXuong = null; };
function thuTay(xong) {                                       // iOS nhận toạ độ kiểu nào thì dò ngay trên lớp phủ của 0xShot, app không hay biết
  if (!mayTay) {
    if (!cls("AXBackBoardServer") || !cls("AXEventRepresentation")) goi1(cls("NSBundle").bundleWithPath_("/System/Library/PrivateFrameworks/AccessibilityUtilities.framework"), "load");
    const m = goi1(cls("AXBackBoardServer"), "server"); if (!coHam(m, "postEvent:systemEvent:") || !coHam(cls("AXEventRepresentation"), "touchRepresentationWithHandType:location:")) { ghi("chụp dài: máy không có AXBackBoardServer"); xong(null); return; } mayTay = m;
  }
  if (cachTay) { xong(cachTay); return; } const x = Math.round(man[0] / 2), y = Math.round(man[1] * 0.45); let trung = null; batCham = p => { trung = p; };
  const buoc = i => {
    if (!dangMo) { nhacTay(); return; } if (i >= CACH_TAY.length) { batCham = null; ghi("chụp dài: iOS không nhận chạm giả"); xong(null); return; } trung = null;
    if (!thu("chạm thử", () => { ngon(CACH_TAY[i], XUONG, x, y); return true; }, false)) { buoc(i + 1); return; }
    after(0.12, () => { nhacTay(); const t = trung; after(0.06, () => { if (t && Math.abs(t[0] - x) < 20 && Math.abs(t[1] - y) < 20) { cachTay = CACH_TAY[i]; batCham = null; log("0xShot: chụp dài: chạm giả kiểu " + cachTay.join(" ")); xong(cachTay); } else buoc(i + 1); }); });
  };
  buoc(0);
}
function cuon(d, dai_, xong) {                                // kéo một quãng rồi đứng lại một chút mới nhấc: trang không trôi tiếp
  const x = man[0] * d.x, y0 = man[1] * 0.5 + d.chieu * dai_ / 2, luc = Date.now(); let giu = 0, y = y0; const di = s => y0 - d.chieu * (12 + (dai_ - 12) * (1 - (1 - s) * (1 - s)));
  const nhip = () => {
    if (!con(d)) { nhacTay(); return; } const s = Math.min(1, (Date.now() - luc) / 420), het = s >= 1 || d.dung; if (!thu("kéo", () => { if (!het) y = di(s); else if (!d.dung) y = di(1); ngon(cachTay, DI, x, y); return true; }, false)) { nhacTay(); ketDai(d, "không kéo được"); return; }
    if (het && ++giu > 5) { nhacTay(); xong(); return; } after(0.02, nhip);
  };
  if (!thu("kéo", () => { ngon(cachTay, XUONG, x, y0); return true; }, false)) { nhacTay(); ketDai(d, "không kéo được"); return; } after(0.02, nhip);
}

// ---- ảnh của riêng app ----
function canhApp(ten) {
  const m = goi1(cls("FBSceneManager"), "sharedInstance"), s = goi1(m, "sceneWithIdentifier:", "sceneID:" + ten + "-default"); if (s && s.isValid()) return s;
  const la = l => l.map(h => goi1(h, "sceneIfExists")).find(k => k && k.isValid()) || null;
  return la(canhDangMo().filter(h => tenCua(goi1(h, "application")) === ten)) || la(thanhList(goi1(goi1(may(), "sceneManager"), "externalApplicationSceneHandlesForBundleIdentifiers:", [ten])));
}
function chupApp(ten) {
  const s = canhApp(ten); if (!s) throw new Error("không có cảnh của " + ten); let c = goi1(s, "prui_snapshotContextConfiguredWithOptions:", 0) || goi1(s, "snapshotContext"); if (!c && cls("FBSceneSnapshotContext")) c = cls("FBSceneSnapshotContext").alloc().initWithScene_(s); if (!c) throw new Error("không có ngữ cảnh chụp");
  goi1(c, "setFrame:", [0, 0, ...man]); goi1(c, "setScale:", tyLe); let a = null; for (const t of ["prui_createSnapshotWithContext:", "pruis_createSnapshotWithContext:", "createSnapshotWithContext:"]) if (!a) a = goi1(s, t, c); if (!a) throw new Error("không tạo được ảnh chụp");
  a.capture(); const cg = diaChi(a.CGImage()); if (!cg) throw new Error("ảnh chụp trống"); C("CGImageRetain", cg);
  return { cg, nha: () => { const io = goi1(a, "IOSurface") || goi1(a, "fallbackIOSurface"); if (io) goi1(io, "setPurgeable:oldState:", 1, null); } };       // iOS lấy lại bộ nhớ ngay, không chờ JavaScript dọn
}
function dungKhungHinh({ cg, nha }) {
  const [w, h] = coAnh(cg); let song = true, caoV = null; const tha = () => { if (!song) return; song = false; C("CGImageRelease", cg); if (nha) thu("trả bộ nhớ", nha); };
  try { if (w < 200 || h <= w) throw new Error("ảnh lạ, " + w + "x" + h); const t = dauVet(cg, man[1]), thap = new Uint8Array(man[1] * COT); for (let y = 0, i = 0; y < man[1]; y++) for (let x = 0; x < COT; x++) thap[i++] = t(x, y); return { cg, w, h, thap, tha, cao: () => caoV || (caoV = dauVet(cg, h)) }; } catch (e) { tha(); throw e; }
}
function layHinh(d, xong) {                                   // ảnh riêng của app; iOS không cho thì giấu nút của 0xShot đi rồi chụp cả màn hình
  if (d.cach !== 2) { const k = thu("ảnh app", () => dungKhungHinh(chupApp(d.ten))); if (k) { if (!d.cach) log("0xShot: chụp dài: ảnh riêng của app, " + k.w + "x" + k.h); d.cach = 1; xong(k); return; } if (d.cach === 1) { xong(null); return; } d.cach = 2; log("0xShot: chụp dài: dùng ảnh cả màn hình"); }
  d.chupMan = true; dk.setHidden_(true); xt.setHidden_(true); if (noi) noi.setHidden_(true);
  after(0.08, () => { if (!con(d)) return; let k = null; for (const [ten, cach] of CACH) if (!k) { const cg = thu("chụp bằng " + ten, cach, 0n); if (cg) k = thu("ảnh", () => dungKhungHinh({ cg })); } dk.setHidden_(false); xt.setHidden_(!d.phan.length); xong(k); });
}

// ---- so hai ảnh ----
// Dấu vết của một ảnh: ép bề ngang còn vài cột, giữ nguyên chiều cao. Trang cuộn bao nhiêu thì dấu vết trượt bấy nhiêu.
const SO = (() => { const v = new Uint8Array(128), c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; for (let i = 0; i < 64; i++) v[c.charCodeAt(i)] = i; return v; })();
const veCo = (w, h, goc) => { const f = cls("UIGraphicsImageRendererFormat").preferredFormat(); f.setScale_(1); f.setOpaque_(true); f.setPreferredRange_(2); return cls("UIGraphicsImageRenderer").alloc().initWithSize_format_([w, h], f); };
function dauVet(cg, cao) {
  const goc = cls("UIImage").imageWithCGImage_scale_orientation_(new Tro(cg), 1, 0), ve = veCo(COT, cao); veViec = () => goc.drawInRect_([0, 0, COT, cao]);
  const a = ve.imageWithActions_(khoi), p = a ? diaChi(a.CGImage()) : 0n; if (!p) throw new Error("không có dấu vết"); const hang = Number(C("CGImageGetBytesPerRow", p)), bit = Number(C("CGImageGetBitsPerPixel", p)); if (bit !== 32) throw new Error("dấu vết " + bit + " bit");
  const o = C("CGDataProviderCopyData", C("CGImageGetDataProvider", p)); if (!o) throw new Error("không đọc được dấu vết"); const du = T.wrap(T.nativeAt(o)); C("CFRelease", o); const s = du.base64EncodedStringWithOptions_(0);
  return (x, y) => { const i = y * hang + x * 4 + 1, k = i % 3, q = (i - k) / 3 * 4; return k === 0 ? SO[s.charCodeAt(q)] << 2 | SO[s.charCodeAt(q + 1)] >> 4 : k === 1 ? (SO[s.charCodeAt(q + 1)] & 15) << 4 | SO[s.charCodeAt(q + 2)] >> 2 : (SO[s.charCodeAt(q + 2)] & 3) << 6 | SO[s.charCodeAt(q + 3)]; };
}
// A: ảnh đang ở chỗ cao hơn của trang, B: ảnh ở chỗ thấp hơn. Trang đi s điểm thì hàng y của B chính là hàng y + s của A.
// Chỉ nhìn phần giữa, và chia sai khác cho độ nhiều nét của chính vùng đó: hai mảng trắng trơn giống nhau không nói lên điều gì.
const vaiTro = (truoc, nay, d) => d.chieu > 0 ? [truoc, nay] : [nay, truoc];
function soKhop(truoc, nay, d, doan) {                        // trang đã đi bao nhiêu điểm ảnh; quanh 0 là đứng yên, âm là nảy ngược lại, null là không nhận ra
  const [P, Q] = vaiTro(truoc, nay, d), A = P.thap, B = Q.thap, H = man[1], tl = nay.h / H, tren = d.tren, day = H - d.duoi, nhat = Math.min(day - tren - 90, Math.round(doan * 1.25) + 30), net = new Float64Array(H + 1), tran_ = new Float64Array(H);
  for (let y = 0; y < H; y++) { let t = 0; if (y < H - 2) for (let x = 0; x < COT; x++) t += Math.abs(B[y * COT + x] - B[(y + 2) * COT + x]); net[y + 1] = net[y] + t; }
  for (let y = 0; y < H; y++) { const a = Math.max(0, y - 6), b = Math.min(H, y + 7); tran_[y] = (net[b] - net[a]) / (b - a) * 1.5 + 2 * COT; }       // một hàng lệch tối đa bằng ngần này: chỗ có video hay thanh đứng yên không lấn át phần còn lại
  const gia = (s, tran) => {                                  // dở hơn mức đang có thì bỏ ngang cho nhanh
    const a = Math.max(tren, tren - s), b = Math.min(day, day - s), n = net[b] - net[a]; if (b - a < 60 || n / ((b - a) * COT) < 0.4) return 9; const muc = tran * n; let t = 0;
    for (let y = a; y < b; y += 2) { const p = y * COT, q = (y + s) * COT; let h = 0; for (let x = 0; x < COT; x++) h += Math.abs(A[q + x] - B[p + x]); t += h > tran_[y] ? tran_[y] : h; if (t * 2 > muc) return tran + 1; } return t * 2 / n;
  };
  let hay = 0, it = 9; const xet = s => { if (s < -70 || s > nhat) return; const xa = 1 + Math.abs(s - doan) / 4000, g = gia(s, it / xa) * xa; if (g < it) { it = g; hay = s; } };
  xet(0); for (let i = 0; i <= nhat + 70; i++) { xet(Math.round(doan) + i); xet(Math.round(doan) - i - 1); }
  if (it > 0.95) { ghi("chụp dài: không khớp, tốt nhất " + hay + " giá " + it.toFixed(2)); return null; }
  const a = P.cao(), b = Q.cao(), goc = Math.round(hay * tl), y0 = Math.round(Math.max(tren, tren - hay) * tl) + 6, y1 = Math.round(Math.min(day, day - hay) * tl) - 8, nhay = Math.max(1, Math.floor((y1 - y0) / 190)), soi = []; let nho = 1e9, ra = goc;       // rồi soi lại đúng từng điểm ảnh
  for (let y = y0; y < y1; y += nhay) { let t = 0; for (let x = 0; x < COT; x++) t += Math.abs(b(x, y) - b(x, y + 5)) + Math.abs(b(x, y) - b(x, y - 5)); soi.push([y, t]); }
  const lech = (y, s) => { let t = 0; for (let x = 0; x < COT; x++) t += Math.abs(a(x, y + s) - b(x, y)); return t; };
  for (let s = goc - 4; s <= goc + 4; s++) { let t = 0; for (const [y, n] of soi) { t += Math.min(lech(y, s), n + 2 * COT); if (t >= nho) break; } if (t < nho) { nho = t; ra = s; } }
  let co = 0, dung = 0; for (const [y, n] of soi) if (n > 2 * COT) { co++; if (lech(y, ra) < Math.max(n * 0.35, COT)) dung++; }       // chỉ tin khi quá nửa số hàng có nét trùng nhau thật; vùng gần như trơn thì phải trùng hết và đúng quãng ngón tay đã kéo
  if (co < 6 ? dung < Math.max(1, co) || Math.abs(ra / tl - doan) > 15 : dung < co * 0.55) { ghi("chụp dài: không khớp, chỗ " + ra + " chỉ trùng " + dung + "/" + co); return null; } return ra;
}
function doThanh(truoc, nay, d, s) {                          // thanh đầu và thanh đáy cao bao nhiêu: hàng sâu nhất còn đứng yên rõ ràng, tức là giống chính nó mà khác hàng lẽ ra trượt tới
  const [P, Q] = vaiTro(truoc, nay, d), A = P.thap, B = Q.thap, H = man[1], k = Math.round(s / (nay.h / H)), CUA = 14, toi = Math.floor(H * 0.45);
  const lech = (M, a, N, b) => { if (a < 0 || b < 0 || a >= H || b >= H) return 60; let t = 0; for (let x = 0; x < COT; x++) t += Math.abs(M[a * COT + x] - N[b * COT + x]); return t; };
  const tim = (yen, di, het) => { let sau = 0; for (let y = 0; y < Math.min(toi, het); y += 2) { let a = 0, b = 0; for (let i = 0; i < CUA; i += 2) { a += yen(y + i); b += di(y + i); } if (b > CUA * COT * 1.5 && a < b * 0.4) sau = y + CUA; } return sau; };
  const tren = Math.max(LE, tim(y => lech(A, y, B, y), y => lech(B, y, A, y + k), H - d.duoi - k - CUA) + 16), duoi = Math.max(LE, tim(y => lech(A, H - 1 - y, B, H - 1 - y), y => lech(A, H - 1 - y, B, H - 1 - y - k), H - d.tren - k - CUA) + 16);
  return H - tren - duoi >= 200 ? [tren, duoi] : [d.tren, d.duoi];
}
function catDoan(k, y, cao) {                                 // một dải của ảnh, giữ bằng PNG cho nhẹ bộ nhớ
  if (cao < 1) return null; const goc = cls("UIImage").imageWithCGImage_scale_orientation_(new Tro(k.cg), 1, 0), ve = veCo(k.w, cao); veViec = () => goc.drawInRect_([0, -y, k.w, k.h]);
  const du = ve.PNGDataWithActions_(khoi); if (!du || !Number(du.length())) throw new Error("không cắt được đoạn"); const nho = cls("UIImage").imageWithData_(du).imageByPreparingThumbnailOfSize_([168, Math.max(1, Math.round(cao * 168 / k.w))]); return { du, cao, nho, v: null };
}

// ---- từng bước ----
function batDai() {
  if (!dangMo || dangLam || sanCo) return; rung(); loiCuoi = ""; if (ngang()) { bao(N.daiDung); return; } const ten = appTruoc(); log("0xShot: chụp dài: app " + (ten || "không rõ") + (manTruoc === undefined ? ", chưa nghe iOS báo lần nào" : ""));
  if (!ten && manTruoc === null && Date.now() > epDai) { epDai = Date.now() + 15000; bao(N.daiApp); return; } epDai = 0; dangLam = true;       // không rõ app nào thì vẫn làm, chỉ là chụp cả màn hình thay vì chụp riêng app
  thuTay(w => { dangLam = false; if (!dangMo) return; if (!w) { baoLoi(N.daiKhong); return; } const c = canhNay(); dong(true); if (!c || !thu("chụp dài", () => { moDai(c, ten); return true; }, false)) { if (dai) huyDai("lỗi"); baoLoi(N.loi); } });
}
function moDai(c, ten) {
  const d = dai = { ten, chieu: 1, x: 0.62, tren: LE, duoi: LE, phan: [], tong: 0, truoc: null, buoc: 0, khong: 0, cach: ten ? 0 : 2, dung: false, huy: false, chupMan: false, thuc: null }; dungDk(c); noiDk(N.chuanBi, 0.03);
  d.thuc = thu("giữ màn hình sáng", () => goi1(goi1(may(), "idleTimerGlobalCoordinator"), "acquireIdleTimerDisableAssertionForReason:", "0xShot")); dk.setHidden_(false); const luc = Date.now(); d.luc = luc;
  after(0.35, () => { if (con(d)) layHinh(d, k => { if (!con(d)) { if (k) k.tha(); return; } if (!k) { ketDai(d, "không chụp được"); return; } d.truoc = k; d.toiDa = kep(Number(pref("manMax")) || 10, 2, 12) * k.h; buocDai(d); }); });
}
function buocDai(d) {
  if (!con(d)) return; if (d.dung || d.tong >= d.toiDa) { ketDai(d); return; } if (khoa()) { huyDai("khóa máy"); return; }
  const L = Math.round(d.buoc ? Math.min(man[1] * 0.46, (man[1] - d.tren - d.duoi) * 0.72) : man[1] * 0.28); cuon(d, L, () => { if (d.dung) { ketDai(d); return; } after(0.3, () => { if (con(d)) layHinh(d, k => xetDai(d, k, L - 10, false)); }); });
}
function xetDai(d, k, doan, lai) {
  if (!con(d)) { if (k) k.tha(); return; } if (!k) { ketDai(d, "không chụp được"); return; } let s = thu("so ảnh", () => soKhop(d.truoc, k, d, doan)); const tl = k.h / man[1];
  if (s === null && !d.buoc) { for (const duoi of [260, 360, 440]) if (s === null) { d.duoi = duoi; s = thu("so ảnh", () => soKhop(d.truoc, k, d, doan)); } if (s === null) d.duoi = LE; }       // bàn phím đang mở: nửa dưới đứng yên
  if (!lai && (s === null || s > 5 && s < doan * tl * 0.8)) { k.tha(); after(0.45, () => { if (con(d)) layHinh(d, m => xetDai(d, m, doan, true)); }); return; }       // đang nảy ở cuối trang, hay có gì đang động: chờ một nhịp rồi chụp lại
  if (s === null) { k.tha(); d.lech = true; ketDai(d, "không khớp"); return; }
  if (s < 6) { d.truoc.tha(); d.truoc = k; if (d.buoc) d.moc -= d.chieu * s; if (++d.khong < 2) { d.x = d.x > 0.5 ? 0.3 : 0.62; buocDai(d); return; } if (!d.buoc && d.chieu > 0) { d.chieu = -1; d.khong = 0; log("0xShot: chụp dài: đang ở cuối trang, chuyển sang kéo lên"); buocDai(d); return; } ketDai(d); return; }       // chưa đi được bước nào mà đã hết trang (khung chat): thử kéo ngược lên
  const ok = thu("ghép đoạn", () => {
    const cu = [d.tren, d.duoi], moi = doThanh(d.truoc, k, d, s); if (!d.buoc && moi.join() !== cu.join()) { [d.tren, d.duoi] = moi; const t = soKhop(d.truoc, k, d, s / tl); if (t > 5) s = t; else [d.tren, d.duoi] = cu; } else if (d.buoc) [d.tren, d.duoi] = moi;       // thanh cao thấp thế nào biết rồi thì so lại cho chắc
    const ra = []; if (!d.buoc) { const q = d.truoc; if (d.chieu > 0) { const b = k.h - Math.round(d.duoi * tl); ra.push(catDoan(q, 0, b)); d.moc = b; } else { const a = Math.round(d.tren * tl); ra.push(catDoan(q, a, k.h - a)); d.moc = a; } }
    // moc: hàng của ảnh trước mà phần đã lấy kết thúc ở đó. Trong ảnh này nó đã dời đi s, lấy tiếp từ đúng chỗ ấy tới thanh đáy (hoặc thanh đầu).
    const noi_ = d.moc - d.chieu * s, mep = d.chieu > 0 ? k.h - Math.round(d.duoi * tl) : Math.round(d.tren * tl), dau = d.chieu > 0 ? noi_ : mep, cao = Math.abs(mep - noi_); if (d.chieu > 0 ? noi_ < 90 * tl || noi_ > k.h : noi_ > k.h - 60 * tl || noi_ < 0) throw new Error("hở một đoạn, " + noi_);
    if ((mep - noi_) * d.chieu > 0) { ra.push(catDoan(k, dau, cao)); d.moc = mep; } else d.moc = noi_; for (const p of ra) themDoan(d, p); return true;
  }, false); if (!ok) { k.tha(); d.lech = true; ketDai(d, "không cắt được"); return; }
  d.khong = s < doan * tl * 0.6 ? 1 : 0; d.truoc.tha(); d.truoc = k; d.buoc++; noiDk(N.cuon(Math.max(1, Math.round(d.tong / k.h))), Math.min(1, d.tong / d.toiDa)); xepXt(d); donRac(); after(0.02, () => buocDai(d));
}
function themDoan(d, p) { if (!p) return; if (d.chieu > 0) d.phan.push(p); else d.phan.unshift(p); d.tong += p.cao; }
function ketDai(d, vi) {
  if (!con(d)) return; if (vi && khoa()) { huyDai("khóa máy"); return; } nhacTay(); if (vi) log("0xShot: chụp dài: dừng vì " + vi); const k = d.truoc;
  if (!d.phan.length) { donDai(d); if (vi) baoLoi(N.loi); else bao(d.dung ? N.dung : N.khongCuon); return; }
  noiDk(N.ghep, 1); after(0.06, () => {
    if (!con(d)) return; const w = k.w, tl = k.h / man[1], c = canhNay(), kq = thu("ghép", () => { themDoan(d, d.chieu > 0 ? catDoan(k, d.moc, k.h - d.moc) : catDoan(k, 0, d.moc)); return ghep(d.phan, w, d.tong, tl); });
    log("0xShot: chụp dài: " + d.buoc + " bước, " + (kq ? kq.px.join("x") + ", " + Math.round(kq.n / 1024) + " KB" : "hỏng") + ", " + Math.round((Date.now() - d.luc) / 1000) + " giây"); const lech = d.lech; donDai(d); if (!kq || !c) { baoLoi(N.loi); return; } docMan(c); if (bay(c, kq) && lech) bao(N.daiLech);
  });
}
function ghep(phan, w, tong, tl) {                            // mép mỗi đoạn rơi đúng vào điểm ảnh nên không có đường chỉ
  const f = Math.min(1, CAO_NHAT / tong), W = Math.round(w * f), H = Math.round(tong * f), ve = veCo(W, H); let y = 0;
  veViec = () => { for (const p of phan) { const a = Math.round(y * f), b = Math.round((y + p.cao) * f); cls("UIImage").imageWithData_(p.du).drawInRect_([0, a, W, b - a]); y += p.cao; } };
  const du = ve.call("JPEGDataWithCompressionQuality:actions:", 0.92, khoi), n = du ? Number(du.length()) : 0; if (!n || y !== tong) throw new Error("ảnh ghép hỏng (" + n + ", " + y + "/" + tong + ")"); return { du, hinh: cls("UIImage").imageWithData_scale_(du, tl * f), co: [w / tl, tong / tl], n, kieu: "public.jpeg", dai: true, px: [W, H] };
}
function donDai(d) { d.huy = true; if (dai === d) dai = null; nhacTay(); if (d.truoc) d.truoc.tha(); d.truoc = null; if (d.thuc) thu("thả giữ sáng", () => d.thuc.invalidate()); d.thuc = null; dk.setHidden_(true); xt.setHidden_(true); for (const p of d.phan) if (p.v) { p.v.removeFromSuperview(); p.v = null; } d.phan = []; after(0.8, () => { if (!dai) donRac(); }); }
function huyDai(vi) { const d = dai; if (!d) return; log("0xShot: chụp dài: bỏ vì " + vi); donDai(d); }

// ---- thanh báo tiến độ và ảnh đang dài ra ----
function dungDk(c) {
  if (!dk) {
    const W = man[0] - 32; dk = cls("UIWindow").alloc().initWithWindowScene_(c); dk.setWindowLevel_(1102); dk.setBackgroundColor_(TRONG); const v = V().initWithFrame_([0, 0, W, 76]); nenVien(v, 28); dk.addSubview_(v);
    dkChu = nhan(16, 0.23); dkChu.setFrame_([20, 16, W - 130, 22]); dkChu.setAdjustsFontSizeToFitWidth_(true); v.addSubview_(dkChu); dkThanh = V().initWithFrame_([20, 48, W - 130, 6]); dkThanh.setBackgroundColor_(mau("FFFFFF", 0.2)); dkThanh.layer().setCornerRadius_(3); v.addSubview_(dkThanh); dkTien = V().initWithFrame_([0, 0, 6, 6]); dkTien.setBackgroundColor_(TRANG); dkTien.layer().setCornerRadius_(3); dkThanh.addSubview_(dkTien);
    dkNut = cls("UIButton").buttonWithType_(0); dkNut.addTarget_action_forControlEvents_(lop, "os_ngung:", 1); dkNut.setFrame_([W - 98, 14, 84, 48]); dkNut.setBackgroundColor_(TRANG); dkNut.layer().setCornerRadius_(24); dkNut.titleLabel().setFont_(co(16, 0.3)); dkNut.setTitleColor_forState_(mau("15161A"), 0); v.addSubview_(dkNut);       // 1: ăn ngay lúc chạm, vì khi còn một ngón tay giả trên màn hình iOS có thể không báo lúc nhấc
    xt = cls("UIWindow").alloc().initWithWindowScene_(c); xt.setWindowLevel_(1102); xt.setBackgroundColor_(TRONG); xt.setUserInteractionEnabled_(false); xtV = V().initWithFrame_([0, 0, 100, 290]); xtV.setBackgroundColor_(TRANG); xtV.setClipsToBounds_(true); xtV.layer().setCornerRadius_(14); xtV.layer().setBorderWidth_(2); xtV.layer().setBorderColor_(mau("15161A").CGColor()); xt.addSubview_(xtV);
  } else for (const w of [dk, xt]) if (!c.isEqual_(w.windowScene())) w.setWindowScene_(c);
  dk.setFrame_([16, man[1] - 108, man[0] - 32, 76]); dkNut.setTitle_forState_(N.dung, 0); xt.setHidden_(true);
}
function noiDk(chu, phan) { const r = dkThanh.bounds()[2]; dkChu.setText_(chu); muot(0.25, () => dkTien.setFrame_([0, 0, Math.max(6, r * phan), 6])); }
function xepXt(d) {
  const W = 84, day = d.tong * W / (d.phan.length ? d.truoc.w : 1), f = Math.min(1, Math.max(0.5, 270 / day)), w = W * f, h = Math.min(270, Math.ceil(day * f)); let y = 8 + (d.chieu > 0 ? Math.min(0, 270 - day * f) : 0);       // dài quá khung thì luôn thấy phần mới nhất for (const p of d.phan) { if (!p.v) { p.v = cls("UIImageView").alloc().initWithFrame_([0, 0, 1, 1]); p.v.setImage_(p.nho); xtV.addSubview_(p.v); } const c = p.cao * W / d.truoc.w * f; p.v.setFrame_([8 + (W - w) / 2, y, w, c]); y += c; }
  xt.setFrame_([man[0] - 116, man[1] - 124 - h - 16, 100, h + 16]); xtV.setFrame_([0, 0, 100, h + 16]); xt.setHidden_(false);
}

// ---------------- bốn việc ----------------
function lam(viec, fn) {                                      // cắt vùng đang chọn rồi giao cho fn
  if (!dangMo || dangLam || keoTu || !vung && !sanCo) return; dangLam = true; loiCuoi = ""; rung();
  const k = sanCo || thu("cắt", () => cat(vung)); if (!k || thu(viec, () => { fn(k); return true; }, false) !== true) { dangLam = false; if (k && viec === "lưu") baoLoi(N.khongLuu); else baoLoi(N.loi); }
}
const KHO = ["/var/mobile/Library/0xShot", "/var/mobile/Library/SpringBoard/0xShot", "/var/mobile/Library/Caches/0xShot"]; let kho = null;
function tepTam(k) {                                          // ảnh ghép lớn: ghi ra một tệp, lần sau đè lên
  const f = cls("NSFileManager").defaultManager(); if (!kho) kho = KHO.find(p => thu("thư mục " + p, () => f.createDirectoryAtPath_withIntermediateDirectories_attributes_error_(p, true, null, null) && f.isWritableFileAtPath_(p), false)); if (!kho) return null;
  const p = kho + "/0xShot.jpg"; return k.du.writeToFile_atomically_(p, true) ? p : null;
}
function chep(k) {                                            // như 0xClip: ảnh nhỏ đưa dữ liệu thẳng, ảnh ghép lớn đưa tệp, còn lại đưa UIImage
  const b = cls("UIPasteboard").generalPasteboard(); if (k.n <= 262144) { b.setData_forPasteboardType_(k.du, k.kieu); return; }
  const p = k.dai ? thu("tệp tạm", () => tepTam(k)) : null, n = p ? cls("NSItemProvider").alloc().initWithContentsOfURL_(cls("NSURL").fileURLWithPath_(p)) : null; if (n) b.setItemProviders_([n]); else b.setImage_(k.hinh);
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
const DAU = 34; let noi = null, noiV = null, noiCuon = null, noiAnh = null, noiTay = null, noiHinh = null, noiK = null, noiCho = null, noiRong = 0, noiKeo = null, noiChum = null, noiMan = "", noiBen = 0, dungNoi = null;
const tyNoi = () => noiK.co[1] / noiK.co[0], tyKhung = () => tyNoi() > 2.2 ? 1.5 : tyNoi();       // ảnh quá dài thì cửa sổ thấp hơn ảnh, bên trong cuộn được
const gioiRong = r => Math.round(kep(r, 100, Math.max(100, Math.min(man[0] - 16, (man[1] * (ngang() ? 0.86 : 0.78) - DAU) / tyKhung())))), kichNoi = () => [noiRong, Math.round(Math.max(30, noiRong * tyKhung())) + DAU];
function dungNoiV(canh) {
  noi = cls("UIWindow").alloc().initWithWindowScene_(canh); noi.setWindowLevel_(1099); noi.setBackgroundColor_(TRONG);
  noiV = V().initWithFrame_([0, 0, 240, 200]); noiV.setClipsToBounds_(true); noiV.setBackgroundColor_(mau("202127")); noiV.layer().setCornerRadius_(16); noiV.layer().setBorderWidth_(1); noiV.layer().setBorderColor_(VIEN.CGColor()); noi.addSubview_(noiV);
  noiCuon = cls("UIScrollView").alloc().initWithFrame_([0, DAU, 240, 200 - DAU]); noiCuon.setAutoresizingMask_(18); noiV.addSubview_(noiCuon); noiAnh = cls("UIImageView").alloc().initWithFrame_([0, 0, 240, 200 - DAU]); noiAnh.setContentMode_(1); noiCuon.addSubview_(noiAnh);
  for (const [k, viec, ten, f, giu] of [["copy", "os_noicopy:", "doc.on.doc", [2, 0, 42, DAU], 4], ["dong", "os_noidong:", "xmark", [198, 0, 42, DAU], 1]]) { const b = nut(viec); b.setFrame_(f); b.setAutoresizingMask_(giu); b.setAccessibilityLabel_(N[k]); b.addSubview_(hinhV(hinh(12, ten), [0, 0, 42, DAU])); noiV.addSubview_(b); }
  noiTay = V().initWithFrame_([0, 0, 40, 40]); const o = V().initWithFrame_([7, 7, 26, 26]); o.setBackgroundColor_(mau("202127", 0.8)); o.layer().setCornerRadius_(13); o.setUserInteractionEnabled_(false); noiTay.addSubview_(o); noiHinh = hinhV(null, [0, 0, 40, 40]); noiTay.addSubview_(noiHinh); noiTay.setAccessibilityLabel_(N.to); noiV.addSubview_(noiTay);
  const k = cls("UIPanGestureRecognizer").alloc().initWithTarget_action_(lop, "os_noikeo:"); k.setMaximumNumberOfTouches_(1); noiV.addGestureRecognizer_(k); noiV.addGestureRecognizer_(cls("UIPinchGestureRecognizer").alloc().initWithTarget_action_(lop, "os_noichum:"));
}
function veNoi() {                                            // khung, ảnh bên trong và chỗ của tay nắm
  const [w, h] = kichNoi(); noi.setFrame_(khung([...noiCho, w, h])); quay(noiV, w, h); noiAnh.setFrame_([0, 0, w, tyNoi() > 2.2 ? w * tyNoi() : h - DAU]); noiTay.setFrame_([noiBen > 0 ? 0 : w - 40, h - 40, 40, 40]);
}
function datNoi(truot) {                                      // không bao giờ ra ngoài màn hình; tay nắm nằm ở góc quay vào giữa màn hình
  noiRong = gioiRong(noiRong); const [w, h] = kichNoi(), ng = ngang(), le = ng ? 54 : 8; noiCho = [kep(noiCho[0], le, Math.max(le, man[0] - w - le)), kep(noiCho[1], ng ? 8 : 58, Math.max(58, man[1] - h - (ng ? 24 : 36)))];
  const ben = noiCho[0] + w / 2 > man[0] / 2 ? 1 : -1; if (ben !== noiBen) { noiBen = ben; noiHinh.setImage_(hinh(11, ben > 0 ? "arrow.up.right.and.arrow.down.left" : "arrow.up.left.and.arrow.down.right")); }
  if (truot) muot(0.2, veNoi); else veNoi(); noiCuon.setScrollEnabled_(tyNoi() > 2.2); noiCuon.setContentSize_([w, tyNoi() > 2.2 ? w * tyNoi() : h - DAU]);
}
function keoNoi(g) {                                          // nắm góc thì đổi cỡ, chỗ khác thì dời
  const b = Number(g.state()); if (!noiK) return; const p = g.locationInView_(noi), f = noi.frame(), x = f[0] + p[0], y = f[1] + p[1];
  if (b === 1) { const q = g.locationInView_(noiV), d = g.translationInView_(noiV), t = noiTay.frame(), a = q[0] - d[0], c = q[1] - d[1]; noiKeo = { x, y, cho: noiCho, rong: noiRong, co: a >= t[0] - 6 && a <= t[0] + 46 && c >= t[1] - 6 }; return; }
  if (b > 2) { if (!noiKeo) return; const co = noiKeo.co; noiKeo = null; if (!co) { const w = kichNoi()[0]; noiCho = [noiCho[0] + w / 2 < man[0] / 2 ? 0 : man[0], noiCho[1]]; } datNoi(true); return; }       // dời xong: nép vào cạnh gần hơn
  if (!noiKeo || noiChum) return; const c = Math.round(Math.cos(GOC[xoay])), s = Math.round(Math.sin(GOC[xoay])), ax = x - noiKeo.x, ay = y - noiKeo.y, dx = c * ax + s * ay, dy = -s * ax + c * ay;
  if (!noiKeo.co) { noiCho = [noiKeo.cho[0] + dx, noiKeo.cho[1] + dy]; noi.setFrame_(khung([...noiCho, ...kichNoi()])); return; }
  const n = noiBen > 0 ? -dx : dx, d = tyKhung() > 0.4 ? dy / tyKhung() : 0; noiRong = gioiRong(noiKeo.rong + (Math.abs(n) > Math.abs(d) ? n : d)); noiCho = [noiBen > 0 ? noiKeo.cho[0] + noiKeo.rong - noiRong : noiKeo.cho[0], noiKeo.cho[1]]; veNoi();       // cạnh đối diện đứng yên
}
function chumNoi(g) {                                         // chụm, mở hai ngón: đổi cỡ quanh tâm
  const b = Number(g.state()); if (!noiK) return; if (b === 1) { noiChum = { rong: noiRong, cho: noiCho }; return; } if (!noiChum) return; if (b > 2) { noiChum = null; datNoi(true); return; }
  const cu = noiChum.rong, r = gioiRong(cu * Number(g.scale())), k = tyKhung(); noiRong = r; noiCho = [noiChum.cho[0] + (cu - r) / 2, noiChum.cho[1] + (cu - r) * k / 2]; veNoi();
}
function moNoi(k) {
  const c = canhNay(); if (!c) throw new Error("không có cảnh"); if (!noi) dungNoiV(c); else if (!c.isEqual_(noi.windowScene())) noi.setWindowScene_(c);
  noiK = k; noiKeo = noiChum = null; noiBen = 0; noiAnh.setImage_(k.dai ? xemAnh.image() : k.hinh); noiRong = gioiRong(k.dai ? man[0] * 0.5 : Math.max(k.co[0] * 0.62, 150)); noiCho = vung ? [vung[0], vung[1] - DAU] : [man[0], 110]; noiMan = [...man, xoay].join(); datNoi(false); noiCuon.setContentOffset_animated_([0, 0], false); dong(); noi.setHidden_(false); if (dungNoi) dungNoi();       // hiện ngay chỗ vừa cắt
  dungNoi = every(0.7, () => {                                // khóa máy hay có gì phủ lên thì giấu, xong thì hiện lại; xoay máy thì đặt lại
    if (!noiK || dangMo) return; const giau = khoa() || dai && dai.chupMan || Date.now() < giauDen || biChe(); noi.setHidden_(!!giau); if (giau || noiKeo || noiChum) return;
    const k = canhNay(); if (k) docMan(k); const m = [...man, xoay].join(); if (m !== noiMan) { noiMan = m; datNoi(true); }
  });
}
function dongNoi() { if (!noiK) return; noiK = null; noiKeo = noiChum = null; if (dungNoi) dungNoi(); dungNoi = null; noi.setHidden_(true); noiAnh.setImage_(null); }

// ---------------- dòng báo nhỏ ----------------
let tbCua = null, tbV = null, tbChu = null, lanBao = 0; const baoLoi = chu => bao(chu + (loiCuoi ? "\n(" + loiCuoi.slice(0, 120) + ")" : ""));
function bao(chu) {
  thu("dòng báo", () => {
    const c = canhNay(); if (!c) return; if (!tbCua) { tbCua = cls("UIWindow").alloc().initWithWindowScene_(c); tbCua.setWindowLevel_(1103); tbCua.setBackgroundColor_(TRONG); tbCua.setUserInteractionEnabled_(false); tbV = V().initWithFrame_([0, 0, 100, 42]); nenVien(tbV, 21); tbCua.addSubview_(tbV); tbChu = nhan(15, 0.23, true); tbChu.setNumberOfLines_(5); tbV.addSubview_(tbChu); } else if (!c.isEqual_(tbCua.windowScene())) tbCua.setWindowScene_(c);
    if (!dangMo) docMan(c); tbChu.setText_(chu); const s = tbChu.sizeThatFits_([Math.min(man[0] - 88, 340), 130]), w = Math.ceil(s[0]) + 40, h = Math.max(42, Math.ceil(s[1]) + 22), lan = ++lanBao;
    tbV.layer().setCornerRadius_(21); tbCua.setFrame_(khung([(man[0] - w) / 2, ngang() ? 16 : 66, w, h])); quay(tbV, w, h); tbChu.setFrame_([20, 0, w - 40, h]); tbCua.setAlpha_(0); tbCua.setHidden_(false); muot(0.15, () => tbCua.setAlpha_(1));
    after(chu.length > 90 ? 7 : chu.length > 30 ? 3.2 : 1.4, () => { if (lan !== lanBao) return; muot(0.25, () => tbCua.setAlpha_(0)); after(0.3, () => { if (lan === lanBao) tbCua.setHidden_(true); }); });
  });
}

const hanh = fn => ["v24@0:8@16", (self, orig, x) => { thu("bấm", () => fn(x)); }];
const Lop = newClass("OxShotView", "UIView", {
  "os_keo:": hanh(keo), "os_dong:": hanh(() => { rung(); dong(); }), "os_ca:": hanh(() => { if (!dangLam) chupThuong(); }),
  "os_copy:": hanh(() => lam("copy", k => { chep(k); dong(); bao(N.daCopy); })), "os_luu:": hanh(() => lam("lưu", luuAnh)), "os_chia:": hanh(() => lam("chia sẻ", chiaSe)), "os_pip:": hanh(() => lam("PiP", moNoi)),
  "os_noikeo:": hanh(keoNoi), "os_noidong:": hanh(() => { rung(); dongNoi(); }), "os_noichum:": hanh(chumNoi), "os_dai:": hanh(batDai), "os_ngung:": hanh(() => { rung(); if (dai) dai.dung = true; }), "os_noicopy:": hanh(() => { if (!noiK) return; rung(); chep(noiK); bao(N.daCopy); }),
  "image:didFinishSavingWithError:contextInfo:": ["v40@0:8@16@24^v32", (self, orig, hinh, loi) => { thu("lưu xong", () => luuXong(loi)); }],
});

// ---------------- có gì phủ lên thì tránh ----------------
let giauDen = 0, boChe = null; const co1 = (o, ...ten) => ten.some(t => coHam(o, t) && !!o.call(t));
function biChe() {                                            // trung tâm điều khiển hay trung tâm thông báo đang mở
  if (!boChe) { const c = canhNay(), chung = (ten, ...cach) => { const k = cls(ten); for (const s of cach) if (coHam(k, s)) return k.call(s); return null; }; boChe = [coHam(c, "controlCenterController") ? c.controlCenterController() : chung("SBControlCenterController", "sharedInstance"), chung("SBCoverSheetPresentationManager", "sharedInstanceForMainDisplay", "sharedInstance")]; }
  return thu("bị che", () => boChe.some(o => co1(o, "isVisible", "isPresented")), false);
}
function phu() { giauDen = Date.now() + 800; if (dai) huyDai("bị che"); dong(true); if (chiaVc) dongChia(); if (noiK) noi.setHidden_(true); }
hook("SBControlCenterController", "_willPresent", (self, orig) => { if (bat) thu("trung tâm điều khiển", phu); orig(); });
hook("SBCoverSheetPresentationManager", "_prepareForPresentationTransitionForUserGesture:", (self, orig) => { if (bat) thu("trung tâm thông báo", phu); orig(); });
hook("SBFluidSwitcherViewController", "layoutStateTransitionCoordinator:transitionDidBeginWithTransitionContext:", (self, orig) => { orig(); if (bat && (dangMo || dai)) thu("rời app", () => { if (dai) huyDai("rời app"); dong(true); }); });

// ---------------- các nút của máy ----------------
let bat = true, goiCu = pref("goi");
function bamChup() { if (!bat) return false; if (dai) { dai.dung = true; return true; } if (dangMo) { chupThuong(); return true; } return mo(); }
if (!hook("SBCombinationHardwareButtonActions", "performTakeScreenshotAction", (self, orig) => { if (!thu("mở", bamChup, false)) orig(); })) {       // máy không có chỗ này thì đón ở bước sau của iOS
  log("0xShot: đón ở takeScreenshot"); hook("SpringBoard", "takeScreenshot", (self, orig) => { if (Date.now() < tuChup || !thu("mở", bamChup, false)) orig(); });
}
// Nguồn một lần: đang chọn vùng hay đang chụp dài thì chỉ thoát, không khóa máy. Ngoài lúc đó nút Nguồn vẫn như thường.
function bamNguon() { if (!bat) return false; if (dai) { huyDai("nút Nguồn"); rung(); return true; } if (dangMo) { dong(); rung(); return true; } return false; }
hook("SBLockHardwareButton", "singlePress:", (self, orig) => { if (!thu("nút Nguồn", bamNguon, false)) orig(); });
hook("SBLockHardwareButton", "doublePress:", (self, orig) => { if (bat) thu("nút Nguồn", () => { if (dai) huyDai("nút Nguồn"); dong(true); }); orig(); });       // hai lần là ví Apple: nhường chỗ
onPost("vn.thinh.0xshot.mo", () => { if (bat) thu("mở", () => { if (dangMo) dong(); else mo(); }); });       // để tweak khác hoặc phím tắt gọi
onPost("vn.thinh.0xshot.dai", () => { if (bat && !dai) thu("mở", () => { if (dangMo) dong(true); if (mo()) after(0.45, () => { if (dangMo) batDai(); }); }); });       // 0xSwipe gọi thẳng chụp dài; chờ một chút cho ngón tay thật rời màn hình

// Từ jinsb 2.5, app Phím tắt có hành động đổi công tắc của tweak. Công tắc "goi" đổi bên nào cũng là mở 0xShot: gắn được vào nút Tác vụ, chạm mặt lưng.
onPrefs(() => { chonTieng(); if (dangMo) datHang(); const g = pref("goi"); if (g !== goiCu) { goiCu = g; after(0.4, () => { if (bat && !dangMo && !dai) thu("mở", mo); }); } });
onSwitch(on => { bat = !!on; if (!on) { if (dai) huyDai("tắt tweak"); dong(true); dongChia(); dongNoi(); } });
log("0xShot 0.5: đã chạy");
