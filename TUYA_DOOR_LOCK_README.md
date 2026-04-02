# Tuya Door Lock Client

A comprehensive TypeScript client for interacting with Tuya smart door locks using the `@tuya/tuya-connector-nodejs` SDK. This client provides easy-to-use methods for managing temporary passwords, monitoring door activity, and controlling smart locks.

## Features

- ✅ Create temporary passwords (single-use and multi-use)
- ✅ Delete temporary passwords
- ✅ Get password details and lists
- ✅ Generate dynamic and offline passwords
- ✅ Remote unlocking
- ✅ Monitor unlocking records
- ✅ Check device status
- ✅ TypeScript support with full type definitions
- ✅ Error handling and validation

## Installation

Make sure you have the required dependencies installed:

```bash
npm install @tuya/tuya-connector-nodejs
```

## Setup

1. Set up your environment variables:

```env
TUYA_ACCESS_CLIENT_ID="your-access-client-id"
TUYA_ACCESS_SECRET_KEY="your-access-secret-key" 
TUYA_ENDPOINT="https://openapi.tuyaeu.com"
```

2. Initialize the client:

```typescript
import TuyaDoorLockClient from './lib/tuya-door-lock-client';

const tuyaClient = new TuyaDoorLockClient({
  accessKey: process.env.TUYA_ACCESS_CLIENT_ID!,
  secretKey: process.env.TUYA_ACCESS_SECRET_KEY!,
  baseUrl: process.env.TUYA_ENDPOINT,
});
```

## API Reference

### Device Management

#### `getDeviceDetails(deviceId: string)`
Get detailed information about a specific device.

```typescript
const deviceDetails = await tuyaClient.getDeviceDetails('device-id');
console.log(deviceDetails.result);
```

#### `isDeviceOnline(deviceId: string)`
Check if a device is currently online.

```typescript
const isOnline = await tuyaClient.isDeviceOnline('device-id');
console.log(isOnline); // true or false
```

#### `getDeviceSpecifications(deviceId: string)`
Get device functions and specifications.

```typescript
const specs = await tuyaClient.getDeviceSpecifications('device-id');
```

### Temporary Password Management

#### `createTemporaryPasswordWithTicket(deviceId, options)`
Create a temporary password with automatic ticket generation.

```typescript
const now = Math.floor(Date.now() / 1000);
const result = await tuyaClient.createTemporaryPasswordWithTicket('device-id', {
  password: '12345678',           // 8-digit password
  effectiveTime: now,             // Start time (Unix timestamp)
  invalidTime: now + 86400,       // End time (Unix timestamp)
  name: 'Guest Access',           // Password name
  phone: '+1234567890',          // Phone number (optional)
  timeZone: 'America/New_York',  // Timezone (optional)
  useOnce: false,                // Single use or multi-use
  scheduleList: [                // Access schedule (optional)
    {
      effectiveTime: 540,        // 9:00 AM in minutes
      invalidTime: 1020,         // 5:00 PM in minutes
      workingDay: 62,            // Monday-Friday (2+4+8+16+32)
    }
  ]
});
```

#### `getTemporaryPasswords(deviceId, validOnly?)`
Get a list of temporary passwords for a device.

```typescript
// Get all passwords
const passwords = await tuyaClient.getTemporaryPasswords('device-id');

// Get only valid passwords
const validPasswords = await tuyaClient.getTemporaryPasswords('device-id', true);
```

#### `getTemporaryPassword(deviceId, passwordId)`
Get details of a specific temporary password.

```typescript
const password = await tuyaClient.getTemporaryPassword('device-id', 123456);
```

#### `deleteTemporaryPassword(deviceId, passwordId)`
Delete a temporary password.

```typescript
const deleted = await tuyaClient.deleteTemporaryPassword('device-id', 123456);
```

### Password Generation

#### `getDynamicPassword(deviceId)`
Get a dynamic password for immediate access.

```typescript
const dynamicPassword = await tuyaClient.getDynamicPassword('device-id');
console.log(dynamicPassword.dynamic_password);
```

