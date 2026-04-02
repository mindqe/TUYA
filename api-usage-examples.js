// API Usage Examples for Tuya Door Lock Integration
// This file demonstrates how to use the API endpoints in your frontend

// 1. Generate a temporary lock code
async function generateLockCode() {
  try {
    const response = await fetch('/api/tuya/generate-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deviceId: 'your-device-id',
        checkInDate: '2024-12-25T14:00:00Z',
        checkOutDate: '2024-12-27T11:00:00Z',
        guestName: 'John Doe',
        userId: 'user-123', // Optional: for user association
      }),
    });

    const result = await response.json();

    if (result.success) {
      console.log('Lock code generated:', {
        code: result.code,
        passwordId: result.passwordId,
        validFrom: result.validFrom,
        validTo: result.validTo,
        name: result.name,
      });
      
      // Store the passwordId for later management
      localStorage.setItem(`lock_code_${result.passwordId}`, JSON.stringify(result));
      
      return result;
    } else {
      console.error('Failed to generate code:', result.error);
      return null;
    }
  } catch (error) {
    console.error('Error generating lock code:', error);
    return null;
  }
}

// 2. Get all temporary passwords for a device
async function getDevicePasswords(deviceId, validOnly = true) {
  try {
    const response = await fetch(`/api/tuya/passwords?deviceId=${deviceId}&validOnly=${validOnly}`);
    const result = await response.json();

    if (result.success) {
      console.log(`Found ${result.count} passwords:`, result.passwords);
      return result.passwords;
    } else {
      console.error('Failed to get passwords:', result.error);
      return [];
    }
  } catch (error) {
    console.error('Error getting passwords:', error);
    return [];
  }
}

// 3. Delete a temporary password
async function deletePassword(deviceId, passwordId) {
  try {
    const response = await fetch('/api/tuya/passwords', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deviceId,
        passwordId,
      }),
    });

    const result = await response.json();

    if (result.success) {
      console.log('Password deleted successfully');
      
      // Remove from localStorage if stored
      localStorage.removeItem(`lock_code_${passwordId}`);
      
      return true;
    } else {
      console.error('Failed to delete password:', result.error);
      return false;
    }
  } catch (error) {
    console.error('Error deleting password:', error);
    return false;
  }
}

// 4. Get device details and status
async function getDeviceInfo(deviceId) {
  try {
    const response = await fetch(`/api/tuya/device?deviceId=${deviceId}`);
    const result = await response.json();

    if (result.success) {
      console.log('Device info:', result.device);
      return result.device;
    } else {
      console.error('Failed to get device info:', result.error);
      return null;
    }
  } catch (error) {
    console.error('Error getting device info:', error);
    return null;
  }
}

// 5. Get unlocking records
async function getUnlockingHistory(deviceId, days = 7) {
  try {
    const endTime = Math.floor(Date.now() / 1000);
    const startTime = endTime - (days * 24 * 60 * 60);
    
    const response = await fetch(
      `/api/tuya/records?deviceId=${deviceId}&startTime=${startTime}&endTime=${endTime}&limit=50`
    );
    const result = await response.json();

    if (result.success) {
      console.log(`Found ${result.count} unlocking records:`, result.records);
      return result.records;
    } else {
      console.error('Failed to get records:', result.error);
      return [];
    }
  } catch (error) {
    console.error('Error getting unlocking records:', error);
    return [];
  }
}

// 6. Unlock door remotely
async function unlockDoorRemotely(deviceId) {
  try {
    const response = await fetch('/api/tuya/device', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deviceId,
      }),
    });

    const result = await response.json();

    if (result.success && result.unlocked) {
      console.log('Door unlocked successfully');
      return true;
    } else {
      console.error('Failed to unlock door:', result.error);
      return false;
    }
  } catch (error) {
    console.error('Error unlocking door:', error);
    return false;
  }
}

// React Hook Example
import { useState, useEffect } from 'react';

export function useTuyaDoorLock(deviceId) {
  const [device, setDevice] = useState(null);
  const [passwords, setPasswords] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load device info
  useEffect(() => {
    async function loadDevice() {
      setLoading(true);
      setError(null);
      
      try {
        const deviceInfo = await getDeviceInfo(deviceId);
        setDevice(deviceInfo);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    if (deviceId) loadDevice();
  }, [deviceId]);

  // Load passwords
  const loadPasswords = async (validOnly = true) => {
    setLoading(true);
    setError(null);
    
    try {
      const passwordList = await getDevicePasswords(deviceId, validOnly);
      setPasswords(passwordList);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Generate new password
  const generatePassword = async (checkInDate, checkOutDate, guestName, userId) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await generateLockCode();
      if (result) {
        await loadPasswords(); // Refresh password list
        return result;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete password
  const deletePassword = async (passwordId) => {
    setLoading(true);
    setError(null);
    
    try {
      const success = await deletePassword(deviceId, passwordId);
      if (success) {
        await loadPasswords(); // Refresh password list
        return true;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Get unlocking history
  const loadHistory = async (days = 7) => {
    setLoading(true);
    setError(null);
    
    try {
      const history = await getUnlockingHistory(deviceId, days);
      setRecords(history);
      return history;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Remote unlock
  const unlockDoor = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const success = await unlockDoorRemotely(deviceId);
      return success;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return {
    device,
    passwords,
    records,
    loading,
    error,
    loadPasswords,
    generatePassword,
    deletePassword,
    loadHistory,
    unlockDoor,
  };
}

// Example usage in a React component
/*
function DoorLockManager({ deviceId }) {
  const {
    device,
    passwords,
    records,
    loading,
    error,
    loadPasswords,
    generatePassword,
    deletePassword,
    loadHistory,
    unlockDoor,
  } = useTuyaDoorLock(deviceId);

  useEffect(() => {
    if (device) {
      loadPasswords();
      loadHistory();
    }
  }, [device]);

  const handleGenerateCode = async () => {
    const result = await generatePassword(
      new Date().toISOString(),
      new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      'Guest User',
      'user-123'
    );
    
    if (result) {
      alert(`Code generated: ${result.code}`);
    }
  };

  return (
    <div>
      <h2>Door Lock Manager</h2>
      
      {error && <div className="error">{error}</div>}
      
      {device && (
        <div>
          <h3>Device: {device.name}</h3>
          <p>Status: {device.online ? 'Online' : 'Offline'}</p>
        </div>
      )}
      
      <button onClick={handleGenerateCode} disabled={loading}>
        Generate Guest Code
      </button>
      
      <div>
        <h3>Active Codes ({passwords.length})</h3>
        {passwords.map(pwd => (
          <div key={pwd.id}>
            <span>{pwd.name} - {pwd.effectiveTime}</span>
            <button onClick={() => deletePassword(pwd.id)}>Delete</button>
          </div>
        ))}
      </div>
      
      <button onClick={unlockDoor} disabled={loading}>
        Unlock Door
      </button>
    </div>
  );
}
*/

export {
  generateLockCode,
  getDevicePasswords,
  deletePassword,
  getDeviceInfo,
  getUnlockingHistory,
  unlockDoorRemotely,
};
