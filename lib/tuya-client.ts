import type { Device } from '@tuyapi/openapi/dist/device';

// Tuya API Configuration
const TUYA_CONFIG = {
  clientId: process.env.TUYA_ACCESS_CLIENT_ID!,
  clientSecret: process.env.TUYA_ACCESS_SECRET_KEY!,
  endpoint: process.env.TUYA_ENDPOINT!,
  accessSecret: process.env.TUYA_ACCESS_SECRET_KEY!,
  userId: process.env.TUYA_USER_ID!
};

export interface LockCodeRequest {
  deviceId: string;
  guestName: string;
  roomNumber: string;
  checkInTime: number;
  checkOutTime: number;
  phone?: string;
}

export interface LockCodeResponse {
  passwordId: number;
  password: string;
  effectiveTime: number;
  invalidTime: number;
  name: string;
  deliveryStatus: number;
  phase: number;
}

export type DeviceInfo = Device;

export class TuyaLockClient {
  private api: any;
  private initialized: boolean = false;

  constructor() {
    // Don't call init here since it's async
  }

  private async init() {
    if (this.initialized) return;
    
    let OpenAPI;
    try {
      // Try dynamic import first
      const tuyaModule = await import('@tuyapi/openapi');
      OpenAPI = tuyaModule.OpenAPI || tuyaModule.default?.OpenAPI || tuyaModule.default;
    } catch (importError: any) {
      // Fallback to require
      try {
        const tuyaRequire = require('@tuyapi/openapi');
        OpenAPI = tuyaRequire.OpenAPI || tuyaRequire.default?.OpenAPI || tuyaRequire.default;
      } catch (requireError: any) {
        throw new Error(`Failed to import OpenAPI: ${importError.message} | ${requireError.message}`);
      }
    }
    
    if (!OpenAPI) {
      throw new Error('OpenAPI class not found in @tuyapi/openapi module');
    }
    
    if (typeof OpenAPI !== 'function') {
      throw new Error(`OpenAPI is not a constructor, it's typeof: ${typeof OpenAPI}`);
    }
    
    this.api = new OpenAPI({
      key: TUYA_CONFIG.clientId,
      secret: TUYA_CONFIG.clientSecret,
      schema: TUYA_CONFIG.endpoint,
      handleToken: false // Disable automatic token handling
    });
    this.initialized = true;
    console.log('✅ Tuya client initialized successfully');
  }

  private async ensureInitialized() {
    if (!this.initialized) {
      await this.init();
    }
  }

  private extractRegion(endpoint: string): string {
    if (endpoint.includes('tuyaeu.com')) return 'eu';
    if (endpoint.includes('tuyaus.com')) return 'us';
    if (endpoint.includes('tuyacn.com')) return 'cn';
    if (endpoint.includes('tuyain.com')) return 'in';
    return 'us'; // default
  }

  async initialize(): Promise<void> {
    try {
      console.log('🔄 Initializing Tuya API client...');
      console.log('🔧 Config:', {
        clientId: TUYA_CONFIG.clientId,
        schema: TUYA_CONFIG.endpoint,
        clientSecret: TUYA_CONFIG.clientSecret.substring(0, 8) + '...'
      });
      
      await this.ensureInitialized();
      
      // Manually get token using our own implementation
      console.log('🔑 Getting access token manually...');
      await this.getAccessToken();
      console.log('✅ Tuya API initialized successfully');
      console.log('🎫 Token status:', {
        hasToken: !!this.api.tokenAccess,
        expiresAt: this.api.tokenExpiresAt,
        isExpired: this.api.isTokenExpired()
      });
    } catch (error) {
      console.error('❌ Failed to initialize Tuya API:', error);
      throw error;
    }
  }

  private async getAccessToken(): Promise<void> {
    const timestamp = Date.now().toString();
    const nonce = require('crypto').randomBytes(16).toString('hex');
    const sign = this.generateSign(timestamp, nonce, 'GET', '/v1.0/token?grant_type=1', true);
    
    console.log('🔐 Getting token with auth:', {
      client_id: TUYA_CONFIG.clientId,
      t: timestamp,
      sign_method: 'HMAC-SHA256',
      sign_length: sign.length,
      nonce: nonce
    });
    
    const response = await fetch(`${TUYA_CONFIG.endpoint}/v1.0/token?grant_type=1`, {
      method: 'GET',
      headers: {
        'client_id': TUYA_CONFIG.clientId,
        'sign': sign,
        't': timestamp,
        'sign_method': 'HMAC-SHA256',
        'nonce': nonce
      }
    });

    const data = await response.json();
    console.log('🎫 Token response:', data);
    
    if (!data.success) {
      throw new Error(`Failed to get access token: ${data.msg}`);
    }
    
    this.api.tokenAccess = data.result.access_token;
    this.api.tokenRefresh = data.result.refresh_token;
    this.api.tokenExpiresAt = new Date(Date.now() + (data.result.expires_in * 1000));
  }