#### `getOfflineTemporaryPassword(deviceId, passwordType, lang)`
Generate an offline temporary password.

```typescript
// Multi-use password
const offlinePassword = await tuyaClient.getOfflineTemporaryPassword('device-id', 0);

// Single-use password  
const singleUsePassword = await tuyaClient.getOfflineTemporaryPassword('device-id', 1);

// Clearing code
const clearingCode = await tuyaClient.getOfflineTemporaryPassword('device-id', 9);
```

### Remote Control

#### `unlockRemotely(deviceId)`
Unlock a door remotely without a password.

```typescript
const unlocked = await tuyaClient.unlockRemotely('device-id');
```

### Monitoring

#### `getUnlockingRecords(deviceId, options)`
Get unlocking records for a device.

```typescript
const records = await tuyaClient.getUnlockingRecords('device-id', {
  startTime: Math.floor(Date.now() / 1000) - 86400,  // Last 24 hours
  endTime: Math.floor(Date.now() / 1000),
  limit: 50,
  offset: 0
});
```

## Working Day Values

When setting schedules, use these bit values for `workingDay`:

- Sunday: 1
- Monday: 2  
- Tuesday: 4
- Wednesday: 8
- Thursday: 16
- Friday: 32
- Saturday: 64

For multiple days, add the values together:
- Monday-Friday: 2 + 4 + 8 + 16 + 32 = 62
- Weekends: 1 + 64 = 65
- All days: 1 + 2 + 4 + 8 + 16 + 32 + 64 = 127

## Password Types

### Temporary Passwords
- **Online passwords**: Require device to be connected to internet
- **Single-use**: Can only be used once before expiration
- **Multi-use**: Can be used multiple times before expiration

### Offline Passwords
- **Type 0**: Multi-use password that works offline
- **Type 1**: Single-use password that works offline  
- **Type 9**: Clearing code that removes all offline passwords

## Error Handling

All methods throw descriptive errors when API calls fail:

```typescript
try {
  await tuyaClient.createTemporaryPasswordWithTicket('device-id', options);
} catch (error) {
  console.error('Failed to create password:', error.message);
}
```

## Examples

### Create Guest Access Password

```typescript
async function createGuestPassword(deviceId: string, guestName: string, hours: number) {
  const now = Math.floor(Date.now() / 1000);
  const endTime = now + (hours * 3600);
  
  const result = await tuyaClient.createTemporaryPasswordWithTicket(deviceId, {
    password: Math.floor(10000000 + Math.random() * 90000000).toString(),
    effectiveTime: now,
    invalidTime: endTime,
    name: guestName,
    useOnce: false,
  });
  
  return result;
}
```

### Monitor Door Activity

```typescript
async function getDoorActivity(deviceId: string, hours: number = 24) {
  const now = Math.floor(Date.now() / 1000);
  const startTime = now - (hours * 3600);
  
  const [records, passwords, isOnline] = await Promise.all([
    tuyaClient.getUnlockingRecords(deviceId, { startTime, endTime: now }),
    tuyaClient.getTemporaryPasswords(deviceId, true),
    tuyaClient.isDeviceOnline(deviceId)
  ]);
  
  return {
    records,
    activePasswords: passwords,
    deviceOnline: isOnline,
    timeRange: `${hours} hours`
  };
}
```

## TypeScript Types

The client includes comprehensive TypeScript definitions:

```typescript
interface TemporaryPasswordRequest {
  device_id: string;
  password: string;
  password_type: 'ticket';
  ticket_id: string;
  effective_time: number;
  invalid_time: number;
  name?: string;
  phone?: string;
  time_zone?: string;
  schedule_list?: Array<{
    effective_time: number;
    invalid_time: number;
    working_day: number;
  }>;
}

interface TemporaryPasswordResponse {
  id: number;
  effective_time: number;
  invalid_time: number;
  name: string;
  phase: number;
  phone?: string;
  time_zone?: string;
  delivery_status?: number;
}
```

## License

This client is provided as-is for use with Tuya's IoT platform. Please refer to Tuya's terms of service and API documentation for usage guidelines.
