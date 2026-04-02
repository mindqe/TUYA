'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Tooltip
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Bed,
  Lock,
  LockOpen,
  Hotel,
  CleaningServices
} from '@mui/icons-material';

interface Room {
  id: string;
  roomNumber: string;
  type: string;
  capacity: number;
  pricePerNight: number;
  status: string;
  description?: string;
  lockDeviceId?: string;
  beds: Array<{
    id: string;
    bedNumber: string;
    status: string;
  }>;
  _count: {
    bookings: number;
  };
}

interface RoomFormData {
  roomNumber: string;
  type: string;
  capacity: number;
  pricePerNight: number;
  description: string;
  lockDeviceId: string;
}

const roomTypes = ['STANDARD', 'DELUXE', 'SUITE', 'DORMITORY'];
const roomStatuses = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'CLEANING'];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'AVAILABLE': return 'success';
    case 'OCCUPIED': return 'error';
    case 'MAINTENANCE': return 'warning';
    case 'CLEANING': return 'info';
    default: return 'default';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'AVAILABLE': return <Hotel />;
    case 'OCCUPIED': return <Lock />;
    case 'MAINTENANCE': return <Edit />;
    case 'CLEANING': return <CleaningServices />;
    default: return <Hotel />;
  }
};

export default function RoomManagement() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState<RoomFormData>({
    roomNumber: '',
    type: 'STANDARD',
    capacity: 2,
    pricePerNight: 0,
    description: '',
    lockDeviceId: ''
  });

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await fetch('/api/rooms');
      if (response.ok) {
        const data = await response.json();
        setRooms(data);
      } else {
        setError('Failed to fetch rooms');
      }
    } catch (err) {
      setError('Error fetching rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRoom = () => {
    setEditingRoom(null);
    setFormData({
      roomNumber: '',
      type: 'STANDARD',
      capacity: 2,
      pricePerNight: 0,
      description: '',
      lockDeviceId: ''
    });
    setDialogOpen(true);
  };

  const handleEditRoom = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      roomNumber: room.roomNumber,
      type: room.type,
      capacity: room.capacity,
      pricePerNight: room.pricePerNight,
      description: room.description || '',
      lockDeviceId: room.lockDeviceId || ''
    });
    setDialogOpen(true);
  };

  const handleSaveRoom = async () => {
    try {
      const response = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setDialogOpen(false);
        fetchRooms();
      } else {
        setError('Failed to save room');
      }
    } catch (err) {
      setError('Error saving room');
    }
  };

  const getBedStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'success';
      case 'OCCUPIED': return 'error';
      case 'MAINTENANCE': return 'warning';
      default: return 'default';
    }
  };

  if (loading) {
    return <Box sx={{ p: 3, textAlign: 'center' }}>Loading rooms...</Box>;
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Room Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={handleAddRoom}
        >
          Add Room
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {rooms.map((room) => (
          <Grid item xs={12} md={6} lg={4} key={room.id}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="h6">{room.roomNumber}</Typography>
                  <Chip
                    icon={getStatusIcon(room.status)}
                    label={room.status}
                    color={getStatusColor(room.status) as any}
                    size="small"
                  />
                </Box>
                
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {room.type}
                </Typography>
                
                <Typography variant="body1" gutterBottom>
                  ${room.pricePerNight}/night
                </Typography>
                
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Bed sx={{ mr: 1, fontSize: 20 }} />
                  <Typography variant="body2">
                    {room.capacity} beds ({room.beds.filter(b => b.status === 'AVAILABLE').length} available)
                  </Typography>
                </Box>

                {room.lockDeviceId && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Lock sx={{ mr: 1, fontSize: 20 }} />
                    <Typography variant="body2">
                      Smart Lock: {room.lockDeviceId}
                    </Typography>
                  </Box>
                )}

                <Typography variant="body2" color="text.secondary">
                  {room._count.bookings} active bookings
                </Typography>

                {room.description && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {room.description}
                  </Typography>
                )}
              </CardContent>
              
              <CardActions>
                <Button
                  size="small"
                  startIcon={<Edit />}
                  onClick={() => handleEditRoom(room)}
                >
                  Edit
                </Button>
                <Button
                  size="small"
                  startIcon={<Bed />}
                  onClick={() => {/* View beds */}}
                >
                  Beds ({room.beds.length})
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingRoom ? 'Edit Room' : 'Add New Room'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField
              fullWidth
              label="Room Number"
              value={formData.roomNumber}
              onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
              sx={{ mb: 2 }}
            />
            
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Room Type</InputLabel>
              <Select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                {roomTypes.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Capacity"
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Price per Night"
              type="number"
              value={formData.pricePerNight}
              onChange={(e) => setFormData({ ...formData, pricePerNight: parseFloat(e.target.value) })}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Description"
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Smart Lock Device ID (Optional)"
              value={formData.lockDeviceId}
              onChange={(e) => setFormData({ ...formData, lockDeviceId: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveRoom} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
