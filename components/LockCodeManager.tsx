'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Key, Users, Calendar, Trash2, CheckCircle, XCircle, Clock } from 'lucide-react';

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
    } catch (error) {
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
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load lock codes' });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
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
    } catch (error) {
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
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to remove lock code' });
    }
  };

  const getStatusIcon = (status: number) => {
    switch (status) {
      case 2:
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 3:
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 1:
        return <Clock className="w-4 h-4 text-yellow-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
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
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Smart Lock Code Manager</h1>
        <p className="text-gray-600">Generate and manage temporary access codes for your smart locks</p>
      </div>

      {message && (
        <Alert className={message.type === 'success' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
          {message.type === 'success' ? (
            <CheckCircle className="h-4 w-4 text-green-600" />
          ) : (
            <XCircle className="h-4 w-4 text-red-600" />
          )}
          <AlertDescription className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Device Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5" />
            Select Device
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedDevice} onValueChange={setSelectedDevice}>
            <SelectTrigger>
              <SelectValue placeholder="Select a smart lock device" />
            </SelectTrigger>
            <SelectContent>
              {devices.map(device => (
                <SelectItem key={device.id} value={device.id}>
                  {device.name} ({device.product_name}) - {device.online ? '🟢 Online' : '🔴 Offline'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Generate New Code */}
      {selectedDevice && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Generate New Lock Code
            </CardTitle>
            <CardDescription>
              Create a temporary access code for guest check-in
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="guestName">Guest Name</Label>
                <Input
                  id="guestName"
                  placeholder="e.g., John Doe"
                  value={formData.guestName}
                  onChange={(e) => handleInputChange('guestName', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="roomNumber">Room Number</Label>
                <Input
                  id="roomNumber"
                  placeholder="e.g., 101"
                  value={formData.roomNumber}
                  onChange={(e) => handleInputChange('roomNumber', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number (Optional)</Label>
              <Input
                id="phone"
                placeholder="e.g., +1234567890"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="checkInDate">Check-in Date & Time</Label>
                <Input
                  id="checkInDate"
                  type="datetime-local"
                  value={formData.checkInDate}
                  onChange={(e) => handleInputChange('checkInDate', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkOutDate">Check-out Date & Time</Label>
                <Input
                  id="checkOutDate"
                  type="datetime-local"
                  value={formData.checkOutDate}
                  onChange={(e) => handleInputChange('checkOutDate', e.target.value)}
                />
              </div>
            </div>

            <Button 
              onClick={handleGenerateCode} 
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Code...
                </>
              ) : (
                <>
                  <Key className="w-4 h-4 mr-2" />
                  Generate Lock Code
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Active Lock Codes */}
      {selectedDevice && lockCodes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Active Lock Codes ({lockCodes.length})
            </CardTitle>
            <CardDescription>
              Current temporary access codes for this device
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lockCodes.map((code) => (
                <div key={code.passwordId} className={`border rounded-lg p-4 ${getStatusColor(code.deliveryStatus)}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getStatusIcon(code.deliveryStatus)}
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveCode(code.passwordId)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedDevice && lockCodes.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Lock Codes</h3>
            <p className="text-gray-600">Generate a new lock code to grant temporary access to guests.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
