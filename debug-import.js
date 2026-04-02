// Debug script to see what's actually exported by @tuyapi/openapi
async function debugImport() {
  try {
    console.log('=== Debugging @tuyapi/openapi exports ===');
    
    const tuyaModule = await import('@tuyapi/openapi');
    console.log('Module keys:', Object.keys(tuyaModule));
    console.log('Module:', tuyaModule);
    console.log('OpenAPI:', tuyaModule.OpenAPI);
    console.log('default:', tuyaModule.default);
    console.log('typeof OpenAPI:', typeof tuyaModule.OpenAPI);
    console.log('typeof default:', typeof tuyaModule.default);
    
    if (tuyaModule.OpenAPI) {
      console.log('OpenAPI constructor:', tuyaModule.OpenAPI);
      console.log('OpenAPI prototype:', tuyaModule.OpenAPI.prototype);
      console.log('OpenAPI is function:', typeof tuyaModule.OpenAPI === 'function');
    }
    
    if (tuyaModule.default) {
      console.log('default constructor:', tuyaModule.default);
      console.log('default prototype:', tuyaModule.default.prototype);
      console.log('default is function:', typeof tuyaModule.default === 'function');
    }
    
    return true;
  } catch (error) {
    console.error('❌ Debug failed:', error);
    return false;
  }
}

debugImport().then(() => {
  console.log('=== Debug complete ===');
});
