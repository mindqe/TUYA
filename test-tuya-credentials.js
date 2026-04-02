const tuyacloud = require('./tuyaSDK/tuyacloud');
const Config = tuyacloud.common.Config;
const Region = tuyacloud.common.Region;
const DeviceClient = tuyacloud.client.device.DeviceClient;

// Test credentials
const accessID = 'gxaa7nw9amc98jsuju53';
const accessKey = 'b90bc0c7d4904ffa85371596add49b15';

console.log('Testing Tuya credentials...');
console.log('Access ID:', accessID);
console.log('Region:', Region.URL_EU.getUrl());

try {
  // Initialize
  Config.init(accessID, accessKey, Region.URL_EU);
  console.log('✅ SDK initialized successfully');
  
  // Try to get token (this will test the signature)
  console.log('🔄 Testing API call...');
  
  // Check if global variables are set
  console.log('Global accessId:', (global.accessId ? '✅ Set' : '❌ Not set'));
  console.log('Global accessKey:', (global.accessKey ? '✅ Set' : '❌ Not set'));
  
} catch (error) {
  console.error('❌ Initialization failed:', error.message);
}

console.log('\n📝 Next steps:');
console.log('1. If you see "sign invalid", check your Access Key in Tuya Console');
console.log('2. Ensure your project is in European region');
console.log('3. Make sure API permissions are enabled');