  async getDevices(): Promise<DeviceInfo[]> {
    try {
      await this.ensureInitialized();
      const response = await this.api.getDevices({
        pageNumber: 1,
        pageSize: 50
      });
      
      return response.devices;
    } catch (error) {
      console.error('❌ Failed to get devices:', error);
      throw error;
    }
  }

  async getDevice(deviceId: string): Promise<DeviceInfo> {
    try {
      await this.ensureInitialized();
      const device = await this.api.getDevice(deviceId);
      return device;
    } catch (error) {
      console.error('❌ Failed to get device:', error);
      throw error;
    }
  }

  async createLockCode(request: LockCodeRequest): Promise<LockCodeResponse> {
    try {
      console.log('🔐 Starting lock code creation process...');
      await this.ensureInitialized();
      
      // Ensure token is valid
      console.log('🔑 Checking token validity...');
      if (this.api.isTokenExpired()) {
        console.log('🔄 Token expired, refreshing...');
        try {
          await this.getAccessToken(); // Use our manual token refresh
          console.log('✅ Token refreshed successfully');
        } catch (refreshError) {
          console.log('❌ Token refresh failed, getting new token...');
          await this.getAccessToken();
          console.log('✅ New token obtained successfully');
        }
      } else {
        console.log('✅ Token is valid');
      }

      // Step 1: Get password ticket for encryption
      console.log('🎫 Getting password ticket for device:', request.deviceId);
      const ticketResponse = await this.getPasswordTicket(request.deviceId);
      console.log('✅ Password ticket obtained:', ticketResponse.ticket_id);
      
      // Step 2: Generate password based on lock type
      console.log('🔑 Generating password...');
      const password = this.generatePasswordByLockType();
      console.log('✅ Password generated:', password);
      
      // Step 3: Encrypt password using ticket key
      console.log('🔐 Encrypting password...');
      const encryptedPassword = this.encryptPassword(password, ticketResponse.ticket_key);
      console.log('✅ Password encrypted');
      
      // Step 4: Create temporary password
      console.log('📝 Creating temporary password...');
      const createRequest = {
        deviceId: request.deviceId,
        name: `${request.guestName} - Room ${request.roomNumber}`,
        password: encryptedPassword,
        effectiveTime: request.checkInTime,
        invalidTime: request.checkOutTime,
        ticketId: ticketResponse.ticket_id,
        phone: request.phone,
        type: 0 // Multiple use
      };
      console.log('📋 Create request data:', {
        ...createRequest,
        password: '***ENCRYPTED***'
      });
      
      const createResponse = await this.createTemporaryPassword(createRequest);
      console.log('✅ Temporary password created 2:', createResponse.passwordId);

      // Step 5: Poll for password status
      console.log('⏳ Polling for password status...');
      const finalStatus = await this.pollPasswordStatus(
        request.deviceId, 
        createResponse.passwordId
      );
      console.log('✅ Password status obtained:', finalStatus.delivery_status);

      return {
        passwordId: createResponse.passwordId,
        password: password, // Return original password for display
        effectiveTime: request.checkInTime,
        invalidTime: request.checkOutTime,
        name: `${request.guestName} - Room ${request.roomNumber}`,
        deliveryStatus: finalStatus.delivery_status,
        phase: finalStatus.phase
      };
    } catch (error) {
      console.error('❌ Failed to create lock code:', error);
      throw error;
    }
  }

  async removeLockCode(deviceId: string, passwordId: number): Promise<boolean> {
    try {
      await this.ensureInitialized();
      
      // Ensure token is valid
      if (this.api.isTokenExpired()) {
        await this.api.refreshToken();
      }

      // Delete temporary password
      const response = await this.deleteTemporaryPassword(deviceId, passwordId);
      
      return response.success;
    } catch (error) {
      console.error('❌ Failed to remove lock code:', error);
      throw error;
    }
  }

