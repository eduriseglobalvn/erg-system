// ams.* hosts (ams-stg too) install as their own app: swap the manifest, icons and app name before the browser reads them.
// A separate file because the CSP (script-src 'self') blocks inline scripts. ES5 for Safari 15.
(function () {
  if (!/^ams[.-]/.test(location.hostname)) return;
  var swap = function (selector, attribute, value) {
    var element = document.querySelector(selector);
    if (element) element.setAttribute(attribute, value);
  };
  swap('link[rel="manifest"]', "href", "/ams-manifest.webmanifest");
  swap('link[rel="apple-touch-icon"]', "href", "/ams-apple-touch-icon.png");
  swap('link[rel="icon"]', "href", "/ams-icon-192.png");
  swap('link[rel="shortcut icon"]', "href", "/ams-icon-192.png");
  swap('meta[name="apple-mobile-web-app-title"]', "content", "ERG AMS");
  swap('meta[name="application-name"]', "content", "ERG AMS");
})();
