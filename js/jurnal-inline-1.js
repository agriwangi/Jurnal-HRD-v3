    /* MULTI-PERUSAHAAN v2.0: parameter link (?k=KODE, ?owner=1, ?daftar=TOKEN) */
    window.__MT__ = { kode: ((new URLSearchParams(location.search).get('k')||'')).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6), owner: (new URLSearchParams(location.search).get('owner')==='1'?'1':''), daftar: ((new URLSearchParams(location.search).get('daftar')||'')).replace(/[^a-f0-9]/gi,'').slice(0,80) };
  
