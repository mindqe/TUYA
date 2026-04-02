import React, { useState, useEffect } from 'react';

interface LockCode {
  passwordId: number;
  password: string;
  effectiveTime: number;
  invalidTime: number;
  name: string;
  deliveryStatus: number;
  phase: number;
  formattedDates?: {
    checkIn: string;
    checkOut: string;
  };
  statusText?: string;
}

interface Device {
  id: string;
  name: string;
  product_name: string;
  category: string;
  online: boolean;
}

export default function LockCodeManager() {
  const [loading, setLoading] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [lockCodes, setLockCodes] = useState<LockCode[]>([]);
  const [formData, setFormData] = useState({
    guestName: '',
    roomNumber: '',
    checkInDate: '',
    checkOutDate: '',
    phone: ''
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load devices on component mount
  useEffect(() => {
    loadDevices();
  }, []);

  // Load lock codes when device is selected
  useEffect(() => {
    if (selectedDevice) {
      loadLockCodes();
    }
  }, [selectedDevice]);

  const loadDevices = async () => {
    try {
      const response = await fetch('/api/lock-codes/devices');
      const data = await response.json();
      if (data.success) {
        setDevices(data.data);
        if (data.data.length > 0) {
          setSelectedDevice(data.data[0].id);
        }
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: 'Failed to load devices' });
    }
  };

  const loadLockCodes = async () => {
    if (!selectedDevice) return;
    
    try {
      const response = await fetch(`/api/lock-codes?deviceId=${selectedDevice}`);
      const data = await response.json();
      if (data.success) {
        setLockCodes(data.data);
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: 'Failed to load lock codes' });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleGenerateCode = async () => {
    if (!selectedDevice || !formData.guestName || !formData.roomNumber || !formData.checkInDate || !formData.checkOutDate) {
      setMessage({ type: 'error', text: 'Please fill all required fields' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch('/api/lock-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: selectedDevice,
          ...formData
        })
      });

      const result = await response.json();
      
      if (result.success) {
        setMessage({ type: 'success', text: result.message });
        // Reset form
        setFormData({
          guestName: '',
          roomNumber: '',
          checkInDate: '',
          checkOutDate: '',
          phone: ''
        });
        // Reload lock codes
        loadLockCodes();
      } else {
        setMessage({ type: 'error', text: result.error });
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: 'Failed to generate lock code' });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCode = async (passwordId: number) => {
    if (!selectedDevice) return;

    if (!confirm('Are you sure you want to remove this lock code?')) {
      return;
    }

    try {
      const response = await fetch(`/api/lock-codes?deviceId=${selectedDevice}&passwordId=${passwordId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      
      if (result.success) {
        setMessage({ type: 'success', text: result.message });
        loadLockCodes();
      } else {
        setMessage({ type: 'error', text: result.error });
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: 'Failed to remove lock code' });
    }
  };

  const getStatusIcon = (status: number) => {
    switch (status) {
      case 2:
        return '✅';
      case 3:
        return '❌';
      case 1:
        return '⏳';
      default:
        return '❓';
    }
  };

  const getStatusColor = (status: number) => {
    switch (status) {
      case 2:
        return 'bg-green-50 border-green-200 text-green-800';
      case 3:
        return 'bg-red-50 border-red-200 text-red-800';
      case 1:
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <style jsx>{`
        .container {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
        }
        .card {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
        }
        .input {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 14px;
        }
        .button {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 10px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
        }
        .button:hover {
          background: #2563eb;
        }
        .button:disabled {
          background: #9ca3af;
          cursor: not-allowed;
        }
        .alert {
          padding: 12px 16px;
          border-radius: 6px;
          margin-bottom: 16px;
        }
        .alert-success {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          color: #166534;
        }
        .alert-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
        }
      `}</style>

      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Smart Lock Code Manager</h1>
        <p className="text-gray-600">Generate and manage temporary access codes for your smart locks</p>
      </div>

      {message && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {message.text}
        </div>
      )}

      {/* Device Selection */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">🔑 Select Device</h2>
        <select 
          value={selectedDevice} 
          onChange={(e) => setSelectedDevice(e.target.value)}
          className="input"
        >
          <option value="">Select a smart lock device</option>
          {devices.map(device => (
            <option key={device.id} value={device.id}>
              {device.name} ({device.product_name}) - {device.online ? '🟢 Online' : '🔴 Offline'}
            </option>
          ))}
        </select>
      </div>

      {/* Generate New Code */}
      {selectedDevice && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">👥 Generate New Lock Code</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Guest Name</label>
                <input
                  type="text"
                  placeholder="e.g., John Doe"
                  value={formData.guestName}
                  onChange={(e) => handleInputChange('guestName', e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Room Number</label>
                <input
                  type="text"
                  placeholder="e.g., 101"
                  value={formData.roomNumber}
                  onChange={(e) => handleInputChange('roomNumber', e.target.value)}
                  className="input"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number (Optional)</label>
              <input
                type="text"
                placeholder="e.g., +1234567890"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                className="input"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-in Date & Time</label>
                <input
                  type="datetime-local"
                  value={formData.checkInDate}
                  onChange={(e) => handleInputChange('checkInDate', e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-out Date & Time</label>
                <input
                  type="datetime-local"
                  value={formData.checkOutDate}
                  onChange={(e) => handleInputChange('checkOutDate', e.target.value)}
                  className="input"
                />
              </div>
            </div>

            <button 
              onClick={handleGenerateCode} 
              disabled={loading}
              className="button"
            >
              {loading ? '⏳ Generating Code...' : '🔑 Generate Lock Code'}
            </button>
          </div>
        </div>
      )}

      {/* Active Lock Codes */}
      {selectedDevice && lockCodes.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">📅 Active Lock Codes ({lockCodes.length})</h2>
          <div className="space-y-3">
            {lockCodes.map((code) => (
              <div key={code.passwordId} className={`border rounded-lg p-4 ${getStatusColor(code.deliveryStatus)}`}>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span>{getStatusIcon(code.deliveryStatus)}</span>
                      <h3 className="font-semibold">{code.name}</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Valid From:</span>
                        <div>{code.formattedDates?.checkIn ? new Date(code.formattedDates.checkIn).toLocaleString() : 'N/A'}</div>
                      </div>
                      <div>
                        <span className="font-medium">Valid Until:</span>
                        <div>{code.formattedDates?.checkOut ? new Date(code.formattedDates.checkOut).toLocaleString() : 'N/A'}</div>
                      </div>
                    </div>
                    {code.password && (
                      <div className="mt-2">
                        <span className="font-medium">Access Code:</span>
                        <div className="text-lg font-mono tracking-wider">{code.password}</div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{code.statusText || 'Unknown'}</span>
                    <button
                      onClick={() => handleRemoveCode(code.passwordId)}
                      className="ml-2 px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      🗑️ Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedDevice && lockCodes.length === 0 && (
        <div className="card text-center py-8">
          <div className="text-4xl mb-4">📅</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Lock Codes</h3>
          <p className="text-gray-600">Generate a new lock code to grant temporary access to guests.</p>
        </div>
      )}
    </div>
  );
}
