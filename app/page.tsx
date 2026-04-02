'use client';

import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Tabs,
  Tab,
  Paper,
  Button,
  Grid,
  Card,
  CardContent,
  Alert,
  CircularProgress
} from '@mui/material';
import {
  People,
  Hotel,
  EventNote,
  Lock,
  Add,
  Login,
  Logout
} from '@mui/icons-material';
import GuestRegistrationWizard from '@/components/GuestRegistrationWizard';
import RoomManagement from '@/components/RoomManagement';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

interface DashboardStats {
  totalRooms: number;
  occupiedRooms: number;
  totalGuests: number;
  activeBookings: number;
  pendingCheckins: number;
  pendingCheckouts: number;
}

export default function Dashboard() {
  const [tabValue, setTabValue] = useState(0);
  const [showRegistrationWizard, setShowRegistrationWizard] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      // Fetch rooms
      const roomsResponse = await fetch('/api/rooms');
      const rooms = await roomsResponse.json();
      
      // Fetch guests
      const guestsResponse = await fetch('/api/guests');
      const guests = await guestsResponse.json();
      
      // Fetch bookings
      const bookingsResponse = await fetch('/api/bookings');
      const bookings = await bookingsResponse.json();

      const dashboardStats: DashboardStats = {
        totalRooms: rooms.length,
        occupiedRooms: rooms.filter((r: any) => r.status === 'OCCUPIED').length,
        totalGuests: guests.length,
        activeBookings: bookings.filter((b: any) => b.status === 'CHECKED_IN').length,
        pendingCheckins: bookings.filter((b: any) => b.status === 'CONFIRMED').length,
        pendingCheckouts: bookings.filter((b: any) => b.status === 'CHECKED_IN').length
      };

      setStats(dashboardStats);
    } catch (err) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleRegistrationComplete = (booking: any) => {
    setShowRegistrationWizard(false);
    fetchDashboardStats(); // Refresh stats
    setTabValue(2); // Switch to bookings tab
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading dashboard...
        </Typography>
      </Container>
    );
  }

  if (showRegistrationWizard) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <GuestRegistrationWizard
          onComplete={handleRegistrationComplete}
          onCancel={() => setShowRegistrationWizard(false)}
        />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h3" gutterBottom>
        Hostel Booking CRM
      </Typography>
      
      <Typography variant="subtitle1" color="text.secondary" gutterBottom>
        Smart Lock Integrated Management System
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Dashboard Stats */}
      {stats && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Hotel sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
                  <Box>
                    <Typography variant="h4">{stats.totalRooms}</Typography>
                    <Typography color="text.secondary">Total Rooms</Typography>
                    <Typography variant="body2" color="error">
                      {stats.occupiedRooms} occupied
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <People sx={{ fontSize: 40, mr: 2, color: 'secondary.main' }} />
                  <Box>
                    <Typography variant="h4">{stats.totalGuests}</Typography>
                    <Typography color="text.secondary">Total Guests</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <EventNote sx={{ fontSize: 40, mr: 2, color: 'success.main' }} />
                  <Box>
                    <Typography variant="h4">{stats.activeBookings}</Typography>
                    <Typography color="text.secondary">Active Bookings</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Login sx={{ fontSize: 40, mr: 2, color: 'info.main' }} />
                  <Box>
                    <Typography variant="h4">{stats.pendingCheckins}</Typography>
                    <Typography color="text.secondary">Pending Check-ins</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Logout sx={{ fontSize: 40, mr: 2, color: 'warning.main' }} />
                  <Box>
                    <Typography variant="h4">{stats.pendingCheckouts}</Typography>
                    <Typography color="text.secondary">Pending Check-outs</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Lock sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
                  <Box>
                    <Typography variant="h4">Smart Lock</Typography>
                    <Typography color="text.secondary">Integration Active</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Quick Actions */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setShowRegistrationWizard(true)}
          >
            New Guest Registration
          </Button>
          <Button
            variant="outlined"
            startIcon={<Login />}
          >
            Quick Check-in
          </Button>
          <Button
            variant="outlined"
            startIcon={<Logout />}
          >
            Quick Check-out
          </Button>
        </Box>
      </Paper>

      {/* Main Content Tabs */}
      <Paper>
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          aria-label="dashboard tabs"
        >
          <Tab label="Overview" />
          <Tab label="Rooms" />
          <Tab label="Bookings" />
          <Tab label="Guests" />
          <Tab label="Smart Locks" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Typography variant="h5" gutterBottom>
            Overview
          </Typography>
          <Typography>
            Welcome to the Hostel Booking CRM Dashboard. This system provides comprehensive
            management for your hostel with integrated smart lock functionality.
          </Typography>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <RoomManagement />
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="h5" gutterBottom>
            Bookings Management
          </Typography>
          <Typography>
            Booking management interface will be implemented here.
          </Typography>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Typography variant="h5" gutterBottom>
            Guests Management
          </Typography>
          <Typography>
            Guest management interface will be implemented here.
          </Typography>
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          <Typography variant="h5" gutterBottom>
            Smart Lock Management
          </Typography>
          <Typography>
            Smart lock configuration and management interface will be implemented here.
          </Typography>
        </TabPanel>
      </Paper>
    </Container>
  );
}
