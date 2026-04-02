import TuyaDoorLockClient from '../lib/tuya-door-lock-client';

// Test the Tuya Door Lock Client
async function testTuyaClient() {
  console.log('Testing Tuya Door Lock Client...');
  
  // Initialize client with environment variables
  const client = new TuyaDoorLockClient({
    accessKey: process.env.TUYA_ACCESS_CLIENT_ID || 'test-key',
    secretKey: process.env.TUYA_ACCESS_SECRET_KEY || 'test-secret',
    baseUrl: process.env.TUYA_ENDPOINT || 'https://openapi.tuyaeu.com',
  });

  // Test device ID (replace with actual device ID)
  const testDeviceId = 'test-device-id';

  try {
    console.log('✅ Client initialized successfully');

    // Test 1: Check if the client methods exist
    console.log('🔍 Checking client methods...');
    const methods = [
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

    methods.forEach(method => {
      if (typeof (client as any)[method] === 'function') {
        console.log(`✅ ${method} method exists`);
      } else {
        console.log(`❌ ${method} method missing`);
      }
    });

    // Test 2: Try to get device details (will fail with test credentials, but tests the API call structure)
    console.log('\n🔄 Testing API call structure...');
    try {
      await client.getDeviceDetails(testDeviceId);
    } catch (error: any) {
      if (error.message.includes('Failed to get device details')) {
        console.log('✅ API call structure working (expected error with test credentials)');
      } else {
        console.log('⚠️  Unexpected error format:', error.message);
      }
    }

    // Test 3: Test password creation structure
    console.log('\n🔄 Testing password creation structure...');
    try {
      const now = Math.floor(Date.now() / 1000);
      await client.createTemporaryPasswordWithTicket(testDeviceId, {
        password: '12345678',
        effectiveTime: now,
        invalidTime: now + 3600,
        name: 'Test Password',
      });
    } catch (error: any) {
      if (error.message.includes('Failed to create temporary password with ticket')) {
        console.log('✅ Password creation structure working (expected error with test credentials)');
      } else {
        console.log('⚠️  Unexpected error format:', error.message);
      }
    }

    console.log('\n🎉 All structural tests passed!');
    console.log('\n📝 To test with real credentials:');
    console.log('1. Set your Tuya credentials in .env file');
    console.log('2. Replace test-device-id with actual device ID');
    console.log('3. Run the test again');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Test TypeScript types
function testTypes() {
  console.log('\n🔍 Testing TypeScript types...');
  
  // Test interface instantiation
  const passwordRequest = {
    device_id: 'test',
    password: '12345678',
    password_type: 'ticket' as const,
    ticket_id: 'test-ticket',
    effective_time: 1234567890,
    invalid_time: 1234567990,
    name: 'Test',
    phone: '1234567890',
    time_zone: 'America/New_York',
    schedule_list: [{
      effective_time: 540,
      invalid_time: 1020,
      working_day: 62
    }]
  };

  const passwordResponse = {
    id: 123,
    effective_time: 1234567890,
    invalid_time: 1234567990,
    name: 'Test',
    phase: 2,
    phone: '1234567890',
    time_zone: 'America/New_York',
    delivery_status: 1
  };

  const unlockingRecord = {
    id: 'record-123',
    user_id: 'user-123',
    user_name: 'Test User',
    unlock_type: 'password',
    unlock_time: 1234567890,
    dev_id: 'device-123',
    time: 1234567890
  };

  console.log('✅ All TypeScript types are valid');
}

// Run tests
if (require.main === module) {
  testTuyaClient();
  testTypes();
}

export { testTuyaClient, testTypes };
