// Simple verification script for Tuya Door Lock Client
// Run with: node -e "require('./test/verification').verifyClient()"

const TuyaDoorLockClient = require('../lib/tuya-door-lock-client').default;

function verifyClient() {
  console.log('🔍 Verifying Tuya Door Lock Client...');
  
  try {
    // Test client initialization
    const client = new TuyaDoorLockClient({
      accessKey: process.env.TUYA_ACCESS_CLIENT_ID || 'test-key',
      secretKey: process.env.TUYA_ACCESS_SECRET_KEY || 'test-secret',
      baseUrl: process.env.TUYA_ENDPOINT || 'https://openapi.tuyaeu.com',
    });
    
    console.log('✅ Client initialized successfully');
    
    // Test method existence
    const requiredMethods = [
      'getDeviceDetails',
      'isDeviceOnline',
      'createTemporaryPasswordWithTicket',
      'getTemporaryPasswords',
      'deleteTemporaryPassword',
      'getDynamicPassword',
      'getOfflineTemporaryPassword',
      'unlockRemotely',
      'getUnlockingRecords'
    ];
    
    let allMethodsExist = true;
    
    requiredMethods.forEach(method => {
      if (typeof client[method] === 'function') {
        console.log(`✅ ${method} method exists`);
      } else {
        console.log(`❌ ${method} method missing`);
        allMethodsExist = false;
      }
    });
    
    if (allMethodsExist) {
      console.log('\n🎉 All required methods are present!');
      console.log('\n📝 Next steps:');
      console.log('1. Add your Tuya credentials to .env file');
      console.log('2. Replace test-device-id with actual device ID');
      console.log('3. Use the client in your application');
      
      return true;
    } else {
      console.log('\n❌ Some methods are missing');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
    return false;
  }
}

module.exports = { verifyClient };
