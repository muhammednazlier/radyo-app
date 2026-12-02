// Şu an renderer tarafı doğrudan Radio Browser API'ye fetch ile erişiyor
// (API CORS'a izin veriyor). Preload ileride native entegrasyon için ayrıldı.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('appInfo', {
  platform: process.platform,
  version: process.versions.electron
});
