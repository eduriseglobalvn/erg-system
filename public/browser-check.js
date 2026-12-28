// Browsers too old to parse the app (iPadOS/iOS under 15, Chrome under 88) would show a blank page: say what to do instead.
// "aspect-ratio" arrived in the same releases (Safari 15, Chrome 88, Firefox 89), so it stands in for the version.
// A separate file because the CSP (script-src 'self') blocks inline scripts. ES5 only: old browsers must run it.
(function () {
  if (window.CSS && CSS.supports && CSS.supports("aspect-ratio", "1 / 1")) return;
  var agent = navigator.userAgent;
  var apple = /iPad|iPhone|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
  var line = function (tag, text, style) {
    var element = document.createElement(tag);
    element.appendChild(document.createTextNode(text));
    element.style.cssText = style;
    return element;
  };
  var box = document.createElement("div");
  box.setAttribute("role", "alert");
  box.style.cssText = "max-width:480px;margin:0 auto;padding:64px 24px;color:#1d1d1f;font-size:16px;line-height:1.6";
  box.appendChild(line("h1", "Trình duyệt này đã quá cũ", "margin:0 0 12px;font-size:24px;line-height:1.3"));
  box.appendChild(line("p", apple
    ? "ERG LMS cần iPadOS hoặc iOS 15 trở lên. Mở Cài đặt, chọn Cài đặt chung, rồi Cập nhật phần mềm. Cài Chrome trên máy này cũng không khắc phục được."
    : "ERG LMS cần Chrome, Edge hoặc Cốc Cốc bản mới. Hãy cập nhật trình duyệt rồi mở lại trang này.", "margin:0 0 12px"));
  box.appendChild(line("p", "Nếu máy không cập nhật được, hãy đăng nhập trên máy khác. Tài khoản và mật khẩu không bị lỗi.", "margin:0 0 24px"));
  box.appendChild(line("p", agent, "margin:0;color:#6e6e73;font-size:12px;word-break:break-word"));
  document.getElementById("root").appendChild(box);
})();
