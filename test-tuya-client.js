// Test file to verify the Tuya client works
const { TuyaLockClient } = require('./lib/tuya-client');

async function testClient() {
  try {
    console.log('Testing Tuya client initialization...');
    const client = new TuyaLockClient();
    console.log('✅ Client initialized successfully');
    
    // Test device listing
    console.log('Testing device listing...');
    const devices = await client.getDevices();
    console.log('✅ Devices retrieved:', devices.length);
    
    return true;
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return false;
  }
}

if (require.main === module) {
  testClient().then(success => {
    process.exit(success ? 0 : 1);
  });
}

module.exports = { testClient };
