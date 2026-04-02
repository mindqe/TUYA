import TuyaDoorLockClient from './lib/tuya-door-lock-client';

// Initialize the client with your Tuya credentials
const tuyaClient = new TuyaDoorLockClient({
  accessKey: process.env.TUYA_ACCESS_CLIENT_ID!,
  secretKey: process.env.TUYA_ACCESS_SECRET_KEY!,
  baseUrl: process.env.TUYA_ENDPOINT,
});

// Example usage functions
async function exampleUsage() {
  const deviceId = 'your-device-id-here';

  try {
    // 1. Check if device is online
    const isOnline = await tuyaClient.isDeviceOnline(deviceId);
    console.log('Device online status:', isOnline);

    // 2. Get device details
    const deviceDetails = await tuyaClient.getDeviceDetails(deviceId);
    console.log('Device details:', deviceDetails.result);

    // 3. Create a temporary password with automatic ticket generation
    const now = Math.floor(Date.now() / 1000);
    const futureTime = now + (24 * 60 * 60); // 24 hours from now

    const tempPasswordResult = await tuyaClient.createTemporaryPasswordWithTicket(
      deviceId,
      {
        password: '12345678', // 8-digit password
        effectiveTime: now,
        invalidTime: futureTime,
        name: 'Guest Access',
        phone: '+1234567890',
        timeZone: 'America/New_York',
        useOnce: false, // Can be used multiple times
      }
    );
    console.log('Temporary password created:', tempPasswordResult);

    // 4. Get all temporary passwords for the device
    const tempPasswords = await tuyaClient.getTemporaryPasswords(deviceId);
    console.log('All temporary passwords:', tempPasswords);

    // 5. Get specific temporary password details
    if (tempPasswordResult.id) {
      const passwordDetails = await tuyaClient.getTemporaryPassword(
        deviceId,
        tempPasswordResult.id
      );
      console.log('Password details:', passwordDetails);
    }

    // 6. Get dynamic password
    const dynamicPassword = await tuyaClient.getDynamicPassword(deviceId);
    console.log('Dynamic password:', dynamicPassword);

    // 7. Get offline temporary password
    const offlinePassword = await tuyaClient.getOfflineTemporaryPassword(deviceId);
    console.log('Offline password:', offlinePassword);

    // 8. Get unlocking records
    const records = await tuyaClient.getUnlockingRecords(deviceId, {
      startTime: now - (7 * 24 * 60 * 60), // Last 7 days
      endTime: now,
      limit: 50,
    });
    console.log('Unlocking records:', records);

    // 9. Delete a temporary password
    if (tempPasswordResult.id) {
      const deleted = await tuyaClient.deleteTemporaryPassword(
        deviceId,
        tempPasswordResult.id
      );
      console.log('Password deleted:', deleted);
    }

  } catch (error) {
    console.error('Error in example usage:', error);
  }
}

// Example for creating multiple temporary passwords for different scenarios
async function createGuestPasswords() {
  const deviceId = 'your-device-id-here';
  const now = Math.floor(Date.now() / 1000);

  try {
    // Create a one-time password for a guest
    const oneTimePassword = await tuyaClient.createTemporaryPasswordWithTicket(
      deviceId,
      {
        password: '90123456',
        effectiveTime: now,
        invalidTime: now + (2 * 60 * 60), // Valid for 2 hours
        name: 'One-time Guest Access',
        useOnce: true,
      }
    );

    // Create a multi-use password for a housekeeper
    const housekeeperPassword = await tuyaClient.createTemporaryPasswordWithTicket(
      deviceId,
      {
        password: '78901234',
        effectiveTime: now,
        invalidTime: now + (7 * 24 * 60 * 60), // Valid for 7 days
        name: 'Housekeeper Access',
        phone: '+9876543210',
        useOnce: false,
        scheduleList: [
          {
            effectiveTime: 9 * 60, // 9:00 AM
            invalidTime: 17 * 60, // 5:00 PM
            workingDay: 62, // Monday-Friday (2+4+8+16+32)
          },
        ],
      }
    );

    console.log('Guest passwords created:', {
      oneTime: oneTimePassword,
      housekeeper: housekeeperPassword,
    });

  } catch (error) {
    console.error('Error creating guest passwords:', error);
  }
}

// Example for monitoring door activity
async function monitorDoorActivity() {
  const deviceId = 'your-device-id-here';
  
  try {
    // Get recent unlocking records
    const now = Math.floor(Date.now() / 1000);
    const last24Hours = await tuyaClient.getUnlockingRecords(deviceId, {
      startTime: now - (24 * 60 * 60),
      endTime: now,
    });

    console.log(`Found ${last24Hours.length} unlocking events in the last 24 hours`);

    // Get all active temporary passwords
    const activePasswords = await tuyaClient.getTemporaryPasswords(deviceId, true);
    console.log(`Found ${activePasswords.length} active temporary passwords`);

    // Check device status
    const isOnline = await tuyaClient.isDeviceOnline(deviceId);
    console.log('Device is', isOnline ? 'online' : 'offline');

  } catch (error) {
    console.error('Error monitoring door activity:', error);
  }
}

// Export functions for use in your application
export {
  tuyaClient,
  exampleUsage,
  createGuestPasswords,
  monitorDoorActivity,
};