  async getActiveLockCodes(deviceId: string): Promise<LockCodeResponse[]> {
    try {
      await this.ensureInitialized();
      
      // Ensure token is valid
      if (this.api.isTokenExpired()) {
        await this.api.refreshToken();
      }

      // Get all temporary passwords
      const response = await this.getTemporaryPasswords(deviceId);
      
      // Filter for active passwords only
      return response.result
        .filter((pwd: any) => pwd.phase !== 0 && pwd.phase !== 4) // Not deleted
        .map((pwd: any) => ({
          passwordId: pwd.id,
          password: '', // Password is encrypted, not returned
          effectiveTime: pwd.effective_time,
          invalidTime: pwd.invalid_time,
          name: pwd.name,
          deliveryStatus: pwd.delivery_status,
          phase: pwd.phase
        }));
    } catch (error) {
      console.error('❌ Failed to get active lock codes:', error);
      throw error;
    }
  }

  private async getPasswordTicket(deviceId: string): Promise<{ticket_id: string, ticket_key: string}> {
    console.log('🎫 Requesting password ticket...');
    
    // Use manual fetch but with proper Tuya authentication
    const timestamp = Date.now().toString();
    const nonce = require('crypto').randomBytes(16).toString('hex');
    const path = `/v1.0/devices/${deviceId}/door-lock/password-ticket`;
    const body = '{}'; // Empty body for POST
    const bodyHash = require('crypto').createHash('sha256').update(body).digest('hex');
    const sign = this.generateSignWithBody(timestamp, nonce, 'POST', path, bodyHash, false); // false = general business API
    
    console.log('🔐 Auth headers:', {
      client_id: TUYA_CONFIG.clientId,
      t: timestamp,
      sign_method: 'HMAC-SHA256',
      sign_length: sign.length,
      token_access_length: this.api.tokenAccess.length
    });
    
    const response = await fetch(`${TUYA_CONFIG.endpoint}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'client_id': TUYA_CONFIG.clientId,
        'sign': sign,
        't': timestamp,
        'sign_method': 'HMAC-SHA256',
        'access_token': this.api.tokenAccess,
        'nonce': nonce
      },
      body: body
    });

    const data = await response.json();
    console.log('✅ Password ticket response:', data);
    
    if (!data.success) {
      throw new Error(`Failed to get password ticket: ${data.msg}`);
    }
    
    return {
      ticket_id: data.result.ticket_id,
      ticket_key: data.result.ticket_key
    };
  }

  private async createTemporaryPassword(params: {
    deviceId: string;
    name: string;
    password: string;
    effectiveTime: number;
    invalidTime: number;
    ticketId: string;
    phone?: string;
    type: number;
  }): Promise<{passwordId: number}> {
    console.log('📝 Creating temporary password via Tuya API...');
    
    // Use manual fetch with proper Tuya authentication
    const timestamp = Date.now().toString();
    const nonce = require('crypto').randomBytes(16).toString('hex');
    const path = `/v1.0/devices/${params.deviceId}/door-lock/temp-password`;
 

// Ensure future + round to minute
// const normalize = (ts: number) => Math.floor(ts / 60) * 60;

// const effectiveTime = Math.max(params.effectiveTime, now + 60);
// const invalidTime = params.invalidTime;

// // Optional safety: limit duration to 7 days
// const MAX_DURATION = 7 * 24 * 60 * 60;

// const safeInvalidTime =
//   invalidTime - effectiveTime > MAX_DURATION
//     ? effectiveTime + MAX_DURATION
//     : invalidTime;
// const now = Math.floor(Date.now() / 1000); // seconds, not ms
// const normalize = (ts: number) => Math.floor(ts / 60) * 60; // round to nearest minute

// // Convert checkInTime / checkOutTime from ms to seconds if needed
// const effectiveTime = normalize(Math.max(Math.floor(params.effectiveTime / 1000), now + 120));
// const invalidTime = normalize(Math.floor(params.invalidTime / 1000));
const now = Math.floor(Date.now() / 1000); // current time in seconds

// Normalize to nearest minute
const normalize = (ts: number) => Math.floor(ts / 60) * 60;

// Convert incoming milliseconds to seconds
const effectiveTimeSec = Math.floor(new Date(params.effectiveTime).getTime() / 1000);
const invalidTimeSec = Math.floor(new Date(params.invalidTime).getTime() / 1000);

console.log({
  passwordLength: params.password.length,
  effectiveTime: effectiveTimeSec * 1000, // ✅ 10-digit timestamp
  invalidTime: invalidTimeSec * 1000,     // ✅ 10-digit timestamp
  now: Math.floor(Date.now() / 1000)
});
const body = JSON.stringify({
  name: params.name,            // required
  password: params.password,    // required
  password_type: "ticket",      // required
  ticket_id: params.ticketId,    // required
  effective_time: effectiveTimeSec * 1000,// required
  invalid_time: invalidTimeSec * 1000,     // required
  type: 0,        // ensure this is present
         // include phone if available
});
console.log('name:', params.name);
console.log('password:', params.password);
console.log('ticketId:', params.ticketId);
console.log('effectiveTime:', params.effectiveTime);
console.log('invalidTime:', params.invalidTime);

console.log('deviceId:', params.deviceId);


    const bodyHash = require('crypto').createHash('sha256').update(body).digest('hex');
    const sign = this.generateSignWithBody(timestamp, nonce, 'POST', path, bodyHash, false);
    console.log('📦 FINAL BODY:', body);
console.log('🔐 BODY HASH:', bodyHash);
console.log(`${TUYA_CONFIG.endpoint}${path}`)
    const response = await fetch(`${TUYA_CONFIG.endpoint}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'client_id': TUYA_CONFIG.clientId,
        'sign': sign,
        't': timestamp,
        'sign_method': 'HMAC-SHA256',
        'access_token': this.api.tokenAccess,
        'nonce': nonce
      },
      body: body
    });

    const data = await response.json();
    console.log('✅ Temporary password created:', data);
    
    if (!data.success) {
      throw new Error(`Failed to create temporary password: ${data.msg}`);
    }
    
   return {
  passwordId: data.result.password_id
};
  }

  private async deleteTemporaryPassword(deviceId: string, passwordId: number): Promise<{success: boolean}> {
    console.log('🗑️ Deleting temporary password via Tuya API...');
    
    // Use the Tuya API client instead of manual fetch
    const response = await this.api._client.delete(`/v1.0/devices/${deviceId}/door-lock/temp-password/${passwordId}`);

    const data = response.body;
    console.log('✅ Temporary password deleted:', data);
    
    return { success: data.success };
  }

  private async getTemporaryPasswords(deviceId: string): Promise<{result: any[]}> {
    console.log('📋 Getting temporary passwords via Tuya API...');
    
    // Use the Tuya API client instead of manual fetch
    const response = await this.api._client.get(`/v1.0/devices/${deviceId}/door-lock/temp-passwords`);

    const data = response.body;
    console.log('✅ Temporary passwords retrieved:', data);
    
    return data;
  }

  private async pollPasswordStatus(deviceId: string, passwordId: number, maxAttempts: number = 25): Promise<{delivery_status: number, phase: number}> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        // Use the Tuya API client instead of manual fetch
        const response = await this.api._client.get(`/v1.0/devices/${deviceId}/door-lock/temp-password/${passwordId}`);

        const data = response.body;
        
        if (data.success) {
          const password = data.result;
          
          // Check if password is successfully delivered
          if (password.delivery_status === 2) {
            return {
              delivery_status: password.delivery_status,
              phase: password.phase
            };
          }
          
          // If failed, break early
          if (password.delivery_status === 3) {
            throw new Error(`Password creation failed: ${password.delivery_status}`);
          }
        }

        // Wait before next attempt
        if (attempt < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        if (attempt === maxAttempts - 1) {
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    throw new Error('Password status polling timeout');
  }

private generatePasswordByLockType(): string {
return Math.floor(1000000 + Math.random() * 9000000).toString();}

  // private async getAccessToken(): Promise<void> {
  //   const timestamp = Date.now().toString();
  //   const nonce = require('crypto').randomBytes(16).toString('hex');
  //   const sign = this.generateSign(timestamp, nonce, 'GET', '/v1.0/token?grant_type=1', true);
    
  //   console.log('🔐 Getting token with auth:', {
  //     client_id: TUYA_CONFIG.clientId,
  //     t: timestamp,
  //     sign_method: 'HMAC-SHA256',
  //     sign_length: sign.length,
  //     nonce: nonce
  //   });
    
  //   const response = await fetch(`${TUYA_CONFIG.endpoint}/v1.0/token?grant_type=1`, {
  //     method: 'GET',
  //     headers: {
  //       'client_id': TUYA_CONFIG.clientId,
  //       'sign': sign,
  //       't': timestamp,
  //       'sign_method': 'HMAC-SHA256',
  //       'nonce': nonce
  //     }
  //   });

  //   const data = await response.json();
  //   console.log('🎫 Token response:', data);
    
  //   if (!data.success) {
  //     throw new Error(`Failed to get access token: ${data.msg}`);
  //   }
    
  //   this.api.tokenAccess = data.result.access_token;
  //   this.api.tokenRefresh = data.result.refresh_token;
  //   this.api.tokenExpiresAt = new Date(Date.now() + (data.result.expires_in * 1000));
  // }

// private encryptPassword(password: string, ticketKey: string): string {
//   const crypto = require('crypto');

//   console.log('🔐 Starting encryption with ticket key:', ticketKey);

//   // ✅ CRITICAL FIX: use accessId (client_id), NOT accessSecret
//   const key = Buffer.from(TUYA_CONFIG.clientId, 'utf8').subarray(0, 16);

//   console.log('🔑 Key (client_id) length:', key.length); // MUST be 16

//   // ✅ Step 1: Decrypt ticket_key
//   const decipher = crypto.createDecipheriv('aes-128-ecb', key, null);
//   decipher.setAutoPadding(false);

//   const decrypted = Buffer.concat([
//     decipher.update(Buffer.from(ticketKey, 'hex')),
//     decipher.final()
//   ]);

//   console.log('🔓 Decrypted key length:', decrypted.length); // should be 16

//   // ✅ Step 2: Encrypt password
//   const cipher = crypto.createCipheriv('aes-128-ecb', decrypted, null);
//   cipher.setAutoPadding(true);

//   const encrypted = Buffer.concat([
//     cipher.update(password, 'utf8'),
//     cipher.final()
//   ]);

//   const result = encrypted.toString('hex');

//   console.log('✅ Password encrypted:', result);

//   return result;
// }
// private encryptPassword(password: string, ticketKey: string): string {
//   const crypto = require('crypto');

//   console.log('🔐 Starting encryption with ticket key:', ticketKey);

//   // ✅ Use accessSecret (correct one, not clientId)
//   const key = Buffer.from(TUYA_CONFIG.clientId, 'utf8').subarray(0, 16);

//   console.log('🔑 Key length:', key.length); // must be 16

//   // ✅ Step 1: Decrypt ticket_key (NO padding)
//   const decipher = crypto.createDecipheriv('aes-128-ecb', key, null);
//   decipher.setAutoPadding(false);

//   const decryptedRaw = Buffer.concat([
//     decipher.update(Buffer.from(ticketKey, 'hex')),
//     decipher.final()
//   ]);

//   console.log('🔓 Raw decrypted length:', decryptedRaw.length); // 32

//   // ✅ CRITICAL FIX: use only first 16 bytes
//   const decryptedKey = decryptedRaw.subarray(0, 16);

//   console.log('🔓 Final key length:', decryptedKey.length); // 16

//   // ✅ Step 2: Encrypt password
//   const cipher = crypto.createCipheriv('aes-128-ecb', decryptedKey, null);
//   cipher.setAutoPadding(true);

//   const encrypted = Buffer.concat([
//     cipher.update(password, 'utf8'),
//     cipher.final()
//   ]);

//   const result = encrypted.toString('hex');

//   console.log('✅ Password encrypted:', result);

//   return result;
// }
private encryptPassword(password: string, ticketKey: string): string {
  const crypto = require('crypto');

  // Use clientId first 16 bytes as key to decrypt ticket
  const key = Buffer.from(TUYA_CONFIG.clientId, 'utf8').slice(0, 16);

  const decipher = crypto.createDecipheriv('aes-128-ecb', key, null);
  decipher.setAutoPadding(false);

  const decryptedRaw = Buffer.concat([
    decipher.update(Buffer.from(ticketKey, 'hex')),
    decipher.final()
  ]);

  const decryptedKey = decryptedRaw.slice(0, 16);

  // Encrypt the 7-digit password
  const cipher = crypto.createCipheriv('aes-128-ecb', decryptedKey, null);
  cipher.setAutoPadding(true);

  const encrypted = Buffer.concat([
    cipher.update(password, 'utf8'),
    cipher.final()
  ]);

  return encrypted.toString('hex');
}
  private generateSign(timestamp: string, nonce: string, method: string, path: string, isTokenApi: boolean = false): string {
    const crypto = require('crypto');
    
    // Headers section (empty for token API)
    const headers = '';
    
    const EMPTY_BODY_HASH = crypto
  .createHash('sha256')
  .update('')
  .digest('hex');

const stringToSign = [
  method.toUpperCase(),
  EMPTY_BODY_HASH,
  headers, // headers (still empty)
  path
].join('\n');
    
    console.log('🔐 String to sign:', {
      method,

      headers,
      path,
      stringToSign: stringToSign.split('\n')
    });
    
    let str: string;
    if (isTokenApi) {
      // Token Management API: str = client_id + t + nonce + stringToSign
      str = TUYA_CONFIG.clientId + timestamp + nonce + stringToSign;
    } else {
      // General Business API: str = client_id + access_token + t + nonce + stringToSign
      str = TUYA_CONFIG.clientId + this.api.tokenAccess + timestamp + nonce + stringToSign;
    }
    
    console.log('🔐 Final string to hash:', str);
    
    const signature = crypto.createHmac('sha256', TUYA_CONFIG.clientSecret)
      .update(str, 'utf8')
      .digest('hex')
      .toUpperCase();
    
    console.log('🔐 Generated signature:', signature);
    
    return signature;
  }

  private generateSignWithBody(timestamp: string, nonce: string, method: string, path: string, bodyHash: string, isTokenApi: boolean = false): string {
    const crypto = require('crypto');
    
    // For Tuya API, the stringToSign format is:
    // HTTPMethod + "\n" + Content-SHA256 + "\n" + Headers + "\n" + URL
    const headers = ''; // Empty headers for now
    
    const stringToSign = [
      method,
      bodyHash,
      headers,
      path
    ].join('\n');
    
    console.log('🔐 String to sign (with body):', {
      method,
      bodyHash,
      headers,
      path,
      stringToSign: stringToSign.split('\n')
    });
    
    let str: string;
    if (isTokenApi) {
      // Token Management API: str = client_id + t + nonce + stringToSign
      str = TUYA_CONFIG.clientId + timestamp + nonce + stringToSign;
    } else {
      // General Business API: str = client_id + access_token + t + nonce + stringToSign
      str = TUYA_CONFIG.clientId + this.api.tokenAccess + timestamp + nonce + stringToSign;
    }
    
    console.log('🔐 Final string to hash (with body):', str);
    
    const signature = crypto.createHmac('sha256', TUYA_CONFIG.clientSecret)
      .update(str, 'utf8')
      .digest('hex')
      .toUpperCase();
    
    console.log('🔐 Generated signature (with body):', signature);
    
    return signature;
  }

  // Helper methods for check-in/checkout workflow
  async checkInGuest(request: LockCodeRequest): Promise<LockCodeResponse> {
    console.log('🔑 Checking in guest:', request.guestName);
    
    const lockCode = await this.createLockCode(request);
    
    console.log('✅ Guest checked in successfully:', {
      guestName: request.guestName,
      roomNumber: request.roomNumber,
      passwordId: lockCode.passwordId,
      validFrom: new Date(lockCode.effectiveTime * 1000),
      validTo: new Date(lockCode.invalidTime * 1000)
    });
    
    return lockCode;
  }

  async checkOutGuest(deviceId: string, passwordId: number): Promise<boolean> {
    console.log('🔓 Checking out guest with password ID:', passwordId);
    
    const success = await this.removeLockCode(deviceId, passwordId);
    
    if (success) {
      console.log('✅ Guest checked out successfully:', { passwordId });
    } else {
      console.log('❌ Failed to check out guest:', { passwordId });
    }
    
    return success;
  }

  async getGuestAccessHistory(deviceId: string): Promise<LockCodeResponse[]> {
    console.log('📋 Getting guest access history for device:', deviceId);
    
    return await this.getActiveLockCodes(deviceId);
  }
}

export const tuyaLockClient = new TuyaLockClient();

// Export a singleton initializer to ensure consistent state
let singletonInitialized = false;
export async function ensureTuyaClientInitialized() {
  if (!singletonInitialized) {
    console.log('🔄 Initializing singleton Tuya client...');
    await tuyaLockClient.initialize();
    singletonInitialized = true;
    console.log('✅ Singleton Tuya client initialized');
  } else {
    console.log('♻️ Tuya client already initialized');
  }
  return tuyaLockClient;
}
