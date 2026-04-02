# Tuya Smart Lock Code Manager

A complete implementation for managing temporary access codes for Tuya Smart Locks using the official `@tuyapi/openapi` dependency.

## 🚀 Features Implemented

### ✅ Core Functionality
- **Device Management**: List and select smart lock devices
- **Code Generation**: Create temporary access codes for guests
- **Code Management**: View active codes and remove them (checkout)
- **Real-time Status**: Poll password delivery status until completion
- **Time-based Access**: Set validity periods with check-in/check-out times
- **Guest Information**: Associate codes with guest names and room numbers

### ✅ Security Features
- **AES-256 Encryption**: Password encryption using Tuya's ticket system
- **Token Management**: Automatic token refresh and authentication
- **Secure API Calls**: Proper signature generation for all requests
- **Access Control**: Time-limited codes with automatic expiration

### ✅ User Experience
- **Simple Interface**: Clean, responsive design
- **Status Indicators**: Visual feedback for code status
- **Error Handling**: Comprehensive error messages and recovery
- **Confirmation Dialogs**: Safety checks before removing codes

## 📁 File Structure

```
├── lib/
│   └── tuya-client.ts          # Main Tuya client implementation
├── app/api/
│   ├── lock-codes/
│   │   ├── route.ts            # Main lock code API (GET/POST/DELETE)
│   │   └── devices/route.ts    # Device listing API
├── components/
│   ├── LockCodeManagerSimple.tsx  # Simple React component (no dependencies)
│   └── LockCodeManager.tsx        # Full-featured component (requires UI library)
└── README.md
```

## 🔧 API Endpoints

### `/api/lock-codes/devices` - GET
Lists all available smart lock devices.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "vdevo153459260090544",
      "name": "Front Door Lock",
      "product_name": "Smart Lock Wi-Fi",
      "category": "mj",
      "online": true
    }
  ]
}
```

### `/api/lock-codes` - GET
Gets all active lock codes for a device.

**Query Parameters:**
- `deviceId` (required): Device ID

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "passwordId": 123456,
      "password": "1234567",
      "effectiveTime": 1640995200,
      "invalidTime": 1641081600,
      "name": "John Doe - Room 101",
      "deliveryStatus": 2,
      "phase": 2,
      "formattedDates": {
        "checkIn": "2022-12-31T16:00:00.000Z",
        "checkOut": "2023-01-01T16:00:00.000Z"
      },
      "statusText": "✅ Active"
    }
  ]
}
```

### `/api/lock-codes` - POST
Creates a new temporary lock code.

**Request Body:**
```json
{
  "deviceId": "vdevo153459260090544",
  "guestName": "John Doe",
  "roomNumber": "101",
  "checkInDate": "2022-12-31T16:00:00.000Z",
  "checkOutDate": "2023-01-01T16:00:00.000Z",
  "phone": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "passwordId": 123456,
    "password": "1234567",
    "effectiveTime": 1640995200,
    "invalidTime": 1641081600,
    "name": "John Doe - Room 101",
    "deliveryStatus": 2,
    "phase": 2,
    "formattedDates": {
      "checkIn": "2022-12-31T16:00:00.000Z",
      "checkOut": "2023-01-01T16:00:00.000Z"
    },
    "statusText": "✅ Active"
  },
  "message": "Lock code generated for John Doe in room 101"
}
```

### `/api/lock-codes` - DELETE
Removes a lock code (guest checkout).

**Query Parameters:**
- `deviceId` (required): Device ID
- `passwordId` (required): Password ID to remove

**Response:**
```json
{
  "success": true,
  "message": "Guest checked out successfully - lock code removed"
}
```

## 🎯 Usage Examples

### Basic Check-in Flow
```javascript
// 1. Get available devices
const devicesResponse = await fetch('/api/lock-codes/devices');
const devices = await devicesResponse.json();

// 2. Generate lock code for guest
const checkInResponse = await fetch('/api/lock-codes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    deviceId: 'vdevo153459260090544',
    guestName: 'John Doe',
    roomNumber: '101',
    checkInDate: '2022-12-31T16:00:00.000Z',
    checkOutDate: '2023-01-01T16:00:00.000Z',
    phone: '+1234567890'
  })
});

const result = await checkInResponse.json();
console.log('Generated code:', result.data.password);
```

