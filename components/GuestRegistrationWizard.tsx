'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Stepper,
  Step,
  StepLabel,
  Button,
  Typography,
  Paper,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Chip
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Save, Check, Lock } from '@mui/icons-material';
import dayjs, { Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

// Extend dayjs with plugins
dayjs.extend(utc);
dayjs.extend(timezone);

// Set default timezone to Madrid
dayjs.tz.setDefault('Europe/Madrid');
import LockCodeManagerSimple from '@/components/LockCodeManagerSimple';
// or
import LockCodeManager from '@/components/LockCodeManager';
interface Guest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: Dayjs | null;
  nationality: string;
  idNumber: string;
  address: string;
  emergencyContact: string;
}

interface Booking {
  roomId: string;
  checkInDate: Dayjs | null;
  checkOutDate: Dayjs | null;
  bedIds: string[];
  notes: string;
}

interface Room {
  id: string;
  roomNumber: string;
  type: string;
  capacity: number;
  pricePerNight: number;
  status: string;
  beds: Array<{
    id: string;
    bedNumber: string;
    status: string;
  }>;
  lockDeviceId: string;
}

interface GuestRegistrationWizardProps {
  onComplete: (bookingData: any) => void;
  onCancel: () => void;
}

const steps = [
  'Guest Information',
  'Room Selection',
  'Booking Details',
  'Confirmation'
];

