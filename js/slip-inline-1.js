    window.__APP__ = {
      mode: 'slip',
      slipToken: ((new URLSearchParams(location.search).get('t')||'')).replace(/[^a-zA-Z0-9._-]/g,'').slice(0,120),
      kode: ((new URLSearchParams(location.search).get('k')||'')).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6),
      version: '3.0.0'
    };
  