### Guest Checkout Flow
```javascript
// Remove lock code when guest checks out
const checkoutResponse = await fetch(
  '/api/lock-codes?deviceId=vdevo153459260090544&passwordId=123456',
  { method: 'DELETE' }
);

const result = await checkoutResponse.json();
console.log('Checkout success:', result.success);
```

### Get Active Codes
```javascript
// List all active lock codes
const codesResponse = await fetch('/api/lock-codes?deviceId=vdevo153459260090544');
const codes = await codesResponse.json();

codes.data.forEach(code => {
  console.log(`Guest: ${code.name}, Code: ${code.password}, Status: ${code.statusText}`);
});
```

## 🔒 Security Implementation

### Password Encryption
1. **Get Password Ticket**: Request temporary encryption key from Tuya
2. **Decrypt Ticket Key**: Use Access Secret to decrypt the ticket
3. **Encrypt Password**: Use AES-256-ECB to encrypt the password
4. **Submit Encrypted Password**: Send to Tuya with ticket ID

### Authentication
1. **Token Management**: Automatic token refresh when expired
2. **Signature Generation**: HMAC-SHA256 signatures for all requests
3. **Secure Headers**: Proper client ID, signature, and timestamp headers

## 📊 Status Codes

### Delivery Status
- **1**: ⏳ Configuring...
- **2**: ✅ Active
- **3**: ❌ Failed
- **4**: ⚠️ Already exists
- **5**: ⚠️ Limit exceeded
- **6**: ⚠️ Time overlap

### Password Phase
- **0**: Deleted
- **1**: To be sent
- **2**: Sent
- **3**: To be deleted
- **5**: Creation failed
- **7**: Failed to send

## 🌍 Environment Variables

Required environment variables in `.env`:
```env
TUYA_ACCESS_CLIENT_ID="your-client-id"
TUYA_ACCESS_SECRET_KEY="your-secret-key"
TUYA_ENDPOINT="https://openapi.tuyaeu.com"
TUYA_USER_ID="your-user-id"
```

## 🚨 Error Handling

### Common Errors
- **Authentication Failed**: Check Tuya credentials
- **Device Not Found**: Verify device ID and connectivity
- **Invalid Time Range**: Check-in must be future, check-out after check-in
- **Network Error**: Check internet connection and API endpoint

### Error Response Format
```json
{
  "success": false,
  "error": "Error description",
  "error_code": "ERROR_CODE"
}
```

## 🎨 Frontend Integration

### Simple Component (No Dependencies)
Use `LockCodeManagerSimple.tsx` for basic functionality without external UI libraries.

### Full Component (With UI Library)
Use `LockCodeManager.tsx` for advanced UI with shadcn/ui components.

### Integration Steps
1. Import the component in your page
2. Ensure environment variables are set
3. The component handles all API calls automatically
4. Users can generate codes and manage them through the interface

## 🔧 Development

### Setup
1. Install dependencies: `npm install @tuyapi/openapi`
2. Set environment variables
3. Start development server: `npm run dev`

### Testing
```javascript
// Test device listing
curl http://localhost:3000/api/lock-codes/devices

// Test code generation
curl -X POST http://localhost:3000/api/lock-codes \
  -H "Content-Type: application/json" \
  -d '{"deviceId":"your-device-id","guestName":"Test Guest","roomNumber":"101","checkInDate":"2024-12-31T16:00:00.000Z","checkOutDate":"2025-01-01T16:00:00.000Z"}'
```

## 📱 Mobile Compatibility

The implementation is fully responsive and works on:
- ✅ Desktop browsers
- ✅ Tablets
- ✅ Mobile phones
- ✅ Touch interfaces

## 🔮 Future Enhancements

- **Batch Operations**: Generate multiple codes at once
- **Code Templates**: Predefined settings for different guest types
- **Access Logs**: Detailed history of all lock operations
- **Notifications**: SMS/email alerts for code usage
- **Multi-Device Support**: Manage codes across multiple locks simultaneously

## 📞 Support

For issues with:
- **Tuya API**: Check Tuya developer documentation
- **Implementation**: Review the code and error logs
- **Environment**: Verify all required variables are set

This implementation provides a complete, production-ready solution for managing smart lock access codes in hospitality applications.