export default function GuestRegistrationWizard({ 
  onComplete, 
  onCancel 
}: GuestRegistrationWizardProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guest, setGuest] = useState<Guest>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: null,
    nationality: '',
    idNumber: '',
    address: '',
    emergencyContact: ''
  });

  const [booking, setBooking] = useState<Booking>({
    roomId: '',
    checkInDate: null,
    checkOutDate: null,
    bedIds: [],
    notes: ''
  });

  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [createdGuest, setCreatedGuest] = useState<any>(null);
  const [createdBooking, setCreatedBooking] = useState<any>(null);
  const [lockCode, setLockCode] = useState<string>('');
  const [tuyaService] = useState<any>(null);
  const [lockCodeLoading, setLockCodeLoading] = useState(false);
  
  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await fetch('/api/rooms');
      const roomsData = await response.json();
      setRooms(roomsData);
    } catch (err) {
      setError('Failed to load rooms');
    }
  };

  const generateLockCode = async () => {
    if (!selectedRoom?.lockDeviceId || !booking.checkInDate || !booking.checkOutDate) {
      setError('Room and dates must be selected to generate lock code');
      return;
    }

    setLockCodeLoading(true);
    setError('');
    
    // Small delay to ensure state is current
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Debug the actual booking state
    console.log('🔍 Booking state before API call:', {
      checkInDate: booking.checkInDate?.toString(),
      checkOutDate: booking.checkOutDate?.toString(),
      checkInDateISO: booking.checkInDate?.toDate().toISOString(),
      checkOutDateISO: booking.checkOutDate?.toDate().toISOString(),
      checkInDateLocal: booking.checkInDate?.format('YYYY-MM-DD'),
      checkOutDateLocal: booking.checkOutDate?.format('YYYY-MM-DD'),
      checkInDateMadrid: booking.checkInDate?.tz('Europe/Madrid').format(),
      checkOutDateMadrid: booking.checkOutDate?.tz('Europe/Madrid').format(),
      selectedRoom: selectedRoom?.roomNumber,
      currentTimezone: dayjs.tz.guess(),
      madridTimezone: 'Europe/Madrid'
    });
    
    try {
      const response = await fetch('/api/lock-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: selectedRoom.lockDeviceId,
          guestName: `${guest.firstName} ${guest.lastName}`,
          roomNumber: selectedRoom.roomNumber,
          checkInDate: booking.checkInDate.tz('Europe/Madrid').format(),
          checkOutDate: booking.checkOutDate.tz('Europe/Madrid').format(),
          phone: guest.phone
        })
      });

      const result = await response.json();

      if (result.success) {
        setLockCode(result.data.password);
      } else {
        setError(`Failed to create lock code: ${result.error || 'Unknown error'}`);
      }
    } catch (err) {
      setError('Error creating smart lock code');
      console.error('Lock code generation error:', err);
    } finally {
      setLockCodeLoading(false);
    }
  };

  const handleNext = async () => {
    setError('');
    
    if (activeStep === 0) {
      // Validate guest information
      if (!guest.firstName || !guest.lastName || !guest.email || !guest.phone) {
        setError('Please fill in all required guest information');
        return;
      }
      
      setLoading(true);
      try {
        const response = await fetch('/api/guests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...guest,
            dateOfBirth: guest.dateOfBirth?.toISOString()
          })
        });
        
        if (response.ok) {
          const guestData = await response.json();
          setCreatedGuest(guestData);
          setActiveStep((prev) => prev + 1);
        } else {
          setError('Failed to create guest record');
        }
      } catch (err) {
        setError('Error creating guest record');
      } finally {
        setLoading(false);
      }
    } else if (activeStep === 1) {
      // Validate room selection
      if (!booking.roomId || !booking.checkInDate || !booking.checkOutDate) {
        setError('Please select a room and dates');
        return;
      }
      
      if (booking.checkInDate.isAfter(booking.checkOutDate)) {
        setError('Check-in date must be before check-out date');
        return;
      }
      
      setActiveStep((prev) => prev + 1);
    } else if (activeStep === 2) {
      // Create booking
      setLoading(true);
      try {
        const response = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guestId: createdGuest.id,
            roomId: booking.roomId,
            checkInDate: booking?.checkInDate?.toISOString() || '',
            checkOutDate: booking?.checkOutDate?.toISOString() || '',
            bedIds: booking.bedIds,
            notes: booking.notes,
            lockCode: lockCode || null
          })
        });
        
        if (response.ok) {
          const bookingData = await response.json();
          setCreatedBooking(bookingData);
          setActiveStep((prev) => prev + 1);
        } else {
          setError('Failed to create booking');
        }
      } catch (err) {
        setError('Error creating booking');
      } finally {
        setLoading(false);
      }
    } else {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const getRoomById = (roomId: string) => {
    return rooms.find(room => room.id === roomId);
  };

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="First Name"
                value={guest.firstName}
                onChange={(e) => setGuest({ ...guest, firstName: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Last Name"
                value={guest.lastName}
                onChange={(e) => setGuest({ ...guest, lastName: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={guest.email}
                onChange={(e) => setGuest({ ...guest, email: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone"
                value={guest.phone}
                onChange={(e) => setGuest({ ...guest, phone: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  label="Date of Birth"
                  value={guest.dateOfBirth}
                  onChange={(newValue) => setGuest({ ...guest, dateOfBirth: newValue })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </LocalizationProvider>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Nationality"
                value={guest.nationality}
                onChange={(e) => setGuest({ ...guest, nationality: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="ID Number"
                value={guest.idNumber}
                onChange={(e) => setGuest({ ...guest, idNumber: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Address"
                multiline
                rows={2}
                value={guest.address}
                onChange={(e) => setGuest({ ...guest, address: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Emergency Contact"
                value={guest.emergencyContact}
                onChange={(e) => setGuest({ ...guest, emergencyContact: e.target.value })}
              />
            </Grid>
          </Grid>
        );

      case 1:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Select Room</InputLabel>
                <Select
                  value={booking.roomId}
                  onChange={(e) => {
                    const roomId = e.target.value;
                    const room = getRoomById(roomId);
                    setSelectedRoom(room || null);
                    setBooking({ ...booking, roomId, bedIds: [] });
                  }}
                >
                  {rooms
                    .filter(room => room.status === 'AVAILABLE')
                    .map((room) => (
                      <MenuItem key={room.id} value={room.id}>
                        {room.roomNumber} - {room.type} - ${room.pricePerNight}/night
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  label="Check-in Date"
                  value={booking.checkInDate}
                  onChange={(newValue) => setBooking({ ...booking, checkInDate: newValue })}
                  slotProps={{ textField: { fullWidth: true, required: true } }}
                  minDate={dayjs().tz('Europe/Madrid')}
                />
              </LocalizationProvider>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  label="Check-out Date"
                  value={booking.checkOutDate}
                  onChange={(newValue) => setBooking({ ...booking, checkOutDate: newValue })}
                  slotProps={{ textField: { fullWidth: true, required: true } }}
                  minDate={booking.checkInDate || dayjs().tz('Europe/Madrid')}
                />
              </LocalizationProvider>
            </Grid>

            {selectedRoom && (
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Select Beds (Available: {selectedRoom.beds.filter(b => b.status === 'AVAILABLE').length})
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {selectedRoom.beds
                    .filter(bed => bed.status === 'AVAILABLE')
                    .map((bed) => (
                      <Chip
                        key={bed.id}
                        label={`Bed ${bed.bedNumber}`}
                        onClick={() => {
                          const newBedIds = booking.bedIds.includes(bed.id)
                            ? booking.bedIds.filter(id => id !== bed.id)
                            : [...booking.bedIds, bed.id];
                          setBooking({ ...booking, bedIds: newBedIds });
                        }}
                        color={booking.bedIds.includes(bed.id) ? 'primary' : 'default'}
                        variant={booking.bedIds.includes(bed.id) ? 'filled' : 'outlined'}
                      />
                    ))}
                </Box>
              </Grid>
            )}

            {selectedRoom && booking.checkInDate && booking.checkOutDate && (
              <Grid item xs={12}>
                <Alert severity="info">
                  Total Price: ${selectedRoom.pricePerNight} × {booking.checkOutDate.diff(booking.checkInDate, 'day')} nights = ${selectedRoom.pricePerNight * booking.checkOutDate.diff(booking.checkInDate, 'day')}
                </Alert>
              </Grid>
            )}
          </Grid>
        );

      case 2:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Additional Notes"
                multiline
                rows={4}
                value={booking.notes}
                onChange={(e) => setBooking({ ...booking, notes: e.target.value })}
                placeholder="Any special requests or notes about the booking..."
              />
            </Grid>
            
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Booking Summary
              </Typography>
              <Box sx={{ bgcolor: 'grey.50', p: 2, borderRadius: 1 }}>
                <Typography><strong>Guest:</strong> {guest.firstName} {guest.lastName}</Typography>
                <Typography><strong>Email:</strong> {guest.email}</Typography>
                <Typography><strong>Phone:</strong> {guest.phone}</Typography>
                {selectedRoom && (
                  <>
                    <Typography><strong>Room:</strong> {selectedRoom.roomNumber} - {selectedRoom.type}</Typography>
                    <Typography><strong>Check-in:</strong> {booking.checkInDate?.format('YYYY-MM-DD')}</Typography>
                    <Typography><strong>Check-out:</strong> {booking.checkOutDate?.format('YYYY-MM-DD')}</Typography>
                    {booking.bedIds.length > 0 && (
                      <Typography><strong>Beds:</strong> {booking.bedIds.length} selected</Typography>
                    )}
                    <Typography><strong>Total Price:</strong> ${selectedRoom.pricePerNight * (booking.checkOutDate?.diff(booking.checkInDate, 'day') || 0)}</Typography>
                  </>
                )}
              </Box>
            </Grid>

            {selectedRoom && selectedRoom.lockDeviceId && (
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Smart Lock Access
                </Typography>
                <Box sx={{ bgcolor: 'primary.50', p: 2, borderRadius: 1, border: '2px dashed', borderColor: 'primary.main' }}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Temporary door lock code will be generated upon booking confirmation
                  </Typography>
                  {!lockCode ? (
                    <Box sx={{ mt: 1 }}>
                      <Button
                        variant="outlined"
                        startIcon={lockCodeLoading ? <CircularProgress size={20} /> : <Lock />}
                        onClick={generateLockCode}
                        disabled={lockCodeLoading}
                        sx={{ mt: 1 }}
                      >
                        {lockCodeLoading ? 'Generating...' : 'Generate Lock Code'}
                      </Button>
                      {lockCodeLoading && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Creating temporary access code on smart lock device...
                        </Typography>
                      )}
                    </Box>
                  ) : (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="h4" color="primary.main" align="center" sx={{ fontFamily: 'monospace', letterSpacing: 2 }}>
                        {lockCode}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" align="center">
                        Valid from {booking.checkInDate?.format('YYYY-MM-DD')} to {booking.checkOutDate?.format('YYYY-MM-DD')}
                      </Typography>
                    </Box>
                  )}
                </Box>
              </Grid>
            )}
          </Grid>
        );

      case 3:
        return (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Check sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
            <Typography variant="h5" gutterBottom>
              Booking Created Successfully!
            </Typography>
            <Typography variant="body1" gutterBottom>
              Booking Code: <strong>{createdBooking?.bookingCode}</strong>
            </Typography>
            {createdBooking?.lockCodeCreated && (
              <Alert severity="success" sx={{ mt: 2 }}>
                <Lock sx={{ mr: 1 }} />
                Door lock code created: <strong>{createdBooking?.lockCode}</strong>
              </Alert>
            )}
            {createdBooking?.lockError && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Door lock code could not be created: {createdBooking.lockError}
              </Alert>
            )}
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Paper sx={{ p: 4, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        Guest Registration
      </Typography>
      
      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ mb: 4 }}>
        {renderStepContent(activeStep)}
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Button
          disabled={activeStep === 0}
          onClick={handleBack}
        >
          Back
        </Button>
        
        <Box>
          <Button onClick={onCancel} sx={{ mr: 2 }}>
            Cancel
          </Button>
          
          {activeStep < steps.length - 1 ? (
            <Button
              variant="contained"
              onClick={handleNext}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <Save />}
            >
              {loading ? 'Saving...' : 'Next'}
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={() => onComplete(createdBooking)}
              color="success"
            >
              Complete
            </Button>
          )}
        </Box>
      </Box>
    </Paper>
  );
}
