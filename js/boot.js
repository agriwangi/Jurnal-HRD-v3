// Pengalihan tautan lama (?app=slip / ?app=karir) ke halaman yang benar. Dijalankan paling awal.
(function () {
  var p = new URLSearchParams(location.search);
  var app = p.get("app");
  if (app === "slip" && !/slip\.html$/.test(location.pathname)) location.replace("slip.html" + location.search);
  else if (app === "karir" && !/karir\.html$/.test(location.pathname)) location.replace("karir.html" + location.search);
})();
